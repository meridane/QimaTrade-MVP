# RUN38 — CREATE_OFFER integration runner URL guard

Date: 2026-12-12 (KST)

## Scope
Added a synthetic shell regression test for the fail-closed DATABASE_URL boundary in `tests/sql/run-create-offer-integration.sh`. The test replaces `psql` with an inert executable that records invocation and exits immediately; it never opens a database connection.

## Cases
- Remote host, non-disposable database, unexpected query parameter, deceptive loopback hostname suffix, and a control character must exit with status 2 before invoking psql.
- The exact documented loopback `qima_test` URL must pass the guard and reach the inert psql stub exactly once.

## CI wiring
Added the test to the Verify job in `.github/workflows/ci.yml`, adjacent to the CREATE_OFFER request-hash contract checks.

## Validation status
- Source and workflow insertion points were read from the verified PR HEAD before editing.
- GitHub tree/commit construction and branch update are verified after publication.
- Runtime execution, Bash syntax check, and GitHub Actions for this branch remain pending; no PASS is claimed.
- This test characterizes the runner's guard only. It does not prove Supabase Production safety or a vulnerability.

## Safety
No Supabase Production data, schema, migrations, secrets, grants, RLS policies, deployments, PR state, or branch protection were changed. The PR branch was not modified.
