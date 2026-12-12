# RUN16 — CREATE_OFFER route coverage reconciliation

Date: 2026-12-13  
Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Sources reviewed

- `app/api/actions/create-offer/route.ts`
- `tests/e2e/create-offer-route-contract.spec.ts`
- `.github/workflows/ci.yml`

## Existing coverage that makes duplicate tests unnecessary

The current route suite already covers:

- malformed JSON, JSON arrays, and primitive JSON bodies;
- non-object `attributes` normalization and preservation of valid nested object attributes;
- omitted versus empty-object attributes;
- optional business fields and empty strings versus null;
- invalid quantity/price and supported/unsupported currency;
- profile and membership lookup failures, malformed rows, tenant selection and UUID normalization;
- idempotent retries, lost post-commit response, changed-payload replay;
- malformed execution results and non-disclosure of PostgREST details/hints;
- redirect handling for action-definition and execution RPCs.

The suite also contains numeric-equivalence replay coverage after route input normalization. The SQL workflow has separate cases for finite numeric boundaries, NULL, zero values, replay mismatches, JSONB key order and array order.

## Gap decision

No new regression was added in this run: the apparent `attributes` non-object gap is already covered by the named test “normalizes every non-object attributes value before the RPC”. Likewise, optional fields and numeric replay are already represented.

The remaining candidate is a *contract decision*, not a proven test omission: the route converts several optional non-string values with `String(...)` (for example pricingModel, conditions, market, geography, documentationStatus, lifecycle and offerType). Before asserting rejection or normalization, the API owner must define accepted JSON types and null/omission semantics for each field.

## Validation status

This is a source/test inventory only. No test was added or executed. The reference CI on this baseline is recorded separately; it must not be interpreted as execution of a new test.

## Next safe step

Approve a field-by-field request schema, then add only the missing table-driven cases and assert that rejected input stops before `execute_create_offer_v1`. Keep MKT-1.3 numeric hash semantics separate from ordinary JSON type validation.
