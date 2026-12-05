-- Огледко Build, шаг 10 (2026-12-05): кабинет покупателя.
-- Additive only. Every deal gets a private buyer link (/my/<token>/): the buyer sees the apartment, the payment schedule,
-- the construction stages and feed (public + «buyers» updates), documents the developer uploaded, and can write to the
-- developer. No account is needed: the long random token is the key; the developer can switch the link off or replace it.
-- After Акт 16 / the notary deed the buyer can move the apartment into Огледко Owner (rent it out or sell) — dev_buyer_claim.

-- 1. Buyer link on the deal
alter table public.dev_deals
  add column if not exists buyer_token text,
  add column if not exists buyer_on boolean not null default true,
  add column if not exists buyer_seen_at timestamptz,
  add column if not exists buyer_user uuid references auth.users(id) on delete set null;
update public.dev_deals set buyer_token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') where buyer_token is null;
alter table public.dev_deals alter column buyer_token set default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
alter table public.dev_deals alter column buyer_token set not null;
create unique index if not exists dev_deals_buyer_token on public.dev_deals(buyer_token);
grant update (buyer_on) on public.dev_deals to authenticated;

-- 2. Documents of a deal (private bucket build-docs, path <developer uid>/<deal id>/<file>)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('build-docs', 'build-docs', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp',
  'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;
drop policy if exists "build docs own read" on storage.objects;
create policy "build docs own read" on storage.objects for select to authenticated
  using (bucket_id = 'build-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "build docs own insert" on storage.objects;
create policy "build docs own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'build-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "build docs own delete" on storage.objects;
create policy "build docs own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'build-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create table if not exists public.dev_deal_docs (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.dev_deals(id) on delete cascade,
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  kind text not null default 'other' check (kind in ('contract','annex','act','invoice','plan','other')),
  name text not null check (length(name) between 1 and 140),
  path text not null check (length(path) <= 300),
  size int check (size >= 0),
  to_buyer boolean not null default true,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists dev_deal_docs_deal_idx on public.dev_deal_docs(deal_id, created_at);
alter table public.dev_deal_docs enable row level security;
drop policy if exists "dev docs own read" on public.dev_deal_docs;
create policy "dev docs own read" on public.dev_deal_docs for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev docs own insert" on public.dev_deal_docs;
create policy "dev docs own insert" on public.dev_deal_docs for insert to authenticated
  with check (public.dev_mine(project_id) and split_part(path, '/', 1) = (select auth.uid())::text
    and exists (select 1 from public.dev_deals d where d.id = deal_id and d.project_id = dev_deal_docs.project_id));
drop policy if exists "dev docs own update" on public.dev_deal_docs;
create policy "dev docs own update" on public.dev_deal_docs for update to authenticated using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
drop policy if exists "dev docs own delete" on public.dev_deal_docs;
create policy "dev docs own delete" on public.dev_deal_docs for delete to authenticated using (public.dev_mine(project_id));
revoke all on public.dev_deal_docs from anon;
revoke update on public.dev_deal_docs from authenticated;
grant select, insert, delete on public.dev_deal_docs to authenticated;
grant update (name, kind, to_buyer) on public.dev_deal_docs to authenticated;

-- 3. Messages between the buyer and the developer
create table if not exists public.dev_buyer_msgs (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.dev_deals(id) on delete cascade,
  project_id uuid not null references public.dev_projects(id) on delete cascade,
  sender text not null check (sender in ('buyer','dev')),
  body text not null check (length(body) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists dev_buyer_msgs_deal_idx on public.dev_buyer_msgs(deal_id, created_at);
create index if not exists dev_buyer_msgs_project_idx on public.dev_buyer_msgs(project_id, created_at desc);
alter table public.dev_buyer_msgs enable row level security;
drop policy if exists "dev bmsg own read" on public.dev_buyer_msgs;
create policy "dev bmsg own read" on public.dev_buyer_msgs for select to authenticated using (public.dev_mine(project_id));
drop policy if exists "dev bmsg own insert" on public.dev_buyer_msgs;
create policy "dev bmsg own insert" on public.dev_buyer_msgs for insert to authenticated
  with check (sender = 'dev' and public.dev_mine(project_id)
    and exists (select 1 from public.dev_deals d where d.id = deal_id and d.project_id = dev_buyer_msgs.project_id));
drop policy if exists "dev bmsg own update" on public.dev_buyer_msgs;
create policy "dev bmsg own update" on public.dev_buyer_msgs for update to authenticated using (public.dev_mine(project_id)) with check (public.dev_mine(project_id));
revoke all on public.dev_buyer_msgs from anon;
revoke update on public.dev_buyer_msgs from authenticated;
grant select, insert on public.dev_buyer_msgs to authenticated;
grant update (read_at) on public.dev_buyer_msgs to authenticated;

-- 4. The developer replaces the link (the old one stops working)
create or replace function public.dev_buyer_new_link(p_deal uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not exists (select 1 from public.dev_deals where id = p_deal and public.dev_mine(project_id)) then raise exception 'Няма достъп'; end if;
  update public.dev_deals set buyer_token = t, buyer_on = true, updated_at = now() where id = p_deal;
  return t;
end $$;
revoke execute on function public.dev_buyer_new_link(uuid) from public, anon;
grant execute on function public.dev_buyer_new_link(uuid) to authenticated;

-- 5. The buyer cabinet (anon, by token)
create or replace function public.dev_buyer_deal(p_token text) returns public.dev_deals
language sql stable security definer set search_path = '' as $$
  select d.* from public.dev_deals d
   where length(coalesce(p_token, '')) >= 32 and d.buyer_token = p_token and d.buyer_on and d.stage <> 'cancelled';
$$;
revoke execute on function public.dev_buyer_deal(text) from public, anon, authenticated;

create or replace function public.dev_buyer_cabinet(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d public.dev_deals; p public.dev_projects; u public.dev_units; b public.dev_buildings;
begin
  d := public.dev_buyer_deal(p_token);
  if d.id is null then return null; end if;
  select * into p from public.dev_projects where id = d.project_id;
  select * into u from public.dev_units where id = d.unit_id;
  select * into b from public.dev_buildings where id = u.building_id;
  update public.dev_deals set buyer_seen_at = now() where id = d.id and (buyer_seen_at is null or buyer_seen_at < now() - interval '5 minutes');
  update public.dev_buyer_msgs set read_at = now() where deal_id = d.id and sender = 'dev' and read_at is null;
  return jsonb_build_object(
    'deal', jsonb_build_object('buyer_name', d.buyer_name, 'price', d.price, 'list_price', d.list_price, 'prelim_on', d.prelim_on,
      'notary_on', d.notary_on, 'stage', d.stage, 'claimed', d.buyer_user is not null),
    'project', jsonb_build_object('name', p.name, 'company', p.company, 'city', p.city, 'district', p.district, 'address', p.address,
      'stage', p.stage, 'act14_on', p.act14_on, 'act15_on', p.act15_on, 'act16_on', p.act16_on, 'contact_phone', p.contact_phone,
      'slug', case when p.is_public then p.slug end, 'sea_m', p.sea_m,
      'cover', (select public.dev_photo_url(v) from jsonb_array_elements_text(p.photos) v limit 1)),
    'unit', jsonb_build_object('num', u.num, 'kind', u.kind, 'floor', u.floor, 'entrance', u.entrance, 'area', u.area, 'common_area', u.common_area,
      'terrace', u.terrace, 'exposure', u.exposure, 'sea_view', u.sea_view, 'building', b.name, 'building_id', b.id, 'progress', b.progress, 'progress_at', b.progress_at,
      'plan', case when u.plan_path is not null then public.dev_photo_url(u.plan_path) end),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('label', x.label, 'due_kind', x.due_kind, 'pct', x.pct, 'amount', x.amount,
      'due_on', x.due_on, 'paid_on', x.paid_on, 'paid_amount', x.paid_amount) order by x.sort) from public.dev_payments x where x.deal_id = d.id), '[]'::jsonb),
    'docs', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'name', x.name, 'size', x.size, 'created_at', x.created_at) order by x.created_at)
      from public.dev_deal_docs x where x.deal_id = d.id and x.to_buyer), '[]'::jsonb),
    'buildings', coalesce((select jsonb_agg(jsonb_build_object('id', y.id, 'name', y.name, 'progress', y.progress, 'progress_at', y.progress_at) order by y.sort, y.created_at)
      from public.dev_buildings y where y.project_id = p.id), '[]'::jsonb),
    'updates', coalesce((select jsonb_agg(public.dev_update_json(x) order by x.happened_on desc, x.created_at desc)
      from (select * from public.dev_updates where project_id = p.id and audience in ('public','buyers')
             order by happened_on desc, created_at desc limit 40) x), '[]'::jsonb),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'sender', x.sender, 'body', x.body, 'created_at', x.created_at) order by x.created_at)
      from (select * from public.dev_buyer_msgs where deal_id = d.id order by created_at desc limit 100) x), '[]'::jsonb));
