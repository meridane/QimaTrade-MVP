# TESTS checkpoint — 2026-12-06 23:51 KST

## Evidence inspected
- `tests/sql/test-create-offer-lifecycle-mismatch-replay-contract.sh` (blob `72ecb64aeb19ff488b0c6a749ee10523ac08e7d2`)
- `tests/sql/test-create-offer-documentation-status-mismatch-replay-contract.sh` (blob `ca6adb41d31d8e0d6624b3f54508e6ab98fb1a02`)
- `tests/sql/test-create-offer-provider-actor-guard-replay-contract.sh` (blob `1e82c077e306b7215130d3389ef208ee1237e682`)
- `.github/workflows/ci.yml` (blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`)

## Important correction to earlier investigation notes
The suspected lifecycle and documentation-status replay gaps are already covered:
- QA406 changes only `p_lifecycle`, expects `IDEMPOTENCY_KEY_REUSE`, and asserts the original hash/result/execution/offer/event remain unchanged with no additional persisted rows.
- QA405 performs the equivalent changed-`p_documentation_status` replay assertions.
- QA419 covers a changed provider actor and verifies the guard runs before idempotency lookup.
- CI wires the lifecycle and documentation-status contract scripts into Verify, and runs the integration suite on PostgreSQL 16 and 17.6.

These are parameter/payload mismatch tests. They do **not** establish behavior when the referenced Product Master row keeps the same ID but its `status` changes from active to inactive between calls. The RPC currently checks `status = 'active'` before looking up the idempotency key.

## Decision
Do not add a duplicate mismatch test. A distinct same-ID status-transition test may be useful, but its expected replay semantics must be agreed first: return the stored successful result, or revalidate current reference state and reject. No business rule is inferred.

## Validation evidence
- PR #26 CI #2035: Verify SUCCESS (435 Playwright passed per canonical closeout), PostgreSQL 16 SUCCESS, PostgreSQL 17.6 SUCCESS.
- The SQL scripts are wired into CI; this review did not execute them locally or create a new CI run.

## Next step
Record the approved replay rule, then add exactly one same-ID status-transition fixture test if existing runtime SQL does not already cover it.