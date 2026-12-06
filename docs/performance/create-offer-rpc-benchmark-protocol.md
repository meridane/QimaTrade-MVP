# CREATE_OFFER full-RPC benchmark protocol

## Preconditions
Use a disposable PostgreSQL 16 and 17.6 database populated from the repository's
applicable migrations. Never benchmark against Production. Record server version,
CPU, memory, storage, connection count, migration revision, fixture cardinalities,
and relevant planner settings.

## Workloads
A. First successful creation with a fresh tenant/key.
B. Exact completed replay with the same tenant/key/payload.
C. Same tenant/key with a changed payload (expected rejection).
D. Concurrent identical calls sharing one tenant/key.
E. Concurrent differing payloads sharing one tenant/key.

## Method
- Warm up each workload separately; then collect at least 200 measured samples.
- Randomize workload order and report sample count and failures.
- Report p50, p95, p99, min/max and error rate; separate client round-trip from
  server execution time.
- Capture EXPLAIN (ANALYZE, BUFFERS, WAL, SETTINGS) for safe read-only subqueries.
  Do not EXPLAIN ANALYZE a mutating RPC unless the entire run is enclosed in a
  disposable transaction and conclusively rolled back.
- Capture lock waits and transaction duration for concurrency workloads.
- Record row counts before/after and prove only expected fixture changes occurred.

## Interpretation
Do not extrapolate an indexed idempotency lookup benchmark to full RPC latency.
Do not optimize or change the RPC contract until a repeatable bottleneck is measured.
No benchmark results are claimed by this protocol document.
