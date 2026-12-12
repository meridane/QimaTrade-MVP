# RUN14 — CREATE_OFFER request-path profiling plan

Reference snapshot: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Reviewed source: `app/api/actions/create-offer/route.ts`

## Source-level call sequence

1. Supabase Auth `getUser(token)`.
2. Profile lookup by `auth_user_id`.
3. Membership lookup by `user_id`.
4. Local normalization, filtering, and tenant deduplication.
5. Universal Action Runtime: action-definition RPC, then CREATE_OFFER execution RPC.

This is a serial dependency chain. The membership lookup currently retrieves all matching tenant rows and performs filtering/deduplication in application memory.

## Hypotheses — not measured findings

- Auth/profile/membership round trips may dominate low-load latency.
- Large membership cardinality may increase response bytes and local allocations.
- Runtime definition and execution RPCs add sequential network latency.
- Advisory-lock contention may dominate same-key concurrent requests.

No N+1 defect or performance regression is confirmed from source inspection alone.

## Reproducible benchmark gate

Use disposable PostgreSQL and a synthetic HTTP/Auth harness. Record warm-up, dataset cardinalities, PostgreSQL version, concurrency, request count, error rate, TPS, p50/p95/p99, query plans, buffers, CPU, and lock waits. Compare unique-key and same-key workloads. Repeat each run and retain raw output.

Do not optimize or alter contracts until measurements identify a bottleneck. No Production load test was run.