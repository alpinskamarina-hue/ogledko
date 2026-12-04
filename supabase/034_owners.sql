-- Огледко Собственик (2026-12-04): private owners list their own flat (sale or rent) on the portal or call a broker.
-- Additive only. Owners are ordinary accounts with profiles.kind = 'owner'; they reuse properties, live links,
-- the portal and the web chat. Brokers never read owners' rows directly: they see a safe feed through owner_feed().
-- Plans for owners: 'ofree' (1 listing, Рада helps to upload, buyers are answered by the owner) and
-- 'oplus' (Рада answers buyers 24/7, up to 3 listings). Early access: Plus is free for the first 100 owners.

-- 1. Who the account is
alter table public.profiles
  add column if not exists kind text not null default 'broker' check (kind in ('broker','owner')),
  add column if not exists owner_early boolean not null default false;
grant insert (kind) on public.profiles to authenticated;

alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free','start','sec','ag','ofree','oplus'));

-- An owner signs up on the free owner plan, never on the broker trial (the broker defaults stay for brokers).
create or replace function public.owner_profile_defaults() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind = 'owner' then
    new.plan := 'ofree'; new.trial_ends_at := null; new.paid_until := null; new.owner_early := false;
  end if;
  return new;
end $$;
drop trigger if exists profiles_owner_defaults on public.profiles;
create trigger profiles_owner_defaults before insert on public.profiles
  for each row execute function public.owner_profile_defaults();

-- 2. Listing fields for owners (sale and rent from day one)
alter table public.properties
  add column if not exists by_owner boolean not null default false,
  add column if not exists open_brokers boolean not null default true,   -- brokers may offer help / bring buyers
  add column if not exists call_broker_at timestamptz,                    -- the owner pressed «Позвать брокера»
  add column if not exists with_broker uuid references auth.users(id) on delete set null, -- broker the owner accepted
  add column if not exists rooms_by jsonb not null default '{}'::jsonb,   -- photos grouped by room {"Хол":[path,..]}
  add column if not exists owner_docs jsonb not null default '{}'::jsonb, -- documents checklist {"notary":true,..}
  add column if not exists deposit numeric(12,0) check (deposit >= 0),    -- rent: deposit, €
  add column if not exists lease_term text,                               -- rent: «от 1 година», «от 6 месеца»
  add column if not exists pets text,                                     -- rent: «Да» / «Не» / «По договаряне»
  add column if not exists avail_from date,                               -- rent: free from
  add column if not exists published_at timestamptz;                      -- null = the owner's draft (not in the feed or portal)

create index if not exists properties_by_owner_idx on public.properties(city, updated_at desc) where by_owner;

-- by_owner follows the account kind. Owners: published listings are limited per plan (1 free, 3 on Plus),
-- drafts (published_at is null) a few more.
create or replace function public.owner_property_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text; pl text; n int; lim int;
begin
  select kind, plan into k, pl from public.profiles where id = new.owner_id;
  new.by_owner := coalesce(k = 'owner', false);
  if not new.by_owner then return new; end if;
  lim := case when pl = 'oplus' then 3 else 1 end;
  if tg_op = 'INSERT' then
    select count(*) into n from public.properties where owner_id = new.owner_id;
    if n >= lim + 3 then raise exception 'Твърде много обяви и чернови'; end if;
  end if;
  if new.published_at is not null and new.status <> 'Архив'
     and (tg_op = 'INSERT' or old.published_at is null or old.status = 'Архив') then
    select count(*) into n from public.properties
     where owner_id = new.owner_id and id <> new.id and published_at is not null and status <> 'Архив';
    if n >= lim then raise exception 'Лимит на обявите: %', lim; end if;
  end if;
  return new;
end $$;
drop trigger if exists properties_owner_guard on public.properties;
create trigger properties_owner_guard before insert or update of owner_id, status, published_at on public.properties
  for each row execute function public.owner_property_guard();

-- 3. Brokers' offers to owners: sell for the owner, bring a buyer/tenant, or a free price evaluation.
create table if not exists public.broker_offers (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,   -- the private owner
  broker_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('sell','buyer','eval')),
  message text check (length(message) <= 1000),
  commission_pct numeric(4,2) check (commission_pct between 0 and 10),   -- for 'sell' (from the owner); buyers pay their own broker
  status text not null default 'new' check (status in ('new','accepted','declined','withdrawn')),
  broker_property_id uuid references public.properties(id) on delete set null, -- copy in the broker's CRM after «sell» is accepted
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (property_id, broker_id, kind)
);
create index if not exists broker_offers_owner_idx on public.broker_offers(owner_id, created_at desc);
create index if not exists broker_offers_broker_idx on public.broker_offers(broker_id, created_at desc);
alter table public.broker_offers enable row level security;
drop policy if exists "offers read" on public.broker_offers;
create policy "offers read" on public.broker_offers for select to authenticated
  using ((select auth.uid()) in (owner_id, broker_id));
