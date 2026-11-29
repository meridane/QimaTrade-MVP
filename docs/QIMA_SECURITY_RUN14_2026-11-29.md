# QimaTrade SECURITY — Run 14 (2026-11-29)

## Starting point
- Main PR: #26, branch `fix/create-offer-status-contract`, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- SECURITY branch: `work/qima-security-error-boundary-20261127-0441`.
- Mission PR: #27, OPEN / DRAFT / mergeable.
- Current code HEAD: `c7093cfb8984a607a479466826e7e9768db4df3b`.
- Follow-up code HEAD after QA94 and whitespace-regex corrections: `77c51bb518119feef5abfc9e5c0c9b9942e0b6ca`.

## QA430 — required offer name at the authenticated RPC boundary
- Source review confirmed `execute_create_offer_v1` is executable by `authenticated` through the supported RPC wrapper, while the SQL function previously checked quantity, price and currency but did not reject a NULL/blank `p_name`.
- The application server action already rejects a blank offer name. The database RPC therefore had a validation inconsistency for direct authenticated RPC callers.
- Branch-only migration change in `supabase/migrations/20261129002000_harden_create_offer_tenant_membership_lock.sql`: after membership authorization, reject NULL or POSIX-whitespace-only names with `OFFER_NAME_REQUIRED` (`p_name IS NULL OR p_name ~ '^[[:space:]]*
- Added `tests/sql/test-create-offer-required-name.sql`. It runs as `authenticated` against the disposable `qima_test` fixture using spaces, tab and newline characters; it expects the domain error, asserts no idempotency row, execution, offer or event was written, and rolls back. Existing QA94's NULL-name atomicity assertion was updated to expect the same early domain error.
- Added the test to `tests/sql/run-create-offer-integration.sh`.
- Added `OFFER_NAME_REQUIRED` to the server-action public domain-code allowlist and a mapper assertion.

## Commits
- `6b5ab3d3` — branch-only RPC validation guard.
- `bc2939cd` — public error allowlist.
- `d4145c7c` — QA430 SQL regression.
- `21f85352` — integration runner wiring.
- `c7093cfb` — public error mapper regression assertion.
- `bb52950c` — update QA94's NULL-name atomicity expectation.
- `c9b5e87b` — reject all POSIX whitespace-only names.
- `77c51bb5` — extend QA430 to spaces, tabs and newlines.

## Validation state
- QIMA CI #2309 Verify: SUCCESS, **467 Playwright tests passed (36.0s)**. Its PostgreSQL 16 and 17.6 jobs failed only because existing QA94 still expected a table NOT NULL violation (SQLSTATE 23502) for a NULL name. The new guard correctly returned `OFFER_NAME_REQUIRED`; the new QA430 whitespace-only test passed on both versions. QA94 was updated to assert the earlier validation and retain its no-write checks.
- Follow-up QIMA CI #2311: IN PROGRESS; Verify and PostgreSQL jobs have initialized, with no unexpected failures observed at the latest read. CodeQL #2234: IN PROGRESS. CodeQL #2232 on the preceding code snapshot: SUCCESS.
- Vercel: FAILURE with external `build-rate-limit`; not an application test result.
- No QA430 PostgreSQL pass is claimed until CI #2309 completes.
- Existing security validation CI #2298 remains successful (467 Playwright; PostgreSQL 16/17.6; CodeQL).

## Evidence boundary and safety
- The input-validation gap is confirmed in the versioned function source and fixture schema; this is not evidence of a Production exploit.
- QIMA Supabase project `yyulzlnrfcbaxovzjbnh` reports INACTIVE. No database query, migration application, data change, grant, secret or RLS-policy change was performed.
- The new migration is branch-only and has not been applied to Supabase Production.
- PR #26 remains untouched; no merge, force-push, deployment or protection change.
`).
- Added `tests/sql/test-create-offer-required-name.sql`. It runs as `authenticated` against the disposable `qima_test` fixture, expects the domain error, asserts no idempotency row, execution, offer or event was written, and rolls back.
- Added the test to `tests/sql/run-create-offer-integration.sh`.
- Added `OFFER_NAME_REQUIRED` to the server-action public domain-code allowlist and a mapper assertion.

## Commits
- `6b5ab3d3` — branch-only RPC validation guard.
- `bc2939cd` — public error allowlist.
- `d4145c7c` — QA430 SQL regression.
- `21f85352` — integration runner wiring.
- `c7093cfb` — public error mapper regression assertion.

## Validation state
- QIMA CI #2309: IN PROGRESS. Verify is in the production-build step; PostgreSQL 16 has entered the isolated CREATE_OFFER integration/concurrency step and PostgreSQL 17 is running the same integration phase. No unexpected failed steps were observed at the latest read.
- CodeQL #2232: SUCCESS.
- Vercel: FAILURE with external `build-rate-limit`; not an application test result.
- No QA430 PostgreSQL pass is claimed until CI #2309 completes.
- Existing security validation CI #2298 remains successful (467 Playwright; PostgreSQL 16/17.6; CodeQL).

## Evidence boundary and safety
- The input-validation gap is confirmed in the versioned function source and fixture schema; this is not evidence of a Production exploit.
- QIMA Supabase project `yyulzlnrfcbaxovzjbnh` reports INACTIVE. No database query, migration application, data change, grant, secret or RLS-policy change was performed.
- The new migration is branch-only and has not been applied to Supabase Production.
- PR #26 remains untouched; no merge, force-push, deployment or protection change.
