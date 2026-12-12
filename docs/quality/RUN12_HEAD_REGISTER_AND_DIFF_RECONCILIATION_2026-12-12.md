# RUN12 — PR head and register reconciliation

Date: 2026-12-12 (KST)

## Live PR metadata

PR #26 is OPEN, DRAFT, not merged, and mergeable=true. Head branch: `fix/create-offer-status-contract`; head SHA: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. Base branch: `main`; base SHA: `0d35c13db81019867fe9929420b0a6916285fbf6`. GitHub reports 2,570 commits ahead, zero behind, and 312 changed files. Last PR update reported by GitHub: 2026-11-26 18:17:33 UTC.

## Recent history and CI

The last five commits returned by the PR commits endpoint end with the documentation closeouts through 2026-11-23; the current HEAD commit changes only `docs/QIMA_V1_FUNCTION_REGISTER.md`. Main's latest eight commits were inspected; its HEAD is the base SHA above.

For the exact PR HEAD, QIMA CI run #2036 and CodeQL run #1962 are completed SUCCESS. CI has nine jobs: PostgreSQL 16/17.6, Verify, and the prepared-transaction harness/assertion jobs. The two injected failure jobs conclude FAILURE by design; their separate assertions conclude SUCCESS. The skipped harness is SKIPPED as expected and its assertion passes. Vercel Preview status is SUCCESS in the recorded run evidence.

## Canonical register

Path: `docs/QIMA_V1_FUNCTION_REGISTER.md`
Blob SHA: `62402d582cf9f60b229b5214745d62507448fed7`
Fetched length: 2,979,982 characters. The tail contains the QA484 post-push closeout dated 2026-11-27 03:14 KST. The register records 435 Playwright tests, PostgreSQL 16 (48/48 steps), PostgreSQL 17.6 (33/33 steps), and the distinction between disposable fixtures and Production evidence.

## Reconciliation note

PR #26 has not advanced since the reported November 26 update, while main remains at its October 20 HEAD. The PR is 2,570 commits ahead because it contains a long accumulated history; it is not behind main. No rebase or code refactor is justified by this comparison alone. The 300-file Git compare listing and PR metadata's 312 changed files are different endpoint metrics and should not be conflated.

## Validation and limits

This report is documentation-only. Exact-head CI and CodeQL were fetched by SHA; no new CI run was triggered. No local runtime tests were run. No Production data, migrations, secrets, grants, RLS policies, deployments, merge, force-push, or protection settings were changed.
