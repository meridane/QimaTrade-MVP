# QIMA SECURITY Run64 — product-request entry-point review

Date: 2026-12-04 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-security-error-boundary-20261127-0441`  
Reviewed HEAD: `2d8a1d38c71558cb7ff281bde707e6574e5a229f`

## Starting state

- PR #26 was read directly from GitHub: OPEN / DRAFT / not merged / mergeable=true; head `fix/create-offer-status-contract` at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main`.
- The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was fetched from the PR branch (blob `62402d582cf9f60b229b5214745d62507448fed7`, 2,979,982 characters). Its final available checkpoint is QA484; no unsupported QA485 claim is used here.
- SECURITY branch HEAD `2d8a1d38c71558cb7ff281bde707e6574e5a229f` was confirmed as the reviewed commit.

## Run63 post-push validation

For exact HEAD `2d8a1d38c71558cb7ff281bde707e6574e5a229f`:

- QIMA CI [#2548](https://github.com/meridane/QimaTrade-MVP/actions/runs/47156590910): **SUCCESS**.
- CodeQL [#2468](https://github.com/meridane/QimaTrade-MVP/actions/runs/47156590741): **SUCCESS**.
- PostgreSQL 16 CREATE_OFFER integration: **SUCCESS**.
- PostgreSQL 17.6 compatibility: **SUCCESS**.
- Eight-function EXECUTE ACL regression: **SUCCESS**.
- Legacy offers INSERT/RLS actor-binding and INSERT RETURNING/SELECT RLS fixture checks: **SUCCESS**.
- TypeScript, dependency audit, Next.js build, Chromium/browser smoke tests and isolated QIMA security fixture: **SUCCESS**.
- Prepared-transaction harness setup/cleanup failures are injected expected outcomes; the corresponding assertion jobs passed. The intentionally skipped harness was SKIPPED and its assertion passed.

These workflows validate the synthetic/disposable test environment at this commit. They do not prove effective Supabase Production grants, RLS state, deployed migration state, or a production vulnerability.

## Additional source review: product requests

Reviewed exact files on the SECURITY branch:

- `app/api/product-requests/route.ts`
- `app/api/product-requests/publish/route.ts`
- `lib/product-requests/tenant-selection.ts`
- `lib/product-requests/create-request-input.ts`
- `supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql`
- `supabase/fixtures/qima_product_request_publish_rpc.sql`
- `tests/sql/test-product-request-publish-membership-lock.sh`

### Creation route

Observed sequence:

1. Parse JSON and reject non-object bodies.
2. Parse positive finite optional quantity.
3. Authenticate with `auth.getUser()`.
4. Read the caller's tenant memberships.
5. Resolve exactly one distinct non-empty tenant; missing and multiple memberships are rejected.
6. Require the decision session to match the selected tenant and authenticated user.
7. Require an active product master.
8. Insert a draft request with the authenticated user and selected tenant.

The direct insert is subject to the database's RLS/grant contract; the route's earlier membership read alone is not proof of race-safe authorization. Effective deployed policy state was not queried.

### Publish route and SECURITY DEFINER RPC

The route validates the request UUID, authenticates the user, resolves exactly one tenant, and invokes `executeUniversalAction` with the authenticated user, selected tenant, request ID, and a supplied or generated idempotency key.

The migration's `dt_publish_product_request` RPC:

- rejects absent/mismatched `auth.uid()`;
- selects only a request owned by the caller and whose exact tenant membership exists;
- locks the request `FOR UPDATE`;
- locks the exact membership row `FOR KEY SHARE` and rechecks it;
- checks active product master and linked actor before creating a demand;
- revokes EXECUTE from PUBLIC and anon and grants it to authenticated.

The disposable fixture deliberately models a surviving membership in another tenant while the owned request belongs to a tenant whose membership is revoked. The concurrency shell test checks that membership deletion waits while the RPC transaction holds the key-share lock, succeeds after commit, and subsequent publish is denied without creating a second demand.

### Bounded observations / follow-up hypotheses

- The publish route trims a caller-supplied idempotency key but this route itself does not visibly impose a maximum length. This is not a confirmed defect: downstream runtime/schema validation may impose the bound. Trace the runtime and authoritative schema before changing it.
- The create route checks session ownership and tenant before insertion, while the actual insert relies on database policy/grants. A concurrent membership revocation must be judged from the real INSERT RLS policy and transaction semantics, not from the route pre-check alone.
- The RPC's demand branch returns an existing demand when `demand_id` is present. This behavior is covered by the current fixture contract; no change is proposed.
- UUID-shaped product/session inputs in the create route are not explicitly regex-validated at this boundary; malformed values are rejected by downstream database lookup/error handling in the observed code path. No injection or data exposure is demonstrated.

## Next safe tasks

1. Trace `executeUniversalAction` and its idempotency-key normalization/length constraints, then compare with the migration-defined `public.idempotency_keys` schema.
2. Inspect the actual `product_requests` INSERT RLS policy and its membership predicate in source migrations; add a disposable race test only if the existing coverage does not already exercise that boundary.
3. Obtain an explicitly authorized read-only staging catalog snapshot before making any statement about effective deployed ACL/RLS state.

## Safety

No Supabase Production data, schema, migrations, secrets, grants, persistent RLS policies, or configuration were changed. No Production deployment, PR merge, force-push, or branch-protection change was performed. No new runtime test was added in this documentation-only pass.
