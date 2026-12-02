# QIMA SECURITY — Run 42
Date: 2026-12-02 (Asia/Seoul)

## Verified starting state

- PR #26: OPEN / DRAFT / not merged / mergeable=true; head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`; 2,570 commits ahead, 0 behind; 312 changed files (98,801 additions / 266 deletions).
- The last five PR #26 commits were fetched individually: `61002cb2` (canonical CI #2035 closeout), `1c3495ba` (QA484 CI #2033 closeout), `ee95eb88` (QA484 Verify/CodeQL record), `eddb7d46` (QA484 test documentation), and `8108adac` (malformed FAILED route regression).
- PR #26 checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- Canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from branch `fix/create-offer-status-contract`, blob `62402d582cf9f60b229b5214745d62507448fed7`: 2,979,982 characters / 15,930 lines. The header says last verification 2026-11-24 and the final historical checkpoint is QA484 (2026-11-27). No canonical history was rewritten.

## SECURITY branch and prior ACL validation

- Branch: `work/qima-security-error-boundary-20261127-0441`.
- PR #27 before this run: OPEN / DRAFT / not merged; temporary base `ci/qima-mission-validation-base-20261127`; previous documentation HEAD `1aca2065c22d8a2ebae1bf5a7f0fb4849e4bf816`.
- The preceding ACL migration commit `7073198be32b8526d46839546227f563deae5652` restricts EXECUTE on `public.dt_select_product_master(uuid,uuid,uuid)` to `authenticated`, revoking from PUBLIC and anon. It is branch-local and has not been applied to Supabase Production.
- QIMA CI #2493 (`46818418319`) completed SUCCESS: 487/487 Playwright passed; TypeScript, npm audit, build, Chromium, isolated SECURITY fixture, PostgreSQL 16 and PostgreSQL 17.6 succeeded. The PostgreSQL logs explicitly show the new ACL assertion PASS on both versions. CodeQL #2415 (`46818418320`) SUCCESS. This validates the ACL migration/fixture, not the new behavior fixture in this run.

## New functional RPC fixture

New test commit: `c5143a3f4c0f3100ec2bef948638ef5301573606`.

File:
- `supabase/fixtures/qima_dt_select_product_master_behavior.sql`

The fixture executes the real `dt_select_product_master` function as the synthetic `authenticated` role under the canonical Decision Tree RLS policies. It creates a second user who is a member of the same tenant but does not own the tested session, and synthetic active/inactive products and subcategories.

Assertions cover:
1. A different member of the same tenant cannot select another user's session; expected `SESSION_NOT_FOUND`.
2. A mismatched `p_user_id` cannot select the owner's session; expected `SESSION_NOT_FOUND`.
3. A missing product and an inactive product both return `PRODUCT_MASTER_NOT_FOUND`.
4. An active product outside the current node's canonical subcategory returns `PRODUCT_MASTER_NOT_IN_CLASSIFICATION`.
5. A valid active product selected by the owner returns the exact expected JSON and persists `selected_product_master_id` plus `status='completed'`.

All synthetic users, memberships, subcategories, products, session state and temporary grants are inside one explicit transaction ending in ROLLBACK. The fixture runs only in the disposable `qima_dt_submit_test` database.

Runner integration commit: `2d7b1c887654c988f1fe96b1065c6d8aeb505e97`.

File:
- `scripts/test-qima-security-fixture.sh`

The runner now checks that the behavior fixture exists and executes it after the synthetic seed and before the existing membership-revocation race test. No application code or migration changed in this run.

## Validation of the new fixture

- Fixture-only commit `c5143a3f`: QIMA CI #2494 (`46826360526`) was IN PROGRESS at the latest read; this commit adds the fixture but the runner integration is in the following commit, so #2494 does not execute the new behavior fixture.
- Runner commit `2d7b1c88`: QIMA CI #2495 (`46826375583`) was PENDING with no jobs published at the latest read. CodeQL #2417 (`46826375563`) was IN PROGRESS. Vercel combined status was PENDING.
- The new behavior fixture has therefore **not yet been executed** by CI. No local Docker/PostgreSQL test was run in this execution. Do not claim its assertions pass until #2495 completes on PostgreSQL 16 and 17.6.
- Expected injected prepared-transaction setup/cleanup FAILURE jobs and the SKIPPED-result harness remain intentional; their assertion jobs must remain SUCCESS.

## Other independent missions

- TESTS: branch `work/qima-tests-publish-runtime-20261127-0441`, PR #28, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`. Run24 confirms code/test commit `6259a268`, QIMA CI #2463 SUCCESS (482/482 Playwright), PostgreSQL 16/17.6 SUCCESS, CodeQL #2385 SUCCESS. No files changed. Product decision on `ActionContext.idempotencyKey` retention remains open.
- QUALITY: branch `work/qima-quality-review-20261127-0441`, PR #30, HEAD `98bcdd1d177a71d9cb47af758689f5f21d0101db`. Run23 confirms code/test commit `6639e85b`, QIMA CI #2464 SUCCESS (457/457 Playwright), PostgreSQL 16/17.6 SUCCESS, CodeQL #2386 SUCCESS. Manual NVDA, VoiceOver and TalkBack tests remain NOT RUN.
- PERFORMANCE: branch `work/qima-performance-baseline-20261127-0441`, PR #31, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`. Run29 confirms code/test commit `84f01940`, QIMA CI #2470 SUCCESS (441/441 Playwright), PostgreSQL 16/17.6 SUCCESS, CodeQL #2392 SUCCESS. Synthetic AST/SQL timings are not real application latency; authorized staging profiling remains unavailable.

