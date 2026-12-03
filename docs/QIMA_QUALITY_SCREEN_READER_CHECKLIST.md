# QimaTrade — manual screen-reader acceptance checklist

Status: **Prepared; not executed**  
Scope: QUALITY mission, offer creation and login accessibility  
Baseline code reviewed: `app/offers/new/page.tsx`, `tests/e2e/offer-country-select-accessibility.spec.ts`, `tests/e2e/offer-form-field-accessibility.spec.ts`, `tests/e2e/auth-smoke.spec.ts`

## Purpose

Use this checklist to validate real assistive-technology output. Chromium/Playwright accessibility assertions do not substitute for a screen-reader session. Do not mark a scenario PASS based only on DOM attributes or browser automation.

## Record the test environment

For every session, record:

- Operating system and version:
- Browser and exact version:
- Screen reader and exact version:
- Screen-reader verbosity / speech settings:
- Browser zoom:
- Page language:
- Keyboard-only navigation: yes/no
- Tester and date:

Recommended primary combinations:

1. Windows + Firefox or Chrome + NVDA.
2. macOS + Safari + VoiceOver.
3. Android + Chrome + TalkBack.

For TalkBack, record the Android release, Chrome version, TalkBack version, speech verbosity, and whether touch exploration or an external keyboard was used. If a platform is unavailable, record it as NOT RUN rather than inferring equivalence.

## A. Country selector

- [ ] Navigate to the country selector using only the keyboard. Record the trigger's spoken name and current selected value.
- [ ] Confirm the trigger is announced as a button and its expanded/collapsed state is understandable.
- [ ] Press Enter and repeat with Space. Confirm the options group opens and the search field receives focus.
- [ ] Confirm the search field has a useful accessible name and its purpose is announced.
- [ ] Type a query that returns options. Record whether the result count or option names are understandable.
- [ ] Tab through the native option buttons. Confirm each option's name is announced without a misleading listbox/option role.
- [ ] Select an option. Confirm the group closes, the trigger exposes the new value, and focus returns to the trigger.
- [ ] Reopen the selector and move focus to the selected country and one unselected country. Confirm the reader announces the selected option's pressed/selected state and the other option's unpressed state; record the exact wording for each platform.
- [ ] Reopen the selector, type a query, then press Escape. Confirm the group closes, the search is cleared, and focus returns to the trigger.
- [ ] Search for a value with no matches. Confirm the empty-results status is announced once and is not repeated on every unrelated focus movement.

## B. Offer form validation and submission

- [ ] Navigate through the required name and quantity fields. Confirm labels, required state, and the quantity minimum are understandable.
- [ ] Submit with required values missing. Record the browser/reader announcement and focus target.
- [ ] Trigger market and geography validation. Confirm the error is associated with the relevant field and focus moves to the corresponding control.
- [ ] Confirm the custom validation message is announced once and remains discoverable when returning to the field.
- [ ] Submit a valid form using the keyboard. Confirm the submit control's busy/disabled state is conveyed without trapping focus.
- [ ] Force a controlled submission failure in the test environment. Confirm the generic alert is announced and no raw backend diagnostic is spoken or displayed.
- [ ] Start another submission after an error. Confirm the old alert is removed and the new result is announced once.

## C. Custom “Other” controls

- [ ] Commercial terms “Other”: confirm it is announced as an action button, not as a pressed toggle. Activate it and verify focus moves to the custom field.
- [ ] Documentation “Other”: confirm it is announced as a toggle with its pressed state. Toggle it on and off and confirm the state is spoken.
- [ ] After deselecting the documentation toggle, confirm stale custom text is not submitted.

## D. Login and OAuth error announcement

- [ ] Tab through the login page from the browser content start. Record the focus order and whether every interactive element has a useful name.
- [ ] Trigger a controlled OAuth callback error in a non-production test environment.
- [ ] Confirm the alert is announced once, contains a useful public message, and does not expose provider diagnostics.
- [ ] Confirm focus is not unexpectedly moved or lost when the alert appears.

## E. Android TalkBack and touch exploration

- [ ] Start from the page heading and swipe right through the offer form. Record the order and spoken name/role/value for each field and action.
- [ ] Reach the target-market and supplier-geography triggers. Confirm TalkBack announces each as a button with its current value and expanded/collapsed state.
- [ ] Activate each selector. Confirm the search field receives accessibility focus and is announced with its purpose.
- [ ] Search for a country and move through the results with swipe navigation. Confirm each result has a distinct spoken name and its pressed state is understandable.
- [ ] Select a country. Confirm the selector closes, the chosen value is announced, and accessibility focus returns to the corresponding trigger.
- [ ] Search for a value with no matches. Confirm the polite empty-results message is announced without repeated announcements.
- [ ] Submit the form with required values missing. Confirm the relevant field and its error message are discoverable and the error is announced.
- [ ] Submit a valid form in the test environment, then force a controlled failure. Confirm the generic submission alert is announced and no backend diagnostic is exposed.
- [ ] Activate the commercial “Other” action and documentation “Other” toggle. Confirm their different button/toggle semantics and the resulting custom-field announcement.
- [ ] Repeat the key flows with touch exploration, not only swipe navigation. Record any mismatch between touch focus and TalkBack accessibility focus.

## Pass / fail rules

Mark a scenario **PASS** only when the real reader output and focus behavior meet the expected contract. Mark **FAIL** when any of these occur:

- focus is lost, trapped, or restored to the wrong control;
- a control's name, role, value, or expanded/pressed state is misleading;
- an error or empty-results message is not announced, is stale, or is repeatedly announced;
- an internal diagnostic is exposed;
- keyboard activation differs from the visible control's intended action.

For every failure, record the exact steps, expected announcement, actual announcement, focused element, browser version, and screen-reader version. Do not refactor based on a vague report; reproduce it first.

## Current evidence boundary

The existing Playwright suite validates DOM semantics and keyboard interactions. This checklist has **not** been executed with NVDA, VoiceOver, or TalkBack. The Android TalkBack section is a prepared procedure, not evidence of a completed device test. No manual screen-reader certification is claimed.
