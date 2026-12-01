# QIMA SECURITY — Run 33 (2026-12-02)

## Scope

Harden the Decision Tree answer API boundary against malformed JSON and malformed UUID identifiers. This is a narrow validation change; it does not change the SQL RPC, RLS policies, grants, or session lifecycle contract.

- Repository: `meridane/QimaTrade-MVP`
- Mission branch: `work/qima-security-error-boundary-20261127-0441`
- PR #26 source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Main HEAD: `0d35c13db81019867fe9929420b0a6916285fbf6`

## Initial PR and canonical-register read

PR #26 was re-read before editing:

- OPEN / DRAFT / not merged / mergeable=true.
- Head `fix/create-offer-status-contract` at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`.
- 2,570 commits ahead / 0 behind; 312 changed files (+98,801 / -266).
- Latest five commits: `61002cb2`, `1c3495ba`, `ee95eb88`, `eddb7d46`, `8108adac`.
- QIMA CI #2036 and CodeQL #1962: SUCCESS; Vercel Preview: SUCCESS.
- No submitted reviews or review threads were present.

The canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` was fetched from exact Git blob `62402d582cf9f60b229b5214745d62507448fed7`: 2,979,982 characters / 15,930 lines. Its latest historical heading is QA484 (2026-11-27). The full blob was retained/read for this review; the canonical register was not modified. This companion journal records the new work.

## Source review finding

The existing `POST /api/decision-tree/answer` handler parsed JSON directly and immediately accessed body properties. A malformed JSON body or a JSON primitive/null could reach the outer catch and be returned as HTTP 500. The route also checked that `sessionId`, `nodeId`, and `clientCommandId` were non-empty strings, although all three are UUID identifiers passed to UUID-backed database columns/RPC arguments. Malformed non-empty values could therefore be sent downstream instead of rejected at the HTTP boundary.

The route already had a public `badRequest` helper returning HTTP 400 with the generic `Invalid answer command` message. The change uses that existing response contract; no SQL/domain error contract is changed.

## Changes

### Route

File: `app/api/decision-tree/answer/route.ts`

- Parse the request body as `unknown` inside a narrow JSON parse try/catch.
- Reject malformed JSON, null, arrays, and other non-object JSON values with the existing generic HTTP 400 response.
- Treat the parsed object as `Record<string, unknown>`.
- Validate `sessionId`, `nodeId`, and `clientCommandId` against a canonical 8-4-4-4-12 hexadecimal UUID shape before any session/Supabase helper is called.
- Explicitly narrow `expectedRevision` to a number before using `Number.isInteger`, preserving the non-negative integer requirement.

Commits:
- `b5e27b608cd1549e4c6eb4f5e5103d1477337c3d` — request parsing and UUID validation.
- `1fd3772a6fbdf3934963eaab16e9e304b7e6f601` — TypeScript-safe numeric narrowing for expectedRevision.

### Regression test

File: `tests/e2e/decision-tree-answer-input.spec.ts`

Three Playwright tests cover:
1. Malformed JSON returns the generic 400 response.
2. Null, array, string, number, and boolean JSON bodies return the generic 400 response.
3. Malformed session, node, and client-command UUIDs return the generic 400 response before session loading.

Commit:
- `8e9bad6814427d819ce6d97d96130c5dedfccf56` — add synthetic API input regressions.

All requests use the local Playwright base URL. No Supabase Production or live user data is involved.

## CI status at this journal checkpoint

The first validation run, QIMA CI [#2472](https://github.com/meridane/QimaTrade-MVP/actions/runs/46738051921), was started on code/test commit `8e9bad68`. Its Verify job reported the TypeScript check as FAILURE. The first implementation had typed the parsed body as `Record<string, unknown>` but used `Number.isInteger` without an explicit `typeof number` guard. The route was corrected in `1fd3772a` to narrow the value explicitly. The original run was still executing its independent database jobs when this journal was written; it is stale relative to the corrected commit and must not be treated as final validation.

The corrected HEAD `1fd3772a` has new checks:
- QIMA CI [#2473](https://github.com/meridane/QimaTrade-MVP/actions/runs/46738263494): PENDING at the last read; no jobs published yet. The older #2472 remains IN PROGRESS on the superseded commit.
- CodeQL [#2395](https://github.com/meridane/QimaTrade-MVP/actions/runs/46738263715): SUCCESS.
- The previous CodeQL #2394 on `8e9bad68` completed SUCCESS, and CodeQL #2395 on corrected code commit `1fd3772a` also completed SUCCESS. The combined Vercel status on the latest documentation HEAD is a provider build-rate-limit failure (`build-rate-limit`), not an application build result.

No successful test result is claimed for the new route/test change until QIMA CI #2473 completes. No local Playwright or TypeScript run is claimed.

## Four-track isolation

The four mission branches remain derived from PR #26 HEAD `61002cb2`, with zero commits behind that HEAD. A fresh comparison of changed paths relative to PR #26 showed no shared changed file across any of the six mission pairs after adding the new SECURITY route/test files.

- SECURITY: this branch only; current code validation pending.
- TESTS: no file changed in this run; the remaining `PUBLISH_PRODUCT_REQUEST` idempotency-key lifetime/replay rule still requires an approved product contract.
- PERFORMANCE: no file changed in this run; route-level PostgREST/HTTP profiling still requires an authorized non-production staging environment.
- QUALITY: no file changed in this run; NVDA/VoiceOver manual checks still require those assistive-technology environments.

## Safety

- No Supabase Production data, schema, migration, grant, RLS policy, secret, or persistent configuration was accessed or changed.
- No Production deployment was performed.
- PR #26 was not modified.
- No PR was merged; no cross-mission merge, rebase, cherry-pick, force-push, or branch-protection change was performed.
