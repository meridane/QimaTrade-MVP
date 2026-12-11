# RUN39 — CREATE_OFFER runner privilege-gate regression

Date: 2026-12-12 (KST)

## Scope

Added `tests/sql/test-create-offer-runner-privilege-guard.sh` on the isolated TESTS branch. The test uses a synthetic `psql` executable and never opens a database connection.

## Expected contract

- Supply only the exact disposable loopback URL accepted by the runner.
- Mock the first read-only privilege-inspection query to return `insufficient_privileges`.
- Require runner exit code 4 and the documented refusal diagnostic.
- Require exactly one `psql` invocation, proving the runner does not proceed to the bootstrap preflight or fixture/migration SQL.
- Ensure the diagnostic does not echo the synthetic password.

## Evidence and limits

This is a synthetic regression test, not evidence about installed Supabase permissions and not proof of a production vulnerability. It does not modify database state, migrations, grants, roles, secrets, or RLS policies.

Validation status for this commit:
- GitHub file creation: accepted.
- Shell syntax check: pending.
- Runtime execution: pending.
- GitHub Actions: pending; the branch does not itself trigger the repository's PR-to-main workflow.

## Next step

Run `bash -n tests/sql/test-create-offer-runner-privilege-guard.sh`, execute it locally, then wire it into the PostgreSQL Verify job only after both checks pass.
