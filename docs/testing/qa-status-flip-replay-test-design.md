# QA candidate — Product Master status-flip during exact replay

## Existing coverage boundary

The checked-in QA409 test is
`tests/sql/create-offer-product-master-mismatch-replay.sql`. It creates an
offer with one active Product Master and replays the same tenant/idempotency
key using a *different, also active* Product Master. It expects
`IDEMPOTENCY_KEY_REUSE` and verifies preservation of the original
idempotency row, execution, offer and success event.

That does not characterize a status transition on the same Product Master.

## Proposed disposable-fixture sequence

1. Assert that the fixed fixture Product Master is active.
2. Call `execute_create_offer_v1` with the existing QA fixture's 18 named
   arguments and a unique QA key; assert a complete successful result.
3. Snapshot the idempotency row, execution, offer and success event.
4. Change only that same fixture Product Master's status to inactive.
5. Replay the exact same 18 arguments and the same idempotency key.
6. Record the exact SQLSTATE/message and compare all snapshots and row counts.
7. Roll back the entire fixture transaction.

## Current-code characterization (not a business decision)

The inspected RPC validates the Product Master as active before its
idempotency lookup. Therefore the current implementation is expected to reject
step 5 with `PRODUCT_MASTER_NOT_FOUND` before it can return the stored result.

The alternative contract—returning a previously successful result even after
the referenced Product Master becomes inactive—would change validation order
and needs explicit product/security approval. Do not implement that alternative
inside this characterization task.

## Acceptance evidence

- The test runs only in the isolated PostgreSQL CI fixture.
- It proves the status flip actually occurred within the transaction.
- It asserts the exact observed error and no additional offer, execution,
  idempotency record or success event.
- It verifies that original persisted snapshots remain unchanged.
- The outer transaction is rolled back.
- PostgreSQL 16 and 17.6 both execute the test.

## Status

Design only. No SQL test was added or executed in this checkpoint; no business
contract was changed.
