# QA candidate — Product Master status-flip before idempotent replay

## Scope
Characterize one exact transition not equivalent to the existing Product Master ID,
documentation-status, or lifecycle mismatch cases.

## Disposable fixture only
1. Create a tenant, active Product Master, Demand, published action definition,
   and a unique idempotency key in an isolated PostgreSQL test database.
2. Call the real CREATE_OFFER RPC once; record the returned JSON and row counts.
3. Change only that same fixture Product Master's status from active to inactive.
4. Replay the identical RPC arguments and identical idempotency key.
5. Assert offer, execution, event, idempotency row, and stored hash have not gained
   a second logical creation. Capture the exact SQLSTATE/application error and response.

## Two possible contracts — do not choose implicitly
- Current implementation order predicts PRODUCT_MASTER_NOT_FOUND because the
  active-status validation precedes the idempotency lookup.
- Alternative business contract: a completed exact replay returns the original
  result even if a referenced Product Master was subsequently deactivated.

The alternative would require a deliberate contract decision and security review;
this test must not change RPC order or production behavior.

## Controls
- Use unique synthetic tenant/product/demand identifiers.
- Wrap fixture setup and mutation in a transaction and ROLLBACK.
- Verify no second offer/execution/event and no mutation of the original hash/result.
- Run against PostgreSQL 16 and 17.6.
- Do not infer a production vulnerability from this characterization.
- Do not run against Supabase Production.

## Status
Test not implemented or executed in this checkpoint. Business contract unresolved.
