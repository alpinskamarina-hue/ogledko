-- Fix (2026-12-16): «permission denied for table profiles» при сохранении профиля.
-- 073 добавила profiles.since_year, 074 — profiles.work_mode, но кабинет обновляет их напрямую,
-- а права на UPDATE у authenticated выданы по колонкам (001_profiles.sql) — эти две не были выданы.
grant update (since_year, work_mode) on public.profiles to authenticated;

select column_name from information_schema.column_privileges
 where table_schema = 'public' and table_name = 'profiles' and grantee = 'authenticated'
   and privilege_type = 'UPDATE' and column_name in ('since_year', 'work_mode');
