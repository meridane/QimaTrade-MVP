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


## QA486 completed-run closeout — 2026-11-29 16:45 KST
- QIMA CI [#2307](https://github.com/meridane/QimaTrade-MVP/actions/runs/46234656510) on code/test commit `aeac63a682e841e01c3f99641b72e4c52d17f30e` completed **SUCCESS**.
- Verify reported **439 Playwright tests passed (33.9s)**; TypeScript, npm audit, Next.js production build, Chromium and the isolated QIMA security fixture passed. PostgreSQL 16 job `141259646821` and PostgreSQL 17.6 job `141259646817` both completed SUCCESS. CodeQL [#2230](https://github.com/meridane/QimaTrade-MVP/actions/runs/46234656480) completed SUCCESS.
- The prior QA486 attempt CI #2306 failed only in the static regression guard: the guard expected double-quoted `current_setting("server_version")`, while the SQL source correctly uses single-quoted SQL identifiers. The assertion was corrected; the SQL benchmark itself passed in the PostgreSQL jobs of #2306 and the full Verify job passed in #2307.

### Environment fingerprint emitted by #2307
Both disposable runners reported: `block_size=8192`, `shared_buffers=128MB`, `work_mem=4MB`, `effective_cache_size=4GB`, `random_page_cost=4`, `seq_page_cost=1`, `effective_io_concurrency=1`, `jit=on`, `track_io_timing=off`.

### Completed measurements
All timings are milliseconds, 30 samples after 5 warm-ups. All six profiles used an Index Scan on `qima_idempotency_bench_tenant_key`, returned one row, and reported zero shared-buffer hits/reads. These are temporary-table runner measurements only.

| PostgreSQL | Rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 |
|---|---:|---:|---:|---:|---:|
| 16.16 | 1,000 | 0.0130 | 0.0319 | 0.0220 | 0.0250 |
| 16.16 | 10,000 | 0.0130 | 0.0140 | 0.0220 | 0.0246 |
| 16.16 | 100,000 | 0.0140 | 0.0160 | 0.0220 | 0.0240 |
| 17.6 | 1,000 | 0.0070 | 0.0106 | 0.0130 | 0.0176 |
| 17.6 | 10,000 | 0.0080 | 0.0086 | 0.0130 | 0.0146 |
| 17.6 | 100,000 | 0.0080 | 0.0096 | 0.0130 | 0.0150 |

- The environment fingerprint makes later runner-to-runner comparisons more reproducible. It does not make these timings representative of the deployed Supabase table, storage, cache state or API latency.
- No query, index, business contract or production setting was optimized. A non-Production QIMA staging environment is still required for real workload measurements.
- Vercel on the documentation HEAD remains blocked by the external `build-rate-limit` quota; QIMA CI and CodeQL are successful.
- No Production data/schema, migration, secret, grant, RLS policy or persistent configuration was changed. No Production deployment, PR merge, force-push or branch-protection change was performed.
