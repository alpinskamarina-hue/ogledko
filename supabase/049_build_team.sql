-- Огледко Build, шаг 12 (2026-12-05): команда и роли.
-- The developer (owner of the projects) invites colleagues by a link. Roles:
--   head       руководител продажби — everything except the team (prices, units, brokers, deals, money)
--   manager    мениджър продажби    — reservations, deals, brokers' clients, inquiries, buyers; no prices/structure/money
--   accountant счетоводител         — payments, commissions, documents; reads sales; no reservations/prices
--   site       технически ръководител — construction updates only (+ chessboard to read)
-- A member gets all the owner's projects or only the chosen ones. Access is checked in the database:
-- dev_mine(pid) now means «may open the project» (owner or member); writes use dev_can_<area>(pid).

-- 1. Team
create table if not exists public.dev_team (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null check (role in ('head','manager','accountant','site')),
  name text not null check (length(name) between 1 and 120),
  contact text check (length(contact) <= 120),
  projects uuid[],                                    -- null = all projects of the owner
  code text unique default replace(gen_random_uuid()::text, '-', ''),
  status text not null default 'invited' check (status in ('invited','active','removed')),
  created_at timestamptz not null default now(),
  joined_at timestamptz,
  unique (owner_id, user_id)
);
create index if not exists dev_team_user_idx on public.dev_team(user_id) where status = 'active';
alter table public.dev_team enable row level security;
drop policy if exists "dev team owner" on public.dev_team;
create policy "dev team owner" on public.dev_team for select to authenticated
  using (owner_id = (select auth.uid()) or user_id = (select auth.uid()));
revoke all on public.dev_team from anon;
revoke insert, update, delete on public.dev_team from authenticated;
grant select on public.dev_team to authenticated;

