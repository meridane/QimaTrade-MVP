# Run 12 — CREATE_OFFER performance baseline plan

Date: 2026-12-08 (KST)  
Reference PR HEAD: `1c3495ba8bf3870105d98d45813d757159720ade`

## Runtime observations

The integration runner calls the actual wrapper, but its low-level fixture function deliberately sleeps for 0.5 seconds (ordinary concurrency case) or 1.5 seconds (inter-tenant overlap case). These delays make lock observation deterministic and must remain in functional concurrency tests.

The runner also polls `pg_stat_activity` / `pg_locks` at 25 ms intervals, up to 200 attempts, to observe one granted and one waiting same-tenant advisory lock. That polling is test instrumentation, not application latency.

## Baseline design

Use a separate disposable PostgreSQL 16 and 17.6 environment with:
1. The same migrations and schema fixture, but a benchmark-only low-level function without artificial sleep.
2. Warm-up requests separated from measured requests.
3. Independent runs for first creation, exact replay, changed-hash rejection, same-key contention, and independent-key contention.
4. Fixed concurrency levels and repeated samples.
5. Client wall-clock latency plus server-side statement timing; record p50/p95/p99, throughput, error rate, and lock-wait duration.
6. EXPLAIN (ANALYZE, BUFFERS) only on disposable data and with side-effecting calls excluded or transaction-rolled back.

Do not compare a no-sleep benchmark to the current sleep-based concurrency duration. Preserve the current CI fixture unchanged.

## Status

- Source-level instrumentation review: completed.
- Reproducible measurements: pending.
- Optimization: none; no baseline exists.
- Production database: not accessed.
