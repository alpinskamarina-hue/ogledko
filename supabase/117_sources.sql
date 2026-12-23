-- 117: where visitors of a listing come from (ds/mock-sources.html).
-- property_views.src (081) already holds 'portal' and 'g-<group>'. Now also the channel marks that the cabinet puts on its own links:
--   wa | vb | tg | fb | ig | ms (messenger) | mail | qr (QR in the PDF) | pdf | sel (selection) | b (broker page) | a (agency page) | blog | ad (an ad link from the cabinet)
-- plus ordinary UTM tags from any ad or post (utm_source / utm_medium / utm_campaign) and the site the visitor came from (ref_host).
-- No cookies: the visitor id is the same random id the live link already uses.
alter table public.property_views add column if not exists utm_source text check (utm_source is null or length(utm_source) <= 60);
alter table public.property_views add column if not exists utm_medium text check (utm_medium is null or length(utm_medium) <= 60);
alter table public.property_views add column if not exists utm_campaign text check (utm_campaign is null or length(utm_campaign) <= 100);
alter table public.property_views add column if not exists ref_host text check (ref_host is null or length(ref_host) <= 100);
create index if not exists property_views_visitor_idx on public.property_views(property_id, visitor, created_at desc);

-- The channel of a client / chat, taken from the last opening of the listing before the request (the readable name stays in clients.source).
alter table public.clients add column if not exists src_code text check (src_code is null or length(src_code) <= 40);
alter table public.clients add column if not exists src_campaign text check (src_campaign is null or length(src_campaign) <= 100);
alter table public.conversations add column if not exists source text check (source is null or length(source) <= 60);
alter table public.conversations add column if not exists src_code text check (src_code is null or length(src_code) <= 40);
alter table public.conversations add column if not exists src_campaign text check (src_campaign is null or length(src_campaign) <= 100);

-- «Ссылка для рекламы»: links with UTM that a broker / owner made for one listing. The numbers come from property_views by utm_campaign.
create table if not exists public.promo_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  source text not null check (source in ('facebook','instagram','google','tiktok','other')),
  site text check (site is null or length(site) <= 60),          -- name of the site for 'other'
  name text check (name is null or length(name) <= 60),          -- what the broker typed: «Новогодняя»
  campaign text not null check (campaign ~ '^[a-z0-9-]{3,100}$'), -- utm_campaign: <listing no>-<name>
  created_at timestamptz not null default now(),
  unique (property_id, source, campaign)
);
create index if not exists promo_links_prop_idx on public.promo_links(property_id, created_at desc);
alter table public.promo_links enable row level security;
drop policy if exists "promo links read" on public.promo_links;
create policy "promo links read" on public.promo_links for select to authenticated using (public.can_manage(owner_id));
drop policy if exists "promo links add" on public.promo_links;
create policy "promo links add" on public.promo_links for insert to authenticated
  with check (owner_id = auth.uid() and exists (select 1 from public.properties p where p.id = property_id and p.owner_id = auth.uid()));
drop policy if exists "promo links del" on public.promo_links;
create policy "promo links del" on public.promo_links for delete to authenticated using (owner_id = auth.uid());
revoke all on public.promo_links from anon;
grant select, insert, delete on public.promo_links to authenticated;
