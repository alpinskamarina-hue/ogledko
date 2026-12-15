-- 062: nightly rental, block 2: payment terms and money (Ogledko Owner → Посуточно → Брони / Пари / Условия).
-- Online card payment (Stripe Connect) comes later; for now the owner marks what the guest paid.
alter table public.stay_settings
  add column if not exists pay_mode text not null default 'prepay' check (pay_mode in ('full','prepay','arrival')),
  add column if not exists prepay_pct int not null default 30 check (prepay_pct between 0 and 100),
  add column if not exists balance_days int not null default 0 check (balance_days between 0 and 60),   -- rest due N days before arrival (0 = on arrival)
  add column if not exists deposit_eur numeric(10,2),                                                   -- security deposit, returned after check-out
  add column if not exists cancel_policy text not null default 'moderate' check (cancel_policy in ('flex','moderate','strict')),
  add column if not exists payout_name text,
  add column if not exists payout_iban text check (payout_iban is null or payout_iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{8,30}$'),
  add column if not exists pay_note text;                                                               -- how to pay now: bank transfer, cash, Revolut…

alter table public.stay_bookings
  add column if not exists paid_amount numeric(10,2) not null default 0,
  add column if not exists paid_at timestamptz,
  add column if not exists pay_method text check (pay_method is null or pay_method in ('cash','bank','card','other')),
  add column if not exists deposit_state text not null default 'none' check (deposit_state in ('none','held','returned','kept')),
  add column if not exists guest_email text,
  add column if not exists reminded_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists refund_eur numeric(10,2);

-- keep "paid" in step with the amount for own bookings
create or replace function public.stay_paid_sync() returns trigger language plpgsql as $$
begin
  if new.source in ('ogledko','manual') and (tg_op = 'INSERT' or new.paid_amount is distinct from old.paid_amount or new.total is distinct from old.total) then
    new.paid := case when coalesce(new.paid_amount,0) <= 0 then 'no'
                     when new.total is not null and new.paid_amount >= new.total then 'full' else 'part' end;
    if new.paid_amount > 0 and new.paid_at is null then new.paid_at := now(); end if;
  end if;
  if new.status = 'cancelled' and (tg_op = 'INSERT' or old.status <> 'cancelled') then new.cancelled_at := now(); end if;
  return new;
end $$;
drop trigger if exists stay_bookings_paid on public.stay_bookings;
create trigger stay_bookings_paid before insert or update on public.stay_bookings
  for each row execute function public.stay_paid_sync();

-- earlier bookings: amount from the old status
update public.stay_bookings set paid_amount = coalesce(total,0) where paid = 'full' and paid_amount = 0 and source in ('ogledko','manual');
