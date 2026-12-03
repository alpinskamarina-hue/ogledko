-- Broker profile: public card (photo, agency logo, messengers, languages, about), unique @nick,
-- working hours for viewings, vacation, and default commission. Used by the live link, selections, PDF and the secretary.

alter table public.profiles
  add column if not exists handle text,
  add column if not exists photo_path text,
  add column if not exists logo_path text,
  add column if not exists wa text,
  add column if not exists viber text,
  add column if not exists tg text,
  add column if not exists email_pub text,
  add column if not exists langs text[] not null default array['BG'],
  add column if not exists about text,
  -- {"0":null,"1":[9,20],...}: key = day of week (0 = Sunday), value = [start hour, end hour], viewings start from start to end-1 or null for a day off
  add column if not exists work_hours jsonb not null default '{"0":null,"1":[9,20],"2":[9,20],"3":[9,20],"4":[9,20],"5":[9,20],"6":[9,20]}'::jsonb,
  add column if not exists away_from date,
  add column if not exists away_to date,
  add column if not exists com_buyer_pct numeric(5,2) default 3,
  add column if not exists com_seller_pct numeric(5,2),
  add column if not exists com_rent_pct numeric(5,2) default 50,
  add column if not exists com_min_eur numeric(10,2),
  add column if not exists com_tell boolean not null default false;

-- The default is the old fixed schedule (9–20, Monday to Saturday), so nothing changes until the broker edits it.

alter table public.profiles drop constraint if exists profiles_handle_check;
alter table public.profiles add constraint profiles_handle_check check (handle is null or handle ~ '^[a-z0-9_]{3,24}$');
create unique index if not exists profiles_handle_key on public.profiles (handle);
alter table public.profiles drop constraint if exists profiles_about_check;
alter table public.profiles add constraint profiles_about_check check (about is null or length(about) <= 600);
alter table public.profiles drop constraint if exists profiles_com_check;
alter table public.profiles add constraint profiles_com_check check (
  (com_buyer_pct is null or com_buyer_pct between 0 and 100) and (com_seller_pct is null or com_seller_pct between 0 and 100)
  and (com_rent_pct is null or com_rent_pct between 0 and 200) and (com_min_eur is null or com_min_eur >= 0));

grant update (handle, photo_path, logo_path, wa, viber, tg, email_pub, langs, about, work_hours, away_from, away_to,
  com_buyer_pct, com_seller_pct, com_rent_pct, com_min_eur, com_tell) on public.profiles to authenticated;

-- Public bucket for broker photos and agency logos: <user id>/photo-*.jpg, <user id>/logo-*.png
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brokers', 'brokers', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "brokers own insert" on storage.objects;
create policy "brokers own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'brokers' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "brokers own update" on storage.objects;
create policy "brokers own update" on storage.objects for update to authenticated
  using (bucket_id = 'brokers' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "brokers own delete" on storage.objects;
create policy "brokers own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'brokers' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Is a nick free? true when nobody else has it.
create or replace function public.handle_free(p_handle text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where handle = lower(trim(leading '@' from p_handle)) and id <> auth.uid())
$$;

-- Find colleagues by @nick: exact match first, then nicks that start with it. Only the public card leaves the server.
create or replace function public.find_brokers(p_q text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare q text := lower(trim(leading '@' from trim(coalesce(p_q, ''))));
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if q !~ '^[a-z0-9_]{2,24}$' then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('id', p.id, 'handle', p.handle, 'name', p.full_name, 'agency', coalesce(a.name, p.agency), 'city', p.city,
      'photo', p.photo_path, 'langs', p.langs, 'about', p.about, 'phone', p.phone, 'wa', p.wa, 'viber', p.viber, 'tg', p.tg,
      'same', public.same_agency(p.id)) as x
    from public.profiles p
    left join public.agency_members m on m.user_id = p.id left join public.agencies a on a.id = m.agency_id
    where p.handle is not null and (p.handle = q or p.handle like q || '%')
    order by p.handle <> q, p.handle limit 8) s), '[]'::jsonb);
end $$;
revoke all on function public.handle_free(text), public.find_brokers(text) from public, anon;
grant execute on function public.handle_free(text), public.find_brokers(text) to authenticated;

-- Agency team list now also shows nicks and photos.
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
      where x.agency_id = a.id));
end $$;
