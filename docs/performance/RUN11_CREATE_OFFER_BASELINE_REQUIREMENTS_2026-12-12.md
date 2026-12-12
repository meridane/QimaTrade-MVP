# RUN11 — CREATE_OFFER performance baseline requirements

Date: 2026-12-12 (KST)  
Reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Objective

Collect a reproducible baseline before proposing query, lock, allocation, or contract changes. No performance claim is made in this document.

## Disposable-environment protocol

1. Use a disposable PostgreSQL 16 and 17.6 database with the same fixture shape and indexes; never point the harness at Production.
2. Record PostgreSQL version, CPU/memory limits, connection-pool size, dataset cardinality, cache-warmup procedure, and exact test commit.
3. Run separate cohorts for unique idempotency keys and same-key contention; include low, medium, and high concurrency.
4. Capture throughput (TPS), latency p50/p95/p99, transaction failures, lock-wait duration/count, CPU, shared-buffer hits/reads, and query plans for the measured statements.
5. Repeat each cohort enough times to report median and spread; retain raw output and command/configuration alongside the summary.
6. Compare PostgreSQL versions independently. Do not merge results from unlike resource limits or warm/cold cache states.

## Interpretation guardrails

- A same-key contention result is not comparable to independent-key throughput.
- A static N+1 guard is not a latency benchmark.
- Do not optimize based on one run or on synthetic fixture results alone.
- Do not change CREATE_OFFER statuses, idempotency hashing, RPC signatures, or other business contracts as a performance shortcut.

## Current status

No benchmark was run in this task. No TPS, latency, lock-contention, CPU, buffer, or allocation baseline is currently claimed. The next safe step is to execute this protocol against disposable CI/local PostgreSQL after confirming the runner can capture raw measurements.
