# QimaTrade SECURITY checkpoint — 2026-12-07 01:33 KST

## Scope and evidence

Reviewed on the PR #26 head branch `fix/create-offer-status-contract`:

- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`)
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`
- `.github/workflows/ci.yml`

## Observed controls

The CREATE_OFFER RPC is PL/pgSQL `SECURITY DEFINER` with `search_path TO 'public'`. It checks `auth.uid()`, tenant membership, profile actor equality, finite positive quantity, finite non-negative price and the supported currency set. The idempotency path takes a transaction advisory lock derived from tenant ID plus key, then selects the tenant/key row `FOR UPDATE`, compares the request hash and returns terminal results without a second business write.

The ACL workflow includes a separate regression for function EXECUTE grants. The CI workflow invokes the tenant/key contract script.

## Ordering observation

Product Master active status, Demand existence and published CREATE_OFFER action definition are validated before the idempotency lookup. This is confirmed from the migration text. Whether this ordering is the intended replay contract is a business/API decision, not a demonstrated security vulnerability.

## Evidence limits / status

- No live Supabase catalog or effective Production ACL was queried.
- Disposable-fixture and source-level checks do not prove Production configuration.
- No confirmed exploitable vulnerability identified.
- No data, migration, secret, grant or RLS policy changed.
- No new tests run in this documentation-only checkpoint.

## Next safe step

In an authorized non-Production staging environment, read catalog metadata only: function owner and EXECUTE ACL, table constraints/indexes for `idempotency_keys`, and uniqueness rules for published `action_definitions`. Compare the result with repository migrations before proposing any change.
