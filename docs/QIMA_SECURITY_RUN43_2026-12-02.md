# QIMA SECURITY — Run 43
Date: 2026-12-02 (Asia/Seoul)

## Verified starting state

- PR #26: OPEN / DRAFT / not merged / mergeable=true (mergeable_state=unstable); branch `fix/create-offer-status-contract`, base `main`; HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base SHA `0d35c13db81019867fe9929420b0a6916285fbf6`; 2,570 commits ahead / 0 behind; 312 changed files (98,801 additions / 266 deletions).
- The last five PR #26 commits were fetched from the head branch: `61002cb2` (canonical CI #2035 closeout), `1c3495ba` (QA484 CI #2033 closeout), `ee95eb88` (QA484 Verify/CodeQL record), `eddb7d46` (QA484 regression note), and `8108adac` (malformed FAILED route regression).
- PR #26 checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- The current `main` SHA is `0d35c13db81019867fe9929420b0a6916285fbf6`.
- Canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` was read in full from PR #26 branch, blob `62402d582cf9f60b229b5214745d62507448fed7`: 2,979,982 characters / 15,930 lines. Its header still says last verification 2026-11-24 and its last historical checkpoint is QA484 (2026-11-27). No canonical history was rewritten.

## Previous SECURITY fixture closeout

- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- Starting branch/PR #27 HEAD: `5ac2fdcb6861fa0b30512444234aaef2bdc97280`; PR #27 OPEN / DRAFT / not merged, targeting only `ci/qima-mission-validation-base-20261127`.
- QIMA CI #2499 (`46839259635`) on code/test commit `4a24b88c802e4905de0e6c29d50ca6d0976efbc3` completed SUCCESS. Verify reported 487 Playwright tests passed (38.2s), TypeScript, dependency audit, Next.js production build, Chromium, and the isolated QIMA security fixture succeeded.
- The #2499 Verify log contains the `dt_select_product_master` ACL assertion and behavior-fixture PASS notices twice, and the complete disposable QIMA security-contract / Decision Tree concurrency / two-tenant RLS fixture completed twice. The runner invokes PostgreSQL 16 and PostgreSQL 17.6 separately; both executions completed successfully.
- CREATE_OFFER PostgreSQL 16 and PostgreSQL 17.6 integration jobs in #2499 completed SUCCESS. The prepared-transaction setup/cleanup jobs reported their injected FAILURE outcomes by design; their separate assertion jobs succeeded. The skipped-result harness was SKIPPED as expected and its assertion job succeeded.
- CodeQL #2420 (`46839259602`) completed SUCCESS. Vercel Preview for the prior documentation HEAD `5ac2fdcb` was SUCCESS.
- This closes the earlier select-product behavior fixture issue: the missing/mismatched/inactive/wrong-classification cases and valid owner selection are now verified on both PostgreSQL versions. It does not establish anything about live Supabase Production.

## New membership-revocation hardening

### Code-review hypothesis

- The canonical `dt_select_product_master` RPC was SECURITY INVOKER and locked the session row with `FOR UPDATE`, but unlike the hardened `dt_submit_answer` RPC it did not explicitly revalidate and retain the caller's exact `dt_memberships` row.
- Under concurrent membership deletion, the initial session lookup and a later RLS-protected UPDATE can observe different statement snapshots. A stale authorization decision or a success response after a zero-row UPDATE was a plausible race to characterize.
- This is a code-review hypothesis only. No pre-fix two-connection reproduction was run, and no Production behavior or vulnerability is claimed as confirmed.

### Additive migration

Commit: `64b8c3ce554006b58c32527e0571d400165607a8`

File:
- `supabase/migrations/20261202180000_revalidate_dt_select_product_master_membership.sql`

The migration adds `public.dt_lock_tenant_membership(uuid,uuid)` as a narrowly scoped VOLATILE SECURITY DEFINER helper with pinned `search_path=public`. It verifies `auth.uid() = p_user_id`, locks only that user's exact tenant-membership row with `FOR KEY SHARE`, and returns a boolean without exposing membership data.

The migration then replaces `dt_select_product_master` while keeping it SECURITY INVOKER. After locking the session, the RPC calls the helper; a missing/revoked membership returns the existing non-disclosing `SESSION_NOT_FOUND`. The RPC also checks `FOUND` after the RLS-protected session UPDATE, preventing a success response if no row was updated.

EXECUTE on the helper and RPC is revoked from PUBLIC/anon and granted to authenticated. The migration is branch-local and has not been applied to Supabase Production.

### ACL assertions

Commit: `13684ee602c8fde146578f4b826e9cc6453095c7`

File:
- `supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql`

The disposable ACL fixture now asserts:
- `dt_select_product_master` remains SECURITY INVOKER with pinned search_path and authenticated-only EXECUTE.
- `dt_lock_tenant_membership` is VOLATILE SECURITY DEFINER with pinned search_path.
- The helper source binds `auth.uid()` and contains `FOR KEY SHARE`.
- authenticated can execute it; anon and PUBLIC cannot.

### Two-connection regression

Commit: `7c31c8086884dbafcea9481444c92ebda633ad8d`

New file:
- `tests/sql/test-dt-select-product-master-membership-revocation-race.sh`

The test uses a separate synthetic session so the existing `dt_submit_answer` race test retains its original seed session. It covers two phases in the disposable database:

1. Hold the select-product session row, start the authenticated RPC, wait until it is blocked, delete membership, release the row lock, then require `SESSION_NOT_FOUND` and unchanged session state.
2. Run a successful select-product call in an open transaction, hold the transaction after the RPC returns, and require a concurrent membership DELETE to time out while `FOR KEY SHARE` is held. After commit, delete membership and require a later call to fail without changing the committed selection. The shared synthetic membership is restored for the following dt_submit_answer race fixture.

All rows and grants exist only in the disposable `qima_dt_submit_test` database, which the runner drops. No Supabase Cloud connection is used.

### Runner integration

Commit: `7524e7bd77905f5d1f4392fdbb1c6f00903dcaaa`

File:
- `scripts/test-qima-security-fixture.sh`

The runner now checks for the new migration and race script, applies the migration before the ACL assertions, and runs the select-product membership race before the existing dt_submit_answer membership race. The top-level runner already repeats the complete fixture on PostgreSQL 16 and PostgreSQL 17.6.

## Validation of the new change

- QIMA CI #2500 (`46845395257`) was started on migration-only commit `64b8c3ce`; it was still IN PROGRESS at the latest read and did not include the final runner integration.
- QIMA CI #2501 (`46845431531`) on ACL-fixture commit `13684ee6` was CANCELLED when the next commit superseded it; no test result is attributed to that run.
- QIMA CI #2502 (`46845511123`) on race-script commit `7c31c808` was CANCELLED when the runner commit superseded it; no test result is attributed to that run.
- QIMA CI #2503 (`46845571898`) on current runner HEAD `7524e7bd` is PENDING with no jobs published at the latest read. This is the first run that includes the migration, ACL assertions, race script and runner integration together.
- CodeQL #2421 on migration commit `64b8c3ce` completed SUCCESS. CodeQL #2422/#2423 on superseded commits and CodeQL #2424 on current HEAD were still IN PROGRESS at the latest read.
- The new two-connection test has **not yet been executed** by CI. No local Docker/PostgreSQL test was run in this execution. Do not claim the new race assertions pass until QIMA CI #2503 completes and its Verify logs show both PostgreSQL 16 and 17.6 fixture passes.

## Other independent missions

- TESTS: branch `work/qima-tests-publish-runtime-20261127-0441`, PR #28, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`; 184 commits ahead / 0 behind, 18 changed files. Last complete code/test validation remains QIMA CI #2463 SUCCESS (482/482 Playwright), PostgreSQL 16/17.6, TypeScript, audit, build and CodeQL #2385. Product decision on `ActionContext.idempotencyKey` retention remains open. No files changed in this run.
- QUALITY: branch `work/qima-quality-review-20261127-0441`, PR #30, HEAD `98bcdd1d177a71d9cb47af758689f5f21d0101db`; 201 ahead / 0 behind, 22 changed files. Last complete code/test validation remains QIMA CI #2464 SUCCESS (457/457 Playwright), PostgreSQL 16/17.6, TypeScript, build and CodeQL #2386. Manual NVDA, VoiceOver and TalkBack tests remain NOT RUN. No files changed in this run.
- PERFORMANCE: branch `work/qima-performance-baseline-20261127-0441`, PR #31, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`; 156 ahead / 0 behind, 25 changed files. Last complete code/test validation remains QIMA CI #2471 SUCCESS (441/441 Playwright), PostgreSQL 16/17.6, TypeScript, build and CodeQL #2393. Synthetic SQL/AST measurements are not real application latency; authorized staging profiling remains unavailable. No files changed in this run.

