-- Where the broker has placed each property by hand: {"imot": "2026-12-01T16:50:00Z", ...}
alter table public.properties add column if not exists portals jsonb not null default '{}'::jsonb;
select count(*) from public.properties;
