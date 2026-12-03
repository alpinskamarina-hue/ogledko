-- Notification settings in the profile: what to send, the hour of the morning digest, quiet hours.
-- Messages that arrive in quiet hours wait in notify_queue and go out when the quiet hours end.

alter table public.secretary_settings
  add column if not exists notify_kinds jsonb not null default '{"new_client":true,"booking":true,"chat":true,"views":true,"reminders":true,"match":true,"digest":true}'::jsonb,
  add column if not exists digest_hour smallint not null default 8,
  add column if not exists quiet_from smallint,
  add column if not exists quiet_to smallint;
alter table public.secretary_settings drop constraint if exists secretary_settings_notify_check;
alter table public.secretary_settings add constraint secretary_settings_notify_check check (
  digest_hour between 0 and 23 and (quiet_from is null or quiet_from between 0 and 23) and (quiet_to is null or quiet_to between 0 and 23));

create table if not exists public.notify_queue (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);
create index if not exists notify_queue_owner_idx on public.notify_queue(owner_id, created_at);
alter table public.notify_queue enable row level security;
revoke all on public.notify_queue from anon, authenticated;

-- The digest now runs every hour; each broker gets it at the hour they chose (Sofia time).
select cron.schedule('ogledko-digest', '0 * * * *', $cron$
  select net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?digest=1',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb)
$cron$);
