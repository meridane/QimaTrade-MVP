# TESTS checkpoint — 2026-12-07 03:42 KST

Base reviewed: `61002cb21aaa738a7f018794ab84bff41a2c6eb2` (branch compare identical; no branch drift).

## Existing coverage inspected
- `tests/sql/create-offer-product-master-mismatch-replay.sql`
- `tests/sql/test-create-offer-product-master-mismatch-replay-contract.sh`
- `tests/sql/test-create-offer-documentation-status-mismatch-replay-contract.sh`
- `tests/sql/test-create-offer-lifecycle-mismatch-replay-contract.sh`
- `.github/workflows/ci.yml`

QA409 changes Product Master ID while both original and replay Product Masters are active. QA405 changes documentation_status. QA406 changes lifecycle. None of these inspected cases flips the status of the same Product Master between a successful call and an identical replay.

The migration currently checks Product Master status='active' before computing/looking up idempotency. Therefore, on an exact replay after that same row becomes inactive, current code appears to raise PRODUCT_MASTER_NOT_FOUND before consulting the stored completed result. This is a code-path observation, not an approved business contract.

## Test decision
Do not add a duplicate test or alter the RPC until the expected contract is approved. Once approved, add one disposable-fixture case that changes only the referenced row's status between calls, then asserts exact returned error/result and unchanged counts/hash/result across idempotency_keys, action_executions, offers and action_events.

## Execution status
No new SQL/Playwright tests were run in this documentation-only checkpoint. Existing CI evidence belongs to the verified base commit, not this commit.