-- 2. Role and access helpers
create or replace function public.dev_role(pid uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case when p.owner_id = (select auth.uid()) then 'owner'
    else (select t.role from public.dev_team t where t.owner_id = p.owner_id and t.user_id = (select auth.uid())
           and t.status = 'active' and (t.projects is null or p.id = any(t.projects)) limit 1) end
  from public.dev_projects p where p.id = pid;
$$;
create or replace function public.dev_mine(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.dev_role(pid) is not null;
$$;
create or replace function public.dev_can(pid uuid, area text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(case area
    when 'manage' then r in ('owner','head')
    when 'price'  then r in ('owner','head')
    when 'sales'  then r in ('owner','head','manager')
    when 'money'  then r in ('owner','head','accountant')
    when 'docs'   then r in ('owner','head','manager','accountant')
    when 'read'   then r in ('owner','head','manager','accountant')
    when 'site'   then r in ('owner','head','site')
    else false end, false)
  from (select public.dev_role(pid) as r) x;
$$;
create or replace function public.dev_can_manage(pid uuid) returns boolean language sql stable set search_path = '' as $$ select public.dev_can(pid, 'manage') $$;
create or replace function public.dev_can_price(pid uuid)  returns boolean language sql stable set search_path = '' as $$ select public.dev_can(pid, 'price') $$;
create or replace function public.dev_can_sales(pid uuid)  returns boolean language sql stable set search_path = '' as $$ select public.dev_can(pid, 'sales') $$;
create or replace function public.dev_can_money(pid uuid)  returns boolean language sql stable set search_path = '' as $$ select public.dev_can(pid, 'money') $$;
create or replace function public.dev_can_docs(pid uuid)   returns boolean language sql stable set search_path = '' as $$ select public.dev_can(pid, 'docs') $$;
create or replace function public.dev_can_read(pid uuid)   returns boolean language sql stable set search_path = '' as $$ select public.dev_can(pid, 'read') $$;
create or replace function public.dev_can_site(pid uuid)   returns boolean language sql stable set search_path = '' as $$ select public.dev_can(pid, 'site') $$;
revoke execute on function public.dev_role(uuid), public.dev_can(uuid, text), public.dev_can_manage(uuid), public.dev_can_price(uuid), public.dev_can_sales(uuid),
  public.dev_can_money(uuid), public.dev_can_docs(uuid), public.dev_can_read(uuid), public.dev_can_site(uuid) from public, anon;
grant execute on function public.dev_role(uuid), public.dev_can(uuid, text), public.dev_can_manage(uuid), public.dev_can_price(uuid), public.dev_can_sales(uuid),
  public.dev_can_money(uuid), public.dev_can_docs(uuid), public.dev_can_read(uuid), public.dev_can_site(uuid) to authenticated;

-- 3. Table policies by area
-- projects: the owner keeps full rights; members read; head edits settings
drop policy if exists "dev projects team read" on public.dev_projects;
create policy "dev projects team read" on public.dev_projects for select to authenticated using (public.dev_mine(id));
drop policy if exists "dev projects head update" on public.dev_projects;
create policy "dev projects head update" on public.dev_projects for update to authenticated using (public.dev_can_manage(id)) with check (public.dev_can_manage(id));
-- only the owner may hand a project over: a head editing settings cannot change owner_id
create or replace function public.dev_project_owner_lock() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.owner_id is distinct from old.owner_id then raise exception 'Няма достъп'; end if;
  return new;
end $$;
drop trigger if exists dev_project_owner_lock on public.dev_projects;
create trigger dev_project_owner_lock before update of owner_id on public.dev_projects
  for each row execute function public.dev_project_owner_lock();
-- reservations: sales roles read (not the site role)
drop policy if exists "dev reservations own" on public.dev_reservations;
create policy "dev reservations own" on public.dev_reservations for select to authenticated using (public.dev_can_read(project_id));
-- buildings and units: everyone in the project reads; owner/head change
drop policy if exists "dev buildings own" on public.dev_buildings;
drop policy if exists "dev buildings read" on public.dev_buildings;
create policy "dev buildings read" on public.dev_buildings for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev buildings write" on public.dev_buildings;
create policy "dev buildings write" on public.dev_buildings for all to authenticated using (public.dev_can_manage(project_id)) with check (public.dev_can_manage(project_id));
drop policy if exists "dev units own" on public.dev_units;
drop policy if exists "dev units read" on public.dev_units;
create policy "dev units read" on public.dev_units for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev units write" on public.dev_units;
create policy "dev units write" on public.dev_units for all to authenticated using (public.dev_can_manage(project_id)) with check (public.dev_can_manage(project_id));
-- promotions
drop policy if exists "dev promos own" on public.dev_promos;
drop policy if exists "dev promos read" on public.dev_promos;
create policy "dev promos read" on public.dev_promos for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev promos write" on public.dev_promos;
create policy "dev promos write" on public.dev_promos for all to authenticated using (public.dev_can_price(project_id)) with check (public.dev_can_price(project_id));
-- construction updates
drop policy if exists "dev updates owner" on public.dev_updates;
drop policy if exists "dev updates read" on public.dev_updates;
create policy "dev updates read" on public.dev_updates for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev updates write" on public.dev_updates;
create policy "dev updates write" on public.dev_updates for all to authenticated using (public.dev_can_site(project_id)) with check (public.dev_can_site(project_id));
-- sales data: not for the site role
drop policy if exists "dev partners owner" on public.dev_partners;
create policy "dev partners owner" on public.dev_partners for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev leads owner" on public.dev_leads;
create policy "dev leads owner" on public.dev_leads for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev inquiries owner read" on public.dev_inquiries;
create policy "dev inquiries owner read" on public.dev_inquiries for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev inquiries owner update" on public.dev_inquiries;
create policy "dev inquiries owner update" on public.dev_inquiries for update to authenticated using (public.dev_can_sales(project_id)) with check (public.dev_can_sales(project_id));
drop policy if exists "dev rada chats owner read" on public.dev_rada_chats;
create policy "dev rada chats owner read" on public.dev_rada_chats for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev commissions own read" on public.dev_commissions;
create policy "dev commissions own read" on public.dev_commissions for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev deals own read" on public.dev_deals;
create policy "dev deals own read" on public.dev_deals for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev deals own update" on public.dev_deals;
create policy "dev deals own update" on public.dev_deals for update to authenticated using (public.dev_can_sales(project_id)) with check (public.dev_can_sales(project_id));
drop policy if exists "dev payments own read" on public.dev_payments;
create policy "dev payments own read" on public.dev_payments for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev payments own update" on public.dev_payments;
create policy "dev payments own update" on public.dev_payments for update to authenticated using (public.dev_can_money(project_id)) with check (public.dev_can_money(project_id));
-- deal documents and buyer messages
drop policy if exists "dev docs own read" on public.dev_deal_docs;
create policy "dev docs own read" on public.dev_deal_docs for select to authenticated using (public.dev_can_docs(project_id));
drop policy if exists "dev docs own insert" on public.dev_deal_docs;
create policy "dev docs own insert" on public.dev_deal_docs for insert to authenticated
  with check (public.dev_can_docs(project_id) and split_part(path, '/', 1) = (select auth.uid())::text
    and exists (select 1 from public.dev_deals d where d.id = deal_id and d.project_id = dev_deal_docs.project_id));
drop policy if exists "dev docs own update" on public.dev_deal_docs;
create policy "dev docs own update" on public.dev_deal_docs for update to authenticated using (public.dev_can_docs(project_id)) with check (public.dev_can_docs(project_id));
drop policy if exists "dev docs own delete" on public.dev_deal_docs;
create policy "dev docs own delete" on public.dev_deal_docs for delete to authenticated using (public.dev_can_docs(project_id));
drop policy if exists "dev bmsg own read" on public.dev_buyer_msgs;
create policy "dev bmsg own read" on public.dev_buyer_msgs for select to authenticated using (public.dev_can_read(project_id));
drop policy if exists "dev bmsg own insert" on public.dev_buyer_msgs;
create policy "dev bmsg own insert" on public.dev_buyer_msgs for insert to authenticated
  with check (sender = 'dev' and public.dev_can_docs(project_id)
    and exists (select 1 from public.dev_deals d where d.id = deal_id and d.project_id = dev_buyer_msgs.project_id));
drop policy if exists "dev bmsg own update" on public.dev_buyer_msgs;
create policy "dev bmsg own update" on public.dev_buyer_msgs for update to authenticated using (public.dev_can_read(project_id)) with check (public.dev_can_read(project_id));
-- documents uploaded by any team member: path <uploader>/<deal id>/<file>
drop policy if exists "build docs team read" on storage.objects;
create policy "build docs team read" on storage.objects for select to authenticated
  using (bucket_id = 'build-docs' and exists (select 1 from public.dev_deals d where d.id::text = (storage.foldername(name))[2] and public.dev_can_docs(d.project_id)));
drop policy if exists "build docs team delete" on storage.objects;
create policy "build docs team delete" on storage.objects for delete to authenticated
  using (bucket_id = 'build-docs' and exists (select 1 from public.dev_deals d where d.id::text = (storage.foldername(name))[2] and public.dev_can_docs(d.project_id)));

-- 4. Functions: the owner check inside becomes the check for the area. Same bodies, only public.dev_mine( is replaced.
do $$
declare x record; def text;
begin
  for x in select * from (values
    ('dev_reserve','sales'), ('dev_extend_reservation','sales'), ('dev_close_reservation','sales'),
    ('dev_partner_state','read'), ('dev_partner_set','manage'), ('dev_lead_set','sales'), ('dev_new_join_code','manage'),
    ('dev_publish','manage'), ('dev_create_deal','sales'), ('dev_deal_stage','sales'),
    ('dev_com_set','money'), ('dev_com_pay','money'), ('dev_bulk_price','price'), ('dev_buyer_new_link','sales')) v(fn, area)
  loop
    select pg_get_functiondef(p.oid) into def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = x.fn;
    if def is null then raise exception 'function % not found', x.fn; end if;
    if position('public.dev_mine(' in def) = 0 then raise exception 'no owner check in %', x.fn; end if;
    execute replace(def, 'public.dev_mine(', 'public.dev_can_' || x.area || '(');
  end loop;
end $$;

-- 5. Owner manages the team
create or replace function public.dev_team_invite(p_name text, p_contact text, p_role text, p_projects uuid[]) returns public.dev_team
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); t public.dev_team;
begin
  if not exists (select 1 from public.profiles where id = me and kind = 'developer') then raise exception 'Само за строители'; end if;
  if p_role not in ('head','manager','accountant','site') then raise exception 'Изберете роля'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Посочете име'; end if;
  if p_projects is not null and exists (select 1 from unnest(p_projects) x where not exists (select 1 from public.dev_projects p where p.id = x and p.owner_id = me)) then
    raise exception 'Няма достъп'; end if;
  if (select count(*) from public.dev_team where owner_id = me and status <> 'removed') >= 30 then raise exception 'Най-много 30 души в екипа'; end if;
  insert into public.dev_team(owner_id, role, name, contact, projects)
  values (me, p_role, left(trim(p_name), 120), nullif(left(trim(coalesce(p_contact, '')), 120), ''), case when cardinality(p_projects) > 0 then p_projects end)
  returning * into t;
  return t;
end $$;

create or replace function public.dev_team_set(p_id uuid, p_role text, p_projects uuid[], p_status text, p_new_code boolean default false) returns public.dev_team
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); t public.dev_team;
begin
  select * into t from public.dev_team where id = p_id and owner_id = me for update;
  if t.id is null then raise exception 'Няма достъп'; end if;
  if p_role is not null and p_role not in ('head','manager','accountant','site') then raise exception 'Изберете роля'; end if;
  if p_status is not null and p_status not in ('active','removed','invited') then raise exception 'bad status'; end if;
  if p_projects is not null and exists (select 1 from unnest(p_projects) x where not exists (select 1 from public.dev_projects p where p.id = x and p.owner_id = me)) then
    raise exception 'Няма достъп'; end if;
  update public.dev_team set role = coalesce(p_role, role),
    projects = case when p_projects is null then projects when cardinality(p_projects) = 0 then null else p_projects end,
    status = case when p_status = 'removed' then 'removed' when p_status = 'active' and user_id is not null then 'active' when p_status = 'invited' then 'invited' else status end,
    user_id = case when p_status = 'invited' then null else user_id end,
    code = case when p_new_code or p_status = 'invited' then replace(gen_random_uuid()::text, '-', '') else code end
  where id = t.id returning * into t;
  return t;
end $$;

-- «all projects» for a member: set p_projects to '{}' (empty array)
create or replace function public.dev_team_join(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); t public.dev_team; c text;
begin
  if me is null then raise exception 'Влезте в профила си'; end if;
  select * into t from public.dev_team where code = p_code and status = 'invited' for update;
  if t.id is null then raise exception 'Поканата е невалидна или вече е използвана'; end if;
  if t.owner_id = me then raise exception 'Това е вашият собствен екип'; end if;
  if not exists (select 1 from public.profiles where id = me and kind = 'developer') then raise exception 'Само за профил в Огледко Build'; end if;
  if exists (select 1 from public.dev_team where owner_id = t.owner_id and user_id = me and id <> t.id) then
    delete from public.dev_team where owner_id = t.owner_id and user_id = me and id <> t.id and status = 'removed';
    if exists (select 1 from public.dev_team where owner_id = t.owner_id and user_id = me and id <> t.id) then raise exception 'Вече сте в този екип'; end if;
  end if;
  update public.dev_team set user_id = me, status = 'active', joined_at = now(), code = replace(gen_random_uuid()::text, '-', '') where id = t.id returning * into t;
  select company into c from public.profiles where id = t.owner_id;
  return jsonb_build_object('company', c, 'role', t.role);
end $$;

-- invitation preview before sign-in (company and role only)
create or replace function public.dev_team_invite_info(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('company', pr.company, 'owner', pr.full_name, 'role', t.role, 'name', t.name)
  from public.dev_team t join public.profiles pr on pr.id = t.owner_id where t.code = p_code and t.status = 'invited';
$$;

-- the team with names and emails of the members (owner only); members see their own row
create or replace function public.dev_team_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'role', t.role, 'name', t.name, 'contact', t.contact, 'projects', t.projects,
    'code', t.code, 'status', t.status, 'created_at', t.created_at, 'joined_at', t.joined_at, 'user_id', t.user_id,
    'full_name', pr.full_name, 'email', u.email) order by t.created_at), '[]'::jsonb)
  from public.dev_team t left join public.profiles pr on pr.id = t.user_id left join auth.users u on u.id = t.user_id
  where t.owner_id = auth.uid() and t.status <> 'removed';
$$;

-- where I am a member: company of the owner and my role
create or replace function public.dev_my_teams() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'owner_id', t.owner_id, 'company', pr.company, 'owner', pr.full_name, 'role', t.role, 'projects', t.projects)), '[]'::jsonb)
  from public.dev_team t join public.profiles pr on pr.id = t.owner_id where t.user_id = auth.uid() and t.status = 'active';
$$;

revoke execute on function public.dev_team_invite(text, text, text, uuid[]), public.dev_team_set(uuid, text, uuid[], text, boolean),
  public.dev_team_join(text), public.dev_team_list(), public.dev_my_teams() from public, anon;
grant execute on function public.dev_team_invite(text, text, text, uuid[]), public.dev_team_set(uuid, text, uuid[], text, boolean),
  public.dev_team_join(text), public.dev_team_list(), public.dev_my_teams() to authenticated;
revoke execute on function public.dev_team_invite_info(text) from public;
grant execute on function public.dev_team_invite_info(text) to anon, authenticated;
