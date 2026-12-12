# RUN15 — CREATE_OFFER query profiling plan

Date: 2026-12-13 (KST)  
Baseline: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source observation

In `app/api/actions/create-offer/route.ts`, the route performs Auth user resolution, then a profile lookup, then a membership lookup before dispatching the universal action runtime. The source currently awaits these dependent steps in sequence. The memberships query selects tenant IDs for the authenticated user; the returned rows are subsequently normalized/deduplicated in application code.

This is a profiling candidate only. No N+1, latency regression, or resource bottleneck is established by source inspection.

## Reproducible benchmark design

Use a disposable PostgreSQL environment with fixed PostgreSQL version, schema snapshot, data cardinality, connection pool, warm-up and duration. Keep HTTP/Auth timing separate from SQL timing.

Scenarios:

1. Sequential unique idempotency keys (baseline throughput).
2. Concurrent identical keys (lock/replay contention).
3. Concurrent distinct keys (parallel throughput).
4. Membership cardinality sweep (e.g. 1, 10, 100, 1,000 rows) to measure lookup and application normalization cost.

Capture:

- requests/second and successful operations/second;
- p50/p95/p99 end-to-end latency;
- per-query duration and rows returned;
- lock wait duration and blocked sessions;
- PostgreSQL buffers, CPU and connection utilization;
- error/replay counts.

Run each scenario repeatedly and report median plus run-to-run spread. Do not optimize or change the business contract until a reproducible bottleneck is measured.

## Status

No benchmark was run and no performance number is claimed. No query, index, RPC, or application code was changed.

## Safety

All future measurements must use disposable data/environment. Production data and configuration are out of scope.
