# QIMA TESTS — Run 22 (2026-12-02)

## Scope

Close the Decision Tree session write-boundary regression and record the transient CI retry outcome.

- Branch: `work/qima-tests-publish-runtime-20261127-0441`
- Code/test commit: `e6af76993e524b6c704c3d44a7a7e6fcebebe1ae`
- Documentation HEAD before this closeout: `34bb9350f2a7461e500507dffb130289f75c1cef`
- New test: `tests/e2e/decision-tree-session-write-boundary.spec.ts`

## CI result

QIMA CI [#2438](https://github.com/meridane/QimaTrade-MVP/actions/runs/46670198137) completed **SUCCESS** after re-running only the failed Verify job.

The first attempt's Verify job failed while installing Playwright browser system dependencies: Ubuntu package mirrors timed out fetching packages, and the browser installation exited with code 100. TypeScript, dependency audit, Next.js build, and the isolated SQL fixture had succeeded in that attempt. This was an infrastructure/network failure, not a test assertion failure.

The failed Verify job was re-run. The retry completed:

- **481 Playwright tests passed (37.8 s)**.
- The new `Decision Tree session persistence keeps state writes behind the RPC boundary` test passed.
- TypeScript: SUCCESS.
- npm audit: SUCCESS.
- Next.js production build: SUCCESS.
- Chromium/browser installation: SUCCESS.
- Isolated QIMA security fixture: SUCCESS.
- PostgreSQL 16 integration: SUCCESS.
- PostgreSQL 17.6 compatibility: SUCCESS.
- CodeQL [#2360](https://github.com/meridane/QimaTrade-MVP/actions/runs/46670198354): SUCCESS.

The two prepared-transaction failure-injection jobs have expected FAILURE conclusions; their separate assertion jobs are SUCCESS. The intentionally skipped harness is SKIPPED with its assertion SUCCESS.

## Test boundary

The source-contract regression verifies that current Decision Tree application paths:
- create sessions through one centralized INSERT helper;
- read sessions/tree state through SELECT;
- route answer writes through `dt_submit_answer`;
- route product selection through `dt_select_product_master`;
- contain no direct UPDATE/DELETE/UPSERT on `dt_sessions` in the inspected helper paths;
- do not issue direct `dt_sessions` queries from the inspected API route files.

This is a source-level architecture guard, not a runtime authorization test. The separate SECURITY PostgreSQL fixture characterizes the RLS/grant behavior.

## Safety and next step

- No application runtime, SQL migration, Production data/schema, secret, grant, RLS policy, or persistent configuration changed in this TESTS follow-up.
- No Production deployment, merge, force-push, or protection-rule change.
- The generic `ActionContext.idempotencyKey` persistence/lifetime contract remains a product decision and was not changed.
- Keep PR #28 in Draft pending broader review and the remaining product decision.
