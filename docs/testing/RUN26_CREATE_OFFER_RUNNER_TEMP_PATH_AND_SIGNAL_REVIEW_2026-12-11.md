# RUN26 — CREATE_OFFER runner shared temporary paths and interruption review

Date: 2026-12-11 18:49 KST  
Base inspected: `fix/create-offer-status-contract` at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Source: `tests/sql/run-create-offer-integration.sh`, blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`

## Scope

Read-only source inspection of the PostgreSQL integration runner. No database was contacted and no runtime test was executed.

## Observations

- The runner contains 9,539 lines.
- 22 PostgreSQL client commands are launched in the background.
- 29 explicit `wait` statements are present.
- Four EXIT traps are installed for QA103–QA106 at lines 791, 1086, 1943 and 2322; each is removed at the end of its local scenario (lines 988, 1281, 2158 and 2554).
- There is no global EXIT/INT/TERM trap after the final local trap is removed.
- 333 references use absolute shared names under `/tmp/qima-...` (for example `/tmp/qima-concurrent-1.log` and `/tmp/qima-qa429-first.log`).
- No `kill`, `pkill` or `pgrep` command occurs in the runner.

## Risk classification

**Confirmed source properties:** fixed global temporary filenames; scoped EXIT cleanup only for QA103–QA106; background psql processes are used elsewhere and normally joined with `wait`.

**Unconfirmed operational hypotheses:**
1. Two invocations of this runner on the same host at the same time could overwrite/read each other's fixed `/tmp/qima-*.log` files. The current hosted CI jobs may be isolated on separate runners; this inspection does not establish an actual collision.
2. An interrupt or unexpected parent-shell exit outside the four scoped cleanup windows may leave a child psql process running. No orphan process was observed; no signal-injection experiment was run.

These observations do not establish a production defect or security vulnerability.

## Next safe experiment

On an isolated disposable PostgreSQL environment, run two copies of the harness concurrently with distinct invocation identifiers and inject INT/TERM while a child psql is waiting. Record child PIDs, exit statuses and log ownership. Do not point the experiment at Supabase or any persistent database.

## Decision

No runner change is made in this cycle. Replacing 333 paths and introducing global signal cleanup without a runtime harness would be too broad and could interfere with the existing QA103–QA106 cleanup behavior.

No Supabase data, schema, migrations, secrets, grants or RLS policies were accessed or changed. No Production deployment, merge, force-push or branch-protection change was performed.
