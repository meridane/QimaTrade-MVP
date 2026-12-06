# QimaTrade TESTS checkpoint — 2026-12-06 16:35 KST

## Scope and evidence
Reviewed the existing tenant-idempotency contract script, CREATE_OFFER runtime SQL, and QA479 terminal-null-result characterization on PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Existing coverage confirmed
- The shell contract test checks the 18-parameter RPC signature, advisory-lock-before-lookup ordering, tenant + key scoping, FOR UPDATE, request hash reuse rejection, tenant-scoped persistence, and the 15-argument `create_offer_v1()` mapping.
- Runtime SQL covers same-key use across two tenants, same-tenant replay, changed-payload rejection, invalid numeric inputs, unauthenticated calls, provider spoofing, and terminal/in-progress states.
- QA479 creates a successful result, nulls the stored idempotency result in a disposable transaction, then characterizes the replay fallback. The script ends in ROLLBACK.

## Candidate gap — not yet a defect
The migration validates active Product Master, Demand existence, and published action definition before it looks up an existing idempotency row. Existing replay tests use unchanged dependencies. A distinct characterization could mutate a dependency after first success and replay the identical request.

Expected outcome is a business-contract decision: either return the previously committed result regardless of current dependency state, or revalidate current dependencies and reject. Do not encode either expectation without approval.

## Result
No redundant test added. No local PostgreSQL execution was available in this run; existing GitHub CI evidence is reported separately and applies to the PR HEAD, not this documentation branch.

## Next
Once replay semantics are approved, add one disposable transaction test that mutates exactly one dependency, replays the identical payload, asserts the chosen result and verifies no duplicate offer/execution/event writes.
