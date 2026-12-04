-- Exercises the actual migration function against a disposable two-tenant schema.

-- Verify the migration's EXECUTE boundary before exercising the RPC.
-- has_function_privilege includes privileges inherited through PUBLIC.
do $$
begin
  if not has_function_privilege(
    'authenticated',
    'public.dt_publish_product_request(uuid, uuid)',
    'EXECUTE'
  ) then
    raise exception 'authenticated role cannot execute the product-request publish RPC';
  end if;

  if has_function_privilege(
    'anon',
    'public.dt_publish_product_request(uuid, uuid)',
    'EXECUTE'
  ) then
    raise exception 'anon role unexpectedly inherits EXECUTE on the product-request publish RPC';
  end if;
end;
$$;

-- The SECURITY DEFINER entry point must not be owned by a client-facing role
-- or by a role inherited by anon/authenticated. Pin its function-local path.
do $function_owner$
declare
  v_owner_oid oid;
  v_owner_name name;
  v_security_definer boolean;
  v_config text[];
begin
  select p.proowner, r.rolname, p.prosecdef,
         coalesce(p.proconfig, array[]::text[])
  into v_owner_oid, v_owner_name, v_security_definer, v_config
  from pg_proc p
  join pg_roles r on r.oid = p.proowner
  where p.oid = to_regprocedure(
    'public.dt_publish_product_request(uuid, uuid)'
  );

  if not found then
    raise exception 'product-request publish RPC is missing from pg_proc';
  end if;
  if not coalesce(v_security_definer, false) then
    raise exception 'product-request publish RPC must remain SECURITY DEFINER';
  end if;
  if not (v_config @> array['search_path=public']) then
    raise exception 'product-request publish RPC must pin search_path to public';
  end if;
  if v_owner_name in ('anon', 'authenticated') then
    raise exception 'product-request publish RPC must not be owned by a client-facing role';
  end if;
  if pg_has_role('anon', v_owner_oid, 'MEMBER')
     or pg_has_role('authenticated', v_owner_oid, 'MEMBER') then
    raise exception 'client-facing roles must not inherit the publish RPC owner role';
  end if;
end;
$function_owner$;

do $q$
begin
  if not (select relrowsecurity from pg_class where oid = 'public.dt_memberships'::regclass) then
    raise exception 'dt_memberships RLS is not enabled in the disposable fixture';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.product_requests'::regclass) then
    raise exception 'product_requests RLS is not enabled in the disposable fixture';
  end if;
  if not has_table_privilege('authenticated', 'public.dt_memberships', 'SELECT')
     or not has_table_privilege('authenticated', 'public.product_requests', 'SELECT') then
    raise exception 'authenticated role is missing the source SELECT grants';
  end if;
  if has_table_privilege('authenticated', 'public.product_requests', 'INSERT') then
    raise exception 'authenticated unexpectedly has direct product_requests INSERT privilege';
  end if;
  if has_table_privilege('anon', 'public.dt_memberships', 'SELECT')
     or has_table_privilege('anon', 'public.product_requests', 'SELECT') then
    raise exception 'anon unexpectedly has direct SELECT privilege on tenant/request tables';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'dt_memberships'
      and policyname = 'dt_memberships_select' and cmd = 'SELECT'
  ) then
    raise exception 'dt_memberships self-read policy is missing';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'product_requests'
      and policyname = 'product_requests_select_own_tenant' and cmd = 'SELECT'
  ) then
    raise exception 'product_requests tenant-read policy is missing';
  end if;
end;
$q$;

select set_config('request.jwt.claim.sub', '', false);
set role authenticated;

