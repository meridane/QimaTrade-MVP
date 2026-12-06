# QIMA SECURITY review — 2026-12-06 10:20 KST

## Reference and scope

- PR #26: OPEN, DRAFT, not merged; base `main`.
- Verified PR head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Reviewed migration: `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`.
- Reviewed static contract: `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`.
- This is a source/fixture review only. No Production Supabase access, data, grants, secrets, policies, or migrations were changed.

## Evidence in execute_create_offer_v1

The migration declares a PL/pgSQL SECURITY DEFINER function with `search_path TO 'public'`. The function:
1. rejects a null `auth.uid()`;
2. requires a tenant and non-empty idempotency key;
3. checks membership using both `tenant_id` and `user_id`;
4. resolves the actor from `profiles` and compares it to `p_provider_actor_id`;
5. rejects null/non-finite/non-positive quantity and null/non-finite/negative price;
6. allowlists USD, EUR, KRW, MAD and CNY;
7. checks active Product Master and demand existence;
8. serializes tenant/key attempts with `pg_advisory_xact_lock(hashtextextended(tenant || ':' || key, 0))`;
9. locks an existing idempotency row, compares the full effective-request hash and rejects changed payloads;
10. persists tenant identity on execution and idempotency records.

## Boundary questions still open

- Product Master and demand existence checks use IDs without an explicit tenant predicate in this wrapper. Their intended global-vs-tenant ownership and downstream enforcement have not been established.
- The profile lookup uses `LIMIT 1`; uniqueness of `profiles.auth_user_id` must be established from authoritative DDL, not inferred from this function.
- Function-level SECURITY DEFINER/search_path inspection does not establish effective Production EXECUTE grants, table privileges, RLS policies, ownership, or deployment parity.

## Classification

- Confirmed in source: membership check, actor equality check, tenant/key advisory lock, tenant/key row lookup, request-hash comparison, finite numeric validation, currency allowlist.
- Not demonstrated: cross-tenant data exposure, RLS bypass, exploitable privilege escalation, or any Production vulnerability.
- Synthetic contract tests are evidence of intended behavior in their fixture, not proof of Production state.

## Next safe step

Retrieve authoritative migrations/DDL for `profiles`, `product_masters`, `demands`, `idempotency_keys`, and `action_definitions`; then inspect downstream `create_offer_v1()` in a disposable PostgreSQL environment. Keep Production untouched.
