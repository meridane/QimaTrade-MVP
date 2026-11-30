# QIMA SECURITY — Run 20 — 2026-12-01

## Starting state

- Main PR #26 was re-read before this review: OPEN / DRAFT / not merged; branch `fix/create-offer-status-contract`; HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`.
- SECURITY branch before this note: `9fb038a055f086bf1b700df981edb18da1c1aeaf`.
- The canonical function register was recovered by its exact Git blob SHA `62402d582cf9f60b229b5214745d62507448fed7` (2,979,982 characters / 15,930 lines). Its last appended section is QA484 post-push closeout (2026-11-27); the header still says 24 November. The canonical file was not modified.

## Bounded source review: product-request publish authorization

Files reviewed on the SECURITY branch:

- `app/api/product-requests/publish/route.ts`
- `lib/actions/runtime.ts`
- `lib/actions/engine.ts`
- `lib/actions/types.ts`
- `supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql`
- `tests/e2e/product-request-publish-route-contract.spec.ts`
- `supabase/fixtures/qima_product_request_publish_rpc.sql`

Observed route controls:

- JSON parsing is guarded; malformed JSON and non-object JSON bodies return a stable 400 before authentication or database access.
- `requestId` is trimmed and checked against a UUID-shaped allowlist before authentication.
- The user is obtained with `supabase.auth.getUser()`; membership lookup is filtered by that authenticated user ID.
- Tenant IDs are deduplicated and the route fails closed unless exactly one tenant remains. A client-supplied tenant ID is not used.
- The action context receives the server-derived user and tenant IDs.
- Public exception messages are allowlisted; other exceptions map to a generic 500 response.

Observed SECURITY DEFINER RPC controls in the reviewed migration:

- `auth.uid()` must be non-null and equal the supplied `p_user_id`.
- The request row is selected by request ID, owner user ID, and membership in the request's exact tenant.
- The exact membership row is re-checked with `FOR KEY SHARE` before publishing, serializing the authorization check against concurrent membership removal.
- The function revokes EXECUTE from PUBLIC and anon and grants it to authenticated.
- The disposable fixture includes a user whose membership was revoked from the request tenant while a membership in another tenant remains; the regression suite checks fail-closed behavior.

Interpretation:

- The source and fixture provide a positive, bounded review of the publish route's tenant derivation and membership-revocation boundary.
- These are repository and disposable-fixture observations only. They do not prove the live Supabase Production schema, grants, RLS policies, or data state.
- No vulnerability is confirmed by this review.

## Input-contract follow-up — idempotency key

- The publish route trims a string `body.idempotencyKey` and otherwise generates a UUID. The generic action engine forwards `context.idempotencyKey` to the handler without a separate length/character validation step in the reviewed engine.
- No explicit maximum length or character grammar was found in the reviewed route/engine files.
- This is recorded as an input-contract question, not a confirmed vulnerability: the authoritative live column constraints and any downstream limits are not available while the QIMA Supabase project is INACTIVE. Do not introduce an arbitrary limit or change the API contract without confirming the intended idempotency-key contract and downstream compatibility.
- No test was added solely to encode an invented limit.

## Validation evidence

- SECURITY code/test parent `f6842effa1f78b5a086c166cee8cec7093407783`: QIMA CI [#2375](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293009) **SUCCESS**; Verify, PostgreSQL 16 (48 steps), PostgreSQL 17.6 (33 steps), and assertion jobs succeeded. The two prepared-transaction failure harnesses report their deliberate injected failures; their independent assertions succeeded, and the skipped-result harness is intentionally skipped.
- CodeQL [#2297](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293008) **SUCCESS**.
- Current SECURITY branch tip before this documentation commit is documentation-only; no new application CI result is claimed for it.

## Limitations and safety

- QIMA Supabase project `yyulzlnrfcbaxovzjbnh` was previously verified INACTIVE. Effective Production RLS/ACL state and the live `public.demands` policy remain unverified.
- The reviewed synthetic tenant fixture does not establish a Production exposure or exploit.
- No SQL, migration, Production data/schema, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
- PR #26 was not modified.

## Next

1. Obtain an approved read-only schema/RLS/ACL snapshot when the project is available.
2. Confirm the intended idempotency-key length/character contract and any live database constraint before proposing validation.
3. Keep the current route/RPC behavior unchanged until those inputs are authoritative.
