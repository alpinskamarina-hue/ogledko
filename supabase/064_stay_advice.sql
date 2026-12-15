-- 064: nightly rental, block 4: Rada's advice (Ogledko Owner → Посуточно → Съвети).
-- functions/telegram action stay_advice looks at the photos, description, equipment, prices, bookings and the cleaners' notes,
-- searches the web for similar places nearby and writes one row here. The owner marks items done / later in state.
create table if not exists public.stay_advice (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  lang text not null default 'bg' check (lang in ('bg','ru','en')),
  data jsonb not null,                       -- {score, parts{photos,equipment,description,reviews,price}, summary, uplift, rada, market{n,low,high,note}, items[{kind,prio,title,why,cost_min,cost_max,gain,payback,where}]}
  state jsonb not null default '{}'::jsonb,  -- {item index: 'done' | 'later'}
  created_at timestamptz not null default now()
);
create index if not exists stay_advice_prop on public.stay_advice(property_id, created_at desc);
alter table public.stay_advice enable row level security;
drop policy if exists "own stay_advice read" on public.stay_advice;
create policy "own stay_advice read" on public.stay_advice for select to authenticated using (owner_id = auth.uid());
drop policy if exists "own stay_advice state" on public.stay_advice;
create policy "own stay_advice state" on public.stay_advice for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
revoke all on public.stay_advice from anon;
grant select on public.stay_advice to authenticated;
grant update (state) on public.stay_advice to authenticated;
