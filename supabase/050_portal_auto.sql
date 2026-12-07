-- Огледко (2026-12-07): new properties go on the portal automatically. The broker or owner can still switch it off.
-- What the buyer actually sees is decided by the "telegram" function (?portal): status «Активен», at least one photo
-- and a price, confirmed within 30 days, owner drafts (published_at is null) left out, and the same flat listed by
-- several brokers/the owner shown as ONE card (see portalList → portalTwins).

alter table public.properties alter column on_portal set default true;

-- portal_at = when it went on the portal (used for «new on the portal» and Telegram subscriptions).
create or replace function public.properties_portal_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.on_portal and new.portal_at is null then new.portal_at := now(); end if;
  return new;
end $$;
drop trigger if exists properties_portal_at on public.properties;
create trigger properties_portal_at before insert or update of on_portal on public.properties
  for each row execute function public.properties_portal_at();

-- Existing properties: switch on those nobody ever touched (portal_at is null).
-- A property the broker removed by hand (on_portal = false, portal_at set) stays off.
-- updated_at is NOT bumped, so stale listings stay hidden until the broker confirms them («актуален»).
alter table public.properties disable trigger properties_touch;
update public.properties
   set on_portal = true,
       portal_at = greatest(created_at, coalesce(checked_at, created_at), updated_at)
 where not on_portal and portal_at is null;
alter table public.properties enable trigger properties_touch;

select count(*) filter (where on_portal) as on_portal, count(*) as total,
       count(*) filter (where on_portal and status = 'Активен' and jsonb_array_length(photos) > 0 and coalesce(price, 0) > 0) as complete
  from public.properties;
