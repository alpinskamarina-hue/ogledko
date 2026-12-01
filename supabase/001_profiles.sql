create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  agency text,
  city text,
  phone text,
  lang text not null default 'bg',
  plan text not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
revoke all on public.profiles from anon;
revoke insert, update, delete on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant insert (id, full_name, agency, city, phone, lang) on public.profiles to authenticated;
grant update (full_name, agency, city, phone, lang, updated_at) on public.profiles to authenticated;
