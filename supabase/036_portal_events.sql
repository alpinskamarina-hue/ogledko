-- Портал: счётчик шагов посетителя (воронка). Пишет только функция telegram (act portal_ev, service role).
-- v — случайный id посетителя из localStorage (og-v), без имени и контактов.
-- Шаги: home (открыл главную), search (искал), chat (написал Раде), calc (посчитал расходы), list (смотрел результаты),
-- open (открыл объект), req_form (увидел форму заявки), req (отправил заявку).
create table if not exists public.portal_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  v text not null,
  ev text not null,
  lang text,
  city text
);
create index if not exists portal_events_at_idx on public.portal_events(at desc);
alter table public.portal_events enable row level security;
revoke all on public.portal_events from anon, authenticated;

-- Воронка для супер-админа: сколько разных посетителей дошло до каждого шага за N дней
create or replace function public.admin_portal_funnel(days int default 30)
returns table (ev text, visitors bigint, events bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
  select e.ev, count(distinct e.v), count(*)
  from public.portal_events e
  where e.at > now() - make_interval(days => greatest(1, least(days, 365)))
  group by e.ev;
end $$;
revoke all on function public.admin_portal_funnel(int) from public, anon;
grant execute on function public.admin_portal_funnel(int) to authenticated;
