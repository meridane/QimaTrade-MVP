\set ON_ERROR_STOP on

-- Verify the public CREATE_OFFER SECURITY DEFINER wrapper is authenticated-only.
-- This runs exclusively in the disposable qima_test database after branch migrations.
DO $qa_wrapper_execute_acl$
DECLARE
  v_wrapper_oid oid := to_regprocedure('public.execute_create_offer_v1(uuid,text,jsonb,text,uuid,uuid,uuid,numeric,numeric,text,text,text,text,jsonb,text,text,text,text)');
  v_low_level_oid oid := to_regprocedure('public.create_offer_v1(text,uuid,uuid,uuid,numeric,numeric,text,text,text,text,jsonb,text,text,text,text)');
  v_wrapper_owner_oid oid;
BEGIN
  IF v_wrapper_oid IS NULL THEN
    RAISE EXCEPTION 'CREATE_OFFER wrapper signature is missing';
  END IF;

  IF v_low_level_oid IS NULL THEN
    RAISE EXCEPTION 'CREATE_OFFER low-level function signature is missing';
  END IF;

  SELECT p.proowner
  INTO v_wrapper_owner_oid
  FROM pg_proc p
  WHERE p.oid = v_wrapper_oid
    AND p.prosecdef;

  IF v_wrapper_owner_oid IS NULL THEN
    RAISE EXCEPTION 'CREATE_OFFER wrapper must remain SECURITY DEFINER';
  END IF;

  IF pg_has_role('anon', v_wrapper_owner_oid, 'MEMBER')
     OR pg_has_role('authenticated', v_wrapper_owner_oid, 'MEMBER') THEN
    RAISE EXCEPTION 'CREATE_OFFER wrapper owner must not be reachable from client roles';
  END IF;

  IF NOT has_function_privilege(v_wrapper_owner_oid, v_low_level_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'trusted CREATE_OFFER wrapper owner must retain low-level EXECUTE';
  END IF;

  IF has_function_privilege('authenticated', v_low_level_oid, 'EXECUTE')
     OR has_function_privilege('anon', v_low_level_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'client roles must not execute the low-level CREATE_OFFER function';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    CROSS JOIN LATERAL aclexplode(
      coalesce(p.proacl, acldefault('f', p.proowner))
    ) privilege
    WHERE p.oid = v_low_level_oid
      AND privilege.grantee = 0
      AND privilege.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'PUBLIC must not retain EXECUTE on the low-level CREATE_OFFER function';
  END IF;

  IF NOT has_function_privilege('authenticated', v_wrapper_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated role must retain EXECUTE on CREATE_OFFER wrapper';
  END IF;

  IF has_function_privilege('anon', v_wrapper_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'anon role must not inherit EXECUTE on CREATE_OFFER wrapper';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    CROSS JOIN LATERAL aclexplode(
      coalesce(p.proacl, acldefault('f', p.proowner))
    ) privilege
    WHERE p.oid = v_wrapper_oid
      AND privilege.grantee = 0
      AND privilege.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'PUBLIC must not retain EXECUTE on CREATE_OFFER wrapper';
  END IF;
END
$qa_wrapper_execute_acl$;

SELECT 'PASS: CREATE_OFFER wrapper is authenticated-only and low-level EXECUTE is restricted to its trusted owner' AS result;
