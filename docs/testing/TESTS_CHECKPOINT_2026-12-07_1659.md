# TESTS checkpoint — 2026-12-07 16:59 KST

Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Existing coverage inspected

- `tests/sql/create-offer-product-master-mismatch-replay.sql` (QA409) verifies a changed Product Master ID under the same tenant/key and expects `IDEMPOTENCY_KEY_REUSE`.
- `tests/sql/create-offer-demand-mismatch-replay.sql` (QA418) verifies a changed Demand ID under the same tenant/key.
- `tests/sql/create-offer-runtime.sql` covers the successful result/persistence contract and additional replay cases.
- The current QIMA CI run #2036 reports the PostgreSQL 16 and PostgreSQL 17.6 integration jobs successful. Its runner invokes QA409 and QA418 as separate SQL steps.

## Distinct candidate, not yet implemented

`active Product Master -> inactive Product Master -> exact same request/key replay`.

The wrapper checks Product Master status before reading `idempotency_keys`; on the current function body the expected outcome is `PRODUCT_MASTER_NOT_FOUND`. QA409 is not equivalent: it keeps both Product Masters active and changes the ID, exercising the request hash instead.

A future isolated regression should use a transaction with `ROLLBACK`, assert the exact error, and compare the original idempotency row, execution, offer, and event counts before and after the rejected replay. The test must not silently change the contract to return a prior result.

## Validation status

- Existing CI evidence: PostgreSQL 16 and 17.6 jobs in QIMA CI #2036 completed successfully.
- New status-flip test: not added and not executed.
- Business decision: whether exact replay should bypass current Product Master active-state validation remains unresolved.

No test data outside CI fixtures was created.