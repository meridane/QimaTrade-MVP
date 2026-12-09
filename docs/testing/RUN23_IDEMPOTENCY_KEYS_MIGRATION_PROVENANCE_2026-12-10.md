# RUN23 — idempotency_keys migration provenance audit

Date: 2026-12-10 05:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference PR branch HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Work branch: `work/qima-tests-run11-20261210-0549`

## Scope and method

Read the PR metadata and branch ref directly. PR #26 is OPEN, DRAFT, not merged; its head branch resolves to the reference SHA above. QIMA CI #2036 and CodeQL #1962 for that exact SHA both completed successfully.

Enumerated the recursive Git tree at the reference commit and identified 20 SQL files under `supabase/migrations/`. Retrieved and inspected all 20 migration contents individually, searching for table creation or alteration statements naming `public.idempotency_keys`, as well as direct references to that table.

## Findings

- The 20 migration files contain no `CREATE TABLE`, `ALTER TABLE`, or other DDL definition for `public.idempotency_keys`.
- The CREATE_OFFER migration `20261027090000_fix_create_offer_action_status_contract.sql` references the table at lines 117, 148 and 177 (SELECT, INSERT and UPDATE paths); it does not define it.
- The test fixture `tests/sql/fixtures/create-offer-schema.sql` (blob `11713167df7dc314a818a784530520f21b892444`) defines `public.idempotency_keys` at line 148. It includes `request_hash text NOT NULL`, `execution_id uuid NOT NULL REFERENCES public.action_executions(id)`, `tenant_id uuid NOT NULL REFERENCES public.dt_tenants(id)`, and `UNIQUE (tenant_id, key)`.
- Repository code search for `idempotency_keys CREATE TABLE` and `idempotency_keys schema` returned no indexed matches. This is corroborative only; GitHub code search indexing is not a complete source-of-truth inventory.

## Conclusion and limits

The checked-in migration set at this exact PR HEAD does not establish the origin of `public.idempotency_keys`. The fixture's structure is known, but its equivalence to the deployed Supabase schema is not proven.

This is a schema-provenance gap, not evidence of a production defect or vulnerability. The table may be pre-existing, managed outside this migration directory, or introduced through another deployment path. Do not add a speculative migration or alter CREATE_OFFER behavior based on this result.

## Next safe step

Obtain an approved, read-only schema/catalog snapshot from a non-production staging project (or locate the authoritative bootstrap schema/deployment artifact). Compare table columns, types, nullability, primary/unique/foreign-key constraints and indexes against the fixture. No live database was queried in this run.

## Validation and safety

- All 20 SQL migration files retrieved successfully and inspected.
- Fixture and CREATE_OFFER migration retrieved; relevant lines recorded above.
- No SQL test or PostgreSQL runtime test executed in this run.
- No database rows, migrations, secrets, grants, RLS policies or persistent configuration changed.
- No production deployment, PR merge, force-push or protection change performed.
- This report is documentation-only.
