-- Stage 6 of the CRM plan: rentals. Lease dates on the deal, a reminder 60 days before the end,
-- a "rented" property status and the tenant's move-in date. Additive only.

alter table public.properties drop constraint if exists properties_status_check;
alter table public.properties add constraint properties_status_check
  check (status in ('Активен','Капаро','Продаден','Отдаден','Архив'));

alter table public.deals drop constraint if exists deals_stage_check;
alter table public.deals add constraint deals_stage_check
  check (stage in ('Оферта','Капаро','Предварителен договор','Кредит и документи','Нотариален акт','Договор за наем','Комисиона получена','Провалена'));

alter table public.deals
  add column if not exists lease_from date,
  add column if not exists lease_to date,
  -- what the broker did about a lease that is ending: 'renewed' or 'relisted'; stops the reminder
  add column if not exists lease_done text check (lease_done in ('renewed','relisted'));
create index if not exists deals_lease_idx on public.deals(owner_id, lease_to) where lease_to is not null;

alter table public.clients
  add column if not exists move_in date;

select count(*) as deals from public.deals;
