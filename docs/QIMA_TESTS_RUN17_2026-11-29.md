# QimaTrade — TESTS Run17: QA429 concurrency observation and final CI

Date: 2026-11-30 (Asia/Seoul)

## Scope and baseline

- Repository: `meridane/QimaTrade-MVP`
- Main PR: [#26 CREATE_OFFER](https://github.com/meridane/QimaTrade-MVP/pull/26)
- TESTS branch: `work/qima-tests-publish-runtime-20261127-0441`
- Mission PR: [#28 TESTS](https://github.com/meridane/QimaTrade-MVP/pull/28)
- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, OPEN / DRAFT / not merged.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was not modified; this run is recorded in the companion journal.

## QA429 initial failure — CI #2342

- [QIMA CI #2342](https://github.com/meridane/QimaTrade-MVP/actions/runs/46269829376) ran on code commit `5e0a398e`.
- Verify job `141368010002`: **SUCCESS**, 474 Playwright passed (39.1s).
- PostgreSQL 16 job `141368010028`: **SUCCESS**.
- PostgreSQL 17.6 job `141368010050`: **FAILURE** at QA429's lock-observation assertion.
- The two concurrent same-key calls themselves completed successfully and the log reports their shared committed result. The separate observer expected one granted and one waiting advisory lock, but saw `0|0|0|0`. This is a test-observation failure; it is not evidence that the application advisory lock failed.
- CodeQL #2265: **SUCCESS**.

## Narrow fixture adjustment

File changed:

- `tests/sql/fixtures/create-offer-schema.sql`

The disposable fixture now uses a 1.5-second delay for:
- existing `Concurrent Intertenant Offer %` cases; and
- the exact QA429 offer name `QA429 Concurrent Identical Offer`.

Other fixture offers retain the 0.5-second delay. This widens the test-only observation window; no application RPC, migration, production schema, or business contract changed.

Code commit:

- [`c39458f0`](https://github.com/meridane/QimaTrade-MVP/commit/c39458f0e5c538293376f252e46fdc4661ba2d8f) — `test(sql): widen QA429 same-key concurrency observation window`.

## Final validation — CI #2343

- [QIMA CI #2343](https://github.com/meridane/QimaTrade-MVP/actions/runs/46274814221): **SUCCESS** on code/test commit `c39458f0`.
- [CodeQL #2266](https://github.com/meridane/QimaTrade-MVP/actions/runs/46274814130): **SUCCESS**.

### Verify / Playwright

- Verify job `141383567256`: **SUCCESS**, **474 Playwright passed (36.0s)**.
- The log explicitly includes `PUBLISH_PRODUCT_REQUEST runtime rejects blank request IDs before the publish RPC` as test 119, **PASS**.
- Dependency audit, TypeScript, production build, Chromium and the isolated QIMA security fixture succeeded.

### PostgreSQL

- PostgreSQL 16 job `141383566965`: **SUCCESS**, 48 steps.
- PostgreSQL 17.6 job `141383567311`: **SUCCESS**, 33 steps.
- Both logs explicitly report **QA429 PASS**: two concurrent identical same-key requests returned the same committed success result; a later replay matched; one idempotency row, execution, offer and success event remained.
- Both logs also report the QA483 disposable FAILED/NULL-result characterization PASS.

The 1.5-second fixture delay is validated on both PostgreSQL CI versions. It remains a test-only timing aid, not a change to application locking.

## Blocker and next step

- QA340 remains blocked on the product owner's decision about reusing the same idempotency key after an ambiguous POST outcome versus creating a new draft. No policy was selected.
- Preserve the current QA429 fixture. Do not keep increasing sleeps. If a future runner becomes flaky, use an explicit disposable-fixture synchronization barrier.
- Continue regression coverage on independent cases; do not duplicate existing HTTP timeout, redirect, malformed JSON, truncated response, 204, or no-retry cases.

## Safety

- All SQL and concurrency checks use disposable PostgreSQL CI databases and synthetic fixture identities.
- No Supabase Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.


---

## QA TESTS follow-up — Unicode whitespace request IDs (2026-11-30 02:44 KST)

- Code/test commit: [`046bf0a7`](https://github.com/meridane/QimaTrade-MVP/commit/046bf0a77b14041ee5314102928602b3bbe150b8), changing only `tests/e2e/action-runtime-publish-product-request.spec.ts`.
- The existing blank-request-ID regression now runs two inputs: ASCII tab/newline whitespace and a Unicode-only value containing NO-BREAK SPACE, EM SPACE, and IDEOGRAPHIC SPACE (`\u00a0\u2003\u3000`).
- For each input, the test requires `PRODUCT_REQUEST_ID_REQUIRED`, exactly one action-definition lookup, zero `dt_publish_product_request` calls, no redirect target hit, and no successful ActionResult.
- Runtime/application code is unchanged. The case characterizes the existing JavaScript `String.trim()` boundary rather than changing the business contract.
- At this checkpoint, GitHub has not yet published a QIMA CI workflow run for commit `046bf0a7`; the combined Vercel status is **PENDING**. The new Unicode case is therefore **not yet validated**. Existing CI #2343 remains the last completed TESTS validation (474 Playwright; PostgreSQL 16/17.6; CodeQL #2266 all successful).
- Next: wait for the workflow associated with `046bf0a7`, then inspect the Verify result and both PostgreSQL jobs. Do not attribute the previous #2343 success to this new case.

### Safety

No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.


### CI progress — QIMA CI #2348 (2026-11-30 02:44 KST)

- [QIMA CI #2348](https://github.com/meridane/QimaTrade-MVP/actions/runs/46291475344) is **IN PROGRESS** on code/test commit `046bf0a77b14041ee5314102928602b3bbe150b8`.
- Verify job: dependency audit, TypeScript and production build have completed successfully; Chromium installation completed and browser smoke tests are running. No failed Verify step was present at this read.
- PostgreSQL 16 integration is running the initial CREATE_OFFER integration/concurrency step. PostgreSQL 17.6 compatibility is running its supported-currency/replay sequence. No failed step was present in either job at this read.
- CodeQL #2271: **SUCCESS**. Vercel Preview: **PENDING**.
- The ASCII and Unicode whitespace assertions have not yet reached a final Playwright result. Do not transfer the prior #2343 success to this commit.


### CI #2348 Verify and CodeQL closeout (2026-11-30 02:44 KST)

- Verify job `141435825571` completed **SUCCESS** and reports **474 Playwright passed (35.8s)**.
- The new test line explicitly reports: `PUBLISH_PRODUCT_REQUEST runtime rejects ASCII and Unicode blank request IDs before the publish RPC` — **PASS**.
- The test covers ASCII tab/newline whitespace and Unicode NO-BREAK SPACE, EM SPACE, and IDEOGRAPHIC SPACE. Both inputs produce `PRODUCT_REQUEST_ID_REQUIRED`, perform only the action-definition lookup, and do not call the publish RPC.
- TypeScript, dependency audit, production build, Chromium/browser tests and the isolated QIMA security fixture completed successfully.
- CodeQL #2271 completed **SUCCESS**.
- PostgreSQL 16 job `141435825623` and PostgreSQL 17.6 job `141435825278` remain **IN PROGRESS** at the CREATE_OFFER runner write-privilege characterization (step 26). No failed step was present at this read. Overall CI #2348 is not yet closed.


---

## QA TESTS closeout — CI #2348 final result (2026-11-30 03:18 KST)

- [QIMA CI #2348](https://github.com/meridane/QimaTrade-MVP/actions/runs/46291475344) completed **SUCCESS** on test commit [`046bf0a7`](https://github.com/meridane/QimaTrade-MVP/commit/046bf0a77b14041ee5314102928602b3bbe150b8).
- Verify job `141435825571`: **SUCCESS**, **474 Playwright passed (35.8s)**. The log explicitly marks test 119, `PUBLISH_PRODUCT_REQUEST runtime rejects ASCII and Unicode blank request IDs before the publish RPC`, **PASS**.
- PostgreSQL 16 job `141435825623`: **SUCCESS**. PostgreSQL 17.6 job `141435825278`: **SUCCESS**. Both logs include **QA429 PASS** for two concurrent identical same-key requests and the single persisted idempotency row, execution, offer, and success event.
- CodeQL #2271: **SUCCESS**. The expected prepared-transaction failure-injection jobs are failures by design and their assertion jobs passed; the skipped-result harness is intentionally skipped and its assertion passed. Overall QIMA CI #2348 is **SUCCESS**.

## QA TESTS follow-up — non-string request IDs (2026-11-30 03:18 KST)

- New test-only commit: [`c8e46539`](https://github.com/meridane/QimaTrade-MVP/commit/c8e46539cf21f0ed19d77d6aca915992f2325b81).
- File changed: `tests/e2e/action-runtime-publish-product-request.spec.ts`.
- The fixture override now accepts the exported `ActionInputValue` type. A new regression exercises numeric, boolean, object, and array requestId values.
- Each case must return `PRODUCT_REQUEST_ID_REQUIRED`, perform only the action-definition lookup, make zero `dt_publish_product_request` calls, and trigger no redirect. The runtime/application code is unchanged.
- At this checkpoint, no QIMA CI run has yet been published for `c8e46539`; Vercel is **PENDING**. The new non-string cases remain **PENDING CI** and are not covered by the #2348 result above.

### Next step

Inspect the workflow associated with `c8e46539`, then verify the new test in Verify and the PostgreSQL compatibility jobs. Preserve the current runtime behavior unless the test demonstrates a real contract defect.

### Safety

All test inputs are synthetic. No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.


### QIMA CI #2350 progress — non-string requestId follow-up (2026-11-30 03:18 KST)

- [QIMA CI #2350](https://github.com/meridane/QimaTrade-MVP/actions/runs/46294685392) is **IN PROGRESS** on code/test commit [`c8e46539`](https://github.com/meridane/QimaTrade-MVP/commit/c8e46539cf21f0ed19d77d6aca915992f2325b81).
- CodeQL #2273: **SUCCESS**.
- Verify job `141445866758`: dependency audit, TypeScript and production build have completed without failure; Chromium installation is in progress.
- PostgreSQL 16 job `141445866837` is running the initial CREATE_OFFER integration/concurrency tests. PostgreSQL 17.6 job `141445866801` is running its initial integration/concurrency tests. No unexpected failure was present at this read.
- The new numeric/boolean/object/array requestId assertions have not yet completed Playwright. No pass is claimed until the Verify job publishes its result.
- Vercel Preview is **SUCCESS** for this code commit.


### QIMA CI #2350 progress update — non-string request IDs (2026-11-30 03:18 KST)

- [QIMA CI #2350](https://github.com/meridane/QimaTrade-MVP/actions/runs/46294685392) remains **IN PROGRESS** on test commit [`c8e46539`](https://github.com/meridane/QimaTrade-MVP/commit/c8e46539cf21f0ed19d77d6aca915992f2325b81); CodeQL #2273 is **SUCCESS** and Vercel Preview is **SUCCESS**.
- Verify job `141445866758` has passed audit, TypeScript, build and browser smoke tests and is running the isolated QIMA security-contract fixture. PostgreSQL 16 job `141445866837` and PostgreSQL 17.6 job `141445866801` are at the full runner write-privilege characterization step. No unexpected failure is present at this read.
- The new non-string requestId test has not yet been confirmed in the final Verify summary. The overall QIMA CI remains **IN PROGRESS**.


### QIMA CI #2350 Verify closeout (2026-11-30 03:18 KST)

- Verify job `141445866758`: **SUCCESS**, **475 Playwright passed (37.6s)**. The new test `PUBLISH_PRODUCT_REQUEST runtime rejects non-string request IDs before the publish RPC` is explicitly **PASS** (test 125).
- Dependency security audit, TypeScript, production build, Chromium/browser tests, and the isolated QIMA security-contract fixture all completed **SUCCESS**.
- CodeQL #2273: **SUCCESS**. Vercel Preview: **SUCCESS**.
- PostgreSQL 16 job `141445866837` and PostgreSQL 17.6 job `141445866801` are still **IN PROGRESS**, both at full CREATE_OFFER runner write-privilege characterization. Overall QIMA CI #2350 remains **IN PROGRESS**; no final PostgreSQL result is claimed.


### QIMA CI #2350 final closeout — non-string request IDs (2026-11-30 03:37 KST)

- [QIMA CI #2350](https://github.com/meridane/QimaTrade-MVP/actions/runs/46294685392) completed **SUCCESS** on code/test commit [`c8e46539`](https://github.com/meridane/QimaTrade-MVP/commit/c8e46539cf21f0ed19d77d6aca915992f2325b81).
- Verify job `141445866758`: **SUCCESS**, **475 Playwright passed (37.6s)**; test 125 explicitly passed for numeric, boolean, object and array request IDs. Audit, TypeScript, production build, Chromium and isolated security-contract fixture passed.
- PostgreSQL 16 job `141445866837`: **SUCCESS**; PostgreSQL 17.6 job `141445866801`: **SUCCESS**. CodeQL #2273: **SUCCESS**. Vercel Preview for the code/test commit: **SUCCESS**.
- The earlier progress entries in this journal are historical snapshots; this section is the final result for #2350.

### QA TESTS follow-up — explicit JSON null requestId (2026-11-30 04:30 KST)

- New test-only commit [`3761a465`](https://github.com/meridane/QimaTrade-MVP/commit/3761a465e8e4651b14cac18c147e05494437660a) adds `null` to the existing `ActionInputValue[]` invalid requestId matrix in `tests/e2e/action-runtime-publish-product-request.spec.ts`.
- This is a distinct JSON-representable boundary case (the shared `ActionInputValue` union explicitly includes `null`). The test expects `PRODUCT_REQUEST_ID_REQUIRED`, exactly one action-definition lookup, zero publish RPC calls, and no redirect. No runtime/application code changed.
- [QIMA CI #2353](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301392777) and [CodeQL #2276](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301392776) were queued for commit `3761a465`; no result is claimed yet. Vercel Preview was pending at the first status read.

### Next TESTS step

Wait for Verify and both PostgreSQL jobs in #2353. If the new null case passes, close it with the exact test result; do not alter the runtime contract based only on a synthetic case.

### Safety

All new inputs are synthetic. No Supabase Production data/schema, migration, secret, grant, RLS policy or persistent configuration was changed. No Production deployment, PR merge, force-push or branch-protection change was performed.


### QIMA CI #2353 progress update — explicit JSON null requestId (2026-11-30 04:33 KST)

- Code/test commit [`3761a465`](https://github.com/meridane/QimaTrade-MVP/commit/3761a465e8e4651b14cac18c147e05494437660a) remains under [QIMA CI #2353](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301392777); the run is **IN PROGRESS**.
- Verify has completed dependency audit, TypeScript and production build; browser smoke tests are **IN PROGRESS**. The explicit null case is not marked PASS until the Playwright summary is available.
- PostgreSQL 16 job `141466881749` is at bootstrap catalog visibility characterization; PostgreSQL 17.6 job `141466882089` is at extension-aware bootstrap catalog characterization. Both remain **IN PROGRESS**, with no unexpected failed step at this read.
- CodeQL #2276 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301392776)): **SUCCESS**. Vercel Preview for code commit `3761a465`: **SUCCESS**.
- The intentional prepared-transaction failure harnesses and skipped harness remain paired with successful assertion jobs; these expected outcomes are not treated as unexpected failures.

No application code or database behavior changed in this progress checkpoint. Await the final Verify and both PostgreSQL jobs before closing the null-ID regression.


### QA TESTS — null requestId contract correction after CI #2353 (2026-11-30 04:36 KST)

- [QIMA CI #2353](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301392777) Verify completed with **433 passed, 1 failed, 41 not run**. The failure was only the newly added null case at `expect(outcome.result).toBeNull()`; the runtime returned a successful publish result.
- Source inspection of `lib/actions/runtime.ts` confirms the existing handler expression: `String(actionInput.requestId ?? actionContext.objectId ?? "")`. A JSON `null` requestId is intentionally treated as absent and falls back to the trusted action context `objectId`. This is an existing runtime contract, not evidence of a runtime defect. The earlier test expectation that null must be rejected was incorrect.
- Corrected in test-only commit [`f9688d5a`](https://github.com/meridane/QimaTrade-MVP/commit/f9688d5ae5a8a4ad2777373d2831977b245c9aa3): removed null from the non-string rejection matrix and added a dedicated test asserting the context-object fallback, exact publish RPC payload, successful result, and no redirect. No runtime/application code changed.
- In #2353, CodeQL #2276 is **SUCCESS**; PostgreSQL 16 and 17.6 jobs remain **IN PROGRESS** at final full-runner write-privilege characterization. The Verify failure remains a genuine test assertion failure and is not hidden by the other jobs.
- A fresh QIMA CI/CodeQL run for `f9688d5a` was not yet visible at this read. Vercel reports provider `build-rate-limit` for the new commit; this is separate from GitHub Actions.

### Next TESTS step

Wait for the new CI triggered by `f9688d5a`. Require the dedicated null-fallback test and the non-string rejection matrix to pass; then verify both PostgreSQL jobs. Keep the runtime's existing nullish fallback unchanged unless a separate product/runtime contract decision is made.


### QIMA CI #2359 closeout — explicit null requestId fallback (2026-11-30 05:31 KST)

- Current TESTS branch HEAD at this checkpoint: `9241d2c8d0b604fe3f7839ff17fee8ba3d988fe7`; PR #28 remains OPEN / DRAFT / not merged.
- [QIMA CI #2359](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301712249) completed **SUCCESS**. Verify job `141469141069` completed with **476 Playwright tests passed (36.4s)**; dependency audit, TypeScript, production build, Chromium and the isolated QIMA security-contract fixture all passed.
- The dedicated regression `PUBLISH_PRODUCT_REQUEST runtime falls back to the trusted context object ID when requestId is null` is explicitly **PASS** (Playwright test 127). It verifies the successful result, context-derived object/request IDs, exact publish RPC payload, and no redirect. This confirms the existing nullish fallback in `lib/actions/runtime.ts`; no runtime/application code was changed.
- PostgreSQL 16 job `141469141096` and PostgreSQL 17.6 job `141469141041` both completed **SUCCESS**. CodeQL #2281 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46301712209)) completed **SUCCESS**.
- Vercel's status for this documentation HEAD is the provider `build-rate-limit` failure. This is separate from the successful GitHub Actions validation and is not an application build failure.
- The expected prepared-transaction failure-injection jobs are FAILURE by design, their assertion jobs are SUCCESS, and the skipped harness is SKIPPED as designed with its assertion SUCCESS. No unexpected failing job remains.
- The earlier #2353 assertion failure (433 passed, 1 failed, 41 not run) remains a genuine historical failure and is not erased; #2359 validates the corrected test expectation. All inputs are synthetic; no Production data/schema, migration, secret, grant, RLS policy or persistent configuration changed.

### Next TESTS step

Keep the runtime contract unchanged. Review the missing-property (`requestId` omitted) case against the explicit-null fallback test before adding anything; avoid duplicate fallback coverage. Keep QA340 blocked on the product decision about idempotency-key reuse after a lost POST response.

### QA TESTS follow-up — omitted requestId fallback (2026-11-30 05:31 KST)

- Test-only commit [`6d1718e3`](https://github.com/meridane/QimaTrade-MVP/commit/6d1718e31ff8b1ccd03cea7a84cb972db887cdcc) adds a distinct regression for an omitted `requestId` property, alongside the already validated explicit-JSON-null case. The helper now supports omitting the property entirely; the test asserts that the trusted context `objectId` supplies the publish RPC request ID and that the action succeeds without redirect.
- No application/runtime code changed. This distinguishes an absent property from an explicit `null` at the input-construction boundary without changing the existing nullish-fallback contract.
- [QIMA CI #2360](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307226519) was **QUEUED** at the last read; CodeQL #2282 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307226513)) was **IN PROGRESS**; Vercel Preview was **PENDING**. No pass is claimed for the new omitted-property test until Verify and both PostgreSQL jobs complete.

### Next TESTS step

Wait for CI #2360. If the omitted-property fallback passes, close the pair of absent/null fallback cases. Do not change the runtime contract unless an independent product/runtime decision requires it.

### QIMA CI #2360 progress — omitted requestId fallback (2026-11-30 05:31 KST)

- [QIMA CI #2360](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307226519) is **IN PROGRESS** for test commit `6d1718e31ff8b1ccd03cea7a84cb972db887cdcc`. CodeQL #2282 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46307226513)) is **SUCCESS**; Vercel for the code commit is **SUCCESS**.
- Verify has passed dependency audit, TypeScript and production build; browser smoke tests are currently running. The dedicated omitted-property fallback test has not yet appeared in the completed Playwright log.
- PostgreSQL 16 is at database-local role settings/default ACL characterization; PostgreSQL 17.6 is at replication-slot catalog characterization. No unexpected failed step is present. The new omitted-property case remains unvalidated until Verify and both PostgreSQL jobs complete.

### QIMA CI #2360 Verify closeout — omitted requestId fallback (2026-11-30 05:31 KST)

- Verify job `141485235615` completed **SUCCESS** with **477 Playwright tests passed (38.1s)**. The new omitted-property regression is explicitly **PASS** as test 132: `PUBLISH_PRODUCT_REQUEST runtime falls back to the trusted context object ID when requestId is omitted`.
- The Verify log also reports `PASS: local QIMA security-contract fixture assertions completed.` Dependency audit, TypeScript, production build, Chromium and browser tests completed successfully.
- CodeQL #2282 is **SUCCESS** and Vercel Preview for the code commit is **SUCCESS**.
- PostgreSQL 16 job `141485235672` and PostgreSQL 17.6 job `141485235377` are still **IN PROGRESS**, both at `Characterize full CREATE_OFFER runner write privileges`. The overall CI #2360 is therefore not yet closed.
- Expected prepared-transaction failure-injection jobs remain FAILURE by design, with separate assertion jobs SUCCESS; the skipped harness is expected and its assertion succeeded. No unexpected failure is present.

### Next TESTS step

Wait for both PostgreSQL jobs in #2360. The absent-property and explicit-null fallback cases now have browser-level PASS evidence; do not change runtime behavior.

---

### QIMA CI #2362 closeout — blank requestId regression (2026-11-30 07:36 KST)

- Test commit `df71991cfaba331dfca8a2502c143ff6f7cf9b1a` completed [QIMA CI #2362](https://github.com/meridane/QimaTrade-MVP/actions/runs/46311637719) with overall **SUCCESS**.
- Verify job `141499126120` completed **SUCCESS** with **477 Playwright tests passed (37.9s)**. The log explicitly marks test 119, `PUBLISH_PRODUCT_REQUEST runtime rejects ASCII and Unicode blank request IDs before the publish RPC`, as **PASS**; its matrix now includes the empty string, ASCII whitespace, and the selected Unicode whitespace characters.
- Verify also completed dependency audit, TypeScript, Next.js production build, Chromium/browser tests, and the isolated QIMA security-contract fixture successfully.
- PostgreSQL 16 job `141499126009` and PostgreSQL 17.6 job `141499125653` both completed **SUCCESS**. CodeQL #2284 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46311637623)) completed **SUCCESS**. Vercel Preview for this code HEAD is **SUCCESS**.
- The prepared-transaction setup/cleanup failure jobs report their intentionally injected FAILURE outcomes; the corresponding assertion jobs are **SUCCESS**. The skipped harness is SKIPPED by design and its assertion job is SUCCESS. No unexpected failing job remains.
- This closes the empty/whitespace request-ID browser regression on the code commit. It does not change the runtime contract or establish a Production issue. The subsequent commit is documentation-only and is not claimed as a separately tested code change.
- No Supabase Production data/schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or protection-rule change was performed.

### Next TESTS step

Keep the explicit-null and omitted-property context-object fallback tests separate from the blank/non-string rejection matrix. Do not alter the runtime's nullish fallback without an explicit product/runtime contract decision; QA340 remains blocked on the product decision about idempotency-key reuse after a lost POST response.


### QIMA CI #2365 progress — documentation HEAD revalidation (2026-11-30 07:42 KST)

- This run is on documentation-only HEAD 67c4d3887140c4cc5338cd4a8220415b281fad79; the code/test commit remains df71991cfaba331dfca8a2502c143ff6f7cf9b1a and was already fully validated by #2362.
- Verify job 141522101091 completed **SUCCESS** with **477 Playwright tests passed (38.2s)** and the isolated QIMA security-contract fixture passed. The blank/ASCII/Unicode request-ID regression remains covered by test 119.
- CodeQL run 46318880946 ([run](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318880946)) completed **SUCCESS**.
- PostgreSQL 16 job 141522101076 and PostgreSQL 17.6 job 141522101096 remain **IN PROGRESS** at full CREATE_OFFER runner write-privilege characterization. QIMA CI #2365 is not yet closed.
- This documentation-only revalidation does not supersede the complete #2362 SUCCESS for the code commit. No runtime behavior or Supabase Production state changed.

### Next TESTS step

Wait for the two PostgreSQL jobs in #2365 if a fully green check on the current documentation HEAD is desired. The code change itself is already fully validated by #2362; keep the explicit-null and omitted-property fallback cases distinct from the blank/non-string rejection matrix.


### QIMA CI #2365 closeout — current TESTS PR event (2026-11-30 08:15 KST)

- GitHub Actions run [#2365](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318880931) completed with overall **SUCCESS**. The pull-request event identifies PR #28 head `b055259c51e6b19a3f87def42c50067c94c7b04f`; the run's event SHA is `67c4d3887140c4cc5338cd4a8220415b281fad79`.
- Verify job `141522101091` completed **SUCCESS** with **477 Playwright passed (38.2s)**. The isolated QIMA security-contract fixture also completed successfully.
- PostgreSQL 16 job `141522101076` and PostgreSQL 17.6 job `141522101096` both completed **SUCCESS**. CodeQL run [46318880946](https://github.com/meridane/QimaTrade-MVP/actions/runs/46318880946) completed **SUCCESS**.
- The code/test change `df71991cfaba331dfca8a2502c143ff6f7cf9b1a` was separately validated by QIMA CI #2362: 477 Playwright passed, PostgreSQL 16/17.6 SUCCESS, CodeQL #2284 SUCCESS. #2365 is the later PR-event revalidation of the documentation checkpoint; these results are not conflated.
- Prepared-transaction failure-injection jobs report their expected FAILURE outcomes, with dedicated assertion jobs SUCCESS. The skipped harness is SKIPPED by design and its assertion is SUCCESS. No unexpected failure remains.
- No runtime contract was changed. Explicit-null and omitted-property requestId fallback remain distinct from blank/non-string rejection. No Supabase Production data/schema, migration, secret, grant, persistent policy, Production deployment, merge, force-push, or protection-rule change was made.

### Next TESTS step

Keep the existing requestId matrix stable. The next useful test should target a distinct recovery or concurrency boundary in the publish flow, not duplicate nullish-fallback or whitespace cases. Any new test must preserve the one-RPC/no-retry contract and assert the final state.


### TESTS follow-up review — publish RPC 429 coverage (2026-11-30 08:15 KST)

- Re-read `tests/e2e/action-runtime-publish-product-request.spec.ts` and `lib/actions/runtime.ts` on the current TESTS branch.
- The suspected publish-RPC rate-limit gap is already covered by the existing test `PUBLISH_PRODUCT_REQUEST runtime does not retry a publish RPC HTTP 429 or expose diagnostics`. Its synthetic response includes `Retry-After: 0`; the assertion requires exactly one definition lookup and one publish RPC, no redirect, a stable `UPSTREAM_RATE_LIMITED` message, and no raw `details`/ `hint` text.
- The same file also covers action-definition 408/429, publish 408, publish 401/403, and publish 500/502/503/504. No duplicate test was added.
- This was a source review only; no test execution is attributed to this documentation commit. The previously recorded #2362/#2365 Playwright and PostgreSQL results remain the validation evidence.

### Next TESTS step

Avoid duplicating the existing upstream status matrix. Select a new regression only when a distinct state transition or recovery behavior is identified; preserve the exact no-retry and no-redirect assertions.
