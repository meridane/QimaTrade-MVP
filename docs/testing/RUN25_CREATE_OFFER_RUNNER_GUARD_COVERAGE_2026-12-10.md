# RUN25 — CREATE_OFFER integration runner guard coverage

Date: 2026-12-10  
Reference HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Mission: TESTS

## Scope

This is a focused coverage map for the existing shell guard. It does not add another test and does not change the runner. RUN15 already documents the runner's safety properties; RUN25 records the concrete negative/positive input matrix and its CI execution evidence.

Files inspected at the reference HEAD:

- `tests/sql/run-create-offer-integration.sh`
- `tests/sql/test-create-offer-integration-runner-guard.sh`
- `.github/workflows/ci.yml`

## Guard behavior

The runner rejects a missing `DATABASE_URL`, control characters anywhere in the URI, and values outside the strict loopback allowlist for database `qima_test` on port 5432. These checks happen before the first `psql` invocation. It then checks runner privileges and performs a read-only empty-database preflight before fixture DDL/DML.

## Synthetic regression matrix

The shell test substitutes a recording `psql` stub. It never opens a database socket.

- 15 unsafe URI cases: remote host, wrong database, query string, wrong port, wrong scheme, lookalike hostname, non-loopback IPv4, and control characters in URI/path or credentials.
- Missing and empty `DATABASE_URL`: rejected by the required-variable guard.
- Whitespace-only value: rejected by the strict URI allowlist.
- Three accepted loopback URI forms: `localhost`, `127.0.0.1`, and `[::1]`; each reaches only the inert stub, which exits with its sentinel status.
- For rejected cases, the test asserts the stub was never invoked, credentials and injected payloads are not reflected, and diagnostics contain no control characters.

The test proves the shell guard's behavior against these synthetic inputs. It does not prove the identity of any real database endpoint or the configuration of a deployed Supabase environment.

## CI wiring and observed result

`.github/workflows/ci.yml` invokes:

```bash
bash tests/sql/test-create-offer-integration-runner-guard.sh
```

before installing the PostgreSQL client and before running `tests/sql/run-create-offer-integration.sh` in the PostgreSQL 16 integration job.

For PR HEAD `61002cb2`, QIMA CI run [#2036](https://github.com/meridane/QimaTrade-MVP/actions/runs/45874542998) completed successfully. Its PostgreSQL integration job explicitly reports **SUCCESS** for both:

- `Verify CREATE_OFFER integration runner rejects unsafe database URLs`
- `Run isolated CREATE_OFFER integration and concurrency tests`

The PostgreSQL 17.6 compatibility job also completed successfully. This is CI evidence for the committed synthetic guard and disposable database suite; it is not live-production evidence.

## Outcome

- No duplicate test added.
- No runner, workflow, SQL, fixture, database, or migration modified.
- No test failure observed in the cited completed CI run.
- No live staging or Production database was queried.
- No vulnerability is asserted.

## Next useful test work

Avoid expanding the URI matrix without a distinct uncovered parser case. The higher-value next step is to obtain an approved, read-only staging catalog snapshot for `public.idempotency_keys` and compare its columns, constraints, indexes, owner, and grants with the disposable fixture. Until then, schema equivalence remains unverified.
