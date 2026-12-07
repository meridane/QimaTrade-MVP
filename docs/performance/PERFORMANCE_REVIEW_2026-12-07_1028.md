# PERFORMANCE review — 2026-12-07 10:28 KST

## Verified execution boundary
The actual PR runner `tests/sql/run-create-offer-integration.sh` requires DATABASE_URL to match a loopback `qima_test` database on port 5432 and refuses before connection otherwise. It applies fixture DDL/migrations and writes synthetic rows; it is not a read-only benchmark and must never target Production or shared staging.

## Measurement plan
Use a separate disposable database reset to the same migration/fixture state before each scenario:
1. Initial CREATE_OFFER (warm-up excluded).
2. Exact replay.
3. Same key with changed payload.
4. Concurrent identical requests.
5. Concurrent conflicting requests.

Record database/server version, hardware/container limits, pool size, client concurrency, warm-up count, sample count, p50/p95/p99, throughput, errors, EXPLAIN (ANALYZE, BUFFERS) for safe SELECT paths, and lock-wait observations. Keep setup/fixture time separate from RPC latency.

At least 200 measured calls per scenario; repeat the full run at least three times. Report raw samples and variance, not only averages.

## Current evidence
No benchmark was run in this execution. CI success proves functional compatibility, not latency. No optimization is justified until reproducible end-to-end measurements identify a bottleneck.
