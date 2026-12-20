-- CRM stage 5: AML dossier (ЗМИП) on a deal. Additive only.
-- kyc = {"c": {party}, "s": {party}, "risk": "low|mid|high", "risk_set": bool, "cash": number, "note": text}
-- party = {"kind": "bg|eu|tc|co", "name": text, "chk": {"<check>": {"ok": bool, "at": date, "v": text, "files": ["<owner>/<deal>/<file>"]}}}
-- No ID numbers are stored as fields: the ID copy lives as a file in the private bucket deal-docs.
alter table public.deals
  add column if not exists kyc jsonb not null default '{}'::jsonb,
  add column if not exists kyc_at timestamptz,
  add column if not exists kyc_by uuid references auth.users(id) on delete set null;

create index if not exists deals_kyc_idx on public.deals(owner_id) where kyc_at is null;

-- ЗМИП чл. 67: the dossier is kept 5 years. A deal with a completed dossier cannot be deleted before that.
create or replace function public.deals_kyc_keep() returns trigger
language plpgsql as $$
begin
  if old.kyc_at is not null and old.kyc_at > now() - interval '5 years' then
    raise exception 'zmip_keep' using hint = 'Досието по ЗМИП се пази 5 години. Маркирайте сделката като „Провалена“.';
  end if;
  return old;
end $$;
drop trigger if exists deals_kyc_keep on public.deals;
create trigger deals_kyc_keep before delete on public.deals
  for each row execute function public.deals_kyc_keep();

-- Completing stamps who and when; clearing kyc_at is allowed only while it is not older than a day (fixing a mistake).
create or replace function public.deals_kyc_stamp() returns trigger
language plpgsql as $$
begin
  if new.kyc_at is not null and (old.kyc_at is null or old.kyc_at <> new.kyc_at) then
    new.kyc_at := now(); new.kyc_by := auth.uid();
  end if;
  if old.kyc_at is not null and new.kyc_at is null and old.kyc_at < now() - interval '1 day' then
    new.kyc_at := old.kyc_at; new.kyc_by := old.kyc_by;
  end if;
  return new;
end $$;
drop trigger if exists deals_kyc_stamp on public.deals;
create trigger deals_kyc_stamp before update of kyc_at on public.deals
  for each row execute function public.deals_kyc_stamp();

select count(*) as deals, count(kyc_at) as with_kyc from public.deals;
