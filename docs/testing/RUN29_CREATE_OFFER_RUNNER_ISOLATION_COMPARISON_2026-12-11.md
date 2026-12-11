# RUN29 — CREATE_OFFER runner isolation: comparison with CI harness pattern

Date: 2026-12-11 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Mission branch: `work/qima-tests-20261211-2249`

## Scope

Read-only source review of:

- `tests/sql/run-create-offer-integration.sh`
- `tests/sql/test-create-offer-fixture-isolation-contract.sh`
- `tests/ci/test-prepared-transactions-harness-isolation.sh`
- `.github/workflows/ci.yml`

No database was contacted. No fixture, migration, runner, workflow, or production resource was changed.

## New comparative evidence

The existing prepared-transaction isolation harness already demonstrates a safer pattern for concurrent shell test processes:

- creates a unique directory with `mktemp -d "$RUNNER_TEMP/qima-qa355-isolation.XXXXXX"`;
- gives each concurrent process its own state directory and output file;
- starts both processes before waiting;
- checks each process exit status and each output independently;
- removes the temporary root through an EXIT trap.

By contrast, the CREATE_OFFER integration runner contains fixed absolute paths such as `/tmp/qima-qa103-second.log` and `/tmp/qima-qa103-replay.log`. Its fixture-isolation contract verifies SQL fixture keys, UUID separation, loopback database guards, and PostgreSQL 16/17 workflow wiring, but does not currently establish per-invocation isolation for all runner log files.

This is a source-level difference, not proof of an actual collision. GitHub-hosted jobs generally run in separate hosted environments; the relevant unresolved case is two invocations sharing one filesystem (for example, a persistent self-hosted runner or concurrent local invocations).

## Safe next experiment

Before changing the runner:

1. Create a disposable local PostgreSQL service/database only.
2. Launch two runner invocations with the same temporary filesystem but independent invocation IDs.
3. Capture each process exit code and log output separately.
4. Verify whether fixed log paths are overwritten or cross-read.
5. In a separate experiment, send INT and TERM while child `psql` processes are active; record child PIDs before and after.
6. Ensure cleanup cannot remove files belonging to the other invocation.

The candidate implementation pattern is a per-invocation `mktemp -d` directory plus a single cleanup path, but this remains a proposal until the runner's current traps and all referenced log paths are mapped completely.

## Results and limitations

- Source review: completed.
- Existing concurrent isolation precedent: confirmed in `test-prepared-transactions-harness-isolation.sh`.
- Fixed CREATE_OFFER log paths: confirmed in runner source.
- Actual cross-run collision: not reproduced.
- Orphaned PostgreSQL child after INT/TERM: not tested.
- PostgreSQL runtime tests: not run in this cycle.
- Security finding: none established.
- No changes to Supabase, migrations, data, secrets, grants, or RLS policies.

## Validation

This is a documentation-only companion. It does not alter executable code or CI wiring. GitHub Actions workflows exclude `docs/**` from push and pull-request triggers, so no new CI run is expected solely from this file. Existing reference checks for PR #26 are recorded separately in the run report.
