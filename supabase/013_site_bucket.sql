-- Public bucket for landing page images; only admins can upload
insert into storage.buckets (id, name, public) values ('site', 'site', true) on conflict (id) do nothing;
drop policy if exists "site admin write" on storage.objects;
create policy "site admin write" on storage.objects for insert to authenticated with check (bucket_id = 'site' and public.is_admin());
drop policy if exists "site admin update" on storage.objects;
create policy "site admin update" on storage.objects for update to authenticated using (bucket_id = 'site' and public.is_admin());
