# PERFORMANCE checkpoint — 2026-12-06 19:42 KST

Base reviewed: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Static path profile
The migration performs membership, profile/provider, numeric/currency, active Product Master, Demand existence, and published action-definition checks before advisory locking and the tenant/key idempotency lookup. New requests then insert execution/idempotency rows, call `create_offer_v1`, update both records and insert an event. A completed replay avoids those writes but still pays the preceding validation reads and lock/lookup.

## Reproducible measurement plan
Use only a fresh loopback `qima_test` database accepted by `tests/sql/run-create-offer-integration.sh`. Compare separately:
1. First successful create.
2. Identical completed replay.
3. Same-key changed-payload rejection.

For each PostgreSQL 16 and 17.6 run, record server version, fixture seed, warmups, sample count, p50/p95, raw timings, and EXPLAIN (ANALYZE, BUFFERS) for relevant reads. Keep fixture transactions disposable and rollback/tear down. Do not infer latency from GitHub job duration.

## Results
No benchmark was executed; p50/p95 and query plans remain unknown. No optimization proposed or applied. This is a measurement plan, not a performance finding.

## Next step
Locate/validate the existing QA486 harness and execute against fresh local disposable PostgreSQL 16/17.6 services before considering any query or lock-order change.
