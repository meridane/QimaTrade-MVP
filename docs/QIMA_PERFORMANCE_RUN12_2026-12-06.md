# PERFORMANCE — Run12 (2026-12-06 08:19 KST)

## Baseline
PR #26 code HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; QIMA CI #2036 and CodeQL #1962 SUCCESS. Canonical register blob: `62402d582cf9f60b229b5214745d62507448fed7`.

## QA486 provenance
The PR branch contains the tenant/key SQL contract and its regression script, but the earlier QA486 benchmark artifacts were identified on the separate branch `work/qima-performance-baseline-20261127-0441`:
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/sql/run-create-offer-idempotency-benchmark.sh`

They were not copied into this branch and no benchmark was run in this execution.

## Measurement boundary
The benchmark uses a synthetic lookup table and volumes of 1k, 10k, and 100k rows, with warmups and repeated samples. Its p50/p95 and EXPLAIN/BUFFERS output can characterize that lookup shape only; it cannot be represented as end-to-end application or PostgREST latency.

## Required execution controls
Before running, verify the runner's loopback/port/database-name guard, use disposable PostgreSQL 16 and 17.6 databases, capture exact server versions and command lines, preserve raw output, and ensure all fixture work rolls back. Report planning and execution distributions separately. Do not optimize from synthetic measurements alone.

## Results
No benchmark was executed here. p50, p95, EXPLAIN ANALYZE, BUFFERS, and index-use results remain pending. No Production connection or data was used.
