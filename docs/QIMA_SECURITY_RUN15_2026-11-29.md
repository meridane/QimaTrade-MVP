# QimaTrade — SECURITY Run15: QA489 ASCII whitespace matrix

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)
- Parent investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-security-error-boundary-20261127-0441`
- Code/test commit: `61fdcc09c726787fa9424ea785c267209b5e8081`
- Corrected test commit: `673e3e4646ae1826cdf26b84838256c906697bf8`

## Change

Extended `tests/sql/test-create-offer-required-name.sql` with QA489. The disposable PostgreSQL test checks seven offer names made only from ASCII POSIX whitespace: space, tab, newline, carriage return, vertical tab, form feed, and their mixed form.

Each case requires `OFFER_NAME_REQUIRED` and verifies no idempotency row, action execution, offer, or action event is persisted.

No migration or Production configuration was changed in this run.

## Validation

- Earlier QA430/QA91 baseline: CI #2320 passed 467 Playwright and the PostgreSQL integration/privilege checks on PostgreSQL 16 and 17.6.
- First QA489 attempt: [CI #2321](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252819128) failed in both PostgreSQL integration jobs because the test file contained double-escaped E-string literals (for example, literal backslash+t rather than a tab). This was a test-authoring defect, not evidence of a product defect.
- Corrected code commit: `673e3e4646ae1826cdf26b84838256c906697bf8`; the test file was re-read from GitHub and confirmed to contain single-backslash PostgreSQL E-string escapes.
- The code-commit run [CI #2325](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252901497) was later cancelled as superseded by corrected PR-head run #2326; this is not counted as a test failure.
- The current PR-head documentation commit `cc11f3be44e5a6862eba8b6fc7733581a63078e9` triggered [CI #2326](https://github.com/meridane/QimaTrade-MVP/actions/runs/46253002662). On both PostgreSQL 16 and 17.6, step 7's isolated integration runner completed successfully; it invokes `tests/sql/test-create-offer-required-name.sql`, so QA489 passed on both versions. Replay/default/validation and catalog checks through step 25 also passed. PostgreSQL 17.6 completed the full integration and privilege job successfully. PostgreSQL 16 has passed through step 25; its final full runner write-privilege characterization (step 26) remains in progress. The QIMA CI run has 8 of 9 jobs completed, with no unexpected failures. The browser job is SUCCESS with **467 Playwright passed in 38.4 seconds**; npm audit, TypeScript, build, Chromium, and the QIMA security fixture also passed. CodeQL #2249: SUCCESS. No unexpected failures were reported.
- CodeQL #2248 and #2249: SUCCESS.
- Vercel Preview on the current PR head: FAILURE due provider `build-rate-limit`.

## Security interpretation

QA489 is synthetic regression coverage only. It does not establish exploitation or a vulnerability in Supabase Production. No Production data, schema, migration, secret, grant, RLS policy, or deployment was touched.

## Next step

QA489 is closed on PostgreSQL 16 and 17.6. The next defensive review should inspect the product-request publish route's network-exception boundary and verify raw transport/PostgREST diagnostics remain masked at the HTTP response layer; add a route-level synthetic test only if the current contract suite lacks that case.
