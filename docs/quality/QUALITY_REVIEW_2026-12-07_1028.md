# QUALITY review — 2026-12-07 10:28 KST

## Verified contracts
Migration `20261027090000_fix_create_offer_action_status_contract.sql` declares 18 positional parameters. The function calls `create_offer_v1` with 15 business arguments. The hash includes the effective request fields, and the tenant-scoped idempotency lookup follows an advisory transaction lock.

The Action Definition selection is:
`action_key = 'CREATE_OFFER' AND version = 1 AND status = 'published' LIMIT 1`
with no explicit ordering. This is not necessarily defective if the authoritative schema enforces uniqueness. Inspect actual unique indexes/partial predicates before changing SQL.

## CI workflow
At PR HEAD, `.github/workflows/ci.yml` has `paths-ignore: docs/**` for push and pull_request. Documentation-only commits therefore do not trigger the normal PR CI workflow. Do not report historical green checks as validation of documentation commits.

## Follow-up
Inspect authoritative DDL/indexes for `action_definitions` and `idempotency_keys`; verify all RPC call sites preserve the 18-parameter positional/named contract. No TypeScript or SQL refactor is justified by this static review alone.

No tests were run in this documentation-only checkpoint.
