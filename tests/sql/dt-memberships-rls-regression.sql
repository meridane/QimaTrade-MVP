-- Synthetic RLS regression for the actual Decision Tree membership migrations.
-- This file runs only in the disposable qima_message_migration_test database.
-- It does not connect to Supabase or touch production data.

\set ON_ERROR_STOP on

INSERT INTO auth.users(id) VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc');

INSERT INTO public.dt_tenants(id, name) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Membership RLS Tenant A'),
  ('22222222-2222-4222-8222-222222222222', 'Membership RLS Tenant B');

INSERT INTO public.dt_memberships(tenant_id, user_id, role) VALUES
  ('11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'owner'),
  ('22222222-2222-4222-8222-222222222222', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'member');

-- Explicit grants make PostgreSQL evaluate row-level policies rather than
-- short-circuiting these synthetic checks at the table-privilege layer.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dt_memberships TO authenticated, anon;
GRANT SELECT ON public.dt_tenants TO authenticated, anon;

DO $catalog$
DECLARE
  v_rls_enabled boolean;
  v_security_definer boolean;
  v_pinned_search_path boolean;
BEGIN
  SELECT relrowsecurity
  INTO v_rls_enabled
  FROM pg_class
  WHERE oid = 'public.dt_memberships'::regclass;

  IF v_rls_enabled IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: dt_memberships must have RLS enabled';
  END IF;

  SELECT prosecdef,
         COALESCE(proconfig, ARRAY[]::text[]) @> ARRAY['search_path=public']
  INTO v_security_definer, v_pinned_search_path
  FROM pg_proc
  WHERE oid = 'public.dt_has_tenant_access(uuid)'::regprocedure;

  IF v_security_definer IS DISTINCT FROM true OR v_pinned_search_path IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: dt_has_tenant_access must remain SECURITY DEFINER with pinned search_path';
  END IF;

  IF NOT has_function_privilege('authenticated', 'public.dt_has_tenant_access(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: authenticated must execute dt_has_tenant_access';
  END IF;

  IF has_function_privilege('anon', 'public.dt_has_tenant_access(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: anon must not execute dt_has_tenant_access';
  END IF;
END
$catalog$;

-- User A sees only their own membership and tenant, and the SECURITY DEFINER
-- helper must evaluate access using auth.uid(), not a caller-supplied tenant.
SET request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
SET ROLE authenticated;
DO $user_a$
DECLARE
  v_count integer;
  v_expected_tenant_count integer;
  v_affected integer;
BEGIN
  SELECT count(*),
         count(*) FILTER (WHERE tenant_id = '11111111-1111-4111-8111-111111111111'::uuid)
  INTO v_count, v_expected_tenant_count
  FROM public.dt_memberships;

  IF v_count <> 1 OR v_expected_tenant_count <> 1 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: user A saw a foreign or missing membership (count %, expected tenant rows %)', v_count, v_expected_tenant_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.dt_tenants;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: user A saw % tenants instead of exactly one', v_count;
  END IF;

  IF public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111') IS DISTINCT FROM true
     OR public.dt_has_tenant_access('22222222-2222-4222-8222-222222222222') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: tenant-access helper did not enforce user A membership';
  END IF;

  IF public.dt_has_tenant_access(NULL::uuid) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: NULL tenant ID must fail closed';
  END IF;

  BEGIN
    INSERT INTO public.dt_memberships(tenant_id, user_id, role)
    VALUES ('11111111-1111-4111-8111-111111111111',
            'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            'owner');
    RAISE EXCEPTION 'SECURITY REGRESSION: authenticated inserted a membership without an INSERT policy';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  UPDATE public.dt_memberships
  SET role = 'owner'
  WHERE tenant_id = '11111111-1111-4111-8111-111111111111'
    AND user_id = auth.uid();
  GET DIAGNOSTICS v_affected = ROW_COUNT;
  IF v_affected <> 0 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: authenticated updated a membership without an UPDATE policy';
  END IF;

  DELETE FROM public.dt_memberships
  WHERE tenant_id = '11111111-1111-4111-8111-111111111111'
    AND user_id = auth.uid();
  GET DIAGNOSTICS v_affected = ROW_COUNT;
  IF v_affected <> 0 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: authenticated deleted a membership without a DELETE policy';
  END IF;
END
$user_a$;
RESET ROLE;

-- User B independently sees only tenant B.
SET request.jwt.claim.sub = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
SET ROLE authenticated;
DO $user_b$
DECLARE
  v_count integer;
  v_expected_tenant_count integer;
BEGIN
  SELECT count(*),
         count(*) FILTER (WHERE tenant_id = '22222222-2222-4222-8222-222222222222'::uuid)
  INTO v_count, v_expected_tenant_count
  FROM public.dt_memberships;

  IF v_count <> 1 OR v_expected_tenant_count <> 1 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: user B saw a foreign or missing membership (count %, expected tenant rows %)', v_count, v_expected_tenant_count;
  END IF;

  IF public.dt_has_tenant_access('22222222-2222-4222-8222-222222222222') IS DISTINCT FROM true
     OR public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: tenant-access helper did not enforce user B membership';
  END IF;
END
$user_b$;
RESET ROLE;

-- An authenticated user with no tenant membership must fail closed.
SET request.jwt.claim.sub = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
SET ROLE authenticated;
DO $user_without_membership$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.dt_memberships;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: authenticated user without membership saw % membership rows', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.dt_tenants;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: authenticated user without membership saw % tenant rows', v_count;
  END IF;

  IF public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111') IS DISTINCT FROM false
     OR public.dt_has_tenant_access('22222222-2222-4222-8222-222222222222') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: user without membership received tenant access';
  END IF;
END
$user_without_membership$;
RESET ROLE;

-- A missing JWT subject must also fail closed: auth.uid() is NULL.
RESET request.jwt.claim.sub;
SET ROLE authenticated;
DO $missing_identity$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: missing JWT subject produced a non-NULL auth.uid()';
  END IF;

  IF public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111') IS DISTINCT FROM false
     OR public.dt_has_tenant_access('22222222-2222-4222-8222-222222222222') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: missing JWT subject received tenant access';
  END IF;

  IF EXISTS (SELECT 1 FROM public.dt_memberships) OR EXISTS (SELECT 1 FROM public.dt_tenants) THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: missing JWT subject saw tenant-scoped rows';
  END IF;
END
$missing_identity$;
RESET ROLE;

-- anon receives table privileges in this synthetic harness but has no RLS
-- policy and no EXECUTE grant on the tenant-access helper.
SET request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
SET ROLE anon;
DO $anon$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.dt_memberships;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: anon saw % membership rows', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.dt_tenants;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: anon saw % tenant rows', v_count;
  END IF;

  BEGIN
    PERFORM public.dt_has_tenant_access('11111111-1111-4111-8111-111111111111');
    RAISE EXCEPTION 'SECURITY REGRESSION: anon executed dt_has_tenant_access';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$anon$;
RESET ROLE;

-- The owner verifies that denied writes left the original two rows unchanged.
DO $final$
DECLARE
  v_count integer;
  v_owner_count integer;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE role = 'owner')
  INTO v_count, v_owner_count
  FROM public.dt_memberships;

  IF v_count <> 2 OR v_owner_count <> 1 THEN
    RAISE EXCEPTION 'SECURITY REGRESSION: membership rows changed (rows %, owners %)', v_count, v_owner_count;
  END IF;
END
$final$;

SELECT 'DT_MEMBERSHIPS synthetic RLS regression passed: authenticated users see only their own memberships/tenants; writes and anon access are denied' AS result;
