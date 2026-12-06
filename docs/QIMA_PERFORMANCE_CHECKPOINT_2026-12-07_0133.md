# QimaTrade PERFORMANCE checkpoint — 2026-12-07 01:33 KST

## Scope

Reviewed `execute_create_offer_v1()` and the CI workflow on PR #26.

The RPC performs membership/profile/actor checks, Product Master and Demand validation, published action-definition lookup, request hashing, tenant/key advisory locking and the locked idempotency-row lookup before branching into replay or first-write behavior. The creation path then writes execution/idempotency state, invokes `create_offer_v1`, updates terminal state and writes an event.

## Measurement boundary

A benchmark of an isolated `SELECT ... FOR UPDATE` or temporary indexed table is not a measurement of the complete RPC. Do not extrapolate prior lookup-only p50/p95 values to CREATE_OFFER end-to-end latency.

No new p50/p95, EXPLAIN ANALYZE or BUFFERS data was collected in this run. No optimization is justified by the source inspection alone.

## Reproducible next benchmark

On an authorized disposable PostgreSQL 16 and 17.6 environment, use identical seeded fixtures and separately measure:
1. First successful CREATE_OFFER.
2. Exact terminal replay.
3. Same key with changed payload.
4. Concurrent identical and changed-payload requests.

Record warm-up count, sample count, p50/p95, planning/execution time, shared/local buffer reads, lock waits and persistence-table deltas. Roll back or recreate fixtures between cases. Keep secrets and Production URLs out of logs.

## Status

Documentation-only; no benchmark executed, no code optimized, no Production data or schema touched. Existing CI results are not represented as new performance measurements.
