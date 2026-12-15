-- 058: суперадмин — модерация всех объявлений (брокеры Pro + собственники Owner), 2026-12-15.
-- Additive only. admin_props() lists every property with its author; hide/restore now log the right service.

create or replace function public.admin_props() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', x.id, 'owner_id', x.owner_id, 'owner', o.full_name, 'agency', o.agency, 'kind', o.kind, 'by_owner', x.by_owner,
      'deal', x.deal, 'type', x.type, 'rooms', x.rooms, 'district', x.district, 'city', x.city, 'price', x.price, 'status', x.status,
      'published_at', x.published_at, 'created_at', x.created_at, 'updated_at', x.updated_at, 'photo', x.photos->>0,
      'share_token', x.share_token, 'on_portal', x.on_portal, 'alo_consent_at', x.alo_consent_at, 'alo_nodup', x.alo_nodup,
      'mod_hidden_at', x.mod_hidden_at, 'mod_reason', x.mod_reason, 'mod_by_block', x.mod_by_block,
      'views', (select count(*) from public.property_views v where v.property_id = x.id)) order by x.created_at desc)
    from public.properties x join public.profiles o on o.id = x.owner_id), '[]'::jsonb);
end $$;

create or replace function public.admin_hide_property(pid uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare o uuid; bo boolean;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(trim(reason), '') = '' then raise exception 'reason required'; end if;
  update public.properties
     set mod_hidden_at = now(), mod_reason = left(trim(reason), 500), mod_by_block = false, on_portal = false,
         published_at = case when by_owner then null else published_at end
   where id = pid returning owner_id, by_owner into o, bo;
  if o is null then raise exception 'no such property'; end if;
  perform private.admin_note(o, pid, case when bo then 'owner' else 'pro' end, 'hide', jsonb_build_object('reason', reason));
end $$;

create or replace function public.admin_restore_property(pid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o uuid; bo boolean;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.properties
     set mod_hidden_at = null, mod_reason = null, mod_by_block = false, on_portal = true,
         published_at = case when by_owner then now() else published_at end
   where id = pid returning owner_id, by_owner into o, bo;
  if o is null then raise exception 'no such property'; end if;
  perform private.admin_note(o, pid, case when bo then 'owner' else 'pro' end, 'restore', '{}'::jsonb);
end $$;

revoke all on function public.admin_props() from public, anon;
grant execute on function public.admin_props() to authenticated;

select 'ok' as admin_all_props;
