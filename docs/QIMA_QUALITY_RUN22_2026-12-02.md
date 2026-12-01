# QIMA QUALITY — Run 22 (2026-12-02)

## Scope

Correct the country-selector keyboard regression using the actual DOM order, and restore a direct assertion for sequential Tab navigation.

- Branch: `work/qima-quality-review-20261127-0441`
- Code commit: `6639e85ba52ee3efbddcdbf26513198318ad2da7`
- Prior branch HEAD: `630535c21742a724fcd5e9ff49c5f3460793c4ee`
- PR #26 remains at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Evidence correction from the original failure

The original QIMA CI [#2119](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255550) Verify log shows the failing assertion expected the filtered South Korea button to receive focus after the **first** Tab from the search input. The actual result was inactive.

The inspected component in `app/offers/new/page.tsx` renders the native buttons in this order:
1. International Market (when enabled).
2. The filtered country buttons, including South Korea.

Therefore, the old assertion skipped the first option in DOM order. The earlier journal description of a second-Tab failure was inaccurate; this entry records the exact log evidence.

## Test change

File: `tests/e2e/offer-country-select-accessibility.spec.ts`

The new test sequence now verifies:
1. First Tab from the search input focuses International Market.
2. Second Tab focuses South Korea.
3. Enter selects South Korea.
4. The popup closes, `aria-controls` is removed, the accessible name updates, and focus returns to the trigger.
5. The sequence is repeated three times.

This remains a test-only change; no runtime component was modified.

Commit: `6639e85ba52ee3efbddcdbf26513198318ad2da7`.

## Previous validation

QIMA CI [#2459](https://github.com/meridane/QimaTrade-MVP/actions/runs/46700138357) on the previous QUALITY HEAD completed SUCCESS with 457/457 Playwright tests. TypeScript, npm audit, build, PostgreSQL 16/17.6 CREATE_OFFER integration, and the isolated security fixture passed. CodeQL [#2381](https://github.com/meridane/QimaTrade-MVP/actions/runs/46700138174) completed SUCCESS.

Those results predate the restored second-Tab assertion.

## New HEAD validation

- QIMA CI [#2464](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706388777): IN PROGRESS at closeout.
- Verify job: SUCCESS; **457/457 Playwright tests passed (38.5 s)**. The corrected country-selector test passed with the first Tab focusing International Market and the second Tab focusing South Korea, followed by Enter selection and focus restoration.
- TypeScript, npm audit, Next.js production build, Chromium installation, and the isolated QIMA security fixture: SUCCESS.
- PostgreSQL 16 and PostgreSQL 17.6 CREATE_OFFER jobs were still IN PROGRESS; overall CI is not yet closed.
- CodeQL [#2386](https://github.com/meridane/QimaTrade-MVP/actions/runs/46706388917): SUCCESS.
- Vercel Preview reports the provider build-rate-limit failure.

No success is claimed for the new sequential Tab assertions until QIMA CI #2464 completes.

## Remaining accessibility work

The automated test now checks the actual sequential Tab order for the filtered two-button case. Manual NVDA and VoiceOver validation remains outstanding, as does broader screen-reader review of the selector.

## Safety

No application runtime, SQL migration, Supabase Production data/schema, secret, grant, policy, deployment, merge, force-push, or protection rule was changed.
