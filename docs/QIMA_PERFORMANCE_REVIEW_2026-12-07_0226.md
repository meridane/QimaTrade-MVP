# QimaTrade PERFORMANCE checkpoint — 2026-12-07 02:26 KST

## Baseline
PR #26 HEAD reviewed: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Existing PR-head workflows: QIMA CI #2036 and CodeQL #1962, both SUCCESS.

## Measured-work boundary
Prior QA486 evidence concerns a synthetic indexed idempotency lookup. It must not be described as end-to-end CREATE_OFFER latency. This run did not independently retrieve raw benchmark samples or execute a new benchmark, so no p50/p95 values are asserted here.

The migration source shows pre-idempotency work including membership lookup, Product Master active check, Demand existence check, action-definition lookup, and effective-request hash construction. It then acquires a transaction advisory lock, performs a tenant/key SELECT FOR UPDATE, and, for a new key, writes execution/idempotency/event/offer-related records through the action flow.

## Required reproducible benchmark
Measure separately:
- Initial successful creation.
- Exact completed replay.
- Same-key changed-payload rejection.
- Concurrent identical requests and conflicting requests.

For each scenario record PostgreSQL version, fixture cardinalities, warm-up count, measured sample count, p50/p95, planning/execution time, shared/local buffer hits and reads, lock wait time, and persisted row counts. Use disposable databases and deterministic synthetic fixtures. Do not compare a single indexed SELECT with full RPC latency.

## Current evidence
- No new benchmark executed in this run.
- No actual RPC p50/p95, EXPLAIN ANALYZE, BUFFERS, or contention measurements available from this run.
- No optimization justified.
- No Production database accessed or changed.

## Next safe step
Recover the raw QA486 benchmark artifact or create a separate reproducible full-RPC benchmark harness in CI. Preserve existing CI runners and avoid modifying business contracts. Run on PostgreSQL 16 and 17.6 and publish raw samples plus a compact summary.
