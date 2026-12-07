-- ИИ-фотограф и мебел от снимките (2026-12-07). Само добавяне, нищо не се трие.
-- equipment: ключове от assets/equip.js (напр. 'fridge', 'ac') + собствени текстове на собственика/брокера.
-- photos_ai: { "<път на подобрената снимка>": "<път на оригинала>" } — оригиналът остава в хранилището,
--            купувачът вижда метка «Подобрена» и може да отвори оригинала.
alter table public.properties
  add column if not exists equipment text[] not null default '{}',
  add column if not exists photos_ai jsonb not null default '{}'::jsonb;

-- за кой имот е разходът (лимит «5 подобрени снимки на обява» за безплатния Owner)
alter table public.ai_usage add column if not exists ref text;
create index if not exists ai_usage_ref_idx on public.ai_usage(owner_id, kind, ref);
