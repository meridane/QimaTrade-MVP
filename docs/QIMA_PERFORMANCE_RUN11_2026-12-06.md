# PERFORMANCE checkpoint — 2026-12-06 06:02 KST

## Reference
- Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Existing validation-only PR #31 contains a source-level N+1/query-budget guard.
- Existing QA486 benchmark runner was found on `work/qima-performance-baseline-20261127-0441`.

## Existing QA486 benchmark — source inspection
Files:
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/sql/run-create-offer-idempotency-benchmark.sh`

The runner:
- Requires `DATABASE_URL`.
- Rejects control characters.
- Accepts only PostgreSQL URLs targeting `qima_test` on loopback at port 5432.
- Runs the SQL benchmark with `psql -X -v ON_ERROR_STOP=1`.

The SQL benchmark:
- Uses a temporary table with a unique composite key `(tenant_id, key)`.
- Exercises 1,000, 10,000 and 100,000 rows.
- Reuses each idempotency key across 100 tenants.
- Checks exactly 100 rows for the same key across tenants and exactly one row for the selected tenant/key pair.
- Warms the lookup five times, then collects 200 EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) samples per dataset size.
- Requires a one-row Index Scan using `qima_idempotency_bench_tenant_key`.
- Reports planning/execution p50 and p95 plus buffer counts.
- Runs inside a transaction and ends with ROLLBACK.

This is a reproducible **disposable PostgreSQL lookup-plan benchmark**. It is not an application latency or Supabase Production benchmark. The script was inspected, not executed in this run.

## Existing CI timing baseline
The existing `docs/QIMA_PERFORMANCE_BASELINE_2026-11-27.md` records two successful CI runs:
- Verify/browser job: 124 s and 116 s.
- PostgreSQL integration: 467 s and 446 s.
- PostgreSQL 17.6: 433 s and 440 s.
- CodeQL: 64 s and 66 s.

These are GitHub Actions job durations, not API response times. Two runs are insufficient to claim a stable trend.

## PR #31 query-budget guard
PR #31 describes a TypeScript AST/source guard for six grouped Supabase reads in `getOfferContext`, no `.from()` inside per-attribute `.map()`, two parallel query waves, and three metadata `.in()` lookups. This is a structural N+1 regression guard only; it does not measure query plans or latency.

## Next action
- Re-read PR #31's exact HEAD and current checks.
- Execute QA486 only in a disposable local/CI PostgreSQL instance satisfying the runner's loopback `qima_test` guard.
- Preserve the exact server settings and output notices for repeatable comparison across PostgreSQL 16 and 17.6.
- Keep SQL planning/execution timings separate from Auth/PostgREST/route timings.
- Do not optimize until repeatable measurements identify a material bottleneck.

## Safety
No application query, business contract, Supabase Production data/schema, migration, secret, grant, persistent RLS policy, Production deployment, merge, force-push, or branch protection was changed.