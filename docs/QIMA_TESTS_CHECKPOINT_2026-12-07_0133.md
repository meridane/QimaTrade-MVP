# QimaTrade TESTS checkpoint — 2026-12-07 01:33 KST

## Source review

Reviewed the PR #26 head-branch migration, the tenant-scoped idempotency contract script and CI workflow.

The workflow already invokes regression scripts for changed quantity, currency, name, input, conditions, geography, market, documentation status, lifecycle, offer type, pricing model, Product Master ID, Demand ID and provider-actor mismatch. It also invokes same-key concurrency tests for identical and changed payloads.

The tenant/key shell contract verifies the 18-parameter RPC signature, lock-before-lookup ordering, tenant plus key filtering, `FOR UPDATE`, hash mismatch rejection and the 15-argument business-function mapping. Its runtime characterization includes same-key use by two tenants.

## Candidate not yet claimed as a gap

The migration checks `product_masters.status = 'active'` before looking up an existing idempotency row. A same-ID Product Master status transition between initial success and exact replay is therefore a distinct scenario from the existing changed-Product-Master-ID test.

Before adding a test, search the full SQL and E2E suites for an existing same-ID status-transition case. If absent, characterize both the stored terminal result and all persistence-table counts in an isolated transaction. Do not choose whether replay should succeed or fail until the business contract is established.

## Results

- No duplicate test added.
- No tests executed in this documentation-only commit.
- Existing CI results remain evidence for their recorded commits only; they do not validate this commit.
- No database or Production state modified.

## Next step

Complete the repository-wide test inventory, then add one narrowly scoped PostgreSQL regression only if the same-ID status-flip case is genuinely absent and the expected replay behavior is approved.
