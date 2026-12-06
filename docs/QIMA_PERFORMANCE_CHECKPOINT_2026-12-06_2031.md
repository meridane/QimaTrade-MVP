# PERFORMANCE checkpoint — 2026-12-06 20:31 KST

## Verified source
- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- CREATE_OFFER migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- CI workflow includes PostgreSQL 16 and 17.6 integration jobs.

## Query-path observation
Before the idempotency lock/lookup, the RPC performs membership, profile actor, Product Master active-state, Demand existence and published action-definition checks. A completed exact replay therefore avoids business writes but still traverses these validations.

This is a measurable hypothesis, not a demonstrated latency problem.

## Measurement plan
Measure separately:
1. First successful creation.
2. Exact completed replay.
3. Same-key changed-payload rejection.

For each PostgreSQL version, record warmups, sample count, p50/p95, server-side EXPLAIN (ANALYZE, BUFFERS) where meaningful, and fixture/DB settings. Keep all data disposable and roll back or recreate the database between scenarios.

## Results
No latency numbers, query plans or buffer counts were collected in this run. No optimization is justified yet. QA486 was not located by the repository code search performed in this run; its source path remains unverified.