# TESTS checkpoint — 2026-12-06 14:50 KST

## Reference
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Contract test inspected: `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`.
- RPC migration inspected: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`.

## Existing coverage confirmed
The shell contract test checks the 18-parameter signature, advisory lock before lookup, tenant+key row lookup with FOR UPDATE, hash-reuse rejection, tenant-scoped insert/update, 15 positional business arguments, two-tenant same-key replay and workflow Verify wiring. The current CI #2036 Verify job also runs extensive replay, validation, concurrency and no-write cases.

## Non-duplicative candidate for a future regression
The wrapper validates membership, profile actor, Product Master active status, Demand existence and published action definition *before* it checks for an existing completed idempotency record. Existing replay tests exercise changed request parameters and multiple business validations, but the inspected contract script does not show a test where a previously completed request is replayed after one of those referenced dependencies changes.

Candidate characterization (requires explicit product decision first):
1. Create and complete an offer in a disposable database.
2. Change exactly one prerequisite in the fixture (e.g. deactivate its Product Master) without altering the stored idempotency record.
3. Replay the byte-for-byte identical request.
4. Record whether the intended contract is to return the stored result or revalidate current prerequisites and reject.
5. Assert no additional offer/execution/event is created.

This is a behavior-contract question, not automatically a bug. Do not implement until the intended replay semantics are approved.

## Validation / limitations
- Migration and existing shell contract inspected; no test was executed or added.
- Historical CI #2036 is green for its exact HEAD; it does not validate this proposed scenario.
- No production data or schema changed.
