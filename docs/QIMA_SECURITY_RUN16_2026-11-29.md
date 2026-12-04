# QimaTrade — SECURITY Run16: publish-route transport failure boundary

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)
- Baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-security-error-boundary-20261127-0441`
- Fixture commit: `510e79d691b7d28c0bf76344045041eb714035c7`
- Route regression commit: `7c80838c348b767679ccc3cd46cba03c5d170e9c`
- Fixture cleanup commit: `a0b1a6f59774923a3bc8328e480a13b08b728cdc`

## Change

Extended `tests/fixtures/mock-supabase-auth-server.mjs` with a test-only, resettable transport-failure switch for the two publish-route RPCs. The fixture destroys only its synthetic HTTP response after reading and recording the request body.

Added two cases in `tests/e2e/product-request-publish-route-contract.spec.ts`:
1. Connection reset during `get_action_definition_v1`: exactly one membership lookup and one definition request; no publish RPC.
2. Connection reset during `dt_publish_product_request`: exactly one membership lookup, one definition request and one publish request.

Both cases require the route to return only HTTP 500 with `{ error: "Unable to publish product request." }`. Fixture state is reset in `finally` and also when the membership fixture is reconfigured.

No application route, database contract, Supabase migration, or production setting was changed.

## Validation status

- Previous QA489 baseline [CI #2326](https://github.com/meridane/QimaTrade-MVP/actions/runs/46253002662): **SUCCESS**, 467 Playwright passed; PostgreSQL 16 and 17.6 integration and privilege jobs passed.
- New route-test run [CI #2336](https://github.com/meridane/QimaTrade-MVP/actions/runs/46258350347): **PENDING** at this checkpoint; no jobs had been published yet.
- CodeQL #2259: **IN PROGRESS**.
- Superseded CI #2331 was **CANCELLED** after the fixture cleanup commit; no test result is attributed to it.
- Vercel Preview reports the provider's deployment-rate limit; this is not a test result.

## Security interpretation

The new tests characterize synthetic network resets and verify that route responses do not expose transport/provider diagnostics. They do not establish a real upstream outage, a Production data exposure, or an exploitable Production vulnerability.

## Next step

Complete CI #2336 on the new HEAD. If both route cases pass, close this synthetic transport-boundary regression. Keep live RLS/grant/schema verification blocked until an authorized active staging environment exists.

No Supabase Production data, schema, migration, secret, grant, RLS policy or persistent configuration was modified. No Production deployment, PR merge, force-push or branch-protection change was performed.
 
## Follow-up — structured upstream RPC diagnostics

- Added a disposable mock PostgREST failure mode that returns a synthetic HTTP 500 with a private-looking message, SQL details, and hint.
- Added a route-level regression requiring the exact generic public response { error: "Unable to publish product request." }, with no service-role marker, SQL detail, or internal hint in the response.
- The fixture resets the new fault target through both membership-fixture reset and the test's finally cleanup.
- Code/test commits: ac73a6810ff5136cfbe13234756a85d7c2b5806b and 20906d5d35e86678e25036b6c6295b0cc4884e98.
- Prior route transport-reset run [QIMA CI #2336](https://github.com/meridane/QimaTrade-MVP/actions/runs/46258350347): SUCCESS; CodeQL #2259: SUCCESS.
- New structured-diagnostic run [QIMA CI #2337](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261531204): IN PROGRESS at checkpoint; browser fixture and PostgreSQL privilege-characterization steps were still running. CodeQL #2260: SUCCESS.
- This is synthetic route-boundary evidence only; it does not establish a Production disclosure or exploit.
- No Supabase Production data/schema, migration, secret, grant, RLS policy, deployment, merge, force-push, or protection setting was changed.

## CI progress update — QIMA CI #2337

- Verify job is now **SUCCESS**: dependency audit, TypeScript, Next.js production build, Chromium/browser suite, and the isolated QIMA security-contract fixture all completed successfully on the structured-diagnostic test HEAD.
- CodeQL #2260 is **SUCCESS**.
- PostgreSQL 16 integration and PostgreSQL 17.6 compatibility jobs remain **IN PROGRESS**, both at the final full CREATE_OFFER runner write-privilege characterization. No failure has been reported in either PostgreSQL job; the overall QIMA CI run remains in progress.


## Final CI #2337 closeout — 2026-11-29

- QIMA CI [#2337](https://github.com/meridane/QimaTrade-MVP/actions/runs/46261531204) completed **SUCCESS**. Verify, PostgreSQL 16 integration, and PostgreSQL 17.6 compatibility jobs all completed successfully.
- The prepared-transaction setup/cleanup harness jobs reported their injected expected failures; the independent assertion jobs completed **SUCCESS**. The intentionally skipped harness and its assertion also completed as expected.
- CodeQL #2260 (run 46261531131) completed **SUCCESS**. Vercel Preview for the tested code commit was **SUCCESS**.
- The structured-upstream-error regression is validated in the isolated route fixture only. No Production disclosure or exploit is established.
