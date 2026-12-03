-- Stage 2 of the CRM plan: tasks get a due time and a Telegram reminder. Additive only.
alter table public.client_tasks
  add column if not exists due_at timestamptz,
  add column if not exists kind text not null default 'other' check (kind in ('call','send','showing','docs','other')),
  add column if not exists auto boolean not null default false,
  add column if not exists reminded_at timestamptz,
  add column if not exists done_at timestamptz;
create index if not exists client_tasks_due_idx on public.client_tasks(owner_id, due_at) where not done;

-- Moving a task to a new time re-arms its reminder.
create or replace function public.task_rearm() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.due_at is distinct from old.due_at then new.reminded_at = null; end if;
  if new.done and not old.done then new.done_at = now(); end if;
  if not new.done then new.done_at = null; end if;
  return new;
end $$;
drop trigger if exists client_tasks_rearm on public.client_tasks;
create trigger client_tasks_rearm before update on public.client_tasks
  for each row execute function public.task_rearm();

-- Reminders: every 5 minutes the function sends due tasks to the broker's Telegram.
select cron.unschedule('ogledko-remind') where exists (select 1 from cron.job where jobname = 'ogledko-remind');
select cron.schedule('ogledko-remind', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?remind=1',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb)
$cron$);

select count(*) as tasks, count(*) filter (where not done) as open_tasks from public.client_tasks;
