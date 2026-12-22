-- 109: Явор — добавить новую страну из Штаба (2026-12-22).
-- geo_places.search: как искать группы этой страны (кто участники, языки, запросы для Facebook, описание для Telegram).
-- Заполняет функция telegram (action shtab_yavor, what 'add') по названию страны; для de/fr/gb/il остаются запросы из кода.
alter table public.geo_places add column if not exists search jsonb;
comment on column public.geo_places.search is 'Yavor search hints: {who, langs, fb:[queries], tg}';
