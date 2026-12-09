# CREATE_OFFER SQL coverage review — QA87–QA97

Date: 2026-12-09 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Scope: source-level review of `tests/sql/create-offer-runtime.sql`; no live database access.

## Verified coverage

The current SQL fixture already extends well beyond QA86:

| Case | Existing coverage | Isolation / integrity evidence |
|---|---|---|
| QA87 | Published CREATE_OFFER v1 definition is required before idempotency lookup for COMPLETED, FAILED and IN_PROGRESS | Temporarily changes the fixture definition to draft, restores it, then commits |
| QA88 | NaN quantity, infinite price and unsupported currency rejected before idempotency handling | Existing rows and result states checked |
| QA89 | SQL NULL `p_input` rejected before idempotency handling | Existing rows and result states checked |
| QA90 | NULL `auth.uid()` rejected before tenant/idempotency result handling | JWT subject restored; original rows checked |
| QA91 | NULL tenant and NULL/empty/whitespace idempotency keys rejected before writes | Table row counts compared |
| QA92 | Existing profile with NULL `actor_id` rejected before idempotency handling | Actor restored and original records checked |
| QA93 | Missing profile row rejected before idempotency handling | Complete profile row backed up, deleted and restored inside fixture transaction |
| QA94 | NOT NULL failure on `offers.name` rolls back partial writes | SQLSTATE/table/column and row counts checked |
| QA95 | CHECK failure on `offers` rolls back partial writes | Fixture constraint and row counts checked |
| QA96 | Final ACTION_SUCCEEDED event failure rolls back offer/execution/idempotency writes | Temporary NOT VALID constraint removed before commit |
| QA97 | Retry after late event rollback, followed by successful idempotent replay | Scenario continues after the QA96 pattern |

QA86 separately verifies that invalid Product Master and Demand references take precedence over hash/status handling for pre-seeded COMPLETED, FAILED and IN_PROGRESS keys. It uses a *different* inactive Product Master reference for the invalid request.

The RPC migration `20261027090000_fix_create_offer_action_status_contract.sql` confirms that Product Master active-state validation occurs before demand/action-definition validation, request hashing, advisory locking and idempotency lookup.

## Remaining distinction — not yet covered by the reviewed cases

The following temporal sequence is still distinct from QA86:

1. Create an offer successfully with Product Master X while X is active.
2. Change that same fixture Product Master X to `draft`.
3. Replay the exact same effective request and idempotency key.
4. Verify the returned error/result and prove that offers, action_executions, idempotency_keys and action_events are unchanged.
5. Restore the Product Master state and roll back the disposable fixture transaction.

This is a **coverage gap in the reviewed scenarios**, not evidence of a production defect or vulnerability. The RPC source predicts `PRODUCT_MASTER_NOT_FOUND` because the active-state check precedes idempotency lookup, but this exact temporal scenario has not been executed here.

## Validation evidence and limitations

- PR #26 HEAD was read from GitHub as `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- QIMA CI #2035 and CodeQL #1961 are completed successfully on that HEAD. PostgreSQL 16 and 17.6 integration jobs are successful in that run.
- This review is static; no PostgreSQL command was executed by this run and no new test result is claimed.
- Existing CI evidence is not a substitute for adding/executing the distinct temporal case.
- No Supabase Production data, migration, secret, grant, RLS policy or persistent configuration was touched. No deployment, merge, force-push or protection change was made.

## Next action

Add the temporal transition case only if a final search confirms no later QA section already covers it; run it on the disposable PostgreSQL 16 and 17.6 CI fixtures, assert exact row invariance, and ensure restoration/ROLLBACK even on assertion failure. Do not change RPC behavior without a separately approved business-contract decision.
