# RUN18 — CREATE_OFFER runner child-process lifecycle audit

Date: 2026-12-11 09:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Mission: TESTS (static inspection only)

## Scope and method

Inspected the complete 9,539-line `tests/sql/run-create-offer-integration.sh` from the exact PR HEAD. Counted background-command lines, explicit `wait` lines, and shell traps. No database was contacted and no runner was executed.

## Reproducible static observations

- 22 command lines launch background processes.
- 32 command lines contain explicit `wait`.
- The only executable EXIT traps in the runner are the QA103, QA104, QA105 and QA106 cleanup traps at lines 791, 1086, 1943 and 2322.
- Those four traps are explicitly removed at lines 988, 1281, 2158 and 2554.
- From line 2555 through end-of-file (line 9539), there is no global EXIT/INT/TERM trap.
- Later concurrency cases (including QA428 and QA429) start child `psql` processes and normally wait for them.

## Assessment

Normal-path waits are present in the inspected concurrency cases. The static evidence does **not** demonstrate that a child process is orphaned in practice, nor that database state is corrupted.

It does identify a lifecycle-coverage gap worth testing: after QA106 removes its scoped cleanup trap, a parent-shell exit caused by an unexpected observer-command failure, signal, or early `set -e` termination has no runner-wide cleanup handler for any still-running background `psql` child.

This is a robustness hypothesis, not a confirmed defect or security vulnerability.

## Recommended next test (not implemented here)

Add a small synthetic shell harness, independent of PostgreSQL, that:
1. starts two long-lived child processes and records their PIDs;
2. triggers parent exit at controlled points before and after the normal wait sequence;
3. checks whether each child is reaped or terminated within a bounded timeout;
4. verifies that cleanup preserves the original non-zero exit status;
5. verifies that normal completion does not turn a successful run into failure.

Only after that harness reproduces a leak should a narrowly scoped PID registry/trap be considered in the runner. Do not replace QA103–QA106 traps blindly: their explicit trap removal marks local cleanup boundaries and must be preserved or deliberately redesigned.

## Validation and limitations

- Static source inspection: completed against the PR HEAD.
- Shell execution / `bash -n`: not run; no repository checkout/runtime was available in this step.
- PostgreSQL 16/17 integration: not run.
- Supabase: not accessed.
- No files other than this report are changed by this commit.
- No Production data, schema, migration, secret, grant, RLS policy, deployment, PR state, or protection rule was changed.

## Decision

Keep the runner unchanged. The next non-duplicative task is the synthetic process-lifecycle harness; treat the potential orphaning only as a hypothesis until it is reproduced.
