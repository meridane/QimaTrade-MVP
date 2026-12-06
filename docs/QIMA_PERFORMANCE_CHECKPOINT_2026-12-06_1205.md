# QimaTrade PERFORMANCE checkpoint — 2026-12-06 12:05 KST

## Reference
PR #26 exact HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. CI #2036 and CodeQL #1962 SUCCESS; Vercel status success. Canonical function register blob SHA: `62402d582cf9f60b229b5214745d62507448fed7`.

## Current measured evidence
The register and CI provide functional test counts and CI job durations, but no reproducible application p50/p95 latency baseline for CREATE_OFFER. CI duration must not be misrepresented as request latency.

## Benchmark provenance
A prior report identifies QA486 artifacts on a separate branch `work/qima-performance-baseline-20261127-0441`:
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/sql/run-create-offer-idempotency-lookup.sh` (runner path must be re-confirmed; previous reports used more than one filename, so do not assume it).

Those artifacts are not established as part of PR #26 HEAD. The SQL benchmark reportedly uses 1k/10k/100k rows, warmups, repeated samples, p50/p95, EXPLAIN ANALYZE and BUFFERS. These are design parameters, not measured results.

## Results
No benchmark was executed and no performance numbers are claimed. No optimization was made.

## Safe execution plan
1. Re-fetch the source branch and exact runner path.
2. Review all shell guards and SQL transaction boundaries.
3. Run only against a disposable local PostgreSQL instance named qima_test bound to loopback.
4. Capture PostgreSQL version, dataset size, warmups, sample count, p50/p95 and EXPLAIN (ANALYZE, BUFFERS).
5. Repeat on PostgreSQL 16 and 17.6 with identical inputs.
6. Keep SQL lookup timings separate from PostgREST/application latency.

No Production connection or data is permitted.