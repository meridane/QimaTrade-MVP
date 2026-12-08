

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
