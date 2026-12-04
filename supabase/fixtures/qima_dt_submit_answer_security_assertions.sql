-- Read-only SECURITY DEFINER and EXECUTE ACL contract for dt_submit_answer.
-- This fixture is run only in the disposable qima_dt_submit_test database.
begin;

do $qima$
declare
  v_function record;
  v_function_oid oid := 'public.dt_submit_answer(uuid,uuid,integer,uuid,text,text,uuid)'::regprocedure;
  v_public_execute boolean;
begin
  select p.oid, p.prosecdef, p.proconfig, p.proowner, p.proacl
  into v_function
  from pg_proc p
  where p.oid = v_function_oid;

  if not found then
    raise exception 'FAIL: canonical dt_submit_answer signature is missing';
  end if;

  if not v_function.prosecdef then
    raise exception 'FAIL: dt_submit_answer must remain SECURITY DEFINER';
  end if;

  if not coalesce(v_function.proconfig, array[]::text[]) @> array['search_path=public'] then
    raise exception 'FAIL: dt_submit_answer must pin search_path to public';
  end if;

  if pg_get_userbyid(v_function.proowner) in ('anon', 'authenticated') then
    raise exception 'FAIL: dt_submit_answer owner must not be a client role';
  end if;

  if pg_has_role('anon', v_function.proowner, 'MEMBER')
    or pg_has_role('authenticated', v_function.proowner, 'MEMBER') then
    raise exception 'FAIL: dt_submit_answer owner must not be a member of a client-facing role';
  end if;

  select exists (
    select 1
    from aclexplode(
      coalesce(v_function.proacl, acldefault('f', v_function.proowner))
    ) acl
    where acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  )
  into v_public_execute;

  if v_public_execute then
    raise exception 'FAIL: PUBLIC must not inherit dt_submit_answer EXECUTE';
  end if;

  if has_function_privilege('anon', v_function_oid, 'EXECUTE') then
    raise exception 'FAIL: anon must not execute dt_submit_answer';
  end if;

  if not has_function_privilege('authenticated', v_function_oid, 'EXECUTE') then
    raise exception 'FAIL: authenticated must retain dt_submit_answer EXECUTE';
  end if;

  raise notice 'PASS: dt_submit_answer SECURITY DEFINER owner is outside client-role membership, with fixed search_path and least-privilege EXECUTE ACL.';
end
$qima$;

rollback;


-- Read-only ACL and RLS policy contract for the tenant access helper.
-- This runs only after the canonical Decision Tree migrations in qima_dt_submit_test.
do $qima_tenant_access$
declare
  v_function record;
  v_function_oid oid := 'public.dt_has_tenant_access(uuid)'::regprocedure;
  v_public_execute boolean;
  v_authenticated_oid oid;
  v_authenticated_bypass boolean;
  v_policy record;
  v_expected record;
  v_policy_count integer;
  v_policy_expression text;
