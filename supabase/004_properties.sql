create table public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  code text,
  deal text not null default 'Продажба' check (deal in ('Продажба','Наем')),
  type text not null default 'Апартамент',
  rooms int check (rooms between 0 and 50),
  area numeric(8,1) check (area >= 0),
  floor text,
  district text,
  city text default 'Варна',
  address text,
  price numeric(12,0) check (price >= 0),
  extra text,
  status text not null default 'Активен' check (status in ('Активен','Капаро','Продаден','Архив')),
  desc_bg text, desc_ru text, desc_en text,
  photos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index properties_owner_idx on public.properties(owner_id, updated_at desc);
alter table public.properties enable row level security;
create policy "own properties" on public.properties for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
revoke all on public.properties from anon;
grant select, insert, update, delete on public.properties to authenticated;
create trigger properties_touch before update on public.properties
  for each row execute function public.touch_updated_at();

alter table public.clients add column property_id uuid references public.properties(id) on delete set null;
alter table public.showings add column property_id uuid references public.properties(id) on delete set null;
create index clients_property_idx on public.clients(property_id);
create index showings_property_idx on public.showings(property_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-photos', 'property-photos', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "own photos insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'property-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos update" on storage.objects for update to authenticated
  using (bucket_id = 'property-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'property-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos select" on storage.objects for select to authenticated
  using (bucket_id = 'property-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
