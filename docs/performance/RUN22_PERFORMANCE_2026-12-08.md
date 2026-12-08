# PERFORMANCE checkpoint — 2026-12-08 23:15 KST

## Evidence
Inspected tests/sql/fixtures/create-offer-schema.sql (blob 11713167df7dc314a818a784530520f21b892444). The fixture's low-level create_offer_v1 deliberately sleeps 0.5 seconds for ordinary calls and 1.5 seconds for the inter-tenant concurrency case.

These delays widen overlap windows for concurrency assertions. They are test instrumentation and must be excluded from latency baselines; they do not characterize production RPC latency.

## Benchmark design
Use a disposable PostgreSQL instance and a fixture variant with test delays disabled. Keep schema/data synthetic. Run separate cohorts: same tenant and same key with identical payload; same key with mismatched payload; same tenant with independent keys; independent tenants with independent keys.

Capture PostgreSQL version/configuration, warm-up, concurrency, repetitions, throughput, errors, p50/p95/p99, transaction duration and lock-wait observations. Preserve raw output and exact commands.

## Status
No benchmark was executed and no latency number is claimed. No optimization is justified yet.

## Next
Build a reproducible runner against disposable PostgreSQL 16 and 17.6; first validate that fixture delays are absent from the measured path, then compare contention cohorts.