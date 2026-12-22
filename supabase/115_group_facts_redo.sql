-- 115: once after the function update. Явор's first readings (2026-12-22) are put back and read again with clearer rules,
-- and Telegram groups without a known activity are checked in the next hours instead of within a week. Groups filled in by hand are not touched.
with f as (
  select distinct on (details->>'group') (details->>'group')::uuid as id, details->'was' as was
    from public.admin_log where service = 'groups' and action = 'agent_facts' and created_at < '2026-12-22 22:00+00' order by details->>'group', created_at
)
update public.social_groups g set
  kind = f.was->>'kind', segment = f.was->>'segment',
  types = case when jsonb_typeof(f.was->'types') = 'array' then array(select jsonb_array_elements_text(f.was->'types')) end,
  facts_by = case when f.was->>'kind' is not null then 'name' end
from f where f.id = g.id and g.facts_by = 'agent';
update public.social_groups set facts_at = null where facts_at < '2026-12-22 22:00+00' and facts_by is distinct from 'admin';
update public.social_groups set checked_at = null where network = 'tg' and activity_at is null;