revoke all on public.broker_offers from anon;
revoke insert, update, delete on public.broker_offers from authenticated;
grant select on public.broker_offers to authenticated;

-- 4. Broker side: the «Собственици» feed (included in the broker plan, no fee per request).
create or replace function public.owner_feed()
returns table (id uuid, deal text, type text, rooms int, area numeric, floor text, district text, city text, price numeric,
  construction text, furniture text, features text[], photos jsonb, share_token text, created_at timestamptz,
  call_broker boolean, owner_first text, owner_phone text, my_offers jsonb, offers_n int, deposit numeric, avail_from date)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not exists (select 1 from public.profiles where profiles.id = auth.uid() and kind = 'broker') then
    raise exception 'Само за брокери';
  end if;
  return query
  select p.id, p.deal, p.type, p.rooms, p.area, p.floor, p.district, p.city, p.price,
         p.construction, p.furniture, p.features, p.photos, p.share_token, p.created_at,
         p.call_broker_at is not null,
         split_part(coalesce(o.full_name, ''), ' ', 1),
         -- the phone only after the owner accepted one of this broker's offers
         case when exists (select 1 from public.broker_offers x where x.property_id = p.id and x.broker_id = auth.uid() and x.status = 'accepted') then o.phone end,
         coalesce((select jsonb_agg(jsonb_build_object('kind', x.kind, 'status', x.status)) from public.broker_offers x where x.property_id = p.id and x.broker_id = auth.uid()), '[]'::jsonb),
         (select count(*)::int from public.broker_offers x where x.property_id = p.id and x.status <> 'withdrawn'),
         p.deposit, p.avail_from
    from public.properties p
    join public.profiles o on o.id = p.owner_id
   where p.by_owner and p.open_brokers and p.status = 'Активен' and p.published_at is not null and p.with_broker is null
   order by (p.call_broker_at is not null) desc, p.created_at desc
   limit 300;
end $$;

create or replace function public.broker_offer(pid uuid, k text, msg text, pct numeric default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare p record; oid uuid;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and kind = 'broker') then raise exception 'Само за брокери'; end if;
  if k not in ('sell','buyer','eval') then raise exception 'bad kind'; end if;
  select * into p from public.properties where id = pid and by_owner and open_brokers and status = 'Активен' and published_at is not null and with_broker is null;
  if p.id is null then raise exception 'Обявата не приема предложения'; end if;
  insert into public.broker_offers (property_id, owner_id, broker_id, kind, message, commission_pct)
  values (pid, p.owner_id, auth.uid(), k, left(coalesce(msg, ''), 1000), case when k = 'sell' then pct end)
  on conflict (property_id, broker_id, kind) do update
    set message = excluded.message, commission_pct = excluded.commission_pct, status = 'new', created_at = now(), answered_at = null
  returning id into oid;
  return oid;
end $$;

