# QimaTrade SECURITY — Run 36 (2026-12-02)

## Verified starting state

- Repository: `meridane/QimaTrade-MVP`.
- Protected PR #26 remains OPEN / DRAFT / not merged at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- Starting SECURITY HEAD: `de97d048322a5558c7bcdb64da2b63893a951232`.
- SECURITY PR #27 remains OPEN / DRAFT and targets `ci/qima-mission-validation-base-20261127`.
- The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from exact Git blob `62402d582cf9f60b229b5214745d62507448fed7`: 2,979,982 characters / 15,930 lines. Its latest recorded checkpoint is QA484 (2026-11-27); the large file is preserved without reconstruction or replacement.

## Previous CI failure diagnosed

QIMA CI #2476 (`46761963262`) ran against the earlier test commit `b8b8c10d`.

- TypeScript, dependency audit, Next.js build, isolated SECURITY fixture, PostgreSQL 16 and PostgreSQL 17.6 jobs succeeded.
- Browser Verify failed one assertion in `tests/e2e/decision-tree-answer-input.spec.ts`; the other 479 Playwright tests passed.
- The assertion expected HTTP 401 for the maximum PostgreSQL int4 revision. The request reached the downstream Supabase Auth/session boundary, where the synthetic environment produced an Auth transport/auth error and the route returned HTTP 500. The input-boundary test had incorrectly coupled its assertion to that downstream environment response.
- This was a test expectation defect, not evidence that the int4 range check rejected a valid maximum or that Production was affected.

## Changes published on SECURITY

1. `lib/decision-tree/public-errors.ts` — new allowlist mapper. It preserves the route's existing documented public domain codes and HTTP statuses, while replacing unknown Error messages, plain-object diagnostics, and suffixed lookalike codes with the generic `Unable to submit answer` response.
   - Commit: `7b5ff39b88c719fc5f1790add3f32e1fb5730b75`.

2. `app/api/decision-tree/answer/route.ts` — the catch now delegates to the public error mapper rather than returning arbitrary `error.message`.
   - Commit: `7f2527d9ae2d4923835c82d842c868ccc10c198a`.

3. `tests/e2e/decision-tree-answer-input.spec.ts` — the maximum-int4 test now asserts the request is not rejected as malformed, without depending on the synthetic downstream Auth status. Added direct mapper coverage for allowlisted public errors, unknown backend diagnostics, plain objects that imitate public codes, and suffixed error strings.
   - Commit: `a40d8ac7afad79e84fb56af2cc8c3ee22ef6c4c1`.

The earlier int4 range guard remains in place: values above 2,147,483,647 are rejected before session lookup; the maximum representable value passes request-shape validation.

## Validation

- Previous CI #2474 (`46754507990`) is SUCCESS: 480/480 Playwright, TypeScript, dependency audit, build, isolated SECURITY fixture, PostgreSQL 16/17.6 and CodeQL #2396 succeeded. This validates the previous test commit, not the new changes in this run.
- CI #2476 is FAILURE only because of the single maximum-int4 downstream-status assertion described above; its PostgreSQL 16 and 17.6 jobs succeeded and its isolated SECURITY fixture succeeded.
- New QIMA CI #2479 (`46772108867`) for commit `a40d8ac7` is PENDING with no jobs published at the latest check.
- CodeQL #2401 (`46772108971`) is IN PROGRESS.
- Vercel Preview for code commit `a40d8ac7` is now SUCCESS (commit status reports deployment completed).
- No local test run is claimed. The new mapper and corrected Playwright expectations remain unvalidated until CI #2479 completes.

## Remaining separate work

- Review the SQL int4 increment boundary in `dt_submit_answer`: a new non-duplicate command at revision 2,147,483,647 may overflow on increment. Any guard must preserve duplicate idempotent replay and return a stable domain error. No SQL migration or function was changed in this run.
- Review public error mapping in other Decision Tree routes separately; do not expand this patch without tests.
- The Decision Tree session UPDATE/DELETE and history-retention contract still requires a business decision. Disposable RLS fixtures characterize behavior only.
- No Production schema, data, migration, secret, grant, RLS policy, or persistent configuration was changed.

## Isolation and safety

- Only SECURITY files were changed in this run.
- TESTS, QUALITY, and PERFORMANCE branches were not modified.
- No Supabase Production data/schema/migrations, secrets, grants, persistent RLS policies, or configuration were changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.


## Post-push refresh

- PR #27 is OPEN / DRAFT / mergeable at documentation HEAD `7de89162d77a917569b70aa7c416fb85bd39ecef`.
- QIMA CI #2479 remains PENDING with no jobs published at the latest check; it is tied to code/test commit `a40d8ac7`, before this documentation-only commit.
- CodeQL #2401 is now SUCCESS.
- Vercel status for code commit `a40d8ac7` is SUCCESS.
- SECURITY compares against PR #26 as 364 commits ahead / 0 behind. Its changed-file list has zero intersection with TESTS, QUALITY, and PERFORMANCE. No other mission branch was changed.
