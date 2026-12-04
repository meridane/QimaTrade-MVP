# QimaTrade SECURITY — Run50 (2026-12-03)

## Initial state

- Repository: `meridane/QimaTrade-MVP`.
- Main target PR #26: **OPEN / DRAFT / not merged / mergeable=true**, branch `fix/create-offer-status-contract`, base `main`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits, 312 changed files (98,801 additions / 266 deletions).
- The last five PR #26 commits, verified through the HEAD parent chain:
  - `61002cb2` — close CI #2035 and CodeQL #1961 in the canonical register.
  - `1c3495ba` — close QA484 CI #2033 in the canonical register.
  - `ee95eb88` — record QA484 Verify and CodeQL results.
  - `eddb7d46` — record QA484 malformed FAILED route coverage.
  - `8108adac` — add malformed FAILED CREATE_OFFER route regression.
- PR #26 current checks: QIMA CI #2036 **SUCCESS**, CodeQL #1962 **SUCCESS**, Vercel Preview **SUCCESS**.
- Canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` on the PR branch: blob `62402d582cf9f60b229b5214745d62507448fed7`, 15,930 lines, 2,979,982 characters. Its last appended checkpoint is QA484 post-push closeout (2026-11-27 03:14 KST). The canonical history was not rewritten.

## SECURITY branch change

- Branch / PR: `work/qima-security-error-boundary-20261127-0441` / [PR #27](https://github.com/meridane/QimaTrade-MVP/pull/27).
- Parent code/test HEAD before this change: `57a3efae80006227c9ad20326572fa8fb6bd66c0`.
- New commit: [`cbfab040bee86ada81be7214f1d5d983e0c69e43`](https://github.com/meridane/QimaTrade-MVP/commit/cbfab040bee86ada81be7214f1d5d983e0c69e43).
- File changed: `tests/sql/function-execute-acl-regression.sql`.
- The regression now checks, before and after the two ACL-hardening migrations, that no `anon` or `authenticated` role is a direct or transitive member of the owner of each SECURITY DEFINER function in the seven-function fixture. It uses `pg_has_role(client_role, owner_oid, 'MEMBER')`, which is intentionally conservative and includes indirect membership.
- The six SECURITY DEFINER functions covered by that fixture are `current_profile_actor_id`, `execute_create_offer_v1`, `dt_has_tenant_access`, `dt_submit_answer`, `dt_publish_product_request`, and `is_message_participant`. `dt_select_product_master` is included in the fixture as SECURITY INVOKER and is not subject to the owner-membership assertion.
- The separate Decision Tree ACL fixture continues to cover `dt_lock_tenant_membership`.
- Source inventory of the 26 migrations on the SECURITY branch found eight unique SECURITY DEFINER functions: the six above plus `get_action_definition_v1` and `dt_lock_tenant_membership`. `get_action_definition_v1` remains a documented owner-membership test gap; its migration does pin `search_path=public` and revoke PUBLIC/anon EXECUTE, but it is not in the seven-function ACL fixture.
- This is a disposable-catalog regression only. It does not inspect the live Supabase catalog and does not establish a Production privilege issue.

## Validation

- Previous code/test HEAD `57a3efae`: QIMA CI #2515 **SUCCESS**, 487/487 Playwright, TypeScript, npm audit, Next.js build, Chromium, SECURITY fixture, PostgreSQL 16 and PostgreSQL 17.6 all successful; CodeQL #2436 **SUCCESS**; Vercel Preview **SUCCESS**.
- New code/test HEAD `cbfab040`: QIMA CI [#2516](https://github.com/meridane/QimaTrade-MVP/actions/runs/46915232168) was **IN PROGRESS** at this checkpoint. PostgreSQL 16 and 17.6 jobs had not yet reached their seven-function ACL regression step; no result is claimed for the new assertion.
- CodeQL [#2437](https://github.com/meridane/QimaTrade-MVP/actions/runs/46915232414) on `cbfab040`: **SUCCESS**.
- Combined status at the last read had no new Vercel status for `cbfab040`.
- No local PostgreSQL/Docker test was run in this execution; validation is pending GitHub Actions #2516.

## Other independent missions

- TESTS PR #28: branch `work/qima-tests-publish-runtime-20261127-0441`, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`; latest full CI #2463 on code/test parent `6259a268` **SUCCESS**, 482/482 Playwright. No file changed in this run. The idempotency-key retention/persistence policy remains a business decision gate.
- QUALITY PR #30: branch `work/qima-quality-review-20261127-0441`, HEAD `5ac595410d43f3045779f1abea72d1810c53fa67`; latest full CI #2464 on code/test parent `6639e85b` **SUCCESS**, 457/457 Playwright. NVDA, VoiceOver and TalkBack remain unexecuted manual-device checks. No file changed in this run.
- PERFORMANCE PR #31: branch `work/qima-performance-baseline-20261127-0441`, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`; latest full CI #2471 on code/test parent `84f01940` **SUCCESS**, 441/441 Playwright. No authorized staging environment is available for real HTTP/PostgREST profiling. No file changed in this run.

## Branch isolation and base drift

- The four mission branches have no overlapping changed paths: SECURITY/TESTS 0, SECURITY/QUALITY 0, SECURITY/PERFORMANCE 0, TESTS/QUALITY 0, TESTS/PERFORMANCE 0, QUALITY/PERFORMANCE 0.
- All four mission PRs target `ci/qima-mission-validation-base-20261127` at `e8009acce75edee54e45fe420d80c0b879be2d7e`. Compared with this base, SECURITY is 419 ahead / 2 behind; TESTS 184 ahead / 2 behind; QUALITY 203 ahead / 2 behind; PERFORMANCE 156 ahead / 2 behind. Their common merge-base remains PR #26 HEAD `61002cb2`.
- The two commits on the validation base after the merge-base change only `.github/workflows/ci.yml` and `.github/workflows/codeql.yml` to add the validation-base branch to the pull_request trigger.
- PERFORMANCE also changes those two workflow files to add its benchmark steps. The trigger-line hunk is identical in the base and PERFORMANCE diff, but these files are an explicit integration-overlap gate. No rebase, cherry-pick, branch update or cross-mission integration was performed.
- PR #27 remains OPEN / DRAFT / not merged. PR #28, #30 and #31 remain OPEN / DRAFT / not merged.

## Next steps

1. Finish QIMA CI #2516 and verify the seven-function owner-membership regression on PostgreSQL 16 and 17.6.
2. Add `get_action_definition_v1` to the owner-membership regression only after confirming the isolated ACL fixture can apply its migration without broadening the fixture schema unnecessarily.
3. Keep the session-history cascade finding from Run49 as a product retention decision gate; do not change session grants, policies or foreign keys before a decision.
4. Keep the four branches separate. Resolve the two-commit validation-base drift only after full diff comparison and CI; pay particular attention to the shared workflow files.
5. Continue TESTS only after the idempotency retention contract is decided; QUALITY after real screen-reader runs; PERFORMANCE after authorized non-production staging is available.

## Safety

- No PR #26 branch commit or metadata was changed.
- No Supabase Production data, schema, migration, grant, policy, secret, FK or persistent configuration was changed.
- No Production SQL query or deployment was performed.
- No PR was merged; no force-push, rebase, cherry-pick, cross-mission merge or branch-protection change was performed.
