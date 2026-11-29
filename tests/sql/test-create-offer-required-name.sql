-- QA430: authenticated callers cannot bypass the required offer-name contract by calling the RPC directly.
-- This test runs only in the disposable qima_test PostgreSQL service.
BEGIN;
SET LOCAL request.jwt.claim.sub = '20000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;

DO $qa430$
DECLARE
  v_tenant_id uuid := '10000000-0000-4000-8000-000000000001';
  v_key text := 'fixture-qa430-blank-offer-name';
  v_count integer;
BEGIN
  BEGIN
    PERFORM public.execute_create_offer_v1(
      p_tenant_id => v_tenant_id,
      p_idempotency_key => v_key,
      p_input => '{"case":"qa430-blank-offer-name"}'::jsonb,
      p_name => E' \t\n',
      p_demand_id => '50000000-0000-4000-8000-000000000001',
      p_product_master_id => '40000000-0000-4000-8000-000000000001',
      p_provider_actor_id => '30000000-0000-4000-8000-000000000001',
      p_quantity => 2,
      p_price => 12,
      p_currency => 'USD'
    );
    RAISE EXCEPTION 'QA430 expected OFFER_NAME_REQUIRED';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'QA430 expected OFFER_NAME_REQUIRED' THEN
      RAISE;
    END IF;
    IF SQLERRM NOT LIKE '%OFFER_NAME_REQUIRED%' THEN
      RAISE;
    END IF;
  END;

  SELECT count(*) INTO v_count
  FROM public.idempotency_keys
  WHERE tenant_id = v_tenant_id AND key = v_key;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'QA430 invalid offer name created an idempotency row';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.action_executions
  WHERE tenant_id = v_tenant_id AND idempotency_key = v_key;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'QA430 invalid offer name created an action execution';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.offers
  WHERE name = E' \t\n';
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'QA430 invalid offer name created an offer';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.action_events e
  JOIN public.action_executions x
    ON x.id = e.execution_id AND x.tenant_id = e.tenant_id
  WHERE x.tenant_id = v_tenant_id AND x.idempotency_key = v_key;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'QA430 invalid offer name created an action event';
  END IF;
END
$qa430$;

ROLLBACK;
SELECT 'QA430 PASS: blank offer name rejected before idempotency, execution, offer, or event writes' AS result;
