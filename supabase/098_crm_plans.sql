-- CRM stage 6: monthly plans per agent and for the whole agency. Additive only.
-- user_id null = the agency total. Facts are counted in the cabinet from deals, showings, properties and client_events.
create table if not exists public.agency_plans (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  com_eur integer check (com_eur between 0 and 100000000),
  deals smallint check (deals between 0 and 1000),
  shows smallint check (shows between 0 and 10000),
  excl smallint check (excl between 0 and 1000),
  calls smallint check (calls between 0 and 30000),
  updated_by uuid references auth.users(id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (agency_id, user_id, month)
);
create index if not exists agency_plans_month_idx on public.agency_plans(agency_id, month);
alter table public.agency_plans enable row level security;
drop policy if exists "agency reads plans" on public.agency_plans;
create policy "agency reads plans" on public.agency_plans for select to authenticated
  using (agency_id = public.my_agency_of((select auth.uid())));
revoke all on public.agency_plans from anon;
grant select on public.agency_plans to authenticated;

-- Owner or manager saves the whole month at once: [{user_id|null, com_eur, deals, shows, excl, calls}]
create or replace function public.crm_plan_save(p_month date, p_rows jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare ag uuid; r jsonb; n integer := 0; u uuid;
begin
  select agency_id into ag from public.agency_members where user_id = auth.uid() and role in ('owner','manager') limit 1;
  if ag is null then raise exception 'not_manager'; end if;
  if p_month is null or extract(day from p_month) <> 1 then raise exception 'bad_month'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 200 then raise exception 'bad_rows'; end if;
  delete from public.agency_plans where agency_id = ag and month = p_month;
  for r in select * from jsonb_array_elements(p_rows) loop
    u := nullif(r->>'user_id','')::uuid;
    if u is not null and not exists (select 1 from public.agency_members where agency_id = ag and user_id = u) then continue; end if;
    if coalesce((r->>'com_eur')::int,0)+coalesce((r->>'deals')::int,0)+coalesce((r->>'shows')::int,0)+coalesce((r->>'excl')::int,0)+coalesce((r->>'calls')::int,0) = 0 then continue; end if;
    insert into public.agency_plans(agency_id, user_id, month, com_eur, deals, shows, excl, calls, updated_by)
    values (ag, u, p_month, nullif(r->>'com_eur','')::int, nullif(r->>'deals','')::smallint, nullif(r->>'shows','')::smallint,
            nullif(r->>'excl','')::smallint, nullif(r->>'calls','')::smallint, auth.uid())
    on conflict (agency_id, user_id, month) do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.crm_plan_save(date, jsonb) from public, anon;
grant execute on function public.crm_plan_save(date, jsonb) to authenticated;

select count(*) as plans from public.agency_plans;
