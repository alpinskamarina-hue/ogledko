-- 079: brokers (Pro) and owners suggest their own Facebook / Telegram / Viber / Instagram groups.
-- A suggestion goes into social_group_candidates (source = 'user'), next to what the AI finds; the admin approves it in
-- /adm/groups/ → «Кандидаты», and only then the group joins the shared catalog that everyone sees.
-- Checks in suggest_group(): the link must be a group of a known network, it is normalised (no www/m., no ?query, no /posts/…),
-- a group already in the catalog or already suggested is not added twice (the second person just adds a vote),
-- a group the admin rejected is not suggested again, at most 20 suggestions per person per day.

alter table public.social_group_candidates drop constraint if exists social_group_candidates_network_check;
alter table public.social_group_candidates add constraint social_group_candidates_network_check check (network in ('fb','mp','tg','vb','ig'));
alter table public.social_group_candidates add column if not exists source text not null default 'ai';      -- ai | user
alter table public.social_group_candidates add column if not exists suggested_by uuid references auth.users(id) on delete set null;
alter table public.social_group_candidates add column if not exists who text not null default 'all';        -- 'owners' = the person says brokers are not allowed

-- Who suggested a group (the first person and everyone who suggested the same link later).
create table if not exists public.social_group_votes (
  candidate_id uuid not null references public.social_group_candidates(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (candidate_id, user_id)
);
alter table public.social_group_votes enable row level security;
drop policy if exists "votes admin" on public.social_group_votes;
create policy "votes admin" on public.social_group_votes for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Same rules as OGG.detect() in assets/social-groups.js. Case is kept (Telegram/Viber invite codes are case-sensitive);
-- links are compared with lower().
create or replace function public.group_url_norm(u text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    regexp_replace(btrim(coalesce(u, '')), '^https?://', '', 'i'),
    '^(www\.|m\.|web\.|mbasic\.)', '', 'i'),
    case when u ~* 'viber' then '#.*$' else '[?#].*$' end, ''),
    '^((facebook\.com|fb\.com)/groups/[^/]+).*$', '\1', 'i'),
    '^(t\.me|telegram\.me)/(s/)?([^/+][^/]*)/.*$', 't.me/\3', 'i'),
    '/+$', '')
$$;

create or replace function public.group_url_net(u text) returns text
language sql immutable set search_path = '' as $$
  select case
    when u ~* '^(facebook\.com|fb\.com)/marketplace' then 'mp'
    when u ~* '^(facebook\.com|fb\.com|fb\.me)/' then 'fb'
    when u ~* '^(t\.me|telegram\.me)/' then 'tg'
    when u ~* 'viber\.com' then 'vb'
    when u ~* '^instagram\.com/' then 'ig'
    else null end
$$;

-- Returns {st, name?}: st = sent | voted (already waiting for the admin) | exists (already in the list) | rejected | bad | limit.
create or replace function public.suggest_group(p_url text, p_name text default null, p_city text default null, p_area text default null,
  p_deal text default 'sr', p_lang text default 'BG', p_owners boolean default false, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u text := public.group_url_norm(p_url); lu text := lower(public.group_url_norm(p_url)); n text := public.group_url_net(public.group_url_norm(p_url)); g record; c record; me uuid := auth.uid();
begin
  if me is null then raise exception 'not allowed'; end if;
  if n is null or length(u) < 8 or u !~* '^[a-z0-9.-]+\.[a-z]{2,}/.+' then return jsonb_build_object('st', 'bad'); end if;
  if n in ('fb','mp') and lu !~ '^(facebook\.com|fb\.com)/groups/' and lu !~ '^fb\.me/' then return jsonb_build_object('st', 'bad', 'why', 'fb_not_group'); end if;
  select id, name into g from public.social_groups where lower(url) = lu or lower(public.group_url_norm(url)) = lu limit 1;
  if found then return jsonb_build_object('st', 'exists', 'name', g.name); end if;
  select id, name, status into c from public.social_group_candidates where lower(url) = lu or lower(public.group_url_norm(url)) = lu limit 1;
  if found then
    if c.status = 'rejected' then return jsonb_build_object('st', 'rejected'); end if;
    if c.status = 'approved' then return jsonb_build_object('st', 'exists', 'name', c.name); end if;
    insert into public.social_group_votes (candidate_id, user_id) values (c.id, me) on conflict do nothing;
    return jsonb_build_object('st', 'voted', 'name', c.name);
  end if;
  if not public.rl_hit('sg:' || me, 20, 86400) then return jsonb_build_object('st', 'limit'); end if;
  insert into public.social_group_candidates (network, name, url, area, city, deal, lang, note, source, suggested_by, who)
  values (n, nullif(left(btrim(coalesce(p_name, '')), 160), ''), u, nullif(p_area, ''), nullif(p_city, ''),
    case when p_deal in ('s','r','sr') then p_deal else 'sr' end, left(coalesce(nullif(p_lang, ''), 'BG'), 20),
    nullif(left(btrim(coalesce(p_note, '')), 300), ''), 'user', me, case when p_owners then 'owners' else 'all' end)
  returning id into c;
  insert into public.social_group_votes (candidate_id, user_id) values (c.id, me);
  return jsonb_build_object('st', 'sent');
end $$;
revoke all on function public.suggest_group(text, text, text, text, text, text, boolean, text) from public, anon;
grant execute on function public.suggest_group(text, text, text, text, text, text, boolean, text) to authenticated;

-- The person's own suggestions with their status (new = waiting, approved = in the list, rejected).
create or replace function public.my_group_suggestions() returns table (id uuid, network text, name text, url text, city text, area text, status text, at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.network, c.name, c.url, c.city, c.area, c.status, v.created_at
  from public.social_group_votes v join public.social_group_candidates c on c.id = v.candidate_id
  where v.user_id = auth.uid() order by v.created_at desc limit 100
$$;
revoke all on function public.my_group_suggestions() from public, anon;
grant execute on function public.my_group_suggestions() to authenticated;

-- For the admin: who suggested each candidate (name, broker/owner).
create or replace function public.admin_group_suggesters() returns table (candidate_id uuid, user_id uuid, full_name text, kind text, at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query select v.candidate_id, v.user_id, p.full_name, p.kind, v.created_at
    from public.social_group_votes v left join public.profiles p on p.id = v.user_id order by v.created_at;
end $$;
revoke all on function public.admin_group_suggesters() from public, anon;
grant execute on function public.admin_group_suggesters() to authenticated;

select (select count(*) from public.social_group_candidates where source = 'user') as user_suggestions;
