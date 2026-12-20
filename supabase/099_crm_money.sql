-- CRM stage 7: agency money. Commission split per deal, payouts to agents. Additive only.
-- agencies.split = {"deal": 50, "list": 10, "lead": 10, "agents": {"<uid>": 60}}  (percent of the commission left after the partner; the rest stays with the agency)
-- deals.split    = [{"uid": "<uid>", "role": "deal|list|lead|other", "pct": 50}]
-- deals.payouts  = {"<uid>": "YYYY-MM-DD"}
alter table public.agencies add column if not exists split jsonb;
alter table public.deals
  add column if not exists split jsonb not null default '[]'::jsonb,
  add column if not exists payouts jsonb not null default '{}'::jsonb,
  add column if not exists inv_at date;

-- An agent named in the split sees that deal (read only through this policy).
drop policy if exists "deals in my split" on public.deals;
create policy "deals in my split" on public.deals for select to authenticated
  using (split @> jsonb_build_array(jsonb_build_object('uid', (select auth.uid())::text)));
create index if not exists deals_split_idx on public.deals using gin (split jsonb_path_ops);

-- Only the owner or a manager of the agency changes the split or marks payouts.
-- An empty split is filled from the agency rules: the deal owner gets "deal", the property's broker gets "list".
create or replace function public.deals_money() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ag uuid; r jsonb; s jsonb := '[]'::jsonb; pu uuid; dp numeric; lp numeric;
begin
  ag := public.my_agency_of(new.owner_id);
  if ag is null then return new; end if;
  if tg_op = 'UPDATE' and auth.uid() is not null
     and (new.split is distinct from old.split or new.payouts is distinct from old.payouts or new.inv_at is distinct from old.inv_at)
     and not exists (select 1 from public.agency_members m where m.agency_id = ag and m.user_id = auth.uid() and m.role in ('owner','manager')) then
    raise exception 'money_lead_only';
  end if;
  if jsonb_array_length(coalesce(new.split,'[]'::jsonb)) = 0 then
    select a.split into r from public.agencies a where a.id = ag;
    if r is null then return new; end if;
    dp := coalesce((r->'agents'->>(new.owner_id::text))::numeric, (r->>'deal')::numeric, 0);
    if dp > 0 then s := s || jsonb_build_array(jsonb_build_object('uid', new.owner_id, 'role', 'deal', 'pct', dp)); end if;
    lp := coalesce((r->>'list')::numeric, 0);
    if lp > 0 and new.property_id is not null then
      select p.owner_id into pu from public.properties p where p.id = new.property_id;
      if pu is not null and public.my_agency_of(pu) = ag then s := s || jsonb_build_array(jsonb_build_object('uid', pu, 'role', 'list', 'pct', lp)); end if;
    end if;
    new.split := s;
  end if;
  return new;
end $$;
drop trigger if exists deals_money on public.deals;
create trigger deals_money before insert or update on public.deals
  for each row execute function public.deals_money();

create or replace function public.crm_split_get() returns jsonb
language sql stable security definer set search_path = '' as $$
  select a.split from public.agency_members m join public.agencies a on a.id = m.agency_id where m.user_id = auth.uid()
$$;
create or replace function public.crm_split_save(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ag uuid; tot numeric;
begin
  select agency_id into ag from public.agency_members where user_id = auth.uid() and role in ('owner','manager') limit 1;
  if ag is null then raise exception 'not_manager'; end if;
  if p is not null then
    tot := coalesce((p->>'deal')::numeric,0) + coalesce((p->>'list')::numeric,0) + coalesce((p->>'lead')::numeric,0);
    if tot > 100 or coalesce((p->>'deal')::numeric,0) < 0 or coalesce((p->>'list')::numeric,0) < 0 or coalesce((p->>'lead')::numeric,0) < 0 then raise exception 'bad_split'; end if;
    p := jsonb_build_object('deal', (p->>'deal')::numeric, 'list', (p->>'list')::numeric, 'lead', (p->>'lead')::numeric,
      'agents', coalesce((select jsonb_object_agg(k, least(100, greatest(0, v::numeric))) from jsonb_each_text(coalesce(p->'agents','{}'::jsonb)) e(k, v)
                          where exists (select 1 from public.agency_members x where x.agency_id = ag and x.user_id::text = k) and v ~ '^\d+(\.\d+)?$'), '{}'::jsonb));
  end if;
  update public.agencies set split = p where id = ag;
  return p;
end $$;
revoke all on function public.crm_split_get() from public, anon;
revoke all on function public.crm_split_save(jsonb) from public, anon;
grant execute on function public.crm_split_get() to authenticated;
grant execute on function public.crm_split_save(jsonb) to authenticated;

select count(*) as deals from public.deals;
