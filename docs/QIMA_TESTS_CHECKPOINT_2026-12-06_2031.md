# TESTS checkpoint — 2026-12-06 20:31 KST

## Verified source
- PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- CI workflow blob: fetched from `.github/workflows/ci.yml`.
- QA383 contract script blob: `446fa4cdf5b31bc7eeeca49e1e12d89da7fc008f`.
- QA409 script blob: `47e0988fab1255216a0e74caf6cb9921d3eccc92`.
- QA418 script blob: `346f66fdfe4390ce7aab096fe70f754497a49990`.

## Existing coverage confirmed in workflow
- Tenant/key idempotency contract is wired into Verify.
- QA409 (changed Product Master ID) and QA418 (changed Demand ID) have static contract guards and runtime SQL wired into PostgreSQL 16 and 17.6 jobs.
- The scripts assert `IDEMPOTENCY_KEY_REUSE` and preservation of the original persisted result, execution, offer and event counts.
- The workflow also wires concurrency, changed-payload and pre-persistence no-write cases.

## Remaining candidate, not yet a proven gap
Changing the status of the *same* referenced Product Master or Demand is distinct from changing its UUID. The migration checks Product Master status before idempotency lookup, but no status-flip replay test was found in the inspected workflow excerpt. Full repository-wide absence is not claimed.

## Validation
Historical PR-head CI run 2036 / CodeQL 1962: SUCCESS. No new runtime test was executed in this checkpoint.

## Next
Search the full test inventory for same-ID status mutation before adding anything; if absent, characterize it in disposable PostgreSQL 16/17.6 after the product contract is settled.