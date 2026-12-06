# TESTS — QA486 benchmark contract evidence (2026-12-06)

## CI provenance
- QIMA CI [#2521](https://github.com/meridane/QimaTrade-MVP/actions/runs/46952191097).
- Verify job `143716358767`: SUCCESS, 441 Playwright tests passed.
- PostgreSQL 16 job `143716358961`: SUCCESS.
- PostgreSQL 17.6 job `143716358122`: SUCCESS.
- CodeQL [#2521](https://github.com/meridane/QimaTrade-MVP/actions/runs/46952191097) companion run: SUCCESS (see workflow run metadata).

## SQL benchmark assertions
The isolated benchmark exercises cardinalities 1,000 / 10,000 / 100,000, takes 200 measured samples per cardinality, and asserts:
- the same idempotency key exists in 100 synthetic tenants;
- the selected tenant/key pair matches exactly one row;
- the plan uses the expected composite index scan;
- exactly one row is returned;
- the transaction is rolled back.

These are benchmark/fixture assertions, not additional end-to-end CREATE_OFFER tests. Existing replay regressions remain separate and were also present in the PostgreSQL jobs.

## Limitations
The benchmark does not exercise the full HTTP route or live Supabase. No duplicate status-transition test was added. No test result is inferred for the separate QES two-agent QA486 mission: its Kali and Ubuntu report placeholders still say NOT STARTED and the consolidated verdict says EN ATTENTE.

## Next step
If a distinct status-transition case is approved, add it to the existing replay matrix rather than creating a parallel duplicate suite.
