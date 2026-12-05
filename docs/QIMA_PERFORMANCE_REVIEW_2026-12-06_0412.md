# QimaTrade PERFORMANCE review — 2026-12-06 04:12 KST

## Reference
- PR branch HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Baseline QIMA CI #2036 and CodeQL #1962: SUCCESS.
- Vercel Preview status: SUCCESS.

## Evidence inspected
- `package.json` (blob `eed48b0f88bd5335aa9e4129e13ecb3d213ae97e`)
- `playwright.config.ts` (blob `413c39235e54807458012d6e4dae9ccfcc4063e8`)
- `.github/workflows/ci.yml` (blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`)
- `tests/sql/run-create-offer-integration.sh` (blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`)

## Findings
- Package scripts include dev, build, start, typecheck and test:e2e; no dedicated benchmark command is declared.
- Playwright CI uses two workers, Desktop Chrome, a mock Supabase Auth server, and a built Next.js server. Its durations are browser-test observations, not isolated SQL/PostgREST latency.
- CI's CREATE_OFFER runner is designed for a disposable loopback database named `qima_test`. It validates DATABASE_URL and runner privileges before fixture DDL/DML, then checks that the database is empty.
- The runner includes deliberate same-key concurrent requests and observes the advisory lock. This proves a concurrency contract in the fixture, not throughput or latency under representative load.
- No reproducible p50/p95 baseline or EXPLAIN ANALYZE/BUFFERS result was recovered in the inspected files.

## Safe measurement plan
1. Use only fresh disposable PostgreSQL 16 and 17.6 instances.
2. Record exact server version, schema fixture, row counts, indexes, client concurrency, warm-up count and sample count.
3. Separate direct SQL RPC latency from PostgREST/HTTP latency.
4. Measure first execution, terminal replay, changed-payload rejection and same-key contention independently.
5. Report p50/p95 plus raw sample artifact; capture EXPLAIN (ANALYZE, BUFFERS) for representative read paths.
6. Do not change query shape or business contracts until measurements show a repeatable bottleneck.

## Results
No performance numbers were generated in this run. No optimization was made. QA486 was not found in the inspected files; do not assume it exists or invent measurements.
