# SECURITY review — 2026-12-07 00:43 KST

## Scope and immutable baseline

- PR #26 head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- PR #26 remains OPEN / DRAFT / not merged; base `main`.
- Reviewed migration: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`).
- Reviewed runner contract: `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` (blob `446fa4cdf5b31bc7eeeca49e1e12d89da7fc008f`).

## Confirmed in repository source

The RPC is PL/pgSQL SECURITY DEFINER with a pinned `search_path TO 'public'`. It checks `auth.uid()`, tenant membership, profile actor equality, numeric finite/positive constraints and supported currency. It validates an active Product Master, existing Demand and published CREATE_OFFER action definition before hashing and taking the tenant/key advisory transaction lock. Existing idempotency rows are selected by both tenant and key with FOR UPDATE; changed hashes are rejected.

The ACL migration and isolated ACL regression job are present in the repository/CI history. The current SQL workflow also tests legacy offers INSERT RLS actor binding and SECURITY DEFINER wrapper access on disposable PostgreSQL.

## Review observations — not production findings

1. The `action_definitions` selector filters action_key/version/status and uses LIMIT 1 without ORDER BY. No uniqueness guarantee for that predicate is established by the reviewed function body. This is a determinism/schema question, not proof of an exploitable authorization defect.
2. Dependency checks precede idempotency lookup. This is an observable contract: a retry may be rejected if the same referenced Product Master becomes inactive after the original success. Whether this is intended requires a product decision.
3. Repository ACL/RLS tests and fixtures do not prove the live Supabase catalog state.

## Evidence boundary

No Supabase Production connection, data, migrations, secrets, grants or policies were touched. No live ACL/RLS state was inspected. Synthetic/fixture checks are not evidence of a confirmed vulnerability.

## Next safe step

On an authorized non-production staging database, perform read-only catalog inspection of function EXECUTE privileges, relevant RLS policies, unique indexes/constraints for `action_definitions` and `idempotency_keys`. Compare the result with committed migrations before proposing any change.
