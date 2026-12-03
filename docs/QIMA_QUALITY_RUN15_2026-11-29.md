# QimaTrade — QUALITY Run15: submission error live-region assertion

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#30 QUALITY](https://github.com/meridane/QimaTrade-MVP/pull/30)
- Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-quality-review-20261127-0441`
- Test commit: `0b1cb019027011a4fe6e9638cde9088e8b3384b8`
- File: `tests/e2e/offer-form-field-accessibility.spec.ts`

## Change

The existing failed-submission scenario already asserted the generic retry message and `role="alert"`. It now also asserts `aria-live="assertive"` on that exact submission alert.

This is a narrow accessibility-contract assertion. No component, form behavior, API, or business contract changed.

## Validation status

- Previous invalid-locale baseline [CI #2324](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252833451): **SUCCESS**, 453 Playwright passed; PostgreSQL 16 and 17.6 integration jobs passed.
- New validation [CI #2334](https://github.com/meridane/QimaTrade-MVP/actions/runs/46258260096): **IN PROGRESS** at this checkpoint. The browser job is **SUCCESS with 453/453 Playwright passed (35.9 s)**; TypeScript, npm audit and Next.js build passed. PostgreSQL 16 and 17.6 have passed integration/replay/default/catalog checks through step 25; both are still at step 26, full runner write-privilege characterization.
- CodeQL #2257: **SUCCESS**.
- Vercel Preview reports the provider's deployment-rate limit; this is separate from GitHub Actions.

## Review notes

The offer-country selector suite already covers focus restoration, Escape, keyboard selection, `aria-controls`, labelled option groups and polite empty-result announcements. The offer form suite already checks target-market validation and error association. No further distinct component change was justified in this pass.

Real NVDA/VoiceOver certification remains outstanding; Chromium assertions are not represented as assistive-technology certification.

## Next step

Complete CI #2334. Then seek a real screen-reader verification session rather than adding duplicate browser assertions.

No Supabase Production data, schema, migration, secret, grant, RLS policy or persistent configuration was modified. No Production deployment, PR merge, force-push or branch-protection change was performed.
 
## Follow-up — repeated failed submission announcement cycle

- Extended the existing offer-form submission failure test with a second controlled HTTP 500 response.
- The test holds the second response pending and verifies the stale alert is removed while aria-busy=true, then the same generic alert is reinserted with aria-live=assertive when the failure returns; it also verifies aria-busy=false and exactly two API attempts.
- Test commit: 043e5cb33d8226ef0a91aa7f576d36f8aebeba8c.
- Prior accessibility CI #2334: SUCCESS (453 Playwright; PostgreSQL 16/17.6 and CodeQL #2257 successful).
- New validation [QIMA CI #2339](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261631511): IN PROGRESS at checkpoint; Chromium and both PostgreSQL jobs were still running. CodeQL #2262: IN PROGRESS.
- This validates DOM/live-region state transitions in Chromium only; it is not NVDA/VoiceOver certification.
- No application component or business behavior was changed. No Supabase Production data/schema, migration, secret, grant, RLS policy, deployment, merge, force-push, or protection setting was changed.

## CI progress update — QIMA CI #2339

- Verify job is now **SUCCESS**: TypeScript, dependency audit, Next.js production build, Chromium/browser suite, and the isolated QIMA security-contract fixture all completed successfully on the repeated-alert test HEAD.
- PostgreSQL 16 and PostgreSQL 17.6 jobs remain **IN PROGRESS**, both at the final full CREATE_OFFER runner write-privilege characterization.
- CodeQL #2262 remains **IN PROGRESS**. The overall QIMA CI run is not yet declared successful.

## Final status update — QIMA CI #2339

- CodeQL #2262 is now **SUCCESS**.
- Verify remains **SUCCESS** for the repeated-alert regression.
- PostgreSQL 16 and PostgreSQL 17.6 jobs remain **IN PROGRESS** at the final full CREATE_OFFER runner write-privilege characterization. The overall QIMA CI run is still in progress.


## Final CI #2339 closeout — 2026-11-29

- QIMA CI [#2339](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261631511) completed **SUCCESS**. Verify, PostgreSQL 16 integration, and PostgreSQL 17.6 compatibility jobs all completed successfully.
- The repeated-submission error announcement regression passed in the Chromium browser suite. This validates DOM/live-region state, not a screen-reader certification.
- CodeQL #2262 (run 46261631484) completed **SUCCESS**. Vercel Preview reported the provider's build-rate-limit failure, independent of GitHub Actions.
- NVDA/VoiceOver manual certification remains pending.
