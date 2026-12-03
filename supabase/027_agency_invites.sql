-- Invite a colleague into the agency by @nick: the owner or a manager finds them in "Colleagues",
-- presses "Invite", and the colleague sees the invitation in their cabinet (and in Telegram) and accepts or declines.

create table if not exists public.agency_invites (
  id bigint generated always as identity primary key,
  agency_id uuid not null references public.agencies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (agency_id, user_id)
);
create index if not exists agency_invites_user_idx on public.agency_invites(user_id);
alter table public.agency_invites enable row level security;
revoke all on public.agency_invites from anon, authenticated;

-- Agency state now also lists pending invitations (for the owner and managers).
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
        'name', coalesce(p.full_name, ''), 'email', u.email, 'handle', p.handle, 'photo', p.photo_path) order by x.role <> 'owner', x.role <> 'manager', p.full_name)
      from public.agency_members x left join public.profiles p on p.id = x.user_id left join auth.users u on u.id = x.user_id
      where x.agency_id = a.id),
    'invited', case when m.role in ('owner','manager') then coalesce((select jsonb_agg(jsonb_build_object('user_id', i.user_id,
        'name', coalesce(p.full_name, ''), 'handle', p.handle, 'photo', p.photo_path) order by i.created_at)
      from public.agency_invites i left join public.profiles p on p.id = i.user_id where i.agency_id = a.id), '[]'::jsonb) end);
end $$;

-- Owner or manager invites a broker who is not in any agency yet.
create or replace function public.invite_broker(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  select agency_id into aid from public.agency_members where user_id = auth.uid() and role in ('owner','manager');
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
    where m.user_id = auth.uid() and m.role in ('owner','manager') and i.agency_id = m.agency_id and i.user_id = p_user;
  return public.agency_state();
end $$;

-- Invitations waiting for me.
create or replace function public.my_invites() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'agency', a.name, 'by', coalesce(p.full_name, ''),
    'members', (select count(*) from public.agency_members x where x.agency_id = a.id)) order by i.created_at desc), '[]'::jsonb)
  from public.agency_invites i join public.agencies a on a.id = i.agency_id left join public.profiles p on p.id = i.invited_by
  where i.user_id = auth.uid()
$$;

-- Accept (join as an agent; other invitations are dropped) or decline.
create or replace function public.answer_invite(p_id bigint, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  select agency_id into aid from public.agency_invites where id = p_id and user_id = auth.uid();
  if aid is null then raise exception 'invite not found'; end if;
  if not p_accept then delete from public.agency_invites where id = p_id; return public.agency_state(); end if;
  if exists (select 1 from public.agency_members where user_id = auth.uid()) then raise exception 'already in an agency'; end if;
  insert into public.agency_members(user_id, agency_id, role) values (auth.uid(), aid, 'agent');
  delete from public.agency_invites where user_id = auth.uid();
  return public.agency_state();
end $$;

-- Joining by link also clears pending invitations.
create or replace function public.join_agency(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare aid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into aid from public.agencies where invite_code = p_code;
  if aid is null then raise exception 'invite not found'; end if;
  if exists (select 1 from public.agency_members where user_id = auth.uid()) then raise exception 'already in an agency'; end if;
  insert into public.agency_members(user_id, agency_id, role) values (auth.uid(), aid, 'agent');
  delete from public.agency_invites where user_id = auth.uid();
  return public.agency_state();
end $$;

-- Colleague search also tells whether the broker is already in some agency (then they cannot be invited).
create or replace function public.find_brokers(p_q text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare q text := lower(trim(leading '@' from trim(coalesce(p_q, ''))));
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if q !~ '^[a-z0-9_]{2,24}$' then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('id', p.id, 'handle', p.handle, 'name', p.full_name, 'agency', coalesce(a.name, p.agency), 'city', p.city,
      'photo', p.photo_path, 'langs', p.langs, 'about', p.about, 'phone', p.phone, 'wa', p.wa, 'viber', p.viber, 'tg', p.tg,
      'same', public.same_agency(p.id),
      'busy', exists (select 1 from public.agency_members z where z.user_id = p.id)) as x
    from public.profiles p
    left join public.agency_members m on m.user_id = p.id left join public.agencies a on a.id = m.agency_id
    where p.handle is not null and (p.handle = q or p.handle like q || '%')
    order by p.handle <> q, p.handle limit 8) s), '[]'::jsonb);
end $$;

revoke all on function public.invite_broker(uuid), public.cancel_invite(uuid), public.my_invites(), public.answer_invite(bigint, boolean) from public, anon;
grant execute on function public.invite_broker(uuid), public.cancel_invite(uuid), public.my_invites(), public.answer_invite(bigint, boolean) to authenticated;
