# PERFORMANCE checkpoint — 2026-12-07 03:42 KST

Base reviewed: `61002cb21aaa738a7f018794ab84bff41a2c6eb2` (branch compare identical).

## Measurement boundary
The previous QA486 index lookup benchmark is not a measurement of the full CREATE_OFFER RPC. The inspected RPC performs membership/profile/dependency/action-definition reads, request hashing, advisory locking, idempotency lookup, and (on first execution) multiple writes plus event persistence.

## Reproducible protocol required
Use disposable PostgreSQL 16 and 17.6 databases and synthetic fixtures only. Record exact server version, schema/index DDL, dataset cardinalities, warm-up count, sample count, concurrency, transaction boundaries and raw output. Measure separately:
1. first successful CREATE_OFFER;
2. exact completed replay;
3. same key with changed payload (expected rejection);
4. concurrent identical requests;
5. concurrent changed-payload requests.

Capture p50/p95 end-to-end client latency, server execution/planning time where meaningful, EXPLAIN (ANALYZE, BUFFERS) for identified statements, and lock wait observations. Separate fixture setup and cleanup from timed samples.

## Current status
No full-RPC benchmark or new measurements were executed in this run. No optimization is justified. Prior index-only measurements must not be extrapolated to full RPC latency.
