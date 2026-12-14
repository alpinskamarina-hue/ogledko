-- 058: AI discovery of Facebook / Telegram groups per city for the admin catalog (/adm/groups/).
-- The function telegram searches the web (Claude + web search), puts what it finds into social_group_candidates,
-- the admin approves or rejects. Cities the admin has searched once are searched again every week (social_group_scans).
-- Telegram groups in the catalog are checked weekly through their public t.me page: dead ones get alive = false.

alter table public.social_groups add column if not exists alive boolean not null default true;
alter table public.social_groups add column if not exists checked_at timestamptz;
alter table public.social_groups add column if not exists source text not null default 'manual';   -- manual | ai

create table if not exists public.social_group_candidates (
  id uuid primary key default gen_random_uuid(),
  network text not null check (network in ('fb','tg')),
  name text,
  url text not null,
  area text,
  city text,
  deal text not null default 'sr' check (deal in ('s','r','sr')),
  lang text not null default 'BG',
  members integer,
  note text,                                  -- why the AI thinks it fits (rules, activity)
  status text not null default 'new' check (status in ('new','approved','rejected')),
  found_at timestamptz not null default now(),
  seen_at timestamptz not null default now(), -- last time a weekly search found it again
  decided_at timestamptz
);
create unique index if not exists social_group_candidates_url_idx on public.social_group_candidates (lower(url));
alter table public.social_group_candidates enable row level security;
drop policy if exists "candidates admin" on public.social_group_candidates;
create policy "candidates admin" on public.social_group_candidates for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table if not exists public.social_group_scans (
  area text not null,
  city text not null default '',              -- '' = the whole area
  network text not null check (network in ('fb','tg')),
  weekly boolean not null default true,       -- repeat every week
  last_at timestamptz,
  found integer not null default 0,           -- new candidates on the last run
  error text,
  created_at timestamptz not null default now(),
  primary key (area, city, network)
);
alter table public.social_group_scans enable row level security;
drop policy if exists "scans admin" on public.social_group_scans;
create policy "scans admin" on public.social_group_scans for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Every hour the function takes at most one city whose last search is older than 7 days and checks a batch of Telegram groups.
select cron.unschedule('ogledko-groups') where exists (select 1 from cron.job where jobname = 'ogledko-groups');
select cron.schedule('ogledko-groups', '23 * * * *', $cron$
  select net.http_post(
    url := 'https://grjsklkpunjvkdkelkpl.supabase.co/functions/v1/telegram?groups=1',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron', (select value from private.app_config where key = 'cron')),
    body := '{}'::jsonb,
    timeout_milliseconds := 300000)
$cron$);

select (select count(*) from public.social_groups) as groups, (select count(*) from public.social_group_candidates) as candidates, (select count(*) from public.social_group_scans) as scans;
