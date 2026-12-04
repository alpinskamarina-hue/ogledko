-- Early access (2026-12-04): until online payment launches, every broker gets everything for free, with no end date.
-- trial_ends_at = 2099-12-31 is the "early access" marker: the app shows «Ранен достъп» instead of «Пробен период: още N дни»,
-- and the telegram function keeps the secretary on (trial not over). When payment launches, set a real date
-- (e.g. now() + 30 days, after emailing brokers) and change the default back.
alter table public.profiles alter column plan set default 'sec';
alter table public.profiles alter column trial_ends_at set default '2099-12-31 00:00:00+00'::timestamptz;

-- Everyone who has not paid joins early access (also accounts whose 7-day trial already ended).
update public.profiles
   set plan = 'sec', trial_ends_at = '2099-12-31 00:00:00+00'::timestamptz, updated_at = now()
 where plan in ('free', 'start', 'sec')
   and (paid_until is null or paid_until <= now());

-- «Вземи ранен достъп» button for any account still without it.
create or replace function public.start_trial() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  update public.profiles set plan = 'sec', trial_ends_at = '2099-12-31 00:00:00+00'::timestamptz, updated_at = now()
   where id = auth.uid() and (paid_until is null or paid_until <= now())
  returning trial_ends_at into t;
  if t is null then raise exception 'Ранният достъп вече е включен'; end if;
  return t;
end $$;
revoke all on function public.start_trial() from public, anon;
grant execute on function public.start_trial() to authenticated;
