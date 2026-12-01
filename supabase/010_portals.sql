-- Portals: extra property fields that portals require, and a private feed link per broker

alter table public.properties
  add column if not exists construction text,      -- Тухла / Панел / ЕПК / ПК / Гредоред
  add column if not exists furniture text,         -- Необзаведен / Обзаведен / Частично обзаведен
  add column if not exists house_floors text,      -- for houses: Едноетажна къща / Двуетажна къща / ...
  add column if not exists portal_alo boolean not null default true;

-- Secret token in the broker's feed URL; the portal fetches the feed with it. Users can read it, not set it.
alter table public.profiles add column if not exists feed_token text;
update public.profiles set feed_token = encode(extensions.gen_random_bytes(12), 'hex') where feed_token is null;
alter table public.profiles alter column feed_token set default encode(extensions.gen_random_bytes(12), 'hex');
create unique index if not exists profiles_feed_token_idx on public.profiles(feed_token);

select count(*) filter (where feed_token is not null) as with_token, count(*) as total from public.profiles;
