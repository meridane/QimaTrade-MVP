# PERFORMANCE review — 2026-12-06 04:07 KST

## Reference
Verified common HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source observations
The inspected CREATE_OFFER RPC serializes attempts using one transaction advisory lock derived from tenant ID and idempotency key, then performs a tenant/key row lookup with `FOR UPDATE`. These are correctness mechanisms; their presence alone does not establish a performance problem.

No p50/p95 values, query plans, buffer counts or PostgREST latency measurements were obtained in this run. No benchmark result is inferred from CI pass/fail.

## Reproducible baseline required
Use disposable PostgreSQL 16 and 17.6 databases with identical fixtures and warm-up:
1. Record dataset cardinality and concurrency level.
2. Measure first create, completed replay, changed-payload rejection and contended same-key attempts separately.
3. Capture at least 200 timed samples per scenario after warm-up.
4. Report p50/p95 and failures/timeouts; separate client wall time from SQL execution time.
5. Capture `EXPLAIN (ANALYZE, BUFFERS, WAL)` for read queries where safe and meaningful; do not run write benchmarks against Production.
6. Record exact commit, PostgreSQL version, hardware/runner, fixture size and command.

## No optimization authorized by current evidence
The advisory lock may serialize identical tenant/key requests by design. It must not be removed or weakened without contention measurements and a correctness proof. No N+1 or expensive allocation finding is confirmed in this review.

## Validation
- Static source inspection only.
- No benchmark or test was executed.
- No code or database was modified.

## Next step
Locate the existing QA486 runner/results first. Reuse it if reproducible; only create a new benchmark harness if the existing artifact is genuinely absent.
