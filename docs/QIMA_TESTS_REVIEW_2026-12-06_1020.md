# QIMA TESTS review — 2026-12-06 10:20 KST

## Reference

- PR #26 head verified: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- QIMA CI #2036 and CodeQL #1962 are completed SUCCESS for that exact SHA.
- Canonical register read: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob SHA `62402d582cf9f60b229b5214745d62507448fed7`; latest recorded verification date in the file is 24 November 2026.

## Existing static contract inspected

`tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` checks:
- exact 18-parameter RPC signature and order;
- exactly one advisory transaction lock and one existing-row lookup;
- tenant and idempotency key are both included in the lock hash;
- lock occurs before the lookup;
- schema-qualified idempotency table, tenant/key predicate and FOR UPDATE;
- stored request hash comparison and IDEMPOTENCY_KEY_REUSE;
- tenant_id and caller key/hash values are persisted in idempotency and action execution inserts.

The script also requires the migration, runtime SQL fixture and CI workflow to exist.

## Coverage decision

Do not add another static assertion for the same lock/order/hash contract. Existing coverage is already explicit and narrowly targeted.

Potential next distinct cases to map against the runtime fixture:
- first-attempt concurrent insert with same tenant/key under a real two-session schedule;
- transaction rollback after an error occurring after execution creation but before final result persistence;
- two tenants reusing the same key with independent terminal replay;
- uniqueness/selection behavior for multiple published CREATE_OFFER definitions.

These are candidate gaps only until the complete runtime fixture and existing CI jobs are reconciled. Do not label them missing solely from this static script.

## Execution status

No test command was run in this documentation-only pass. The CI results above belong to the verified PR head, not this branch's new documentation commit. No database was connected and no data was changed.

## Next step

Run the static shell contract and the existing disposable PostgreSQL integration runner in isolated PostgreSQL 16 and 17.6 environments; inspect the full test inventory first to avoid duplicates.
