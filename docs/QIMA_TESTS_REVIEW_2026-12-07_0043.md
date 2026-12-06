# TESTS review — 2026-12-07 00:43 KST

## Baseline

PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Canonical register read from the PR branch: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob `62402d582cf9f60b229b5214745d62507448fed7` (2,979,982 characters; last verification heading states 24 Nov 2026).

## Existing coverage verified in CI workflow

The current `.github/workflows/ci.yml` explicitly wires tests for:
- Documentation-status mismatch replay.
- Lifecycle mismatch replay.
- Product Master ID mismatch replay.
- Demand ID mismatch replay.
- Provider actor mismatch replay.
- Changed quantity, price/currency/name/input and JSONB equivalence/array-order behavior.
- Concurrent identical requests and queued changed-payload rejection.

The runtime fixture creates a second active Product Master and alternate Demand for mismatch cases. The tenant-scope contract test statically protects the 18-parameter RPC signature, tenant+key advisory lock, tenant-scoped FOR UPDATE lookup, request hash and 15-argument business-function mapping.

## Candidate not found in the inspected workflow list

A distinct test candidate is the same Product Master row changing from `active` to a non-active status between a successful creation and an exact retry (same tenant, key and payload). The workflow's named tests cover Product Master ID mismatch, but no named same-row status-transition retry test was found in the inspected CI section.

This is a bounded search result, not proof that no such test exists elsewhere in the repository.

## Do not implement before contract decision

The RPC currently checks `product_masters.status = 'active'` before it looks up the idempotency record. Thus an exact retry after deactivation appears to fail before returning the stored result. Expected behavior is a business contract decision:
- historical idempotent result wins; or
- current dependency validity is re-enforced on every retry.

## Validation state

No test was added or executed in this documentation-only branch. Historical CI results are not attributed to this commit. Next step: search the complete test tree for same-row status transitions, then obtain a product decision and implement one isolated PostgreSQL fixture regression with persisted-state assertions.
