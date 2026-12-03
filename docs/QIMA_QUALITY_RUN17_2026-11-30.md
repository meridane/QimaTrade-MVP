# QimaTrade — QUALITY Run17: post-review accessibility and submission contract

Date: 2026-11-30 (Asia/Seoul)

## Scope and branch state

- Main PR: [#26 CREATE_OFFER](https://github.com/meridane/QimaTrade-MVP/pull/26), verified HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Mission PR: [#30 QUALITY](https://github.com/meridane/QimaTrade-MVP/pull/30).
- Branch: `work/qima-quality-review-20261127-0441`.
- Reviewed code baseline: `043e5cb33d8226ef0a91aa7f576d36f8aebeba8c`.
- Last complete code validation: [QIMA CI #2339](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261631511).

## Review performed

Re-read:
- `app/offers/new/page.tsx`
- `tests/e2e/offer-country-select-accessibility.spec.ts`
- `tests/e2e/offer-form-field-accessibility.spec.ts`

Confirmed the CountrySelect disclosure contract:
- The trigger is a native button with an accessible name that includes the current value.
- `aria-expanded` and `aria-controls` track the mounted options group.
- The search input has a stable accessible name and receives focus when opened.
- Escape closes the group, clears the search, and restores focus to the trigger.
- Each choice is a native button; selection closes the group and restores focus.
- Empty results are announced with `role="status"` and polite live updates.

Confirmed the form submission contract:
- Required name/quantity and quantity minimum are native HTML constraints.
- Market/geography validation focuses the corresponding custom control and associates its error using `aria-describedby`.
- Submission failures use a generic assertive alert; the prior alert is removed during a new in-flight request.
- `aria-busy` tracks submission and returns to false after completion.
- The commercial-term "Other" control is intentionally an action button that focuses its custom field; the existing test asserts that it is not exposed as a pressed toggle.
- The documentation "Other" control is a true toggle and exposes `aria-pressed`; deselecting it removes stale custom text from native form data.

## Result

No distinct accessibility or TypeScript defect was demonstrated. No component refactor, dead-code deletion, or new browser assertion was justified. The current implementation and existing tests were left unchanged.

## Validation evidence

QIMA CI #2339 completed successfully on the reviewed code baseline:
- Verify / Playwright: **453 passed**.
- PostgreSQL 16: **SUCCESS**.
- PostgreSQL 17.6: **SUCCESS**.
- CodeQL #2262: **SUCCESS**.

This is the last complete code validation for the reviewed baseline. This Run17 note is documentation-only and does not claim a new test run for its own commit.

## Limitation and next step

Chromium/Playwright does not certify NVDA or VoiceOver behavior. A manual assistive-technology pass remains outstanding. If a real reader announces the repeated alert incorrectly or loses focus, capture the exact browser/reader/version and reproduction before changing the component.

## Safety

No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.


## Manual screen-reader preparation — 2026-11-30 08:15 KST

- Added [QIMA_QUALITY_SCREEN_READER_CHECKLIST.md](QIMA_QUALITY_SCREEN_READER_CHECKLIST.md) on this QUALITY branch. It provides repeatable NVDA/Firefox-or-Chrome and VoiceOver/Safari steps for CountrySelect, form validation/submission, both “Other” controls, and login/OAuth alerts.
- The checklist records browser/OS/reader versions, exact spoken output, focus target and pass/fail criteria. It explicitly distinguishes browser automation from actual assistive-technology certification.
- Status: **PREPARED, NOT EXECUTED**. No NVDA, VoiceOver or TalkBack session was available in this run; no manual certification is claimed.
- No component or application code changed. The prior Playwright/CI evidence remains the browser-level baseline only.


## Additional source/test audit — 2026-11-30 10:18 KST

Rechecked the CountrySelect implementation and the focused Playwright coverage:

- The trigger omits `aria-controls` while the options group is unmounted and exposes the matching group ID while open.
- The existing test asserts both directions of this relationship, including that the options group is removed on close.
- Escape and selection both restore focus to the trigger; reopening resets the search value and focuses the search input.
- The supplier-geography test checks the same controls lifecycle and the polite empty-results status.
- Form tests already cover focus on invalid market/quantity/name, associated error text, assertive submission alert, alert clearing during a retry, and `aria-busy` reset.

No distinct browser-level gap or unused code was established by this pass, so no duplicate test or refactor was added. The manual NVDA/VoiceOver checklist remains **PREPARED, NOT EXECUTED**; real assistive-technology certification is still outstanding.

This is a source/test review only. No application code changed and no new test execution is claimed.


## CI failure diagnosis and focus-sequence instrumentation — 2026-11-30 10:25 KST

The previously pending keyboard regression run has now been inspected:

- QIMA CI [#2119](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255550), code HEAD `4d01ea77282d60cd83ef8c56c13c024f5c7fb786`: **FAILURE** in Verify, with **437 passed / 1 failed**.
- TypeScript, dependency audit, production build, isolated QIMA fixture, PostgreSQL 16 and PostgreSQL 17.6 succeeded; CodeQL [#2044](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255521) succeeded.
- The only browser failure is `offer country selector supports Escape and keyboard selection with focus restoration`. After the first Tab reaches the “International Market” button, the second Tab does not leave focus on the “South Korea” button; Playwright reports that locator as inactive.
- This is a confirmed browser-test failure. It is not yet enough to classify the cause as an application accessibility defect: the active element after the second Tab must be identified before changing component behavior or weakening the expectation.

Added diagnostic-only logging after the second Tab in `tests/e2e/offer-country-select-accessibility.spec.ts`:

- Commit: `0d1c1807f7652ded7bd8dc14b728e7f532439fc4`.
- The log records the active element's tag, id, role, accessible label, text and class.
- No application component or runtime code changed.

Validation for the diagnostic commit:

- QIMA CI [#2371](https://github.com/meridane/QimaTrade-MVP/actions/runs/46334366725): **IN PROGRESS** at this checkpoint. TypeScript, dependency audit and production build have succeeded; Playwright and PostgreSQL jobs remain active.
- CodeQL run [#46334366712](https://github.com/meridane/QimaTrade-MVP/actions/runs/46334366712): **SUCCESS**.
- Vercel Preview reports the provider build-rate limit; this is separate from GitHub Actions.

No new accessibility certification is claimed. Next: inspect the emitted active-element diagnostic, then make the smallest evidence-based correction or revise the test only if the expected sequential focus order is disproven.


## Diagnostic Verify result — QIMA CI #2371 (2026-11-30 10:27 KST)

- Verify job `141571170774` is now **SUCCESS**: **453 Playwright passed (36.2s)**; dependency audit, TypeScript, Next.js production build, Chromium and the isolated QIMA security fixture all succeeded.
- The instrumented keyboard test passed. Its diagnostic line reports the active element after the second Tab as a native `BUTTON` whose text is `South Korea`; the subsequent focus assertion passed.
- This means the prior #2119 focus-order failure did **not** reproduce in #2371. One earlier failure remains on record, so this single successful rerun is not treated as proof that the scenario can never be flaky.
- CodeQL [#46334366712](https://github.com/meridane/QimaTrade-MVP/actions/runs/46334366712): **SUCCESS**.
- PostgreSQL 16 integration and PostgreSQL 17.6 compatibility jobs remain **IN PROGRESS** at this checkpoint. Overall QIMA CI #2371 is not yet closed.
- Vercel Preview remains provider-rate-limited; it is independent of the successful Verify and CodeQL checks.

Next: close both PostgreSQL jobs, then decide whether a repeat-only stability check is warranted before removing the diagnostic line. No application component change is justified by the current evidence.