## Isolation

- PR #26 HEAD and merge-base for all four mission branches: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- SECURITY current HEAD: `7524e7bd77905f5d1f4392fdbb1c6f00903dcaaa`, 397 commits ahead / 0 behind, 81 changed files.
- TESTS: 184 ahead / 0 behind, 18 changed files.
- QUALITY: 201 ahead / 0 behind, 22 changed files.
- PERFORMANCE: 156 ahead / 0 behind, 25 changed files.
- All six pairwise changed-file intersections are empty.
- PRs #27, #28, #30 and #31 remain OPEN / DRAFT / unmerged and target only `ci/qima-mission-validation-base-20261127`. No rebase, cherry-pick, cross-branch merge or base change was performed.

## Next priorities

1. Close QIMA CI #2503 and inspect the new two-connection select-product membership race on both PostgreSQL 16 and 17.6. Confirm the fail-closed phase, the held-key-share phase, cleanup, and all existing SECURITY assertions.
2. If #2503 fails, inspect the exact PostgreSQL job log before changing the migration or test; do not infer a production vulnerability from a fixture failure.
3. After the concurrency test is green, review other invoker RPCs for the same membership-lock pattern, one function at a time.
4. Keep TESTS blocked on the idempotency-key retention decision, QUALITY on real screen-reader environments, and PERFORMANCE on an authorized non-production profiling environment.

