# QimaTrade SECURITY — Run 38 (2026-12-02)

## Verified starting state

- Repository: `meridane/QimaTrade-MVP`.
- Protected PR #26: OPEN / DRAFT / not merged / mergeable at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, branch `fix/create-offer-status-contract`, base `main`.
- PR #26 metadata: 2,570 commits ahead of `main`, 0 behind, 312 changed files (98,801 additions / 266 deletions). No submitted reviews and no review threads.
- The five latest PR #26 commit records were fetched individually: `61002cb2` (canonical CI #2035 closeout), `1c3495ba` (QA484 canonical closeout), `ee95eb88` (QA484 Verify/CodeQL results), `eddb7d46` (QA484 malformed FAILED route coverage), and `8108adac` (malformed FAILED CREATE_OFFER route regression).
- Current PR #26 checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- The complete canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` Blob `62402d582cf9f60b229b5214745d62507448fed7` was fetched and read: 2,979,982 characters / 15,930 lines. Its last historical entry remains QA484 (2026-11-27). The canonical file was not modified.

## Previous SECURITY change closed

QIMA CI #2480 (`46779946175`) on the inherited-error-key guard commit `b604c82d8fe8bd72935d8532a8d6dcef97a2980e` is **SUCCESS**.

- Verify job `143115178521`: **482 Playwright passed (37.8s)**.
- TypeScript, dependency audit, Next.js build, Chromium/browser tests and the isolated QIMA security-contract fixture: **SUCCESS**.
- PostgreSQL 16 integration job `143115179020`: **SUCCESS**.
- PostgreSQL 17.6 compatibility job `143115179209`: **SUCCESS**.
- CodeQL #2402 (`46779946405`): **SUCCESS**.
- Vercel Preview for the preceding SECURITY branch HEAD: **SUCCESS**.
- The five inherited property-name cases in `decision-tree-answer-input.spec.ts` ran within the passing mapper test.
- Prepared-transaction failure-injection jobs concluded FAILURE at the intentionally injected failure steps; their separate assertion jobs succeeded. The skipped-result harness was SKIPPED by design and its assertion succeeded.

This validation closes the preceding answer-route mapper change. It does not validate the select-product change below.

## New source review finding

Files reviewed:

- `app/api/decision-tree/select-product/route.ts`
- `lib/decision-tree/server.ts`

The select-product route previously returned `error.message` directly for every caught error. The server helper translates known RPC domain errors into exact `Error` messages, but unknown Supabase/PostgREST errors are rethrown unchanged. Therefore arbitrary backend diagnostics could cross this HTTP boundary.

This is a source-level error-boundary weakness. No actual Production disclosure, incident, or exploitable Production vulnerability is established.

## Change published

### Public error mapper

- File: `lib/decision-tree/select-product-public-errors.ts`.
- Commit: `042d7d489b4a60f9b6c9a0c7ae930742a2f8d702`.
- Preserves existing public mappings:
  - `UNAUTHENTICATED` → 401.
  - `TENANT_MEMBERSHIP_REQUIRED` → 403.
  - `SESSION_NOT_FOUND` → 400.
  - `PRODUCT_MASTER_NOT_FOUND` → 400.
  - `PRODUCT_MASTER_NOT_IN_CLASSIFICATION` → 400.
- Unknown/non-Error diagnostics fall back to HTTP 500 / `Unable to select product master`.
- The mapper uses an own-property check so inherited JavaScript names cannot be mistaken for allowlisted codes.

### Route wiring

- File: `app/api/decision-tree/select-product/route.ts`.
- Commit: `2c45214040c88db288029b15781dcd78db51037e`.
- The catch block now returns only the mapper's public message and status; it no longer returns arbitrary `error.message`.

### Regression tests

- File: `tests/e2e/decision-tree-select-product-errors.spec.ts`.
- Commit: `7bfe2a96a0db33b79f4b6bd7182bc29edcb1ac88`.
- Two Playwright tests cover all five public error codes, unknown private diagnostics, plain-object lookalikes, suffixed codes, and inherited names (`constructor`, `toString`, `valueOf`, `hasOwnProperty`, `__proto__`).
- These tests exercise the mapper contract directly. Route wiring was reviewed in the changed route file; a full authenticated endpoint integration test remains future coverage.

No business status was changed. No SQL or migration was changed.

## Validation of the new code/test HEAD

Current code/test HEAD: `2c45214040c88db288029b15781dcd78db51037e`.

- QIMA CI #2483 (`46788962901`): **PENDING** at the latest check; no jobs had been published.
- CodeQL #2405 (`46788962864`): **IN PROGRESS**.
- Vercel Preview: **PENDING**.
- No local test run is claimed. The new select-product mapper tests have not yet received a CI result.

## Other mission checkpoints re-read

- TESTS branch `work/qima-tests-publish-runtime-20261127-0441`, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`: QIMA CI #2463 SUCCESS, **482/482 Playwright**; TypeScript, dependency audit, build, PostgreSQL 16 and 17.6 succeeded. Vercel Preview SUCCESS.
- QUALITY branch `work/qima-quality-review-20261127-0441`, HEAD `98bcdd1d177a71d9cb47af758689f5f21d0101db`: QIMA CI #2464 SUCCESS, **457/457 Playwright**; TypeScript, build, PostgreSQL 16 and 17.6 succeeded. Vercel Preview SUCCESS. Manual NVDA/VoiceOver/TalkBack checks remain unexecuted.
- PERFORMANCE branch `work/qima-performance-baseline-20261127-0441`, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`: QIMA CI #2471 SUCCESS, **441/441 Playwright**; TypeScript, build, PostgreSQL 16 and 17.6 succeeded. Vercel Preview SUCCESS. QA486 remains a synthetic database baseline, not application/API latency evidence.

## Branch isolation

All four branches were compared against the verified PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`:

- SECURITY `2c452140`: 371 ahead / 0 behind.
- TESTS `82076f3e`: 184 ahead / 0 behind.
- QUALITY `98bcdd1d`: 201 ahead / 0 behind.
- PERFORMANCE `103f06d8`: 156 ahead / 0 behind.

The six pairwise changed-file intersections are empty. The four mission PRs remain OPEN / DRAFT / mergeable and target `ci/qima-mission-validation-base-20261127`. No rebase, cherry-pick, cross-mission merge, or base change was performed.

## Next priorities and blockers

1. Close QIMA CI #2483 and CodeQL #2405 before claiming the select-product error boundary validated.
2. Add a route-level malformed JSON / non-object body contract test if the route's existing HTTP behavior can be preserved or explicitly documented.
3. Review the canonical `dt_submit_answer` RPC: `p_expected_revision` is PostgreSQL `integer`, and `v_next_revision := p_expected_revision + 1` follows the idempotent replay lookup. A new command at maximum int4 may overflow; exact duplicate replay currently returns before increment. A safe SQL guard must preserve that ordering. Any new public error code/status requires a product/API contract decision, so no SQL change was made.
4. Continue TESTS idempotency analysis only after the key-retention policy is approved.
5. Run manual screen-reader checks when NVDA/VoiceOver/TalkBack environments are available.
6. Obtain authorized non-production staging before measuring real PostgREST/API latency and N+1 behavior.

## Safety and integrity

- Only SECURITY files changed in this run.
- TESTS, QUALITY, and PERFORMANCE branches were not modified.
- No Supabase Production data/schema/migration, secret, grant, persistent RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, branch-protection change, or cross-mission integration was performed.
- Synthetic tests characterize code behavior only; they do not prove a Production vulnerability.
