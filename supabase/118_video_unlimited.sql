-- 118: безлимит видео из фото по отдельному флагу (без статуса основателя).
-- 2026-12-23: у Татьяны и Ольги снят значок основателя, тариф «Агенция» без срока и безлимит видео оставлены.
-- Только добавляет. Повторный запуск безопасен.
alter table public.profiles add column if not exists video_unlimited boolean not null default false;

create or replace function public.video_limit(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select case
    when p.is_admin or p.founder_no is not null or p.video_unlimited then null
    when p.kind = 'owner' then 0
    when p.paid_until > now() then case p.plan when 'ultra' then null when 'sec' then 30 when 'ag' then 30 when 'start' then 5 else 0 end
    when p.plan <> 'free' and p.trial_ends_at > now() then 30
    else 0 end
  from public.profiles p where p.id = uid
$$;
revoke all on function public.video_limit(uuid) from public, anon, authenticated;

update public.profiles set video_unlimited = true, updated_at = now()
 where kind = 'broker' and id in ('8910e4e1-3944-41a4-8a68-c182f1d5e25b', '5d92a473-4223-45f4-9920-497c792f121c');

select 'video_unlimited' as ok;
