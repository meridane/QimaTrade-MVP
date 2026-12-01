-- Keep every session's tenant, tree version, and current node coherent.
-- This is an additive policy replacement; it does not rewrite existing rows
-- or change grants. The migration is branch-local until separately reviewed.

begin;

drop policy if exists dt_sessions_all on public.dt_sessions;

create policy dt_sessions_all
on public.dt_sessions
for all
to authenticated
using (
  public.dt_has_tenant_access(tenant_id)
  and user_id = auth.uid()
)
with check (
  public.dt_has_tenant_access(tenant_id)
  and user_id = auth.uid()
  and exists (
    select 1
    from public.dt_tree_versions as v
    join public.dt_trees as t on t.id = v.tree_id
    join public.dt_nodes as n on n.tree_version_id = v.id
    where v.id = public.dt_sessions.tree_version_id
      and t.tenant_id = public.dt_sessions.tenant_id
      and n.id = public.dt_sessions.current_node_id
  )
);

commit;
