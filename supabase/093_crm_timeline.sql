-- CRM за агенции, етап 1: хронология на клиента.
-- client_events пази това, което няма друга таблица: разговори (записани на ръка или с глас), бележки,
-- смяна на етапа, смяна на брокера, заявки и спорове за клиент (етапи 2–3 добавят своите видове).
-- Останалото (задачи, огледи, подборки, оферти, отваряния на връзки, разговори със секретаря) кабинетът
-- събира от техните таблици и подрежда в една лента.

create table if not exists public.client_events (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade, -- кой го е направил
  kind text not null check (kind in ('call','note','stage','owner','lead','claim','merge')),
  dir text check (dir in ('in','out')),            -- разговор: входящ / изходящ
  dur_min int check (dur_min between 0 and 600),  -- разговор: минути
  body text check (length(body) <= 4000),          -- резюме / бележка
  meta jsonb not null default '{}'::jsonb,         -- raw (диктовката), ai, from/to, reason …
  created_at timestamptz not null default now()
);
create index if not exists client_events_client_idx on public.client_events(client_id, created_at desc);
create index if not exists client_events_owner_idx on public.client_events(owner_id, created_at desc);
alter table public.client_events enable row level security;

-- Вижда и пише събития всеки, който вижда клиента (собственикът, ръководителят, агент с право „клиенти“).
-- Записът е от името на този, който пише; поправя и трие само своите бележки и разговори.
drop policy if exists "events read" on public.client_events;
create policy "events read" on public.client_events for select to authenticated
  using (exists (select 1 from public.clients c where c.id = client_id and public.ag_can(c.owner_id, 'clients')));
drop policy if exists "events add" on public.client_events;
create policy "events add" on public.client_events for insert to authenticated
  with check (owner_id = (select auth.uid()) and kind in ('call','note')
    and exists (select 1 from public.clients c where c.id = client_id and public.ag_can(c.owner_id, 'clients')));
drop policy if exists "events edit" on public.client_events;
create policy "events edit" on public.client_events for update to authenticated
  using (owner_id = (select auth.uid()) and kind in ('call','note'))
  with check (owner_id = (select auth.uid()) and kind in ('call','note'));
drop policy if exists "events del" on public.client_events;
create policy "events del" on public.client_events for delete to authenticated
  using (owner_id = (select auth.uid()) and kind in ('call','note'));
grant select, insert, update, delete on public.client_events to authenticated;

-- Смяна на етапа и на брокера се записва сама (и когато я прави секретарят или сървърът).
create or replace function public.client_log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.stage is distinct from old.stage then
    insert into public.client_events(client_id, owner_id, kind, meta)
    values (new.id, coalesce(auth.uid(), new.owner_id), 'stage', jsonb_build_object('from', old.stage, 'to', new.stage, 'ai', auth.uid() is null));
  end if;
  if new.owner_id is distinct from old.owner_id then
    insert into public.client_events(client_id, owner_id, kind, meta)
    values (new.id, coalesce(auth.uid(), new.owner_id), 'owner', jsonb_build_object('from', old.owner_id, 'to', new.owner_id,
      'reason', coalesce(nullif(current_setting('ogledko.owner_reason', true), ''), 'manual')));
  end if;
  return null;
end $$;
drop trigger if exists clients_log_change on public.clients;
create trigger clients_log_change after update of stage, owner_id on public.clients
  for each row execute function public.client_log_change();

select count(*) as events from public.client_events;
