# QIMA PERFORMANCE — Run 29 (2026-12-02)

## Scope and provenance

Close QIMA CI #2470 and record its exact AST-detector and PostgreSQL QA486 measurements. This is documentation-only; no optimization or business-contract change is proposed.

- Repository: `meridane/QimaTrade-MVP`
- PERFORMANCE branch: `work/qima-performance-baseline-20261127-0441`
- Previous documentation HEAD: `84f01940ac5325adf680121f91f0253520b0b4cf`
- PR #26 source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Initial PR and canonical-register read

PR #26 was re-read: OPEN / DRAFT / not merged, mergeable=true, 2,570 commits ahead / 0 behind main, 312 changed files. Latest five commits: `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, `8108adac`.

The canonical register blob `62402d582cf9f60b229b5214745d62507448fed7` was read in full: 2,979,982 characters / 15,930 lines; latest historical entry QA484 (2026-11-27). No canonical-register content was changed.

## CI validation — QIMA CI #2470

[QIMA CI #2470](https://github.com/meridane/QimaTrade-MVP/actions/runs/46721601572) completed **SUCCESS** on HEAD `84f01940ac5325adf680121f91f0253520b0b4cf`.

- Verify: SUCCESS, 441/441 Playwright tests passed.
- TypeScript, npm audit, Next.js production build and Chromium: SUCCESS.
- PostgreSQL 16 CREATE_OFFER integration: SUCCESS.
- PostgreSQL 17.6 CREATE_OFFER compatibility: SUCCESS.
- CodeQL [#2392](https://github.com/meridane/QimaTrade-MVP/actions/runs/46721601662): SUCCESS.
- Vercel Preview: SUCCESS.

The prepared-transaction setup/cleanup failure-injection jobs have expected FAILURE conclusions; their assertion jobs are SUCCESS. The skipped-result harness is SKIPPED by design and its assertion passed. No unexpected failing job remains.

## Repeat TypeScript AST detector sample

The Verify job recorded three measurements, with 3 warm-ups and 20 measured samples per fixture:

| Callbacks | Source chars | AST nodes | Parse p50 / p95 ms | Detector p50 / p95 ms |
|---:|---:|---:|---:|---:|
| 8 | 700 | 150 | 0.392 / 0.571 | 0.234 / 0.302 |
| 24 | 1,934 | 422 | 0.590 / 0.829 | 0.622 / 0.732 |
| 48 | 3,794 | 830 | 0.774 / 0.926 | 1.114 / 1.439 |

These are hosted-runner measurements for a synthetic source-level regression detector. They are not application runtime or API latency measurements.

## QA486 PostgreSQL idempotency lookup

Each database job used 5 warm-ups and 200 measured samples per data size. Both versions reported the expected composite index scan, exactly one tenant/key row, zero shared-buffer hits/reads, zero local reads, and four or five local-buffer hits.

Common environment: block size 8192; shared_buffers 128MB; work_mem 4MB; effective_cache_size 4GB; random_page_cost 4; seq_page_cost 1; effective_io_concurrency 1; JIT on; track_io_timing off.

### PostgreSQL 16.16

| Rows | Execution p50 / p95 ms | Planning p50 / p95 ms | Index / actual rows | Local hits |
|---:|---:|---:|---|---:|
| 1,000 | 0.0070 / 0.0141 | 0.0130 / 0.0260 | composite index / 1 | 4 |
| 10,000 | 0.0070 / 0.0090 | 0.0140 / 0.0160 | composite index / 1 | 4 |
| 100,000 | 0.0080 / 0.0090 | 0.0130 / 0.0150 | composite index / 1 | 5 |

### PostgreSQL 17.6

| Rows | Execution p50 / p95 ms | Planning p50 / p95 ms | Index / actual rows | Local hits |
|---:|---:|---:|---|---:|
| 1,000 | 0.0060 / 0.0080 | 0.0130 / 0.0150 | composite index / 1 | 4 |
| 10,000 | 0.0070 / 0.0080 | 0.0140 / 0.0160 | composite index / 1 | 4 |
| 100,000 | 0.0080 / 0.0141 | 0.0130 / 0.0270 | composite index / 1 | 5 |

The exact index is `qima_idempotency_bench_tenant_key`; all six plan guards passed.

## Interpretation and limits

The #2470 PostgreSQL timings differ from the earlier QA486 sample, while the AST detector shows the same hosted-runner variability observed in #2417. Keep runs separate; do not average sub-millisecond values into a trend or infer an application regression.

The fixture validates the synthetic tenant/key query shape only. Real PostgREST/API p50/p95/p99, N+1 behavior under live request paths, CPU, memory and allocation profiles remain unmeasured because an authorized staging environment and disposable test identity are unavailable.

No optimization is justified by these results. Next step: obtain explicitly authorized non-production staging access, then establish route-level and per-query baselines with fixed tenant, payload, region, concurrency and warm-up.

## Safety

No application query, index, SQL migration, Supabase Production data/schema, secret, grant, RLS policy or persistent configuration was changed. No Production deployment, PR merge, force-push or branch-protection change was performed.
