-- QA430/QA489: authenticated callers cannot bypass the required offer-name contract
-- by calling the RPC directly. All cases run only in disposable qima_test.
BEGIN;
SET LOCAL request.jwt.claim.sub = '20000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;

DO $qa489$
DECLARE
  v_tenant_id uuid := '10000000-0000-4000-8000-000000000001';
  v_case record;
  v_key text;
  v_error text;
  v_count integer;
BEGIN
  FOR v_case IN
    SELECT *
    FROM (VALUES
      ('space-only'::text, '   '::text),
      ('tab-only'::text, E'\\t'::text),
      ('newline-only'::text, E'\\n'::text),
      ('carriage-return-only'::text, E'\\r'::text),
      ('vertical-tab-only'::text, E'\\013'::text),
      ('form-feed-only'::text, E'\\014'::text),
      ('mixed-ascii-whitespace'::text, E' \\t\\n\\r\\013\\014'::text)
    ) AS cases(case_name, offer_name)
  LOOP
    v_key := 'fixture-qa489-' || v_case.case_name;
    v_error := NULL;

    BEGIN
      PERFORM public.execute_create_offer_v1(
        p_tenant_id => v_tenant_id,
        p_idempotency_key => v_key,
        p_input => jsonb_build_object('case', 'qa489-whitespace-offer-name', 'variant', v_case.case_name),
        p_name => v_case.offer_name,
        p_demand_id => '50000000-0000-4000-8000-000000000001',
        p_product_master_id => '40000000-0000-4000-8000-000000000001',
        p_provider_actor_id => '30000000-0000-4000-8000-000000000001',
        p_quantity => 2,
        p_price => 12,
        p_currency => 'USD'
      );
      RAISE EXCEPTION 'QA489 sentinel: % should be rejected', v_case.case_name;
    EXCEPTION WHEN OTHERS THEN
      v_error := SQLERRM;
      IF v_error LIKE 'QA489 sentinel:%' THEN
        RAISE;
      END IF;
      IF v_error NOT LIKE '%OFFER_NAME_REQUIRED%' THEN
        RAISE EXCEPTION 'QA489 % expected OFFER_NAME_REQUIRED, received %',
          v_case.case_name, v_error;
      END IF;
    END;

    SELECT count(*) INTO v_count
    FROM public.idempotency_keys
    WHERE tenant_id = v_tenant_id AND key = v_key;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'QA489 % created an idempotency row', v_case.case_name;
    END IF;

    SELECT count(*) INTO v_count
    FROM public.action_executions
    WHERE tenant_id = v_tenant_id AND idempotency_key = v_key;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'QA489 % created an action execution', v_case.case_name;
    END IF;

    SELECT count(*) INTO v_count
    FROM public.offers
    WHERE name = v_case.offer_name;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'QA489 % created an offer', v_case.case_name;
    END IF;

    SELECT count(*) INTO v_count
    FROM public.action_events e
    JOIN public.action_executions x
      ON x.id = e.execution_id AND x.tenant_id = e.tenant_id
    WHERE x.tenant_id = v_tenant_id AND x.idempotency_key = v_key;
    IF v_count <> 0 THEN
      RAISE EXCEPTION 'QA489 % created an action event', v_case.case_name;
    END IF;
  END LOOP;
END
$qa489$;

ROLLBACK;
SELECT 'QA489 PASS: seven ASCII POSIX whitespace-only offer names rejected before persistence' AS result;
