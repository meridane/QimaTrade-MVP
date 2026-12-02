-- Serialize Decision Tree product selection with tenant-membership revocation.
-- Keep the RPC SECURITY INVOKER; the narrowly scoped helper only locks the caller's
-- own membership row and exposes no membership data.
begin;

create or replace function public.dt_lock_tenant_membership(
  p_tenant_id uuid,
  p_user_id uuid
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    return false;
  end if;

  perform 1
  from public.dt_memberships m
  where m.tenant_id = p_tenant_id
    and m.user_id = p_user_id
  for key share;

  return found;
end;
$$;

revoke all on function public.dt_lock_tenant_membership(uuid, uuid) from public, anon;
grant execute on function public.dt_lock_tenant_membership(uuid, uuid) to authenticated;

create or replace function public.dt_select_product_master(
  p_session_id uuid,
  p_user_id uuid,
  p_product_master_id uuid
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_session public.dt_sessions%rowtype;
  v_product public.product_masters%rowtype;
begin
  select * into v_session
  from public.dt_sessions
  where id = p_session_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'SESSION_NOT_FOUND';
  end if;

  -- Revalidate and retain the exact membership until the surrounding RPC
  -- transaction commits. A concurrent DELETE waits; a prior revocation fails closed.
  if not public.dt_lock_tenant_membership(v_session.tenant_id, p_user_id) then
    raise exception 'SESSION_NOT_FOUND';
  end if;

  select * into v_product
  from public.product_masters
  where id = p_product_master_id and status = 'active';

  if not found then
    raise exception 'PRODUCT_MASTER_NOT_FOUND';
  end if;

  if not exists (
    select 1 from public.dt_nodes n
    where n.id = v_session.current_node_id
      and n.canonical_subcategory_id = v_product.subcategory_id
  ) then
    raise exception 'PRODUCT_MASTER_NOT_IN_CLASSIFICATION';
  end if;

  update public.dt_sessions
  set selected_product_master_id = v_product.id,
      status = 'completed',
      updated_at = now()
  where id = v_session.id;

  if not found then
    raise exception 'SESSION_NOT_FOUND';
  end if;

  return jsonb_build_object(
    'sessionId', v_session.id,
    'productMasterId', v_product.id,
    'productMasterCode', v_product.code,
    'status', 'completed'
  );
end;
$$;

revoke all on function public.dt_select_product_master(uuid, uuid, uuid) from public, anon;
grant execute on function public.dt_select_product_master(uuid, uuid, uuid) to authenticated;

commit;
