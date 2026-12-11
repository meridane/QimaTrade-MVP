# RUN27 — CREATE_OFFER runner temporary-file isolation review

Date: 2026-12-11 (KST)
Repository: `meridane/QimaTrade-MVP`
Reference PR: #26
Reference HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Work branch: `work/qima-tests-20261211-1949`

## Scope and evidence

Read-only review of:

- `tests/sql/run-create-offer-integration.sh` (blob `8b9f5d09ee43a28a3a75b453656f44e12d961099`)
- `.github/workflows/ci.yml` (blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`)
- Canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` (blob `62402d582cf9f60b229b5214745d62507448fed7`)

The runner writes concurrent SQL outputs to fixed paths:
`/tmp/qima-concurrent-1.log` and `/tmp/qima-concurrent-2.log`.
The CI workflow runs on `ubuntu-latest` and uses a concurrency group keyed by event and ref; PR runs set `cancel-in-progress: false`.

## Finding — bounded isolation concern

Fixed temporary filenames can collide if two copies of this runner execute in the same filesystem namespace at the same time (for example, two manual invocations in one persistent workspace). The inspected GitHub-hosted job uses an ephemeral hosted runner, so this source observation alone does not establish cross-run collision in normal hosted CI. The workflow concurrency group also constrains overlapping runs for the same event/ref.

Classification: **potential local/shared-runner collision; not reproduced; not a confirmed defect or security vulnerability.**

## Decision

No runner code changed. No attempt was made to run the integration runner because no disposable PostgreSQL service was provisioned in this execution. Do not replace paths or add traps without a controlled test of concurrent invocations and interruption cleanup.

## Validation and status

- PR #26 HEAD and metadata read from GitHub: OPEN, DRAFT, unmerged, mergeable; HEAD unchanged at the reference SHA above.
- QIMA CI run 2036: completed SUCCESS.
- CodeQL run 1962: completed SUCCESS.
- Static source review only; no shell execution, PostgreSQL runtime test, TypeScript test, or CI run was performed for this documentation-only change.
- This file is under `docs/**`, which the current workflow excludes from push and pull_request triggers; no new CI run is expected from this commit.

## Next test

On an explicitly disposable, persistent local test host, run two isolated runner invocations concurrently and verify that output files cannot be cross-read or overwritten. Then inject INT/TERM while child psql processes are active and assert that all recorded child PIDs terminate while the original exit status is preserved. Keep the test synthetic and never target Supabase Production.
