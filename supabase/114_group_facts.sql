-- 114: Явор fills in what a group is about and how alive it is (telegram function yavorFacts, groupsCheck; assets/og-promo.js score).
-- social_groups.activity      = 0 silent for two months | 1 rare posts | 2 active | 3 very active; null = not known (never a guess).
-- social_groups.activity_note = what was seen, in Russian for the catalog ("12 постов за неделю", "85 онлайн").
-- social_groups.facts_by      = who set types/segment/kind: name (111, from the name) | agent (Явор) | admin (by hand: Явор never changes it).
-- social_groups.facts_at      = when Явор last read the group; he comes back after 30 days.
-- The same facts on candidates go to the catalog together with the group. Changes are kept in admin_log (action 'agent_facts').
-- Safe to run again.

alter table public.social_groups
  add column if not exists activity smallint,
  add column if not exists activity_note text,
  add column if not exists activity_at timestamptz,
  add column if not exists facts_by text,
  add column if not exists facts_at timestamptz;
alter table public.social_groups drop constraint if exists social_groups_activity_check;
alter table public.social_groups add constraint social_groups_activity_check check (activity between 0 and 3);
alter table public.social_groups drop constraint if exists social_groups_facts_by_check;
alter table public.social_groups add constraint social_groups_facts_by_check check (facts_by in ('name', 'agent', 'admin'));
update public.social_groups set facts_by = 'name' where facts_by is null and kind is not null and facts_at is null;

alter table public.social_group_candidates
  add column if not exists types text[],
  add column if not exists segment text,
  add column if not exists kind text,
  add column if not exists activity smallint,
  add column if not exists activity_note text;
alter table public.social_group_candidates drop constraint if exists social_group_candidates_facts_check;
alter table public.social_group_candidates add constraint social_group_candidates_facts_check check (
  types <@ array['flat', 'house', 'plot', 'com', 'park'] and segment in ('low', 'high') and kind in ('re', 'com', 'flea') and activity between 0 and 3);

-- Явор's room: how much is filled in and what he changed lately.
create or replace function public.shtab_yavor_facts() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.shtab_guard();
  return jsonb_build_object(
    'total', (select count(*) from social_groups where enabled),
    'read', (select count(*) from social_groups where enabled and facts_at > now() - interval '31 days'),
    'by_admin', (select count(*) from social_groups where enabled and facts_by = 'admin'),
    'activity', (select coalesce(jsonb_object_agg(a, n), '{}'::jsonb) from (select coalesce(activity::text, 'none') a, count(*) n from social_groups where enabled group by 1) t),
    'changes', (select coalesce(jsonb_agg(jsonb_build_object('at', l.created_at, 'group', g.name, 'id', g.id, 'was', l.details->'was', 'now', l.details->'now', 'why', l.details->>'why') order by l.created_at desc), '[]'::jsonb)
      from (select * from admin_log where service = 'groups' and action = 'agent_facts' order by created_at desc limit 12) l join social_groups g on g.id = (l.details->>'group')::uuid)
  );
end $$;
revoke all on function public.shtab_yavor_facts() from public, anon;
grant execute on function public.shtab_yavor_facts() to authenticated;
