-- 063: nightly rental, block 3: cleaning after check-out (Ogledko Owner → Посуточно → Почистване).
-- A cleaning task is made by itself for every confirmed booking (own, Booking, Airbnb). The cleaner opens
-- ogledko.app/u/<token> without an account (functions/telegram act clean_*), ticks the checklist, adds photos
-- and presses "Ready". Photos go to the private bucket stay-clean, folder <owner_id>/<cleaning_id>/.
-- SMS/WhatsApp to the cleaner and the cleaner catalogue come later ("скоро").

alter table public.stay_settings
  add column if not exists clean_auto boolean not null default true,
  add column if not exists clean_list jsonb not null default '[
    {"k":"linen","t":"Спално бельо и кърпи сменени","ph":true},
    {"k":"kitchen","t":"Кухня и съдове","ph":true},
    {"k":"bath","t":"Баня","ph":true},
    {"k":"supplies","t":"Консумативи","d":"кафе, чай, сапун, тоалетна хартия, торби","ph":false},
    {"k":"room","t":"Общ вид на стаята","ph":false}]'::jsonb,
  add column if not exists access_note text check (access_note is null or length(access_note) <= 300),  -- entrance, floor, where the keys are
  add column if not exists safe_code text check (safe_code is null or length(safe_code) <= 20),
  add column if not exists buy_list jsonb not null default '[]'::jsonb;                               -- [{t, at, done, from}] "what to buy"

create table if not exists public.stay_cleaners (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  phone text check (phone is null or length(phone) <= 30),
  fee numeric(10,2) check (fee is null or fee >= 0),
  is_main boolean not null default false,
  lang text not null default 'bg' check (lang in ('bg','ru','en')),
  created_at timestamptz not null default now()
);
create index if not exists stay_cleaners_owner on public.stay_cleaners(owner_id);

create table if not exists public.stay_cleanings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  booking_id uuid unique references public.stay_bookings(id) on delete set null,
  cleaner_id uuid references public.stay_cleaners(id) on delete set null,
  day date not null,
  status text not null default 'planned' check (status in ('planned','sent','done','cancelled')),
  token text not null unique default encode(extensions.gen_random_bytes(16),'hex'),
  checks jsonb not null default '{}'::jsonb,       -- {k: {ok: bool, photos: [path]}}
  note text check (note is null or length(note) <= 1000),
  fee numeric(10,2),
  fee_paid boolean not null default false,
  sent_at timestamptz, opened_at timestamptz, done_at timestamptz, warned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists stay_cleanings_prop_day on public.stay_cleanings(property_id, day);

alter table public.stay_cleaners enable row level security;
alter table public.stay_cleanings enable row level security;
drop policy if exists "own stay_cleaners" on public.stay_cleaners;
create policy "own stay_cleaners" on public.stay_cleaners for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "own stay_cleanings" on public.stay_cleanings;
create policy "own stay_cleanings" on public.stay_cleanings for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and exists (select 1 from public.properties p where p.id = property_id and p.owner_id = auth.uid())
    and (cleaner_id is null or exists (select 1 from public.stay_cleaners c where c.id = cleaner_id and c.owner_id = auth.uid()))
    and (booking_id is null or exists (select 1 from public.stay_bookings b where b.id = booking_id and b.owner_id = auth.uid())));
grant select, insert, update, delete on public.stay_cleaners, public.stay_cleanings to authenticated;

-- one main cleaner per owner
create or replace function public.stay_cleaner_main() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_main then update public.stay_cleaners set is_main = false where owner_id = new.owner_id and id <> new.id and is_main; end if;
  return new;
end $$;
drop trigger if exists stay_cleaner_main on public.stay_cleaners;
create trigger stay_cleaner_main after insert or update of is_main on public.stay_cleaners for each row execute function public.stay_cleaner_main();

-- booking → cleaning on the check-out day (also for Booking/Airbnb imports); cancelled booking → cancelled cleaning
create or replace function public.stay_booking_clean() returns trigger language plpgsql security definer set search_path = public as $$
declare st record; c record;
begin
  if new.status = 'cancelled' then
    update public.stay_cleanings set status = 'cancelled', updated_at = now() where booking_id = new.id and status in ('planned','sent');
    return new;
  end if;
  if new.check_out < current_date - 1 then return new; end if;
  select clean_auto into st from public.stay_settings where property_id = new.property_id;
  if not found or not st.clean_auto then return new; end if;
  select id, fee into c from public.stay_cleaners where owner_id = new.owner_id and is_main limit 1;
  insert into public.stay_cleanings (property_id, owner_id, booking_id, cleaner_id, day, fee)
    values (new.property_id, new.owner_id, new.id, c.id, new.check_out, c.fee)
  on conflict (booking_id) do update set day = excluded.day,
    status = case when public.stay_cleanings.status = 'cancelled' then 'planned' else public.stay_cleanings.status end, updated_at = now()
    where public.stay_cleanings.status <> 'done' and (public.stay_cleanings.day is distinct from excluded.day or public.stay_cleanings.status = 'cancelled');
  return new;
end $$;
drop trigger if exists stay_booking_clean on public.stay_bookings;
create trigger stay_booking_clean after insert or update of status, check_out on public.stay_bookings for each row execute function public.stay_booking_clean();

-- tasks for bookings that already exist
insert into public.stay_cleanings (property_id, owner_id, booking_id, day)
  select b.property_id, b.owner_id, b.id, b.check_out from public.stay_bookings b join public.stay_settings s on s.property_id = b.property_id
  where b.status = 'confirmed' and b.check_out >= current_date and s.clean_auto
on conflict (booking_id) do nothing;

-- photos: private bucket, the owner reads and deletes his folder; the function uploads with the service key
insert into storage.buckets (id, name, public) values ('stay-clean', 'stay-clean', false) on conflict (id) do nothing;
drop policy if exists "stay-clean owner read" on storage.objects;
create policy "stay-clean owner read" on storage.objects for select to authenticated
  using (bucket_id = 'stay-clean' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "stay-clean owner delete" on storage.objects;
create policy "stay-clean owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'stay-clean' and (storage.foldername(name))[1] = auth.uid()::text);
