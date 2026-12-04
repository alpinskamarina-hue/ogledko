-- Portal for buyers from abroad (closed beta): a broker chooses which properties appear on the public search.
-- Additive only. Off by default: nothing is published without the broker's consent.
-- The portal reads through the "telegram" edge function (service role) with a whitelist of safe fields,
-- so anon still has no direct access to properties.
alter table public.properties
  add column if not exists on_portal boolean not null default false,
  add column if not exists portal_at timestamptz;

create index if not exists properties_portal_idx on public.properties(city, price) where on_portal;

select count(*) filter (where on_portal) as on_portal, count(*) as total from public.properties;
