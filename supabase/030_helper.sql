-- In-app helper for the broker: which persona they picked (f = Рада, m = Радо). Null until they choose.
alter table public.profiles add column if not exists helper text;
alter table public.profiles drop constraint if exists profiles_helper_check;
alter table public.profiles add constraint profiles_helper_check check (helper is null or helper in ('f','m'));
grant update (helper) on public.profiles to authenticated;
