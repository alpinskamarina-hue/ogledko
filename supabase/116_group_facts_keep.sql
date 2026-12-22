-- 116: once after the function update. Where Явор emptied known object types or the segment of a property group, the earlier values come back.
-- Groups filled in by hand are not touched. Safe to run again.
with f as (
  select distinct on (details->>'group') (details->>'group')::uuid as id, details->'was' as was, details->'now' as now
    from public.admin_log where service = 'groups' and action = 'agent_facts' order by details->>'group', created_at desc
)
update public.social_groups g set
  types = case when g.types is null and jsonb_typeof(f.was->'types') = 'array' then array(select jsonb_array_elements_text(f.was->'types')) else g.types end,
  segment = coalesce(g.segment, f.was->>'segment')
from f where f.id = g.id and g.facts_by = 'agent' and g.kind = 're' and f.was->>'kind' = 're' and f.now->>'kind' = 're'
  and ((g.types is null and jsonb_typeof(f.was->'types') = 'array') or (g.segment is null and f.was->>'segment' is not null));
