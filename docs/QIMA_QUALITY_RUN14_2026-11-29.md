# QimaTrade — QUALITY Run14: invalid browser locale fallback

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#30 QUALITY](https://github.com/meridane/QimaTrade-MVP/pull/30)
- Parent investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-quality-review-20261127-0441`
- Component commit: `ac6936afd29ac6b67b5ac1ae84a107c75570aa87`
- Test commit: `fbf8633dda11d4ffb3738f03654682a7525ac585`

## Change

The supplier-geography initializer now catches `Intl.Locale(navigator.language)` failures and retains the existing South Korea fallback. Browser locale metadata is external input and an invalid tag can make `Intl.Locale` throw.

A Playwright regression overrides `navigator.language` with an invalid BCP-47-like value, then verifies the form still renders the South Korea geography default and no locale parsing page error is reported.

No API, database, or business contract changed.

## Validation

- Baseline: [CI #2305](https://github.com/meridane/QimaTrade-MVP/actions/runs/46234602273) passed 452 Playwright tests, PostgreSQL 16/17.6, TypeScript, npm audit, build, and CodeQL.
- New run: [CI #2324](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252833451) browser job: SUCCESS, **453 Playwright passed in 37.0 seconds**. The new invalid-locale fallback test passed in 207 ms. CI #2324 is now **SUCCESS**. PostgreSQL 16 and 17.6 both completed the full CREATE_OFFER integration, replay/default/validation, write-privilege, RLS, wrapper-owner, and seven-function EXECUTE ACL checks. The browser job passed **453 Playwright tests in 37.0 seconds**; the invalid-locale fallback test passed in 207 ms. CodeQL #2247: SUCCESS. No unexpected job failures remain.
- CodeQL #2247: SUCCESS.
- Vercel Preview on the current PR head: FAILURE due provider `build-rate-limit`.

## Interpretation

The invalid-locale scenario is a defensive browser robustness test. It does not imply that normal browser locale values are malformed or that a Production failure was observed.

## Next step

Wait for CI #2324 and confirm the fallback test passes in Chromium, then retain the existing accessibility checklist and pursue real NVDA/VoiceOver validation separately.
