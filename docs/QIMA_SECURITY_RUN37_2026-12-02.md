# QimaTrade SECURITY — Run 37 (2026-12-02)

## Verified starting state

- Repository: `meridane/QimaTrade-MVP`.
- Protected PR #26 remains OPEN / DRAFT / not merged / mergeable at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, branch `fix/create-offer-status-contract`, base `main`.
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- SECURITY PR #27 was re-read before changes: OPEN / DRAFT / mergeable, targeting `ci/qima-mission-validation-base-20261127`.
- The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from the exact PR-branch blob `62402d582cf9f60b229b5214745d62507448fed7`: 2,979,982 characters / 15,930 lines. Its latest historical entry remains QA484 (2026-11-27). The canonical history was not rewritten.

## Previous SECURITY validation closed

QIMA CI #2479 (`46772108867`) on code/test commit `a40d8ac7afad79e84fb56af2cc8c3ee22ef6c4c1` is now **SUCCESS**.

- Verify job `143092150833`: **482/482 Playwright passed (36.5s)**.
- TypeScript, dependency audit, Next.js production build, Chromium, and the isolated QIMA security-contract fixture: **SUCCESS**.
- PostgreSQL 16 integration job `143092150899`: **SUCCESS**.
- PostgreSQL 17.6 compatibility job `143092150370`: **SUCCESS**.
- CodeQL #2401 (`46772108971`): **SUCCESS**.
- Vercel Preview for `a40d8ac7`: **SUCCESS**.

The prepared-transaction setup/cleanup failure-injection jobs have FAILURE conclusions by design; their separate assertion jobs succeeded. The skipped-result harness is SKIPPED by design and its assertion succeeded. No unexpected failing job remains.

This result validates the preceding mapper implementation and int4 input correction. It does not validate the new inherited-property guard below.

## New source review finding

File: `lib/decision-tree/public-errors.ts`

The allowlist was a normal object literal indexed with an arbitrary `Error.message`. JavaScript objects inherit keys such as `constructor`, `toString`, `valueOf`, `hasOwnProperty`, and `__proto__`. A matching inherited name could therefore return a prototype member instead of the generic public error object.

This is a confirmed source-level correctness edge case in the mapper. It could yield an invalid public error shape on this exceptional path. No Production occurrence, disclosure, or exploitable vulnerability is established.

## Change published

### Mapper fix

- File: `lib/decision-tree/public-errors.ts`.
- Commit: [`6946a94a`](https://github.com/meridane/QimaTrade-MVP/commit/6946a94af8fb9287701fe8934fb416a3c42fbb50).
- The mapper now calls `Object.prototype.hasOwnProperty.call(publicDecisionTreeAnswerErrors, candidate)` before returning an allowlisted entry. All inherited names fall through to the generic `Unable to submit answer` response.

### Regression coverage

- File: `tests/e2e/decision-tree-answer-input.spec.ts`.
- Commit: [`b604c82d`](https://github.com/meridane/QimaTrade-MVP/commit/b604c82d8fe8bd72935d8532a8d6dcef97a2980e).
- Added synthetic assertions for `constructor`, `toString`, `valueOf`, `hasOwnProperty`, and `__proto__`; each must return exactly the generic status/message pair.
- Existing allowlisted public codes, unknown backend diagnostics, plain-object lookalikes, and suffixed codes remain covered.

No production contract or SQL behavior was changed.

## Validation of the new HEAD

Current SECURITY code/test HEAD: `b604c82d8fe8bd72935d8532a8d6dcef97a2980e`.

- QIMA CI #2480 (`46779946175`): **IN PROGRESS** at the latest check.
  - Typecheck/audit/build/browser Verify job: IN PROGRESS.
  - PostgreSQL 16 integration: IN PROGRESS.
  - PostgreSQL 17.6 compatibility: IN PROGRESS.
  - Prepared-transaction injected-failure jobs show their expected FAILURE conclusions; their assertion jobs succeeded. The skipped-result harness is SKIPPED by design and its assertion succeeded.
- CodeQL #2402 (`46779946405`): **IN PROGRESS**.
- Vercel Preview: **PENDING**.
- No local test run is claimed. No test result from #2479 is attributed to the new #2480 HEAD.

## Other mission checkpoints

- TESTS branch `work/qima-tests-publish-runtime-20261127-0441`: QIMA CI #2463 **SUCCESS**, 482/482 Playwright; TypeScript, audit, build, PostgreSQL 16/17.6, CodeQL #2385 **SUCCESS**. Vercel is blocked by the provider's daily build quota.
- QUALITY branch `work/qima-quality-review-20261127-0441`: QIMA CI #2464 **SUCCESS**, 457/457 Playwright; TypeScript, build, PostgreSQL 16/17.6, CodeQL #2386 **SUCCESS**. Vercel is blocked by the provider's daily build quota. NVDA/VoiceOver manual checks remain pending.
- PERFORMANCE branch `work/qima-performance-baseline-20261127-0441`: QIMA CI #2470 **SUCCESS**, 441/441 Playwright; TypeScript, build, PostgreSQL 16/17.6, CodeQL #2392 and Vercel **SUCCESS**. The QA486 measurements remain synthetic and do not establish application/API latency.

The four mission branches remain derived from PR #26 HEAD. The current SECURITY comparison is 367 commits ahead / 0 behind before this documentation commit; TESTS 184 / 0, QUALITY 201 / 0, and PERFORMANCE 156 / 0. Their changed-file lists have zero pairwise intersections.

## Next priorities

1. Close QIMA CI #2480 and CodeQL #2402 before claiming the inherited-key regression validated.
2. Audit `app/api/decision-tree/select-product/route.ts`, which still returns arbitrary `error.message`; add an explicit public-code mapper and focused regression only after checking its server-side error contract.
3. Review the SQL int4 increment boundary in `dt_submit_answer`. Any future guard must preserve exact duplicate idempotent replay before rejecting a new command at the maximum revision. No SQL change is made here.
4. Keep session deletion/history retention blocked on the product decision; do not infer the contract from disposable fixtures.

## Safety and isolation

- Only SECURITY files changed in this run.
- TESTS, QUALITY, and PERFORMANCE branches were not modified.
- No Supabase Production data/schema/migration, secret, grant, persistent RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, branch-protection change, or cross-mission integration was performed.
- Synthetic tests characterize code behavior only; they do not prove a Production vulnerability.