end $$;
revoke execute on function public.dev_buyer_cabinet(text) from public;
grant execute on function public.dev_buyer_cabinet(text) to anon, authenticated;

create or replace function public.dev_buyer_send(p_token text, p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d public.dev_deals; t text := left(trim(coalesce(p_body, '')), 2000); m public.dev_buyer_msgs;
begin
  d := public.dev_buyer_deal(p_token);
  if d.id is null then raise exception 'Няма достъп'; end if;
  if t = '' then raise exception 'Празно съобщение'; end if;
  if (select count(*) from public.dev_buyer_msgs where deal_id = d.id and sender = 'buyer' and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Твърде много съобщения за днес'; end if;
  insert into public.dev_buyer_msgs(deal_id, project_id, sender, body) values (d.id, d.project_id, 'buyer', t) returning * into m;
  return jsonb_build_object('id', m.id, 'sender', m.sender, 'body', m.body, 'created_at', m.created_at);
end $$;
revoke execute on function public.dev_buyer_send(text, text) from public;
grant execute on function public.dev_buyer_send(text, text) to anon, authenticated;

-- 6. Move to Огледко Owner: a signed-in owner takes the apartment data for a new listing.
-- Allowed once the building is done (project at Акт 16) or the notary deed is signed.
create or replace function public.dev_buyer_claim(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare d public.dev_deals; p public.dev_projects; u public.dev_units; me uuid := auth.uid();
begin
  if me is null then raise exception 'Влезте в профила си'; end if;
  if not exists (select 1 from public.profiles where id = me and kind = 'owner') then raise exception 'Само за профил на собственик'; end if;
  d := public.dev_buyer_deal(p_token);
  if d.id is null then raise exception 'Няма достъп'; end if;
  select * into p from public.dev_projects where id = d.project_id;
  if not (d.stage = 'notary' or p.stage = 'a16') then raise exception 'Още не е готово: след Акт 16 или нотариалния акт'; end if;
  if d.buyer_user is not null and d.buyer_user <> me then raise exception 'Апартаментът вече е свързан с друг профил'; end if;
  update public.dev_deals set buyer_user = me where id = d.id;
  select * into u from public.dev_units where id = d.unit_id;
  return jsonb_build_object('project', p.name, 'company', p.company, 'city', p.city, 'district', p.district, 'address', p.address,
    'act16_on', p.act16_on, 'num', u.num, 'kind', u.kind, 'floor', u.floor, 'area', u.area, 'terrace', u.terrace, 'sea_view', u.sea_view,
    'price', d.price);
end $$;
revoke execute on function public.dev_buyer_claim(text) from public, anon;
grant execute on function public.dev_buyer_claim(text) to authenticated;
