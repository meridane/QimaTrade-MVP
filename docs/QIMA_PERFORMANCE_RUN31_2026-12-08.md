# QIMA PERFORMANCE — QA486 benchmark closeout
Date: 2026-12-08 (KST)
Repository: meridane/QimaTrade-MVP
Mission branch: work/qima-performance-baseline-20261127-0441
Reference PR #26 HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2

## Evidence

The current PERFORMANCE mission branch already contains the QA486 disposable benchmark:
- tests/sql/benchmark-create-offer-idempotency-lookup.sql
- tests/sql/run-create-offer-idempotency-benchmark.sh

The benchmark was executed by QIMA CI run 2524 (run ID 46953017960), on PostgreSQL 16.16 and 17.6. Both PostgreSQL jobs completed SUCCESS. The corresponding CodeQL run 2445 (46953017985) completed SUCCESS.

Each engine tested 1,000, 10,000 and 100,000 rows, with 100 tenants sharing each key and exactly one tenant-scoped match. Each size used 200 measured EXPLAIN (ANALYZE, BUFFERS) samples after five warm-up executions. All six samples reported the expected one-row composite Index Scan and plan_guard=PASS.

## Observed disposable-fixture measurements

All times are milliseconds. These are measurements from the GitHub-hosted CI containers on 2026-12-02, not application or Production latency.

| PostgreSQL | Rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 |
|---|---:|---:|---:|---:|---:|
| 16.16 | 1,000 | 0.0060 | 0.0080 | 0.0110 | 0.0130 |
| 16.16 | 10,000 | 0.0060 | 0.0070 | 0.0120 | 0.0130 |
| 16.16 | 100,000 | 0.0070 | 0.0080 | 0.0110 | 0.0130 |
| 17.6 | 1,000 | 0.0120 | 0.0150 | 0.0220 | 0.0250 |
| 17.6 | 10,000 | 0.0130 | 0.0140 | 0.0230 | 0.0250 |
| 17.6 | 100,000 | 0.0140 | 0.0151 | 0.0220 | 0.0241 |

Environment recorded by the benchmark:
- block_size=8192
- shared_buffers=128MB
- work_mem=4MB
- effective_cache_size=4GB
- random_page_cost=4
- seq_page_cost=1
- effective_io_concurrency=1
- jit=on
- track_io_timing=off

## Interpretation and limits

1. The fixture demonstrates that the tested tenant/key lookup retains a one-row composite index scan at all three fixture sizes on both PostgreSQL versions.
2. The table is TEMP and the composite unique index is created by the benchmark fixture itself. This does not establish the live schema's index definition or index health.
3. The query is a SELECT ... FOR UPDATE repeatedly executed by one transaction/session. It does not measure lock contention, concurrent winner/loser behavior, network latency, RPC overhead, connection pooling, Supabase behavior, or end-to-end CREATE_OFFER latency.
4. The measurements are extremely small and environment-sensitive. Do not compare PostgreSQL 16 and 17 values as a product performance regression without repeated controlled runs on equivalent hardware and cache conditions.
5. No optimization is justified by this result alone. The next valid performance step is an isolated multi-session contention benchmark against the same disposable fixture, recording wait time and throughput separately from single-session lookup latency.

## Validation and safety

- QIMA CI #2524: SUCCESS; PostgreSQL 16.16 benchmark step SUCCESS; PostgreSQL 17.6 benchmark step SUCCESS; TypeScript/audit/build/browser job SUCCESS.
- CodeQL #2445: SUCCESS.
- The benchmark transaction ends with ROLLBACK and the runner accepts only loopback PostgreSQL at port 5432 with database qima_test.
- This is disposable-fixture evidence only. No Supabase Production data/schema, migration, secret, grant, RLS policy, Production deployment, merge, force-push, or protection-rule change was performed.
- This documentation-only closeout does not trigger the repository's docs/**-ignored CI paths. No new test execution is claimed for this commit.


## Follow-up verification — QIMA CI #2590 (2026-12-08)

A later execution of the existing benchmark was inspected directly in the PostgreSQL job logs for QIMA CI run [#2590](https://github.com/meridane/QimaTrade-MVP/actions/runs/47983046024). This is an additional disposable-fixture sample, not a replacement for the 2026-12-02 baseline above.

| PostgreSQL | Rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 |
|---|---:|---:|---:|---:|---:|
| 16.16 | 1,000 | 0.0070 | 0.0080 | 0.0130 | 0.0160 |
| 16.16 | 10,000 | 0.0070 | 0.0070 | 0.0140 | 0.0160 |
| 16.16 | 100,000 | 0.0070 | 0.0090 | 0.0130 | 0.0160 |
| 17.6 | 1,000 | 0.0050 | 0.0060 | 0.0090 | 0.0100 |
| 17.6 | 10,000 | 0.0050 | 0.0050 | 0.0090 | 0.0100 |
| 17.6 | 100,000 | 0.0050 | 0.0060 | 0.0090 | 0.0100 |

For every size/version pair, the log reports 200 measured samples, 100 tenants sharing each key, exactly one tenant-scoped match, the expected composite Index Scan, and plan_guard=PASS. The runner completed successfully on both PostgreSQL jobs.

The CI job uses a local PostgreSQL service container and the benchmark runner's loopback-only qima_test guard. The SQL creates a TEMP table and ends with ROLLBACK. This confirms the benchmark ran against disposable CI PostgreSQL, not Supabase Production.

**Interpretation:** the new sample is consistent with the earlier observation that this synthetic tenant/key lookup remains an indexed one-row scan from 1,000 through 100,000 fixture rows. Small timing differences between runs/versions are environment-sensitive and are not evidence of a product regression or optimization opportunity.

**Remaining gap:** QA486 is single-session. It does not measure simultaneous lock wait, winner/loser contention, RPC/network overhead, or end-to-end CREATE_OFFER latency. A multi-session benchmark remains the next performance task. No optimization is justified by these measurements alone.

QIMA CI #2590 and CodeQL #2507 both completed SUCCESS. The two prepared-transaction failure-injection jobs in the CI run have expected FAILURE conclusions, each covered by a successful assertion job; the skipped-result harness is intentionally SKIPPED and separately asserted. This documentation append does not claim a new CI run for the documentation commit.
