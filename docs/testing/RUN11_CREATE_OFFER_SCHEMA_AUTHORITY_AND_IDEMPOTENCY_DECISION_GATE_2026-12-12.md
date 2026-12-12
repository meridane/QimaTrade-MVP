# RUN11 — CREATE_OFFER schema authority and idempotency decision gate

Date: 2026-12-12 09:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference: PR #26, branch `fix/create-offer-status-contract`  
Verified reference commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Scope

Read-only review of the CREATE_OFFER status migration, its disposable schema fixture, the runtime SQL characterization, and the existing MKT-1.2/MKT-1.3 decision records. No application, migration, fixture, or production data was changed.

## Findings

1. `20261027090000_fix_create_offer_action_status_contract.sql` reads and writes `public.idempotency_keys`, scopes lookups and updates by `tenant_id` plus `key`, serializes attempts with a transaction advisory lock, and compares a stored request hash before replay.
2. The disposable fixture `tests/sql/fixtures/create-offer-schema.sql` models `idempotency_keys` with `key`, `tenant_id`, `request_hash`, `execution_id`, `status`, `result`, timestamps, and a unique constraint on `(tenant_id, key)`.
3. This fixture is explicitly synthetic. It is not evidence that the live Supabase table has the same columns, constraints, indexes, ownership, grants, or RLS behavior.
4. MKT-1.3 records a real contract decision still open: typed numeric values such as 2 and 2.0, and nested JSONB numbers with different scales, currently serialize to different request hashes although their numeric/JSONB equality semantics can treat them as equal.
5. MKT-1.3 also correctly blocks an implementation change until quantity/price precision, nested JSON numeric semantics, SQL NULL versus JSON null/empty semantics, array ordering, and compatibility with already-persisted idempotency hashes are approved.

## Decision

Do not change the hash algorithm, schema, migration, or replay behavior in this run. There is no authoritative live schema evidence or product approval in the repository snapshot that resolves the MKT-1.3 decisions.

The next safe action is to obtain a read-only schema/ACL snapshot from the authorized QIMA environment and a product decision on numeric equivalence and hash-version compatibility. Until then, keep the existing characterization tests unchanged.

## Validation and limitations

- GitHub source reads completed for the two migrations, disposable fixture, runtime SQL, MKT-1.2, MKT-1.3, and tenant/request-hash contract scripts.
- The source review confirms the fixture/migration contract described above.
- No shell, PostgreSQL, Playwright, TypeScript, build, or CodeQL test was run in this documentation-only change.
- No live Supabase query was run; live schema and effective permissions remain unverified.
- No vulnerability or production defect is declared from the synthetic fixture or this source review.

## Safety

No Supabase Production data, schema, migration, secret, grant, RLS policy, or persistent configuration was changed. No production deployment, merge, force-push, or protection-rule change was performed.
