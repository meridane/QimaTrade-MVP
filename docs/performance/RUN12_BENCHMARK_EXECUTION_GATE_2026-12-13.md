# RUN12 — CREATE_OFFER benchmark execution gate

Date: 2026-12-13 (KST)  
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Required environment

Use a disposable PostgreSQL 16 and 17.6 database initialized from the repository's test fixtures. Do not connect the benchmark harness to Supabase Production or use production credentials/data.

## Workload matrix

- Sequential unique idempotency keys (baseline throughput).
- Concurrent requests sharing one key (lock contention/replay path).
- Concurrent requests using distinct keys (independent throughput).
- Controlled payload sizes, fixed client concurrency, warm-up and repeated measured windows.

## Reported measurements

Record raw samples and environment metadata; report TPS and p50/p95/p99 latency, lock wait time, CPU, shared-buffer hits/reads, and errors. Separate cold-start from warmed runs. Repeat each scenario enough times to show run-to-run variance. Compare PostgreSQL versions without changing SQL or business contracts.

## Optimization gate

No optimization until a reproducible baseline identifies a bottleneck and a before/after run demonstrates improvement without changing status, replay, authorization, or error contracts.

## Current status

Protocol only. No benchmark was executed in this run; no performance claim is made. Production was not accessed.
