# PERFORMANCE Run27 — indexed callback resolution and measured AST baseline

Date: 2026-12-01 (KST)

## Verified starting point

- PR #26 remains OPEN / DRAFT / not merged at HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- PERFORMANCE branch before this run: `47e987d9bb027c5b9ea2b5a25ecac48a360d9632`.
- Run26 baseline code commit `70c27d3aae801e217ef70e286352d8d1385dd2f7` completed QIMA CI #2412 **SUCCESS**: Verify **441 Playwright passed (36.4s)**, PostgreSQL 16 and 17.6 **SUCCESS**, CodeQL #2334 **SUCCESS**. Vercel Preview **SUCCESS**.

## Baseline before optimization — QIMA CI #2412

The synthetic AST benchmark generated 8, 24, and 48 object-property callbacks. Each size used 3 warm-up passes and 20 measured samples. Parse and detector time were measured separately.

| Callbacks | Source chars | AST nodes | Parse p50 / p95 ms | Detector p50 / p95 ms |
|---:|---:|---:|---:|---:|
| 8 | 700 | 150 | 0.347 / 0.631 | 0.275 / 0.618 |
| 24 | 1,934 | 422 | 0.518 / 0.807 | 1.409 / 2.047 |
| 48 | 3,794 | 830 | 0.654 / 0.926 | 4.073 / 6.202 |

The detector repeatedly traversed the entire AST to resolve each named callback and object-property callback. The measured detector p50 grew 14.8x from 8 to 48 callbacks (6x input callback count), giving a concrete reason to reduce repeated declaration scans. This is a synthetic test-detector cost, not an application or database latency measurement.

## Change

