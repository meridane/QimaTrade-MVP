# QimaTrade — PERFORMANCE Run18: benchmark validity review

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Main PR: [#26 CREATE_OFFER](https://github.com/meridane/QimaTrade-MVP/pull/26), HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Mission PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31)
- Branch: `work/qima-performance-baseline-20261127-0441`
- Current code baseline: `1035b746` (QA486 per-sample plan guard)
- Last complete benchmark CI: [QIMA CI #2338](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261628566)

## Review performed

Reviewed:
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/e2e/offer-context-query-budget.spec.ts`

Findings:
- The benchmark does **not** set `enable_seqscan=off`, `enable_indexscan`, `random_page_cost`, or `seq_page_cost`; it captures the planner's current settings in the environment fingerprint.
- It runs `ANALYZE` on the disposable fixture before measurements.
- It uses `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` for the tenant/key lookup.
- The QA486 guard validates the expected `Index Scan`, composite index name, and one-row result for every one of the 30 measured samples.
- The static test checks that the plan guard is placed inside the measurement loop, after each `EXPLAIN`.

This supports treating the previous index-scan result as an observation of the disposable PostgreSQL planner configuration rather than an index scan artificially forced by a session setting.

## Existing validation

QIMA CI #2338 completed successfully:
- Verify / Playwright: **439 passed**.
- PostgreSQL 16: **SUCCESS**.
- PostgreSQL 17.6: **SUCCESS**.
- CodeQL #2261: **SUCCESS**.

The expected prepared-transaction failure-injection jobs remain FAILURE by design; their independent assertion jobs succeeded. The skipped-result harness is intentionally SKIPPED and its assertion succeeded.

No new benchmark run or p50/p95 figures are claimed by this documentation-only review.

## Decision

No further SQL/index optimization is justified from this fixture alone. The benchmark is now sufficiently guarded for the current synthetic baseline; changing query plans or business contracts without measurements from the real environment would be speculative.

## Blocker and next step

Supabase project QIMA (`yyulzlnrfcbaxovzjbnh`) is still `INACTIVE`. A real staging environment is required to measure production-like row counts, cache state, query latency, index selectivity, and API round trips. Do not reactivate or modify Production as part of this mission.

Next: preserve the synthetic baseline and repeat the measurements only after an authorized active staging database is available.

## Safety

No application code, SQL migration, index, Supabase data, secret, grant, RLS policy, or production configuration was changed. No Production deployment or PR merge was performed.
