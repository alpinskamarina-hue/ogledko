-- Stage 5 of the CRM plan: foreign buyers and the document checklist of a deal. Additive only.

alter table public.clients
  add column if not exists citizenship text,
  add column if not exists is_eu boolean,
  add column if not exists has_lnch boolean not null default false,
  add column if not exists remote_buy boolean not null default false,
  add column if not exists need_translator boolean not null default false;

-- {"<doc key>": {"ok": true, "files": ["<owner>/<deal>/<file>"]}}
alter table public.deals
  add column if not exists docs jsonb not null default '{}'::jsonb;

-- Private bucket for deal documents: only the broker who uploaded them can read them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('deal-docs', 'deal-docs', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;
drop policy if exists "own deal docs insert" on storage.objects;
drop policy if exists "own deal docs select" on storage.objects;
drop policy if exists "own deal docs delete" on storage.objects;
create policy "own deal docs insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'deal-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own deal docs select" on storage.objects for select to authenticated
  using (bucket_id = 'deal-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own deal docs delete" on storage.objects for delete to authenticated
  using (bucket_id = 'deal-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

select count(*) as clients from public.clients;
