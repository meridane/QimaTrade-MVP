# QUALITY review — 2026-12-07 10:28 KST

## Verified contracts
Migration `20261027090000_fix_create_offer_action_status_contract.sql` declares 18 positional parameters. The RPC calls `create_offer_v1` with 15 business arguments. The request hash covers the effective request, and tenant-scoped idempotency lookup follows a transaction advisory lock.

Action Definition selection filters `action_key='CREATE_OFFER'`, `version=1`, and `status='published'`, then uses `LIMIT 1` without explicit ordering. This is not necessarily defective if the authoritative schema enforces uniqueness. Inspect actual unique indexes and partial predicates before changing SQL.

## CI behavior
The checked-in `.github/workflows/ci.yml` has `paths-ignore: docs/**` for push and pull_request. Documentation-only commits do not trigger the normal PR CI workflow. Historical green checks must not be presented as validation of documentation commits.

## Follow-up
Inspect authoritative DDL/indexes for `action_definitions` and `idempotency_keys`; verify RPC call sites preserve the 18-parameter contract. No SQL/TypeScript refactor is justified by this static review alone.

No tests were run in this documentation-only checkpoint.
