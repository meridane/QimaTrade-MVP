# QUALITY review — 2026-12-07 00:43 KST

## Baseline

PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
Tenant idempotency test blob: `446fa4cdf5b31bc7eeeca49e1e12d89da7fc008f`.
CI workflow blob: `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.

## Contract checks verified

The shell contract test extracts and checks the exact 18 RPC parameter names/order. It separately checks the 15 business arguments passed to `create_offer_v1`, the single tenant/key advisory lock, its position before the lookup, the schema-qualified idempotency table, tenant+key predicate, FOR UPDATE and request-hash rejection. It also checks tenant-scoped completion update and cross-tenant fixture assertions.

The workflow wires many focused SQL regressions plus the browser/typecheck/build/audit pipeline. Its `paths-ignore: docs/**` means this report-only commit does not trigger the ordinary push/PR CI workflow.

## Quality questions retained

- `action_definitions` selection uses LIMIT 1 without ORDER BY. Verify an authoritative unique constraint or published-definition invariant before changing SQL.
- The 18-parameter positional RPC contract is intentionally guarded; do not reorder or refactor it without coordinated call-site review.
- The current shell contract is textual/static. It protects source shape but cannot replace runtime PostgreSQL tests.

## Validation state

This branch adds documentation only. No TypeScript, SQL, shell tests, build, Playwright or CI run was performed for this commit. The existing workflow run is historical evidence for the PR baseline, not validation of this new branch.

Next step: inspect all call sites and authoritative non-production DDL; only then decide whether a deterministic selector or schema constraint is required.
