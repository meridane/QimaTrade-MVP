# QimaTrade — PERFORMANCE Run21: improve QA486 tail-sample stability

Date: 2026-11-30 (Asia/Seoul)

## Scope

- Main PR: [#26 CREATE_OFFER](https://github.com/meridane/QimaTrade-MVP/pull/26), HEAD 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
- Mission PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31).
- Branch: work/qima-performance-baseline-20261127-0441.
- Existing benchmark: tests/sql/benchmark-create-offer-idempotency-lookup.sql.
- Existing structural guard: tests/e2e/offer-context-query-budget.spec.ts.

## Measurement-method finding

The QA486 baseline used 30 measured samples per cardinality. With only 30 observations, the empirical 95th percentile is determined by roughly the top one or two observations, so it is a noisy tail estimate even when the loop is repeatable.

The benchmark is a disposable query-plan microbenchmark, not an application latency test. Increasing the sample count improves the stability of its descriptive p95 without changing application behavior.

## Changes published

- Commit a1e42999e79ceac174443237e87d45a5ab55cdec changes the measured loop from 30 to 200 samples for each of 1,000 / 10,000 / 100,000 rows and adds a SQL cardinality guard requiring exactly 200 execution-time and 200 planning-time observations before calculating percentiles.
- Commit 9352abe7512973c9277ec83fcc291539f1cf4c06 updates the TypeScript-AST structural test to require the 200-sample loop, the cardinality guards and the samples=200 output marker.

At 200 observations, the empirical 95th percentile has approximately ten observations in the upper five percent, which is more informative than the prior 30-sample tail. This remains a microbenchmark and does not establish service-level p95.

## Validation status at this checkpoint

- [QIMA CI #2367](https://github.com/meridane/QimaTrade-MVP/actions/runs/46319143964) for the latest code/test commit 9352abe7512973c9277ec83fcc291539f1cf4c06 is **PENDING**.
- [CodeQL run 46319143961](https://github.com/meridane/QimaTrade-MVP/actions/runs/46319143961) completed **SUCCESS**.
- Vercel Preview reports the provider build-rate-limit status for the latest code commit; this is not a GitHub Actions test result.
- The previous QA486 30-sample results remain the historical baseline. No 200-sample result is claimed until CI #2367's PostgreSQL 16 and 17.6 benchmark logs complete.

## Safety and scope

No application query, RPC, index, schema, migration, business contract, Supabase data, secret, grant or RLS policy was changed. The benchmark remains temporary-table-only and rolls back. No Production deployment or PR merge was performed.

## Next step

Wait for CI #2367, inspect both PostgreSQL logs for samples=200 and the cardinality guard, then record the new p50/p95 values separately from the old 30-sample baseline. Do not compare PostgreSQL versions as if runner scheduling and cache state were controlled.


## QA486 200-sample closeout — QIMA CI #2367 (2026-11-30 08:15 KST)

- GitHub Actions run [#2367](https://github.com/meridane/QimaTrade-MVP/actions/runs/46319143964) completed with overall **SUCCESS** for the PERFORMANCE PR event. The event identifies PR #31 head `256f9c0a234d1c6ed300be81e55f2b06d4cd9758` and code/test commit `9352abe7512973c9277ec83fcc291539f1cf4c06`.
- Verify job `141525007439` completed **SUCCESS** with **439 Playwright passed (36.6s)**. TypeScript, dependency audit, Next.js production build, Chromium and the isolated QIMA security-contract fixture passed.
- PostgreSQL 16 job `141525007483` and PostgreSQL 17.6 job `141525007518` both completed **SUCCESS**. CodeQL run [46319143961](https://github.com/meridane/QimaTrade-MVP/actions/runs/46319143961) completed **SUCCESS**.
- Both PostgreSQL logs contain exactly three QA486 result rows with `samples=200`, one for each cardinality. All six plans report `Index Scan`, index `qima_idempotency_bench_tenant_key`, `actual_rows=1`, `shared_reads=0`, `local_reads=0`, and `plan_guard=PASS`.

### Measured results — PostgreSQL 16.16

| Rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 |
|---:|---:|---:|---:|---:|
| 1,000 | 0.0050 ms | 0.0060 ms | 0.0080 ms | 0.0100 ms |
| 10,000 | 0.0050 ms | 0.0060 ms | 0.0090 ms | 0.0111 ms |
| 100,000 | 0.0060 ms | 0.0070 ms | 0.0090 ms | 0.0100 ms |

### Measured results — PostgreSQL 17.6

| Rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 |
|---:|---:|---:|---:|---:|
| 1,000 | 0.0120 ms | 0.0170 ms | 0.0200 ms | 0.0300 ms |
| 10,000 | 0.0070 ms | 0.0090 ms | 0.0140 ms | 0.0160 ms |
| 100,000 | 0.0080 ms | 0.0090 ms | 0.0130 ms | 0.0150 ms |

- The benchmark transaction ends with ROLLBACK. The results characterize a temporary-table microbenchmark in GitHub Actions only. PostgreSQL version values are not treated as a controlled performance comparison because runner scheduling, cache state and environment noise are not controlled.
- Vercel Preview on the PERFORMANCE branch reports the provider's build-rate limit; this is separate from the successful GitHub Actions/CodeQL results.
- No application query, RPC, index, schema, migration, business contract, Supabase Production data, secret, grant or RLS policy was changed. No Production deployment or PR merge was performed.

## Interpretation and next step

The 200-sample method now has successful evidence on both PostgreSQL versions and a stable Index Scan plan across 1k/10k/100k synthetic rows. Keep these numbers as a new QA486 baseline, separate from the prior 30-sample baseline. Do not infer API latency or production capacity. The next performance task remains an authorized staging measurement of the application path (query count, p50/p95 request latency, and database timing) before proposing optimization.
