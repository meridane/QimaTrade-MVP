# PERFORMANCE checkpoint — 2026-12-07 12:05 KST

## Baseline
PR #26 HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
Integration runner inspected: tests/sql/run-create-offer-integration.sh (blob 8b9f5d09ee43a28a3a75b453656f44e12d961099).

## Existing evidence
- QA428 coordinates two same-tenant/key requests with different prices and verifies one lock holder plus one waiter, successful winner, IDEMPOTENCY_KEY_REUSE for the loser and no duplicate persistence.
- QA429 coordinates identical same-key requests and verifies identical successful results and one persisted idempotency row, execution, offer and event.
- These are concurrency correctness tests, not latency benchmarks.

## Benchmark design
Use only the disposable qima_test database accepted by the runner (localhost:5432). Do not point it at Supabase or a shared environment.

For each workload (initial create, exact replay, changed-payload rejection, identical concurrent pair, conflicting concurrent pair):
- warm up separately;
- capture at least 200 measured observations, repeat the run three times;
- record client wall time and server-side duration where available;
- report p50/p95/p99, throughput, errors and sample count;
- record PostgreSQL version, fixture size, connection count and runner revision;
- separate fixture setup/cleanup from measured RPC time.

Do not infer N+1, buffer pressure or lock contention cost from functional assertions alone. Use EXPLAIN (ANALYZE, BUFFERS) only on safe read-only SELECT plans or disposable fixtures; never explain mutating statements with ANALYZE against shared data.

## Validation
- Existing QA428/QA429 runner source inspected.
- No timing measurements were collected in this checkpoint.
- No optimization proposed or applied.
