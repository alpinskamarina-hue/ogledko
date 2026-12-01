create table public.secretary_settings (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  slug text unique not null default substr(md5(random()::text), 1, 10),
  tone text not null default 'Приятелски',
  langs text[] not null default array['BG','RU','EN'],
  ask jsonb not null default '[]'::jsonb,
  escalate jsonb not null default '[]'::jsonb,
  rules jsonb not null default '[]'::jsonb,
  extra text,
  updated_at timestamptz not null default now()
);
alter table public.secretary_settings enable row level security;
create policy "own settings" on public.secretary_settings for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
revoke all on public.secretary_settings from anon;
grant select, insert, update on public.secretary_settings to authenticated;
create trigger secretary_settings_touch before update on public.secretary_settings
  for each row execute function public.touch_updated_at();

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  channel text not null default 'telegram',
  chat_id bigint not null,
  title text,
  lang text,
  status text not null default 'ai' check (status in ('ai','wait','me','done')),
  reason text,
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (owner_id, channel, chat_id)
);
create index conversations_owner_idx on public.conversations(owner_id, last_at desc);
create index conversations_client_idx on public.conversations(client_id);
alter table public.conversations enable row level security;
create policy "own conversations" on public.conversations for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
revoke all on public.conversations from anon;
grant select, update, delete on public.conversations to authenticated;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('client','ai','broker','system')),
  text text not null,
  created_at timestamptz not null default now()
);
create index messages_conv_idx on public.messages(conversation_id, created_at);
create index messages_owner_idx on public.messages(owner_id);
alter table public.messages enable row level security;
create policy "own messages" on public.messages for select to authenticated
  using ((select auth.uid()) = owner_id);
revoke all on public.messages from anon;
grant select on public.messages to authenticated;
