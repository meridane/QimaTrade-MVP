# RUN20 — QA486 benchmark measurement reconciliation

Date: 2026-12-11 (KST)
Repository: `meridane/QimaTrade-MVP`
Reference PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Mission branch: `work/qima-performance-20261211-1349`

## Why this update exists

The earlier RUN14 correctly stated that the benchmark script was absent from PR #26 itself. A separate PERFORMANCE mission branch subsequently added the QA486 benchmark and validation workflow. This report reconciles that later evidence without implying that the benchmark is part of PR #26.

## Exact validated source and run

- PERFORMANCE branch: `work/qima-performance-baseline-20261127-0441`
- Branch HEAD: `b347dd30a99980f430aaef4c64e1a8b0ef0c834c`
- Validation PR: [#31](https://github.com/meridane/QimaTrade-MVP/pull/31), still OPEN / DRAFT / not merged; base is `ci/qima-mission-validation-base-20261127`, not `main`.
- QIMA CI [#2592](https://github.com/meridane/QimaTrade-MVP/actions/runs/48140119767): SUCCESS.
- CodeQL [#2509](https://github.com/meridane/QimaTrade-MVP/actions/runs/48140119693): SUCCESS.
- PostgreSQL 16 benchmark job: SUCCESS; PostgreSQL 17.6 benchmark job: SUCCESS.
- Both jobs explicitly executed `bash tests/sql/run-create-offer-idempotency-benchmark.sh`.

The script rejects control characters in DATABASE_URL and accepts only loopback PostgreSQL, port 5432, database `qima_test`. The SQL benchmark uses a disposable temporary fixture and ends with ROLLBACK.

## Measurements extracted from the completed CI job logs

Run date: 2026-12-08 UTC. Times are milliseconds. Each fixture size used 200 measured EXPLAIN (ANALYZE, BUFFERS) samples; the benchmark log records the environment and a one-row composite Index Scan.

| PostgreSQL | Fixture rows | Execution p50 | Execution p95 | Planning p50 | Planning p95 | Plan guard |
|---|---:|---:|---:|---:|---:|---|
| 16.16 | 1,000 | 0.0090 | 0.0110 | 0.0160 | 0.0191 | PASS |
| 16.16 | 10,000 | 0.0090 | 0.0110 | 0.0180 | 0.0220 | PASS |
| 16.16 | 100,000 | 0.0100 | 0.0240 | 0.0170 | 0.0350 | PASS |
| 17.6 | 1,000 | 0.0120 | 0.0151 | 0.0220 | 0.0271 | PASS |
| 17.6 | 10,000 | 0.0130 | 0.0140 | 0.0230 | 0.0250 | PASS |
| 17.6 | 100,000 | 0.0140 | 0.0161 | 0.0220 | 0.0250 | PASS |

All six logged plans reported the expected composite index scan and exactly one matching row. Shared-buffer hits/reads were zero in these samples; local buffer hits were four or five and local reads zero.

## Interpretation

1. This is now direct evidence that the disposable QA486 benchmark executed successfully on PostgreSQL 16.16 and 17.6 in CI.
2. The fixture itself creates a temporary table and composite unique index. It does not verify the live Supabase `public.idempotency_keys` schema or index.
3. The benchmark measures single-session lookup planning/execution. It does not measure lock contention, multi-session throughput, RPC/network latency, connection pooling, end-to-end route latency, CPU or memory.
4. The p95 variation at 100,000 rows on PostgreSQL 16.16 (0.0240 ms execution; 0.0350 ms planning) is an observed sample, not evidence of a product regression. No p99 was emitted.
5. No optimization is justified by these measurements. The next valid experiment is a separate disposable multi-session contention benchmark, with lock wait and throughput reported independently.

## Evidence boundaries and safety

- PR #31 validates an isolated mission branch against a temporary CI base. It is not PR #26 and is not based on `main`.
- QIMA Supabase project `yyulzlnrfcbaxovzjbnh` is currently INACTIVE. No live database query or query-plan inspection was attempted.
- No Supabase Production data/schema, migration, secret, grant, RLS policy, deployment, merge, force-push or branch-protection change was made.
- This is a documentation-only reconciliation; no new runtime test was executed by this commit.
