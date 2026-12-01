-- Super admin flag (server-only, users cannot set it) and owner account on the top plan
alter table public.profiles add column if not exists is_admin boolean not null default false;
update public.profiles p set plan = 'sec', paid_until = '2099-12-31', is_admin = true, updated_at = now()
  from auth.users u where u.id = p.id and u.email = 'alpinskamarina@gmail.com';
select p.full_name, p.plan, p.paid_until, p.is_admin from public.profiles p where p.is_admin;
