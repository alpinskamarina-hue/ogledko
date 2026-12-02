-- Property location for the district map and walking distances. Additive only.
alter table public.properties
  add column if not exists lat double precision check (lat between -90 and 90),
  add column if not exists lng double precision check (lng between -180 and 180),
  add column if not exists nearby jsonb;
