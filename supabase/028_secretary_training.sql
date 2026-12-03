-- Training the secretary from the profile: answer style, things it must not say,
-- and a knowledge base of ready answers (written by the broker, picked from templates,
-- or learned from the broker's corrections and own replies in chats).

alter table public.secretary_settings
  add column if not exists addr text not null default 'vy',
  add column if not exists reply_len text not null default 'mid',
  add column if not exists emoji boolean not null default false,
  add column if not exists greeting text,
  add column if not exists signature text,
  add column if not exists bans jsonb not null default '[{"t":"Да обещава отстъпка или пазарлък","on":true},{"t":"Да казва точния адрес преди записан оглед","on":true},{"t":"Да коментира комисионата","on":false}]'::jsonb;
alter table public.secretary_settings drop constraint if exists secretary_settings_style_check;
alter table public.secretary_settings add constraint secretary_settings_style_check check (
  addr in ('vy','ty') and reply_len in ('short','mid','long')
  and (greeting is null or length(greeting) <= 300) and (signature is null or length(signature) <= 120)
  and jsonb_typeof(bans) = 'array' and length(bans::text) <= 4000);

create table if not exists public.secretary_knowledge (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  q text not null check (length(q) between 1 and 300),
  a text not null check (length(a) between 1 and 1500),
  source text not null default 'manual' check (source in ('manual','tpl','fix','reply')),
  tpl text,
  created_at timestamptz not null default now()
);
create index if not exists secretary_knowledge_owner_idx on public.secretary_knowledge(owner_id, created_at desc);
alter table public.secretary_knowledge enable row level security;
drop policy if exists "own knowledge" on public.secretary_knowledge;
create policy "own knowledge" on public.secretary_knowledge for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
revoke all on public.secretary_knowledge from anon;
grant select, insert, update, delete on public.secretary_knowledge to authenticated;
