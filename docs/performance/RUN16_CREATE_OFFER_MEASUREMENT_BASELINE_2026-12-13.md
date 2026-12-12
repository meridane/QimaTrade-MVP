# RUN16 — CREATE_OFFER performance baseline plan

Date: 2026-12-13  
Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source reviewed

- `app/api/actions/create-offer/route.ts`
- `lib/actions/runtime.ts`

The route performs sequential Auth, profile, and membership requests before invoking the universal action runtime. The runtime then looks up the action definition and calls `execute_create_offer_v1`. This is a sequential request path, but source inspection alone does not establish a latency bottleneck.

Membership lookup selects tenant IDs for the authenticated user and deduplicates/validates them in application memory. This is a measurement candidate only; no N+1 pattern or excessive row count has been demonstrated.

## Reproducible experiment

Use a disposable PostgreSQL environment and fixed seed sizes. Record PostgreSQL version, row counts, concurrency, warm-up, repetitions, client location and hardware.

Scenarios:
1. sequential unique idempotency keys;
2. concurrent requests sharing one tenant/key and identical payload;
3. concurrent requests sharing one tenant/key with one changed payload;
4. concurrent requests using distinct keys;
5. increasing membership cardinalities to isolate the membership-read path.

Capture TPS, p50/p95/p99 end-to-end latency, per-stage latency, lock wait, CPU, shared-buffer reads/hits, rows returned and error/replay rates. Preserve raw samples and exact commands.

Run PostgreSQL 16 and 17.6 separately. Do not compare runs with different fixture sizes or concurrency settings.

## Current result

No benchmark was run and no latency or resource figure is claimed. No query plan or allocation profile was collected. No optimization is justified yet.

## Safety

No Production database access, query, data change, migration, or deployment was performed. Do not use Production as a benchmark target.

## Next safe step

Provision an isolated disposable database and run the baseline unchanged before proposing any query, index, or contract modification.
