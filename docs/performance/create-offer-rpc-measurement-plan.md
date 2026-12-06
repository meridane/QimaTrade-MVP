# CREATE_OFFER RPC measurement plan

## Scope

Measure the full `execute_create_offer_v1` call in an isolated disposable
PostgreSQL environment built from the repository migrations. Do not infer RPC
latency from the isolated idempotency-index benchmark.

## Workloads

1. First successful creation with a fresh tenant/key.
2. Exact replay of a completed request.
3. Same tenant/key with one payload field changed.
4. Concurrent exact requests sharing one tenant/key.
5. Concurrent conflicting requests sharing one tenant/key.

Use deterministic synthetic fixtures and clean up with transaction rollback.
Do not reuse a key across workload repetitions.

## Protocol

- Record PostgreSQL version, schema/migration revision, fixture cardinalities,
  relevant indexes, configuration, client/driver version and hardware.
- Warm up each workload separately; then collect at least 200 measured calls
  per scenario, unless a concurrency scenario is explicitly reported by
  transaction count rather than per-call latency.
- Keep client-side elapsed time separate from server execution time.
- Capture p50, p95, p99, throughput, error counts and lock-wait observations.
- For representative non-concurrent calls, collect
  `EXPLAIN (ANALYZE, BUFFERS, WAL, SETTINGS, FORMAT JSON)` where the test
  harness safely supports it.
- Preserve raw machine-readable samples and the exact command/environment
  needed to reproduce the run.

## Interpretation safeguards

- Compare PostgreSQL 16 and 17.6 independently.
- Separate first-write, exact-replay and rejected-replay paths.
- Do not compare measurements from different hardware/configurations as if
  they were controlled.
- Do not optimize or change RPC contracts until a repeatable bottleneck is
  identified and its impact is measured.

## Status

Protocol only. No benchmark was run in this checkpoint and no optimization was
made.
