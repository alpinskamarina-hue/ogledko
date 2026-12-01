create table public.clients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  stage text not null default 'Нов' check (stage in ('Нов','Квалифициран','Оглед','Преговори','Сделка','Отказ')),
  hot boolean not null default false,
  interest text,
  budget text,
  payment text,
  timing text,
  lang text,
  source text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index clients_owner_idx on public.clients(owner_id, updated_at desc);

create table public.client_tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index client_tasks_client_idx on public.client_tasks(client_id);
create index client_tasks_owner_idx on public.client_tasks(owner_id);

alter table public.clients enable row level security;
alter table public.client_tasks enable row level security;

create policy "own clients" on public.clients for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "own tasks" on public.client_tasks for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id and exists (select 1 from public.clients c where c.id = client_id and c.owner_id = (select auth.uid())));

revoke all on public.clients, public.client_tasks from anon;
grant select, insert, update, delete on public.clients, public.client_tasks to authenticated;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger clients_touch before update on public.clients
  for each row execute function public.touch_updated_at();
