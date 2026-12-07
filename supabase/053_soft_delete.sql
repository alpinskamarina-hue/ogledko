-- Изтриване на акаунта с кошче за 14 дни: profiles.delete_at = кога ще бъде изтрит завинаги.
-- Докато е в кошчето, секретарят е спрян; при вход потребителят може да върне акаунта (delete_at = null).
-- Окончателното изтриване прави функцията telegram в кронa на 5 минути (?remind=1).
alter table public.profiles add column if not exists delete_at timestamptz;
create index if not exists profiles_delete_at_idx on public.profiles(delete_at) where delete_at is not null;
select 'ok' as soft_delete_ready;
