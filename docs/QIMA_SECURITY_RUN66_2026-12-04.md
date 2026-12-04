# QIMA SECURITY Run66 — publication replay versus CREATE_OFFER idempotency

Date: 2026-12-04 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-security-error-boundary-20261127-0441`  
Reference checkpoint: `d47488294fd214746ad3d3d0d1266f1e452f4cba`

## Evidence reviewed

- `supabase/migrations/20261129002000_harden_create_offer_tenant_membership_lock.sql`
- `supabase/migrations/20261127100000_harden_product_request_publish_tenant_membership.sql`
- `app/api/product-requests/publish/route.ts` and the previously reviewed action runtime.

## Findings

### CREATE_OFFER

The SQL function accepts a caller-supplied idempotency key, computes a hash over the effective business input, obtains a transaction-scoped advisory lock for tenant/key, reads `public.idempotency_keys` under row lock, rejects key reuse with a different request hash, returns stored terminal results, and rejects an in-progress duplicate.

This is a SQL-level idempotency contract in the reviewed migration.

### PUBLISH_PRODUCT_REQUEST

The reviewed migration defines `dt_publish_product_request(p_request_id uuid, p_user_id uuid)`; its signature has no idempotency-key argument and it does not read or write `public.idempotency_keys`.

Its replay behavior is instead based on the request row: after locking and validating the exact tenant membership, an already-published request with a non-null `demand_id` returns that existing demand ID. This can make repeated publication of the same request converge on one demand, but it is not the same generic key/hash contract as CREATE_OFFER.

## Interpretation and limits

- The difference is confirmed in the two reviewed migration definitions; it is not evidence of a vulnerability.
- The publish RPC's request-row lock and membership `FOR KEY SHARE` are visible in the migration. The concurrency fixture remains synthetic and does not prove deployed Production grants or RLS.
- The origin, constraints, uniqueness and retention/cleanup policy of `public.idempotency_keys` were not established by this review. Repository code search did not locate its creation migration; no claim is made that the table is absent.
- No application behavior was changed and no SQL, grants, policies, data, secrets or Production resources were touched.

## Validation

- GitHub Actions on the preceding SECURITY checkpoint `d4748829`: QIMA CI run 47182080469 SUCCESS; CodeQL run 47182080436 SUCCESS.
- QIMA CI jobs: PostgreSQL integration, PostgreSQL 17.6, TypeScript/audit/build/browser tests, and harness assertions SUCCESS. Two injected-failure harness jobs report expected FAILURE; their assertion jobs SUCCESS. The skipped-result harness is expected SKIPPED.
- CodeQL JavaScript/TypeScript analysis SUCCESS.
- This journal is documentation-only; the above checks validate the preceding checkpoint, not this new commit. A fresh workflow result for this commit remains pending.

## Next action

Locate the authoritative creation migration for `public.idempotency_keys` using the repository's complete migration history, then document its unique constraints and cleanup/retention semantics. Do not infer these from the CREATE_OFFER call site or alter the publish contract without a business decision.
