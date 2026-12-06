# PERFORMANCE checkpoint — 2026-12-06 14:50 KST

## Reference
- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- RPC inspected: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`.

## Source-level observation
The wrapper performs membership, profile, Product Master, Demand and published action-definition reads before acquiring the tenant/key advisory lock and checking the idempotency record. Therefore a successful replay still traverses those prerequisite reads before it can return the stored result.

This is a measurement target, not proof that the reads are slow or that the order should change. Moving the idempotency lookup earlier could change authorization and validation semantics, so no optimization is proposed without an explicit contract decision and measurements.

## Reproducible profile to collect
Measure separately:
- New request (full create path).
- Completed identical replay.
- Changed-payload rejection.
- Same-key concurrent identical requests.

For each: p50/p95 end-to-end SQL duration, statement planning/execution, buffers, row counts and query plans for prerequisite lookups. Use disposable PostgreSQL 16 and 17.6 databases, fixed fixture cardinalities, warm-up runs and repeated samples. Keep CI wall-clock duration separate from SQL latency.

## Status
- No benchmark executed in this run.
- QA486 was not assumed available on the PR branch.
- No numeric performance claim and no optimization made.
