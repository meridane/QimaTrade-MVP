# PERFORMANCE review — 2026-12-07 10:28 KST

## Verified execution boundary
The PR runner `tests/sql/run-create-offer-integration.sh` requires DATABASE_URL to match a loopback `qima_test` database on port 5432 and refuses before connecting otherwise. It applies fixture DDL/migrations and writes synthetic rows; it is not read-only and must never target Production or shared staging.

## Measurement plan
Reset a separate disposable database to the same migration/fixture state for each scenario:
1. Initial CREATE_OFFER (exclude warm-up).
2. Exact replay.
3. Same key with changed payload.
4. Concurrent identical requests.
5. Concurrent conflicting requests.

Record database version, resource limits, pool size, concurrency, warm-up/sample counts, p50/p95/p99, throughput, errors, server/client duration, and lock waits. Separate fixture/setup time from RPC latency. Use EXPLAIN (ANALYZE, BUFFERS) only for safe read-only query plans or disposable copies.

Run at least 200 measured calls per scenario and repeat the complete suite three times. Preserve raw samples and variance.

## Evidence
No benchmark was run in this execution. CI functional success is not a latency measurement. No optimization is justified without reproducible end-to-end measurements.
