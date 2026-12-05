# PERFORMANCE — baseline evidence and measurement gap

Date: 2026-12-05 (KST)  
Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Evidence inspected

- `.github/workflows/ci.yml`, blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.
- `package.json`, blob `eed48b0f88bd5335aa9e4129e13ecb3d213ae97e`.

The CI workflow runs extensive CREATE_OFFER SQL contract and integration checks on PostgreSQL, plus npm audit, TypeScript, Next.js build and Playwright. The package scripts expose `dev`, `build`, `start`, `typecheck`, and `test:e2e`; no dedicated benchmark command is declared there.

## Finding

The inspected CI definition establishes functional correctness and PostgreSQL compatibility, but it does not, in the portion reviewed, establish a reproducible latency baseline (warm-up policy, sample count, p50/p95, dataset cardinality, query plan/buffers, and hardware/runtime metadata).

A successful PostgreSQL integration job must not be described as a performance benchmark. No latency or throughput conclusion is supported by the evidence collected in this audit.

## Safe next measurement

1. Locate the existing QA486 benchmark source and runner before creating another benchmark.
2. Run only against disposable/local PostgreSQL 16 and 17.6 instances with identical schema, seed cardinalities and settings.
3. Record warm-up separately from measured iterations; report sample count, p50/p95, EXPLAIN (ANALYZE, BUFFERS), PostgreSQL version and environment.
4. Keep PostgREST/API latency separate from database-only timings.
5. Make no query/index optimization until a reproducible hotspot is measured.

## Status

No benchmark was run in this documentation-only audit. No application code, SQL, migration, Production data, Supabase settings, or deployment was changed.
