# RUN12 — numeric replay coverage map

Date: 2026-12-12 (KST)
Reference PR head: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Existing coverage inspected

- `tests/sql/idempotency-numeric-lexical-characterization.sql` (QA315) characterizes six numeric lexical forms across numeric, JSONB, nested object, and array representations. It explicitly avoids choosing a business normalization policy.
- `tests/sql/test-create-offer-numeric-replay-contract.sh` (QA361) statically checks four persisted-state replay paths: JSONB numeric scale, typed quantity scale, typed price scale, and nested attributes.
- `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh` (QA383) checks tenant+key advisory-lock scope, row lookup, request-hash comparison, persistence/update scope, and cross-tenant fixture characterization.
- The runtime migration hashes a JSONB object containing the complete effective request via `md5(...::text)` and serializes attempts with `pg_advisory_xact_lock(hashtextextended(tenant || ':' || key, 0))`.

## Test decision

Do not add another test that merely repeats lexical-scale or tenant/key assertions. The unresolved issue is semantic: should numerically equivalent lexical forms produce the same idempotency request hash, or remain distinct? Existing QA315 intentionally characterizes the current representation without deciding that policy.

## Blocker and next test

MKT-1.3 requires an explicit product decision on numeric canonicalization. Once approved, add one focused end-to-end replay test for the selected equivalence rule, including exact persisted-state assertions and both PostgreSQL versions. Until then, a test asserting either policy would encode an unapproved business contract.

## Validation

- Read-only source review of migration and three test files.
- CI reference QIMA CI #2036: PostgreSQL 16/17.6 and Verify SUCCESS.
- No runtime tests executed in this documentation-only commit.
