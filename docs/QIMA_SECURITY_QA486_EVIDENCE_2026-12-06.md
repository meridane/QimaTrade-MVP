# SECURITY — QA486 evidence boundary (2026-12-06)

## Source and provenance
- Source: QIMA CI run [#2521](https://github.com/meridane/QimaTrade-MVP/actions/runs/46952191097), commit `143e02a4236946dac3365eff8b8616e5c0be2941` on the isolated performance mission branch.
- PostgreSQL 16 job: `143716358961`, SUCCESS.
- PostgreSQL 17.6 job: `143716358122`, SUCCESS.
- The CI run also completed Verify (441 Playwright passed) and CodeQL successfully.

## Security interpretation
The QA486 benchmark creates a temporary table with a synthetic composite UNIQUE (tenant_id, key), inserts only disposable rows, runs EXPLAIN ANALYZE SELECT ... FOR UPDATE, and ends with ROLLBACK. Its runner rejects DATABASE_URL values not targeting loopback qima_test:5432.

This is evidence about the benchmark fixture and runner guard only. It does not establish the deployed Supabase schema, effective Production grants/RLS, or the absence/presence of a Production vulnerability. No Production query or mutation was performed.

## Result
- Confirmed: the isolated benchmark and its tenant-scope assertions passed on PostgreSQL 16.16 and 17.6.
- Not established: authoritative Production constraints, grants, policies, or live data state.
- No security finding is promoted from synthetic evidence alone.

## Next step
Obtain an approved non-Production schema/ACL snapshot and compare it with the migration and disposable fixture before drawing conclusions. No Production access or changes are authorized by this report.
