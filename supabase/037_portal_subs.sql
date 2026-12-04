-- Портал: подписка на новые объекты по запросу (Telegram-бот @OgledkoBot_bot).
-- Посетитель жмёт «Сообщать о новых», функция telegram создаёт строку с токеном (act portal_sub), бот по /start s_<token>
-- привязывает чат. Каждые 5 минут remind() ищет объекты, вышедшие на портал после checked_at, и шлёт их не чаще раза в 3 часа.
-- /stop в боте отключает подписки этого чата. Пишет и читает только функция (service role).
create table if not exists public.portal_subs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  token text not null unique,
  v text,
  lang text not null default 'en',
  deal text,
  filters jsonb not null default '{}'::jsonb,
  tg_chat bigint,
  active boolean not null default false,
  checked_at timestamptz not null default now(),
  sent int not null default 0
);
create index if not exists portal_subs_active_idx on public.portal_subs(checked_at) where active;
alter table public.portal_subs enable row level security;
revoke all on public.portal_subs from anon, authenticated;
