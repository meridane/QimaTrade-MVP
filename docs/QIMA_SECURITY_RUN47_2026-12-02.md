# QimaTrade SECURITY — Run47 (2026-12-02)

## Starting state and provenance

- Re-read PR #26 from GitHub before work: OPEN / DRAFT / not merged / mergeable=true; branch `fix/create-offer-status-contract`, base `main`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits ahead / 0 behind, 312 changed files (98,801 additions / 266 deletions).
- PR #26 current checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS. No submitted reviews or inline review threads. Three general PR comments are Vercel bot deployment notices.
- The current PR #26 head commit `61002cb2` was fetched and its canonical-register-only diff verified. The prior QA484 journal records the last five historical commits; no PR #26 branch change occurred in this run.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was checked at PR #26 HEAD, blob `62402d582cf9f60b229b5214745d62507448fed7`. The fetched beginning says last verification 24 November 2026; the final historical range ends with QA484 (27 November 2026). This run uses an append-only companion journal and does not rewrite historical register content.
- PR #27 SECURITY before this run: branch `work/qima-security-error-boundary-20261127-0441`, HEAD `64d1aea031145493bb0770ee12f090bead394e3a`; OPEN / DRAFT / unmerged.

## Prior SECURITY owner assertion — final result

- QIMA CI #2505 (run `46864530352`) completed **SUCCESS**.
- Verify job completed **487/487 Playwright tests**; TypeScript, npm audit, Next.js build, Chromium and the isolated SECURITY fixture passed.
- PostgreSQL 16 and PostgreSQL 17.6 CREATE_OFFER integration jobs passed.
- The SECURITY fixture executed the owner assertion for `public.dt_lock_tenant_membership(uuid, uuid)`, including `pg_proc.proowner` and `pg_has_role(..., 'MEMBER')` checks, and completed cleanup.
- CodeQL #2426 succeeded.
- This validates the disposable fixture only; it does not identify or certify the live Supabase Production function owner.

## Revision-overflow fixture: first CI failure and diagnosis

- Initial fixture commit: `ad9a1ea7291a33bcbd04e951a13e8d4bb617342f`.
- Runner integration: `d4d4afb6ecdc1c9247cddf651ff49495d78c7781`.
- Runner preflight guard: `f9d9c3a2a8643dc8eb301137ee896bd579540f56`.
- QIMA CI #2509 (run `46869780593`) completed with the Verify job **FAILURE**. The job ran **487 Playwright tests successfully**, TypeScript/build/browser steps succeeded, and the failure occurred in the disposable SECURITY fixture.
- Exact failure from Verify log: `permission denied for table dt_observations` at the post-overflow state-count query in `qima_dt_submit_answer_revision_overflow.sql`.
- PostgreSQL 16 and PostgreSQL 17.6 jobs in #2509 were the separate CREATE_OFFER compatibility jobs and both succeeded; they did not establish that the SECURITY fixture passed on both versions.
- The failure is a fixture introspection privilege issue: the fixture was still executing its persistence-count assertions under `SET LOCAL ROLE authenticated`. The production migration intentionally does not grant authenticated direct SELECT on the Decision Tree history tables. This is not evidence of a production RPC authorization failure.
- CodeQL #2430 succeeded. The Vercel runner-integration build was rate-limited by the provider; no application build failure was established.

## Corrective change published

- Commit `c12785d1a04ae3d108e4b2cb3e1ba186cbf24c58` updates only `supabase/fixtures/qima_dt_submit_answer_revision_overflow.sql`.
- The authenticated block still calls the real `dt_submit_answer`, verifies the existing idempotent replay, and catches the new-command SQLSTATE `22003`.
- The persistence-count and session-state assertions now run in a separate DO block after psql executes `RESET ROLE`, under the disposable fixture owner.
- No SELECT grant was added to `authenticated`; the fixture explicitly documents why it inspects history after leaving the client role.
- The entire setup and assertions remain in a transaction ending in `ROLLBACK`.
- No RPC, migration, public error mapping, grant, RLS policy, or business contract was changed.

## Validation status after correction

- QIMA CI #2510 (run `46879564148`) was triggered on code/test commit `c12785d1`. At the latest poll, the Verify job and the separate PostgreSQL 16 / 17.6 CREATE_OFFER jobs were still **IN PROGRESS**. The prepared-transaction failure-injection jobs had their expected FAILURE outcomes and their blocking assertion jobs succeeded.
- CodeQL #2431 (run `46879564033`) was **IN PROGRESS** at the latest poll.
- Vercel status for both code/test commit `c12785d1` and current documentation HEAD `809c3dd7` is **SUCCESS**.
- The SECURITY fixture's result in #2510 is not yet available. Until the Verify log confirms execution and both supported PostgreSQL paths are covered, the revision-overflow fixture remains **NOT VALIDATED**.
- The previous 487/487 result belongs to the preceding SECURITY code/test HEAD and must not be carried forward to this correction.

## Other mission state and isolation

- TESTS PR #28: branch `work/qima-tests-publish-runtime-20261127-0441`, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`; last complete QIMA CI #2463: 482/482 Playwright.
- QUALITY PR #30: branch `work/qima-quality-review-20261127-0441`, HEAD `5ac595410d43f3045779f1abea72d1810c53fa67`; last complete QIMA CI #2464: 457/457 Playwright. NVDA, VoiceOver and TalkBack procedures are documented; no real device sessions are claimed.
- PERFORMANCE PR #31: branch `work/qima-performance-baseline-20261127-0441`, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`; last complete QIMA CI #2471: 441/441 Playwright. Existing measurements remain synthetic/CI baselines, not real application latency profiles.
- Pairwise changed-file comparisons from PR #26 HEAD `61002cb2` returned 87 SECURITY, 18 TESTS, 23 QUALITY and 25 PERFORMANCE files. All six pairwise intersections are empty; each mission branch is ahead of `61002cb2` with zero commits behind.
- All mission PRs remain OPEN / DRAFT and target `ci/qima-mission-validation-base-20261127`. No branch was rebased or integrated.

## Next steps

1. Wait for QIMA CI #2510; inspect the Verify log and confirm the revision-overflow fixture actually runs and passes.
2. Confirm the isolated SECURITY fixture on PostgreSQL 16 and 17.6. Do not infer this from the separate CREATE_OFFER compatibility jobs.
3. Preserve idempotency-before-revision ordering. Do not translate SQLSTATE 22003 into a new public error until the public error contract is separately reviewed.
4. Continue the SECURITY DEFINER owner/ACL inventory only with fixture evidence; do not inspect or mutate Production grants.
5. TESTS remains blocked on the business decision for `ActionContext.idempotencyKey` retention.
6. QUALITY needs real NVDA, VoiceOver and TalkBack sessions.
7. PERFORMANCE needs an authorized non-production staging environment for reproducible HTTP/PostgREST, CPU, memory and p50/p95/p99 measurements.

## Safety

- No Supabase Production data, schema, migration, secret, grant, persistent RLS policy or configuration was changed.
- No Production deployment, PR merge, force-push, branch-protection change, rebase, cherry-pick or cross-mission integration was performed.
