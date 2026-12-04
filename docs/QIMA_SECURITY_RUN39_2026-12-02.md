# QimaTrade SECURITY — Run 39 (2026-12-02)

## Verified starting state

- Repository: `meridane/QimaTrade-MVP`.
- Protected PR #26: OPEN / DRAFT / not merged / mergeable at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, branch `fix/create-offer-status-contract`, base `main`.
- PR #26 metadata: 2,570 commits ahead of main, 0 behind, 312 changed files (98,801 additions / 266 deletions).
- Five latest PR #26 commits were fetched individually: `61002cb2` (canonical CI #2035 closeout), `1c3495ba` (QA484 closeout), `ee95eb88` (Verify/CodeQL evidence), `eddb7d46` (QA484 coverage note), and `8108adac` (malformed FAILED route regression).
- PR #26 checks: QIMA CI #2036 SUCCESS, CodeQL #1962 SUCCESS, Vercel SUCCESS.
- The complete canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` Blob `62402d582cf9f60b229b5214745d62507448fed7` was read, including its last 30 lines. It remains 15,930 lines / 2,979,982 characters and its latest historical entry is QA484. The canonical file was not modified.

## Previous select-product error-boundary change closed

QIMA CI [#2483](https://github.com/meridane/QimaTrade-MVP/actions/runs/46788962901) on the prior select-product error-boundary code/test snapshot is **SUCCESS**.

- Verify job `143149639283`: **484 Playwright passed (35.9s)**.
- TypeScript, dependency audit, Next.js production build, Chromium/browser tests and isolated QIMA security-contract fixture: **SUCCESS**.
- PostgreSQL 16 integration job `143149639494`: **SUCCESS**.
- PostgreSQL 17.6 compatibility job `143149638876`: **SUCCESS**.
- CodeQL [#2405](https://github.com/meridane/QimaTrade-MVP/actions/runs/46788962864): **SUCCESS**.
- Vercel Preview for that previous code/test snapshot: **SUCCESS**.
- Prepared-transaction failure-injection jobs concluded FAILURE at their intentionally injected failure steps; their separate assertion jobs succeeded. The expected skipped harness was SKIPPED and its assertion succeeded.

This closes the previous mapper/route wiring change. It does not validate the new request-body validation below.

## New source finding

File reviewed: `app/api/decision-tree/select-product/route.ts`.

The route previously called `request.json()` and accessed `body.sessionId` without guarding malformed JSON or a JSON `null` body. Malformed JSON fell through the generic error mapper as HTTP 500; `null` caused a property-access exception and also fell through as HTTP 500. Arrays and primitive values were not explicitly classified as invalid body shapes.

This is a source-level request-validation defect. It is not evidence of a Production incident or exploitable Production vulnerability.

## Changes published

### Route validation

- File: `app/api/decision-tree/select-product/route.ts`.
- Commit: `1538bae5fd759ac5d3bc3dc4f02e0d80ce91cae2`.
- JSON parsing now has a dedicated malformed-body response: HTTP 400 / `Invalid request body`.
- Null, arrays and primitive JSON values are rejected as HTTP 400 / `sessionId and productMasterId are required`.
- Object bodies continue to require non-empty string `sessionId` and `productMasterId`.
- The existing public error mapper remains responsible for failures after the request-shape boundary.
- No RPC, SQL, schema or business-status contract changed.

### Regression tests

- File: `tests/e2e/decision-tree-select-product-errors.spec.ts`.
- Commit: `af7d56d1b29defe4b412d8b87cca9d8cf702a715`.
- Added a route-level malformed JSON test expecting HTTP 400 and the exact `Invalid request body` response.
- Added a route-level non-object JSON matrix for null, array, string, number and boolean, expecting HTTP 400 and the existing required-fields response.
- These tests use the Playwright request fixture and exercise the HTTP route, not only the pure mapper.

## Validation of the new code/test HEAD

Current code/test HEAD for this change: `af7d56d1b29defe4b412d8b87cca9d8cf702a715`. Subsequent commits on this branch are documentation-only and do not change the application code or tests.

- PR #27 remains OPEN / DRAFT / not merged / mergeable and continues to target the temporary validation base, not `main`. Its latest branch tip is a documentation-only follow-up after the code/test HEAD above; no application files changed after `af7d56d1`.
- No QIMA CI or CodeQL workflow run was visible yet for the new route-level body tests at the latest read.
- Vercel Preview for the new HEAD is **PENDING**.
- CodeQL #2405 SUCCESS applies to the prior select-product mapper/route HEAD, not the newly added malformed-body validation.
- No local test run is claimed. The two new route-level tests remain unvalidated until the next GitHub Actions Verify result.

## Other mission checkpoints re-read

- TESTS branch `work/qima-tests-publish-runtime-20261127-0441`, HEAD `82076f3e83f41e43b85c70a7f3ecb7a296c1dbd0`: prior QIMA CI #2463 SUCCESS, 482/482 Playwright; TypeScript, audit, build, PostgreSQL 16 and 17.6 successful; Vercel status SUCCESS.
- QUALITY branch `work/qima-quality-review-20261127-0441`, HEAD `98bcdd1d177a71d9cb47af758689f5f21d0101db`: prior QIMA CI #2464 SUCCESS, 457/457 Playwright; TypeScript, build, PostgreSQL 16 and 17.6 successful; Vercel status SUCCESS. Manual NVDA/VoiceOver/TalkBack checks remain unexecuted.
- PERFORMANCE branch `work/qima-performance-baseline-20261127-0441`, HEAD `103f06d897bc71d12e02c2d52c0126fb969ca996`: prior QIMA CI #2471 SUCCESS, 441/441 Playwright; TypeScript, build, PostgreSQL 16 and 17.6 successful; Vercel status SUCCESS. QA486 is a synthetic database baseline, not application/API latency evidence.

## Branch isolation

All four mission branches remain separate from PR #26. Before this run, the SECURITY branch was 372 ahead / 0 behind PR #26; the two application commits and this journal are confined to SECURITY. TESTS, QUALITY and PERFORMANCE branches were not modified.

No cross-mission integration, rebase, cherry-pick, force-push or base change was performed.

## Next priorities and blockers

1. Wait for the QIMA CI and CodeQL runs for the new PR #27 merge ref; confirm both new route-level request-body tests before claiming the change validated.
2. Continue reviewing other Decision Tree HTTP boundaries for direct backend error-message exposure, without broad refactoring.
3. The `dt_submit_answer` int4 overflow edge remains a separate RPC issue. Any new public error code/status needs a product/API contract decision; preserve idempotent replay lookup before any overflow guard. No SQL change was made.
4. TESTS idempotency-key retention needs an approved business policy.
5. QUALITY manual screen-reader validation needs NVDA/VoiceOver/TalkBack environments.
6. PERFORMANCE requires authorized non-production staging before measuring real PostgREST/API latency and N+1 behavior.

## Safety and integrity

- Only SECURITY files changed in this run: the select-product route, its dedicated e2e test file, and this journal.
- TESTS, QUALITY and PERFORMANCE branches were not modified.
- No Supabase Production data/schema/migration, secret, grant, persistent RLS policy or persistent configuration was changed.
- No Production deployment, PR merge, force-push, branch-protection change or cross-mission integration was performed.
- Synthetic tests characterize code behavior only; they do not prove a Production vulnerability.


## Post-push status refresh — 2026-12-02 11:29 KST

- Immediately before this documentation-only refresh, PR #27 remained OPEN / DRAFT / not merged / mergeable. Its application/test change remains `af7d56d1`; the later branch commits only record this run.
- No new QIMA CI or CodeQL workflow run was visible yet for the latest PR merge ref. The new malformed-body tests therefore remain **pending validation**.
- The latest Vercel status for the current PR #27 branch tip is **FAILURE** with target `upgradeToPro=build-rate-limit`. This is the provider's build-rate quota response, not a reported TypeScript, application build, or Playwright failure. The earlier Preview for the preceding code/test snapshot had succeeded.
- PR #26 remains OPEN / DRAFT / not merged / mergeable at the unchanged HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; its QIMA CI #2036, CodeQL #1962 and Vercel statuses remain SUCCESS.
- Recomputed comparisons against PR #26: SECURITY 377 ahead / 0 behind (72 changed files), TESTS 184 / 0 (18), QUALITY 201 / 0 (22), PERFORMANCE 156 / 0 (25). All six pairwise mission changed-file intersections remain empty.
- This refresh changes documentation only. No application, test, SQL, Supabase or deployment behavior is changed.


## Follow-up — malformed JSON test transport correction (2026-12-02 12:46 KST)

- The first GitHub Actions run after Run39, QIMA CI [#2483](https://github.com/meridane/QimaTrade-MVP/actions/runs/46796069989), completed **FAILURE** in Verify while TypeScript, dependency audit, production build, Chromium installation, the isolated QIMA security fixture, PostgreSQL 16 and PostgreSQL 17.6 all succeeded. CodeQL [#2406](https://github.com/meridane/QimaTrade-MVP/actions/runs/46796069917) succeeded.
- The only Playwright failure was `Decision Tree select-product route rejects malformed JSON with a client error`. The request used `data: "{"` with `content-type: application/json`; Playwright's API request encoded this as a valid JSON string value, so the route correctly returned the non-object-body error `sessionId and productMasterId are required`, not the malformed-JSON error. The production route behavior was not the cause of this assertion failure.
- Corrected the test to send raw bytes with `data: Buffer.from("{")`, ensuring the HTTP body is genuinely malformed JSON. The non-object JSON matrix remains separate and unchanged.
- Corrected test commit: `4752f49640c1ca840cae4915a2442bddb8b18c03` on SECURITY branch `work/qima-security-error-boundary-20261127-0441`.
- A fresh PR-triggered QIMA CI and CodeQL run is required to validate the corrected test. No pass is claimed for the new raw-byte assertion yet.
- The failure is a test-fixture transport/encoding mismatch, not evidence of a Decision Tree production vulnerability. No application code was changed in this follow-up.
- No TESTS, QUALITY or PERFORMANCE branch was modified. No Supabase Production data/schema/migration, secret, grant, persistent RLS policy or persistent configuration was changed. No Production deployment, merge, force-push, branch-protection change or cross-mission integration was performed.
