-- Fix (2026-12-16): кнопка «Върни акаунта» падала с «permission denied for table profiles»:
-- у authenticated нет права UPDATE на profiles.delete_at (и давать его напрямую не нужно —
-- тогда можно было бы поставить любую дату удаления). Возвращаем аккаунт через RPC: только своё, только в null.
create or replace function public.account_restore()
returns boolean language sql security definer set search_path = public as $$
  update public.profiles set delete_at = null where id = auth.uid() and delete_at is not null returning true;
$$;
revoke all on function public.account_restore() from public, anon;
grant execute on function public.account_restore() to authenticated;
select 'ok' as account_restore_ready;
