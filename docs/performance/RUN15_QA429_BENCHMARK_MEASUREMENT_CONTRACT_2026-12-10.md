# RUN15 — QA429 measurement contract and benchmark plan

Date: 2026-12-10 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reference commit: `1c3495ba8bf3870105d98d45813d757159720ade`  
Mission: PERFORMANCE

## Scope and evidence

Inspected the canonical QA429 static contract and the complete QA429 block in `tests/sql/run-create-offer-integration.sh`.

The runtime scenario starts two independent `psql` clients with the same tenant, idempotency key and effective payload. It waits until the first session holds the advisory lock, starts the second session, and polls until the lock snapshot is `2|1|1|1` (two sessions, one granted lock, one waiter, one distinct lock identity). It then checks both exit statuses, byte-identical responses, equality with the stored idempotency result, and equality with a later replay.

The final SQL assertions require exactly one idempotency row, one completed execution, one offer and one success event, with the expected request hash and payload fields.

## What this proves

QA429 is a strong functional concurrency characterization for same-key, same-payload requests on the disposable PostgreSQL integration database. It checks serialization, response equivalence, persistence cardinality and replay consistency.

It is not a latency benchmark. The polling loop uses up to 200 iterations with 25 ms sleeps to observe lock state; this is a synchronization mechanism, not a measured wait-time distribution. The script does not record per-request elapsed durations, throughput, CPU, memory, query plans or lock-wait histograms. No p50, p95 or p99 can be derived from its current output.

## Safe benchmark proposal

Keep QA429 unchanged as a correctness gate. Add a separate opt-in benchmark harness against disposable PostgreSQL only:

1. Reuse the same deterministic fixture and payload shape, with a fresh idempotency key per measured sample.
2. Separate database/container startup and fixture seeding from the timed interval.
3. Use a monotonic clock for each request; record first caller, contending caller, and exact replay separately.
4. Run a documented warm-up, then a fixed number of samples at explicitly stated concurrency levels.
5. Preserve raw per-sample durations and report sample count, p50, p95, p99, min/max and throughput. Include failed samples rather than silently dropping them.
6. Capture PostgreSQL version and relevant server settings; collect CPU/memory and lock-wait observations only when the runner exposes them reliably.
7. Compare PostgreSQL 16 and 17.6 independently. Do not set a performance threshold until a stable baseline has been collected on repeatable runners.

## Acceptance and safety boundaries

- QA429 correctness assertions remain unchanged.
- Benchmark runs only against disposable PostgreSQL.
- No Supabase Production connection, data, migration, grant, policy or secret is used or modified.
- No CREATE_OFFER business contract is changed.
- No optimization is recommended until measurements identify a reproducible bottleneck.

## Validation status

- Static QA429 contract file was inspected.
- Full QA429 runtime block was inspected.
- No runtime benchmark was executed in this documentation-only change.
- No application or SQL test file was modified.
- GitHub Actions for this documentation-only commit may not run because documentation paths are excluded by workflow filters; no CI success is claimed for this commit.
