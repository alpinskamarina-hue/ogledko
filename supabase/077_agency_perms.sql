-- Доступы в агенции (2026-12-17): ръководителят (собственик или мениджър) дава на агент отделни права.
-- Ключове в agency_members.perms:
--   clients — клиенти, задачи, огледи, подборки, оферти и разговори на всички агенти (вижда и води)
--   deals   — сделки, комисиони и документи по сделки на агенцията
--   props   — променя всички имоти на агенцията (не само своите)
--   invite  — кани агенти (връзка и покана по ник)
--   page    — редактира страницата на агенцията /a/<slug>/
-- Собственикът и мениджърите имат всичко, както досега.

alter table public.agency_members add column if not exists perms text[] not null default '{}';
alter table public.agency_members drop constraint if exists agency_members_perms_check;
alter table public.agency_members add constraint agency_members_perms_check
  check (perms <@ array['clients','deals','props','invite','page']::text[]);

-- uid = собственикът на реда. Вярно за мен, за ръководителя и за агент с право k в същата агенция.
create or replace function public.ag_can(uid uuid, k text) returns boolean
language sql stable security definer set search_path = '' as $$
  select uid = auth.uid() or exists (
    select 1 from public.agency_members a join public.agency_members b on b.agency_id = a.agency_id
    where a.user_id = auth.uid() and b.user_id = uid and (a.role in ('owner','manager') or k = any(a.perms)))
