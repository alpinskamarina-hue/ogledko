-- Secretary trial is now 7 days (was 14)
create or replace function public.start_trial() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  update public.profiles set plan = 'sec', trial_ends_at = now() + interval '7 days', updated_at = now()
   where id = auth.uid() and trial_ends_at is null and plan = 'free'
  returning trial_ends_at into t;
  if t is null then raise exception 'Пробният период вече е използван'; end if;
  return t;
end $$;
revoke all on function public.start_trial() from public, anon;
grant execute on function public.start_trial() to authenticated;
