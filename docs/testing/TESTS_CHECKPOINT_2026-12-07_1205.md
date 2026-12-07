# TESTS checkpoint — 2026-12-07 12:05 KST

## Baseline
PR #26 HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
Existing test inspected: tests/sql/create-offer-product-master-mismatch-replay.sql (blob 0ef5289e3b302dfb75845beb6eaf902b5975399b).

## Confirmed existing coverage
QA409 uses two active synthetic Product Masters. It:
- creates the first offer;
- verifies the successful idempotency row, execution, offer and event;
- replays the same tenant/key with a different Product Master ID;
- expects IDEMPOTENCY_KEY_REUSE;
- verifies original persisted state and row counts remain unchanged.

The integration runner also contains QA428 (same-key concurrent changed payload) and QA429 (same-key concurrent identical payload). The runner asserts advisory-lock wait behavior, response equality/replay and single persisted idempotency/execution/offer/event outcomes.

## Distinct scenario still not covered by QA409
Same Product Master ID transitions active -> inactive between initial success and exact replay. This is not equivalent to QA409's different-ID replay.

The current RPC ordering checks Product Master active status before idempotency lookup; therefore PRODUCT_MASTER_NOT_FOUND is the code-path prediction. This is not a separately executed test result and must not be treated as an approved business contract.

## Next test
Add a disposable-fixture characterization only after checking fixture reset/rollback semantics. Snapshot the original idempotency row, execution, offer and event; deactivate only the synthetic Product Master; replay exact parameters; assert error and unchanged snapshots; rollback. Keep the test separate from QA409.

## Validation
- QA409 source read.
- QA428/QA429 runner section read.
- No new test executed or added in this checkpoint.
- No database rows changed.
