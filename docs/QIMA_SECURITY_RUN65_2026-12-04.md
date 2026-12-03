# QIMA SECURITY Run65 — idempotency boundary trace

Date: 2026-12-04 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-security-error-boundary-20261127-0441`  
Reviewed branch checkpoint: `3f1795c56f566b1e0698a12a97e93c835cb52ebf`

## Starting state

- PR #26 search returned an old description snapshot dated 2026-11-20, so its body is not treated as current metadata. The latest previously verified PR head remains `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; its known QIMA CI #2036 and CodeQL #1962 succeeded.
- SECURITY branch comparison against that PR head: 444 commits ahead, 0 behind, 109 changed paths; merge base is exactly the PR head.
- Canonical register `docs/QIMA_V1_FUNCTION_REGISTER.md` was fetched from the PR branch, blob `62402d582cf9f60b229b5214745d62507448fed7`. Its available tail records QA484 and the earlier CI closeout. This large file was not modified.
- For reviewed SECURITY checkpoint `3f1795c56f566b1e0698a12a97e93c835cb52ebf`, the workflow-run lookup returned no pull_request runs. No CI result is attributed to that commit.

## Source trace: publish idempotency path

Reviewed:

- `app/api/product-requests/publish/route.ts` (blob `0b9ce99bb72d0229d582f568d85708934dbafd1d`)
- `lib/actions/runtime.ts` (blob `fa41f81d4c9b1710783d56356ceb0465a1af3df8`)
- `lib/actions/engine.ts` (blob `86e893d16e4b2b3d652a76879a82a8462b78c5f8`)
- `lib/actions/types.ts` (blob `a98444d742290b97bed11d48d3ff8c2d853c2dff`)
- `supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql` (blob `58d32c03e475eb2ac82f74c239d2962e02b51faf`)

### Observed behavior

1. The publish route accepts a caller-provided string idempotency key, trims it, and otherwise generates a UUID.
2. `ActionContext.idempotencyKey` is typed as `string`.
3. `executeUniversalAction` forwards the context to `executeAction`; the generic engine validates action definition and handler result, but does not itself validate idempotency-key length or character set.
4. The `PUBLISH_PRODUCT_REQUEST` runtime handler calls `dt_publish_product_request(p_request_id, p_user_id)`. It does not pass the idempotency key to that RPC.
5. The inspected publish RPC enforces authenticated user/request ownership and exact tenant membership, with request `FOR UPDATE` and membership `FOR KEY SHARE` locks. This protects the publish transaction's membership boundary, but it is separate from the generic action-engine idempotency context.

### Important distinction

The inspected migration `20261129002000_harden_create_offer_tenant_membership_lock.sql` is the CREATE_OFFER RPC, not the PUBLISH_PRODUCT_REQUEST RPC. It rejects null/blank idempotency keys, hashes the effective request, serializes tenant/key attempts with an advisory transaction lock, and stores/replays completed results. Those CREATE_OFFER semantics must not be assumed to apply to product-request publishing.

### Unresolved contract

No authoritative migration defining the full `public.idempotency_keys` table schema, uniqueness, key length, retention/cleanup, or status constraints was established in this pass. The engine source also does not establish such a schema contract. Consequently:
- no maximum key length is asserted;
- no retention duration is asserted;
- no defect is declared from the absence of an engine-level length check alone;
- no behavior change or new test is proposed until the owning schema/runtime contract is located.

## Validation and limitations

- This was a source/documentation review; no runtime tests were added or run.
- GitHub workflow lookup for reviewed SECURITY checkpoint `3f1795c5...` returned an empty run list. Earlier CI results for parent commits are not carried forward to this checkpoint.
- The code reviewed is repository source, not evidence of effective deployed Supabase grants or RLS policies.

## Next safe steps

1. Locate the migration that creates `public.idempotency_keys` and enumerate all later alterations, indexes, constraints, and cleanup jobs.
2. Trace the generic action runtime's persistence/replay implementation separately from the CREATE_OFFER-specific SQL function.
3. Only then design non-duplicative tests for key bounds, tenant scoping, concurrent same-key requests, mismatched request hashes, and expiry/cleanup semantics.
4. Inspect the `product_requests` INSERT policy in source migrations; do not infer race safety from the route's pre-insert membership read.

## Safety

No Supabase Production data, schema, migrations, secrets, grants, persistent RLS policies, or configuration were changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.
