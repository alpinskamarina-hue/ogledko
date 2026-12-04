-- Investor page (/investors/): requests from people who want to join the broker round or partner as a developer.
-- Written only by the telegram function (service role); admins read them in the SQL editor / admin tools.
create table if not exists public.investor_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null default 'broker' check (kind in ('broker','developer','other')),
  name text not null,
  email text,
  phone text,
  city text,
  amount text,
  note text,
  lang text,
  consent boolean not null default false
);
alter table public.investor_leads enable row level security;
create policy investor_leads_admin_read on public.investor_leads for select using (public.is_admin());
