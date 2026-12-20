-- CRM stage 8: ready-made automations. Each broker turns them on or off in Profile → Work.
-- profiles.automations = {"show_fb": true, "deposit": true, "quiet30": false, "back90": false}; a missing key means the default below.
alter table public.profiles add column if not exists automations jsonb not null default '{}'::jsonb;

create or replace function public.auto_on(uid uuid, k text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select (p.automations->>k)::boolean from public.profiles p where p.id = uid), k in ('show_fb','deposit'))
$$;

-- 10:00 Sofia time, d days from now.
create or replace function public.auto_at(d integer, h integer default 10) returns timestamptz
language sql stable set search_path = '' as $$
  select ((date_trunc('day', now() at time zone 'Europe/Sofia') + make_interval(days => d, hours => h)) at time zone 'Europe/Sofia')
$$;

-- After a showing is marked done: a follow-up call the next morning.
create or replace function public.auto_showing_done() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'done' and old.status is distinct from 'done' and new.client_id is not null and public.auto_on(new.owner_id, 'show_fb')
     and not exists (select 1 from public.client_tasks t where t.client_id = new.client_id and t.auto and not t.done and t.text like 'Обратна връзка след огледа%') then
    insert into public.client_tasks(client_id, owner_id, text, due_at, kind, auto)
    values (new.client_id, new.owner_id, 'Обратна връзка след огледа', public.auto_at(1, 11), 'call', true);
  end if;
  return new;
end $$;
drop trigger if exists auto_showing_done on public.showings;
create trigger auto_showing_done after update of status on public.showings
  for each row execute function public.auto_showing_done();

-- When a deal reaches the deposit: prepare the preliminary contract in two days.
create or replace function public.auto_deal_deposit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.stage = 'Капаро' and (tg_op = 'INSERT' or old.stage is distinct from 'Капаро') and new.client_id is not null and public.auto_on(new.owner_id, 'deposit')
     and not exists (select 1 from public.client_tasks t where t.client_id = new.client_id and t.auto and not t.done and t.text like 'Подготви предварителния договор%') then
    insert into public.client_tasks(client_id, owner_id, text, due_at, kind, auto)
    values (new.client_id, new.owner_id, 'Подготви предварителния договор', public.auto_at(2), 'docs', true);
  end if;
  return new;
end $$;
drop trigger if exists auto_deal_deposit on public.deals;
create trigger auto_deal_deposit after insert or update of stage on public.deals
  for each row execute function public.auto_deal_deposit();

-- Every morning: active clients with 30 days of silence, and lost clients worth calling again after 90 days.
create or replace function public.crm_auto_daily() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer := 0; k integer;
begin
  insert into public.client_tasks(client_id, owner_id, text, due_at, kind, auto)
  select c.id, c.owner_id, '30 дни без контакт: обади се', public.auto_at(0), 'call', true
  from public.clients c
  where c.stage not in ('Сделка','Отказ') and coalesce(c.lead_state,'taken') = 'taken' and public.auto_on(c.owner_id, 'quiet30')
    and c.updated_at < now() - interval '30 days'
    and not exists (select 1 from public.client_tasks t where t.client_id = c.id and (not t.done or t.created_at > now() - interval '30 days'))
    and not exists (select 1 from public.client_events e where e.client_id = c.id and e.created_at > now() - interval '30 days')
    and not exists (select 1 from public.showings s where s.client_id = c.id and s.starts_at > now() - interval '30 days');
  get diagnostics k = row_count; n := n + k;
  insert into public.client_tasks(client_id, owner_id, text, due_at, kind, auto)
  select c.id, c.owner_id, 'Свържи се отново: отказа преди 3 месеца', public.auto_at(0), 'call', true
  from public.clients c
  where c.stage = 'Отказ' and c.lost_at between now() - interval '91 days' and now() - interval '90 days' and public.auto_on(c.owner_id, 'back90')
    and not exists (select 1 from public.client_tasks t where t.client_id = c.id and not t.done);
  get diagnostics k = row_count; n := n + k;
  return n;
end $$;
revoke all on function public.crm_auto_daily() from public, anon, authenticated;

select cron.unschedule('ogledko-auto') where exists (select 1 from cron.job where jobname = 'ogledko-auto');
select cron.schedule('ogledko-auto', '0 6 * * *', $cron$ select public.crm_auto_daily() $cron$);

select count(*) as profiles from public.profiles;
