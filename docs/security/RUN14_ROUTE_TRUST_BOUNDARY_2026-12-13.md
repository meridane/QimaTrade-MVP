# RUN14 — CREATE_OFFER route trust-boundary review

Reference snapshot: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Reviewed source: `app/api/actions/create-offer/route.ts`

## Observed controls

- Bearer credentials are syntax-checked before Auth lookup.
- Auth upstream failures outside known credential rejection statuses map to service unavailable.
- The authenticated user UUID and profile actor UUID are checked against a canonical UUID pattern.
- Tenant IDs returned by the membership query are normalized, filtered, deduplicated, and multiple tenants require explicit selection.
- Supabase fetch uses manual redirect handling; the route does not silently follow a redirect to another target.
- Public error responses use a fixed allowlist; unexpected error text maps to `ACTION_FAILED`.

## Boundaries not proven by this source review

- The route's membership query is not a substitute for verifying effective RLS on `dt_memberships`.
- A single normalized tenant membership does not by itself prove authorization for every demand/product operation; downstream RPC checks remain essential.
- No live ACL, RLS, SECURITY DEFINER owner, or Production data was queried.

## Synthetic evidence

Existing GitHub CI #2036 / CodeQL #1962 are successful for reference commit 61002cb2. They characterize repository fixtures and code analysis, not installed Production permissions.

## Result

No Production vulnerability is confirmed by this review. No data, migration, secret, grant, policy, or persistent configuration was changed.

## Next gate

Obtain an authorized read-only catalog snapshot for the seven RPCs and relevant tables, then compare effective grants and RLS policies with migrations.