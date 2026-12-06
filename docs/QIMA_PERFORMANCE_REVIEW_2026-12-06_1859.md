# QimaTrade PERFORMANCE review — 2026-12-06 18:59 KST

## Reference
PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Reviewed SQL: `20261027090000_fix_create_offer_action_status_contract.sql`.

## Static observations
The RPC validates membership and actor identity, then checks Product Master, Demand, and published Action Definition before computing the request hash and taking the tenant/key advisory transaction lock. An existing idempotency record is subsequently read FOR UPDATE. Thus a replay traverses the pre-idempotency validation path as well as the lock/lookup path.

This is a source-level path observation only. It does not establish that any query is slow or that an index is missing.

## Reproducible measurement plan
Measure separately:
1. first successful CREATE_OFFER;
2. identical completed replay;
3. changed-payload replay rejection;
4. same-key concurrent identical requests.

For each, capture PostgreSQL version, fixture cardinalities, warm-up count, sample count, p50/p95, EXPLAIN (ANALYZE, BUFFERS) for isolated read queries, and transaction outcome. Use a disposable local database only. Never point the runner at Production.

## Results
No benchmark was run in this execution. p50/p95 and query plans remain unknown. No optimization is justified.
