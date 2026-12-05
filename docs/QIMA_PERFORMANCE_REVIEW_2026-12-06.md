# QimaTrade PERFORMANCE review — 2026-12-06

## Baseline

- Source branch: `fix/create-offer-status-contract`
- Verified source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Inspected: `.github/workflows/ci.yml`, `package.json`

## Findings

- The package scripts include development, build, start, typecheck, and E2E test commands; no dedicated benchmark script is declared.
- CI contains extensive disposable PostgreSQL contract, concurrency, privilege, and cleanup tests on PostgreSQL 16 and 17.6.
- Passing contract tests do not establish p50/p95 latency, throughput, query plans, or production performance.
- No optimization is justified from the currently available measurements.

## Reproducible measurement gate

Before changing a query or contract, capture for the same fixture and load profile:

1. PostgreSQL version and configuration.
2. Warm-up policy and sample count.
3. p50/p95 and throughput for SQL-only and application/PostgREST paths separately.
4. `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` for candidate queries.
5. Query count per business flow to identify N+1 behavior.
6. Repeated runs with variance reported, not a single CI wall-clock duration.

All runs must use disposable local/staging resources. Production data and configuration are out of scope.

## Validation

- Static inspection only; no benchmark has been run and no performance improvement is claimed.
- Documentation-only commit; workflow path filters may skip CI for `docs/**`.