do $q$
begin
  if (select count(*) from public.dt_memberships) <> 0 then
    raise exception 'null authenticated subject unexpectedly sees membership rows';
  end if;
  if (select count(*) from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 0 then
    raise exception 'null authenticated subject unexpectedly sees product requests';
  end if;
end;
$q$;

do $q$
declare
  v_denied boolean := false;
begin
  begin
    perform public.dt_publish_product_request(
      '55555555-5555-4555-8555-555555555555',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    );
  exception when others then
    if sqlerrm = 'UNAUTHENTICATED' then
      v_denied := true;
    else
      raise;
    end if;
  end;

  if not v_denied then
    raise exception 'publish RPC accepted a caller with a null authenticated subject';
  end if;
end;
$q$;

reset role;

do $q$
begin
  if (select count(*) from public.demands) <> 0 then
    raise exception 'unauthenticated publish unexpectedly created a demand';
  end if;
  if (select status from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 'draft' then
    raise exception 'unauthenticated publish unexpectedly changed request status';
  end if;
end;
$q$;

select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', false);
set role authenticated;

do $q$
begin
  if (select count(*) from public.dt_memberships) <> 1 then
    raise exception 'membership RLS did not restrict user A to their own membership row';
  end if;
  if (select count(*) from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 0 then
    raise exception 'user A can read a request in a tenant where they have no current membership';
  end if;
end;
$q$;

do $mismatch_user$
declare
  v_denied boolean := false;
begin
  begin
    perform public.dt_publish_product_request(
      '55555555-5555-4555-8555-555555555555',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    );
  exception when others then
    if sqlerrm = 'UNAUTHENTICATED' then
      v_denied := true;
    else
      raise;
    end if;
  end;

  if not v_denied then
    raise exception 'publish RPC accepted a caller-supplied user id that differs from auth.uid()';
  end if;
end;
$mismatch_user$;

do $null_user$
declare
  v_denied boolean := false;
begin
  begin
    perform public.dt_publish_product_request(
      '55555555-5555-4555-8555-555555555555',
      NULL::uuid
    );
  exception when others then
    if sqlerrm = 'PRODUCT_REQUEST_NOT_FOUND' then
      v_denied := true;
    else
      raise;
    end if;
  end;

  if not v_denied then
    raise exception 'publish RPC accepted a NULL caller user id';
  end if;
end;
$null_user$;

do $null_request$
declare
  v_denied boolean := false;
begin
  begin
    perform public.dt_publish_product_request(
      NULL::uuid,
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    );
  exception when others then
    if sqlerrm = 'PRODUCT_REQUEST_NOT_FOUND' then
      v_denied := true;
    else
      raise;
    end if;
  end;

  if not v_denied then
    raise exception 'publish RPC accepted a NULL request id';
  end if;
end;
$null_request$;

reset role;

do $state_check$
begin
  if (select count(*) from public.demands) <> 0 then
    raise exception 'mismatched or NULL user-id publish unexpectedly created a demand';
  end if;
  if (select status from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 'draft' then
    raise exception 'mismatched or NULL user-id publish unexpectedly changed request status';
  end if;
end;
$state_check$;
set role authenticated;

do $$
declare
  v_denied boolean := false;
begin
  begin
    perform public.dt_publish_product_request(
      '55555555-5555-4555-8555-555555555555',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    );
  exception when others then
    if sqlerrm = 'PRODUCT_REQUEST_NOT_FOUND' then
      v_denied := true;
    else
      raise;
    end if;
  end;

  if not v_denied then
    raise exception 'publish RPC accepted a request from a tenant with no current membership';
  end if;
end;
$$;

reset role;

do $$
begin
  if (select count(*) from public.demands) <> 0 then
    raise exception 'denied cross-tenant publish unexpectedly created a demand';
  end if;
  if (select status from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 'draft' then
    raise exception 'denied cross-tenant publish unexpectedly changed request status';
  end if;
end;
$$;

-- Membership in the correct tenant is not sufficient when the request belongs to another user.
insert into public.dt_memberships (tenant_id, user_id, role) values
  ('11111111-1111-4111-8111-111111111111', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'member');

select set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', false);
set role authenticated;

do $q$
begin
  if (select count(*) from public.dt_memberships) <> 1 then
    raise exception 'membership RLS exposed rows belonging to another user';
  end if;
  if (select count(*) from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 1 then
    raise exception 'same-tenant member cannot read the tenant-scoped product request';
  end if;
end;
$q$;

do $q$
declare
  v_denied boolean := false;
begin
  begin
    perform public.dt_publish_product_request(
      '55555555-5555-4555-8555-555555555555',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    );
  exception when others then
    if sqlerrm = 'PRODUCT_REQUEST_NOT_FOUND' then
      v_denied := true;
    else
      raise;
    end if;
  end;

  if not v_denied then
    raise exception 'tenant member published a request owned by a different user';
  end if;
end;
$q$;

reset role;

do $q$
begin
  if (select count(*) from public.demands) <> 0 then
    raise exception 'non-owner tenant member unexpectedly created a demand';
  end if;
  if (select status from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 'draft' then
    raise exception 'non-owner tenant member unexpectedly changed request status';
  end if;
end;
$q$;

delete from public.dt_memberships
where tenant_id = '11111111-1111-4111-8111-111111111111'
  and user_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

-- Restore membership in the request's exact tenant; the same owner can now publish.
insert into public.dt_memberships (tenant_id, user_id, role) values
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'member');

select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', false);
set role authenticated;

do $q$
begin
  if (select count(*) from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 1 then
    raise exception 'request owner with restored exact-tenant membership cannot read the request';
  end if;
end;
$q$;

do $$
declare
  v_result jsonb;
begin
  v_result := public.dt_publish_product_request(
    '55555555-5555-4555-8555-555555555555',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  );
  if v_result ->> 'status' <> 'published' then
    raise exception 'member publish did not return published status: %', v_result;
  end if;
end;
$$;

reset role;

do $$
begin
  if (select count(*) from public.demands) <> 1 then
    raise exception 'authorized publish did not create exactly one demand';
  end if;
  if (select status from public.product_requests where id = '55555555-5555-4555-8555-555555555555') <> 'published' then
    raise exception 'authorized publish did not update request status';
  end if;
end;
$$;

select 'PASS: publish RPC ACL and tenant-specific membership are enforced by the migration' as result;


-- QA: repeated publish of the same owned request replays its persisted demand.
-- This RPC's idempotency is resource-state based (product_requests.demand_id),
-- not keyed by the optional HTTP idempotencyKey accepted by the route.
-- Exercise the actual SECURITY DEFINER function twice under the same owner.
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', false);
set role authenticated;

do $repeat_publish$
declare
  v_first jsonb;
  v_second jsonb;
  v_demand_id uuid;
begin
  v_first := public.dt_publish_product_request(
    '55555555-5555-4555-8555-555555555555',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  );
  v_second := public.dt_publish_product_request(
    '55555555-5555-4555-8555-555555555555',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  );

  v_demand_id := (v_first ->> 'demandId')::uuid;
  if v_demand_id is null then
    raise exception 'repeated publish did not return the original demand ID';
  end if;
  if v_second ->> 'demandId' is distinct from v_demand_id::text then
    raise exception 'repeated publish returned a different demand ID: %', v_second;
  end if;
  if v_first ->> 'status' <> 'published' or v_second ->> 'status' <> 'published' then
    raise exception 'repeated publish did not preserve the published result';
  end if;
end;
$repeat_publish$;

reset role;

do $repeat_publish_state$
begin
  if (select count(*) from public.demands) <> 1 then
    raise exception 'repeated publish created a duplicate demand';
  end if;
  if (select demand_id from public.product_requests
      where id = '55555555-5555-4555-8555-555555555555') is null then
    raise exception 'repeated publish lost the persisted demand reference';
  end if;
  if (select status from public.product_requests
      where id = '55555555-5555-4555-8555-555555555555') <> 'published' then
    raise exception 'repeated publish changed the request status';
  end if;
end;
$repeat_publish_state$;

select 'PASS: repeated product-request publish replays the same persisted demand without a second insert' as result;
