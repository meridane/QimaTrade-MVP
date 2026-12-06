# PERFORMANCE checkpoint — 2026-12-06 12:16 KST

## Reference
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Register blob: `62402d582cf9f60b229b5214745d62507448fed7`.

## Evidence
The current function register reports CI job durations and SQL characterization outcomes, but those are not application latency measurements. It does not provide measured p50/p95 for the idempotency lookup.

The register's next technical decision is the authoritative live contract for `public.idempotency_keys`. A benchmark must not be treated as evidence of production performance unless its schema, indexes, cardinality, PostgreSQL version, warm-up, sample count, and query plan are recorded.

## Blocker
The prior QA486 runner and SQL paths could not be retrieved from the current PR-head file lookup in this run. No benchmark was executed and no p50/p95 or EXPLAIN result is claimed.

## Next safe action
Recover and verify the benchmark's source branch and exact file contents; run only against a disposable loopback `qima_test` database, record raw samples and plans for PostgreSQL 16 and 17.6, and keep synthetic lookup results separate from end-to-end PostgREST latency.

No optimization was applied.
