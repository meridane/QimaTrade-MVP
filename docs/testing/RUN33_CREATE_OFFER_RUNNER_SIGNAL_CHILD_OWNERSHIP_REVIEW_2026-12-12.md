# RUN33 — CREATE_OFFER runner signal and child-process ownership review

Date: 2026-12-12 (KST)
Mission: TESTS
Source: `fix/create-offer-status-contract` (branch snapshot used as the base for this mission branch)

## Scope inspected

- `tests/sql/run-create-offer-integration.sh` (9,539 lines; fetched from the PR branch)
- `tests/ci/test-prepared-transactions-harness-isolation.sh`
- `tests/ci/test-prepared-transactions-always-cleanup-runtime.sh`

This is a source review only. No shell runner, database, fixture, migration, or Supabase environment was executed or modified.

## Direct observations

1. The CREATE_OFFER integration runner launches multiple `psql` children in the background and records their PIDs in scenario-local variables. Examples include the concurrent calls near lines 154–194 and QA103–QA106.
2. The runner installs scenario-local EXIT traps in QA103, QA104, QA105 and QA106, then removes those traps with `trap - EXIT` at the end of each scenario.
3. The QA355 isolation harness creates a unique directory with `mktemp -d`, starts two child jobs, stores their PIDs and waits for both. Its EXIT trap removes the temporary directory.
4. The inspected QA355 trap does not itself send a signal to, or wait for, child PIDs. The cleanup-runtime harness also has a temporary-directory EXIT trap; this source inspection alone does not establish child-process termination semantics.

## What is and is not established

- Confirmed: fixed `/tmp/qima-...` paths exist in the CREATE_OFFER runner.
- Confirmed: background child processes and explicit PID variables exist in the inspected scenarios.
- Confirmed: the QA355 isolation trap removes its temporary directory.
- Not established: whether INT/TERM can leave a child alive in a real runner execution.
- Not established: whether concurrent runner invocations actually collide on a shared filesystem.
- No vulnerability or exploitable defect is declared from this static review.

## Safe next experiment

Use a disposable local shell harness (no Supabase credentials and no Production access) to:

1. Create two independent temporary roots.
2. Launch one parent and one child process per root; record all PIDs.
3. Send INT to one parent while the child is in a controlled sleep.
4. Repeat with TERM and with a normal exit.
5. Assert child termination, per-run log separation, expected exit status, and cleanup.
6. Repeat the experiment with two concurrent harness instances sharing the same parent temporary directory.

Do not change the production runner until the experiment demonstrates a reproducible failure and the required signal/exit semantics are understood. Preserve QA103–QA106 scenario cleanup behavior.

## Validation and limitations

- Source retrieval succeeded for all three files.
- Static line/construct inventory succeeded.
- Runtime signal test: NOT RUN.
- PostgreSQL integration test: NOT RUN.
- GitHub Actions for this documentation-only commit: no new run is claimed.
- No application code, SQL, migrations, Supabase data, secrets, grants, RLS policies, Production deployment, PR merge, force-push, or branch protection was changed.
