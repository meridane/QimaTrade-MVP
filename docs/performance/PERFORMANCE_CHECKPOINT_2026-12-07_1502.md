# PERFORMANCE checkpoint — 2026-12-07 15:02 KST

Base reviewed: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Workload boundaries from the inspected RPC

The wrapper performs authentication, membership/profile checks, Product Master and Demand lookups, published Action Definition lookup, JSONB request hashing, transaction-scoped advisory locking, idempotency row lookup with `FOR UPDATE`, downstream offer creation, and execution/idempotency/event writes.

These are candidate profiling stages, not evidence that any stage is currently slow.

## Baseline required before optimization

Measure separately:
1. First successful create.
2. Exact completed replay.
3. Same key with changed business payload.
4. Concurrent identical requests.
5. Concurrent conflicting requests.

Record database/server duration, end-to-end duration, p50/p95/p99, throughput, errors, lock wait, and query plans/buffers where safely available. Use a disposable database with the repository's actual migrations and synthetic fixtures. Keep concurrency tests separate from latency runs if their fixtures deliberately add sleeps or coordination delays.

## Current evidence

The repository's CI workflow reports functional PostgreSQL integration checks; those are not a benchmark. No timing samples, query plans, buffer counts, or allocation profiles were collected in this run.

## Validation and next step

Documentation-only change. No optimization or business-contract change was made. Next, establish a repeatable disposable PostgreSQL baseline and preserve raw measurements before proposing any index or query change.
