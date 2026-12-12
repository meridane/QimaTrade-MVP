# RUN13 — CREATE_OFFER baseline scope

Date: 2026-12-13 KST  
Base snapshot: 61002cb21aaa738a7f018794ab84bff41a2c6eb2

## Source inspected

- `app/api/actions/create-offer/route.ts`, blob `fea405fe02de3dae5ebd3fc01736d63a8ea79319`
- `tests/sql/create-offer-runtime.sql`, blob `05bede66e4850e50378f6b546bb3a03420d9993a` (708,557 characters)
- CI workflow `.github/workflows/ci.yml`, blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`

## Baseline workload

The route performs, in order, Auth getUser, profile lookup, membership lookup, then Universal Action Runtime execution. The membership lookup currently fetches all rows for the user before deduplicating tenant IDs in application memory. This is a profiling candidate, not evidence of an N+1 or a bottleneck; no membership cardinality or latency measurements were available.

The SQL runtime fixture is large and contains extensive replay/concurrency characterization. Do not infer production query cost from fixture size.

## Reproducible benchmark plan

Run only against a disposable PostgreSQL environment matching the CI schema:
- warm-up, then at least 5 measured repetitions per scenario;
- sequential unique idempotency keys;
- concurrent same-key identical requests;
- concurrent distinct-key requests;
- fixed concurrency levels and payload sizes;
- report TPS, p50/p95/p99, SQL statement timing, lock waits, CPU and shared-buffer reads/hits;
- record PostgreSQL version, hardware/container limits, dataset cardinality and exact command.

Compare PostgreSQL 16 and 17.6 separately. Preserve raw outputs and do not optimize until a repeatable hotspot is observed.

## Validation status

No benchmark or optimization was performed in this run. Next: execute the workload on a disposable CI service and capture raw measurements before proposing any query/index change.