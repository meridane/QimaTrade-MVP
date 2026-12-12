# RUN12 — CREATE_OFFER benchmark protocol

Date: 2026-12-12 (KST)
Reference PR head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Target

Measure the transaction-scoped advisory-lock path in `execute_create_offer_v1` before considering optimization. The current function computes a tenant/key lock, selects the idempotency row FOR UPDATE, hashes the effective JSONB request, and persists execution/offer/event state.

## Reproducible workload matrix

Run only against a disposable PostgreSQL database with the same schema/extensions and supported PostgreSQL versions as CI:

1. Unique tenant/key per worker (baseline throughput).
2. Same tenant/key and identical payload (contention/replay).
3. Same tenant/key and changed payload (rejection path).
4. Same key across different tenants (lock-scope comparison).
5. Cold and warmed runs, at least 5 repetitions per case.

Record server version, CPU, memory, connection count, worker count, dataset size, transaction duration, and exact fixture revision. Keep data generation deterministic and reset fixtures between repetitions.

## Required metrics

Report successful TPS, p50/p95/p99 latency, errors by class, transaction retries, lock-wait time, CPU, shared-buffer reads/hits, and query counts. Preserve raw samples and command lines. Do not compare runs with different hardware/configuration as if directly equivalent.

## Guardrails

No Production endpoint, credentials, data, or schema. Do not optimize based on static suspicion alone. Do not change advisory-lock keys, hash semantics, or the business idempotency contract without separate justification and approval.

## Current result

No benchmark was run in this cycle. The repository contains correctness characterization for the lock scope, but that is not a performance measurement. This document is a protocol, not a claim of measured latency or bottleneck.
