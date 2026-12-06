# QimaTrade TESTS checkpoint — 2026-12-06 12:05 KST

## Reference
PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2` (OPEN/DRAFT, not merged). QIMA CI #2036 and CodeQL #1962 are SUCCESS for that HEAD; Vercel status is success.

Canonical register: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob SHA `62402d582cf9f60b229b5214745d62507448fed7`. Its latest appended closeout records QA484 and CI #2035.

## Existing contract test reviewed
`tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` statically verifies:
- exact 18-parameter CREATE_OFFER signature/order;
- exactly one advisory lock and lock hash;
- lock precedes existing-row lookup;
- lookup is schema-qualified, tenant+key scoped, and uses FOR UPDATE;
- request-hash mismatch retains IDEMPOTENCY_KEY_REUSE;
- idempotency insert/update retain tenant and key scope;
- the 15 business arguments to `create_offer_v1` remain positionally mapped;
- runtime characterization retains same-key/two-tenant creations, independent replays, and changed-payload rejection;
- Verify workflow invokes the contract script exactly once.

The script emits QA383 PASS when executed. It was inspected but NOT executed in this run.

## Regression inventory
The existing register already records QA304/QA305 recovery/idempotency coverage and QA479/QA483/QA484 SQL/route characterizations. Adding another same-key/two-tenant test now would duplicate an existing scenario.

## Results
No new test added or run. Historical PR CI: 435/435 Playwright; PostgreSQL 16 48/48 and 17.6 33/33. Those results apply to the PR HEAD only, not this documentation commit.

## Next
Run the existing contract script and disposable PostgreSQL runner in the repository CI/dev environment, then search for a distinct business transition gap before adding coverage. No Production database access.