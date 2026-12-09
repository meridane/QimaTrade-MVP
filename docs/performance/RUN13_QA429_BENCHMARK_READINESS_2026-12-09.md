# RUN13 — QA429 benchmark readiness

Date: 2026-12-09 (KST)  
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source inspected

`tests/sql/test-create-offer-concurrent-identical-success-contract.sh` (blob `e33eb33f4dc2e23eb9c1ae05ee3c381010f716aa`).

The harness defines three requests: two concurrent calls with the same idempotency key and payload, followed by a replay. It compares both concurrent responses with the stored result and checks the expected cardinalities across idempotency_keys, action_executions, offers and action_events.

## Performance status

This is a functional concurrency contract, not a benchmark. The harness does not currently report a statistically useful latency distribution or throughput profile. No p50/p95/p99, sustained requests/second, lock-wait distribution, or resource profile was collected in this run.

## Benchmark plan (disposable PostgreSQL only)

1. Pin PostgreSQL version, CPU/memory limits, dataset size and client concurrency.
2. Warm up, then run repeated independent samples for same-key/same-payload and distinct-key workloads.
3. Record request latency, successful throughput, errors, lock waits and database CPU.
4. Report sample count and p50/p95/p99; retain raw output and exact command.
5. Compare PostgreSQL 16 and 17.6 without changing RPC contracts.

## Validation

Source inspection only. No benchmark was executed and no optimization is justified by this report. No database, fixture, SQL or application file was modified. CI #2036 is the parent reference, not a performance measurement.
