# QIMA SECURITY Run51 — 2026-12-03

## Starting state

- PR #26 is OPEN / DRAFT / not merged / mergeable. Head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base: `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`; 2,570 commits ahead, 0 behind; 312 changed files.
- PR #26 latest recorded checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- Last five PR #26 commits verified: `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, `8108adac`.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from the PR branch: blob `62402d582cf9f60b229b5214745d62507448fed7`, 15,930 lines / 2,979,982 characters. Its latest historical entry is QA484 (2026-11-27); this run is recorded in this companion log without replacing canonical history.

## SECURITY — action-definition RPC ACL coverage

- Source reviewed: `supabase/migrations/20260901120000_action_definition_read_rpc_v1.sql`.
- The migration defines `public.get_action_definition_v1(text, integer)` as STABLE SECURITY DEFINER with `search_path=public`, revokes all privileges from PUBLIC and anon, and grants EXECUTE to authenticated.
- The generic disposable ACL regression previously covered seven functions, six SECURITY DEFINER functions. It did not include this action-definition helper.
- Updated `tests/sql/function-execute-acl-regression.sql` to:
  - create a minimal disposable `public.action_definitions` relation;
  - create a matching SECURITY DEFINER stub and grant anon EXECUTE before the migration;
  - include the function in the owner snapshot and both pre-/post-migration catalog assertions;
  - apply its canonical migration before the two existing ACL-hardening migrations;
  - assert effective EXECUTE, explicit authenticated ACL, no PUBLIC/anon EXECUTE, stable owner, pinned search_path, and no client-role membership in the owner;
  - report eight covered functions and seven SECURITY DEFINER owner-membership checks.
- Code/test commit: `2b17da4d6d7ed3597d106079a1bf0d75b488d75d`.
- The change is limited to the disposable SQL regression fixture. No application RPC, migration, production data, grant, role membership, RLS policy, or persistent database configuration was changed.

## Validation evidence and limits

- Previous QIMA CI #2516 on parent code/test commit `cbfab040`: SUCCESS; Verify reports 487 Playwright passed; PostgreSQL 16 and PostgreSQL 17.6 jobs SUCCESS; the then-current ACL fixture reported seven functions / six SECURITY DEFINER owner checks. CodeQL #2437 SUCCESS.
- Previous QIMA CI #2517 on documentation HEAD `d5f736bc`: SUCCESS; CodeQL #2438 SUCCESS.
- These prior runs do **not** validate the new eighth-function fixture.
- At the post-push check, the new commit `2b17da4d` had Vercel SUCCESS, but GitHub Actions API returned no QIMA CI or CodeQL run associated with this exact SHA. No local PostgreSQL/Docker test was possible in the available runtime (neither `psql` nor Docker is installed). Therefore the new SQL assertion remains **PENDING**, not passed.
- The workflow file on the temporary validation base includes that base branch in the pull_request filter. The new commit was rechecked for Actions runs after publication; none was visible at the checkpoint. A fresh run for this SHA is still required.

## Other missions — unchanged

- TESTS PR #28: OPEN / DRAFT / mergeable; head `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`; last recorded CI #2463: 482/482 Playwright passed; Vercel SUCCESS.
- QUALITY PR #30: OPEN / DRAFT / mergeable; head `5ac595410d43f3045779f1abea72d1810c53fa67`; last recorded CI #2464: 457/457 Playwright passed; Vercel SUCCESS. NVDA, VoiceOver and TalkBack manual sessions remain outstanding.
- PERFORMANCE PR #31: OPEN / DRAFT / mergeable; head `103f06d897bc71d12e02c2d52c0126fb969ca996`; last recorded CI #2471: 441/441 Playwright passed; Vercel SUCCESS. A permitted non-production staging environment is still required for real HTTP/PostgREST profiling.

## Branch isolation and base drift

- All four mission branches remain separate. Pairwise changed-file intersections are empty.
- The mission PRs target `ci/qima-mission-validation-base-20261127` at `e8009acce75edee54e45fe420d80c0b879be2d7e`, which is two commits ahead of PR #26 HEAD. Each mission branch has the PR #26 HEAD as merge-base and is two commits behind that temporary base.
- The two base-only commits modify `.github/workflows/ci.yml` and `.github/workflows/codeql.yml`. PERFORMANCE also modifies both workflow files, so that overlap must be reviewed before any future integration. No rebase, cherry-pick, merge, or base retarget was performed.

## Next steps

1. Obtain a QIMA CI run on exact code/test SHA `2b17da4d`; verify the ACL regression on PostgreSQL 16 and 17.6 and inspect the exact log output `covered functions: 8; SECURITY DEFINER owner membership checks: 7`.
2. Do not treat the previous 487/487 result as validation of this new fixture.
3. Continue the source inventory only after this fixture passes; no live Supabase catalog access is authorized or available.
4. Keep the session-history retention question and idempotency-key retention question blocked on business decisions.
5. Keep all four mission branches isolated; resolve the PERFORMANCE/workflow overlap only after diff comparison and CI, never by merging PRs.

## Integrity guarantees

- PR #26 remains unchanged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- No PR merged; no force-push; no branch-protection change.
- No Supabase Production data, schema, migration, secret, grant, role membership, or RLS policy changed.
- No Production deployment.