begin
  select p.oid, p.prosecdef, p.proconfig, p.proowner, p.proacl
  into v_function
  from pg_proc p
  where p.oid = v_function_oid;

  if not found then
    raise exception 'FAIL: canonical dt_has_tenant_access signature is missing';
  end if;

  if not v_function.prosecdef then
    raise exception 'FAIL: dt_has_tenant_access must remain SECURITY DEFINER';
  end if;

  if not coalesce(v_function.proconfig, array[]::text[]) @> array['search_path=public'] then
    raise exception 'FAIL: dt_has_tenant_access must pin search_path to public';
  end if;

  if pg_get_userbyid(v_function.proowner) in ('anon', 'authenticated') then
    raise exception 'FAIL: dt_has_tenant_access owner must not be a client role';
  end if;

  if pg_has_role('anon', v_function.proowner, 'MEMBER')
    or pg_has_role('authenticated', v_function.proowner, 'MEMBER') then
    raise exception 'FAIL: dt_has_tenant_access owner must not be a member of a client-facing role';
  end if;

  select exists (
    select 1
    from aclexplode(
      coalesce(v_function.proacl, acldefault('f', v_function.proowner))
    ) acl
    where acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  )
  into v_public_execute;

  if v_public_execute then
    raise exception 'FAIL: PUBLIC must not inherit dt_has_tenant_access EXECUTE';
  end if;

  if has_function_privilege('anon', v_function_oid, 'EXECUTE') then
    raise exception 'FAIL: anon must not execute dt_has_tenant_access';
  end if;

  if not has_function_privilege('authenticated', v_function_oid, 'EXECUTE') then
    raise exception 'FAIL: authenticated must retain dt_has_tenant_access EXECUTE';
  end if;

  select r.oid, r.rolbypassrls
  into v_authenticated_oid, v_authenticated_bypass
  from pg_roles r
  where r.rolname = 'authenticated';

  if not found then
    raise exception 'FAIL: authenticated role is missing from the disposable fixture';
  end if;

  if v_authenticated_bypass then
    raise exception 'FAIL: authenticated must not have BYPASSRLS';
  end if;

  for v_expected in
    select *
    from (values
      ('dt_tenants', 'dt_tenants_select', 'r', true),
      ('dt_memberships', 'dt_memberships_select', 'r', false),
      ('dt_trees', 'dt_trees_select', 'r', true),
      ('dt_tree_versions', 'dt_tree_versions_select', 'r', true),
      ('dt_nodes', 'dt_nodes_select', 'r', true),
      ('dt_rules', 'dt_rules_select', 'r', true),
      ('dt_sessions', 'dt_sessions_all', '*', true),
      ('dt_observations', 'dt_observations_select', 'r', true),
      ('dt_transitions', 'dt_transitions_all', '*', true)
    ) as expected(table_name, policy_name, expected_command, uses_tenant_helper)
  loop
    select
      c.oid as table_oid,
      c.relrowsecurity as rls_enabled,
      p.polcmd as policy_command,
      p.polroles as policy_roles,
      p.polpermissive as policy_permissive,
      pg_get_expr(p.polqual, p.polrelid) as using_expression,
      pg_get_expr(p.polwithcheck, p.polrelid) as check_expression
    into v_policy
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_policy p on p.polrelid = c.oid
    where n.nspname = 'public'
      and c.relname = v_expected.table_name
      and p.polname = v_expected.policy_name;

    if not found then
      raise exception 'FAIL: expected RLS policy %.% is missing',
        v_expected.table_name, v_expected.policy_name;
    end if;

    if not v_policy.rls_enabled then
      raise exception 'FAIL: RLS is not enabled on public.%', v_expected.table_name;
    end if;

    if v_policy.policy_command::text <> v_expected.expected_command then
      raise exception 'FAIL: unexpected command for policy public.%.%',
        v_expected.table_name, v_expected.policy_name;
    end if;

    if not v_policy.policy_permissive then
      raise exception 'FAIL: expected policy public.%.% must remain permissive',
        v_expected.table_name, v_expected.policy_name;
    end if;

    if cardinality(v_policy.policy_roles) <> 1
      or not (v_authenticated_oid = any(v_policy.policy_roles)) then
      raise exception 'FAIL: policy public.%.% must target authenticated only',
        v_expected.table_name, v_expected.policy_name;
    end if;

    select count(*)
    into v_policy_count
    from pg_policy p
    where p.polrelid = v_policy.table_oid;

    if v_policy_count <> 1 then
      raise exception 'FAIL: unexpected additional RLS policy on public.% (found %)',
        v_expected.table_name, v_policy_count;
    end if;

    v_policy_expression :=
      coalesce(v_policy.using_expression, '') || ' ' ||
      coalesce(v_policy.check_expression, '');

    if v_expected.uses_tenant_helper then
      if position('dt_has_tenant_access' in v_policy_expression) = 0 then
        raise exception 'FAIL: policy public.%.% must enforce dt_has_tenant_access',
          v_expected.table_name, v_expected.policy_name;
      end if;

      if v_expected.expected_command = '*'
        and (
          position('dt_has_tenant_access' in coalesce(v_policy.using_expression, '')) = 0
          or position('dt_has_tenant_access' in coalesce(v_policy.check_expression, '')) = 0
        ) then
        raise exception 'FAIL: ALL policy public.%.% must enforce tenant access in USING and WITH CHECK',
          v_expected.table_name, v_expected.policy_name;
      end if;
    else
      if position('user_id' in coalesce(v_policy.using_expression, '')) = 0
        or position('auth.uid()' in coalesce(v_policy.using_expression, '')) = 0
        or position('dt_has_tenant_access' in v_policy_expression) > 0 then
        raise exception 'FAIL: dt_memberships_select must remain scoped to auth.uid()';
      end if;
    end if;
  end loop;

  raise notice 'PASS: dt_has_tenant_access owner is outside client-role membership, with fixed search_path, least-privilege EXECUTE ACL, authenticated BYPASSRLS denial, and nine Decision Tree RLS policies.';
end
$qima_tenant_access$;