- Commit [`0eaa5da7`](https://github.com/meridane/QimaTrade-MVP/commit/0eaa5da7da33e9f044b1dd7fa68813cb41ccdf92) updates `tests/e2e/offer-context-query-budget.spec.ts`.
- Added a per-source `CallbackDeclarationIndex` containing function declarations and initialized variable declarations keyed by identifier.
- The index is built once for each source tree and reused while resolving named and object-property callbacks.
- The resolver preserves all same-name declarations, filters object initializers and static property names as before, and keeps the existing visited-set cycle protection.
- No application runtime, query, RPC, SQL migration, business contract, or production code changed.

## Measurements after indexing — QIMA CI #2413

The same 8/24/48 source sizes, 3 warm-ups, and 20 measured samples were run after the change.

| Callbacks | Source chars | AST nodes | Parse p50 / p95 ms | Detector p50 / p95 ms |
|---:|---:|---:|---:|---:|
| 8 | 700 | 150 | 0.456 / 0.666 | 0.287 / 0.340 |
| 24 | 1,934 | 422 | 0.625 / 0.913 | 0.638 / 0.909 |
| 48 | 3,794 | 830 | 0.873 / 1.045 | 1.204 / 1.559 |

Directional comparison of detector timings between two GitHub-hosted CI runs:

- 8 callbacks: p50 +4.4%, p95 -45.0%.
- 24 callbacks: p50 -54.7%, p95 -55.6%.
- 48 callbacks: p50 -70.4%, p95 -74.9%.
- 8-to-48 callback p50 growth changed from 14.8x to 4.2x.

The 8-callback p50 is effectively flat and slightly higher. The larger fixtures show a material reduction. Because these are 20-sample measurements from separate CI runs, runner noise and environment differences remain; treat the comparison as directional evidence, not a portable latency guarantee. No timing threshold was added.

## Validation status — QIMA CI #2413

- QIMA CI [#2413](https://github.com/meridane/QimaTrade-MVP/actions/runs/46556603227) on HEAD `0eaa5da7`: **IN PROGRESS** at the last read.
- Verify job `142333146330`: **SUCCESS**, **441 Playwright passed (37.0s)**; npm audit, TypeScript, Next.js production build, Chromium and isolated QIMA security-contract fixture all succeeded. All three `[QIMA_AST_BASELINE]` lines were captured.
- CodeQL [#2335](https://github.com/meridane/QimaTrade-MVP/actions/runs/46556603369): **SUCCESS**.
- Vercel Preview for the code HEAD: **SUCCESS**.
- PostgreSQL 16 job `142333146180`: **IN PROGRESS**, at full CREATE_OFFER runner write-privilege characterization after 26/48 steps.
- PostgreSQL 17.6 job `142333146235`: **IN PROGRESS**, at the same full runner write-privilege characterization after 26/33 steps.
- Prepared-transaction setup-failure and cleanup-failure harness jobs have injected **FAILURE** conclusions by design; their separate assertion jobs are **SUCCESS**. The skipped-result harness is **SKIPPED** as expected and its assertion job is **SUCCESS**.
- No final overall CI success is claimed until both PostgreSQL jobs complete.

## Next step

- Re-read QIMA CI #2413 and close the PostgreSQL 16/17.6 results when available.
- Keep the benchmark threshold-free; only consider further detector optimization if a repeated baseline demonstrates a distinct regression.
- Real HTTP/PostgREST profiling remains blocked by the inactive Supabase project and the absence of an authorized staging environment.

## Safety

- No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.


## Final CI closeout — QIMA CI #2413 — 2026-12-01 KST

- Re-read the completed jobs for QIMA CI [#2413](https://github.com/meridane/QimaTrade-MVP/actions/runs/46556603227) on code/test commit `0eaa5da7da33e9f044b1dd7fa68813cb41ccdf92`: the overall run is **SUCCESS**. Verify is **SUCCESS** with **441/441 Playwright tests passed (37.0 s)**; npm audit, TypeScript, Next.js production build, Chromium installation, browser tests and the isolated QIMA security-contract fixture all passed.
- PostgreSQL 16 integration and PostgreSQL 17.6 compatibility jobs both completed **SUCCESS**. Their full CREATE_OFFER integration/concurrency, replay, bootstrap/catalog, runner privilege, legacy-message RLS and function EXECUTE ACL steps completed without unexpected failed steps.
- The prepared-transaction setup-failure and cleanup-failure jobs retain their injected **FAILURE** conclusions by design. The separate assertions that validate those expected outcomes completed **SUCCESS**. The skipped-result harness is **SKIPPED** as designed, and its blocking assertion completed **SUCCESS**. No unexpected failing or pending job remains in #2413.
- CodeQL [#2335](https://github.com/meridane/QimaTrade-MVP/actions/runs/46556603369) is **SUCCESS**. Vercel Preview for code commit `0eaa5da7` is **SUCCESS**; Vercel Preview for the documentation HEAD `09088616` is also **SUCCESS**.
- The three `[QIMA_AST_BASELINE]` samples are confirmed in the Verify log: 8 callbacks (detector p50/p95 0.287/0.340 ms), 24 callbacks (0.638/0.909 ms), and 48 callbacks (1.204/1.559 ms), each using 20 measured samples after 3 warm-ups. These remain synthetic detector measurements, not application or database latency measurements.
- The earlier baseline and optimized runs used separate hosted runners; comparisons are directional only. No timing threshold or application-runtime optimization is claimed.
- This closeout changes documentation only. No Supabase Production data/schema, migration, secret, grant, RLS policy or persistent configuration was changed. No Production deployment, PR merge, force-push or branch-protection change was performed.


## QA486 PostgreSQL 16/17.6 measured results — QIMA CI #2414

The PostgreSQL profiling step completed successfully on both disposable CI services. Each dataset uses a temporary table with a composite unique index on `(tenant_id, key)`; the same idempotency key appears in 100 tenants, while the tenant-scoped lookup must return exactly one row. Each size records 200 `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` samples after five warm-up lookups, and the enclosing transaction is rolled back.

| PostgreSQL | Rows | Execution p50 / p95 ms | Planning p50 / p95 ms | Plan guard |
|---|---:|---:|---:|---|
| 16.16 | 1,000 | 0.003 / 0.004 | 0.007 / 0.007 | PASS — one-row composite Index Scan |
| 16.16 | 10,000 | 0.004 / 0.004 | 0.008 / 0.008 | PASS — one-row composite Index Scan |
| 16.16 | 100,000 | 0.004 / 0.004 | 0.007 / 0.008 | PASS — one-row composite Index Scan |
| 17.6 | 1,000 | 0.007 / 0.009 | 0.013 / 0.0151 | PASS — one-row composite Index Scan |
| 17.6 | 10,000 | 0.007 / 0.010 | 0.014 / 0.017 | PASS — one-row composite Index Scan |
| 17.6 | 100,000 | 0.008 / 0.009 | 0.013 / 0.018 | PASS — one-row composite Index Scan |

Both environments reported 100 same-key tenants and exactly one tenant/key row at all three sizes. The measured plans used `qima_idempotency_bench_tenant_key`, with 4–5 local buffer hits and zero local reads; shared-buffer hits/reads were zero. PostgreSQL 16.16 and 17.6 used the same recorded CI settings (8 KiB block size, 128 MB shared buffers, 4 MB work_mem, 4 GB effective_cache_size, random_page_cost 4, seq_page_cost 1, effective_io_concurrency 1, JIT on, track_io_timing off).

These results validate the disposable benchmark's expected composite-index access path and provide a reproducible CI baseline. They do **not** measure the live `public.idempotency_keys` table, production request latency, lock contention, or Supabase Production. No production schema, data, migration, grant, or policy was inspected or changed.

### QIMA CI #2414 closeout

- QIMA CI [#2414](https://github.com/meridane/QimaTrade-MVP/actions/runs/46560169505): **SUCCESS**. Verify **441/441 Playwright passed (37.9 s)**; TypeScript, dependency audit, Next.js build, Chromium and isolated QIMA security-contract fixture succeeded.
- PostgreSQL 16 integration job `142345314139`: **SUCCESS**; QA486 benchmark and all integration/regression steps succeeded.
- PostgreSQL 17.6 compatibility job `142345313935`: **SUCCESS**; QA486 benchmark and all compatibility/regression steps succeeded.
- CodeQL [#2336](https://github.com/meridane/QimaTrade-MVP/actions/runs/46560169544): **SUCCESS**. Vercel Preview for code and documentation HEADs: **SUCCESS**.
- Prepared-transaction setup/cleanup harnesses retained their injected FAILURE outcomes by design; independent assertions passed. The expected SKIPPED harness was also accepted by its successful assertion job. No unexpected failing or pending job remains.

No additional application optimization is justified by this benchmark alone. The next performance task remains measurement of the actual application query path in an authorized non-production environment; that environment is not currently available.


## Documentation HEAD post-push checkpoint — 2026-12-01

- Documentation commit [`c3821b90`](https://github.com/meridane/QimaTrade-MVP/commit/c3821b90df9f6f510342c4fae35e634b1a227b04) records the QA486 PostgreSQL 16.16/17.6 results above; it does not change application code, SQL benchmark logic, or test code.
- QIMA CI [#46570104916](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570104916) on this documentation HEAD is **IN PROGRESS** at the latest read. The prior code/test HEAD `2de3d106` already completed QIMA CI #2414 **SUCCESS**, including 441/441 Playwright and both PostgreSQL benchmark jobs.
- CodeQL [#46570105328](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570105328) and Vercel Preview for `c3821b90` are **SUCCESS**.
- The documentation-only revalidation does not supersede or invalidate the completed code/test validation on #2414. No new application performance claim is made from the documentation commit.


## Repeated AST baseline from QIMA CI #2414

The Verify job log for QIMA CI [#2414](https://github.com/meridane/QimaTrade-MVP/actions/runs/46560169505), job `142345314300`, contains a second 20-sample run of the same post-indexing detector benchmark (3 warm-ups per size). The exact `[QIMA_AST_BASELINE]` records are:

| Callbacks | Source chars | AST nodes | Parse p50 / p95 ms | Detector p50 / p95 ms |
|---:|---:|---:|---:|---:|
| 8 | 700 | 150 | 0.383 / 0.560 | 0.235 / 0.290 |
| 24 | 1,934 | 422 | 0.563 / 0.800 | 0.537 / 0.703 |
| 48 | 3,794 | 830 | 0.594 / 0.836 | 0.764 / 1.392 |

Compared with the previous post-indexing sample in #2413, detector p50 was lower by approximately 18.1%, 15.8%, and 36.5% for 8, 24, and 48 callbacks respectively. The p95 changes were approximately -14.7%, -22.7%, and -10.7%. These are separate GitHub-hosted runner executions, so the differences are directional repeatability evidence rather than a controlled same-machine benchmark. The detector still returns the exact expected callback count at every size; no threshold or additional optimization was introduced.


## Additional PR merge-ref validation closeout — QIMA CI #46570104916 — 2026-12-01

- The previously pending QIMA CI [#46570104916](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570104916) is now fully complete. Its Verify job `142378851805` reports **441 Playwright passed (36.4 s)**; npm audit at the configured high-severity threshold, TypeScript, Next.js production build, Chromium and the isolated QIMA security-contract fixture succeeded.
- The workflow summary identifies the PR #31 merge-ref execution as branch `31/merge`, commit `32786b028240c83b7f0f6f651d47fa67ef26ea66`. This is a GitHub-generated merge-ref validation, not a change to the mission branch.
- PostgreSQL 16 integration job `142378851719` and PostgreSQL 17.6 compatibility job `142378851674` both completed **SUCCESS**. CodeQL [#46570105328](https://github.com/meridane/QimaTrade-MVP/actions/runs/46570105328) completed **SUCCESS**. The current PERFORMANCE branch HEAD `bf5c382c` has a successful Vercel status.
- The Verify log contains an additional 20-sample AST baseline (three warm-ups per size):
  
  | Callbacks | Source chars | AST nodes | Parse p50 / p95 ms | Detector p50 / p95 ms |
  |---:|---:|---:|---:|---:|
  | 8 | 700 | 150 | 0.304 / 0.508 | 0.201 / 0.232 |
  | 24 | 1,934 | 422 | 0.472 / 0.687 | 0.515 / 0.582 |
  | 48 | 3,794 | 830 | 0.593 / 0.747 | 1.064 / 1.161 |

- These observations are a separate runner sample from the earlier #2413/#2414 baselines. They add repeatability evidence but are not a controlled same-machine comparison and do not justify another optimization by themselves.
- The prepared-transaction setup/cleanup harnesses retain their intentionally injected FAILURE conclusions; the independent assertion jobs succeeded. The skipped-result harness is intentionally SKIPPED and its assertion succeeded. No unexpected failing job remains.
- This CI run validates the PR merge-ref snapshot and disposable PostgreSQL fixtures. It does not measure live Supabase Production latency, the Production `idempotency_keys` table, or real lock contention.
- No Supabase Production data/schema, migration application, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.
