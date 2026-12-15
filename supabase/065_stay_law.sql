-- 065: nightly rental, block 5: law and taxes (Ogledko Owner → Посуточно → Закон).
-- Guests fill their registration data at ogledko.app/g/<stay_bookings.guest_token> (functions/telegram act guest_*).
-- The owner downloads the file for ESTI (Закон за туризма, чл. 116), sees the tourist tax per month (ЗМДТ, чл. 61р–61с)
-- and the year's income for the annual declaration. Automatic system-to-system ESTI submission comes later ("скоро").
-- Passport data is deleted 90 days after check-out (cron in functions/telegram).

alter table public.stay_settings
  add column if not exists esti_uin text check (esti_uin is null or length(esti_uin) <= 40),
  add column if not exists guest_data_req boolean not null default true,      -- key box code goes to the guest only after the form
  add column if not exists cat_kind text not null default 'none' check (cat_kind in ('none','registered','categorized')),
  add column if not exists cat_no text check (cat_no is null or length(cat_no) <= 60),
  add column if not exists cat_date date,
  add column if not exists cat_stars int check (cat_stars is null or cat_stars between 1 and 5),
  add column if not exists tax_rate numeric(6,2) check (tax_rate is null or tax_rate between 0 and 10),   -- € per night per guest
  add column if not exists nap_mode text not null default 'zddfl' check (nap_mode in ('zddfl','patent'));

alter table public.stay_bookings
  add column if not exists guest_token text not null default encode(extensions.gen_random_bytes(16),'hex'),
  add column if not exists guest_warned_at timestamptz;
create unique index if not exists stay_bookings_guest_token on public.stay_bookings(guest_token);

create table if not exists public.stay_guests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.stay_bookings(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  first_name text not null check (length(first_name) between 1 and 60),
  middle_name text check (middle_name is null or length(middle_name) <= 60),
  last_name text not null check (length(last_name) between 1 and 60),
  sex text check (sex is null or sex in ('m','f')),
  birth date,
  citizenship text check (citizenship is null or citizenship ~ '^[A-Z]{2}$'),
  egn text check (egn is null or egn ~ '^[0-9]{10}$'),                          -- ЕГН / ЛНЧ
  doc_type text check (doc_type is null or doc_type in ('id','passport','driver')),
  doc_no text check (doc_no is null or length(doc_no) <= 30),
  doc_date date,
  is_child boolean not null default false,
  esti_at timestamptz,          -- was in a downloaded ESTI file
  esti_dirty boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists stay_guests_booking on public.stay_guests(booking_id);
alter table public.stay_guests enable row level security;
drop policy if exists "own stay_guests" on public.stay_guests;
create policy "own stay_guests" on public.stay_guests for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and exists (select 1 from public.stay_bookings b where b.id = booking_id and b.owner_id = auth.uid() and b.property_id = property_id));
revoke all on public.stay_guests from anon;
grant select, insert, update, delete on public.stay_guests to authenticated;

create table if not exists public.stay_tax (
  property_id uuid not null references public.properties(id) on delete cascade,
  ym text not null check (ym ~ '^[0-9]{4}-[0-9]{2}$'),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nights int not null default 0,
  amount numeric(10,2),
  paid_at timestamptz,
  primary key (property_id, ym)
);
alter table public.stay_tax enable row level security;
drop policy if exists "own stay_tax" on public.stay_tax;
create policy "own stay_tax" on public.stay_tax for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid() and exists (select 1 from public.properties p where p.id = property_id and p.owner_id = auth.uid()));
revoke all on public.stay_tax from anon;
grant select, insert, update, delete on public.stay_tax to authenticated;
