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
