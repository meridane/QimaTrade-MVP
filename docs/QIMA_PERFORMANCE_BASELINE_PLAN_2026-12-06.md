# PERFORMANCE baseline plan — 2026-12-06

## Verified baseline
PR #26 HEAD: `1c3495ba8bf3870105d98d45813d757159720ade`.
The canonical register records functional CI results, including PostgreSQL 16 and 17.6 disposable integration suites. Those results are not latency benchmarks.

## Missing measurements
No numeric p50/p95 dataset or reproducible benchmark output was established in this run. Code search did not return a usable authoritative QA486 runner definition.

## Measurement protocol before optimization
1. Locate and inspect the existing QA486 harness before creating another runner.
2. Use disposable, equivalently seeded PostgreSQL 16 and 17.6 environments.
3. Separate SQL execution time from PostgREST/API end-to-end latency.
4. Capture sample count, warm-up policy, p50, p95, variance, and environment metadata.
5. Capture EXPLAIN (ANALYZE, BUFFERS) for the same representative queries.
6. Record query counts and payload sizes to identify N+1 behavior.
7. Compare identical workloads before proposing any optimization.

## Safety and validation
No optimization was made because no measured bottleneck was established. Documentation-only branch; no benchmark was run and no Production database was accessed.
