# QIMA SECURITY Run52 — 2026-12-03

## Starting state

- PR #26 remains on `fix/create-offer-status-contract` at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; comparison with `main` resolves main to `0d35c13db81019867fe9929420b0a6916285fbf6`, 2,570 commits ahead / 0 behind, 312 changed files.
- PR #26 is still returned by the repository's `is:open` PR search. Its verified HEAD checks remain QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, and Vercel SUCCESS.
- Last five PR #26 commits were fetched individually: `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, `8108adac`.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from PR #26: blob `62402d582cf9f60b229b5214745d62507448fed7`, 15,930 lines. Its latest historical entry remains QA484 (2026-11-27). Canonical history was not rewritten.

## SECURITY — action-definition ACL regression

- Branch: `work/qima-security-error-boundary-20261127-0441`; current branch / PR #27 head: `d49d9287472a95f768c651c1a9f44cdd423cde73`.
- The prior code commit `2b17da4d6d7ed3597d106079a1bf0d75b488d75d` is now resolved by GitHub as `test(security): cover action definition RPC owner ACL`. It adds `get_action_definition_v1(text, integer)` to the disposable generic ACL fixture.
- Added a second small assertion in code commit `7291f44f1412f0fe81019e684956c5e81a928a51`: the action-definition RPC must retain PostgreSQL volatility `STABLE` before and after the ACL migrations. The fixture reads `pg_proc.provolatile` and expects `s` only for this function.
- Source migration `supabase/migrations/20260901120000_action_definition_read_rpc_v1.sql` was re-read: it defines the helper as `STABLE SECURITY DEFINER SET search_path=public`, revokes PUBLIC/anon and grants EXECUTE to authenticated.
- Re-read the updated SQL fixture from the branch: blob `9cc144700c41ec6969dd86705e2a92f84f9bc49f`, 333 lines. It contains eight function entries, seven SECURITY DEFINER owner-membership checks, and two explicit STABLE assertions for `get_action_definition_v1`.
- Re-read the ACL runner: it requires `DATABASE_URL` to target `qima_test` on loopback port 5432, creates a separate `qima_acl_test` database, runs the fixture there, and removes the disposable database/temporary roles on exit.

## Validation evidence — do not overstate

- QIMA CI #2516 on parent code/test commit `cbfab040`: SUCCESS, 487/487 Playwright, PostgreSQL 16 and 17.6, TypeScript, audit, build and the then-current seven-function ACL fixture. CodeQL #2437 SUCCESS. This predates the eighth-function and STABLE assertions.
- QIMA CI #2517 and CodeQL #2438 ran on `d5f736bc` (Run50 documentation checkpoint). The Actions checkout log identifies merge ref commit `d03ea65fc5f04702101504d063b2d1992b0e9cdd`; fetching the ACL fixture at that merge ref confirmed it did **not** contain `get_action_definition_v1`. Therefore #2517 does not validate the new eighth-function fixture.
- GitHub Actions lookup for exact code commits `2b17da4d...` and `7291f44f...` returned no workflow runs at this checkpoint. The current PR #27 head ref is `d49d9287`; its merge ref is `677eab64`, but no new QIMA CI / CodeQL run is associated with the code commit. The new ACL and volatility assertions remain **PENDING**.
- Combined status for `7291f44f`: Vercel PENDING. No local PostgreSQL validation was possible because this runtime has no `psql`, `postgres`, `pg_ctl`, or Docker executable.
- Static verification passed: updated file re-read; eight signatures are present; the expected count marker is present; two volatility assertions are present; the migration source declares STABLE. Static checks are not a substitute for executing PostgreSQL 16/17.6.

## Other missions — unchanged

- TESTS: `work/qima-tests-publish-runtime-20261127-0441`, 184 commits ahead of PR #26 / 0 behind; 18 changed files. Last recorded CI #2463: 482/482 Playwright, PostgreSQL 16/17.6, TypeScript, audit and build SUCCESS.
- QUALITY: `work/qima-quality-review-20261127-0441`, 203 ahead / 0 behind; 23 files. Last recorded CI #2464: 457/457 Playwright and PostgreSQL 16/17.6 SUCCESS. NVDA/VoiceOver/TalkBack manual sessions remain outstanding.
- PERFORMANCE: `work/qima-performance-baseline-20261127-0441`, 156 ahead / 0 behind; 25 files. Last recorded CI #2471: 441/441 Playwright and PostgreSQL 16/17.6 SUCCESS. Real HTTP/PostgREST profiling remains blocked on an authorized non-production staging environment.
- No files were modified on TESTS, QUALITY or PERFORMANCE in this run.

## Branch isolation and base drift

- SECURITY is 424 commits ahead of PR #26 / 0 behind; 93 changed files.
- TESTS is 184 ahead / 0 behind; 18 files.
- QUALITY is 203 ahead / 0 behind; 23 files.
- PERFORMANCE is 156 ahead / 0 behind; 25 files.
- All six pairwise changed-file intersections are empty.
- All four branches share PR #26 HEAD as merge-base. The temporary validation base `ci/qima-mission-validation-base-20261127` remains `e8009acce75edee54e45fe420d80c0b879be2d7e`, two commits ahead of PR #26. PERFORMANCE and that base both touch `.github/workflows/ci.yml` and `.github/workflows/codeql.yml`; no integration/rebase/cherry-pick was attempted.

## Next steps

1. Obtain a QIMA CI run on the SECURITY PR head containing `7291f44f`; inspect the exact ACL regression output on PostgreSQL 16 and 17.6.
2. Require the output `covered functions: 8; SECURITY DEFINER owner membership checks: 7` and verify the new STABLE assertion executes in both pre- and post-migration blocks.
3. Do not attribute #2516 or #2517 to the new fixture.
4. Continue the SECURITY DEFINER inventory only after the new fixture passes.
5. Keep the session-history retention and idempotency-key retention decisions blocked on business approval; keep the four mission branches isolated.

## Integrity guarantees

- PR #26 remains unchanged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- No PR merged, no force-push, no branch-protection change.
- No Supabase Production data, schema, migration, secret, grant, role membership, RLS policy or foreign key changed.
- No Production deployment.
