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
