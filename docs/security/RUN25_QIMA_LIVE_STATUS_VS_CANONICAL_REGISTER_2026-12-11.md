# RUN25 — QIMA live availability versus canonical register

Date: 2026-12-11 15:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Work branch: `work/qima-security-20261211-1549`

## Scope

Read-only reconciliation of the canonical function register with the currently connected Supabase project inventory and the direct project status response. No database query, reactivation, schema operation, or permission change was attempted.

## Evidence

- The canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` at PR #26 HEAD has blob SHA `62402d582cf9f60b229b5214745d62507448fed7`.
- Its opening audit section is dated 24 November 2026 and records QIMA as `ACTIVE_HEALTHY`.
- The connected Supabase project inventory returned QIMA project ref `yyulzlnrfcbaxovzjbnh` with status `INACTIVE`.
- A separate direct project-details read for the same exact project ref also returned `INACTIVE`, PostgreSQL 17.11.0.003, region `ap-southeast-1`.
- QES-STAGING is a separate project and was not used as a substitute.

## Finding

The register's 24 November availability statement is historical and stale as of this 11 December check. Two current read paths agree that the QIMA project is inactive. This is an environment-availability finding, not evidence of a database security vulnerability or of any particular live ACL/RLS state.

## Impact and limits

While QIMA is inactive, live read-only verification of the deployed `public.idempotency_keys` contract, the seven RPCs' effective EXECUTE privileges, and installed RLS policies remains blocked. Source migrations and disposable PostgreSQL tests cannot establish the currently deployed state.

## Decision

- Keep the historical register entry intact; do not rewrite historical evidence.
- Treat live QIMA schema/ACL/RLS verification as blocked until the exact QIMA project returns to an active healthy state and authorized read access is available.
- Do not reactivate the project, query another project as a substitute, or change database state.

## Validation

- Project inventory read: returned QIMA as `INACTIVE`.
- Direct project-details read for the same ref: returned `INACTIVE`.
- Canonical register read: successful; blob SHA recorded above.
- Documentation-only commit on the SECURITY work branch. The repository CI configuration excludes `docs/**` from push and pull_request triggers; no CI result is claimed for this documentation change.

## Safety

No Supabase database query or mutation was performed. No Production data, schema, migration, secret, grant, RLS policy, deployment, PR state, force-push, or branch-protection setting was changed.