create or replace function public.broker_withdraw_offer(oid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.broker_offers set status = 'withdrawn', answered_at = now() where id = oid and broker_id = auth.uid() and status = 'new';
$$;

-- 5. Owner side
-- Offers on my listings with the broker's public card.
create or replace function public.owner_offers()
returns table (id uuid, property_id uuid, kind text, message text, commission_pct numeric, status text, created_at timestamptz,
  broker jsonb)
language sql stable security definer set search_path = '' as $$
  select x.id, x.property_id, x.kind, x.message, x.commission_pct, x.status, x.created_at,
         jsonb_build_object('name', b.full_name, 'agency', b.agency, 'city', b.city, 'photo_path', b.photo_path, 'handle', b.handle,
           'langs', b.langs, 'about', b.about,
           'deals', (select count(*) from public.deals d where d.owner_id = b.id and d.stage = 'Комисиона получена'),
           'phone', case when x.status = 'accepted' then b.phone end,
           'wa', case when x.status = 'accepted' then b.wa end)
    from public.broker_offers x join public.profiles b on b.id = x.broker_id
   where x.owner_id = auth.uid() and x.status <> 'withdrawn'
   order by x.created_at desc;
$$;

-- Accept or decline. Accepting «sell» puts a copy of the listing in the broker's CRM (owner's name, phone and price
-- filled in, non-exclusive) and takes the listing out of the feed for other brokers; the owner keeps their own listing.
create or replace function public.owner_answer_offer(oid uuid, yes boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare x record; p record; o record; nid uuid;
begin
  select * into x from public.broker_offers where id = oid and owner_id = auth.uid() and status = 'new';
  if x.id is null then raise exception 'Предложението не е намерено'; end if;
  if not yes then
    update public.broker_offers set status = 'declined', answered_at = now() where id = oid;
    return jsonb_build_object('status', 'declined');
  end if;
  update public.broker_offers set status = 'accepted', answered_at = now() where id = oid;
  if x.kind = 'sell' then
    select * into p from public.properties where id = x.property_id;
    select * into o from public.profiles where id = auth.uid();
    insert into public.properties (owner_id, deal, type, rooms, area, floor, district, city, address, price, extra, status,
      desc_bg, desc_ru, desc_en, photos, construction, furniture, house_floors, lat, lng, nearby, features,
      own_name, own_phone, own_lang, own_price, contract, commission_pct, checked_at)
    values (x.broker_id, p.deal, p.type, p.rooms, p.area, p.floor, p.district, p.city, p.address, p.price, p.extra, 'Активен',
      p.desc_bg, p.desc_ru, p.desc_en, p.photos, p.construction, p.furniture, p.house_floors, p.lat, p.lng, p.nearby, p.features,
      o.full_name, o.phone, o.lang, p.price, 'Неексклузивен', x.commission_pct, now())
    returning id into nid;
    update public.broker_offers set broker_property_id = nid where id = oid;
    update public.properties set with_broker = x.broker_id where id = x.property_id;
  end if;
  return jsonb_build_object('status', 'accepted', 'broker_property_id', nid);
end $$;

-- «Позвать брокера»: the function then tells up to 3 brokers in the area.
create or replace function public.owner_call_broker(pid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.properties set call_broker_at = now(), open_brokers = true
   where id = pid and owner_id = auth.uid() and by_owner;
$$;

-- Early access: «Собственик Плюс» free for the first 100 owners (until online payment starts).
create or replace function public.owner_early_plus() returns text
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and kind = 'owner') then raise exception 'Само за собственици'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and plan = 'oplus') then return 'oplus'; end if;
  select count(*) into n from public.profiles where owner_early;
  if n >= 100 then raise exception 'Местата за ранен достъп свършиха'; end if;
  update public.profiles set plan = 'oplus', paid_until = '2099-12-31 00:00:00+00', owner_early = true, updated_at = now() where id = auth.uid();
  insert into public.secretary_settings (owner_id, enabled) values (auth.uid(), true)
    on conflict (owner_id) do update set enabled = true;
  return 'oplus';
end $$;

create or replace function public.owner_early_left() returns int
language sql stable security definer set search_path = '' as $$
  select greatest(0, 100 - count(*))::int from public.profiles where owner_early;
$$;

-- Price guide for the wizard: € per m² of active and recent listings of the same kind in the city (and district).
create or replace function public.price_guide(c text, d text, t text, dl text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with base as (
    select district, price / nullif(area, 0) as ppm from public.properties
     where city = c and deal = dl and price > 0 and area > 0
       and (t is null or type = t or (t in ('Апартамент','Студио','Мезонет') and type in ('Апартамент','Студио','Мезонет')))
       and updated_at > now() - interval '365 days' and status <> 'Архив'
  ), dist as (select ppm from base where d is not null and district = d)
  select jsonb_build_object(
    'n', (select count(*) from base),
    'p25', (select percentile_cont(0.25) within group (order by ppm) from base),
    'p50', (select percentile_cont(0.5) within group (order by ppm) from base),
    'p75', (select percentile_cont(0.75) within group (order by ppm) from base),
    'dn', (select count(*) from dist),
    'd50', (select percentile_cont(0.5) within group (order by ppm) from dist));
$$;

revoke all on function public.owner_feed(), public.broker_offer(uuid, text, text, numeric), public.broker_withdraw_offer(uuid),
  public.owner_offers(), public.owner_answer_offer(uuid, boolean), public.owner_call_broker(uuid), public.owner_early_plus(),
  public.owner_early_left(), public.price_guide(text, text, text, text) from public, anon;
grant execute on function public.owner_feed(), public.broker_offer(uuid, text, text, numeric), public.broker_withdraw_offer(uuid),
  public.owner_offers(), public.owner_answer_offer(uuid, boolean), public.owner_call_broker(uuid), public.owner_early_plus(),
  public.owner_early_left(), public.price_guide(text, text, text, text) to authenticated;
grant execute on function public.owner_early_left() to anon; -- the landing shows how many early-access places are left

-- 6. Owners' documents (private, own folder): notary deed, sketch, tax assessment, energy certificate…
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('owner-docs', 'owner-docs', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
drop policy if exists "own owner docs insert" on storage.objects;
drop policy if exists "own owner docs select" on storage.objects;
drop policy if exists "own owner docs delete" on storage.objects;
create policy "own owner docs insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'owner-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own owner docs select" on storage.objects for select to authenticated
  using (bucket_id = 'owner-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own owner docs delete" on storage.objects for delete to authenticated
  using (bucket_id = 'owner-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

select (select count(*) from public.profiles where kind = 'owner') as owners, (select count(*) from public.properties where by_owner) as owner_listings;
