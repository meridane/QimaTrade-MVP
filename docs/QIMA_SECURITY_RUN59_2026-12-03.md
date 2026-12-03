# QIMA SECURITY — Run59 (2026-12-03)

## Scope

Source-level call-site audit of Decision Tree session persistence, following Run58. This is a read-only review plus documentation; no application, SQL, migration, grant, policy, data, or secret was changed.

## Verified starting state

- SECURITY PR #27: OPEN / DRAFT / not merged / mergeable.
- Branch: `work/qima-security-error-boundary-20261127-0441`.
- Starting HEAD: `1124c7ac3478a33da1f850f475ac4d11939921a9`.
- QIMA CI #2541: SUCCESS — https://github.com/meridane/QimaTrade-MVP/actions/runs/47098794357
- CodeQL #2462: SUCCESS — https://github.com/meridane/QimaTrade-MVP/actions/runs/47098794440
- PR #26 source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Source files inspected

- `lib/decision-tree/server.ts` — blob `649cdb02028aa1bbd1c81def5d2da623feaa18e4`
- `lib/decision-tree/session-tree.ts` — blob `ed0f77ad1aa9180ca22a344cc923a607be94ab25`
- `app/api/decision-tree/session/route.ts` — blob `b2612e0f0d86ca2d1fca981bb245f75804c9570d`
- `app/api/decision-tree/service-provider/session/route.ts` — blob `c90bc93bb330eef3eea059f974036e74f2a6e623`
- `app/api/decision-tree/answer/route.ts` — blob `bb6140d0e870d563e1e2f6c21a77c1851954c159`
- `app/api/decision-tree/select-product/route.ts` — blob `9eb8438aa02ae358e973ff6fef5d041fb754306a`

## Findings

1. In the reviewed `server.ts`, the only direct `dt_sessions` write is INSERT inside `createDecisionSession`. Its other direct session operation is SELECT in `loadSession`, scoped by both session ID and authenticated user ID.
2. `session-tree.ts` performs a SELECT scoped by session ID and authenticated user ID, then separately verifies the matching tenant membership before loading the published version/tree.
3. The two session-creation routes resolve the authenticated user and membership before calling `createDecisionSession`.
4. The answer and select-product routes validate UUID-shaped identifiers before delegating to the centralized RPC helpers. The answer path calls `dt_submit_answer`; the selection path calls `dt_select_product_master`.
5. No direct UPDATE or DELETE of `dt_sessions` was found in the two reviewed persistence modules. This is a bounded source review, not a repository-wide proof that no other call site exists.
6. The existing TESTS source scanner covers a defined set of routes and application entry points. It is a source-contract guard, not proof of database ACL/RLS behavior or an exhaustive static analysis.
7. The disposable SECURITY fixture models authenticated UPDATE on `dt_sessions` and exercises RPC membership checks. That fixture does not establish the live Supabase Production grants or policies.

## Assessment

- No confirmed application call site directly updates or deletes `dt_sessions` in the reviewed modules.
- No Production vulnerability is established.
- The distinction between owner-level database DML allowed by the synthetic fixture and the application RPC-only transition path remains a product/database-contract question.
- Broader repository-wide assurance would require an AST-based scan covering all server, route, action, and generated access modules, followed by a separate review of the live schema contract in an authorized non-production environment.

## Next step

Keep authorization behavior unchanged until the product owner decides whether direct owner status/revision updates and session-history cascade deletion are intended. If the desired rule is RPC-only transitions, add a dedicated disposable SQL regression on the SECURITY branch only after that decision.

## Safety

No Supabase Production data/schema, migration, secret, grant, membership, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, rebase, or branch-protection change was performed. This documentation-only commit requires its own CI/CodeQL validation; the successful checks above apply to starting HEAD `1124c7ac`.
