-- Restrict the Decision Tree product-selection RPC to authenticated callers.
-- The function is SECURITY INVOKER; this explicit ACL removes PostgreSQL's default
-- PUBLIC EXECUTE grant while retaining the authenticated application contract.
-- This additive migration is branch-local until separately reviewed and approved.
begin;

revoke all on function public.dt_select_product_master(uuid, uuid, uuid)
  from public, anon;

grant execute on function public.dt_select_product_master(uuid, uuid, uuid)
  to authenticated;

commit;
