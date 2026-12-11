# RUN37 — CREATE_OFFER TERM child-cleanup test

Date: 2026-12-12 04:49 KST

## Scope
- Base: PR #26 verified HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Mission: TESTS only.
- No production database, migration, secret, grant, RLS policy, deployment, PR merge, force-push, or branch-protection change.

## Change
- Added `tests/ci/test-qima-runner-term-child-cleanup.sh`.
- Added one Verify step in `.github/workflows/ci.yml` to execute it.
- The harness uses a temporary directory, starts a synthetic parent and child, sends TERM to the parent, and checks parent exit 143, recorded cleanup status, and that the child is no longer running (a transient zombie is accepted as not executing).

## Validation
- `bash -n tests/ci/test-qima-runner-term-child-cleanup.sh`: PASS.
- Direct execution in the working container: PASS; output confirmed exit 143 and child no longer active.
- GitHub Actions for the new branch commit: pending/not yet confirmed at report creation. Do not infer CI success from local execution.
- INT is not covered. The prior exploratory INT attempt was inconclusive and is intentionally excluded.
- This is a synthetic lifecycle test; it does not prove the production CREATE_OFFER runner leaks or terminates child processes incorrectly.

## Next
1. Wait for and inspect the Verify run on this branch.
2. Add INT coverage only after a reliable shell signal-delivery design is established.
3. Adapt the harness to the actual CREATE_OFFER runner using disposable PostgreSQL, before changing runner cleanup.
