-- 084: описание объекта на языке группы для любой страны (2026-12-20): французский, иврит и следующие языки без новых колонок.
-- properties.desc_tr = {"fr": "...", "he": "..."}; немецкий остаётся в desc_de (081). Пишет только функция telegram (translate_desc).
alter table public.properties add column if not exists desc_tr jsonb not null default '{}'::jsonb;
select count(*) filter (where desc_tr <> '{}'::jsonb) as with_tr from public.properties;
