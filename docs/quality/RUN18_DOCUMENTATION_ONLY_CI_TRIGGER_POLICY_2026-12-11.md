# RUN18 — Documentation-only CI trigger policy (2026-12-11)

## Verified baseline

- Repository: `meridane/QimaTrade-MVP`
- PR: #26, open, draft, not merged
- Head branch: `fix/create-offer-status-contract`
- Head SHA inspected: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Base: `main`
- Compare result: 2,570 commits ahead, 0 behind
- Canonical register inspected: `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob `62402d582cf9f60b229b5214745d62507448fed7`

## CI trigger finding

At the inspected HEAD:

- `.github/workflows/ci.yml` (blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`) declares `paths-ignore: ["docs/**"]` for both `push` on `main` and `pull_request` targeting `main`.
- `.github/workflows/codeql.yml` (blob `b7a9e3b4d635b641c81ff8d5f562d819d34fb9b4`) declares the same `docs/**` exclusion for those events.
- Both workflows retain `schedule` and `workflow_dispatch` triggers.

Therefore, a documentation-only commit under `docs/**` is intentionally excluded from the ordinary push/PR triggers for these two workflows. The absence of a new run after such a commit is expected, not a pending or failed check. Scheduled and manually dispatched runs remain separate trigger paths.

## Checks observed on the inspected PR HEAD

- QIMA CI run #2036: completed, success.
- QIMA CodeQL run #1962: completed, success.
- Combined commit status: Vercel success.

These are checks for the inspected HEAD; they do not validate later commits or any unexecuted runtime experiment.

## Scope and decision

- No workflow configuration was changed.
- No branch protection or required-check policy was changed.
- No application, SQL, migration, database, secret, grant, or RLS policy was changed.
- No CI result is inferred for this report commit.
- Future code/test commits should be expected to trigger the normal PR workflows; documentation-only commits should not be described as awaiting those workflows unless another trigger actually starts a run.

## Validation

Static source inspection only: the two workflow files and PR HEAD metadata were fetched from GitHub. No local shell, TypeScript, Playwright, PostgreSQL, or CodeQL execution was performed for this report.
