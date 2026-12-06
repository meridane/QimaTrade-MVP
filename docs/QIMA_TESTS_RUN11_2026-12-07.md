# QimaTrade TESTS — Run 11 evidence checkpoint

Date: 2026-12-07 (KST)  
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## 1. CI evidence read from GitHub

QIMA CI #2035 / run `45870613897`:
- Verify job `140084750190`: SUCCESS.
- PostgreSQL 16 job `140084750624`: SUCCESS.
- PostgreSQL 17.6 job `140084750793`: SUCCESS.
- The job list shows successful execution of CREATE_OFFER product-master, demand and provider-actor replay regressions; numeric boundaries; default replay behavior; JSONB ordering; tenant-scoped idempotency; concurrency; pre-persistence no-write checks; full runner write-privilege contract; function EXECUTE ACL regression; and legacy messages RLS regression.

The Verify job reports the browser smoke test step SUCCESS. The run's job summary does not expose a numeric Playwright count in the fields returned during this run, so no count is asserted here.

## 2. Existing coverage relevant to the open status-transition question

The SQL migration `20261027090000_fix_create_offer_action_status_contract.sql` checks Product Master `status = 'active'` before calculating the hash, acquiring the idempotency lock, and reading the existing idempotency row.

The CI step inventory includes a Product Master ID mismatch replay test. The register and prior QA notes also identify separate documentation-status and lifecycle mismatch tests. These do not establish coverage of a transition on the same Product Master row from active to inactive between a successful first call and an exact replay.

Candidate characterization:
1. Create successfully using an active Product Master.
2. In the disposable fixture only, update that same row to inactive.
3. Replay the identical 18-argument request with the same tenant/key.
4. Assert the observed error and exact persistence counts.
5. Roll back the fixture.

The current function order predicts `PRODUCT_MASTER_NOT_FOUND` before idempotency lookup. This is a code-path prediction, not an executed result.

## 3. Contract gate

Do not change the RPC order or assert that historical replay must bypass current dependency validation until the product contract is approved. The test should initially characterize current behavior, with an explicit decision record if the desired contract differs.

## 4. Test accounting

- Existing CI Verify: SUCCESS.
- PostgreSQL 16: SUCCESS.
- PostgreSQL 17.6: SUCCESS.
- Legacy messages RLS regression: SUCCESS on both PostgreSQL jobs.
- New status-transition test: NOT ADDED / NOT RUN.
- New local tests: none.
- No unexpected test failure was identified in the completed run.

## Safety

All cited SQL regressions run through the disposable CI harness. No Production data or schema was queried or changed. Synthetic negative cases do not prove a Production vulnerability.
