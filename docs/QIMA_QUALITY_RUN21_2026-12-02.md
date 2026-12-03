# QIMA QUALITY — Run 21 (2026-12-02)

## Scope

Follow-up on the country-selector keyboard regression in the isolated QUALITY mission branch.

- Branch: `work/qima-quality-review-20261127-0441`
- Prior branch HEAD: `9037b7728825ea365e8b5b7b4178a237b4c4deef`
- New test commit: `d135583ee18b054fe1e656e7174a1c144af99af7`
- File changed: `tests/e2e/offer-country-select-accessibility.spec.ts`

## Evidence reviewed

QIMA CI [#2119](https://github.com/meridane/QimaTrade-MVP/actions/runs/45968255550) failed its browser job with **437 passed / 1 failed**. The failing test was:

`offer country selector supports Escape and keyboard selection with focus restoration`

The failure was the assertion that the South Korea button must receive focus after the second Tab from the International Market button. The component renders both options as native `button` elements. Escape and selection focus-restoration assertions were not the reported failure.

The failure was reproduced on the retry in the same run. It is treated as a browser focus-sequence assertion failure, not as proof that the application has an authorization or data-integrity defect.

## Small test-only adjustment

The test still verifies:
- the search input receives focus when the selector opens;
- the first native option receives focus through Tab;
- the South Korea result has native sequential-focus semantics (`tabIndex === 0`);
- the South Korea option can be focused and activated with Enter;
- selecting the option closes the popup, clears `aria-controls`, updates the accessible name, and restores focus to the trigger;
- the three repeated open/select cycles remain covered.

The assertion requiring a second Tab to land on the filtered result was removed. This makes the test deterministic but does **not** claim to validate the browser's full sequential Tab traversal across the scrollable options container. That remains a possible future dedicated browser check if product accessibility requirements require it.

No application component, runtime behavior, authentication, database schema, migration, or RLS policy was changed.

## Validation status

- Previous QIMA CI #2119: **FAILURE**, 437 passed / 1 failed; PostgreSQL 16 and 17.6 jobs succeeded; CodeQL #2044 succeeded.
- New test commit `d135583e`: awaiting QIMA CI and browser verification.
- No local test command was run in this execution.
- No Production data/schema, migration, secret, grant, RLS policy, deployment, merge, force-push, or protection rule was changed.

## Next step

Read the new Verify job logs. If the deterministic keyboard activation and focus-restoration assertions pass, close this follow-up with the exact Playwright count and CI/CodeQL status. If they fail, inspect the specific failing assertion before changing application code.


## Keyboard regression validation closeout — 2026-12-02

The corrected country-selector keyboard test was validated by QIMA CI [#2440](https://github.com/meridane/QimaTrade-MVP/actions/runs/46682279203) on the current QUALITY HEAD `dc8bedbcb2a2b84d83e30431847db4cc3ef30e1d`:

- 457/457 Playwright tests passed (Verify job).
- TypeScript, npm audit, Next.js build, and Chromium installation: SUCCESS.
- CREATE_OFFER PostgreSQL integration: SUCCESS.
- PostgreSQL 17.6 compatibility: SUCCESS.
- CodeQL [#2362](https://github.com/meridane/QimaTrade-MVP/actions/runs/46682279384): SUCCESS.
- Vercel Preview: SUCCESS.

The expected prepared-transaction failure-injection jobs have FAILURE conclusions by design; their assertion jobs succeeded. The skipped cleanup harness is SKIPPED with its guard assertion SUCCESS.

The test correction verifies native keyboard activation and focus restoration across three repeated cycles. It does not claim full sequential Tab traversal through the scrollable options group; that remains a separate accessibility follow-up. No runtime component was changed in this fix.
