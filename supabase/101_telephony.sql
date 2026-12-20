-- Телефония (облачна АТС): агенцията или самостоятелният брокер свързва своя акаунт в Zadarma с API ключ.
-- Огледко получава известия за всяко обаждане (уебхук), намира клиента по телефона, пише разговора в хронологията,
-- взима записа в частния бакет call-rec, прави резюме и задача; пропуснато обаждане от нов номер става заявка във „Входящи“.
-- Ключът и тайната се пазят тук и ги чете само сървърът (функция telegram): кабинетът няма достъп до таблицата.

create table if not exists public.tel_accounts (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid unique references public.agencies(id) on delete cascade,  -- акаунт на агенцията
  user_id uuid unique references auth.users(id) on delete cascade,         -- или на самостоятелен брокер
  created_by uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'zadarma' check (provider in ('zadarma','cloudtalk','ringostat','ringover')),
  api_key text not null check (length(api_key) between 4 and 200),
  api_secret text not null check (length(api_secret) between 4 and 200),
  hook_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  ext_map jsonb not null default '{}'::jsonb,   -- {"100": "<user id>", ...}: кой брокер е на кой вътрешен номер
  settings jsonb not null default '{"rec": true, "phrase": true, "ai": true, "keep": 12, "missed": true}'::jsonb,
  state jsonb not null default '{}'::jsonb,     -- balance, currency, numbers, exts, hook, checked_at (попълва сървърът)
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((agency_id is null) <> (user_id is null))
);
alter table public.tel_accounts enable row level security;
revoke all on public.tel_accounts from anon, authenticated;

create table if not exists public.tel_calls (
  id uuid primary key default gen_random_uuid(),
  acc_id uuid not null references public.tel_accounts(id) on delete cascade,
  pbx_call_id text not null check (length(pbx_call_id) <= 120),
  dir text not null check (dir in ('in','out')),
  phone text check (length(phone) <= 40),        -- номерът на клиента
  did text check (length(did) <= 40),            -- номерът на агенцията, на който са звъннали
  ext text check (length(ext) <= 20),            -- вътрешен номер в АТС
  user_id uuid references auth.users(id) on delete set null,   -- брокерът на този вътрешен номер
  client_id uuid references public.clients(id) on delete set null,
  state text not null default 'ring' check (state in ('ring','talk','done','missed')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration int check (duration between 0 and 86400),
  disposition text check (length(disposition) <= 40),
  rec_id text check (length(rec_id) <= 200),
  rec_state text not null default 'none' check (rec_state in ('none','wait','saved','fail','off','gone')),
  rec_path text,
  rec_tries int not null default 0,
  event_id uuid references public.client_events(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (acc_id, pbx_call_id)
);
create index if not exists tel_calls_user_idx on public.tel_calls(user_id, started_at desc);
create index if not exists tel_calls_rec_idx on public.tel_calls(rec_state, ended_at) where rec_state = 'wait';
create index if not exists tel_calls_saved_idx on public.tel_calls(ended_at) where rec_state = 'saved';
alter table public.tel_calls enable row level security;
revoke all on public.tel_calls from anon, authenticated;
grant select on public.tel_calls to authenticated;
-- Брокерът вижда своите обаждания (за изскачащия прозорец); ръководителят и колега с право „клиенти“ — на екипа.
drop policy if exists "tel calls read" on public.tel_calls;
create policy "tel calls read" on public.tel_calls for select to authenticated
  using (user_id = (select auth.uid()) or (user_id is not null and public.ag_can(user_id, 'clients')));

-- Изскачащият прозорец при обаждане слуша за нови редове (Realtime спазва политиката отгоре).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tel_calls') then
    alter publication supabase_realtime add table public.tel_calls;
  end if;
end $$;

-- Разговорът от АТС е събитие 'call' в хронологията; meta.tel = id на обаждането, meta.rec = път до записа.
-- Записите: частен бакет, папка = id на клиента; слуша всеки, който вижда клиента.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('call-rec', 'call-rec', false, 52428800, array['audio/mpeg','audio/mp3','audio/wav','audio/ogg'])
on conflict (id) do nothing;
drop policy if exists "call rec read" on storage.objects;
create policy "call rec read" on storage.objects for select to authenticated
  using (bucket_id = 'call-rec' and exists (select 1 from public.clients c
    where c.id::text = (storage.foldername(name))[1] and public.ag_can(c.owner_id, 'clients')));

-- Чий е акаунтът за този брокер: на агенцията му, иначе неговият собствен.
create or replace function public.tel_acc_of(uid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select t.id from public.tel_accounts t join public.agency_members m on m.agency_id = t.agency_id where m.user_id = uid),
    (select t.id from public.tel_accounts t where t.user_id = uid and not exists (select 1 from public.agency_members m where m.user_id = uid)))
$$;
revoke all on function public.tel_acc_of(uuid) from public, anon, authenticated;

-- Клиент по телефон сред брокерите на акаунта (последните 9 цифри, както при дублите).
create or replace function public.tel_find_client(p_acc uuid, p_phone text) returns uuid
language sql stable security definer set search_path = '' as $$
  select c.id from public.clients c
  where public.crm_norm_phone(c.phone) = public.crm_norm_phone(p_phone) and length(public.crm_norm_phone(p_phone)) >= 7
    and c.owner_id in (
      select m.user_id from public.tel_accounts t join public.agency_members m on m.agency_id = t.agency_id where t.id = p_acc
      union select t.user_id from public.tel_accounts t where t.id = p_acc and t.user_id is not null)
  order by (c.lead_state = 'pool'), c.updated_at desc nulls last
  limit 1
$$;
revoke all on function public.tel_find_client(uuid, text) from public, anon, authenticated;

select (select count(*) from public.tel_accounts) as accounts, (select count(*) from public.tel_calls) as calls;
