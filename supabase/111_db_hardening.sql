-- 111: правки по советам Supabase (Security Advisor), 2026-12-22.
-- 1) Закрепить search_path у функций, где он не задан.
-- 2) Триггерные функции нельзя вызывать через API: снять EXECUTE с anon/authenticated.
--    Триггеры продолжают работать: право EXECUTE проверяется только при создании триггера.
-- 3) auto_on вызывается только внутри других функций — тоже закрыть от API.
-- Публичные RPC (qa_public_*, dev_public_*, dev_buyer_*, founders_left, is_admin, dev_mine и т.п.)
-- открыты намеренно и не трогаются.

do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname, p.proname) in (('public','stay_paid_sync'),('public','stay_no_overlap'),
      ('public','deals_kyc_keep'),('public','deals_kyc_stamp'),('private','shtab_kind_agent'))
  loop
    execute format('alter function %s set search_path = public, pg_temp', r.f);
  end loop;

  for r in
    select p.oid::regprocedure as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.f);
  end loop;

  for r in
    select p.oid::regprocedure as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'auto_on'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.f);
  end loop;
end $$;
