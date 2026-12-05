# TESTS coverage reconciliation — 2026-12-06

## Verified baseline
PR #26 HEAD: `1c3495ba8bf3870105d98d45813d757159720ade`.
QIMA CI #2035 and CodeQL #1961 are SUCCESS on this HEAD.

## Existing coverage that must not be duplicated
The canonical register's QA484 closeout records:
- 435 Playwright tests passed.
- PostgreSQL 16: 48/48 steps.
- PostgreSQL 17.6: 33/33 steps.
- QA479 and QA483 disposable PostgreSQL characterizations, each rolled back.
- QA484 malformed FAILED route payload coverage, including missing/blank executionId, non-string objectId, and null result.

Earlier reviewed coverage also includes CREATE_OFFER idempotent replay after post-commit response loss (QA304) and changed-payload key reuse rejection (QA305). These are not candidates for duplicate tests.

## Next test-selection rule
Before adding a case, map the route branch to its existing E2E and SQL assertion, identify the missing observable contract, and prove the fixture can isolate it. Prefer an uncovered error-recovery path only when no existing QA case already asserts it.

## Validation
This is a documentation-only reconciliation. No new test was added or run. CI evidence above belongs to the existing PR HEAD, not this documentation branch.
