# QimaTrade PERFORMANCE review — 2026-12-07 12:41 KST

## Reference

PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
CI workflow: `.github/workflows/ci.yml`.

## What current CI establishes

The workflow runs extensive static contract checks and disposable PostgreSQL integration/concurrency suites on PostgreSQL 16 and 17.6. Existing tests cover tenant/key advisory locking, exact same-key replay, changed-payload rejection, and concurrent identical/conflicting requests.

The successful CI jobs establish functional assertions and compatibility. They do not publish a controlled latency distribution for the complete `execute_create_offer_v1` RPC.

## Benchmark design (not executed)

Measure separately:
1. Initial successful creation.
2. Exact completed replay.
3. Changed-payload rejection.
4. Concurrent identical requests.
5. Concurrent conflicting requests.

For each scenario record database/server version, fixture cardinality, warm-up, sample count, client elapsed time, server execution time, p50/p95/p99, throughput, errors, lock waits, and buffer/EXPLAIN evidence where safe. Keep the same disposable database and data shape across repeated runs; report cold and warm conditions separately.

Do not treat static shell contract checks or CI step counts as performance measurements. Do not optimize the lock/hash/query path until a repeatable baseline identifies a bottleneck.

## Status

- Functional concurrency coverage: present in the workflow and runtime suite.
- Full RPC latency benchmark: not found in the reviewed workflow excerpt; no benchmark executed here.
- Optimization: none.
- Blocker: controlled disposable benchmark execution and stable workload fixtures.
