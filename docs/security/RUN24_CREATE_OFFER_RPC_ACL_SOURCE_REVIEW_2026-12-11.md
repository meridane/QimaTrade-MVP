# RUN24 — CREATE_OFFER RPC ACL source review
Date: 2026-12-11 14:49 KST
Reference: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Scope and evidence
Read-only source review of:
- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql` (blob `fd834071a8291de548eec756b9b72d250e287d64`)
- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql` (blob `827ec2ff583534a7c22c3be748982740e7c8349f`)
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql` (blob `0e315a0a0444281c64b58a64318fe00422a21262`)
- `tests/sql/function-execute-acl-regression.sql` (blob `b3d5721d9756b036d1a515d1788d017efad8f01e`)
- `tests/sql/create-offer-wrapper-owner-regression.sql` (blob `dcf1c4978b544e3f5d4490159fa5feee33501634`)

## Static findings
1. The low-level `public.create_offer_v1` migration targets its 15-argument identity signature, revokes client-facing execution, discovers the wrapper owner, requires a SECURITY DEFINER wrapper and rejects client-facing role membership before granting the wrapper owner USAGE on `public` and EXECUTE on the exact low-level overload.
2. The wrapper-owner regression deliberately separates wrapper and low-level owners, checks NOLOGIN/NOSUPERUSER, checks absence of CREATE on `public`, verifies explicit wrapper-owner grants, exercises the authenticated wrapper path, and preserves a separate two-argument overload.
3. The seven-function ACL regression snapshots owners, establishes PUBLIC and direct anon EXECUTE before applying both ACL migrations twice, then checks effective anon denial, authenticated execution, explicit authenticated ACL entries, unchanged owners, SECURITY DEFINER/INVOKER expectations and pinned `search_path=public`.
4. The two ACL migration files and regression fixture are internally aligned for the seven listed RPC identities. The fixture also asserts that the client roles do not gain CREATE on `public`.

## Limits / disposition
- This is source-level and disposable-fixture evidence only. It does not establish the currently installed ACLs, role memberships, owners, RLS policies or schema state in Supabase QIMA.
- Supabase project `yyulzlnrfcbaxovzjbnh` was checked through both project listing and project details at this checkpoint; both report `INACTIVE`. No database query was attempted against it.
- No confirmed vulnerability is reported. Any concern about deployed ACL drift remains an unverified hypothesis until the intended QIMA environment is available for read-only catalog inspection.
- No SQL was executed, no data or migration was changed, and no secret, grant, policy or production setting was touched. No production deployment, PR merge, force-push or protection-rule change occurred.
- No runtime test was run in this documentation-only checkpoint. Existing CI references on PR #26 HEAD remain QIMA CI #2036 and CodeQL #1962; documentation paths are excluded from push/PR workflow triggers.

## Next step
When QIMA is ACTIVE_HEALTHY and read access is authorized, compare `pg_proc.proacl`, `pg_proc.proowner`, `pg_proc.prosecdef`, `pg_proc.proconfig`, `pg_roles` membership and effective EXECUTE privileges for these exact seven signatures. Do not use QES-STAGING as a substitute and do not apply migrations as part of the audit.
