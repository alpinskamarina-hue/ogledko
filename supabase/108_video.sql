-- 108: видео из фото объекта (Pro → Имоти → «Видео от снимките»).
-- Ролик собирается в браузере брокера, сервер только считает лимит за 30 дней:
-- Старт 5, ИИ секретар 30, Агенция 30 на брокера, пробные 7 дней и ранний доступ 30,
-- Ultra, основатели и админы — без ограничения, Безплатен — 0.
-- Один объект = одно видео: повторная сборка того же объекта в те же 30 дней лимит не тратит.
-- Только добавляет. Повторный запуск безопасен.
create table if not exists public.property_videos (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists property_videos_owner_idx on public.property_videos(owner_id, created_at desc);
alter table public.property_videos enable row level security;
revoke all on public.property_videos from anon, authenticated;

-- null = без ограничения
create or replace function public.video_limit(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select case
    when p.is_admin or p.founder_no is not null then null
    when p.kind = 'owner' then 0
    when p.paid_until > now() then case p.plan when 'ultra' then null when 'sec' then 30 when 'ag' then 30 when 'start' then 5 else 0 end
    when p.plan <> 'free' and p.trial_ends_at > now() then 30
    else 0 end
  from public.profiles p where p.id = uid
$$;
revoke all on function public.video_limit(uuid) from public, anon, authenticated;

create or replace function public.video_quota(p_id uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('limit', public.video_limit(auth.uid()),
    'used', count(distinct v.property_id),
    'again', coalesce(bool_or(v.property_id = p_id), false))
  from public.property_videos v where v.owner_id = auth.uid() and v.created_at > now() - interval '30 days'
$$;

create or replace function public.video_take(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare q jsonb; lim int; known boolean;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  select exists (select 1 from public.profiles where id = auth.uid()) into known;
  if not known then raise exception 'auth'; end if;
  if not exists (select 1 from public.properties p where p.id = p_id and public.same_agency(p.owner_id)) then raise exception 'not found'; end if;
  perform pg_advisory_xact_lock(hashtext('video:' || auth.uid()::text));
  q := public.video_quota(p_id);
  if (q->>'again')::boolean then return q || '{"ok": true}'; end if;
  lim := (q->>'limit')::int;
  if lim is not null and (q->>'used')::int >= lim then return q || '{"ok": false}'; end if;
  insert into public.property_videos(owner_id, property_id) values (auth.uid(), p_id);
  return public.video_quota(p_id) || '{"ok": true}';
end $$;
revoke all on function public.video_quota(uuid), public.video_take(uuid) from public, anon;
grant execute on function public.video_quota(uuid), public.video_take(uuid) to authenticated;

select 'video' as ok;
