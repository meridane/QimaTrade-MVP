# QIMA SECURITY — Run 31 (2026-12-02)

## Scope

Repair the disposable security-fixture runner after the first attempt to run its complete Decision Tree/RLS suite on both PostgreSQL 16 and 17.6 failed before Docker Compose could create the fixture container.

- Repository: `meridane/QimaTrade-MVP`
- Mission branch: `work/qima-security-error-boundary-20261127-0441`
- Code commit: `7372aa79cb8f9b2f2e0113fe9e3337598b06a90d`
- PR #27 documentation HEAD: `c6dd84e40e70504798892483b81ed3dc089109c6`
- PR #26 remains OPEN / DRAFT / not merged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Initial repository and canonical-register check

PR #26 was re-read from GitHub before the change:

- OPEN, DRAFT, not merged, mergeable.
- Head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`.
- 2,570 commits ahead of main, 0 behind; 312 changed files.

The five latest commits were verified through the PR branch's commit list. The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was recovered through its exact Git blob `62402d582cf9f60b229b5214745d62507448fed7` after the ranged contents endpoint returned an empty body. The complete blob is 2,979,982 characters / 15,930 lines. Its latest recorded closeout is QA484 on 2026-11-27. No historical canonical-register content was changed in this mission.

PR #26 checks remain QIMA CI #2036 and CodeQL #1962 SUCCESS; Vercel Preview SUCCESS.

## Failure evidence — QIMA CI #2466

QIMA CI [#2466](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706943901) completed FAILURE on code commit `533492b13405e055b38d55f497634317eaddcd29`.

The Verify log establishes:

- 476/476 Playwright tests passed.
- The dependency audit outcome was `success`.
- The failure occurred at `sh scripts/test-qima-security-fixture.sh`.
- Docker Compose rejected the literal project name `qima-security-fixture-$` because `$` is not valid in a Compose project name.
- The cleanup handler then repeated the same invalid project name and reported a cleanup/check failure. The fixture's first Compose operation had already been rejected, so the log does not show a successful fixture startup.
- PostgreSQL 16 CREATE_OFFER integration and PostgreSQL 17.6 compatibility jobs both completed SUCCESS.
- CodeQL [#2388](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706943711) completed SUCCESS.

This is a runner configuration defect, not a failing RLS assertion and not evidence of a Production vulnerability.

## Code correction

File: `scripts/test-qima-security-fixture.sh`

Commit: [`7372aa79`](https://github.com/meridane/QimaTrade-MVP/commit/7372aa79cb8f9b2f2e0113fe9e3337598b06a90d)

The invalid literal project name was replaced with explicit, deterministic, valid names selected by the existing image allowlist:

- `postgres:16` → `qima-security-fixture-pg16`
- `postgres:17.6` → `qima-security-fixture-pg176`

The two runs now use distinct Compose project names, so their containers, networks and named volumes remain isolated. The image allowlist and sequential self-invocation behavior are unchanged. No shared workflow file was changed.

The commit diff is limited to the project-name selection in the runner.

A local shell smoke check exercised the two image-to-project-name mappings and confirmed both generated names contain only Compose-allowed characters. The case fragment also passed `sh -n`. This is not a substitute for executing the full Docker fixture.

## New validation

- QIMA CI [#2467](https://github.com/meridane/QimaTrade-MVP/actions/runs/46720365823) remains IN PROGRESS on code commit `7372aa79`.
- At the latest check, the Verify, PostgreSQL 16 and PostgreSQL 17.6 jobs were still active. The prepared-transaction assertion jobs completed SUCCESS; the injected setup/cleanup failure jobs concluded FAILURE by design, and the skipped-result job was SKIPPED by design.
- CodeQL [#2389](https://github.com/meridane/QimaTrade-MVP/actions/runs/46720365952) completed SUCCESS on `7372aa79`.
- Vercel Preview for code commit `7372aa79` is SUCCESS. The later documentation-only PR #27 head `c6dd84e4` has a separate Preview still PENDING.

No success is attributed to the corrected dual-version fixture until #2467 completes and its Verify log confirms both Compose projects and fixture assertions.

## Other mission checkpoints at this run

- TESTS PR #28: QIMA CI #2463 completed SUCCESS; Verify reports 482/482 Playwright. PostgreSQL CREATE_OFFER jobs and CodeQL #2385 completed SUCCESS. The source-level session write-boundary test covers the server helpers, routes and both Decision Tree pages.
- QUALITY PR #30: QIMA CI #2464 completed SUCCESS; Verify reports 457/457 Playwright, including first-Tab → International Market and second-Tab → South Korea. PostgreSQL CREATE_OFFER jobs and CodeQL #2386 completed SUCCESS. Manual NVDA/VoiceOver remains outstanding.
- PERFORMANCE PR #31: no files changed in this run. The prior QA486 synthetic PostgreSQL baseline remains the reference; staging HTTP/PostgREST measurements are still unavailable.

## Branch isolation

The four mission branches were compared directly with PR #26 head `61002cb2`:

- SECURITY: 344 commits ahead, 0 behind.
- TESTS: 183 ahead, 0 behind.
- QUALITY: 200 ahead, 0 behind.
- PERFORMANCE: 153 ahead, 0 behind.

The changed-file sets across the six mission pairs have zero intersections. The temporary mission base `ci/qima-mission-validation-base-20261127` is two commits ahead of PR #26; mission branches remain directly derived from the PR #26 head and are not behind it. No rebase, cherry-pick, merge, or PR-base change was performed.

## Risks and limits

- The earlier PostgreSQL 17.6 fixture characterized cross-tenant and cross-version session-reference rejection after the additive migration.
- The disposable fixture also characterized that deleting an owned session cascades to observations/transitions despite direct history-table DML revokes. This does not establish Production grants or configuration.
- Direct session-status update remains a separate product-contract decision.
- No Supabase Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was changed or applied.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
