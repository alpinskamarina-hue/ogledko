create table public.showings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  starts_at timestamptz not null,
  duration_min int not null default 45 check (duration_min between 10 and 480),
  place text,
  status text not null default 'planned' check (status in ('planned','confirmed','done','cancelled')),
  outcome text check (outcome in ('Хареса','Мисли','Не става')),
  note text,
  sheet_text text,
  signature text check (signature is null or length(signature) < 400000),
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index showings_owner_time_idx on public.showings(owner_id, starts_at);
create index showings_client_idx on public.showings(client_id);

alter table public.showings enable row level security;
create policy "own showings" on public.showings for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id and exists (select 1 from public.clients c where c.id = client_id and c.owner_id = (select auth.uid())));

revoke all on public.showings from anon;
grant select, insert, update, delete on public.showings to authenticated;

create trigger showings_touch before update on public.showings
  for each row execute function public.touch_updated_at();
