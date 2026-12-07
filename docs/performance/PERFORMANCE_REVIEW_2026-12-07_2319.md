# PERFORMANCE review — 2026-12-07 23:19 KST

Repository: `meridane/QimaTrade-MVP`
PR: #26
Baseline: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Measured evidence

No latency or throughput measurement was run in this cycle. No p50/p95/p99 or query-plan claim is made.

## Source observations

The CREATE_OFFER migration performs sequential validation reads against membership/profile, Product Master, Demand, and Action Definition before idempotency lock/lookup. After a new request is accepted, it inserts execution and idempotency rows, invokes the low-level offer creator, updates execution/idempotency, and inserts an event.

The integration fixture intentionally uses temporary shadow tables to ensure SECURITY DEFINER relation references are schema-qualified. This is a correctness/security harness, not a representative production workload.

The workflow also contains extensive static contract checks and runs PostgreSQL integration against pinned versions. These are correctness signals, not performance measurements.

## Reproducible next benchmark

Use a dedicated disposable PostgreSQL 16 and 17.6 instance; keep the functional fixture and its concurrency delays unchanged. Record:
- server and client elapsed time separately;
- warm-up and repeated sample count;
- p50/p95/p99 for create, exact replay, mismatch rejection;
- same-key contention and distinct-key concurrency;
- EXPLAIN (ANALYZE, BUFFERS) for read paths, with fixture state and indexes recorded.

Do not optimize or alter the business contract until a repeatable baseline identifies a material cost. No database, migration, or production setting was changed.