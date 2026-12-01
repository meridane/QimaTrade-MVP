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

  raise notice 'PASS: dt_submit_answer SECURITY DEFINER owner, fixed search_path, and least-privilege EXECUTE ACL are preserved.';
end
$qima$;

rollback;
