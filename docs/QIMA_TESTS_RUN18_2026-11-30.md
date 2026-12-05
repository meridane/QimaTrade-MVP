# QIMA TESTS Run 18 — 2026-11-30

## Scope

This checkpoint follows PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. Work remains isolated on `work/qima-tests-publish-runtime-20261127-0441`; no changes were made to PR #26.

## Change

Added a focused Playwright regression in `tests/e2e/action-runtime-publish-product-request.spec.ts` for a valid request ID surrounded by a tab and newline. The assertion verifies that the runtime trims surrounding whitespace before sending `p_request_id` to `dt_publish_product_request`, while preserving the authenticated context user and avoiding redirects.

No runtime or business contract was changed.

The first test commit, `156c5a95`, encoded literal backslash sequences instead of actual TypeScript tab/newline escapes. Its superseded QIMA CI run #46328242053 failed only this new Playwright assertion. The fixture was corrected in `e1da486614708c07fd9059c8fb280a43113a19f0`; the current source now contains the intended `\t` and `\n` escape sequences, which evaluate to actual whitespace.

## Validation

- Superseded run #46328242053: one Playwright failure on the superseded fixture encoding; this is not evidence of a runtime defect.
- Final CodeQL #46328270682: SUCCESS.
- Final QIMA CI #46328270551: PENDING at this checkpoint; it has not yet validated the corrected test.
- Vercel Preview status on the current PR head: SUCCESS.
- Previous baseline CI #2362 remains SUCCESS with 477 Playwright tests and PostgreSQL 16/17.6.

No new 478-test pass is claimed until the final QIMA CI run completes.

## Next

Wait for #46328270551 to start after the superseded run releases the workflow concurrency slot. Confirm the whitespace test passes, then record the full Verify and PostgreSQL results.

## Final CI closeout — 2026-11-30 10:18 KST

The corrected whitespace fixture has now passed the full validation:

- QIMA CI [#2370](https://github.com/meridane/QimaTrade-MVP/actions/runs/46328270551), code HEAD `e1da486614708c07fd9059c8fb280a43113a19f0`: **SUCCESS**.
- Verify job `141554315814`: **478 Playwright passed (36.7s)**; dependency audit, TypeScript, Next.js build, Chromium/browser tests, and isolated QIMA security fixture succeeded.
- The new test is explicitly present in the log: `PUBLISH_PRODUCT_REQUEST runtime trims surrounding request ID whitespace before the publish RPC` — **PASS**.
- PostgreSQL 16 integration job `141554315813`: **SUCCESS**.
- PostgreSQL 17.6 compatibility job `141554315921`: **SUCCESS**.
- CodeQL [#2292](https://github.com/meridane/QimaTrade-MVP/actions/runs/46328270682): **SUCCESS**.
- Vercel Preview for the code HEAD: **SUCCESS**.

The earlier statement that #2370 was pending is superseded. The intermediate run `#46328242053` remains a superseded test-fixture encoding failure; the corrected commit passed the full run above. The count is 478 for this run, not a transfer of the previous 477-test baseline.
