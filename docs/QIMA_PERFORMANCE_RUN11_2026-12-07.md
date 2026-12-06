# QimaTrade PERFORMANCE — Run 11 evidence checkpoint

Date: 2026-12-07 (KST)  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## 1. Current source path

Reviewed migration blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f` for `execute_create_offer_v1`.

Before the idempotency lookup, the function performs authentication, tenant membership, profile/provider actor validation, numeric/currency validation, Product Master active-state validation, Demand existence validation, Action Definition selection, and request-hash construction. It then obtains the tenant/key advisory transaction lock and selects the existing idempotency row FOR UPDATE.

A benchmark of only the final SELECT or a synthetic indexed table is not a measurement of the complete RPC path.

## 2. CI evidence and measurement limitation

QIMA CI #2035 completed successfully on PostgreSQL 16 and 17.6, including the integration/concurrency and runner-privilege steps. The workflow file `.github/workflows/ci.yml` does not contain a dedicated end-to-end CREATE_OFFER latency benchmark step. The run metadata therefore supplies correctness evidence, not p50/p95 latency evidence.

No fresh benchmark samples, EXPLAIN ANALYZE output, BUFFERS output, lock-wait distribution or RPC wall-clock timings were retrieved in this run. No previous synthetic lookup numbers are relabeled as complete-RPC measurements.

## 3. Reproducible benchmark specification

Use only a disposable PostgreSQL 16/17.6 environment and deterministic fixture seed. Measure separately:
- first successful CREATE_OFFER;
- exact successful replay;
- same key with changed payload;
- two concurrent identical requests;
- concurrent same-key requests with different payloads.

Record warm-up count, measured sample count, client concurrency, server version, schema/index fingerprint, p50/p95/p99, total RPC wall time, planning/execution time where available, shared/local buffer hits/reads, WAL/write counts where available, and lock wait time. Keep fixture setup/teardown outside the measured interval and roll back or destroy the disposable database after each run.

Capture the actual RPC call, not just the idempotency lookup. Do not compare runs with different indexes or fixture cardinalities as if they were equivalent.

## 4. Optimization gate

No optimization is justified yet. First establish baseline distributions and query plans on the full function. Do not reorder validation, alter the idempotency contract, or add indexes based only on source inspection.

## Status

- CI correctness: SUCCESS on PG16 and PG17.6.
- Full RPC latency: NOT MEASURED.
- EXPLAIN/BUFFERS: PENDING.
- Lock contention: PENDING.
- Code changes: none.
