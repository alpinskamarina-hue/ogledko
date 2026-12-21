-- 107: базовые факты Рады в базе (Штаб → Рада → «Факты»), а не только в коде функции telegram.
-- rada_facts.body по месту: pro (лендинг Pro), owner (лендинг Owner), build (лендинг Build), portal (портал для покупателей),
-- app (Рада в кабинете брокера, «где что в приложении»). Пустая строка = используется текст из кода (как раньше).
-- Обучение Штаба (rada_knowledge) получает ещё два места: app (кабинет Pro) и project (Рада проекта новостройки, функция build-rada).
-- Только добавляет. Повторный запуск безопасен.

create table if not exists public.rada_facts (
  scope text primary key check (scope in ('pro', 'owner', 'build', 'portal', 'app')),
  body text not null check (length(body) between 200 and 30000),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.rada_facts enable row level security;
revoke all on public.rada_facts from anon, authenticated;

alter table public.rada_knowledge drop constraint if exists rada_knowledge_scope_check;
alter table public.rada_knowledge add constraint rada_knowledge_scope_check check (scope in ('all', 'pro', 'owner', 'build', 'portal', 'app', 'project'));

-- Штаб: сохранить факты места (p_body null или '' = вернуть текст из кода)
create or replace function public.shtab_rada_fact_save(p_scope text, p_body text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  if p_scope not in ('pro', 'owner', 'build', 'portal', 'app') then raise exception 'scope'; end if;
  if coalesce(trim(p_body), '') = '' then
    delete from rada_facts where scope = p_scope;
  else
    if length(p_body) < 200 then raise exception 'Слишком коротко: факты не могут быть короче 200 знаков'; end if;
    insert into rada_facts (scope, body, updated_at, updated_by) values (p_scope, p_body, now(), auth.uid())
    on conflict (scope) do update set body = excluded.body, updated_at = now(), updated_by = auth.uid();
  end if;
  insert into admin_log (admin_id, service, action, details) values (auth.uid(), 'shtab', 'rada_facts', jsonb_build_object('scope', p_scope, 'len', length(coalesce(p_body, ''))));
  return (select coalesce(jsonb_object_agg(scope, jsonb_build_object('body', body, 'at', updated_at)), '{}'::jsonb) from rada_facts);
end $$;

create or replace function public.shtab_rada_facts() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return (select coalesce(jsonb_object_agg(scope, jsonb_build_object('body', body, 'at', updated_at)), '{}'::jsonb) from rada_facts);
end $$;

revoke all on function public.shtab_rada_fact_save(text, text), public.shtab_rada_facts() from public, anon;
grant execute on function public.shtab_rada_fact_save(text, text), public.shtab_rada_facts() to authenticated;
