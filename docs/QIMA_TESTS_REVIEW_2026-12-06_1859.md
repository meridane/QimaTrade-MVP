# QimaTrade TESTS review — 2026-12-06 18:59 KST

## Reference
PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Important coverage reconciliation
The current `.github/workflows/ci.yml` already invokes dedicated contract scripts for:
- changed Product Master replay: `test-create-offer-product-master-mismatch-replay-contract.sh`
- changed Demand replay: `test-create-offer-demand-mismatch-replay-contract.sh`
- provider actor mismatch before idempotency lookup: `test-create-offer-provider-actor-guard-replay-contract.sh`
- concurrent identical same-key requests and concurrent changed-payload rejection
- request-hash field coverage, tenant-scoped lock/lookup, numeric boundaries, JSONB equivalence, and pre-persistence no-write rejection.

Therefore the previously suggested generic “change Product Master then replay” scenario is not automatically a coverage gap: the exact semantic difference between changing the reference ID and changing the referenced row's status must be checked in the corresponding SQL scripts before adding a test.

## Test status
The workflow file proves these scripts are wired into CI, not that they were freshly executed in this run. The reference HEAD's CI #2036 and CodeQL #1962 were completed SUCCESS according to GitHub's commit workflow-run endpoint. No local PostgreSQL test was run here.

## Next safe work
Inspect the existing Product Master mismatch script and migration semantics side-by-side. Add a status-change case only if the existing fixture genuinely does not cover it and the expected replay contract is already explicit. Otherwise record no gap; avoid duplicate tests.
