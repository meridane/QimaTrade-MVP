# RUN14 — CREATE_OFFER benchmark evidence and scope

Date: 2026-12-11 04:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Work branch: `work/qima-performance-run11-20261211-0449`

## Evidence collected

The PR-head integration runner `tests/sql/run-create-offer-integration.sh` contains a two-process same-tenant/same-idempotency-key race. It names the sessions `qima-same-tenant-a` and `qima-same-tenant-b`, observes lock activity, and validates one logical execution/result. This is a correctness/concurrency regression, not a latency benchmark.

A direct contents lookup for `tests/sql/benchmark-create-offer-idempotency-lookup.sql` at the exact PR HEAD returned GitHub HTTP 404. Accordingly, this file is not present at that path on the inspected PR HEAD. Earlier QA486 references must not be represented as a benchmark artifact contained in PR #26 without locating the actual source/ref.

## Measurement status

No benchmark was executed in this run. There are no new p50/p95/p99, throughput, buffer, CPU, or lock-wait measurements. No performance bottleneck is confirmed and no optimization is justified.

## Non-invasive next experiment

Use a disposable PostgreSQL instance matching CI's supported major versions. Keep the existing functional race test unchanged and add a separate measurement harness only after locating the authoritative QA486 source and its exact database setup.

The harness should:
- run fixed warm-up and measured iterations;
- vary concurrency independently from request count;
- report p50/p95/p99 latency and completed operations/second;
- capture lock-wait duration separately from total request latency;
- record PostgreSQL version, schema/fixture revision, and runner parameters;
- avoid production credentials and data;
- compare results across repeated runs before proposing any query or index change.

## Validation and limitations

- PR-head runner source retrieved successfully (blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`).
- Benchmark path lookup: HTTP 404 at the PR HEAD.
- Runtime benchmark: not run.
- SQL changes: none.
- Production data/schema/secrets/privileges: untouched.
