# QimaTrade PERFORMANCE — Run 14 (2026-11-29)

## Starting point
- Main PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- PERFORMANCE branch: `work/qima-performance-baseline-20261127-0441`.
- Mission PR #31: OPEN / DRAFT / mergeable.
- Current code HEAD: `aeac63a682e841e01c3f99641b72e4c52d17f30e`.

## QA486 reproducibility metadata
- Added a pre-benchmark environment notice to `tests/sql/benchmark-create-offer-idempotency-lookup.sql`.
- Captured PostgreSQL `server_version`, `block_size`, `shared_buffers`, `work_mem`, `effective_cache_size`, `random_page_cost`, `seq_page_cost`, `effective_io_concurrency`, `jit` and `track_io_timing`.
- Extended `tests/e2e/offer-context-query-budget.spec.ts` to require these settings in the benchmark source.
- No query, index, business contract or production setting was optimized or modified.

## Commits
- `0debcd03` — environment fingerprint in the SQL benchmark.
- `a9c3fea5` — corrected setting-literal assertions in the regression guard.

## Validation state
- QIMA CI #2307: IN PROGRESS; Verify and both PostgreSQL jobs have started. The environment-fingerprint benchmark has not yet produced a completed-run result.
- CodeQL #2230: SUCCESS.
- Vercel: FAILURE with external `build-rate-limit`; not a benchmark or CI failure.
- Existing QA486 CI #2294 remains SUCCESS (439 Playwright; PostgreSQL 16/17.6; CodeQL).
- Existing synthetic QA486 timings and six Index Scan plans remain historical reference values; the new environment fingerprint has not yet been emitted by a completed run.

## Measurement boundary
- Benchmark continues to use a temporary table inside a rollback transaction on disposable `qima_test`.
- It is not a Supabase Production or API-latency benchmark.
- No Production data, migration, secret, grant, RLS policy or persistent setting was changed.
