# PERFORMANCE — Run12 (2026-12-05)

Reference: PR #26 head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Evidence reviewed

- `package.json` declares `dev`, `build`, `start`, `typecheck`, and `test:e2e`; no dedicated benchmark script is declared there.
- `.github/workflows/ci.yml` includes extensive PostgreSQL contract checks for CREATE_OFFER, including idempotency, concurrency, numeric boundaries, replay, and runner privileges.
- These correctness checks are not, by themselves, reproducible latency or resource benchmarks.

## Baseline required before optimization

Use disposable PostgreSQL 16 and 17.6 instances with identical schema, seed volume, indexes, and warm/cold-cache protocol. Record:
- at least 200 samples per workload/volume where the QA486 protocol requires it;
- p50/p95 and sample count;
- SQL duration separately from PostgREST/HTTP duration;
- `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` output;
- row counts, shared hit/read blocks, and environment/version metadata.

No timing or performance regression is inferred from CI pass/fail duration alone. No optimization is justified until measurements are captured and compared.

## Validation and safety

Read-only inspection of package metadata and CI workflow. No benchmark was run, no application code changed, and no database was created or modified. This docs-only commit is excluded by the observed CI `paths-ignore: docs/**`; no CI pass is claimed.

## Next

Locate the authoritative QA486 runner and artifact path; execute only against disposable databases, then preserve raw output and a concise comparison before proposing an optimization.