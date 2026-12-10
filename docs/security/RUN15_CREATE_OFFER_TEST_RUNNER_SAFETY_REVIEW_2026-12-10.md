# RUN15 — CREATE_OFFER integration runner safety boundary

Date: 2026-12-10 (KST)
Repository: `meridane/QimaTrade-MVP`
Reference commit: `1c3495ba8bf3870105d98d45813d757159720ade`
Mission: SECURITY

## Scope

Static review of `tests/sql/run-create-offer-integration.sh` at the reference commit. This is a defensive review of the test harness only; it is not an assessment of a live Supabase environment.

## Observed fail-closed controls

Before fixture DDL/DML or migration execution, the runner:

1. Requires `DATABASE_URL` to be set.
2. Rejects control characters across the complete connection URI.
3. Requires a PostgreSQL URI targeting `localhost`, `127.0.0.1`, or `[::1]`, port `5432`, database `qima_test`.
4. Inspects the connected role and database ownership before any fixture writes.
5. Accepts only a superuser or the database owner with `CREATEROLE` and the required ability to enter/administer the existing `anon` and `authenticated` roles.
6. Runs the bootstrap preflight and accepts only an empty disposable database.
7. Only after those gates, applies the fixture, the two CREATE_OFFER migrations and the SQL runtime suites.

The runner comments explicitly state that the URL must never point to Supabase Production. The URI allowlist and empty-database preflight provide concrete static guardrails against accidental use of a non-local or already-initialized database.

## Related isolation checks

The SQL runtime suite creates temporary shadow relations while running as `authenticated`, then verifies that each shadow relation is first in relation lookup. This is intended to expose unqualified relation references inside SECURITY DEFINER code during the disposable test.

## Limits and residual questions

- This review did not execute the shell runner against any database.
- Static inspection does not prove that every CI invocation supplies the intended disposable URL; workflow configuration and job environment still need to be checked.
- The hostname allowlist does not itself authenticate the database instance. The preflight and runner-role checks are additional controls, not proof of database identity.
- No live Supabase ACL, RLS policy, role membership, secret, grant or production configuration was queried or changed.
- No vulnerability is confirmed by this static review.

## Validation

- Read the complete runner source at the reference commit (blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`).
- Read the SQL runtime suite header and QA191 temporary-shadow preflight (blob `05bede66e4850e50378f6b546bb3a03420d9993a`).
- No shell execution or database connection was performed.
- Documentation-only change; application code and migrations are unchanged.

## Next step

Inspect the GitHub Actions workflow definition and verify that every invocation of this runner uses the dedicated local `qima_test` service, with no inherited external `DATABASE_URL`. Keep this verification read-only.
