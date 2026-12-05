# PERFORMANCE — QA486 provenance and execution plan

Date: 2026-12-06 07:12 KST

## Baseline
PR #26 is OPEN/DRAFT, unmerged; verified head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. QIMA CI #2036 and CodeQL #1962 are SUCCESS. Canonical register SHA: `62402d582cf9f60b229b5214745d62507448fed7`.

## QA486 source recovered
The benchmark files are present on branch `work/qima-performance-baseline-20261127-0441`, not proven present on PR #26:
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql` (blob `b7f22ab7506eea31e9227a7603329c767959db28`)
- `tests/sql/run-create-offer-idempotency-benchmark.sh` (blob `cca17af5e8b059bdf470da98cc48463b9a66a11d`)

The SQL uses a temporary table with a unique composite (tenant_id, key), volumes 1,000 / 10,000 / 100,000, five warmups and 200 measured EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) samples per volume. It calculates planning and execution p50/p95 and asserts a one-row Index Scan using `qima_idempotency_bench_tenant_key`. The same key is intentionally present across 100 tenants to check tenant-scoped selection.

The shell runner rejects control characters and accepts only a PostgreSQL URL targeting `qima_test` on loopback at port 5432. The SQL ends with ROLLBACK.

## Measurement status
QA486 has been inspected, not executed. No disposable PostgreSQL service was started in this run. Therefore no p50/p95 or plan result is claimed. These SQL timings would characterize the temporary lookup only, not end-to-end application or Production latency.

## Next
Verify the branch's ancestry and CI provenance, then run the runner separately against disposable PostgreSQL 16 and 17.6 loopback databases. Preserve environment settings and raw NOTICE/EXPLAIN output. Do not import or merge the benchmark branch into PR #26 without a separate diff review and CI.