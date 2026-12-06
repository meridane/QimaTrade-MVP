# TESTS checkpoint — 2026-12-06 19:42 KST

Base reviewed: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Existing regression coverage confirmed by source
- QA409: changing only Product Master ID under the same tenant/key must raise `IDEMPOTENCY_KEY_REUSE` and preserve original persisted state.
- QA418: changing only Demand ID has the same rejection/preservation contract.
- QA419: mismatched provider actor is rejected as `INVALID_PROVIDER_ACTOR` before idempotency lookup; original state is preserved.
- Workflow registers each static contract and runs the matching SQL scenarios in PostgreSQL 16 and 17.6 jobs.
- Tenant/key contract checks the 18-parameter signature, advisory-lock-before-lookup order, tenant-scoped `FOR UPDATE`, request hash, and completion update scope.

## Distinct candidate gap
The migration checks `product_masters.status = 'active'` before looking up an existing idempotency row. Existing QA409 changes the Product Master ID; it does not test changing the status of the *same* referenced Product Master between a successful first request and an identical replay.

Candidate disposable test: create successfully, change that fixture Product Master status to inactive, replay identical tenant/key/payload, then assert the actual documented contract and no second execution/offer/event. Do not implement until the product decision is explicit: should replay return the stored result or revalidate current eligibility and reject?

## Validation
Source and workflow wiring inspected; no shell/static test or PostgreSQL runtime test executed. No new test result claimed. QA409/418/419 existing CI results are historical evidence only.

## Next step
Resolve replay semantics, then add one focused disposable-fixture regression and run its static contract plus PostgreSQL 16/17.6 jobs.
