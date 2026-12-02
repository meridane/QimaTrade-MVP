# QIMA SECURITY — Run 41
Date: 2026-12-02 (Asia/Seoul)

## Verified starting state

- PR #26: OPEN / DRAFT / not merged; head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`; 2,570 commits ahead, 0 behind; 312 changed files (98,801 additions / 266 deletions); GitHub reports mergeable=true.
- Last five PR #26 commits verified through the Git parent chain: `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, `8108adac`.
- PR #26 checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel Preview SUCCESS.
- Canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` read from the exact branch Blob `62402d582cf9f60b229b5214745d62507448fed7`: 2,979,982 characters / 15,930 lines. Its header still says last verification 2026-11-24; its final appended checkpoint is QA484 from 2026-11-27. It is stale relative to the 2026-12-02 PR head; this run records a companion journal and does not rewrite the large canonical history.

## SECURITY branch and previous validation

- Branch: `work/qima-security-error-boundary-20261127-0441`.
- PR #27 remains OPEN / DRAFT / not merged; base is the temporary `ci/qima-mission-validation-base-20261127`, not `main`.
- Before this run, SECURITY HEAD was `63f0048ddd5e4ecc8bc9c9366bff8f21e101a6de`, whose merge base with PR #26 is exactly `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Previous UUID-validation code/test commit `31afa260b64edbac731866529365652c8d2c41d9` completed QIMA CI #46808827805 SUCCESS. Verify log reports 487 Playwright passed (35.9s), TypeScript, npm audit, production build, Chromium and isolated security fixture SUCCESS; PostgreSQL 16 and 17.6 jobs SUCCESS. CodeQL #46808827845 SUCCESS; Vercel Preview SUCCESS.
- The 487-test result validates the prior malformed-UUID, malformed-JSON and public-error cases. It does not validate the new ACL migration below.

## New least-privilege finding

The source migration `supabase/migrations/20260829093000_persist_selected_product_master.sql` creates `public.dt_select_product_master(uuid,uuid,uuid)` as SECURITY INVOKER, pins `search_path=public`, and grants EXECUTE to `authenticated`, but does not revoke PostgreSQL's default function EXECUTE privilege from PUBLIC.

Unless altered by a separate default-privilege configuration, PostgreSQL's default function ACL grants EXECUTE to PUBLIC. The `anon` role therefore inherits the ability to invoke this SECURITY INVOKER function. This is an over-broad EXECUTE ACL in the migration source. It is not evidence of a data read, authorization bypass, or exploitable Production vulnerability: the function remains SECURITY INVOKER and underlying table privileges/RLS still apply.

## Branch-local hardening change

New code/test commit: `7073198be32b8526d46839546227f563deae5652`.

Files changed:
- `supabase/migrations/20261202143000_restrict_dt_select_product_master_execute.sql`
- `supabase/fixtures/qima_dt_select_product_master_preflight.sql`
- `supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql`
- `scripts/test-qima-security-fixture.sh`

The additive migration revokes all privileges on the exact RPC signature from PUBLIC and anon, then grants EXECUTE to authenticated. The migration is committed only to the SECURITY work branch; it has not been applied to Supabase Production.

The disposable fixture creates only the minimal synthetic `subcategories` and `product_masters` catalog dependencies needed to apply the real product-selection migration. It then asserts:
- the RPC remains SECURITY INVOKER;
- `search_path=public` remains pinned;
- authenticated retains EXECUTE;
- anon does not have EXECUTE;
- the function ACL has no PUBLIC EXECUTE entry.

The existing `scripts/test-qima-security-fixture.sh` now applies this setup and assertion in the disposable `qima_dt_submit_test` database on both PostgreSQL 16 and 17.6. No production database is contacted.

## Validation of the new HEAD

