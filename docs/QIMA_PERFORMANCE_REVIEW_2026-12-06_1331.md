# QIMA PERFORMANCE review — 2026-12-06 13:31 KST

## Reference

- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Package scripts: dev, build, start, typecheck, test:e2e. No dedicated benchmark script is declared in package.json.

## Findings from current SQL

The wrapper performs membership, profile, Product Master, Demand and action-definition lookups before the idempotency lock, then a tenant/key lookup and writes execution, idempotency, offer and event records on first creation.

A replay still performs the pre-lock validation reads before reaching the idempotency lookup. Whether those reads are material cost requires a measured plan and workload; no optimization is justified from source inspection alone.

The integration runner uses a dedicated `qima_test` loopback database, validates runner privileges and an empty bootstrap state before fixture DDL/DML, and exercises concurrency. Its runtime fixtures include deliberate `pg_sleep` delays; those timings must not be treated as production latency.

## Benchmark status

The earlier QA486 benchmark path has not been verified on the current PR HEAD in this run. No benchmark SQL/runner was found in the current branch files inspected. Therefore no p50/p95 or EXPLAIN result is claimed.

A safe benchmark should:
1. run only against a fresh disposable loopback PostgreSQL database;
2. record server version, schema/index definitions, dataset cardinality and cache/warm-up protocol;
3. measure lookup-only and end-to-end wrapper paths separately;
4. report p50/p95 plus EXPLAIN (ANALYZE, BUFFERS) for the relevant tenant/key lookup;
5. preserve raw samples and terminate with rollback or disposable-database teardown.

The fixture's unique index on `(tenant_id,key)` makes a useful controlled baseline, but is not proof of the production index definition.

## Validation

- Exact PR HEAD QIMA CI #2036: SUCCESS.
- PostgreSQL 16/17.6 integration jobs: SUCCESS.
- No performance benchmark executed; no numeric latency claims made.
- No optimization applied.

No Production database, schema, data, deployment, or PR branch was changed.
