# TESTS checkpoint — 2026-12-08 05:35 KST

## Verified base
- PR #26 HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
- QIMA CI #2036: SUCCESS; PostgreSQL 16 and 17.6 succeeded; Verify reports 435 Playwright tests passed.
- CodeQL #1962: SUCCESS.
- Canonical register blob: 62402d582cf9f60b229b5214745d62507448fed7. Header date 2026-11-24; ranged tail unavailable.

## Existing tests inspected
- tests/sql/create-offer-wrapper-owner-regression.sql: distinct wrapper and low-level owners, schema USAGE vs CREATE, low-level EXECUTE revocation, wrapper EXECUTE, unrelated overload preservation, and migration reapplication.
- tests/sql/function-execute-acl-regression.sql: seven RPC/helper signatures, default PUBLIC EXECUTE and direct anon grants before ACL migrations, then resulting access assertions.
- tests/sql/create-offer-runtime.sql: extensive runtime cases; inspected tail includes QA417 exact replay of omitted/default NULL pricing-model semantics without duplicate writes.
- .github/workflows/ci.yml wires SQL contract scripts and PostgreSQL matrix jobs.

## Decision
No additional generic ACL test is warranted. A new test must target a distinct observable contract. Product Master disable-after-success followed by exact replay remains a business-contract question; do not encode an expected outcome without approval.

## Test status
- Existing HEAD CI: PASS as recorded above.
- New tests in this checkpoint: none.
- Local SQL/Playwright execution: not performed.
- No failed test is reported for this checkpoint.

## Next step
Use the next test slot only for an approved distinct behavior or a reproducible existing-suite failure. Preserve QA86 and existing ACL regressions.
