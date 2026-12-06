# QimaTrade TESTS checkpoint — 2026-12-07 02:26 KST

## Baseline
PR #26 branch HEAD reviewed: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
QIMA CI #2036 and CodeQL #1962 are completed SUCCESS for that commit.
The CI workflow runs the Product Master mismatch replay contract on PostgreSQL 16 and 17.6.

## Important correction to the open test hypothesis
The test `tests/sql/create-offer-product-master-mismatch-replay.sql` is QA409. It creates an initial successful offer using one active synthetic Product Master, then retries the same tenant/key with a *different* Product Master ID. The second Product Master is explicitly required to be active. It expects IDEMPOTENCY_KEY_REUSE and verifies preservation of the original hash, result, execution, offer, and success event.

Therefore QA409 does NOT test the same Product Master changing from active to inactive between the initial call and exact replay. It tests identifier/payload mismatch, not a lifecycle transition on the same row.

The workflow includes this test for both PostgreSQL 16 and 17.6. Existing documentation-status and lifecycle mismatch tests are separate and must not be duplicated.

## Candidate regression
A narrowly scoped status-transition characterization would:
1. Create an offer using one active synthetic Product Master.
2. Change only that same fixture row's status to inactive.
3. Replay the identical 18-argument request with the same tenant/key.
4. Assert the exact public outcome and unchanged idempotency/execution/offer/event counts.

The migration currently raises PRODUCT_MASTER_NOT_FOUND during the active-status check before reaching the idempotency lookup. That is a source-level observation; the expected product contract still needs owner approval. Do not silently change the ordering or expected result.

## Validation
- Existing PR-head CI: QIMA CI #2036 SUCCESS; CodeQL #1962 SUCCESS.
- No new SQL test was added or executed in this run.
- No test data or Supabase Production state was touched.

## Next safe step
If no business decision is available, add a disposable characterization test only after recording the current observed result as a provisional implementation contract; otherwise keep the case explicitly blocked for product decision. Run the focused script on PostgreSQL 16 and 17.6, then the relevant CI jobs.
