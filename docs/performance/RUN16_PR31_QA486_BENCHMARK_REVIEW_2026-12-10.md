# RUN16 — PR #31 / QA486 benchmark review
Date: 2026-12-10 (KST)

## Scope and provenance

Reviewed the proposed benchmark files in PR #31 against the PR #26 reference commit
`61002cb21aaa738a7f018794ab84bff41a2c6eb2`:

- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/sql/run-create-offer-idempotency-benchmark.sh`
- the PostgreSQL 16 and 17.6 CI job additions in `.github/workflows/ci.yml`

This is a static review of the PR #31 patch. No benchmark was executed in this run.

## What QA486 measures

The SQL creates a disposable temporary table with a composite unique constraint on
`(tenant_id, key)`, populates 1k, 10k and 100k rows, analyzes the table, and verifies
that the selected key appears across 100 tenants while the tenant-scoped pair matches
exactly one row.

For each size it warms the lookup five times, then captures 200
`EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` samples for a parameterized-shape
`SELECT ... FOR UPDATE`. It reports planning and execution p50/p95 and guards for a
one-row scan using the expected composite index. The runner accepts only a
loopback `qima_test:5432` DATABASE_URL and rolls back the benchmark transaction.

## Important interpretation limits

1. **Not a concurrency benchmark.** All 200 samples execute sequentially in one
   backend and one transaction, repeatedly targeting the same row. The row lock is
   re-entrant for that transaction; no competing session waits on it. This cannot
   quantify advisory-lock contention, row-lock wait time, concurrent throughput,
   or tail latency under contention.
2. **Synthetic schema only.** The temporary table reproduces selected columns and
   the composite unique constraint, not the deployed `public.idempotency_keys`
   catalog, indexes, RLS, triggers, table statistics, bloat, or production data
   distribution. It is a controlled index-lookup microbenchmark, not proof of
   deployed query behavior.
3. **Buffer fields are last-sample observations.** The notice variables are
   overwritten on each iteration. The emitted buffer counts therefore describe
   the final measured sample, not a distribution or aggregate across 200 samples.
4. **No p99 or application latency.** The script records planning/execution p50
   and p95 only. It does not measure RPC/network/API latency, CPU, memory,
   application allocations, or requests per second.
5. **CI environment matters.** The runner guard constrains the URL to loopback,
   but the SQL benchmark itself remains meaningful only when run in the intended
   disposable CI service database. The CI job wiring should be checked alongside
   its service definition and environment variables.

## Review verdict

QA486 is a useful, reproducible **single-session PostgreSQL lookup-plan baseline**
and a useful check that the composite tenant/key index is selected for the synthetic
fixture. It must not be described as a concurrency benchmark or as evidence about
Supabase Production performance.

No source change is recommended from this static review. Keep the existing PR #31
work isolated until its own current-head CI is complete. A separate concurrent
benchmark would require multiple independent sessions and explicit wait/throughput
measurement, plus a staging catalog comparison before claiming schema equivalence.

## Validation and safety

- Static patch review: completed.
- SQL execution: not run in this environment.
- PostgreSQL 16/17.6 benchmark results: pending review of PR #31's current-head
  workflow artifacts/logs; historical PR #26 CI success does not validate QA486.
- Supabase Production data, schema, migrations, secrets, grants and RLS policies:
  untouched.
- No application code, PR #26 branch, deployment, merge, or protection rules changed.
