# QimaTrade — PERFORMANCE Run16: temporary-table local buffer metrics

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31)
- Parent investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-performance-baseline-20261127-0441`
- SQL benchmark commit: `48b6c1f4c5486961678f17bff13c4f65c2599853`
- Static-test commit: `046c30c5e074ac7926a76e84d29054843b91fe31`

## Change

The disposable benchmark uses a temporary table. Its existing shared-buffer-only output was incomplete for this relation type because temporary-table pages are accounted for as local buffers.

The benchmark now records `Local Hit Blocks` and `Local Read Blocks` alongside shared hits/reads, and the static query-budget test requires both metrics to remain reported. No application query, index, or business contract was changed.

## Validation

- Prior tenant-scoped benchmark: [CI #2318](https://github.com/meridane/QimaTrade-MVP/actions/runs/46244954826) passed 439 Playwright tests, the query-budget check, PostgreSQL 16 and 17.6, TypeScript, npm audit, build, CodeQL, and Vercel.
- New validation: [CI #2323](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252830062) browser job: SUCCESS, **439 Playwright passed in 37.4 seconds**. The benchmark step (step 8) completed successfully on PostgreSQL 16 and 17.6. PostgreSQL 16's full job has completed successfully, including write-privilege, RLS, wrapper-owner, explicit RPC ACL, and legacy migration/participant checks. PostgreSQL 17.6 remains in full runner write-privilege characterization (step 27); its remaining checks and benchmark log extraction are pending.

### PostgreSQL 16 local-buffer measurements

The job log confirms the temporary-table lookup uses local buffers, which the previous shared-only output omitted.

| Rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 | Local hits | Local reads |
|---:|---:|---:|---:|---:|---:|---:|
| 1,000 | 0.0050 ms | 0.0076 ms | 0.0090 ms | 0.0110 ms | 4 | 0 |
| 10,000 | 0.0060 ms | 0.0070 ms | 0.0100 ms | 0.0126 ms | 4 | 0 |
| 100,000 | 0.0080 ms | 0.0264 ms | 0.0120 ms | 0.0255 ms | 5 | 0 |

All three PostgreSQL 16 profiles used `Index Scan` on `qima_idempotency_bench_tenant_key`, returned one row, and reported zero shared hits/reads. The nonzero local hits confirm why local-buffer metrics are necessary for this temporary-table benchmark.
- Current PR-head documentation commit `b6e09d033400e0d8394e4bd05b19e4cfa0486a83` triggered [CI #2328](https://github.com/meridane/QimaTrade-MVP/actions/runs/46253008353), pending with no jobs published at the latest poll.
- CodeQL #2246 and #2251: SUCCESS.
- Vercel Preview on the current PR head: FAILURE due provider `build-rate-limit`; this is an external Preview quota status, not a PostgreSQL benchmark failure.

## Interpretation

No new performance numbers are claimed until CI #2323 finishes and the actual local-buffer values are retrieved from both PostgreSQL job logs. The previous QA487 measurements remain synthetic disposable-runner measurements, not Supabase Production latency.

## Next step

Confirm the local-buffer fields are emitted on PostgreSQL 16 and 17.6, record their values and plan shape, then close Run16 without optimizing SQL absent real measurements.
