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
