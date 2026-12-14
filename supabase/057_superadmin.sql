-- 057: единая панель суперадмина /adm/ (2026-12-14).
-- Additive only. The super admin is the existing server-only flag profiles.is_admin (public.is_admin()).
-- Adds: account blocking, listing moderation (hide/restore with a reason), an admin action log,
-- and security-definer RPCs for the Owner service (list, card, read-only cabinet snapshot, plan, gifts, Rada, trash).
-- No broad admin RLS policies on user tables: the admin's own Pro cabinet must keep showing only his own data.

-- 1. Blocking and moderation columns (users have no column grants on them)
alter table public.profiles
  add column if not exists blocked_at timestamptz,
  add column if not exists blocked_reason text check (length(blocked_reason) <= 500);
alter table public.properties
  add column if not exists mod_hidden_at timestamptz,
  add column if not exists mod_reason text check (length(mod_reason) <= 500),
  add column if not exists mod_by_block boolean not null default false;

-- 2. Admin log
create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users(id) on delete set null,
  target_id uuid,                 -- account the action was about
  property_id uuid,
  service text not null default 'owner' check (service in ('pro','owner','build','portal','groups','system')),
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_log_target_idx on public.admin_log(target_id, created_at desc);
create index if not exists admin_log_time_idx on public.admin_log(created_at desc);
alter table public.admin_log enable row level security;
revoke all on public.admin_log from anon, authenticated;
grant select on public.admin_log to authenticated;
drop policy if exists "admin log read" on public.admin_log;
create policy "admin log read" on public.admin_log for select to authenticated using (public.is_admin());

create or replace function private.admin_note(p_target uuid, p_prop uuid, p_service text, p_action text, p_details jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin_id, target_id, property_id, service, action, details)
  values (auth.uid(), p_target, p_prop, p_service, p_action, coalesce(p_details, '{}'::jsonb));
$$;

-- 3. Guards: only the admin changes moderation; a hidden listing stays off the feed/portal; a blocked account adds nothing.
create or replace function public.property_mod_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if exists (select 1 from public.profiles where id = new.owner_id and blocked_at is not null) then
      raise exception 'Акаунтът е спрян от администратора';
    end if;
    new.mod_hidden_at := null; new.mod_reason := null; new.mod_by_block := false;
    return new;
  end if;
  new.mod_hidden_at := old.mod_hidden_at; new.mod_reason := old.mod_reason; new.mod_by_block := old.mod_by_block;
  if new.mod_hidden_at is not null then
    new.on_portal := false;
    if new.by_owner then new.published_at := null; end if;
  end if;
  return new;
end $$;
drop trigger if exists properties_mod_guard on public.properties;
create trigger properties_mod_guard before insert or update on public.properties
  for each row execute function public.property_mod_guard();

-- A blocked account's secretary/Rada stays off.
create or replace function public.secretary_block_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() and new.enabled
     and exists (select 1 from public.profiles where id = new.owner_id and blocked_at is not null) then
    new.enabled := false;
  end if;
  return new;
end $$;
drop trigger if exists secretary_block_guard on public.secretary_settings;
create trigger secretary_block_guard before insert or update of enabled on public.secretary_settings
  for each row execute function public.secretary_block_guard();

-- Owner documents: the admin may read them (bucket-scoped, nothing else changes).
drop policy if exists "admin owner docs select" on storage.objects;
create policy "admin owner docs select" on storage.objects for select to authenticated
  using (bucket_id = 'owner-docs' and public.is_admin());

-- 4. Overview across services
create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'brokers',    (select count(*) from public.profiles where kind = 'broker'),
    'owners',     (select count(*) from public.profiles where kind = 'owner'),
    'developers', (select count(*) from public.profiles where kind = 'developer'),
    'blocked',    (select count(*) from public.profiles where blocked_at is not null),
    'trash',      (select count(*) from public.profiles where delete_at is not null),
    'new_7d',     (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'props',      (select count(*) from public.properties),
    'owner_props',(select count(*) from public.properties where by_owner),
    'owner_live', (select count(*) from public.properties where by_owner and published_at is not null and status <> 'Архив'),
    'hidden',     (select count(*) from public.properties where mod_hidden_at is not null),
    'alo_consent',(select count(*) from public.properties where by_owner and alo_consent_at is not null),
    'oplus',      (select count(*) from public.profiles where kind = 'owner' and plan = 'oplus' and paid_until > now()),
    'owner_early_left', greatest(0, 100 - (select count(*) from public.profiles where owner_early)),
    'groups',     (select count(*) from public.social_groups),
    'dev_projects', (select count(*) from public.dev_projects),
    'ai_month',   (select coalesce(sum(cost_usd), 0) from public.ai_usage where created_at >= date_trunc('month', now())),
    'ai_month_owner', (select coalesce(sum(a.cost_usd), 0) from public.ai_usage a join public.profiles p on p.id = a.owner_id
                         where p.kind = 'owner' and a.created_at >= date_trunc('month', now()))
  );
