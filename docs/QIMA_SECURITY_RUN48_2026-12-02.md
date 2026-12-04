# QimaTrade SECURITY — Run48 (2026-12-02)

## Starting state

- PR #26 was re-read from GitHub: OPEN / DRAFT / not merged / mergeable=true; branch `fix/create-offer-status-contract`, base `main`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits ahead / 0 behind, 312 changed files.
- PR #26 checks remain QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was re-read at PR #26 HEAD; its historical tail remains QA484 (27 November 2026). This run records new evidence in a companion journal and does not rewrite the canonical history.
- SECURITY PR #27 started at `e6c942405b1d001cec861148cc17312ef3c5784c`.

## Run47 revision-overflow correction — validation closed

- QIMA CI #2512 (run `46879998560`) completed SUCCESS on SECURITY PR #27 HEAD.
- Verify job completed with **487/487 Playwright tests passed**.
- The isolated SECURITY fixture emitted both expected notices:
  - Existing idempotent answer replays before revision exhaustion is evaluated.
  - A new valid answer at INT_MAX raises SQLSTATE `22003` and leaves session, observation and transition state unchanged.
- The fixture completion marker was emitted after each of its two executions. No additional SELECT grant was added to authenticated; persistence inspection runs after `RESET ROLE`.
- The separate CREATE_OFFER PostgreSQL 16 and PostgreSQL 17.6 jobs both completed SUCCESS. These jobs are distinct from the SECURITY fixture's own disposable database runs.
- CodeQL #2433 (run `46879998367`) completed SUCCESS. Vercel Preview for code/test HEAD `c12785d1` is SUCCESS.
- Expected prepared-transaction failure-injection jobs concluded FAILURE by design; their independent assertion jobs succeeded. The skipped cleanup harness was skipped by design and its assertion succeeded.
- This validates the disposable fixture and CI paths only. It does not establish a Production vulnerability or certify any live Supabase role configuration.

## Run48 — close the SECURITY DEFINER owner-membership assertion gap

- Review of `supabase/fixtures/qima_dt_submit_answer_security_assertions.sql` found that the existing assertions rejected direct ownership by `anon` or `authenticated`, but did not reject a SECURITY DEFINER owner that is a member of either client-facing role.
- The helper `dt_lock_tenant_membership` already has a stricter owner-membership assertion in the separate select-product ACL fixture. Run48 brings the two existing SECURITY DEFINER checks in the submit-answer fixture into line:
  - `dt_submit_answer(uuid,uuid,integer,uuid,text,text,uuid)`
  - `dt_has_tenant_access(uuid)`
- Each check now uses `pg_has_role(client_role, owner_oid, 'MEMBER')` for both `anon` and `authenticated`, in addition to the existing direct-owner check. The final fixture was re-read after commit creation to verify both function blocks contain the assertion.
- The check is intentionally conservative: any role-membership path to the function owner is rejected in the disposable test. It does not assume a particular trusted owner name.
- Only the disposable SQL assertion fixture and this journal are changed. No function definition, migration, grant, RLS policy, Production data or Supabase configuration is changed.
- The first tree write omitted the `dt_submit_answer` insertion because its source anchor did not match exactly; this was caught by re-reading the committed fixture before relying on CI. The follow-up commit adds the missing assertion. New CI/CodeQL/Preview results are pending this final correction; no pass is claimed for the new owner-membership assertions yet.

## Other mission state and isolation

- TESTS PR #28: `work/qima-tests-publish-runtime-20261127-0441`, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`; last complete validation remains QIMA CI #2463, 482/482 Playwright.
- QUALITY PR #30: `work/qima-quality-review-20261127-0441`, HEAD `5ac595410d43f3045779f1abea72d1810c53fa67`; last complete validation remains QIMA CI #2464, 457/457 Playwright. NVDA, VoiceOver and TalkBack remain manual-device blockers.
- PERFORMANCE PR #31: `work/qima-performance-baseline-20261127-0441`, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`; last complete validation remains QIMA CI #2471, 441/441 Playwright. Real HTTP/PostgREST profiling remains blocked on an authorized non-production staging environment.
- The four mission PRs remain OPEN / DRAFT and target `ci/qima-mission-validation-base-20261127`. Pairwise changed-file intersections were zero before Run48; this change is confined to the SECURITY fixture and its SECURITY journal.
- No rebase, cherry-pick, merge, cross-mission integration, force-push, or base change was performed.

## Next steps

1. Run the updated SECURITY fixture on the disposable PostgreSQL harness and inspect both `pg_has_role` owner-membership assertions.
2. Review the remaining Decision Tree SECURITY DEFINER functions for the same owner-membership gap, without changing live grants or assuming Production owner names.
3. Keep the SQLSTATE `22003` public mapping unchanged until the Decision Tree HTTP error contract is reviewed separately.
4. TESTS remains blocked on the business decision for `ActionContext.idempotencyKey` retention.
5. QUALITY needs real NVDA, VoiceOver and TalkBack sessions.
6. PERFORMANCE needs an authorized non-production staging environment for reproducible HTTP/PostgREST, CPU, memory and p50/p95/p99 measurements.

## Safety

- No Supabase Production data, schema, migration, secret, grant, persistent RLS policy or configuration was changed.
- No Production deployment, PR merge, branch-protection change, force-push, rebase, cherry-pick or cross-mission integration was performed.
