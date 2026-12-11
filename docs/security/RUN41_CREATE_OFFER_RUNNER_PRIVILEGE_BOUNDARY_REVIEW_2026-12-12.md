# RUN41 — SECURITY review: CREATE_OFFER runner privilege boundary

Date: 2026-12-12 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Reference: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Scope: static review of disposable PostgreSQL runner controls; no Production access or mutation.

## Evidence reviewed

- `tests/sql/run-create-offer-integration.sh`
- `tests/sql/test-create-offer-runner-privilege-contract.sh`
- `tests/sql/test-create-offer-runner-privilege-runtime.sh`
- `.github/workflows/ci.yml`
- `docs/QIMA_V1_FUNCTION_REGISTER.md`

## Observations

1. The runner rejects control characters in the complete `DATABASE_URL` before invoking `psql`.
2. The connection string is restricted to loopback (`localhost`, `127.0.0.1`, or `[::1]`), port 5432, and database `qima_test`.
3. The privilege preflight is a read-only catalog SELECT and executes before the bootstrap preflight and fixture DDL/DML.
4. The accepted runner identities are a superuser, or a database owner with CREATEROLE and the required ability to enter/administer the existing `anon` and `authenticated` roles.
5. The static contract test checks ordering and read-only shape. The runtime characterization uses pinned disposable PostgreSQL images (`postgres:16`, `postgres:17.6`), exercises the full runner, tests insufficient-role rejection, and compares catalog snapshots around rejected attempts.
6. QA381 adds explicit effective-membership, direct SELECT, SET ROLE, schema/table ACL, and cleanup probes for disposable roles and schemas.

## Security assessment

- **Confirmed control:** the source contains fail-closed URL and privilege preflights before fixture operations.
- **Confirmed test coverage:** static and disposable-runtime tests are wired into Verify for PostgreSQL 16 and 17.6, as recorded in the canonical register.
- **No confirmed vulnerability:** this source review and synthetic/runtime fixture design do not establish an exploitable Production authorization flaw.
- **Unverified:** the effective grants, memberships, RLS policies, and RPC privileges installed in the live Supabase project. No live project access was available in this run.

## Decision

Do not add another privilege-guard test: the existing QA373–QA381 suite already covers the relevant boundaries in substantially greater depth than the proposed RUN39 mock. Preserve the existing suite and avoid redundant CI work.

## Safety

No Production data, schema, migrations, secrets, grants, policies, or persistent configuration were read or changed. No deployment, merge, force-push, or branch-protection change was performed.

## Next step

When read-only access to the intended Supabase project is available, compare effective RPC EXECUTE privileges and RLS policy definitions with the documented contract. Until then, retain the live authorization assessment as **not verified**, not as a pass or a vulnerability.
