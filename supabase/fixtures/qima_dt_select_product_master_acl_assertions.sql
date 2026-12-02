-- Assert the least-privilege contract of dt_select_product_master and its
-- narrowly scoped membership-lock helper. Disposable PostgreSQL only.
\set ON_ERROR_STOP on

do $select_product_acl$
declare
  v_function oid := 'public.dt_select_product_master(uuid,uuid,uuid)'::regprocedure;
  v_lock_function oid := 'public.dt_lock_tenant_membership(uuid,uuid)'::regprocedure;
  v_security_definer boolean;
  v_pinned_search_path boolean;
  v_public_execute boolean;
  v_lock_security_definer boolean;
  v_lock_volatile boolean;
  v_lock_pinned_search_path boolean;
  v_lock_public_execute boolean;
  v_lock_source text;
  v_lock_owner_oid oid;
  v_lock_owner name;
begin
  select p.prosecdef,
         coalesce(p.proconfig, array[]::text[]) @> array['search_path=public']
  into v_security_definer, v_pinned_search_path
  from pg_proc p
  where p.oid = v_function;

  if v_security_definer is distinct from false then
    raise exception 'SECURITY REGRESSION: dt_select_product_master must remain SECURITY INVOKER';
  end if;

  if v_pinned_search_path is distinct from true then
    raise exception 'SECURITY REGRESSION: dt_select_product_master must retain search_path=public';
  end if;

  if not has_function_privilege('authenticated', v_function, 'EXECUTE') then
    raise exception 'SECURITY REGRESSION: authenticated must retain EXECUTE on dt_select_product_master';
  end if;

  if has_function_privilege('anon', v_function, 'EXECUTE') then
    raise exception 'SECURITY REGRESSION: anon must not execute dt_select_product_master';
  end if;

  select exists (
    select 1
    from pg_proc p
    cross join lateral aclexplode(
      coalesce(p.proacl, acldefault('f', p.proowner))
    ) as acl
    where p.oid = v_function
      and acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  ) into v_public_execute;

  if v_public_execute then
    raise exception 'SECURITY REGRESSION: PUBLIC must not retain EXECUTE on dt_select_product_master';
  end if;

  select p.prosecdef,
         p.provolatile = 'v',
         coalesce(p.proconfig, array[]::text[]) @> array['search_path=public'],
         p.prosrc,
         p.proowner,
         r.rolname
  into v_lock_security_definer,
       v_lock_volatile,
       v_lock_pinned_search_path,
       v_lock_source,
       v_lock_owner_oid,
       v_lock_owner
  from pg_proc p
  join pg_roles r on r.oid = p.proowner
  where p.oid = v_lock_function;

  if v_lock_security_definer is distinct from true then
    raise exception 'SECURITY REGRESSION: dt_lock_tenant_membership must be SECURITY DEFINER';
  end if;

  if v_lock_owner is null or v_lock_owner in ('anon', 'authenticated') then
    raise exception 'SECURITY REGRESSION: membership helper must have a trusted non-client owner';
  end if;

  if pg_has_role('anon', v_lock_owner_oid, 'MEMBER')
    or pg_has_role('authenticated', v_lock_owner_oid, 'MEMBER') then
    raise exception 'SECURITY REGRESSION: a client role must not inherit the membership helper owner';
  end if;

  if v_lock_volatile is distinct from true then
    raise exception 'SECURITY REGRESSION: dt_lock_tenant_membership must remain VOLATILE for row locking';
  end if;

  if v_lock_pinned_search_path is distinct from true then
    raise exception 'SECURITY REGRESSION: dt_lock_tenant_membership must retain search_path=public';
  end if;

  if position('auth.uid()' in lower(v_lock_source)) = 0
    or position('for key share' in lower(v_lock_source)) = 0 then
    raise exception 'SECURITY REGRESSION: membership helper must bind auth.uid and retain FOR KEY SHARE';
  end if;

  if not has_function_privilege('authenticated', v_lock_function, 'EXECUTE') then
    raise exception 'SECURITY REGRESSION: authenticated must execute dt_lock_tenant_membership';
  end if;

  if has_function_privilege('anon', v_lock_function, 'EXECUTE') then
    raise exception 'SECURITY REGRESSION: anon must not execute dt_lock_tenant_membership';
  end if;

  select exists (
    select 1
    from pg_proc p
    cross join lateral aclexplode(
      coalesce(p.proacl, acldefault('f', p.proowner))
    ) as acl
    where p.oid = v_lock_function
      and acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  ) into v_lock_public_execute;

  if v_lock_public_execute then
    raise exception 'SECURITY REGRESSION: PUBLIC must not retain EXECUTE on dt_lock_tenant_membership';
  end if;

  raise notice 'PASS: dt_select_product_master remains SECURITY INVOKER with pinned search_path and authenticated-only EXECUTE.';
  raise notice 'PASS: dt_lock_tenant_membership is VOLATILE SECURITY DEFINER, pins search_path, binds auth.uid, takes FOR KEY SHARE, and denies anon/PUBLIC EXECUTE.';
end
$select_product_acl$;
