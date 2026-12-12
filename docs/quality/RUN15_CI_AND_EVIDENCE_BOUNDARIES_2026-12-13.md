# RUN15 — CI and evidence boundaries

Date: 2026-12-13 (KST)  
PR: #26  
Observed PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Base SHA: `0d35c13db81019867fe9929420b0a6916285fbf6`

## PR baseline

GitHub returned PR #26 as OPEN, DRAFT, not merged, and mergeable. The compare endpoint reports 2,570 commits ahead and zero behind. PR metadata reports 312 changed files.

## Workflow behavior

The reviewed `.github/workflows/ci.yml` has `paths-ignore: docs/**` for push and pull_request events. Therefore documentation-only commits do not trigger those event workflows. It also declares `workflow_dispatch`.

Do not interpret the absence of a push workflow for documentation-only changes as a test pass. The workflow runs attached to the baseline SHA are historical evidence for that SHA only.

## Baseline checks

The commit-scoped workflow lookup returned two completed successful runs:

- QIMA CI — success.
- QIMA CodeQL Security — success.

The commit status endpoint separately returned Vercel deployment success. These are baseline results, not validations of this new documentation commit.

## Register provenance

The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was fetched at the observed PR HEAD. Blob SHA: `62402d582cf9f60b229b5214745d62507448fed7`; content length returned: 2,979,982 characters. Its header says last verification 24 November 2026 (KST), so its operational observations are historical, not a live Production snapshot.

## Next quality action

For the next application-code change, run the relevant local targeted checks and ensure a pull_request workflow actually executes against that code SHA. Keep documentation-only evidence clearly labelled and do not infer runtime validation from it.

## Safety

This branch contains documentation only. PR #26, its source branch, Production, and repository protection settings were not modified.
