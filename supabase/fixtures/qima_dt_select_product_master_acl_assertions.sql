-- Assert the least-privilege contract of dt_select_product_master.
-- Runs only in a disposable local PostgreSQL fixture; no production connection.
\set ON_ERROR_STOP on

do $select_product_acl$
declare
  v_function oid := 'public.dt_select_product_master(uuid,uuid,uuid)'::regprocedure;
  v_security_definer boolean;
  v_pinned_search_path boolean;
  v_public_execute boolean;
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

  raise notice 'PASS: dt_select_product_master is SECURITY INVOKER with pinned search_path; EXECUTE is granted to authenticated and denied to anon/PUBLIC.';
end
$select_product_acl$;