## Safety

- No Supabase Production data/schema, migration deployment, secret, grant, persistent RLS policy or configuration was changed.
- The new migration exists only on the SECURITY branch. Fixture grants and synthetic rows are isolated to disposable PostgreSQL containers and databases.
- No Production deployment, PR merge, force-push, rebase, cherry-pick, cross-mission merge or protection-rule change was performed.


## Post-publication snapshot

- The four SECURITY code/test commits are `64b8c3ce` (migration), `13684ee6` (ACL assertions), `7c31c808` (two-connection race script), and `7524e7bd` (runner integration). The documentation-only closeout is `32c77888`.
- PR #27 now points to `32c778885cfbfbc833950fa1cbfeacb6ac5039b2`, remains OPEN / DRAFT / unmerged / mergeable=true (mergeable_state=unstable), and has 398 commits ahead / 0 behind with 82 changed files. No review or review-comment records are present.
- QIMA CI #2500 (`46845395257`) on migration-only commit `64b8c3ce` remains IN PROGRESS. Its Verify and PostgreSQL jobs are still running; this run predates the new race script and runner integration.
- QIMA CI #2503 (`46845571898`) on complete code/test HEAD `7524e7bd` remains PENDING with no jobs published, waiting behind #2500. It is the required validation for the new membership-lock migration, ACL assertions, and two-connection regression.
- CodeQL #2424 (`46845571852`) on `7524e7bd` completed SUCCESS. Vercel Preview for code/test HEAD `7524e7bd` is SUCCESS; the documentation-only HEAD `32c77888` currently has Vercel PENDING.
- PR #26 remains unchanged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, OPEN / DRAFT / not merged / mergeable=true. All six pairwise mission-file intersections remain empty.


## Final branch snapshot for this run

- After the Run43 post-publication note, PR #27 advanced through one additional documentation-only commit. Its verified head at this read is `446a1a3025cb7b5b64fbfd61d61788d039e9a041`; PR #27 remains OPEN / DRAFT / unmerged / mergeable=true (mergeable_state=unstable), 399 commits ahead / 0 behind, 82 changed files.
- The executable code/test head remains `7524e7bd77905f5d1f4392fdbb1c6f00903dcaaa`. Vercel Preview for that code/test head is SUCCESS. CodeQL #2424 on that head is SUCCESS.
- QIMA CI #2500 remains IN PROGRESS on migration-only commit `64b8c3ce`; it predates the new runner integration. QIMA CI #2503 remains PENDING with no jobs published on the complete code/test head `7524e7bd`. No result for the new race test is claimed.
- Vercel for the documentation HEAD was PENDING at the latest read. This does not change the successful Preview status for the code/test commit.
- This is a documentation-only update; no further application or test source changed after `7524e7bd`.