end $$;

-- 5. Owners list
create or replace function public.admin_owners() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(x order by x->>'created_at' desc) from (
    select jsonb_build_object(
      'id', p.id, 'email', u.email, 'full_name', p.full_name, 'phone', p.phone, 'city', p.city, 'lang', p.lang,
      'plan', p.plan, 'paid_until', p.paid_until, 'owner_early', p.owner_early, 'created_at', p.created_at,
      'last_sign_in_at', u.last_sign_in_at, 'blocked_at', p.blocked_at, 'blocked_reason', p.blocked_reason, 'delete_at', p.delete_at,
      'props', (select count(*) from public.properties x where x.owner_id = p.id),
      'live',  (select count(*) from public.properties x where x.owner_id = p.id and x.published_at is not null and x.status <> 'Архив'),
      'drafts',(select count(*) from public.properties x where x.owner_id = p.id and x.published_at is null and x.mod_hidden_at is null),
      'hidden',(select count(*) from public.properties x where x.owner_id = p.id and x.mod_hidden_at is not null),
      'rada_month', (select count(*) from public.messages m where m.owner_id = p.id and m.role = 'ai' and m.created_at >= date_trunc('month', now())),
      'ai_month', (select coalesce(sum(a.cost_usd), 0) from public.ai_usage a where a.owner_id = p.id and a.created_at >= date_trunc('month', now())),
      'rada_on', coalesce((select s.enabled from public.secretary_settings s where s.owner_id = p.id), false)
    ) as x
    from public.profiles p join auth.users u on u.id = p.id
    where p.kind = 'owner') t), '[]'::jsonb);
end $$;

-- 6. Owner card: profile, listings, log
create or replace function public.admin_owner(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return jsonb_build_object(
    'profile', (select to_jsonb(p) || jsonb_build_object('email', u.email, 'last_sign_in_at', u.last_sign_in_at)
                  from public.profiles p join auth.users u on u.id = p.id where p.id = uid),
    'rada_on', coalesce((select s.enabled from public.secretary_settings s where s.owner_id = uid), false),
    'props', coalesce((select jsonb_agg(jsonb_build_object(
        'id', x.id, 'deal', x.deal, 'type', x.type, 'rooms', x.rooms, 'area', x.area, 'district', x.district, 'city', x.city,
        'price', x.price, 'status', x.status, 'published_at', x.published_at, 'created_at', x.created_at, 'photo', x.photos->>0,
        'share_token', x.share_token, 'on_portal', x.on_portal, 'alo_consent_at', x.alo_consent_at, 'alo_nodup', x.alo_nodup,
        'mod_hidden_at', x.mod_hidden_at, 'mod_reason', x.mod_reason, 'mod_by_block', x.mod_by_block,
        'views', (select count(*) from public.property_views v where v.property_id = x.id),
        'offers', (select count(*) from public.broker_offers o where o.property_id = x.id and o.status <> 'withdrawn'))
        order by x.created_at) from public.properties x where x.owner_id = uid), '[]'::jsonb),
    'log', coalesce((select jsonb_agg(jsonb_build_object('at', l.created_at, 'action', l.action, 'details', l.details,
        'admin', (select full_name from public.profiles where id = l.admin_id)) order by l.created_at desc)
        from (select * from public.admin_log where target_id = uid order by created_at desc limit 50) l), '[]'::jsonb)
  );
end $$;

-- 7. Read-only cabinet snapshot (what /owner/app/?as=<id> shows to the admin)
create or replace function public.admin_owner_snapshot(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare ids uuid[];
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select array_agg(id) into ids from public.properties where owner_id = uid;
  return jsonb_build_object(
    'profile', (select to_jsonb(p) || jsonb_build_object('email', u.email) from public.profiles p join auth.users u on u.id = p.id where p.id = uid),
    'props', coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from public.properties x where x.owner_id = uid), '[]'::jsonb),
    'offers', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'property_id', o.property_id, 'kind', o.kind, 'message', o.message,
        'commission_pct', o.commission_pct, 'status', o.status, 'created_at', o.created_at,
        'broker', jsonb_build_object('name', b.full_name, 'agency', b.agency, 'photo_path', b.photo_path)) order by o.created_at desc)
        from public.broker_offers o join public.profiles b on b.id = o.broker_id where o.owner_id = uid and o.status <> 'withdrawn'), '[]'::jsonb),
    'convs', coalesce((select jsonb_agg(to_jsonb(c) order by c.last_at desc) from (select * from public.conversations where owner_id = uid order by last_at desc limit 100) c), '[]'::jsonb),
    'settings', (select to_jsonb(s) from public.secretary_settings s where s.owner_id = uid),
    'views', coalesce((select jsonb_agg(jsonb_build_object('property_id', v.property_id, 'visitor', v.visitor, 'client_id', v.client_id, 'created_at', v.created_at))
        from (select * from public.property_views where property_id = any(coalesce(ids, '{}')) limit 2000) v), '[]'::jsonb),
    'posts', coalesce((select jsonb_agg(jsonb_build_object('property_id', s.property_id, 'group_id', s.group_id, 'posted_at', s.posted_at))
        from public.social_posts s where s.property_id = any(coalesce(ids, '{}'))), '[]'::jsonb)
  );
