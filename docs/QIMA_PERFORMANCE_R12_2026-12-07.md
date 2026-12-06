# PERFORMANCE — full CREATE_OFFER benchmark gate (2026-12-07 06:30 KST)

## Baseline
Reference commit: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
PR #26 OPEN/DRAFT, not merged. Canonical register blob read: 62402d582cf9f60b229b5214745d62507448fed7.

## Measurement boundary
A benchmark of the idempotency index lookup alone is not a benchmark of execute_create_offer_v1. The full RPC includes authentication/tenant checks, supplier profile and actor checks, Product Master and Demand validation, Action Definition lookup, hash construction, advisory locking, idempotency row lookup, and writes on initial creation.

## Required isolated scenarios
- Initial creation.
- Exact successful replay.
- Same key with changed payload (rejection).
- Concurrent identical requests.
- Concurrent different-payload requests.

For each scenario capture warm-up policy, sample count, p50/p95, total RPC latency, statement-level EXPLAIN (ANALYZE, BUFFERS) where safe, rows and buffers, lock waits, PostgreSQL version, fixture cardinalities, and cleanup/ROLLBACK evidence.

## Results
No benchmark was run in this execution. No current p50/p95 or query plan is claimed. The prior QA486 figures relate to a synthetic lookup fixture and must not be represented as full-RPC performance.

## Next step
Use an authorized disposable PostgreSQL 16/17.6 environment with the actual migrations and synthetic tenant fixtures. Never point the harness at Production. Optimize only after reproducible full-path measurements identify a bottleneck.
