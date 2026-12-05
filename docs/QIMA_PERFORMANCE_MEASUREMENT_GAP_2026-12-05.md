# QimaTrade performance measurement gap — 2026-12-05

Base verified before investigation: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. This report is isolated on `work/qima-performance-20261205-1932`.

## Sources inspected

- `.github/workflows/ci.yml`
- `package.json`

The package scripts expose `dev`, `build`, `start`, `typecheck`, and `test:e2e`; no dedicated benchmark script is declared there. The CI workflow contains extensive disposable PostgreSQL integration, concurrency, ACL, and cleanup checks. Those are correctness/characterization tests, not by themselves a reproducible latency benchmark.

The inspected workflow contains no explicit `EXPLAIN ANALYZE`, `pgbench`, or benchmark step. This statement is limited to that workflow and package scripts; a runner elsewhere in the repository has not been ruled out.

## Measurement gate before optimization

1. Locate and inspect any existing QA486 runner before creating another.
2. Run only against disposable PostgreSQL 16 and 17.6 instances.
3. Capture warm-up policy, sample count, p50/p95, SQL plans and BUFFERS.
4. Separate database execution time from HTTP/PostgREST latency.
5. Preserve dataset size, indexes, concurrency and hardware metadata for reproducibility.

No optimization or business-contract change is justified without measurements. No benchmark was run for this documentation-only commit.
