# QimaTrade — Product Master lifecycle coverage audit (RUN21)

Date: 2026-12-09 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reference: PR #26, `fix/create-offer-status-contract`  
Last PR head recorded in the canonical register: `1c3495ba8bf3870105d98d45813d757159720ade` (2026-11-27). The current PR `head.sha` was not exposed by the issue-search response in this run; this historical SHA is not represented as a newly fetched live PR field.

## Scope and correction

This audit distinguishes three different request dimensions that were conflated in earlier notes:

1. `p_product_master_id`: identity of the Product Master supplied to CREATE_OFFER.
2. `p_lifecycle`: lifecycle text supplied as an offer parameter and included in the effective request hash.
3. `public.product_masters.status`: persisted status of the referenced Product Master row.

A test named “lifecycle mismatch” does not, by its name alone, test Product Master row status transitions.

## Existing focused tests inspected

### QA406 — offer lifecycle parameter mismatch

File: `tests/sql/test-create-offer-lifecycle-mismatch-replay-contract.sh`  
Blob: `72ecb64aeb19ff488b0c6a749ee10523ac08e7d2`

The static contract explicitly varies only `p_lifecycle` between the first call and replay, while keeping the Product Master UUID fixed. It expects `IDEMPOTENCY_KEY_REUSE` and verifies that the original hash and persisted result remain unchanged.

This is **not** a test that updates `public.product_masters.status`.

### QA409 — Product Master identity mismatch

Files:
- `tests/sql/test-create-offer-product-master-mismatch-replay-contract.sh` (blob `47e0988fab1255216a0e74caf6cb9921d3eccc92`)
- `tests/sql/create-offer-product-master-mismatch-replay.sql` (blob `0ef5289e3b302dfb75845beb6eaf902b5975399b`)

The runtime SQL verifies that both original and replay Product Master fixture rows are `active`, then changes only `p_product_master_id` between two calls using the same tenant/idempotency key. It expects `IDEMPOTENCY_KEY_REUSE`.

This is **not** a test that changes the status of the original Product Master after a successful creation.

### Migration ordering

File: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`  
Blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`

The function checks for a Product Master with `status = 'active'` before calculating the request hash, acquiring the advisory lock, or looking up the idempotency row. Static source inspection therefore predicts `PRODUCT_MASTER_NOT_FOUND` when the same Product Master has been changed to a non-active status before replay.

This is a source-based prediction, not a runtime result.

## Coverage conclusion

The focused QA406 and QA409 tests cover different request-hash dimensions. Neither establishes the temporal case:

1. Create successfully while Product Master X is active.
2. Change the same fixture row X to a non-active status.
3. Replay the identical effective request with the same tenant/key.
4. Assert the observed error/result and unchanged counts/contents across `idempotency_keys`, `action_executions`, `offers`, and `action_events`.
5. Restore the fixture state in a disposable database or guarantee rollback.

The directory `tests/sql` also contains other focused replay scripts; this audit is not a claim that every repository test location or historical branch has been exhaustively searched.

## Safe next step

Before adding a new test, search the remaining focused SQL files and CI wiring for an update to the same `product_masters` row followed by a replay. If absent, add a disposable PostgreSQL regression test with transaction-scoped fixture changes and guaranteed rollback. Do not change the RPC contract based solely on the static prediction.

## Validation and limitations

- PR metadata and head SHA were read directly from GitHub.
- The two focused test files and the migration were fetched and inspected.
- No PostgreSQL runtime test was executed in this run.
- No application code, SQL test, migration, database row, secret, grant, policy, or production deployment was changed.
- CI results for the reference head are recorded separately in the run report; this documentation-only commit is not claimed to have passed CI.
