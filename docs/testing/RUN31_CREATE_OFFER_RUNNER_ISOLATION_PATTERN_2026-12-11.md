# RUN31 — CREATE_OFFER runner isolation: reusable harness pattern

Date: 2026-12-11 (KST)

## Scope

Read-only comparison of:
- `tests/sql/run-create-offer-integration.sh`
- `tests/ci/test-prepared-transactions-harness-isolation.sh`

No runner, SQL, migration, application, or workflow source was changed.

## Direct source observations

The CREATE_OFFER runner uses fixed absolute temporary output paths, including:
- `/tmp/qima-concurrent-1.log`
- `/tmp/qima-concurrent-2.log`

Its concurrent PostgreSQL sessions are started in the background and their PIDs are retained. The fetched source excerpt demonstrates the fixed-path pattern; this report does not claim a collision was reproduced.

The existing prepared-transactions isolation harness provides a concrete repository-local pattern:
- create a unique root with `mktemp -d "$RUNNER_TEMP/qima-qa355-isolation.XXXXXX"`;
- place each concurrent case in a separate subdirectory;
- redirect logs and outputs into that case directory;
- retain and wait for each child PID;
- assert exit codes and output contents independently;
- remove the root through an EXIT trap.

## Assessment

Confirmed in source:
- the CREATE_OFFER runner contains fixed temporary paths;
- the prepared-transactions harness uses per-run unique directories and separate per-case files;
- the harness starts two cases before waiting and validates their outputs independently.

Not established:
- a real collision between two CREATE_OFFER runner instances;
- an orphaned PostgreSQL child after INT or TERM;
- whether all 333 previously inventoried path references are safely replaceable by one root variable without affecting SQL/log semantics.

These remain hypotheses until an isolated reproduction is run.

## Next targeted experiment

On a disposable local/CI PostgreSQL service only:
1. Launch two runner copies against separate disposable databases and unique temporary roots.
2. Assert logs, output files, PIDs, and exit statuses remain independent.
3. Inject INT and TERM while child psql processes are active.
4. Verify all owned child processes terminate and the original interruption exit status is preserved.
5. Repeat the existing normal success and failure paths.

Do not point this experiment at Supabase or any persistent database.

## Validation status

- Source comparison: completed by reading both files from the repository.
- Runtime reproduction: not run in this cycle.
- PostgreSQL 16/17 CI for this new report: not triggered; this is documentation-only.
- Existing reference checks on commit `61002cb21aaa738a7f018794ab84bff41a2c6eb2`: QIMA CI #2036 SUCCESS; CodeQL #1962 SUCCESS.
- No Supabase Production data, schema, migrations, secrets, grants, RLS policies, or persistent configuration changed.
- No Production deployment, PR merge, force-push, or branch-protection change.

## Risk classification

No confirmed vulnerability or runtime defect. Fixed shared paths are a confirmed source characteristic; collision and orphan-process outcomes remain unverified hypotheses.
