# RUN26 — CREATE_OFFER concurrency coverage inventory

Date: 2026-12-10
Mission: TESTS
Baseline: `1c3495ba8bf3870105d98d45813d757159720ade`
Scope: read-only review of the PR #26 integration runner and CI wiring.

## Evidence inspected

- `tests/sql/run-create-offer-integration.sh`
  - blob: `8b9f5d09ee43a28a3a75b453656f44e12d961099`
- `.github/workflows/ci.yml`
  - blob: `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`
- `tests/sql/create-offer-runtime.sql`
  - blob: `05bede66e4850e50378f6b546bb3a03420d9993a`
- Canonical function register:
  `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob
  `62402d582cf9f60b229b5214745d62507448fed7`.

## Existing concurrency coverage found

The integration runner starts two independent `psql` processes with distinct
PostgreSQL `application_name` values. Both submit the same first-time
CREATE_OFFER request using the same tenant and idempotency key.

During the fixture's 0.5-second delay, a third observer queries
`pg_stat_activity` and `pg_locks`. The test requires the snapshot
`2|1|1|1`: two active named sessions, one holding the advisory lock while
sleeping, one waiting on an advisory lock, and one distinct lock identity.

After both clients finish, the runner asserts:

- both invocations exit successfully;
- both responses are non-empty and byte-identical;
- the returned response matches the stored idempotency result;
- exactly one idempotency row, execution, offer, and success event exist.

The runner also contains a separate QA287 same-tenant concurrent request
using empty optional strings. CI wires explicit contract checks for
tenant-scoped idempotency lookup/locking, concurrent identical success, and
concurrent changed-payload rejection.

## Important distinction from QA486

QA486 is a sequential lookup microbenchmark with synthetic table cardinalities.
It is not the only concurrency evidence in the repository: the integration
runner already has a two-client advisory-lock characterization.

The existing runner test is a correctness/serialization test, not a load
benchmark. It uses a fixed fixture delay and a bounded polling loop; it does
not produce latency percentiles, throughput curves, or contention distributions.
Therefore no performance conclusion should be inferred from its pass result.

## Validation evidence and limits

The latest verified PR #26 workflow snapshot is QIMA CI #2035, associated
with commit `1c3495ba8bf3870105d98d45813d757159720ade`, conclusion SUCCESS.
The historical run reports PostgreSQL 16 and 17.6 integration jobs successful.
This is evidence for that recorded CI run, not a fresh execution triggered by
this documentation-only commit.

No local SQL runner, PostgreSQL instance, staging database, or production
database was executed or queried in this review. The fixtures are synthetic
and disposable. They do not establish the live schema or data state of
Supabase Production.

## Outcome

No duplicate concurrency test was added. The next distinct test task is to
compare the fixture definition of `public.idempotency_keys` with an
authoritative non-production catalog snapshot. Until that access is available,
schema equivalence remains unverified.

No application code, SQL fixture, migration, secret, grant, RLS policy,
Supabase Production data, or deployment configuration was changed.
