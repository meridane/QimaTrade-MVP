# QIMA TESTS review — 2026-12-06 10:20 KST

## Reference

- PR #26 head verified: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- QIMA CI #2036 and CodeQL #1962 are completed SUCCESS for that exact SHA.
- Canonical register read: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob SHA `62402d582cf9f60b229b5214745d62507448fed7`; its latest recorded verification date is 27 November 2026.

## Existing static and runtime contract inspected

`tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` checks:
- exact 18-parameter RPC signature and order;
- exactly one advisory transaction lock and one existing-row lookup;
- tenant and idempotency key are both included in the lock hash;
- lock occurs before the lookup;
- schema-qualified idempotency table, tenant/key predicate and FOR UPDATE;
- stored request hash comparison and IDEMPOTENCY_KEY_REUSE;
- tenant_id and caller key/hash values are persisted in idempotency and action execution inserts;
- completion update remains scoped by tenant and key;
- the downstream `create_offer_v1()` call preserves the 15 business-parameter mapping/order;
- Verify executes this contract script exactly once.

The script also inspects `tests/sql/create-offer-runtime.sql`. Its existing disposable two-tenant characterization explicitly creates the same idempotency key for two tenants, checks independent execution/object IDs and replays, and verifies a changed-payload rejection in one tenant does not affect the other tenant's replay.

## Coverage decision

Do not add another test for same-key cross-tenant isolation or lock/hash ordering: those contracts already have explicit static and runtime coverage.

No distinct missing regression was established from the inspected files alone. In particular, rollback after downstream failure and concurrent first insert must be checked against the complete runtime fixture and CI job inventory before being labelled gaps.

## Execution status

No test command was run in this documentation-only pass. QIMA CI #2036's PostgreSQL 16 (48/48) and PostgreSQL 17.6 (33/33), and Playwright 435/435, are historical results for the verified PR head, not tests of this documentation commit.

## Next step

Inventory the complete SQL runtime fixture and workflow job matrix, then identify one non-duplicative failure/recovery case. Run the existing disposable PostgreSQL integration suite before adding any new test. No database was connected and no data was changed.
