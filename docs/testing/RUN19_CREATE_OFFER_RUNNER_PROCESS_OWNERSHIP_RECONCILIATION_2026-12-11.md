# RUN19 — CREATE_OFFER runner process ownership versus prepared-transaction harness isolation

Date: 2026-12-11 11:49 KST
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Work branch: `work/qima-tests-20261211-1149`

## Scope

This is a documentation-only reconciliation of two distinct cleanup concerns. It does not change the CREATE_OFFER runner, CI workflow, database schema, or application contract.

## Sources inspected at the PR HEAD

- `.github/workflows/ci.yml` — blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.
- `tests/sql/run-create-offer-integration.sh` — blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`.
- `tests/ci/test-prepared-transactions-harness-isolation.sh` — blob `c2b86b8c49cc9b2dcf57fb6807eec3b418cc51c5`.
- `tests/ci/verify-workflow-concurrency.sh` — blob `d750976fdfc004bbe753f1b28056d365cab2c454`.

## Findings

1. The CI workflow invokes the prepared-transaction harness isolation test and the workflow-concurrency contract test as separate Verify steps.
2. The prepared-transaction isolation test starts two harness paths concurrently and asserts separate `RUNNER_TEMP` and `GITHUB_OUTPUT` files, exit codes, and isolated state. Its EXIT trap removes its temporary root.
3. The workflow-concurrency test asserts that PR runs are not cancelled by newer runs in the same ref group, while non-PR events retain stale-run cancellation.
4. These controls protect CI harness isolation and workflow scheduling. They do not establish that every asynchronous PostgreSQL child launched by `run-create-offer-integration.sh` is registered with a parent-level PID cleanup handler.
5. The SQL runner's normal paths explicitly wait for their recorded child PIDs. The previously documented interruption concern remains a hypothesis about abnormal parent termination, not a reproduced orphan process or confirmed defect.

## Decision

Do not duplicate QA355 or alter its harness. Keep the child-process lifecycle investigation separate. Before changing the runner, add a disposable shell-level regression that demonstrates whether INT/TERM/EXIT can leave a tracked child alive, preserves the original exit status, and does not interfere with existing QA103–QA106 local cleanup traps.

## Validation and limitations

- Source reads: successful for all four files listed above.
- Branch creation from the verified PR HEAD: successful.
- Branch comparison before this report: identical to PR HEAD (0 ahead / 0 behind).
- This commit changes documentation only. The workflow has `paths-ignore: docs/**` for push and pull_request, so no new QIMA CI run is expected from this file alone.
- No shell runtime test was executed in this run; no pass is claimed for the proposed child-process regression.
- No Supabase project, Production data, migration, secret, grant, RLS policy, deployment, PR state, or branch-protection setting was modified.
