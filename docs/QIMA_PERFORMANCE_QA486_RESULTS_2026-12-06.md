# PERFORMANCE — QA486 PostgreSQL idempotency lookup results

Date recorded: 2026-12-06
Underlying run: 2026-12-02 QIMA CI #2521
Workflow: https://github.com/meridane/QimaTrade-MVP/actions/runs/46952191097

## Validation
- PostgreSQL 16.16 job `143716358961`: SUCCESS.
- PostgreSQL 17.6 job `143716358122`: SUCCESS.
- Verify job `143716358767`: SUCCESS, 441 Playwright passed.
- Both database jobs executed the benchmark step successfully.

## Measured results
Each cardinality has 200 measured EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) samples after five warm-up executions. Values are milliseconds.

| PostgreSQL | Rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 |
|---|---:|---:|---:|---:|---:|
| 16.16 | 1,000 | 0.0120 | 0.0151 | 0.0220 | 0.0270 |
| 16.16 | 10,000 | 0.0130 | 0.0140 | 0.0230 | 0.0260 |
| 16.16 | 100,000 | 0.0140 | 0.0151 | 0.0220 | 0.0250 |
| 17.6 | 1,000 | 0.0050 | 0.0060 | 0.0090 | 0.0100 |
| 17.6 | 10,000 | 0.0050 | 0.0060 | 0.0090 | 0.0110 |
| 17.6 | 100,000 | 0.0060 | 0.0070 | 0.0090 | 0.0101 |

All six cardinality/version combinations reported:
- Index Scan on `qima_idempotency_bench_tenant_key`;
- Actual Rows = 1;
- plan_guard = PASS;
- 100 rows sharing the target key across synthetic tenants, and exactly one tenant-scoped match.

Environment settings were recorded: block_size 8192, shared_buffers 128MB, work_mem 4MB, effective_cache_size 4GB, random_page_cost 4, seq_page_cost 1, effective_io_concurrency 1, jit on, track_io_timing off.

## Interpretation and limits
These measurements characterize a temporary synthetic table and its composite index in disposable GitHub Actions PostgreSQL containers. They are not CREATE_OFFER route latency, production table performance, Supabase performance, or evidence that the production index exists. PostgreSQL 16 and 17 runs used the same stated settings but different server versions/runner timings; do not treat the difference as a product-level speedup.

No optimization is justified from this benchmark alone. The benchmark transaction ends in ROLLBACK.

## Next step
Run an approved staging benchmark against the actual migration/schema and isolate route/Auth/PostgREST/RPC timings before considering any query or application change.
