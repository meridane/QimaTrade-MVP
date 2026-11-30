\set ON_ERROR_STOP on

-- Verify the public CREATE_OFFER SECURITY DEFINER wrapper is authenticated-only.
-- This runs exclusively in the disposable qima_test database after branch migrations.
DO $qa_wrapper_execute_acl$
DECLARE
  v_wrapper_oid oid := to_regprocedure('public.execute_create_offer_v1(uuid,text,jsonb,text,uuid,uuid,uuid,numeric,numeric,text,text,text,text,jsonb,text,text,text,text)');
BEGIN
  IF v_wrapper_oid IS NULL THEN
    RAISE EXCEPTION 'CREATE_OFFER wrapper signature is missing';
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

SELECT 'PASS: CREATE_OFFER wrapper EXECUTE is limited to authenticated clients, not anon or PUBLIC' AS result;
