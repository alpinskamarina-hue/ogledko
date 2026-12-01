-- Broker notifications in Telegram + morning digest
alter table public.secretary_settings
  add column notify_token text unique not null default substr(md5(random()::text || clock_timestamp()::text), 1, 16),
  add column notify_chat_id bigint,
  add column notify_on boolean not null default true;

-- Key for the scheduled digest call, readable only by the database itself
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_config (key text primary key, value text not null);
insert into private.app_config (key, value) values ('cron', replace(gen_random_uuid()::text, '-', '')) on conflict (key) do nothing;

create or replace function public.check_cron_key(k text) returns boolean
language sql security definer set search_path = '' stable as $$
  select exists (select 1 from private.app_config where key = 'cron' and value = k)
$$;
revoke all on function public.check_cron_key(text) from public, anon, authenticated;
grant execute on function public.check_cron_key(text) to service_role;

-- Morning digest at 06:00 UTC (08:00 Sofia in winter, 09:00 in summer)
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('ogledko-digest', '0 6 * * *', $cron$
  select net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?digest=1',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb)
$cron$);
