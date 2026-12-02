# QimaTrade SECURITY — Run44 (2026-12-02)

## Starting state and provenance

- Re-read PR #26 before changes: OPEN / DRAFT / not merged / mergeable=true; branch `fix/create-offer-status-contract`, base `main`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits ahead / 0 behind, 312 changed files.
- Last five PR #26 commits from the branch commit endpoint:
  - `61002cb2` — close CI #2035 and CodeQL #1961 in canonical register.
  - `1c3495ba` — close QA484 CI #2033.
  - `ee95eb88` — record QA484 Verify and CodeQL.
  - `eddb7d46` — record QA484 malformed FAILED route coverage.
  - `8108adac` — add malformed FAILED CREATE_OFFER route test.
- PR #26 checks on its current HEAD: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read at blob `62402d582cf9f60b229b5214745d62507448fed7` (15,930 lines / 2,979,982 characters). Its latest appended material remains the QA484 2026-11-27 closeout; it does not contain the December SECURITY work. This companion log preserves the full history without rewriting the large canonical register.
- No work was performed on PR #26 or its source branch.

## Previous SECURITY validation closed

- Code/test HEAD `7524e7bd77905f5d1f4392fdbb1c6f00903dcaaa`: QIMA CI #2503 SUCCESS, 487 Playwright passed (38.0s), TypeScript, npm audit, Next.js build, Chromium and isolated SECURITY fixture succeeded.
- The Verify job logs explicitly show the Decision Tree ACL, behavior and membership-revocation race fixtures passing on both PostgreSQL 16 and 17.6:
  - `dt_select_product_master` remains SECURITY INVOKER with pinned `search_path=public` and authenticated-only EXECUTE.
  - `dt_lock_tenant_membership` is VOLATILE SECURITY DEFINER, pins `search_path=public`, binds `auth.uid()`, takes `FOR KEY SHARE`, and denies anon/PUBLIC EXECUTE.
  - Same-tenant non-owner, mismatched `p_user_id`, missing/inactive product and wrong-classification cases reject; valid owner selection persists the expected result.
  - Membership revoked while the RPC waited on the session is rechecked and rejected without writes.
  - A concurrent membership DELETE waits until an authorized selection transaction commits; later calls are rejected without changing the committed state.
  - The runner reports completion and removes the disposable Compose container, network and volume.
- CodeQL #2424 SUCCESS. Vercel Preview on code/test HEAD `7524e7bd` SUCCESS.
- These are disposable PostgreSQL characterizations, not evidence of Production exploitability or live Supabase state.

## New test added in this run

- Commit `22f27563fa28d40d56b59d653acef844a5f60e88`:
  - File: `supabase/fixtures/qima_dt_select_product_master_behavior.sql`.
  - Added direct behavioral assertions for the SECURITY DEFINER helper, which is intentionally executable by `authenticated`:
    1. A caller whose `auth.uid()` is user A cannot ask the helper to lock user B's membership; result must be false.
    2. The authenticated caller can lock its own existing membership; result must be true.
    3. An empty JWT subject must fail closed and return false.
    4. The fixture restores the original JWT subject before the existing RPC cases.
  - The assertions use `IS DISTINCT FROM` so unexpected NULL results fail.
  - The fixture remains wrapped in a transaction ending with ROLLBACK; rows and temporary grants are not persisted.
- GitHub Actions triggered for this code/test commit:
  - QIMA CI #2504, run ID 46850067908: IN PROGRESS at the last read. Verify, PostgreSQL 16 and PostgreSQL 17.6 jobs were running; expected prepared-transaction failure harnesses completed with their intentional failure outcomes and their assertion jobs succeeded.
  - CodeQL #2425, run ID 46850068107: IN PROGRESS.
  - Vercel Preview: PENDING.
- No passing result is attributed to the new direct-helper assertions until #2504 completes.

## Mission isolation

- SECURITY PR #27 remains OPEN / DRAFT, branch `work/qima-security-error-boundary-20261127-0441`, base `ci/qima-mission-validation-base-20261127`, HEAD `22f27563`, 401 commits ahead of PR #26, 0 behind, 82 changed files.
- Other mission branches remain unchanged:
  - TESTS PR #28: `82076f3e`; last complete CI #2463 SUCCESS, 482/482 Playwright.
  - QUALITY PR #30: `98bcdd1d`; last complete CI #2464 SUCCESS, 457/457 Playwright.
  - PERFORMANCE PR #31: `103f06d8`; last complete CI #2471 SUCCESS, 441/441 Playwright.
- All four mission comparisons use PR #26 HEAD `61002cb2` as their merge base. File-set intersections were checked and remain empty (0 across all six pairs). No rebase, cherry-pick, merge or base change was performed.

## Risks, limitations and next steps

- The helper's identity binding is now directly covered by a synthetic behavior test; this does not establish a Production vulnerability.
- The membership-revocation race is validated on disposable PostgreSQL 16 and 17.6 for the prior code/test HEAD. The new direct-helper identity assertions remain pending in CI #2504.
- Next SECURITY task after #2504: inspect whether the SECURITY DEFINER helper's owner is a trusted non-client role and add an ACL assertion for its owner/membership relationship if the repository's migration execution contract supports a stable assertion. Avoid assumptions about Supabase Production ownership.
- The int4 revision-overflow review in `dt_submit_answer` remains separate and must preserve idempotent replays.
- TESTS remains blocked on a business decision for `ActionContext.idempotencyKey` retention.
- QUALITY still needs manual NVDA, VoiceOver and TalkBack runs.
- PERFORMANCE still needs an authorized non-production staging environment for HTTP/PostgREST, CPU, memory and p50/p95/p99 measurements.

## Safety

- No Supabase Production data, schema, migration, secret, grant, persistent RLS policy or configuration was changed.
- No Production deployment, PR merge, force-push, branch-protection change, or cross-mission integration was performed.


## Post-push validation snapshot — 2026-12-02 18:19 KST

- The new code/test commit `22f27563` is now associated with QIMA CI #2504 (run ID 46850067908) and CodeQL #2425 (run ID 46850068107).
- CodeQL #2425 is **SUCCESS**.
- QIMA CI #2504 remains **IN PROGRESS**:
  - TypeScript, dependency audit and Next.js production build: **SUCCESS**.
  - Chromium installation: **SUCCESS**.
  - Playwright browser tests: **IN PROGRESS**.
  - Isolated QIMA SECURITY fixture: **PENDING**.
  - PostgreSQL 16 and PostgreSQL 17.6 integration jobs: **IN PROGRESS**.
  - Prepared-transaction setup/cleanup harness jobs report the injected failures by design; their separate blocking-assertion jobs are **SUCCESS**.
- Vercel status for code/test commit `22f27563`: **SUCCESS**. Vercel Preview for this documentation-only HEAD is **PENDING**.
- PR #27 now points to documentation HEAD `c3d82109`; its code/test parent remains `22f27563`. The branch is 402 commits ahead of PR #26, 0 behind, and changes 83 files.
- The new helper identity assertions are not yet marked PASS. Do not transfer the #2503 result to this later test commit.