end $$;

create or replace function public.admin_conv_messages(cid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('role', m.role, 'text', m.text, 'created_at', m.created_at) order by m.created_at)
    from (select * from public.messages where conversation_id = cid order by created_at limit 300) m), '[]'::jsonb);
end $$;


-- All owner listings with the owner's name (moderation and alo.bg consents lists)
create or replace function public.admin_owner_props() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', x.id, 'owner_id', x.owner_id, 'owner', o.full_name, 'deal', x.deal, 'type', x.type, 'rooms', x.rooms, 'district', x.district,
      'city', x.city, 'price', x.price, 'status', x.status, 'published_at', x.published_at, 'created_at', x.created_at, 'photo', x.photos->>0,
      'share_token', x.share_token, 'alo_consent_at', x.alo_consent_at, 'alo_nodup', x.alo_nodup,
      'mod_hidden_at', x.mod_hidden_at, 'mod_reason', x.mod_reason, 'mod_by_block', x.mod_by_block,
      'views', (select count(*) from public.property_views v where v.property_id = x.id)) order by x.created_at desc)
    from public.properties x join public.profiles o on o.id = x.owner_id where x.by_owner), '[]'::jsonb);
end $$;

-- 8. Actions (each one is written to admin_log)
-- Plans for every service; the plan must fit the account kind. Replaces 009's version (same signature).
create or replace function public.admin_set_plan(uid uuid, new_plan text, until timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
declare k text; old_plan text; old_until timestamptz;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select kind, plan, paid_until into k, old_plan, old_until from public.profiles where id = uid;
  if k is null then raise exception 'no such account'; end if;
  if not ((k = 'broker' and new_plan in ('free','start','sec','ag'))
       or (k = 'owner' and new_plan in ('ofree','oplus'))
       or (k = 'developer' and new_plan in ('bpilot'))) then raise exception 'bad plan for %', k; end if;
  update public.profiles set plan = new_plan, paid_until = until, updated_at = now() where id = uid;
  if k = 'owner' then
    update public.secretary_settings set enabled = (new_plan = 'oplus' and until > now()) where owner_id = uid;
  end if;
  perform private.admin_note(uid, null, case k when 'owner' then 'owner' when 'developer' then 'build' else 'pro' end, 'plan',
    jsonb_build_object('from', old_plan, 'to', new_plan, 'from_until', old_until, 'until', until));
end $$;

create or replace function public.admin_gift_days(uid uuid, days int) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare k text; u timestamptz;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if days not between 1 and 366 then raise exception 'bad days'; end if;
  select kind into k from public.profiles where id = uid;
  if k <> 'owner' then raise exception 'only owners'; end if;
  update public.profiles
     set plan = 'oplus', paid_until = greatest(coalesce(paid_until, now()), now()) + make_interval(days => days), updated_at = now()
   where id = uid returning paid_until into u;
  update public.secretary_settings set enabled = true where owner_id = uid;
  perform private.admin_note(uid, null, 'owner', 'gift', jsonb_build_object('days', days, 'until', u));
  return u;
end $$;

create or replace function public.admin_hide_property(pid uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(trim(reason), '') = '' then raise exception 'reason required'; end if;
  update public.properties
     set mod_hidden_at = now(), mod_reason = left(trim(reason), 500), mod_by_block = false, on_portal = false,
         published_at = case when by_owner then null else published_at end
   where id = pid returning owner_id into o;
  if o is null then raise exception 'no such property'; end if;
  perform private.admin_note(o, pid, 'owner', 'hide', jsonb_build_object('reason', reason));
end $$;

create or replace function public.admin_restore_property(pid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.properties
     set mod_hidden_at = null, mod_reason = null, mod_by_block = false, on_portal = true,
         published_at = case when by_owner then now() else published_at end
   where id = pid returning owner_id into o;
  if o is null then raise exception 'no such property'; end if;
  perform private.admin_note(o, pid, 'owner', 'restore', '{}'::jsonb);
end $$;

create or replace function public.admin_block(uid uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if coalesce(trim(reason), '') = '' then raise exception 'reason required'; end if;
  if uid = auth.uid() then raise exception 'cannot block yourself'; end if;
  update public.profiles set blocked_at = now(), blocked_reason = left(trim(reason), 500), updated_at = now() where id = uid;
  update public.properties
     set mod_hidden_at = now(), mod_reason = left(trim(reason), 500), mod_by_block = true, on_portal = false,
         published_at = case when by_owner then null else published_at end
   where owner_id = uid and mod_hidden_at is null and (published_at is not null or on_portal);
  update public.secretary_settings set enabled = false where owner_id = uid;
  perform private.admin_note(uid, null, 'owner', 'block', jsonb_build_object('reason', reason));
end $$;

create or replace function public.admin_unblock(uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare pl text; pu timestamptz;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.profiles set blocked_at = null, blocked_reason = null, updated_at = now() where id = uid returning plan, paid_until into pl, pu;
  update public.properties
     set mod_hidden_at = null, mod_reason = null, mod_by_block = false, on_portal = true,
         published_at = case when by_owner then now() else published_at end
   where owner_id = uid and mod_by_block;
  update public.secretary_settings set enabled = (pl = 'oplus' and pu > now()) or pl in ('sec','ag') where owner_id = uid;
  perform private.admin_note(uid, null, 'owner', 'unblock', '{}'::jsonb);
end $$;

create or replace function public.admin_set_rada(uid uuid, on_ boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  insert into public.secretary_settings (owner_id, enabled) values (uid, on_)
    on conflict (owner_id) do update set enabled = excluded.enabled;
  perform private.admin_note(uid, null, 'owner', case when on_ then 'rada_on' else 'rada_off' end, '{}'::jsonb);
end $$;

-- Trash: the existing 14-day soft delete (053); null takes the account back out.
create or replace function public.admin_trash(uid uuid, on_ boolean) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare at timestamptz := case when on_ then now() + interval '14 days' end;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if uid = auth.uid() then raise exception 'cannot delete yourself'; end if;
  update public.profiles set delete_at = at, updated_at = now() where id = uid;
  if on_ then update public.secretary_settings set enabled = false where owner_id = uid; end if;
  perform private.admin_note(uid, null, 'owner', case when on_ then 'trash' else 'untrash' end, jsonb_build_object('delete_at', at));
  return at;
end $$;

-- Free-form note from the panel (e.g. a password reset email was sent).
create or replace function public.admin_note(uid uuid, act text, details jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if act not in ('reset_pw','mail','view_as') then raise exception 'bad action'; end if;
  perform private.admin_note(uid, null, 'owner', act, details);
end $$;

create or replace function public.admin_log_list(lim int default 200) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('at', l.created_at, 'service', l.service, 'action', l.action, 'details', l.details,
      'target', l.target_id, 'target_name', (select full_name from public.profiles where id = l.target_id),
      'admin', (select full_name from public.profiles where id = l.admin_id)) order by l.created_at desc)
    from (select * from public.admin_log order by created_at desc limit least(greatest(lim, 1), 1000)) l), '[]'::jsonb);
end $$;

-- 9. Grants
do $$ declare f text; begin
  foreach f in array array[
    'admin_stats()','admin_owners()','admin_owner(uuid)','admin_owner_snapshot(uuid)','admin_conv_messages(uuid)',
    'admin_set_plan(uuid,text,timestamptz)','admin_gift_days(uuid,int)','admin_hide_property(uuid,text)','admin_restore_property(uuid)',
    'admin_block(uuid,text)','admin_unblock(uuid)','admin_set_rada(uuid,boolean)','admin_trash(uuid,boolean)',
    'admin_note(uuid,text,jsonb)','admin_log_list(int)','admin_owner_props()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke all on function private.admin_note(uuid, uuid, text, text, jsonb) from public, anon, authenticated;

select public.is_admin() as me_admin, (select count(*) from public.profiles where kind = 'owner') as owners;
