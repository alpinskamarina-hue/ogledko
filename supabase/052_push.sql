-- Уведомления на телефон (Web Push) для Pro, Owner и Build + канали по събития.
-- Ключовете VAPID се слагат отделно (не са в репото):
--   insert into private.app_config(key,value) values ('vapid_pub','…'),('vapid_jwk','{…}') on conflict (key) do update set value=excluded.value;

-- 1) Абонаменти на устройства (един ред = едно устройство / браузър / инсталирано приложение)
create table if not exists public.push_subs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) between 20 and 1000),
  p256dh text not null check (length(p256dh) between 40 and 200),
  auth text not null check (length(auth) between 10 and 100),
  app text not null default 'pro' check (app in ('pro','owner','build')),
  ua text check (length(ua) <= 300),
  created_at timestamptz not null default now(),
  last_ok_at timestamptz,
  fails int not null default 0
);
create index if not exists push_subs_owner_idx on public.push_subs(owner_id);
alter table public.push_subs enable row level security;
drop policy if exists "push own read" on public.push_subs;
create policy "push own read" on public.push_subs for select to authenticated using (owner_id = auth.uid());
drop policy if exists "push own delete" on public.push_subs;
create policy "push own delete" on public.push_subs for delete to authenticated using (owner_id = auth.uid());

-- Записва устройството на текущия потребител. Ако същото устройство е било на друг профил, минава към този.
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_app text, p_ua text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into public.push_subs(owner_id, endpoint, p256dh, auth, app, ua)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, coalesce(p_app,'pro'), left(p_ua,300))
  on conflict (endpoint) do update set owner_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth,
    app = excluded.app, ua = excluded.ua, fails = 0, created_at = now()
  returning id into r;
  return r;
end $$;
revoke all on function public.push_subscribe(text,text,text,text,text) from public, anon;
grant execute on function public.push_subscribe(text,text,text,text,text) to authenticated;

-- Ключовете VAPID: само за сървъра (функцията telegram).
create or replace function public.push_vapid() returns jsonb
language sql security definer set search_path = '' stable as $$
  select jsonb_build_object('pub', (select value from private.app_config where key = 'vapid_pub'),
                            'jwk', (select value from private.app_config where key = 'vapid_jwk'))
$$;
revoke all on function public.push_vapid() from public, anon, authenticated;
grant execute on function public.push_vapid() to service_role;

-- 2) Канали по събития: notify_kinds остава за Telegram, notify_push е за телефона.
alter table public.secretary_settings
  add column if not exists notify_push jsonb not null default '{}'::jsonb,
  add column if not exists push_on boolean not null default true;

-- 3) Build: събития от базата (бронь от брокер, запитване, регистриран клиент, купувач пише)
--    отиват в опашка и веднага будят функцията telegram (?outbox=1), която ги праща по каналите.
create table if not exists public.notify_outbox (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  text text not null,
  url text,
  created_at timestamptz not null default now()
);
alter table public.notify_outbox enable row level security;  -- без политики: само сървърът

create or replace function public.notify_wake() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?outbox=1',
    headers := jsonb_build_object('content-type','application/json','x-cron',(select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb);
exception when others then null;  -- уведомлението не бива да спира записа; кронът на 5 мин ще го прати
end $$;
revoke all on function public.notify_wake() from public, anon, authenticated;

create or replace function public.dev_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p record; u record; t text; k text; l text := 'https://ogledko.app/build/app/';
begin
  select id, owner_id, name into p from public.dev_projects where id = new.project_id;
  if p.id is null then return new; end if;
  if tg_table_name = 'dev_reservations' then
    if new.source <> 'broker' then return new; end if;
    select b.name as bname, n.num as ucode into u from public.dev_units n left join public.dev_buildings b on b.id = n.building_id where n.id = new.unit_id;
    k := 'b_res'; t := 'Брокер резервира ' || coalesce(u.bname || '-', '') || coalesce(u.ucode, 'обект') || ' в „' || p.name || '“ до ' ||
      to_char(new.expires_at at time zone 'Europe/Sofia', 'DD.MM HH24:MI') || '. Клиент: ' || new.client_name || '.';
  elsif tg_table_name = 'dev_inquiries' then
    k := 'b_lead'; t := 'Ново запитване за „' || p.name || '“: ' || new.name || ', ' || new.contact || coalesce('. „' || left(new.message, 160) || '“', '') || '.';
  elsif tg_table_name = 'dev_leads' then
    k := 'b_lead'; t := 'Брокер регистрира клиент за „' || p.name || '“: ' || new.client_name || '.';
  elsif tg_table_name = 'dev_buyer_msgs' then
    if new.sender <> 'buyer' then return new; end if;
    k := 'b_chat'; t := 'Купувач пише („' || p.name || '“): „' || left(new.body, 200) || '“';
  else return new; end if;
  insert into public.notify_outbox(owner_id, kind, text, url) values (p.owner_id, k, t, l);
  perform public.notify_wake();
  return new;
exception when others then return new;
end $$;

drop trigger if exists dev_res_notify on public.dev_reservations;
create trigger dev_res_notify after insert on public.dev_reservations for each row execute function public.dev_notify();
drop trigger if exists dev_inq_notify on public.dev_inquiries;
create trigger dev_inq_notify after insert on public.dev_inquiries for each row execute function public.dev_notify();
drop trigger if exists dev_lead_notify on public.dev_leads;
create trigger dev_lead_notify after insert on public.dev_leads for each row execute function public.dev_notify();
drop trigger if exists dev_bmsg_notify on public.dev_buyer_msgs;
create trigger dev_bmsg_notify after insert on public.dev_buyer_msgs for each row execute function public.dev_notify();

select 'ok' as push_ready;
