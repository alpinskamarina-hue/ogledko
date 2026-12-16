-- 075: Брокеры-основатели (первые 10 брокеров Огледко Pro).
-- profiles.founder_no 1..10 — номер основателя, founder_at — когда присвоен, founder_seen_at — брокер увидел поздравление Рады.
-- Пользователь не может менять эти колонки сам (на profiles права по колонкам), только через RPC ниже.
alter table public.profiles
  add column if not exists founder_no int check (founder_no between 1 and 10),
  add column if not exists founder_at timestamptz,
  add column if not exists founder_seen_at timestamptz;
create unique index if not exists profiles_founder_no_idx on public.profiles(founder_no) where founder_no is not null;

-- Админ: сделать брокера основателем (номер по порядку) и выдать «Агенция» без срока. on_ = false снимает статус (тариф не трогает).
create or replace function public.admin_set_founder(uid uuid, on_ boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.profiles where id = uid and kind = 'broker') then raise exception 'only brokers'; end if;
  if not on_ then
    update public.profiles set founder_no = null, founder_at = null, founder_seen_at = null, updated_at = now() where id = uid;
    perform private.admin_note(uid, null, 'pro', 'founder_off', '{}'::jsonb);
    return null;
  end if;
  select founder_no into n from public.profiles where id = uid;
  if n is null then
    lock table public.profiles in share row exclusive mode;
    select coalesce(min(g), 0) into n from generate_series(1, 10) g
      where not exists (select 1 from public.profiles p where p.founder_no = g);
    if n = 0 then raise exception 'Все 10 мест основателей заняты'; end if;
    update public.profiles set founder_no = n, founder_at = now(), founder_seen_at = null where id = uid;
  end if;
  update public.profiles set plan = 'ag', paid_until = '2099-12-31 00:00:00+00', updated_at = now() where id = uid;
  perform private.admin_note(uid, null, 'pro', 'founder', jsonb_build_object('no', n));
  return n;
end $$;

-- Брокер закрыл поздравление Рады.
create or replace function public.founder_seen() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set founder_seen_at = now() where id = auth.uid() and founder_no is not null and founder_seen_at is null;
$$;

-- Сколько мест основателей осталось (для админки и, позже, лендинга).
create or replace function public.founders_left() returns int
language sql stable security definer set search_path = '' as $$
  select (10 - count(*))::int from public.profiles where founder_no is not null;
$$;

-- Админ: список основателей (для панели).
create or replace function public.admin_founders() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'no', founder_no, 'at', founder_at, 'seen', founder_seen_at is not null, 'name', full_name) order by founder_no)
    from public.profiles where founder_no is not null), '[]'::jsonb);
end $$;
revoke all on function public.admin_founders() from public, anon;
grant execute on function public.admin_founders() to authenticated;

revoke all on function public.admin_set_founder(uuid, boolean) from public, anon;
grant execute on function public.admin_set_founder(uuid, boolean) to authenticated;
revoke all on function public.founder_seen() from public, anon;
grant execute on function public.founder_seen() to authenticated;
revoke all on function public.founders_left() from public;
grant execute on function public.founders_left() to anon, authenticated;

-- Первые основатели (2026-12-16): Татяна Шебалина №1, Ольга №2.
update public.profiles set founder_no = 1, founder_at = now(), plan = 'ag', paid_until = '2099-12-31 00:00:00+00', updated_at = now()
  where id = '8910e4e1-3944-41a4-8a68-c182f1d5e25b' and founder_no is null;
update public.profiles set founder_no = 2, founder_at = now(), plan = 'ag', paid_until = '2099-12-31 00:00:00+00', updated_at = now()
  where id = '5d92a473-4223-45f4-9920-497c792f121c' and founder_no is null;

select 'founders' as ok;
