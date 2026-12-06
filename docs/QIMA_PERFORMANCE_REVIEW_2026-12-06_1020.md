# QIMA PERFORMANCE review — 2026-12-06 10:20 KST

## Reference

- PR #26 head verified: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- The canonical register was read from this branch; blob SHA `62402d582cf9f60b229b5214745d62507448fed7`.
- No application optimization was made.

## QA486 source inspected

The benchmark SQL was retrieved from the separate branch `work/qima-performance-baseline-20261127-0441`:
`tests/sql/benchmark-create-offer-idempotency-lookup.sql`.

It:
- runs inside BEGIN/ROLLBACK;
- creates a temporary idempotency-shaped table with UNIQUE (tenant_id, key);
- tests 1,000, 10,000 and 100,000 rows;
- performs five warm-up iterations and collects 200 samples per volume;
- captures planning/execution p50/p95, EXPLAIN ANALYZE JSON and buffer counters;
- verifies the selected key exists across 100 tenants but the tenant/key pair resolves to exactly one row;
- records PostgreSQL and planner/cache settings.

The SQL explicitly states this is a local PostgreSQL plan/execution baseline, not application latency or a Supabase Production benchmark.

## Important limitation

The benchmark source and runner are on a separate work branch, not established as part of PR #26. No benchmark execution was performed in this run. There are no new p50/p95 measurements, plans, buffer observations, or comparative PostgreSQL 16/17.6 results to report.

The runner's loopback/qima_test guard and final rollback must be reviewed before execution. Use disposable local PostgreSQL instances only.

## Next step

Establish provenance and review the complete runner, then execute unchanged benchmark SQL on equivalent disposable PostgreSQL 16 and 17.6 instances. Preserve raw notices/plans and record environment settings. Do not tune indexes or change the business contract before measured evidence exists.
