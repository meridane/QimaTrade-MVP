# QimaTrade — TESTS Run16: regression review and QA340 decision gate

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#28 TESTS](https://github.com/meridane/QimaTrade-MVP/pull/28)
- Investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-tests-publish-runtime-20261127-0441`
- Current code/test parent: `0785d82f45c0780d5ddab0301215a1e0f0848ffd`
- Current documentation HEAD before this note: `6ada204cc44fe8a37b2bbfeae2936f0c4c938a2e`

## Review performed

Re-read `tests/e2e/action-runtime-publish-product-request.spec.ts` and `lib/actions/runtime.ts` on the TESTS branch.

The existing runtime suite already covers:
- definition and publish RPC redirects;
- definition lookup HTTP errors and connection reset;
- publish RPC 4xx/5xx, 408, 429 and connection reset;
- truncated and malformed JSON responses;
- empty HTTP 204 responses;
- malformed successful payloads, including conflicting `demandId` / `demand_id`;
- legacy snake_case and matching camelCase/snake_case response contracts;
- rejection of unrecognized metadata and masking of diagnostics;
- exact request counts and absence of retries/redirects.

No additional runtime regression was added because the candidate cases reviewed were already represented by distinct assertions. Avoiding a duplicate test is intentional.

## Validation evidence

- [QIMA CI #2322](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252825652): **SUCCESS**.
- Browser/Verify: **473 Playwright passed (36.6 s)**, including the two connection-reset scenarios.
- PostgreSQL 16 integration and privilege characterization: **SUCCESS**.
- PostgreSQL 17.6 integration and privilege characterization: **SUCCESS**.
- CodeQL #2245: **SUCCESS**.
- Vercel Preview on the branch snapshot was rate-limited by the provider; this is not a GitHub Actions build failure.

## Blocker: QA340

The ambiguous-response behavior after a POST may have committed but the client lost the response still requires a product decision:
1. reuse the same idempotency key on a retry; or
2. create a new draft on a new submission.

The current tests deliberately characterize the ambiguous legacy INSERT without choosing either policy. No runtime behavior or test expectation was changed pending an authoritative product decision.

## Outcome and next step

- No application or test code changed in this review.
- This journal records why the existing coverage is sufficient for the reviewed transport/response cases and why QA340 remains blocked.
- Next: obtain the product owner's explicit idempotency/retry decision, then add a narrowly scoped regression for that selected contract. Until then, keep both behaviors unasserted.
- No Supabase Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was modified. No Production deployment, PR merge, force-push, or branch-protection change was performed.

## Follow-up verification — current TESTS branch HEAD

- Current branch HEAD before this documentation-only update: `e7789da6ce91c7a5b0d20b41d93edf848b158d60`.
- [QIMA CI #2335](https://github.com/meridane/QimaTrade-MVP/actions/runs/46258270959): **SUCCESS**. The Verify job, PostgreSQL 16 integration job, and PostgreSQL 17.6 compatibility job all completed successfully.
- [CodeQL #2258](https://github.com/meridane/QimaTrade-MVP/actions/runs/46258270985): **SUCCESS**.
- The two prepared-transaction harness jobs report their deliberately injected failures; their separate assertion jobs succeeded. The skipped-result harness is expected to be skipped and its assertion job succeeded.
- The current review still finds no distinct runtime case that can be added safely without duplicating existing redirect, timeout, connection-reset, malformed/truncated response, or retry assertions.
- QA340 remains blocked on the product decision about reusing an idempotency key after an ambiguous POST outcome. No behavior was selected or changed.
- This is a documentation-only checkpoint. No Supabase Production data/schema, migrations, secrets, grants, RLS policies, Production deployment, merge, force-push, or branch-protection settings were changed.

## Follow-up — blank request ID normalization at the runtime boundary

- Review found that the HTTP route already trims and validates requestId, but the exported runtime helper only tested truthiness. A direct internal caller could pass a whitespace-only string through that narrower boundary.
- Updated the PUBLISH_PRODUCT_REQUEST handler to accept only a string, trim it, and reject an empty result with PRODUCT_REQUEST_ID_REQUIRED before action-definition lookup or publication RPCs.
- Added a runtime regression asserting whitespace-only input causes zero RPC requests and no redirect. The test uses actual tab and newline escapes.
- Commits: 8b74dd189720ac771ed7a31b2964306cc942edad (runtime), a02ee551ffc2af80bcd95c785574f8397754f48d (test), 70303adbb25f6f9b13a0f0d021cf73f70184a97a (literal correction).
- Prior [QIMA CI #2335](https://github.com/meridane/QimaTrade-MVP/actions/runs/46258270959) and CodeQL #2258 remain SUCCESS for the preceding snapshot.
- New [QIMA CI #2340](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261838569) and [CodeQL #2263](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261838625) are IN PROGRESS at this checkpoint.
- This is defensive input normalization. The HTTP route already rejected the whitespace-only value; no Production exploit or behavior change to the product's idempotency policy is claimed.
- QA340 remains blocked on the product decision for an ambiguous POST outcome. No Supabase Production data/schema, migrations, secrets, grants, RLS policies, Production deployment, merge, force-push, or protection settings were changed.

## CI progress update — QIMA CI #2340

- CodeQL #2263 is now **SUCCESS**.
- QIMA CI #2340 remains **IN PROGRESS**. The Verify job was still running its browser suite; PostgreSQL 16 and PostgreSQL 17.6 jobs were still running their integration/compatibility sequences. No failed test step was observed at this checkpoint.
- The new blank-request-ID regression is therefore not yet declared passing. The previous #2335 result remains the completed reference for the prior code snapshot.

## Test correction — whitespace escape and rerun

- [QIMA CI #2340](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261838569) failed only in the new blank-request-ID test. The test literal had been double-escaped, so it supplied literal backslash/t and backslash/n characters rather than actual tab/newline characters. The runtime correctly treated that non-whitespace string as non-empty; this was a test-fixture mistake, not a runtime regression.
- Corrected the TypeScript literal to use actual tab/newline escape sequences in commit 70303adbb25f6f9b13a0f0d021cf73f70184a97a.
- The corrected source was re-read and its source characters are exactly one backslash before t and one before n, which TypeScript interprets as tab and newline.
- [QIMA CI #2341](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261856693) is now **PENDING** on the corrected code commit; CodeQL #2264 is **SUCCESS**.
- No runtime behavior was changed in response to the test failure. The trim/type guard remains the intended defensive normalization. Final validation is pending #2341.

### Exact CI #2340 failure evidence

- Verify job 141343056050: **FAILURE** in browser smoke tests. Playwright reported **432 passed, 1 failed, 41 did not run**.
- The sole failure was the new test at tests/e2e/action-runtime-publish-product-request.spec.ts:280; the received result showed literal backslash+t/backslash+n characters in requestId, confirming the pre-correction test supplied a non-whitespace string.
- TypeScript check, production build, dependency audit, and isolated QIMA security-contract fixture all succeeded in that job. PostgreSQL 16 and 17.6 jobs were still in progress at their final runner write-privilege characterization when last checked.
- Corrected commit 70303adbb25f6f9b13a0f0d021cf73f70184a97a has the proper single-backslash TypeScript escape. Its CI #2341 remains PENDING with no jobs published, queued behind the earlier pull-request run.


## Corrected runtime-order assertion — 2026-11-29

- QIMA CI #2341 did start and Verify **FAILED** (432 passed, 1 failed, 41 did not run). The corrected TypeScript literal now contains actual tab/newline characters, so the runtime rejected the blank request ID as intended.
- The remaining failure was the test's overly broad expectation that *no* RPC would occur. Inspection of `lib/actions/engine.ts` confirms `executeAction` resolves the published action definition before invoking the handler. Therefore one `get_action_definition_v1` lookup is part of the established engine contract; the blank-ID guard correctly prevents only `dt_publish_product_request`.
- The regression was corrected in commit [5e0a398e](https://github.com/meridane/QimaTrade-MVP/commit/5e0a398e7d0cffde8c95fd2b8b58499cb54ed91d): the test is now named “before the publish RPC”, expects exactly one definition lookup, and asserts zero publish RPC calls and zero redirects. No runtime code was changed in this correction.
- The earlier #2340 fixture-escape diagnosis remains accurate for that first run; #2341 exposed this separate assertion-order issue. Both failures are now distinguished rather than conflated.
- A new workflow run for commit 5e0a398e was not yet returned by the commit workflow/status endpoints at this checkpoint. The new assertion is **not yet CI-validated**. The prior PostgreSQL 16/17.6 jobs from #2341 completed successfully; only Verify failed.
- No Supabase Production data/schema, migration, secret, grant, RLS policy, deployment, merge, force-push, or protection setting was changed.


## CI #2342 progress — 2026-11-29

- The corrected test commit [5e0a398e](https://github.com/meridane/QimaTrade-MVP/commit/5e0a398e7d0cffde8c95fd2b8b58499cb54ed91d) triggered QIMA CI [#2342](https://github.com/meridane/QimaTrade-MVP/actions/runs/46269829376) and CodeQL [#2265](https://github.com/meridane/QimaTrade-MVP/actions/runs/46269829266). Both were **IN PROGRESS** at the latest status read.
- Verify job 141368010002 had completed dependency audit and all source/static contract checks; TypeScript was **IN PROGRESS**, with build and browser tests pending. PostgreSQL 16 job 141368010028 was installing its client; PostgreSQL 17.6 job 141368010050 was running the main integration/concurrency step. No result is attributed to the corrected browser assertion yet.
- Vercel Preview for this commit was **PENDING**. The run is not declared successful or failed at this checkpoint.
