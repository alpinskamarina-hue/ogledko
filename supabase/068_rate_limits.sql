-- Rate limits and an AI spending breaker shared by every instance of the edge function.
-- The old limits lived in the function's memory: each instance counted on its own, so a bot hitting
-- many instances (or faking its IP) was never stopped. Counters now live here, in fixed time windows.

create table if not exists public.rate_hits (
  k text not null,             -- e.g. 'ip:1.2.3.4', 'all', 'u:<user id>'
  w timestamptz not null,      -- start of the window
  n int not null default 0,
  primary key (k, w)
);
alter table public.rate_hits enable row level security;   -- no policies: only the edge function (service role) uses it
revoke all on public.rate_hits from anon, authenticated;

-- One hit on key k; true while the count in the current window is within the limit.
create or replace function public.rl_hit(p_key text, p_limit int, p_secs int default 3600) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_w timestamptz := to_timestamp(floor(extract(epoch from now()) / greatest(p_secs, 1)) * greatest(p_secs, 1)); c int;
begin
  insert into public.rate_hits as r (k, w, n) values (left(p_key, 200), v_w, 1)
    on conflict (k, w) do update set n = r.n + 1 returning r.n into c;
  if random() < 0.002 then delete from public.rate_hits where rate_hits.w < now() - interval '2 days'; end if;
  return c <= p_limit;
end $$;

-- AI spend in the last 24 hours: everything, and the part with no account behind it (landing, portal, demo).
create index if not exists ai_usage_created_idx on public.ai_usage(created_at desc);
create or replace function public.ai_spent_24h() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('all', coalesce(sum(cost_usd), 0), 'guest', coalesce(sum(cost_usd) filter (where (owner_id is null and kind <> 'groups') or kind = 'demo'), 0))
  from public.ai_usage where created_at > now() - interval '24 hours';
$$;

revoke execute on function public.rl_hit(text, int, int) from public, anon, authenticated;
revoke execute on function public.ai_spent_24h() from public, anon, authenticated;
grant execute on function public.rl_hit(text, int, int) to service_role;
grant execute on function public.ai_spent_24h() to service_role;
