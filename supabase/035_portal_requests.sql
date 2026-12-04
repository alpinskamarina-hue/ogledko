-- Портал на главной (2026-12-04): пока объектов мало, покупатель оставляет запрос «Получить подборку».
-- Запрос видят брокеры его города (город в профиле или их активные объекты) на «Днес» без контакта;
-- контакт открывается тому, кто «Взял» запрос (не больше 3 брокеров), и клиент сам появляется в его CRM
-- с источником «Портал». Пишет запросы только функция telegram (service role), читают — через RPC.

create table if not exists public.portal_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  deal text check (deal in ('Продажба','Наем')),
  city text,
  filters jsonb not null default '{}'::jsonb,
  q text,
  summary text,
  name text not null,
  channel text not null check (channel in ('whatsapp','telegram','viber','email','phone')),
  contact text not null,
  lang text,
  visitor text,
  status text not null default 'open' check (status in ('open','closed'))
);
create index if not exists portal_requests_open_idx on public.portal_requests(created_at desc) where status = 'open';
alter table public.portal_requests enable row level security;
revoke all on public.portal_requests from anon, authenticated;

create table if not exists public.portal_request_takes (
  request_id uuid not null references public.portal_requests(id) on delete cascade,
  broker uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  at timestamptz not null default now(),
  primary key (request_id, broker)
);
alter table public.portal_request_takes enable row level security;
revoke all on public.portal_request_takes from anon, authenticated;

-- Города брокера: из профиля и из его активных объектов
create or replace function public.my_portal_cities() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct c) filter (where c is not null and c <> ''), '{}') from (
    select city as c from public.profiles where id = auth.uid()
    union select city from public.properties where owner_id = auth.uid() and status = 'Активен'
  ) x
$$;

-- Открытые запросы за 30 дней для моего города (запрос без города видят все брокеры). Контакт только если я взял.
create or replace function public.portal_requests_for_me()
returns table (id uuid, created_at timestamptz, deal text, city text, filters jsonb, q text, summary text,
               name text, lang text, takes int, mine boolean, channel text, contact text, client_id uuid)
language sql stable security definer set search_path = '' as $$
  select r.id, r.created_at, r.deal, r.city, r.filters, r.q, r.summary, r.name, r.lang,
         (select count(*)::int from public.portal_request_takes t where t.request_id = r.id),
         m.broker is not null,
         case when m.broker is not null then r.channel end,
         case when m.broker is not null then r.contact end,
         m.client_id
  from public.portal_requests r
  left join public.portal_request_takes m on m.request_id = r.id and m.broker = auth.uid()
  where auth.uid() is not null
    and coalesce((select kind from public.profiles where id = auth.uid()), 'broker') = 'broker'
    and r.status = 'open' and r.created_at > now() - interval '30 days'
    and (r.city is null or r.city = any(public.my_portal_cities()))
  order by r.created_at desc
  limit 50
$$;

-- Взять запрос: максимум 3 брокера; создаёт клиента в моей CRM и возвращает контакт
create or replace function public.take_portal_request(rid uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.portal_requests; n int; cid uuid; f jsonb;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  if coalesce((select kind from public.profiles where id = auth.uid()), 'broker') <> 'broker' then raise exception 'brokers only'; end if;
  select * into r from public.portal_requests where id = rid and status = 'open' for update;
  if not found then raise exception 'not found'; end if;
  if r.city is not null and not (r.city = any(public.my_portal_cities())) then raise exception 'other city'; end if;
  select client_id into cid from public.portal_request_takes where request_id = rid and broker = auth.uid();
  if found then return jsonb_build_object('channel', r.channel, 'contact', r.contact, 'client_id', cid); end if;
  select count(*) into n from public.portal_request_takes where request_id = rid;
  if n >= 3 then raise exception 'taken'; end if;
  f := r.filters;
  insert into public.clients (owner_id, name, phone, email, lang, source, interest, note,
    want_deal, want_city, want_types, rooms_min, rooms_max, budget_min, budget_max)
  values (auth.uid(), r.name,
    case when r.channel <> 'email' then r.contact end,
    case when r.channel = 'email' then r.contact end,
    r.lang, 'Портал', left(coalesce(r.summary, r.q), 300),
    'Запрос с портала (' || r.channel || '): ' || left(coalesce(r.q, ''), 400),
    r.deal, r.city,
    case when f->>'type' is not null then array[f->>'type'] else '{}' end,
    nullif(f->>'rooms_min','')::int, nullif(f->>'rooms_max','')::int,
    nullif(f->>'price_min','')::numeric, nullif(f->>'price_max','')::numeric)
  returning id into cid;
  insert into public.portal_request_takes (request_id, broker, client_id) values (rid, auth.uid(), cid);
  return jsonb_build_object('channel', r.channel, 'contact', r.contact, 'client_id', cid);
end $$;

revoke all on function public.my_portal_cities() from public, anon;
revoke all on function public.portal_requests_for_me() from public, anon;
revoke all on function public.take_portal_request(uuid) from public, anon;
grant execute on function public.my_portal_cities() to authenticated;
grant execute on function public.portal_requests_for_me() to authenticated;
grant execute on function public.take_portal_request(uuid) to authenticated;

select 'ok' as portal_requests;
