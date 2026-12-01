# QIMA PERFORMANCE — Run 28 (2026-12-02)

## Scope and provenance

Record the exact reproducible measurements from the latest completed PERFORMANCE validation, QIMA CI #2417. This is a documentation-only closeout; no optimization or business-contract change is proposed.

- Repository: `meridane/QimaTrade-MVP`
- PR #26 source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- PERFORMANCE branch: `work/qima-performance-baseline-20261127-0441`
- PERFORMANCE PR #31 code/test commit validated by CI: `c3821b90df9f6f510342c4fae35e634b1a227b04`
- Current branch documentation HEAD before this entry: `e3cbbb78a037c50b4e4d768f691bd7db184c774e`

## CI validation

QIMA CI [#2417](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570104916) completed SUCCESS:

- Verify: SUCCESS; 441/441 Playwright tests passed (36.4 s).
- TypeScript, npm audit, Next.js production build, Chromium and browser tests: SUCCESS.
- PostgreSQL 16 CREATE_OFFER integration: SUCCESS.
- PostgreSQL 17.6 compatibility: SUCCESS.
- CodeQL [#2339](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570105328): SUCCESS.
- Vercel Preview for the code commit: SUCCESS.

The setup-failure and cleanup-failure prepared-transaction jobs report their injected FAILURE outcomes by design; their separate assertion jobs passed. The skipped-result harness is SKIPPED as designed and its assertion passed.

## Synthetic TypeScript AST detector baseline

The Verify log contains three `[QIMA_AST_BASELINE]` measurements. Each source size used 3 warm-up passes and 20 measured samples. Parse and detector time were measured separately.

| Callbacks | Source chars | AST nodes | Parse p50 / p95 ms | Detector p50 / p95 ms |
|---:|---:|---:|---:|---:|
| 8 | 700 | 150 | 0.304 / 0.508 | 0.201 / 0.232 |
| 24 | 1,934 | 422 | 0.472 / 0.687 | 0.515 / 0.582 |
| 48 | 3,794 | 830 | 0.593 / 0.747 | 1.064 / 1.161 |

These values characterize the source-level N+1 regression detector, not application runtime, API latency, database latency, or user-facing performance. They are hosted-runner measurements and should be treated as a reproducible reference sample, not a portable performance guarantee.

## QA486 synthetic PostgreSQL idempotency lookup

The PostgreSQL job logs were inspected directly.

Common environment on both versions:

- block size: 8192 bytes
- shared_buffers: 128 MB
- work_mem: 4 MB
- effective_cache_size: 4 GB
- random_page_cost: 4
- seq_page_cost: 1
- effective_io_concurrency: 1
- JIT: on
- track_io_timing: off
- 200 measured samples per size
- 100 tenants share each generated key; one row is expected for each tenant/key pair

### PostgreSQL 16.16

| Rows | Execution p50 / p95 ms | Planning p50 / p95 ms | Scan / index | Local buffer hits |
|---:|---:|---:|---|---:|
| 1,000 | 0.0030 / 0.0030 | 0.0070 / 0.0070 | Index Scan / `qima_idempotency_bench_tenant_key` | 4 |
| 10,000 | 0.0070 / 0.0090 | 0.0130 / 0.0170 | Index Scan / `qima_idempotency_bench_tenant_key` | 4 |
| 100,000 | 0.0040 / 0.0040 | 0.0070 / 0.0070 | Index Scan / `qima_idempotency_bench_tenant_key` | 5 |

All three plans returned exactly one row. Shared buffer hits and reads were zero; local reads were zero. The plan guard passed for all sizes.

### PostgreSQL 17.6

| Rows | Execution p50 / p95 ms | Planning p50 / p95 ms | Scan / index | Local buffer hits |
|---:|---:|---:|---|---:|
| 1,000 | 0.0130 / 0.0221 | 0.0220 / 0.0311 | Index Scan / `qima_idempotency_bench_tenant_key` | 4 |
| 10,000 | 0.0130 / 0.0150 | 0.0230 / 0.0260 | Index Scan / `qima_idempotency_bench_tenant_key` | 4 |
| 100,000 | 0.0140 / 0.0170 | 0.0230 / 0.0291 | Index Scan / `qima_idempotency_bench_tenant_key` | 5 |

All three plans returned exactly one row. Shared buffer hits and reads were zero; local reads were zero. The plan guard passed for all sizes.

The PostgreSQL 17.6 timings differ from the earlier QA486 sample. Keep each CI run's measurements separate: hosted runner scheduling, cache state and measurement noise can affect sub-millisecond values. Do not combine these numbers into a single trend or infer an application performance regression from them.

## Interpretation

- The source-level detector has a recorded 8/24/48 callback baseline after callback-declaration indexing.
- Both PostgreSQL versions used the expected tenant/key composite index for all three synthetic data sizes.
- The fixture confirms one-row lookup behavior in the disposable benchmark table. It does not prove real production query plans or data distribution.
- No query, index, application code, SQL migration, or business contract was changed in this run.
- Real API/PostgREST p50/p95/p99, allocations, CPU, memory, N+1 behavior under real requests and end-user timings remain unmeasured because an authorized staging environment and disposable test identity are not available.

## Next step

Obtain an explicitly authorized non-production staging environment and disposable identity. Then measure route-level and per-query timings with fixed payloads, tenant, region, warm-up and concurrency before proposing any runtime optimization.

## Safety

No Supabase Production data/schema, migration, secret, grant, RLS policy or persistent configuration was changed. No Production deployment, PR merge, force-push or branch-protection change was performed.


## Repeat AST detector sample — QIMA CI #2470

A second Verify execution on the same PERFORMANCE branch ran the unchanged synthetic detector after the documentation-only Run28 commit. Verify completed SUCCESS with 441/441 Playwright tests (38.9 s). The full QIMA CI #2470 remains IN PROGRESS because the PostgreSQL 16 and 17.6 jobs are still running; CodeQL #2392 is also IN PROGRESS at this checkpoint.

The second run used the same 3 warm-ups and 20 measured samples:

| Callbacks | Source chars | AST nodes | Parse p50 / p95 ms | Detector p50 / p95 ms |
|---:|---:|---:|---:|---:|
| 8 | 700 | 150 | 0.461 / 0.677 | 0.249 / 0.372 |
| 24 | 1,934 | 422 | 0.697 / 1.076 | 0.840 / 1.006 |
| 48 | 3,794 | 830 | 0.936 / 1.182 | 1.008 / 1.983 |

Compare these with the first Run28 sample from CI #2417:

- 8 callbacks detector p50/p95: 0.201 / 0.232 ms.
- 24 callbacks detector p50/p95: 0.515 / 0.582 ms.
- 48 callbacks detector p50/p95: 1.064 / 1.161 ms.

The repeat run is slower for the 8- and 24-callback fixtures and has a substantially wider 48-callback p95. This demonstrates hosted-runner and sub-millisecond measurement variability; it does not support a monotonic performance trend or a new optimization. Keep the samples separate and do not average them into an application-latency claim.

Evidence: [QIMA CI #2470](https://github.com/meridane/QimaTrade-MVP/actions/runs/46720989818), Verify job 142906050830. The repeat sample is documentation-only evidence; PostgreSQL benchmark results for #2470 are not yet available at this checkpoint.
