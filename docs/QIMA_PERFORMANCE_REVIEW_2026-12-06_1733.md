# PERFORMANCE review — 2026-12-06 17:33 KST

## Reference
PR #26 head verified before work: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. This branch was created from that exact SHA; PR #26 was not changed.

## Static path observations
The RPC performs membership/profile/provider checks, Product Master and Demand existence checks, and published-action lookup before calculating the request hash and acquiring the tenant/key advisory transaction lock. It then reads the idempotency row with `FOR UPDATE`. New requests insert execution/idempotency rows, call `create_offer_v1`, update completion state, and insert an event. A completed replay avoids those writes but still traverses the earlier validation reads.

This is a measurement hypothesis, not proof that any query is slow or that an index is missing.

## Reproducible measurement plan
Use a disposable PostgreSQL 16 and 17.6 database, seeded only with synthetic fixtures. Measure separately:
- first successful creation;
- completed identical replay;
- same key with changed payload (expected rejection);
- concurrent same-key calls.

Record server version, fixture cardinalities, warm-up count, sample count, p50/p95, and query plans/BUFFERS for the validation reads and idempotency lookup. Keep setup/teardown transactional where possible and verify no external connection target.

## Results
No PostgreSQL benchmark was executed in this run. No p50/p95 or EXPLAIN result is available. No optimization is proposed.

## Next step
Recover and verify the QA486 runner provenance, then execute only after confirming the disposable database guard and matching SQL source.