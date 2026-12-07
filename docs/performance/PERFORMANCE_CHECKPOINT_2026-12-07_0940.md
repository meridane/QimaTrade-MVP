# PERFORMANCE checkpoint — 2026-12-07 09:40 KST

## Verified baseline
- PR #26 reference: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- CI #2036 is SUCCESS, but it is not a latency benchmark.
- The canonical register contains no reproducible full-RPC p50/p95/p99 dataset for CREATE_OFFER.

## Measurement boundary
No staging or disposable database was available to this run. Consequently no query plan, buffer profile, lock-wait profile, or end-to-end latency is claimed.

## Next benchmark
Use identical seeded fixtures and warmed connections on PostgreSQL 16 and 17.6. Measure separately: first creation, exact replay, changed-payload rejection, concurrent identical requests, and concurrent conflicting requests. Record at least 200 samples per workload, client and server elapsed time, p50/p95/p99, throughput, errors, EXPLAIN (ANALYZE, BUFFERS), and lock waits. Keep setup/cleanup outside timed intervals and rollback/reset fixtures deterministically.

No optimization is justified until these measurements exist.
