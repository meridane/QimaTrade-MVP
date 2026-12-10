# RUN21 — CREATE_OFFER runner preflight boundary review

Date: 2026-12-10 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Mission: SECURITY (read-only source review)

## Scope

Reviewed the current PR #26 runner at `tests/sql/run-create-offer-integration.sh`. No database was contacted and no test fixture, migration, credential, grant, or policy was changed.

## Observed safeguards

- `DATABASE_URL` is required before the runner proceeds.
- Control characters are rejected before invoking `psql`.
- The URL is restricted to a loopback host, port 5432, and database `qima_test`.
- The first database query classifies the current role and requires either superuser or database ownership plus CREATEROLE and the ability to enter/administer the fixture roles.
- A read-only bootstrap preflight requires an empty disposable database before fixture DDL/DML.
- Only after those checks does the runner install fixture schema, branch migrations, and runtime SQL.

## Boundary observations

1. The loopback/database allowlist is a strong guard against accidental remote database targets, but it is not a substitute for credential isolation. The disposable database credentials should remain dedicated to CI.
2. Role preflight is intentionally permissive for a superuser or qualifying database owner. This is a test-harness requirement, not a recommendation for application/runtime database roles.
3. The initial role/preflight inspection necessarily opens a PostgreSQL connection. The script's “no fixture DDL/DML” messages correctly distinguish a failed preflight from zero database connectivity.
4. The empty-database check covers catalog objects, database-scoped settings, default ACLs, and non-default schemas. Its effectiveness still depends on the exact SQL in `create-offer-bootstrap-preflight.sql`; this review does not claim a live Supabase state.
5. Shell-level URL validation is not a general-purpose PostgreSQL URI parser. Keep its accepted connection-string format narrow and documented; do not broaden it without tests for percent-encoding, delimiters, and credential edge cases.

## Evidence and limits

- Runner blob reviewed: `8b9f5d09ee43a28a3a75b453656f44e12d961099`.
- Runtime SQL fixture blob reviewed: `05bede66e4850e50378f6b546bb3a03420d9993a`.
- Existing CI on source HEAD: QIMA CI #2036 SUCCESS; CodeQL #1962 SUCCESS.
- No new runtime test was executed in this documentation-only review.
- No exploit, credential disclosure, production exposure, or deployed ACL defect is established by this source review.

## Next checks

- Inspect `create-offer-bootstrap-preflight.sql` and its regression harness together to verify that every state the runner describes as “not empty” is actually detected.
- Keep staging catalog/ACL verification read-only and separate from this synthetic runner review.
- Do not alter Supabase Production data, migrations, secrets, grants, or RLS policies.

## Safety

No application code, migrations, database contents, secrets, grants, RLS policies, workflow permissions, production deployment, merge, force-push, or protection rules were changed.