- Current SECURITY code/test HEAD: `7073198be32b8526d46839546227f563deae5652`.
- QIMA CI run [#46818418319](https://github.com/meridane/QimaTrade-MVP/actions/runs/46818418319) is IN PROGRESS at the latest read. TypeScript, npm audit, production build and Chromium installation are complete successfully; Playwright is running; the isolated security fixture and PostgreSQL 16/17.6 jobs have not completed. Do not claim the new ACL fixture passes until these jobs finish.
- CodeQL run [#46818418320](https://github.com/meridane/QimaTrade-MVP/actions/runs/46818418320) is SUCCESS.
- Vercel Preview for the new code/test HEAD is PENDING.
- The prepared-transaction failure-injection jobs report expected FAILURE outcomes; their separate blocking assertion jobs are SUCCESS. The skipped-result harness is expected to be SKIPPED with its assertion SUCCESS.
- No local Docker/PostgreSQL test was run in this execution.

## Additional defensive observations from the existing disposable RLS fixture

The existing two-tenant fixture reports these as CHARACTERIZATION, not failures:
- an authenticated owner can directly update their own `dt_sessions.status` without calling `dt_submit_answer`;
- an authenticated owner can DELETE their own `dt_sessions` row, and the FK cascade removes related `dt_observations` and `dt_transitions` despite direct DML revokes on the history tables.

These are synthetic fixture observations, not confirmed vulnerabilities. Whether session deletion and cascading history erasure are allowed requires an explicit retention/audit policy decision. No policy or grant was changed for these observations.

## Other independent missions — latest completed code/test evidence

- TESTS: branch `work/qima-tests-publish-runtime-20261127-0441`, latest documentation HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`, code/test parent `6259a2689cf61abe7d84920af22fa25bc5f5a181`. QIMA CI #46706144756 SUCCESS, 482 Playwright passed (37.9s), PostgreSQL 16/17.6 SUCCESS; CodeQL #46706144748 SUCCESS. No files changed this run.
- QUALITY: branch `work/qima-quality-review-20261127-0441`, latest documentation HEAD `98bcdd1d177a71d9cb47af758689f5f21d0101db`, code/test parent `6639e85ba52ee3efbddcdbf26513198318ad2da7`. QIMA CI #46706388777 SUCCESS, 457 Playwright passed (38.5s), PostgreSQL 16/17.6 SUCCESS; CodeQL #46706388917 SUCCESS. Manual NVDA/VoiceOver/TalkBack tests remain NOT RUN. No files changed this run.
- PERFORMANCE: branch `work/qima-performance-baseline-20261127-0441`, latest documentation HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`, code/test parent `84f01940ac5325adf680121f91f0253520b0b4cf`. QIMA CI #46721601572 SUCCESS, 441 Playwright passed (36.6s), PostgreSQL 16/17.6 SUCCESS; CodeQL #46721601662 SUCCESS. These are CI/source-level checks, not real application latency profiles. No files changed this run.

## Isolation

- PR #26 HEAD and verified merge base for all missions: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Current SECURITY branch is 383 commits ahead / 0 behind, 76 changed files.
- TESTS is 184 ahead / 0 behind, 18 changed files.
- QUALITY is 201 ahead / 0 behind, 22 changed files.
- PERFORMANCE is 156 ahead / 0 behind, 25 changed files.
- All six pairwise changed-file intersections are empty.
- PRs #27, #28, #30 and #31 remain OPEN / DRAFT / unmerged and target only the temporary validation base. No rebase, cherry-pick, cross-branch merge or base change was performed.

## Next priorities

1. Close QIMA CI #46818418319 and verify the new ACL assertion on both PostgreSQL versions.
2. Add a synthetic authorization/RLS regression for the actual `dt_select_product_master` RPC, including foreign-session rejection and membership-revocation timing, before inferring any race.
3. Obtain a product/security decision on whether authenticated users may directly change session status or delete sessions with cascading history.
4. Keep TESTS blocked on the idempotency-key retention contract, QUALITY on manual screen-reader environments, and PERFORMANCE on an authorized non-production profiling environment.

## Safety

- No Supabase Production data/schema, migration deployment, secret, grant, persistent RLS policy or configuration was changed.
- The new SQL migration exists only on the SECURITY branch and is not applied anywhere.
- No Production deployment, PR merge, force-push, rebase, cherry-pick, cross-mission merge or protection-rule change was performed.
