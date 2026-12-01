# QIMA SECURITY — Run 32 (2026-12-02)

## Scope

Close the dual-version disposable Decision Tree/RLS fixture validation after repairing the Docker Compose project-name defect.

- Repository: `meridane/QimaTrade-MVP`
- Mission branch: `work/qima-security-error-boundary-20261127-0441`
- Code fix: [`7372aa79`](https://github.com/meridane/QimaTrade-MVP/commit/7372aa79cb8f9b2f2e0113fe9e3337598b06a90d)
- Previous documentation HEAD: `5a0565b95bc39a2f4d308ada184b3840ff137b52`
- PR #26 remains OPEN / DRAFT / not merged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Initial PR and canonical-register read

PR #26 was re-read before this closeout:

- OPEN, DRAFT, not merged, mergeable=true.
- Head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`.
- 2,570 commits ahead of main, 0 behind; 312 changed files.
- Latest five PR commits: `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, `8108adac`.
- QIMA CI #2036 and CodeQL #1962 are SUCCESS; Vercel Preview is SUCCESS.

The exact canonical-register blob `62402d582cf9f60b229b5214745d62507448fed7` was read in full through the Git blob endpoint: 2,979,982 characters and 15,930 lines. Its latest historical heading is QA484 post-push closeout (2026-11-27 03:14 KST). The canonical register was not changed; this companion records the new mission evidence.

## Previous failure and correction

QIMA CI #2466 failed before fixture startup because the Compose project name contained a literal dollar sign. The failure was in runner configuration, not in a policy assertion.

Code commit [`7372aa79`](https://github.com/meridane/QimaTrade-MVP/commit/7372aa79cb8f9b2f2e0113fe9e3337598b06a90d) changed the project-name mapping to:

- `postgres:16` → `qima-security-fixture-pg16`
- `postgres:17.6` → `qima-security-fixture-pg176`

No shared workflow file was changed.

## Final validation — QIMA CI #2467

[QIMA CI #2467](https://github.com/meridane/QimaTrade-MVP/actions/runs/46720755933) completed **SUCCESS** on HEAD `5a0565b95bc39a2f4d308ada184b3840ff137b52`.

Verify job `142909706336` completed SUCCESS:

- 476/476 Playwright tests passed.
- Dependency audit, TypeScript, Next.js production build and Chromium passed.
- The isolated QIMA security fixture passed.

The Verify log explicitly shows both Compose projects starting, becoming healthy, completing the Decision Tree/concurrency/two-tenant RLS assertions, and being removed with their networks and named volumes:

- PostgreSQL 16 project: `qima-security-fixture-pg16`; fixture completed at 2026-12-01 19:07:23 UTC.
- PostgreSQL 17.6 project: `qima-security-fixture-pg176`; fixture completed at 2026-12-01 19:08:29 UTC.

The log contains the cross-version rejection assertions for both synthetic users and both relevant INSERT/UPDATE paths. It also contains the two-tenant session-delete/cascade characterization on each PostgreSQL version. The runner cleanup removed both containers, networks and volumes.

Additional jobs:

- PostgreSQL 16 CREATE_OFFER integration: SUCCESS.
- PostgreSQL 17.6 CREATE_OFFER compatibility: SUCCESS.
- CodeQL [#2389](https://github.com/meridane/QimaTrade-MVP/actions/runs/46720755968): SUCCESS.
- Vercel Preview for the documentation HEAD: SUCCESS.

The prepared-transaction setup-failure and cleanup-failure jobs have FAILURE conclusions by design; their assertion jobs are SUCCESS. The skipped-result harness is SKIPPED by design and its assertion is SUCCESS. No unexpected failing job remains.

## Security findings — qualification

The disposable fixture confirms:

1. `dt_sessions` rejects cross-tenant and cross-version tree/node references for both synthetic users.
2. Under the fixture's modeled default DML grants, an authenticated owner can directly update its own session status.
3. Under those same modeled grants, an authenticated owner can delete its own session.
4. Deleting the session cascades to observations and transitions even after direct DML on those history tables is revoked.

These are PostgreSQL fixture characterizations only. They do not establish current Supabase Production grants, RLS policies, data exposure or exploitability. No Production vulnerability is declared confirmed.

## Remaining decision and next step

The product contract must decide whether session deletion is supported and whether observation/transition history must be retained. A separate decision is required for direct status UPDATE versus RPC-only transitions.

Until approved, do not change Production grants or policies. Next technical step is to prepare a narrowly scoped migration proposal and corresponding rollback-safe disposable tests only after the session lifecycle contract is approved.

## Safety

No Supabase Production data/schema, migration, secret, grant, RLS policy or persistent configuration was changed or applied. No Production deployment, PR merge, force-push or branch-protection change was performed.
