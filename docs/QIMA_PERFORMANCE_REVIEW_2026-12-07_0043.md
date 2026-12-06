# PERFORMANCE review — 2026-12-07 00:43 KST

## Baseline

PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
CI workflow blob: `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.

## Verified execution evidence

The recorded workflow run `46952191097` has a successful CREATE_OFFER PostgreSQL integration job. Its step list includes an idempotency lookup profile on PostgreSQL 16, plus integration/replay regressions. CodeQL run `46952191119` completed successfully.

This is not a full end-to-end RPC latency benchmark. The job label explicitly says it profiles the CREATE_OFFER idempotency lookup. The previous QA486 figures for a temporary indexed table must not be generalized to production RPC latency.

## Cost centers visible in the RPC

Before idempotency lookup, the function performs membership, profile/actor, Product Master, Demand and action-definition reads, then builds a request hash and obtains the advisory lock. The existing-row lookup is followed by FOR UPDATE. The first-write path performs execution, idempotency, offer and event writes.

## Measurement plan — no optimization yet

In a disposable/staging environment only, separately measure:
1. first successful CREATE_OFFER;
2. exact completed replay;
3. changed-payload rejection;
4. same-key contention (identical and changed payload).

Capture p50/p95, sample count, PostgreSQL version, warm/cold condition, EXPLAIN (ANALYZE, BUFFERS) for safe read statements, lock wait time and row counts. Keep fixture cardinality and indexes explicit. Avoid reporting temporary-table lookup timings as RPC timings.

## Validation state

No benchmark was run in this turn; no latency numbers are claimed. No query, index or business contract was changed. Next blocker: an authorized disposable/staging environment with the complete RPC schema and safe synthetic fixtures.
