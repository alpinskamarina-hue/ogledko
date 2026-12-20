-- Единни входящи, канал 1: заявки по имейл.
-- Агенцията (или брокерът) получава адрес <slug>@leads.ogledko.app и пренасочва към него писмата от своята поща.
-- Писмата идват през Brevo Inbound Parsing (MX на leads.ogledko.app) към функцията telegram (?mail=<ключ>).
-- Рада чете всяко писмо: заявка от портал или писмо от клиент -> клиент във „Входящи“ (етап 2 на CRM),
-- бюлетини, сметки и спам -> „Други“. Отговорът на брокера излиза от Огледко с адрес за отговор r-<ключ>@leads.ogledko.app,
-- затова отговорът на клиента се връща в хронологията на същия клиент.

create table if not exists public.mail_boxes (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  agency_id uuid references public.agencies(id) on delete cascade,  -- общ адрес на агенцията
  user_id uuid references auth.users(id) on delete cascade,         -- личен адрес на брокер
  opts jsonb not null default '{}'::jsonb,   -- {portals:true, clients:true, autoreply:true}; липсващо = вкл.
  confirm_code text,                         -- кодът от писмото на Gmail за потвърждение на пренасочването
  confirm_url text,
  confirm_at timestamptz,
  last_at timestamptz,                       -- последно получено писмо
  created_at timestamptz not null default now(),
  check ((agency_id is null) <> (user_id is null))
);
create unique index if not exists mail_boxes_agency_idx on public.mail_boxes(agency_id) where agency_id is not null;
create unique index if not exists mail_boxes_user_idx on public.mail_boxes(user_id) where user_id is not null;
alter table public.mail_boxes enable row level security;
-- Четене и промени само през функциите по-долу.

