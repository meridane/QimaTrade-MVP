# QimaTrade TESTS — Run 14 (2026-11-29)

## Starting point
- Main PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- TESTS branch: `work/qima-tests-publish-runtime-20261127-0441`.
- Mission PR #28: OPEN / DRAFT / mergeable.
- Current code/test HEAD before this journal: `396322a39052aea787400d5c374dea17954ada95`.
- Journal commit: `811b414c412d28314aa160563540ddaa195372e7`.

## Duplicate-coverage review
- An attempted additional HTTP 204 empty-publish-response regression was found to duplicate the existing test at `tests/e2e/action-runtime-publish-product-request.spec.ts` (existing test checks `PUBLISH_RESULT_INVALID`, exact definition/publish request sequence, request body and no redirect).
- The temporary duplicate test and unnecessary fixture special-case were reverted.
- Verified that the current spec blob SHA `8cf33f95066babc7abb043f329fcdaa0ed17f87b` is identical to the previously validated snapshot `e2885ae0`. No net test-file diff remains from this attempt.

## Commits
- `4bac996d` — temporary duplicate test attempt.
- `396322a3` — revert; preserve the existing non-duplicative regression.

## Validation state
- QIMA CI #2308: IN PROGRESS; Verify, PostgreSQL 16 and PostgreSQL 17.6 jobs have started, with no unexpected failure observed at the latest read.
- CodeQL #2231: SUCCESS.
- Previous CI #2295 on the identical test-file content: SUCCESS, 471 Playwright; PostgreSQL 16/17.6; CodeQL.
- No new test count or new coverage is claimed for the current HEAD until CI #2308 completes.

## Remaining work
- QA340 still needs a business decision on idempotency after a lost POST response.
- The authoritative live `public.idempotency_keys` schema remains unverified while the QIMA Supabase project is INACTIVE.
- No data, migration, secret, grant or RLS-policy change; no Production deployment or PR merge.
