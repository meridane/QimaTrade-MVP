# RUN15 — Country selector keyboard CI failure evidence

Date: 2026-12-10 (KST)
Repository: `meridane/QimaTrade-MVP`
Mission: QUALITY
Reference base: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Related validation branch snapshot: `4d01ea77282d60cd83ef8c56c13c024f5c7fb786`
Workflow: QIMA CI run [#45968255550](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255550)
Browser job: `140405324940`

## Verified outcome

- TypeScript, dependency audit, production build and isolated security fixture completed successfully.
- PostgreSQL 16 integration and PostgreSQL 17.6 compatibility jobs completed successfully.
- Browser job: 437 passed, 1 failed.
- CodeQL run [#45968255521](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255521): success.
- Expected-failure cleanup harness jobs are intentionally non-successful; their dedicated assertions completed successfully.

## Exact browser failure

Test: `tests/e2e/offer-country-select-accessibility.spec.ts:26`

Assertion at line 47:
```ts
await page.keyboard.press("Tab");
await expect(southKorea).toBeFocused();
```

Observed failure: the South Korea button inside the group named `Target market options` was not focused after this Tab keypress. The failure reproduced on the first retry.

This confirms a browser-test failure on that workflow snapshot. It does **not** by itself establish whether the component violates its intended keyboard interaction contract or whether the test assumes the wrong focus sequence.

## Important separation

The run logs also contain `ECONNRESET: Auth network connection reset` messages from synthetic authentication tests; those tests continued and passed. They are not the reported failing assertion.

## Next safe investigation

1. Inspect the exact CountrySelect implementation and its keyboard/focus handlers at the validation branch commit.
2. Inspect the test setup and DOM focus order before changing either test or component.
3. Determine the intended interaction model (native Tab traversal versus arrow-key navigation) from the component contract and adjacent tests.
4. Make one isolated change on this QUALITY branch only after that evidence is available.
5. Re-run the focused Playwright test, then the full QIMA CI and CodeQL on the resulting commit.

## Scope and safety

- Documentation-only evidence record in this commit.
- No application code changed.
- No Supabase data, schema, migrations, secrets, grants or persistent RLS policies changed.
- No Production deployment, merge, force-push or protection-rule change.
- No vulnerability is inferred from synthetic tests.