create table if not exists public.mail_msgs (
  id uuid primary key default gen_random_uuid(),
  box text references public.mail_boxes(slug) on delete set null,
  owner_id uuid references auth.users(id) on delete set null,      -- брокерът, при когото е писмото
  agency_id uuid references public.agencies(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  dir text not null check (dir in ('in','out')),
  kind text not null check (kind in ('lead','client','reply','other','system','out','auto')),
  from_addr text, from_name text, to_addr text,
  subject text check (length(subject) <= 500),
  body text check (length(body) <= 20000),     -- текстът на писмото
  parsed jsonb not null default '{}'::jsonb,   -- какво е разчела Рада: name, phone, email, lang, src, want, ref, marks …
  msg_id text, in_reply_to text,
  reply_key text unique,                       -- изходящо: r-<reply_key>@leads.ogledko.app
  spam real,
  created_at timestamptz not null default now()
);
create index if not exists mail_msgs_client_idx on public.mail_msgs(client_id, created_at desc);
create index if not exists mail_msgs_box_idx on public.mail_msgs(box, created_at desc);
create index if not exists mail_msgs_other_idx on public.mail_msgs(agency_id, owner_id, created_at desc) where kind = 'other';
alter table public.mail_msgs enable row level security;
-- Писмото на клиент вижда всеки, който вижда клиента. Писмата в „Други“ вижда собственикът на адреса,
-- а за общия адрес на агенцията ръководителят и управителят.
-- authenticated не чете agency_members направо: проверката е в security definer функция.
create or replace function public.mail_ag_lead(ag uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.agency_members m where m.agency_id = ag and m.user_id = auth.uid() and m.role in ('owner','manager'))
$$;
revoke all on function public.mail_ag_lead(uuid) from public, anon;
grant execute on function public.mail_ag_lead(uuid) to authenticated;
drop policy if exists "mail read" on public.mail_msgs;
create policy "mail read" on public.mail_msgs for select to authenticated using (
  (client_id is not null and exists (select 1 from public.clients c where c.id = client_id and public.ag_can(c.owner_id, 'clients')))
  or (client_id is null and owner_id = (select auth.uid()))
  or (client_id is null and agency_id is not null and public.mail_ag_lead(agency_id)));
grant select on public.mail_msgs to authenticated;

-- Нов вид събитие в хронологията: имейл (meta: dir, subj, from, mail, auto).
alter table public.client_events drop constraint if exists client_events_kind_check;
alter table public.client_events add constraint client_events_kind_check
  check (kind in ('call','note','stage','owner','lead','claim','merge','mail'));

-- Отговор с имейл също значи, че брокерът е поел заявката.
create or replace function public.event_lead_touch() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.kind in ('call','note') or (new.kind = 'mail' and new.meta->>'dir' = 'out' and coalesce(new.meta->>'auto','') = '') then
    update public.clients set lead_state = 'taken', taken_at = now()
    where id = new.client_id and lead_state = 'new' and owner_id = new.owner_id;
  end if;
  return null;
end $$;

-- Свободно име за адреса: от адреса на страницата на агенцията / ника на брокера / името.
create or replace function public.mail_slug_pick(p_base text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare b text; s text; i int := 1;
begin
  b := lower(coalesce(p_base, ''));
  b := translate(b, 'абвгдежзийклмнопрстуфхцчшщъьюяыэё', 'abvgdejziiklmnoprstufhccssayuyiee');
  b := regexp_replace(b, '[^a-z0-9]+', '-', 'g');
  b := trim(both '-' from b);
  b := left(b, 30);
  b := trim(both '-' from b);
  if length(b) < 3 then b := 'agent'; end if;
  if b in ('r','admin','test','noreply','postmaster','abuse','leads','info','support','ogledko') then b := b || '-1'; end if;
  s := b;
  while exists (select 1 from public.mail_boxes where slug = s) loop
    i := i + 1; s := b || '-' || i;
  end loop;
  return s;
end $$;

-- Моите адреси: общият на агенцията (ако съм в агенция) и личният. Създава ги при първо отваряне.
create or replace function public.mail_box_get() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); ag uuid; role text; a record; pr record; out jsonb := '[]'::jsonb; bx record; lead boolean;
begin
  if uid is null then return null; end if;
  select m.agency_id, m.role into ag, role from public.agency_members m where m.user_id = uid;
  lead := role in ('owner','manager');
  if ag is not null and not exists (select 1 from public.mail_boxes where agency_id = ag) and lead then
    select * into a from public.agencies where id = ag;
    insert into public.mail_boxes(slug, agency_id) values (public.mail_slug_pick(coalesce(a.slug, a.name)), ag) on conflict do nothing;
  end if;
  if not exists (select 1 from public.mail_boxes where user_id = uid) then
    select * into pr from public.profiles where id = uid;
    insert into public.mail_boxes(slug, user_id) values (public.mail_slug_pick(coalesce(pr.handle, pr.full_name, 'agent')), uid) on conflict do nothing;
  end if;
  for bx in select * from public.mail_boxes where user_id = uid or (ag is not null and agency_id = ag) order by (agency_id is null) loop
    out := out || jsonb_build_object(
      'slug', bx.slug, 'kind', case when bx.agency_id is null then 'me' else 'agency' end,
      'edit', coalesce(bx.user_id = uid, false) or coalesce(lead, false),
      'opts', bx.opts, 'last_at', bx.last_at, 'created_at', bx.created_at,
      'code', case when bx.confirm_at > now() - interval '3 days' then bx.confirm_code end,
      'code_url', case when bx.confirm_at > now() - interval '3 days' then bx.confirm_url end,
      'code_at', bx.confirm_at,
      'n7', (select count(*) from public.mail_msgs x where x.box = bx.slug and x.dir = 'in' and x.created_at > now() - interval '7 days'),
      'leads7', (select count(*) from public.mail_msgs x where x.box = bx.slug and x.kind = 'lead' and x.created_at > now() - interval '7 days'),
      'other', (select count(*) from public.mail_msgs x where x.box = bx.slug and x.kind = 'other' and x.created_at > now() - interval '30 days'),
      'last_src', (select x.parsed->>'src' from public.mail_msgs x where x.box = bx.slug and x.dir = 'in' order by x.created_at desc limit 1));
  end loop;
  return out;
end $$;

create or replace function public.mail_box_save(p_slug text, p_opts jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare bx public.mail_boxes; o jsonb := '{}'::jsonb; k text;
begin
  select * into bx from public.mail_boxes where slug = p_slug;
  if bx.slug is null then return false; end if;
  if not (coalesce(bx.user_id = auth.uid(), false) or (bx.agency_id is not null and exists (select 1 from public.agency_members m
      where m.agency_id = bx.agency_id and m.user_id = auth.uid() and m.role in ('owner','manager')))) then
    raise exception 'forbidden';
  end if;
  foreach k in array array['portals','clients','autoreply'] loop
    if p_opts ? k then o := o || jsonb_build_object(k, (p_opts->>k)::boolean); end if;
  end loop;
  update public.mail_boxes set opts = opts || o where slug = p_slug;
  return true;
end $$;

revoke all on function public.mail_slug_pick(text), public.mail_box_get(), public.mail_box_save(text, jsonb) from public, anon;
grant execute on function public.mail_box_get(), public.mail_box_save(text, jsonb) to authenticated;
