# QIMA PERFORMANCE checkpoint — 2026-12-07 04:57 KST

## Evidence reviewed
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- CREATE_OFFER migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- PR-head QIMA CI #2036 and CodeQL #1962 are completed successfully.

## Query-path observations
Before the idempotency lookup, the function performs membership, profile actor, active Product Master, Demand and published Action Definition checks, then computes the request hash. It subsequently obtains a transaction-scoped advisory lock and performs a tenant/key lookup with `FOR UPDATE`. New requests insert execution and idempotency rows, invoke `create_offer_v1`, update both records and insert an event.

These code observations identify work to measure; they do not establish a latency problem, N+1 pattern, or inefficient plan.

## Benchmark protocol (not executed)
Use a disposable PostgreSQL database and deterministic fixtures. Measure separately:
1. First successful create.
2. Exact completed replay.
3. Same key with changed payload.
4. Concurrent identical requests.
5. Concurrent conflicting requests.

For each path collect warm-up count, sample count, p50/p95/p99, end-to-end transaction duration, EXPLAIN (ANALYZE, BUFFERS) for safe read-only constituent queries, and lock-wait observations. Record PostgreSQL version, settings, dataset cardinality and hardware/runtime context. Roll back or recreate fixtures between runs.

## Status
- New benchmark executed: none.
- p50/p95 for full RPC: unavailable.
- No optimization proposed or applied.
- Prior synthetic index lookup numbers are not treated as full-RPC measurements.

## Next safe step
Implement a disposable-only harness that invokes the actual RPC with synthetic authenticated claims and fixtures, after confirming the CI runner's setup/cleanup contract. Do not point it at Production.
