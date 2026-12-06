# QimaTrade QUALITY — Run 11 evidence checkpoint

Date: 2026-12-07 (KST)  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## 1. Contract review

The CREATE_OFFER migration defines 18 RPC parameters and calls `create_offer_v1` with 15 business arguments. The effective request hash includes the business inputs, defaults/coalescing for attributes, and the optional documentation/lifecycle/offer/pricing fields.

The Action Definition query filters by `action_key = 'CREATE_OFFER'`, `version = 1`, and `status = 'published'`, then uses `LIMIT 1` without an explicit order. This is not automatically a defect: a uniqueness constraint or controlled publication invariant may make the result unique. The authoritative schema constraint was not established in this run; no ORDER BY or uniqueness migration is proposed.

## 2. CI workflow structure

Reviewed `.github/workflows/ci.yml` blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.

The workflow runs shell contract checks before npm installation, including tenant-scoped idempotency, request-hash coverage, concurrency, numeric boundaries, replay mismatches, defaults, ACL and runner-privilege checks. It then runs dependency installation/audit, TypeScript, Next.js production build, Chromium browser smoke tests and an isolated QIMA security fixture. A separate matrix covers PostgreSQL 16 and 17.6, including legacy message RLS and participant self-enrollment regressions.

The workflow ignores `docs/**` for push and pull_request triggers. Consequently, documentation-only commits do not independently exercise application CI. This checkpoint is documentation-only and does not claim a new CI run.

## 3. Error and cleanup harness

The same workflow includes prepared-transaction setup/cleanup failure injection and separate assertion jobs. In CI #2035, the injected failure jobs concluded FAILURE by design, while their assertion jobs succeeded; the skipped-result harness was SKIPPED as designed and its assertion passed. These outcomes are intentional harness semantics, not an unexpected application regression.

## 4. Quality gates still open

- Verify uniqueness for the published CREATE_OFFER action definition from authoritative schema/migration evidence.
- Verify effective live ACL/RLS state separately from fixture assertions.
- Do not refactor the positional RPC signature without a measured and reviewed compatibility plan.
- Do not label the historical 31-table RLS/grant inventory current without a fresh catalog snapshot.

## Status

- Source/workflow inspection: completed.
- CI reference HEAD #2035: SUCCESS.
- New TypeScript, accessibility or architecture tests: none.
- Refactoring: none; no demonstrated safe target in this scope.
