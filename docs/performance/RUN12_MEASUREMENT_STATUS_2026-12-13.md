# PERFORMANCE — measurement status (2026-12-13)

## Verified in this run
- Reference SHA: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Its CI run #2036 passed the PostgreSQL integration and compatibility jobs.
- No benchmark artifact, TPS sample, latency distribution, lock-wait profile, CPU profile, or buffer profile was produced in this run.

## Measurement gate
Do not infer performance from a successful functional CI run. Before any optimization, run a disposable PostgreSQL benchmark with fixed dataset, warm-up, repeated samples, concurrency levels, identical-key and distinct-key workloads, and record TPS plus p50/p95/p99 and lock waits. Keep PostgreSQL version and runner resources constant across comparisons.

No query, index, contract, migration, or application code was changed. No Production database was used.