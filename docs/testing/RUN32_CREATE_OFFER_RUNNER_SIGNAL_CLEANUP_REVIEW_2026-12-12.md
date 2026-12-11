# RUN32 — CREATE_OFFER runner: signal cleanup coverage gap

Date: 2026-12-12 (KST)

## Scope

Read-only source review of:
- `tests/sql/run-create-offer-integration.sh`
- `tests/ci/test-prepared-transactions-harness-isolation.sh`
- `tests/ci/test-prepared-transactions-always-cleanup-runtime.sh`

No shell runner, SQL, migration, application, or workflow source was changed.

## Direct source observations

### CREATE_OFFER integration runner

The initial concurrency case starts two background `psql` processes, stores `pid1` and `pid2`, and later waits for them. Subsequent QA103 starts and tracks two more child PIDs and installs a scenario-local EXIT trap whose body drops the temporary trigger and function.

The inspected runner section does not install a top-level INT/TERM handler or a top-level child-process cleanup trap before starting its first background sessions. The QA103 EXIT trap removes database fixture objects; it does not signal or wait for the tracked child PIDs.

This is a source-level observation about the inspected sections, not proof that an interruption leaves a process running.

### Existing QA355 isolation harness

The harness creates a unique `TEMP_ROOT`, starts two background `run_case` functions, stores their PIDs, waits for both, and installs:

```bash
trap 'rm -rf "$TEMP_ROOT"' EXIT
```

That trap removes temporary files. It does not itself terminate the background jobs. Each `run_case` wraps its runtime script with `timeout 30s`, which bounds the child command but is not an explicit parent-owned process-group cleanup contract for an interrupted harness.

The harness therefore proves per-run directory/output isolation and normal completion/failure assertions. Its existing PASS message should not be interpreted as proof of INT/TERM child-process cleanup.

### Runtime helper

The shared cleanup runtime exercises mocked Docker/psql restoration behavior and multiple failure modes. It does not substitute for a signal-injection test against the CREATE_OFFER runner's PostgreSQL child processes.

## Assessment

Confirmed in source:
- CREATE_OFFER starts background psql processes and retains their PIDs.
- QA103's local EXIT trap removes its trigger/function but does not kill or wait for the QA103 child PIDs.
- QA355's EXIT trap removes its temporary root; child jobs are waited during normal flow.
- No explicit INT/TERM child termination assertion is present in the inspected QA355 harness.

Not established:
- Any orphaned process after INT or TERM.
- Any real temporary-file collision.
- Whether Bash's EXIT handling and the CI runner's cancellation behavior already terminate all relevant descendants in the target execution environment.

These remain unverified runtime hypotheses, not confirmed defects or vulnerabilities.

## Next targeted experiment

Use a disposable local/CI PostgreSQL service only:
1. Add a small synthetic child process that records its PID and blocks on a controllable pipe/sleep.
2. Start two isolated runner instances with unique temporary roots.
3. Send INT to the parent harness while each child is active; record parent status and check whether owned descendants remain.
4. Repeat with TERM.
5. Verify cleanup of temporary database objects, child process termination, and preservation of the intended exit status.
6. Keep a separate normal-completion assertion so signal handling does not regress existing behavior.

Do not point this experiment at Supabase or any persistent database. Do not modify Production data, schema, grants, secrets, or RLS policies.

## Validation status

- Source review: completed from the three repository files.
- Runtime signal injection: not run in this cycle.
- PostgreSQL 16/17 validation for this new report: not triggered; documentation-only change.
- Existing reference checks on PR reference commit `61002cb21aaa738a7f018794ab84bff41a2c6eb2`: QIMA CI #2036 SUCCESS; CodeQL #1962 SUCCESS; Vercel SUCCESS.
- No Supabase Production data/schema, migrations, secrets, grants, RLS policies, or persistent configuration changed.
- No Production deployment, PR merge, force-push, or branch-protection change.

## Risk classification

No confirmed runtime defect or vulnerability. Missing explicit signal/child cleanup assertions are a confirmed test-coverage gap in the inspected harness; orphan-process outcomes remain hypotheses until reproduced.
