-- 2026-12-20: early access is only for the first 10 brokers (founders, given in /adm/).
-- Every new broker account gets 7 days with everything included, then the Free plan
-- (the secretary pauses) until online payment opens. Brokers already in early access keep it.
alter table public.profiles alter column trial_ends_at set default (now() + interval '7 days');

-- «Пробвай 7 дни» button: only for an account that never had a trial or early access.
create or replace function public.start_trial() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  update public.profiles set plan = 'sec', trial_ends_at = now() + interval '7 days', updated_at = now()
   where id = auth.uid() and trial_ends_at is null and (paid_until is null or paid_until <= now())
  returning trial_ends_at into t;
  if t is null then raise exception 'Пробният период вече е използван'; end if;
  return t;
end $$;
revoke all on function public.start_trial() from public, anon;
grant execute on function public.start_trial() to authenticated;

-- Ultra plan key (€99, see /pro/ceni/).
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free','start','sec','ultra','ag','ofree','oplus','bpilot'));

select 'trial_7d' as ok;
