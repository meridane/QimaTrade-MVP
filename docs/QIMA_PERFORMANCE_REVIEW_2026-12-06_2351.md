# PERFORMANCE checkpoint — 2026-12-06 23:51 KST

## Evidence inspected
- CREATE_OFFER migration blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`
- CI workflow blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`
- GitHub Actions run #2035 jobs (run ID `45870613897`)
- GitHub Actions run #2521 jobs (run ID `46952191097`)

## Static cost profile
Before the idempotency lookup, the RPC performs membership, profile/actor, active Product Master, Demand and published Action Definition checks, then hashes the effective request and acquires the tenant/key advisory transaction lock. The existing-row path subsequently performs a row lookup with `FOR UPDATE`.

This gives a concrete measurement plan: separate first-time creation, exact completed replay, changed-payload rejection, and lock contention. Do not infer latency from query count alone.

## Benchmark evidence boundary
The retrieved #2521 job list confirms successful Verify, PostgreSQL 16 and PostgreSQL 17.6 jobs, with the expected failure-injection harness outcomes and successful assertion jobs. The job summary alone does not expose a QA486-specific artifact or the raw per-sample p50/p95 dataset. Therefore this checkpoint does not reassert earlier numerical tables as independently reverified measurements.

## Measurements still required
- End-to-end RPC p50/p95 for first creation and exact replay.
- EXPLAIN (ANALYZE, BUFFERS) for the actual fixture schema and each relevant lookup.
- Cold/warm runs and contention cases on PostgreSQL 16 and 17.6.
- Exact dataset, repetitions, hardware/container limits and raw output retained as CI artifact.

No query/index/function optimization was made. Production was not accessed.