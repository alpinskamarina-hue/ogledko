-- CRM за агенции, етап 4: фунии и канбан.
-- Причина за отказ на клиента (за анализ и за „върни след 90 дни“) и кога е отказал.
alter table public.clients
  add column if not exists lost_reason text check (length(lost_reason) <= 60),
  add column if not exists lost_at timestamptz;

create or replace function public.clients_lost_set() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.stage = 'Отказ' and (tg_op = 'INSERT' or old.stage is distinct from 'Отказ') then
    new.lost_at := now();
  elsif new.stage <> 'Отказ' then
    new.lost_at := null; new.lost_reason := null;
  end if;
  return new;
end $$;
drop trigger if exists clients_lost_set on public.clients;
create trigger clients_lost_set before insert or update of stage on public.clients for each row execute function public.clients_lost_set();

update public.clients set lost_at = updated_at where stage = 'Отказ' and lost_at is null;
select count(*) filter (where stage = 'Отказ') as lost from public.clients;