## Isolation

- PR #26 HEAD and merge-base for all four mission branches: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- SECURITY: 386 commits ahead / 0 behind, 78 changed files.
- TESTS: 184 ahead / 0 behind, 18 changed files.
- QUALITY: 201 ahead / 0 behind, 22 changed files.
- PERFORMANCE: 156 ahead / 0 behind, 25 changed files.
- All six pairwise changed-file intersections are empty.
- PRs #27, #28, #30 and #31 remain OPEN / DRAFT / unmerged and target only the temporary validation base. No rebase, cherry-pick, cross-branch merge or base change was performed.

## Next priorities

1. Close QIMA CI #2495 and verify the new `dt_select_product_master` behavior fixture on PostgreSQL 16 and 17.6, along with Playwright, TypeScript, build and CodeQL.
2. If the functional fixture passes, add a separate synthetic membership-revocation timing characterization for this invoker RPC. The current function locks the session row but does not explicitly lock the membership row; the effect of a concurrent membership deletion is a hypothesis until tested.
3. Preserve the existing session status/delete/cascade observations as CHARACTERIZATION only. A retention/audit policy decision is required before changing them.
4. Keep TESTS blocked on idempotency-key retention, QUALITY on manual screen-reader environments, and PERFORMANCE on an authorized non-production profiling environment.

## Safety

- No Supabase Production data/schema, migration deployment, secret, grant, persistent RLS policy or configuration was changed.
- The existing EXECUTE migration remains branch-local. New fixture grants and all synthetic rows are rolled back in the disposable test database.
- No Production deployment, PR merge, force-push, rebase, cherry-pick, cross-mission merge or protection-rule change was performed.


## Post-publication assertion hardening — 2026-12-02

- Review of the positive RPC response assertion found that SQL's nullable `<>` could evaluate to NULL when a JSON field was missing, which PL/pgSQL would not treat as true in an IF condition. The four response-field comparisons now use `IS DISTINCT FROM`, so missing/null fields fail deterministically.
- Test-only follow-up commit: `2256ae2bb30e2bf0a583cb97642db3882fe0b409` in `supabase/fixtures/qima_dt_select_product_master_behavior.sql`. No application code, migration or runner behavior changed in this follow-up.
- QIMA CI #2495 (`46826375583`) on the prior runner commit was **CANCELLED before jobs were published** after the next commit superseded its HEAD; no test result is attributed to it.
- CodeQL #2417 (`46826375563`) on the prior runner commit completed **SUCCESS**.
- QIMA CI #2496 (`46826628828`) on `2256ae2b` is **PENDING** with no jobs published at the latest read. CodeQL #2418 (`46826628841`) is **IN PROGRESS**. Vercel Preview is **PENDING**.
- Older QIMA CI #2494 (`46826360526`) on fixture-only commit `c5143a3f` remains **IN PROGRESS**. That commit added the behavior fixture before the runner was wired to execute it; therefore #2494 cannot validate the new behavior assertions. The next relevant result is #2496, which includes both the fixture and runner integration.


## SQL fixture syntax correction — 2026-12-02

- QIMA CI #2496 (run `46826628828`) completed with the SECURITY fixture step failing on PostgreSQL 16 at the mismatched-`p_user_id` negative assertion. The cause was an unescaped apostrophe in the test-only PL/pgSQL exception text (`another user's session`), producing a SQL syntax error before the RPC behavior assertion ran.
- Corrected the diagnostic wording to `a session owned by another user` in `supabase/fixtures/qima_dt_select_product_master_behavior.sql`; no assertion condition, RPC call, grant, migration, or application behavior changed.
- Correction commit: `409dc0783b9fb35d3a87ca77e4ac96757d671fb6`. A fresh QIMA CI run is required; the failed run does not establish any RPC authorization result for the new behavior fixture.
- The PostgreSQL 16/17.6 CREATE_OFFER integration jobs in #2496 succeeded, but they do not substitute for the failed SECURITY fixture step. The intentionally failing prepared-transaction harness jobs and their successful assertion jobs remain expected.


## RLS dependency grants in the select-product behavior fixture — 2026-12-02

- QIMA CI #2498 (run `46838668177`) executed 487/487 Playwright tests successfully; TypeScript, dependency audit and production build succeeded. CodeQL #2419 (`46838668355`) and Vercel Preview succeeded.
- The disposable SECURITY fixture then reached the wrong-classification RPC case and failed with `permission denied for table dt_trees`. The real `dt_nodes` SELECT policy traverses `dt_tree_versions` and `dt_trees`; the synthetic `authenticated` role had SELECT on `dt_nodes` but not on those policy dependencies. This was a fixture privilege-model omission, not evidence of a production authorization bypass.
- Added transaction-scoped SELECT grants on `public.dt_trees` and `public.dt_tree_versions` to the behavior fixture. The fixture ends with ROLLBACK; no migration, runtime code, or persistent grant changed.
- Test-harness correction commit: `4a24b88c802e4905de0e6c29d50ca6d0976efbc3`. A fresh QIMA CI run is required to validate the corrected fixture on PostgreSQL 16 and 17.6. The PostgreSQL CREATE_OFFER jobs from #2498 were still in progress at the time of this correction and are not claimed as complete.
