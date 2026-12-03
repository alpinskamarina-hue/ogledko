-- Stage 8 of the CRM plan: agencies and roles. A broker can create an agency and invite colleagues.
-- Roles: owner (created it), manager, agent. Owner and managers see and edit everything of the agency;
-- agents see all agency properties (read-only unless their own) and only their own clients, showings and deals.
-- owner_id on every row stays "the responsible broker". Solo brokers are unaffected.

create table if not exists public.agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  created_by uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique default substr(md5(random()::text || clock_timestamp()::text), 1, 12),
  created_at timestamptz not null default now()
);
create table if not exists public.agency_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  role text not null check (role in ('owner','manager','agent')),
  joined_at timestamptz not null default now()
);
create index if not exists agency_members_agency_idx on public.agency_members(agency_id);
alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
revoke all on public.agencies from anon, authenticated;
revoke all on public.agency_members from anon, authenticated;

-- Access helpers. security definer so policies can read membership without RLS recursion.
create or replace function public.can_manage(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select uid = auth.uid() or exists (
    select 1 from public.agency_members a join public.agency_members b on b.agency_id = a.agency_id
    where a.user_id = auth.uid() and a.role in ('owner','manager') and b.user_id = uid)
$$;
create or replace function public.same_agency(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select uid = auth.uid() or exists (
    select 1 from public.agency_members a join public.agency_members b on b.agency_id = a.agency_id
    where a.user_id = auth.uid() and b.user_id = uid)
$$;
create or replace function public.can_manage_folder(f text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if f is null or f !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  return public.can_manage(f::uuid);
end $$;
revoke all on function public.can_manage(uuid), public.same_agency(uuid), public.can_manage_folder(text) from public, anon;
grant execute on function public.can_manage(uuid), public.same_agency(uuid), public.can_manage_folder(text) to authenticated;

-- Policies: own rows as before, plus rows of agency members for owner/manager.
drop policy if exists "own clients" on public.clients;
create policy "own clients" on public.clients for all to authenticated
  using (public.can_manage(owner_id)) with check (public.can_manage(owner_id));

drop policy if exists "own tasks" on public.client_tasks;
create policy "own tasks" on public.client_tasks for all to authenticated
  using (public.can_manage(owner_id))
  with check (public.can_manage(owner_id) and exists (select 1 from public.clients c where c.id = client_id and public.can_manage(c.owner_id)));

drop policy if exists "own showings" on public.showings;
create policy "own showings" on public.showings for all to authenticated
  using (public.can_manage(owner_id))
  with check (public.can_manage(owner_id) and exists (select 1 from public.clients c where c.id = client_id and public.can_manage(c.owner_id)));

-- Properties: everyone in the agency reads them, only the responsible broker or a lead changes them.
drop policy if exists "own properties" on public.properties;
drop policy if exists "agency properties read" on public.properties;
drop policy if exists "own properties write" on public.properties;
drop policy if exists "own properties update" on public.properties;
drop policy if exists "own properties delete" on public.properties;
create policy "agency properties read" on public.properties for select to authenticated using (public.same_agency(owner_id));
create policy "own properties write" on public.properties for insert to authenticated with check (public.can_manage(owner_id));
create policy "own properties update" on public.properties for update to authenticated using (public.can_manage(owner_id)) with check (public.can_manage(owner_id));
create policy "own properties delete" on public.properties for delete to authenticated using (public.can_manage(owner_id));

drop policy if exists "own conversations" on public.conversations;
create policy "own conversations" on public.conversations for all to authenticated
  using (public.can_manage(owner_id)) with check (public.can_manage(owner_id));
drop policy if exists "own messages" on public.messages;
create policy "own messages" on public.messages for select to authenticated using (public.can_manage(owner_id));
drop policy if exists "own views" on public.property_views;
create policy "own views" on public.property_views for select to authenticated using (public.can_manage(owner_id));
drop policy if exists "own prices" on public.property_prices;
create policy "own prices" on public.property_prices for select to authenticated using (public.same_agency(owner_id));

drop policy if exists "own selections" on public.selections;
create policy "own selections" on public.selections for all to authenticated
  using (public.can_manage(owner_id)) with check (public.can_manage(owner_id));

drop policy if exists "own offers" on public.offers;
create policy "own offers" on public.offers for all to authenticated
  using (public.can_manage(owner_id))
  with check (public.can_manage(owner_id)
    and exists (select 1 from public.clients c where c.id = client_id and public.can_manage(c.owner_id))
    and exists (select 1 from public.properties p where p.id = property_id and public.same_agency(p.owner_id)));

drop policy if exists "own deals" on public.deals;
create policy "own deals" on public.deals for all to authenticated
  using (public.can_manage(owner_id))
  with check (public.can_manage(owner_id)
    and (client_id is null or exists (select 1 from public.clients c where c.id = client_id and public.can_manage(c.owner_id)))
    and (property_id is null or exists (select 1 from public.properties p where p.id = property_id and public.same_agency(p.owner_id))));

drop policy if exists "own deal docs select" on storage.objects;
drop policy if exists "own deal docs delete" on storage.objects;
create policy "own deal docs select" on storage.objects for select to authenticated
  using (bucket_id = 'deal-docs' and public.can_manage_folder((storage.foldername(name))[1]));
create policy "own deal docs delete" on storage.objects for delete to authenticated
  using (bucket_id = 'deal-docs' and public.can_manage_folder((storage.foldername(name))[1]));

-- RPCs: the app manages the agency only through these.
create or replace function public.agency_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare m public.agency_members; a public.agencies;
begin
  select * into m from public.agency_members where user_id = auth.uid();
  if not found then return null; end if;
  select * into a from public.agencies where id = m.agency_id;
  return jsonb_build_object('id', a.id, 'name', a.name, 'role', m.role,
    'invite_code', case when m.role in ('owner','manager') then a.invite_code end,
    'members', (select jsonb_agg(jsonb_build_object('user_id', x.user_id, 'role', x.role, 'joined_at', x.joined_at,
        'name', coalesce(p.full_name, ''), 'email', u.email) order by x.role <> 'owner', x.role <> 'manager', p.full_name)
      from public.agency_members x left join public.profiles p on p.id = x.user_id left join auth.users u on u.id = x.user_id
      where x.agency_id = a.id));
end $$;

create or replace function public.create_agency(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.agency_members where user_id = auth.uid()) then raise exception 'already in an agency'; end if;
  insert into public.agencies(name, created_by) values (trim(p_name), auth.uid()) returning id into aid;
  insert into public.agency_members(user_id, agency_id, role) values (auth.uid(), aid, 'owner');
  return public.agency_state();
end $$;

create or replace function public.agency_preview(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', a.name, 'by', coalesce(p.full_name, ''))
  from public.agencies a left join public.profiles p on p.id = a.created_by where a.invite_code = p_code
$$;

create or replace function public.join_agency(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into aid from public.agencies where invite_code = p_code;
  if aid is null then raise exception 'invite not found'; end if;
  if exists (select 1 from public.agency_members where user_id = auth.uid()) then raise exception 'already in an agency'; end if;
  insert into public.agency_members(user_id, agency_id, role) values (auth.uid(), aid, 'agent');
  return public.agency_state();
end $$;

-- Owner changes roles (manager/agent). Owner or manager removes an agent; owner removes a manager.
-- Anyone but the owner can leave. Their clients, deals and properties stay with them.
create or replace function public.set_member_role(p_user uuid, p_role text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_role not in ('manager','agent') then raise exception 'bad role'; end if;
  if p_user = auth.uid() then raise exception 'cannot change own role'; end if;
  if not exists (select 1 from public.agency_members a join public.agency_members b on b.agency_id = a.agency_id
    where a.user_id = auth.uid() and a.role = 'owner' and b.user_id = p_user) then raise exception 'not allowed'; end if;
  update public.agency_members set role = p_role where user_id = p_user;
  return public.agency_state();
end $$;

create or replace function public.remove_member(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.agency_members; t public.agency_members;
begin
  select * into me from public.agency_members where user_id = auth.uid();
  select * into t from public.agency_members where user_id = p_user;
  if me.user_id is null or t.user_id is null or me.agency_id <> t.agency_id then raise exception 'not allowed'; end if;
  if t.role = 'owner' then raise exception 'the owner cannot leave'; end if;
  if not (p_user = auth.uid() or me.role = 'owner' or (me.role = 'manager' and t.role = 'agent')) then raise exception 'not allowed'; end if;
  delete from public.agency_members where user_id = p_user;
  return public.agency_state();
end $$;

create or replace function public.agency_update(p_name text, p_new_code boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and role = 'owner';
  if aid is null then raise exception 'not allowed'; end if;
  update public.agencies set name = coalesce(nullif(trim(p_name), ''), name),
    invite_code = case when p_new_code then substr(md5(random()::text || clock_timestamp()::text), 1, 12) else invite_code end
  where id = aid;
  return public.agency_state();
end $$;

revoke all on function public.agency_state(), public.create_agency(text), public.agency_preview(text), public.join_agency(text),
  public.set_member_role(uuid, text), public.remove_member(uuid), public.agency_update(text, boolean) from public, anon;
grant execute on function public.agency_state(), public.create_agency(text), public.agency_preview(text), public.join_agency(text),
  public.set_member_role(uuid, text), public.remove_member(uuid), public.agency_update(text, boolean) to authenticated;

select count(*) as agencies from public.agencies;
