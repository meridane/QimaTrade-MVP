# QimaTrade SECURITY — Run46 (2026-12-02)

## Starting state and provenance

- Re-read PR #26 before work: OPEN / DRAFT / not merged / mergeable=true; source branch `fix/create-offer-status-contract`, base `main`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, 2,570 commits ahead / 0 behind, 312 changed files.
- PR #26 QIMA CI #2036, CodeQL #1962 and Vercel status are SUCCESS.
- The five latest PR #26 commits were checked: `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, `8108adac`.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from PR #26 HEAD at blob `62402d582cf9f60b229b5214745d62507448fed7`. The returned beginning still says last verification 24 November; the final historical section is QA484 (27 November). The large historical register was not rewritten; this run is append-only in this companion journal.
- PR #27 before this run: code/test commit `4b821593`, documentation HEAD `b00a6c40`. PR #27 remained OPEN / DRAFT / unmerged.

## Previous SECURITY owner assertion closed

- QIMA CI #2505 (run `46864530352`) is now **SUCCESS**.
  - Verify job: **487 Playwright passed**; TypeScript, npm audit, Next.js build, Chromium and the isolated QIMA SECURITY fixture all succeeded.
  - PostgreSQL 16 CREATE_OFFER integration: **SUCCESS**.
  - PostgreSQL 17.6 compatibility: **SUCCESS**.
  - The isolated fixture executed the full `dt_select_product_master` ACL assertion block. It completed without exception, including the new `pg_proc.proowner` / `pg_has_role(..., 'MEMBER')` checks that reject a client-owned or client-inheritable helper owner.
  - The fixture runner reported completion and removed its disposable resources.
- CodeQL #2426 (run `46864530300`): **SUCCESS**.
- Vercel Preview for code/test commit `4b821593`: **SUCCESS**.
- The later journal-only commit `b00a6c40` has QIMA CI #2506 jobs **SUCCESS**, CodeQL #2427 **SUCCESS**, and Vercel **SUCCESS**.
- This validates only the disposable PostgreSQL fixture. It does not identify or certify the live Supabase Production owner.

## New SECURITY characterization: int4 revision exhaustion

### Source review

- Canonical migration: `supabase/migrations/20261201170000_revalidate_dt_submit_answer_membership.sql`.
- `dt_submit_answer` declares both `p_expected_revision` and `v_next_revision` as PostgreSQL `integer`.
- Existing idempotency lookup occurs before the expected-revision comparison and before `v_next_revision := p_expected_revision + 1`.
- At the maximum signed int4 value (2,147,483,647), a new valid command reaches the integer increment and is expected to raise SQLSTATE `22003` (numeric value out of range). No public error-contract change is proposed in this run.

### Change published

- Commit `ad9a1ea7291a33bcbd04e951a13e8d4bb617342f` adds `supabase/fixtures/qima_dt_submit_answer_revision_overflow.sql`.
- Commit `d4d4afb6ecdc1c9247cddf651ff49495d78c7781` wires the fixture into `scripts/test-qima-security-fixture.sh`.
- Commit `f9d9c3a2a8643dc8eb301137ee896bd579540f56` adds an explicit preflight check that the fixture exists.
- The fixture uses a separate synthetic session and a reverse transition edge, leaving the canonical membership-race session unchanged.
- It first creates one valid answer, advances the synthetic session revision to INT_MAX as the disposable fixture owner, then verifies:
  1. Replaying the existing command still returns the original result before revision checking/increment.
  2. A new valid command at INT_MAX raises SQLSTATE 22003.
  3. The failed new command creates no observation or transition and leaves session revision, status and current node unchanged.
- All setup and assertions are inside a transaction ending in ROLLBACK. The fixture is executed only in the disposable `qima_dt_submit_test` database.
- No function, migration, API error mapping or business contract was changed.

## Current validation for the new fixture

- QIMA CI #2507 (run `46869672490`) on the initial fixture commit `ad9a1ea7`: **IN PROGRESS** at the last read. Its browser job is still running; PostgreSQL 16 and 17.6 jobs are still in CREATE_OFFER compatibility steps. This run predates runner integration, so it cannot validate the new fixture execution.
- QIMA CI #2508 (run `46869686151`) on the runner-integration commit: **PENDING / no jobs published** at the last read.
- QIMA CI #2509 (run `46869780593`) on code/test HEAD `f9d9c3a2`: **PENDING / no jobs published** at the last read.
- CodeQL #2428 (run `46869672479`), #2429 (run `46869686167`) and #2430 (run `46869780523`) are all **SUCCESS**.
- Vercel for the initial fixture commit `ad9a1ea7` is **SUCCESS**. The runner-integration commits `d4d4afb6` and `f9d9c3a2` report the provider's `build-rate-limit` failure. This is not a GitHub Actions, TypeScript, SQL or application test result.
- No passing result is attributed to the revision-overflow fixture until QIMA CI #2509 completes and its Verify logs confirm the fixture ran. The prior 487/487 result belongs to the previous SECURITY code/test HEAD only.

## Other missions and isolation

- SECURITY PR #27 remains on `work/qima-security-error-boundary-20261127-0441`, based on PR #26 HEAD `61002cb2`.
- TESTS PR #28 remains on `work/qima-tests-publish-runtime-20261127-0441`, HEAD `82076f3e`; last complete validation QIMA CI #2463: 482/482 Playwright.
- QUALITY PR #30 remains on `work/qima-quality-review-20261127-0441`, HEAD `5ac59541`; last complete validation QIMA CI #2464: 457/457 Playwright. TalkBack procedure is documented but not executed on a device.
- PERFORMANCE PR #31 remains on `work/qima-performance-baseline-20261127-0441`, HEAD `103f06d8`; last complete validation QIMA CI #2471: 441/441 Playwright. The query-budget test is static and is not a real latency profile.
- All four branches still use PR #26 HEAD `61002cb2` as merge-base. After the new SECURITY fixture, runner guard and this journal were published, all six pairwise file-set intersections were rechecked and remain empty.
- No TESTS, QUALITY or PERFORMANCE files were modified in this run.

## Risks, limitations and next steps

- The int4 boundary is a deterministic source-level behavior; the new fixture is intended to characterize it, not to declare a vulnerability.
- Preserve idempotent replay ordering. Any change from SQLSTATE 22003 to a stable domain error would alter a public contract and requires separate review.
- Next SECURITY step: wait for QIMA CI #2509; inspect Verify logs and confirm the overflow fixture runs successfully in both PostgreSQL 16 and 17.6. If it fails, fix only the disposable fixture/runner first.
- TESTS remains blocked on a business decision for `ActionContext.idempotencyKey` retention.
- QUALITY still needs real NVDA, VoiceOver and TalkBack sessions.
- PERFORMANCE still needs an authorized non-production staging environment for HTTP/PostgREST, CPU, memory and p50/p95/p99 measurements.

## Safety

- No Supabase Production data, schema, migration, secret, grant, persistent RLS policy or configuration was changed.
- No Production deployment, PR merge, force-push, branch-protection change, rebase, cherry-pick or cross-mission integration was performed.
