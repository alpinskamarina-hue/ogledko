-- 061: short-term (nightly) rental for Ogledko Owner, block 1: calendar, prices, rules, bookings, iCal sync with Booking/Airbnb.
-- One row in stay_settings = one property rented by the night. Days carry a price override or a closed mark.
-- Bookings from Ogledko/manual are typed in by the owner; booking/airbnb rows come from the iCal import (action stay_sync).
create table if not exists public.stay_settings (
  property_id uuid primary key references public.properties(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  base_price numeric(10,2),                 -- € per night outside seasons
  weekend_add numeric(10,2) not null default 0,   -- + € on Friday and Saturday nights
  seasons jsonb not null default '[]',      -- [{name, from:'MM-DD', to:'MM-DD', price}]
  min_nights int not null default 1 check (min_nights between 1 and 60),
  max_guests int check (max_guests between 1 and 30),
  checkin text not null default '14:00',
  checkout text not null default '11:00',
  long_from int,                            -- discount from N nights
  long_pct numeric(5,2),
  cleaning_fee numeric(10,2),
  rada_guests boolean not null default true,  -- Рада answers guests about dates and prices
  sync_booking boolean not null default false,
  sync_airbnb boolean not null default false,
  ical_booking text check (ical_booking is null or ical_booking ~ '^https://'),
  ical_airbnb text check (ical_airbnb is null or ical_airbnb ~ '^https://'),
  ical_token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),  -- our export feed ?ical=<token>
  synced_at timestamptz,
  sync_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists stay_settings_owner_idx on public.stay_settings(owner_id);

create table if not exists public.stay_days (
  property_id uuid not null references public.properties(id) on delete cascade,
  day date not null,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  price numeric(10,2),
  closed boolean not null default false,
  primary key (property_id, day)
);

create table if not exists public.stay_bookings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null default 'manual' check (source in ('ogledko','manual','booking','airbnb')),
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  check_in date not null,
  check_out date not null,
  guest_name text,
  guest_phone text,
  guests int,
  total numeric(10,2),
  paid text not null default 'no' check (paid in ('no','part','full','ext')),
  note text,
  ext_uid text,                              -- UID of the iCal event
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (check_out > check_in)
);
create index if not exists stay_bookings_prop_idx on public.stay_bookings(property_id, check_in);
create unique index if not exists stay_bookings_ext_idx on public.stay_bookings(property_id, source, ext_uid) where ext_uid is not null;

-- No double bookings: a confirmed own booking may not overlap another confirmed booking of the same property.
-- Imported rows (booking/airbnb) are allowed to overlap: the owner must see the conflict instead of losing data.
create or replace function public.stay_no_overlap() returns trigger language plpgsql as $$
begin
  if new.status = 'confirmed' and new.source in ('ogledko','manual') and exists (
    select 1 from public.stay_bookings b
     where b.property_id = new.property_id and b.id <> new.id and b.status = 'confirmed'
       and daterange(b.check_in, b.check_out) && daterange(new.check_in, new.check_out)) then
    raise exception 'stay_overlap' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists stay_bookings_overlap on public.stay_bookings;
create trigger stay_bookings_overlap before insert or update on public.stay_bookings
  for each row execute function public.stay_no_overlap();

alter table public.stay_settings enable row level security;
alter table public.stay_days enable row level security;
alter table public.stay_bookings enable row level security;
do $$ declare t text; begin
  foreach t in array array['stay_settings','stay_days','stay_bookings'] loop
    execute format('drop policy if exists "own %1$s" on public.%1$I', t);
    execute format('create policy "own %1$s" on public.%1$I for all to authenticated
      using (owner_id = auth.uid() or public.is_admin())
      with check (owner_id = auth.uid() and exists (select 1 from public.properties p where p.id = property_id and p.owner_id = auth.uid()))', t);
  end loop;
end $$;
grant select, insert, update, delete on public.stay_settings, public.stay_days, public.stay_bookings to authenticated;
