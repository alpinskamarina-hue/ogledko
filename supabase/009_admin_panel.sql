-- Admin panel: AI usage log, cross-account overview and plan changes for super admins only

create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  owner_id uuid references auth.users(id) on delete cascade,
  kind text not null,              -- 'chat' | 'describe'
  model text not null,
  in_tokens int not null default 0,
  out_tokens int not null default 0,
  cost_usd numeric(10,5) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_owner_idx on public.ai_usage(owner_id, created_at desc);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;  -- written by the edge function (service role) only

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.admin_overview()
returns table (
  id uuid, email text, full_name text, agency text, city text, plan text,
  trial_ends_at timestamptz, paid_until timestamptz, is_admin boolean,
  created_at timestamptz, last_sign_in_at timestamptz,
  clients bigint, properties bigint, showings bigint, conversations bigint,
  ai_replies_month bigint, ai_cost_month numeric, sec_enabled boolean, notify boolean
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
  select p.id, u.email::text, p.full_name, p.agency, p.city, p.plan,
    p.trial_ends_at, p.paid_until, p.is_admin, p.created_at, u.last_sign_in_at,
    (select count(*) from public.clients c where c.owner_id = p.id),
    (select count(*) from public.properties x where x.owner_id = p.id),
    (select count(*) from public.showings s where s.owner_id = p.id),
    (select count(*) from public.conversations v where v.owner_id = p.id),
    (select count(*) from public.messages m where m.owner_id = p.id and m.role = 'ai' and m.created_at >= date_trunc('month', now())),
    (select coalesce(sum(a.cost_usd), 0) from public.ai_usage a where a.owner_id = p.id and a.created_at >= date_trunc('month', now())),
    coalesce(st.enabled, false), st.notify_chat_id is not null
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.secretary_settings st on st.owner_id = p.id
  order by p.created_at desc;
end $$;

create or replace function public.admin_set_plan(uid uuid, new_plan text, until timestamptz)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if new_plan not in ('free','start','sec','ag') then raise exception 'bad plan'; end if;
  update public.profiles set plan = new_plan, paid_until = until, updated_at = now() where id = uid;
end $$;

revoke all on function public.admin_overview() from public, anon;
revoke all on function public.admin_set_plan(uuid, text, timestamptz) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_set_plan(uuid, text, timestamptz) to authenticated;
grant execute on function public.is_admin() to authenticated;

select count(*) as brokers from public.profiles;
