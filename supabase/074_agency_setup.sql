-- How a broker gets an agency (2026-12-16).
-- 1. profiles.work_mode: answer to Rada's first question "how do you work?" (solo / lead / agent).
-- 2. Admin (Pro → Brokers → card → «Агентство»): create an agency with the broker as owner, invite brokers
--    (each accepts on their own: the owner will see their clients), change roles / hand over the lead, verify the EIK.
--    Everything goes to admin_log.

alter table public.profiles add column if not exists work_mode text;
alter table public.profiles drop constraint if exists profiles_work_mode_check;
alter table public.profiles add constraint profiles_work_mode_check check (work_mode is null or work_mode in ('solo','lead','agent'));

-- The broker's agency as the admin sees it (null agency when there is none).
create or replace function public.admin_agency_get(uid uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare aid uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select agency_id into aid from public.agency_members where user_id = uid;
  if aid is null then
    return jsonb_build_object('agency', null, 'invites', (select coalesce(jsonb_agg(jsonb_build_object('agency', a.name, 'at', i.created_at)), '[]'::jsonb)
      from public.agency_invites i join public.agencies a on a.id = i.agency_id where i.user_id = uid));
  end if;
  return jsonb_build_object(
    'agency', (select jsonb_build_object('id', a.id, 'name', a.name, 'city', a.city, 'slug', a.slug, 'published', a.published,
        'eik', a.eik, 'eik_ok', a.eik_ok, 'firm', a.firm, 'created_at', a.created_at, 'invite_code', a.invite_code)
      from public.agencies a where a.id = aid),
    'role', (select role from public.agency_members where user_id = uid),
    'members', (select coalesce(jsonb_agg(jsonb_build_object('user_id', m.user_id, 'name', p.full_name, 'handle', p.handle, 'city', p.city, 'role', m.role)
        order by case m.role when 'owner' then 0 when 'manager' then 1 else 2 end, p.full_name), '[]'::jsonb)
      from public.agency_members m left join public.profiles p on p.id = m.user_id where m.agency_id = aid),
    'invited', (select coalesce(jsonb_agg(jsonb_build_object('user_id', i.user_id, 'name', p.full_name, 'handle', p.handle, 'at', i.created_at) order by i.created_at desc), '[]'::jsonb)
      from public.agency_invites i left join public.profiles p on p.id = i.user_id where i.agency_id = aid));
end $$;

-- Brokers to invite: by name, @handle, email or phone; shows who is already in an agency.
create or replace function public.admin_find_brokers(q text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s text := lower(trim(coalesce(q, '')));
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if length(s) < 2 then return '[]'::jsonb; end if;
  s := ltrim(s, '@');
  return (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
    select jsonb_build_object('id', p.id, 'name', p.full_name, 'handle', p.handle, 'city', p.city, 'agency', a.name) x
    from public.profiles p join auth.users u on u.id = p.id
      left join public.agency_members m on m.user_id = p.id left join public.agencies a on a.id = m.agency_id
    where coalesce(p.kind, 'broker') = 'broker'
      and (lower(coalesce(p.full_name, '')) like '%' || s || '%' or lower(coalesce(p.handle, '')) like s || '%'
        or lower(coalesce(u.email, '')) like s || '%' or regexp_replace(coalesce(p.phone, ''), '\D', '', 'g') like '%' || nullif(regexp_replace(s, '\D', '', 'g'), '') || '%')
    order by p.full_name limit 12) t);
end $$;

create or replace function public.admin_agency_create(uid uuid, p_name text, p_city text, p_eik text, p_eik_ok boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid; e text := nullif(regexp_replace(coalesce(p_eik, ''), '\D', '', 'g'), '');
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if nullif(trim(coalesce(p_name, '')), '') is null then raise exception 'name required'; end if;
  if not exists (select 1 from public.profiles where id = uid) then raise exception 'bad user'; end if;
  if exists (select 1 from public.agency_members where user_id = uid) then raise exception 'already in an agency'; end if;
  if e is not null and e !~ '^\d{9}(\d{4})?$' then raise exception 'bad eik'; end if;
  insert into public.agencies(name, created_by, city, eik, eik_ok) values (trim(p_name), uid, nullif(trim(coalesce(p_city, '')), ''), e, coalesce(p_eik_ok, false) and e is not null)
    returning id into aid;
  insert into public.agency_members(user_id, agency_id, role) values (uid, aid, 'owner');
  delete from public.agency_invites where user_id = uid;
  update public.profiles set work_mode = 'lead', agency = coalesce(nullif(agency, ''), trim(p_name)) where id = uid;
  perform private.admin_note(uid, null, 'pro', 'agency_create', jsonb_build_object('agency', trim(p_name), 'eik', e, 'eik_ok', coalesce(p_eik_ok, false)));
  return public.admin_agency_get(uid);
end $$;

-- Invitation from the admin on behalf of the agency: the broker accepts it in the cabinet (answer_invite).
create or replace function public.admin_agency_invite(p_agency uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare own uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.agencies where id = p_agency) then raise exception 'no agency'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'bad user'; end if;
  if exists (select 1 from public.agency_members where user_id = p_user) then raise exception 'already in an agency'; end if;
  select user_id into own from public.agency_members where agency_id = p_agency and role = 'owner' limit 1;
  -- shown to the broker as an invitation from the agency's owner
  insert into public.agency_invites(agency_id, user_id, invited_by) values (p_agency, p_user, coalesce(own, auth.uid())) on conflict (agency_id, user_id) do nothing;
  perform private.admin_note(p_user, null, 'pro', 'agency_invite', jsonb_build_object('agency', (select name from public.agencies where id = p_agency)));
  return public.admin_agency_get(own);
end $$;

create or replace function public.admin_agency_uninvite(p_agency uuid, p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare own uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  delete from public.agency_invites where agency_id = p_agency and user_id = p_user;
  select user_id into own from public.agency_members where agency_id = p_agency and role = 'owner' limit 1;
  return public.admin_agency_get(own);
end $$;

-- Role of a member; 'owner' hands over the lead (the old owner becomes manager).
create or replace function public.admin_agency_role(p_agency uuid, p_user uuid, p_role text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_role not in ('owner','manager','agent') then raise exception 'bad role'; end if;
  if not exists (select 1 from public.agency_members where agency_id = p_agency and user_id = p_user) then raise exception 'not a member'; end if;
  select user_id into old from public.agency_members where agency_id = p_agency and role = 'owner' limit 1;
  if p_role = 'owner' then
    if old is not null and old <> p_user then update public.agency_members set role = 'manager' where agency_id = p_agency and user_id = old; end if;
    update public.agency_members set role = 'owner' where agency_id = p_agency and user_id = p_user;
    update public.profiles set work_mode = 'lead' where id = p_user;
  else
    if old = p_user then raise exception 'hand over the lead first'; end if;
    update public.agency_members set role = p_role where agency_id = p_agency and user_id = p_user;
  end if;
  perform private.admin_note(p_user, null, 'pro', 'agency_role', jsonb_build_object('agency', (select name from public.agencies where id = p_agency), 'role', p_role));
  return public.admin_agency_get(p_user);
end $$;

-- EIK and the "Проверено от Огледко" mark (only the admin sets eik_ok).
create or replace function public.admin_agency_eik(p_agency uuid, p_eik text, p_ok boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare e text := nullif(regexp_replace(coalesce(p_eik, ''), '\D', '', 'g'), ''); own uuid;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if e is not null and e !~ '^\d{9}(\d{4})?$' then raise exception 'bad eik'; end if;
  update public.agencies set eik = e, eik_ok = coalesce(p_ok, false) and e is not null where id = p_agency;
  select user_id into own from public.agency_members where agency_id = p_agency and role = 'owner' limit 1;
  perform private.admin_note(own, null, 'pro', 'agency_eik', jsonb_build_object('agency', (select name from public.agencies where id = p_agency), 'eik', e, 'ok', coalesce(p_ok, false) and e is not null));
  return public.admin_agency_get(own);
end $$;

revoke all on function public.admin_agency_get(uuid), public.admin_find_brokers(text), public.admin_agency_create(uuid, text, text, text, boolean),
  public.admin_agency_invite(uuid, uuid), public.admin_agency_uninvite(uuid, uuid), public.admin_agency_role(uuid, uuid, text), public.admin_agency_eik(uuid, text, boolean) from public, anon;
grant execute on function public.admin_agency_get(uuid), public.admin_find_brokers(text), public.admin_agency_create(uuid, text, text, text, boolean),
  public.admin_agency_invite(uuid, uuid), public.admin_agency_uninvite(uuid, uuid), public.admin_agency_role(uuid, uuid, text), public.admin_agency_eik(uuid, text, boolean) to authenticated;

-- Brokers already in an agency get their answer filled in, so Rada does not ask them.
update public.profiles p set work_mode = case when m.role in ('owner','manager') then 'lead' else 'agent' end
  from public.agency_members m where m.user_id = p.id and p.work_mode is null;

select count(*) filter (where work_mode is not null) as answered, count(*) as profiles from public.profiles;
