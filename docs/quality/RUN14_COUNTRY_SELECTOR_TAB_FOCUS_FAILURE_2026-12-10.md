# RUN14 — QUALITY country-selector keyboard failure diagnosis

Date: 2026-12-10 (KST)

## Provenance

- Repository: `meridane/QimaTrade-MVP`
- Isolated branch: `work/qima-quality-tab-focus-diagnosis-20261210-0149`
- Base: PR #26 reference `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Related validation PR: [#30](https://github.com/meridane/QimaTrade-MVP/pull/30)
- Failed workflow: [QIMA CI #45968255550](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255550)
- Failed job: `140405324940` — Typecheck, audit, build and browser tests
- CodeQL: [#45968255521](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255521) SUCCESS

## Observed failure

The browser suite reached the new test
`offer country selector supports Escape and keyboard selection with focus restoration`.
Its retry failed at the assertion immediately after pressing Tab:

```ts
await page.keyboard.press("Tab");
await expect(southKorea).toBeFocused();
```

The locator resolved to the South Korea button, but it did not receive focus within five seconds. The log shows the same assertion failing on the first attempt and retry.

Other checks in that run succeeded: TypeScript, dependency audit, production build, isolated PostgreSQL security fixture, PostgreSQL 16 and 17.6. CodeQL also succeeded. The overall browser job failed because of this keyboard-focus assertion.

## Interpretation — hypothesis, not confirmed defect

The test assumes that Tab from the search input moves focus directly to the filtered option. The available log proves that assumption was not satisfied in the tested browser environment. It does not establish whether the component's intended interaction model is Tab navigation, arrow-key navigation, or a deliberate focus trap.

The failure is therefore a confirmed test failure, not yet a confirmed accessibility defect in the component.

## Safe next investigation

1. Inspect the exact CountrySelect component at the tested PR #30 head.
2. Determine its documented/implemented keyboard model and focus-management behavior.
3. If options are intended to use roving focus, test the supported arrow-key sequence and assert focus on the option.
4. If Tab navigation is intended, inspect the DOM order, disabled/hidden elements and focus effects before changing implementation.
5. Keep the post-selection focus-restoration assertion separate from the pre-selection option-navigation assertion.
6. Re-run the focused Playwright test, then the full QIMA CI on the isolated QUALITY branch.

No component or test source was changed in this run because the component path and exact implementation were not available from the retrieved source snapshot.

## Mission safety

- Documentation-only change.
- No Supabase Production data, schema, migrations, secrets, grants or persistent RLS policies changed.
- No deployment, merge, force-push or branch-protection change.
- No vulnerability is inferred from this synthetic browser test.
