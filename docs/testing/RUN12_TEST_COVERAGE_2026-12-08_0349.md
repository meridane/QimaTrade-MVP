# TESTS checkpoint — 2026-12-08 03:49 KST

## Evidence
PR #26 HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
Reviewed CI workflow blob 558c350b9cb8d7cb54042bc350932bfa1f2ff8c8, runtime SQL blob 05bede66e4850e50378f6b546bb3a03420d9993a and fixture blob 11713167df7dc314a818a784530520f21b892444.

## Existing coverage to preserve
- CI invokes request-hash coverage, tenant-scoped lock/lookup, concurrent identical success, concurrent changed-payload rejection, numeric-domain and replay contract scripts.
- QA86 constructs COMPLETED, FAILED and IN_PROGRESS idempotency rows, then checks inactive Product Master and missing Demand preconditions.
- QA191 creates empty temporary shadow relations and asserts the SECURITY DEFINER path uses schema-qualified relations.
- The canonical register records QA484 and successful QIMA CI #2035 / CodeQL #1961; current HEAD has CI #2036 and CodeQL #1962 successful.

## No duplicate test added
A useful candidate is not another generic runner-role test. It must assert effective EXECUTE rights for the public wrapper, separately from the revoked low-level function. First search all SQL runtime and CI scripts for exact wrapper ACL assertions (has_function_privilege, aclexplode, proacl). If absent, add a disposable-only case covering permissive and revoked default ACL states.

Preserve QA86 ordering and QA191 relation-shadow semantics. Run the focused shell contract test, PostgreSQL 16 and 17.6 integration, then relevant CI.

No new SQL/Playwright tests were run. No Production data/schema was accessed or modified.