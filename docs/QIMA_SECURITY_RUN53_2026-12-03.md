# QIMA SECURITY Run53 — migration inventory and ACL coverage
Date: 2026-12-03 (KST)
Repository: meridane/QimaTrade-MVP
Mission branch: work/qima-security-error-boundary-20261127-0441
PR: #27 (Draft; validation base ci/qima-mission-validation-base-20261127)

## Scope and safety

This checkpoint is a read-only source audit plus documentation. It does not change application behavior, SQL migrations, grants, roles, memberships, RLS policies, Supabase data, secrets, or production configuration. All SQL fixtures discussed below are disposable CI fixtures. A synthetic result is not evidence of a Production vulnerability.

## Main PR #26 — starting state

PR #26 was re-read from GitHub before this checkpoint:
- OPEN / DRAFT / not merged / mergeable=true.
- Head branch fix/create-offer-status-contract, HEAD 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
- Base main; compare main...HEAD: 2,570 ahead / 0 behind; 312 changed files.
- Last five commits, in order: 61002cb2 (canonical CI #2035 closeout), 1c3495ba (QA484 closeout), ee95eb88 (QA484 Verify/CodeQL), eddb7d46 (QA484 malformed-failed route note), 8108adac (malformed FAILED route regression).
- QIMA CI #2036 and CodeQL #1962 are SUCCESS; Vercel status is SUCCESS.
- Canonical docs/QIMA_V1_FUNCTION_REGISTER.md was fetched in full: blob 62402d582cf9f60b229b5214745d62507448fed7, 15,930 lines / 2,979,982 characters. Its header says last verification 24 November 2026; its tail records the 26 November QA484 / CI #2035 closeout. No canonical register content was changed.

## Migration inventory

All 26 SQL files in supabase/migrations on the SECURITY branch were fetched and scanned for function definitions. The resulting source inventory is eight distinct SECURITY DEFINER functions and one SECURITY INVOKER function (repeated CREATE OR REPLACE definitions across hardening migrations are counted once):

SECURITY DEFINER:
1. public.current_profile_actor_id()
2. public.dt_has_tenant_access(uuid)
3. public.dt_submit_answer(uuid, uuid, integer, uuid, text, text, uuid)
4. public.dt_publish_product_request(uuid, uuid)
5. public.get_action_definition_v1(text, integer)
6. public.execute_create_offer_v1(...)
7. public.is_message_participant(uuid, uuid, uuid)
8. public.dt_lock_tenant_membership(uuid, uuid)

SECURITY INVOKER:
- public.dt_select_product_master(uuid, uuid, uuid)

The initial dt_submit_answer definition was SECURITY INVOKER; the later security-gate/revalidation migrations replace it with SECURITY DEFINER. dt_select_product_master remains SECURITY INVOKER in the latest migration.

## ACL coverage map

The generic tests/sql/function-execute-acl-regression.sql fixture covers seven SECURITY DEFINER functions plus dt_select_product_master (SECURITY INVOKER). It now includes get_action_definition_v1. Its current blob is 9cc144700c41ec6969dd86705e2a92f84f9bc49f (333 lines).

For the seven SECURITY DEFINER entries in that fixture, the assertions check:
- owner is not anon/authenticated;
- anon and authenticated are not direct or transitive members of the owner role, using pg_has_role(..., 'MEMBER');
- owner identity remains unchanged across the ACL migrations;
- SECURITY DEFINER / INVOKER mode remains as expected;
- search_path remains pinned to public;
- anon has no effective EXECUTE after migrations;
- PUBLIC and direct anon EXECUTE ACL entries are absent;
- authenticated retains an explicit EXECUTE grant.

get_action_definition_v1 additionally has a STABLE assertion before and after the ACL migrations. Its source migration 20260901120000_action_definition_read_rpc_v1.sql declares STABLE, SECURITY DEFINER and SET search_path = public. The fixture creates a signature-compatible disposable stub, then applies that migration before the ACL-hardening migrations. The assertion is a source/fixture regression, not a live catalog observation.

The eighth SECURITY DEFINER function, dt_lock_tenant_membership, is covered separately by supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql (blob 3f430e8f5e826edfe8d5221362889d3849c18c1a). That fixture checks SECURITY DEFINER, VOLATILE, pinned search_path, a trusted owner, no direct/transitive client-role membership, authenticated EXECUTE, and no anon/PUBLIC EXECUTE. The behavior fixture and migration source additionally show the auth.uid() == p_user_id guard and FOR KEY SHARE membership lock.

The ACL runner (blob 81e3b6e18eb0ca163ac24243f2d98a6756157687) fails closed unless DATABASE_URL targets qima_test on localhost/127.0.0.1/[::1]:5432, creates a separate qima_acl_test database, and attempts cleanup of the disposable database and only the roles it created. This source inspection does not execute the runner.

## Validation status — important distinction

The previous QIMA CI #2514 is SUCCESS (487 Playwright passed; PostgreSQL 16 and 17.6 jobs succeeded). However, its checkout was d8bf91e634c44d45c5ccbdf3cd2e5ee34b26888f. The ACL fixture at that commit has blob b3d5721d9756b036d1a515d1788d017efad8f01e, 281 lines, and explicitly reports "covered functions: 7"; it does not contain get_action_definition_v1. Therefore #2514 does NOT validate the new eight-function fixture.

The code changes 2b17da4d (add get_action_definition_v1 to the fixture) and 7291f44f (assert STABLE before/after migrations) have no associated pull_request or push workflow run in the current GitHub Actions listing. CodeQL likewise has no run on those commits. Vercel is SUCCESS on code commit 7291f44f and current documentation head 2b58f56e, but Vercel does not execute the PostgreSQL fixture.

No psql, postgres, pg_ctl, Docker or Podman binary is available in the execution container. The new SQL fixture has not been executed locally. The expected output on the next valid CI run is:
- function EXECUTE ACL regression PASS
- covered functions: 8; SECURITY DEFINER owner membership checks: 7

The PostgreSQL 17.6 workflow step label still says "Run seven-function EXECUTE ACL regression on PostgreSQL 17", although the fixture now contains eight functions. PostgreSQL 16 uses a generic step label. This is a workflow-label mismatch, not a demonstrated test failure. The workflow files are also touched by the independent PERFORMANCE branch, so they were deliberately not edited in this SECURITY-only checkpoint.

## Existing Decision Tree characterization requiring product policy

The disposable RLS fixture qima_dt_tenant_rls_visibility.sql characterizes that an authenticated owner can directly update its own dt_sessions.status and delete its own session. The session DELETE cascades to observations/transitions despite direct DML revokes on those history tables. This behavior is proven only in the synthetic fixture and is not a Production finding. Retention/soft-delete versus intentional cascade remains a product decision; no policy, grant or FK was changed.

## Other mission snapshots

All four mission PRs are OPEN / DRAFT / mergeable. Each targets ci/qima-mission-validation-base-20261127 at e8009acce75edee54e45fe420d80c0b879be2d7e. Each branch shares merge-base 61002cb21aaa738a7f018794ab84bff41a2c6eb2 with PR #26 and is two commits behind that temporary base; no rebase was attempted.

- TESTS branch work/qima-tests-publish-runtime-20261127-0441, HEAD 82076f3e. Its code/test parent 6259a268 has QIMA CI #2463 SUCCESS (482 Playwright passed), PostgreSQL 16/17.6 SUCCESS and CodeQL #2385 SUCCESS. Current HEAD is documentation-only [skip ci]; Vercel SUCCESS.
- QUALITY branch work/qima-quality-review-20261127-0441, HEAD 5ac59541. Its latest code/test commit 6639e85b has QIMA CI #2464 SUCCESS (457 Playwright passed), PostgreSQL 16/17.6 SUCCESS and CodeQL #2386 SUCCESS. Current HEAD is documentation-only [skip ci]; Vercel SUCCESS. Manual NVDA/VoiceOver/TalkBack device sessions remain outstanding.
- PERFORMANCE branch work/qima-performance-baseline-20261127-0441, HEAD 103f06d8. QIMA CI #2471 on 84f01940 is SUCCESS (441 Playwright passed), PostgreSQL 16/17.6 SUCCESS and CodeQL #2393 SUCCESS. Current HEAD is documentation-only [skip ci]; Vercel SUCCESS. Real staging latency/CPU/memory measurements remain blocked by lack of an authorized non-Production staging environment.
- SECURITY branch work/qima-security-error-boundary-20261127-0441, current HEAD before this journal 2b58f56e; code/test commits 2b17da4d and 7291f44f remain unvalidated by GitHub Actions. PR #27 base comparison: 425 ahead / 2 behind, 93 changed files, mergeable=true.

The four file-set comparisons against PR #26 HEAD have zero pairwise intersections (6/6). SECURITY/TESTS/QUALITY/PERFORMANCE changed-file counts relative to PR #26 are 93/18/23/25. PERFORMANCE owns the two workflow-file changes; no shared workflow edit was made here.

## Next steps

1. Obtain a permitted GitHub Actions run for code/test HEAD 7291f44f; verify the eight-function fixture on PostgreSQL 16 and 17.6 before claiming success.
2. After that validation, decide whether to update the stale PostgreSQL 17 step label, coordinating with PERFORMANCE because both missions touch ci.yml.
3. Keep the session-history cascade decision blocked on product retention policy.
4. Keep the four branches isolated; do not rebase, cherry-pick, merge PRs or change their base until diffs and CI are reviewed.
5. No Production access is assumed. No Supabase Production data/schema, migration, secret, grant, membership, RLS policy, FK, deployment, merge, force-push or protection rule was changed.


## Post-publication recheck

- Documentation commit `2b79ddddf9e6b5abed00bc72996436e673a9fc1b` changes only this journal and has parent `2b58f56eb1cd0087338efcf18432575b2719f36e`.
- PR #27 now points to `2b79dddd`, remains OPEN / DRAFT / not merged / mergeable=true, with 426 commits ahead and 2 behind its temporary base and 94 changed files. The earlier 425/93 snapshot above was measured immediately before this documentation commit.
- No QIMA CI or CodeQL run is associated with this docs-only commit; the current workflow paths-ignore docs/**. No Vercel status was present at the recheck.
- PR #26 remains unchanged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, OPEN / DRAFT / not merged / mergeable=true.
