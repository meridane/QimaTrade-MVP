# RUN22 — Idempotency schema provenance audit

Date: 2026-12-09 (KST)  
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Evidence inspected

- `tests/sql/fixtures/create-offer-schema.sql` (blob `11713167df7dc314a818a784530520f21b892444`): defines `public.idempotency_keys` with `UNIQUE (tenant_id, key)`.
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`): reads and writes `public.idempotency_keys`, but does not create or alter its table definition.
- Recursive tree at the PR HEAD contains 19 SQL migrations. None of their filenames identifies an idempotency-table creation migration; inspection of the complete migration set found no authoritative `CREATE TABLE public.idempotency_keys` definition.
- Existing canonical register's QA484 closeout explicitly leaves the authoritative live `public.idempotency_keys` schema unverified.

## Finding

The unique constraint is proven in the disposable test fixture, not in a repository migration defining the table. The current repository evidence therefore does **not** establish the authoritative Supabase schema or prove that Production has the same constraint.

This is a provenance gap, not a confirmed database defect or vulnerability.

## Decision

Do not add another constraint migration or alter CREATE_OFFER behavior based on the fixture alone. The next safe evidence is a read-only catalog export from an approved non-production/staging database (or the authoritative baseline schema source), including columns, constraints, indexes, owner and grants. No Production query was attempted.

## Validation

Documentation-only change. No SQL, migration, fixture, application code or database was modified. No runtime test was run by this report. CI #2036 / CodeQL #1962 are reference results for the parent PR HEAD, not validation of this new document.
