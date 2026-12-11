# RUN34 — CREATE_OFFER signal-cleanup CI coverage gap

Date: 2026-12-12 (KST)
Mission: TESTS
Base: `fix/create-offer-status-contract` at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Fresh source observations

Inspected on the base branch:

- `.github/workflows/ci.yml`
- `tests/ci/test-prepared-transactions-harness-isolation.sh`
- `tests/ci/test-prepared-transactions-always-cleanup-runtime.sh`
- `tests/sql/run-create-offer-integration.sh`

The Verify job explicitly runs the prepared-transaction isolation harness and cleanup assertion scripts. It does not currently invoke a dedicated INT/TERM child-process ownership test for the CREATE_OFFER runner.

The QA355 harness starts two background `run_case` jobs, records their PIDs, waits for both, and removes its unique temporary root from an EXIT trap. The inspected trap does not explicitly signal or wait for descendants. This is a source-level observation, not evidence that a child survives a real signal.

The CREATE_OFFER runner contains background `psql` invocations and fixed `/tmp/qima-...` log paths. The reviewed concurrency scenario waits for both child PIDs during normal execution. QA103–QA106 install local EXIT cleanup functions for their temporary database objects and remove those traps at scenario completion.

## CI coverage gap

The existing CI coverage proves normal parallel isolation and cleanup assertions for simulated prepared-transaction outcomes. It does not prove the signal lifecycle of a parent shell and its background child under INT or TERM.

This is a test-coverage gap, not a confirmed runner defect or security vulnerability.

## Safe next change

Add a standalone synthetic shell test that:

1. Creates a unique temporary root per invocation.
2. Starts a parent and a long-running child with recorded PIDs.
3. Installs a narrowly scoped EXIT/INT/TERM cleanup handler in the synthetic parent.
4. Sends INT and TERM in separate cases.
5. Verifies child termination, parent exit status, and per-run log isolation.
6. Includes a normal-exit control case.
7. Uses no Supabase credentials, database URL, production data, or persistent state.

Wire the test into the existing Verify job only after its shell behavior has been exercised locally. Do not modify `run-create-offer-integration.sh` until a controlled experiment demonstrates a reproducible failure and defines the expected exit semantics.

## Validation

- GitHub source retrieval: successful for all four files.
- Workflow wiring inspection: successful.
- New runtime test: NOT IMPLEMENTED / NOT RUN.
- PostgreSQL integration: NOT RUN.
- GitHub Actions for this documentation-only commit: no new run is claimed.

## Safety

No application code, SQL, migration, Supabase data, secret, grant, RLS policy, Production deployment, PR merge, force-push, or branch-protection rule was changed.