$$;
create or replace function public.ag_can_folder(f text, k text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if f is null or f !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  return public.ag_can(f::uuid, k);
end $$;
revoke all on function public.ag_can(uuid, text), public.ag_can_folder(text, text) from public, anon;
grant execute on function public.ag_can(uuid, text), public.ag_can_folder(text, text) to authenticated;

-- Политики: същите като в 023, но с ag_can вместо can_manage.
drop policy if exists "own clients" on public.clients;
create policy "own clients" on public.clients for all to authenticated
  using (public.ag_can(owner_id, 'clients')) with check (public.ag_can(owner_id, 'clients'));

drop policy if exists "own tasks" on public.client_tasks;
create policy "own tasks" on public.client_tasks for all to authenticated
  using (public.ag_can(owner_id, 'clients'))
  with check (public.ag_can(owner_id, 'clients') and exists (select 1 from public.clients c where c.id = client_id and public.ag_can(c.owner_id, 'clients')));

drop policy if exists "own showings" on public.showings;
create policy "own showings" on public.showings for all to authenticated
  using (public.ag_can(owner_id, 'clients'))
  with check (public.ag_can(owner_id, 'clients') and exists (select 1 from public.clients c where c.id = client_id and public.ag_can(c.owner_id, 'clients')));

drop policy if exists "own properties write" on public.properties;
drop policy if exists "own properties update" on public.properties;
drop policy if exists "own properties delete" on public.properties;
create policy "own properties write" on public.properties for insert to authenticated with check (public.ag_can(owner_id, 'props'));
create policy "own properties update" on public.properties for update to authenticated using (public.ag_can(owner_id, 'props')) with check (public.ag_can(owner_id, 'props'));
create policy "own properties delete" on public.properties for delete to authenticated using (public.ag_can(owner_id, 'props'));

drop policy if exists "own conversations" on public.conversations;
create policy "own conversations" on public.conversations for all to authenticated
  using (public.ag_can(owner_id, 'clients')) with check (public.ag_can(owner_id, 'clients'));
drop policy if exists "own messages" on public.messages;
create policy "own messages" on public.messages for select to authenticated using (public.ag_can(owner_id, 'clients'));
drop policy if exists "own views" on public.property_views;
create policy "own views" on public.property_views for select to authenticated using (public.ag_can(owner_id, 'props'));

drop policy if exists "own selections" on public.selections;
create policy "own selections" on public.selections for all to authenticated
  using (public.ag_can(owner_id, 'clients')) with check (public.ag_can(owner_id, 'clients'));

drop policy if exists "own offers" on public.offers;
create policy "own offers" on public.offers for all to authenticated
  using (public.ag_can(owner_id, 'clients'))
  with check (public.ag_can(owner_id, 'clients')
    and exists (select 1 from public.clients c where c.id = client_id and public.ag_can(c.owner_id, 'clients'))
    and exists (select 1 from public.properties p where p.id = property_id and public.same_agency(p.owner_id)));

drop policy if exists "own deals" on public.deals;
create policy "own deals" on public.deals for all to authenticated
  using (public.ag_can(owner_id, 'deals'))
  with check (public.ag_can(owner_id, 'deals')
    and (client_id is null or exists (select 1 from public.clients c where c.id = client_id and (public.ag_can(c.owner_id, 'deals') or public.ag_can(c.owner_id, 'clients'))))
    and (property_id is null or exists (select 1 from public.properties p where p.id = property_id and public.same_agency(p.owner_id))));

drop policy if exists "own deal docs select" on storage.objects;
drop policy if exists "own deal docs delete" on storage.objects;
create policy "own deal docs select" on storage.objects for select to authenticated
  using (bucket_id = 'deal-docs' and public.ag_can_folder((storage.foldername(name))[1], 'deals'));
create policy "own deal docs delete" on storage.objects for delete to authenticated
  using (bucket_id = 'deal-docs' and public.ag_can_folder((storage.foldername(name))[1], 'deals'));

-- Състояние на агенцията: права на всеки член и моите права; връзката и поканите — и за агент с invite.
create or replace function public.agency_state() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare m public.agency_members; a public.agencies; inv boolean;
begin
  select * into m from public.agency_members where user_id = auth.uid();
  if not found then return null; end if;
  select * into a from public.agencies where id = m.agency_id;
  inv := m.role in ('owner','manager') or 'invite' = any(m.perms);
  return jsonb_build_object('id', a.id, 'name', a.name, 'role', m.role,
    'perms', case when m.role in ('owner','manager') then to_jsonb(array['clients','deals','props','invite','page']) else to_jsonb(m.perms) end,
    'invite_code', case when inv then a.invite_code end,
    'members', (select jsonb_agg(jsonb_build_object('user_id', x.user_id, 'role', x.role, 'joined_at', x.joined_at, 'perms', to_jsonb(x.perms),
        'name', coalesce(p.full_name, ''), 'email', u.email, 'handle', p.handle, 'photo', p.photo_path) order by x.role <> 'owner', x.role <> 'manager', p.full_name)
      from public.agency_members x left join public.profiles p on p.id = x.user_id left join auth.users u on u.id = x.user_id
      where x.agency_id = a.id),
    'invited', case when inv then coalesce((select jsonb_agg(jsonb_build_object('user_id', i.user_id,
        'name', coalesce(p.full_name, ''), 'handle', p.handle, 'photo', p.photo_path) order by i.created_at)
      from public.agency_invites i left join public.profiles p on p.id = i.user_id where i.agency_id = a.id), '[]'::jsonb) end);
end $$;

-- Собственикът дава права на агенти; мениджърът — също, но само на агенти.
create or replace function public.set_member_perms(p_user uuid, p_perms text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me public.agency_members; t public.agency_members; ok text[];
begin
  select * into me from public.agency_members where user_id = auth.uid();
  select * into t from public.agency_members where user_id = p_user;
  if me.agency_id is null or t.agency_id is distinct from me.agency_id or me.role not in ('owner','manager') then raise exception 'not allowed'; end if;
  if t.role <> 'agent' then raise exception 'only agents get separate access'; end if;
  ok := array(select distinct x from unnest(coalesce(p_perms, '{}')) x where x = any(array['clients','deals','props','invite','page']) order by 1);
  update public.agency_members set perms = ok where user_id = p_user;
  return public.agency_state();
end $$;

-- При смяна на ролята правата се нулират (мениджърът има всичко, а върнатият агент започва начисто).
create or replace function public.set_member_role(p_user uuid, p_role text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if p_role not in ('manager','agent') then raise exception 'bad role'; end if;
  if p_user = auth.uid() then raise exception 'cannot change own role'; end if;
  if not exists (select 1 from public.agency_members a join public.agency_members b on b.agency_id = a.agency_id
    where a.user_id = auth.uid() and a.role = 'owner' and b.user_id = p_user) then raise exception 'not allowed'; end if;
  update public.agency_members set role = p_role, perms = '{}' where user_id = p_user and role <> p_role;
  return public.agency_state();
end $$;

create or replace function public.invite_broker(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and (role in ('owner','manager') or 'invite' = any(perms));
  if aid is null then raise exception 'not allowed'; end if;
  if p_user = auth.uid() or not exists (select 1 from public.profiles where id = p_user) then raise exception 'bad user'; end if;
  if exists (select 1 from public.agency_members where user_id = p_user) then raise exception 'already in an agency'; end if;
  insert into public.agency_invites(agency_id, user_id, invited_by) values (aid, p_user, auth.uid())
    on conflict (agency_id, user_id) do nothing;
  return public.agency_state();
end $$;

create or replace function public.cancel_invite(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.agency_invites i using public.agency_members m
    where m.user_id = auth.uid() and (m.role in ('owner','manager') or 'invite' = any(m.perms)) and i.agency_id = m.agency_id and i.user_id = p_user;
  return public.agency_state();
end $$;

create or replace function public.page_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare aid uuid; r text; pm text[]; since timestamptz := now() - interval '30 days'; res jsonb;
begin
  select agency_id, role, perms into aid, r, pm from public.agency_members where user_id = auth.uid();
  res := jsonb_build_object('b', jsonb_build_object(
    'views', (select count(*) from public.page_views where kind = 'b' and ref = auth.uid() and at >= since),
    'leads', (select count(*) from public.clients where owner_id = auth.uid() and source = 'Страница' and created_at >= since),
    'reviews', (select count(*) from public.reviews where broker_id = auth.uid() and status = 'pub')));
  if aid is not null and (r in ('owner','manager') or 'page' = any(pm)) then
    res := res || jsonb_build_object('a', jsonb_build_object(
      'views', (select count(*) from public.page_views where kind = 'a' and ref = aid and at >= since),
      'leads', (select count(*) from public.clients c join public.agency_members m on m.user_id = c.owner_id
                 where m.agency_id = aid and c.source = 'Страница на агенцията' and c.created_at >= since),
      'showings', (select count(*) from public.showings s join public.agency_members m on m.user_id = s.owner_id
                 join public.clients c on c.id = s.client_id
                 where m.agency_id = aid and c.source in ('Страница на агенцията','Страница') and s.created_at >= since),
      'reviews', (select count(*) from public.reviews v join public.agency_members m on m.user_id = v.broker_id where m.agency_id = aid and v.status = 'pub'),
      'no_photo', (select count(*) from public.agency_members m join public.profiles p on p.id = m.user_id where m.agency_id = aid and p.photo_path is null)));
  end if;
  return res;
end $$;

create or replace function public.agency_page_get() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare aid uuid; a public.agencies;
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and (role in ('owner','manager') or 'page' = any(perms));
  if aid is null then return null; end if;
  select * into a from public.agencies where id = aid;
  return to_jsonb(a) - 'invite_code' - 'created_by' - 'lead_rr';
end $$;

create or replace function public.agency_page_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid; a public.agencies; t text;
  tx text[] := array['slogan','about','city','areas','firm','member','addr','hours','phone','email','wa','viber','tg','fb','ig','web','logo_path','cover_path'];
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and (role in ('owner','manager') or 'page' = any(perms));
  if aid is null then raise exception 'not allowed'; end if;
  select * into a from public.agencies where id = aid;
  if p ? 'slug' then
    if not public.agency_slug_free(p->>'slug') then raise exception 'slug taken'; end if;
    update public.agencies set slug = p->>'slug' where id = aid;
  end if;
  foreach t in array tx loop
    if p ? t then execute format('update public.agencies set %I = nullif(trim($1), %L) where id = $2', t, '') using p->>t, aid; end if;
  end loop;
  if p ? 'about' and (p->>'about') is distinct from a.about then update public.agencies set about_tr = null where id = aid; end if;
  if p ? 'about_tr' then update public.agencies set about_tr = p->'about_tr' where id = aid; end if;
  if p ? 'eik' then
    update public.agencies set eik = nullif(regexp_replace(p->>'eik', '\D', '', 'g'), ''),
      eik_ok = case when nullif(regexp_replace(p->>'eik', '\D', '', 'g'), '') is not distinct from a.eik then a.eik_ok else false end where id = aid;
  end if;
  if p ? 'since_year' then update public.agencies set since_year = nullif(p->>'since_year', '')::int where id = aid; end if;
  if p ? 'deals_before' then update public.agencies set deals_before = nullif(p->>'deals_before', '')::int where id = aid; end if;
  if p ? 'services' then update public.agencies set services = coalesce(array(select jsonb_array_elements_text(p->'services')), '{}') where id = aid; end if;
  if p ? 'langs' then update public.agencies set langs = coalesce(array(select jsonb_array_elements_text(p->'langs')), '{}') where id = aid; end if;
  foreach t in array array['show_sold','show_prices','show_reviews','indexable'] loop
    if p ? t then execute format('update public.agencies set %I = $1 where id = $2', t) using (p->>t)::boolean, aid; end if;
  end loop;
  if p ? 'lead_mode' then update public.agencies set lead_mode = p->>'lead_mode' where id = aid; end if;
  if p ? 'published' then
    update public.agencies set published = (p->>'published')::boolean,
      published_at = case when (p->>'published')::boolean then coalesce(published_at, now()) else published_at end where id = aid;
  end if;
  return public.agency_page_get();
end $$;


revoke all on function public.set_member_perms(uuid, text[]) from public, anon;
grant execute on function public.set_member_perms(uuid, text[]) to authenticated;

select count(*) as members, count(*) filter (where perms <> '{}') as with_perms from public.agency_members;
