-- Account: billing details, plan, trial, invoices
alter table public.profiles
  add column inv_firm text, add column inv_eik text, add column inv_vat text,
  add column inv_address text, add column inv_mol text, add column inv_email text,
  add column trial_ends_at timestamptz, add column paid_until timestamptz,
  add column stripe_customer text;
alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles add constraint profiles_plan_check check (plan in ('free','start','sec','ag'));
grant update (inv_firm, inv_eik, inv_vat, inv_address, inv_mol, inv_email) on public.profiles to authenticated;
-- plan, trial_ends_at, paid_until, stripe_customer stay server-only

-- 14-day secretary trial, once per account, without a card
create or replace function public.start_trial() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare t timestamptz;
begin
  update public.profiles set plan = 'sec', trial_ends_at = now() + interval '14 days', updated_at = now()
   where id = auth.uid() and trial_ends_at is null and plan = 'free'
  returning trial_ends_at into t;
  if t is null then raise exception 'Пробният период вече е използван'; end if;
  return t;
end $$;
revoke all on function public.start_trial() from public, anon;
grant execute on function public.start_trial() to authenticated;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  number text,
  issued_at timestamptz not null default now(),
  plan text not null,
  amount_eur numeric(10,2) not null,
  status text not null default 'paid' check (status in ('paid','open','void')),
  pdf_url text,
  created_at timestamptz not null default now()
);
create index invoices_owner_idx on public.invoices(owner_id, issued_at desc);
alter table public.invoices enable row level security;
create policy "own invoices" on public.invoices for select to authenticated using ((select auth.uid()) = owner_id);
revoke all on public.invoices from anon;
grant select on public.invoices to authenticated;
