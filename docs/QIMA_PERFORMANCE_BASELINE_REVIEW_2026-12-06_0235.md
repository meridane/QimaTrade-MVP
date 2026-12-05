# PERFORMANCE baseline review — 2026-12-06 02:35 KST

## Verified baseline
- PR #26 reference HEAD: `1cdbaf78c94dad528d6874a55efc51748cfe96f6`.
- `package.json` declares dev, build, start, typecheck and test:e2e; no dedicated benchmark script is declared.
- Playwright uses Desktop Chrome, fullyParallel, two CI workers, retain-on-failure traces and only-on-failure screenshots.
- CI workflow runs extensive SQL contract/runtime checks, including tenant-scoped idempotency and PostgreSQL 16/17.6 integration. These are correctness checks, not latency benchmarks.

## Measurement status
No verified QA486 artifact or numeric p50/p95 result was found in the inspected canonical register tail or CI workflow. No EXPLAIN ANALYZE/BUFFERS output was retrieved. Therefore no query is labelled slow and no optimization is justified.

## Reproducible next protocol
1. Locate the existing QA486 runner/artifact before authoring a replacement.
2. Use disposable PostgreSQL 16 and 17.6 databases only.
3. Fix dataset size, warm-up, concurrency, repetitions and query parameters.
4. Record p50/p95 separately for SQL and PostgREST; retain raw samples.
5. Capture EXPLAIN (ANALYZE, BUFFERS) for identified hot queries.
6. Compare identical workloads and hardware/container limits before changing code or indexes.

No benchmark was executed and no optimization was made. Production data and configuration were not accessed or changed.
