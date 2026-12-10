# RUN17 — CREATE_OFFER runner child-process cleanup review

Date: 2026-12-11 07:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Mission: TESTS  
Scope: static review only; no database was contacted.

## Evidence inspected

- `tests/sql/run-create-offer-integration.sh`, blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`, 9,539 lines.
- `.github/workflows/ci.yml`, blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.
- `tests/sql/function-execute-acl-regression.sql`, blob `b3d5721d9756b036d1a515d1788d017efad8f01e`.

## Confirmed static observations

1. The runner starts multiple background `psql` processes for concurrency scenarios. A source scan found 22 background launch statements in the reviewed file (including paired scenarios).
2. The script has scoped EXIT cleanup traps for injected QA103–QA106 trigger/function fixtures. Those traps are explicitly removed after successful cleanup.
3. The initial identical-request concurrency scenario starts two background clients at lines 154 and 156 and then polls lock state before waiting for both PIDs (waits at lines 192 and 194).
4. Several later scenarios use the same pattern: launch clients, poll for an expected lock snapshot, then wait. Some timeout/error paths wait for a first client, but there is no single runner-wide registry/trap that guarantees every outstanding client PID is reaped on every early exit.
5. CI runs this integration runner on disposable PostgreSQL 16 and 17.6 services, and separately runs catalog/privilege characterizations on both versions.

## Assessment

This is a **test-harness robustness hypothesis**, not a demonstrated product defect or security vulnerability. If the parent shell exits unexpectedly after starting a client but before its normal wait path, that client may continue briefly against the loopback disposable database. The GitHub Actions service is job-scoped, which limits persistence in CI; a local invocation against a developer's dedicated `qima_test` service could have a different cleanup lifetime.

No evidence was gathered that an orphaned process actually occurred. No Production endpoint is accepted by the runner's URL guard, and no database was contacted during this review.

## Recommended follow-up

Before changing the 9,539-line runner, add a focused shell-level harness test around a small extracted PID-cleanup helper, or first prototype a runner-wide child PID registry on an isolated branch. Preserve the existing QA103–QA106 cleanup behavior and test:
- normal completion;
- failure during lock polling;
- failure of one child while the other is still active;
- INT/TERM/EXIT cleanup;
- no double-wait or masking of the original exit status.

Do not implement a broad trap rewrite without targeted tests. Keep this work separate from SECURITY's ACL review and PERFORMANCE's latency benchmark.

## Validation status

- Static source inspection: completed.
- GitHub PR HEAD and CI/CodeQL reference runs: read at cycle start.
- Shell runtime test: not run.
- PostgreSQL runtime test: not run.
- No migrations, database rows, grants, policies, secrets, or Production resources were changed.
