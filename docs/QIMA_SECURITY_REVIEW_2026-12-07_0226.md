# QimaTrade SECURITY checkpoint — 2026-12-07 02:26 KST

## Baseline
- PR #26: OPEN, DRAFT, unmerged; branch `fix/create-offer-status-contract`.
- Compared `main...fix/create-offer-status-contract`: 2,570 commits ahead, 0 behind; merge base `0d35c13db81019867fe9929420b0a6916285fbf6`.
- Audited commit: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- CREATE_OFFER migration blob: `22f7b0654ce077c0d610f716c02935c6c6c42d7f`.
- Existing PR-head runs: QIMA CI #2036 and CodeQL #1962, both completed SUCCESS.

## Source observations
The migration `20261027090000_fix_create_offer_action_status_contract.sql` defines the RPC as SECURITY DEFINER with `search_path TO 'public'`, obtains the caller via `auth.uid()`, checks tenant membership, validates finite positive quantity / non-negative price and the supported currency set, checks an active Product Master and existing Demand, selects a published CREATE_OFFER action definition, then hashes the effective request and serializes tenant/key attempts with an advisory transaction lock and a row lock.

The separate ACL regression fixture creates synthetic functions, adds PUBLIC/default and direct anon EXECUTE grants, applies the ACL migrations twice, and checks the resulting catalog privileges and security modes. This is useful migration-contract coverage, not evidence of live Supabase ACL state.

## Risk classification
- Confirmed source behavior: dependency validation occurs before the idempotency lookup.
- Confirmed fixture behavior: ACL migration idempotence and expected role grants are tested on disposable PostgreSQL.
- Not confirmed: any exploitable Production authorization flaw, Production ACL mismatch, or tenant data exposure.
- Not checked: live staging/Production catalog privileges, policies, and deployed migration versions.

## Validation
- Static source inspection only in this run.
- No SQL executed against Supabase; no data, migration, secret, grant, or persistent policy changed.
- No new security test run.

## Next safe step
Obtain an explicitly authorized non-Production staging connection and perform read-only catalog inspection of function EXECUTE ACLs, ownership, search_path, table grants, RLS policies, and deployed migration versions. Keep synthetic fixture results separate from live-environment evidence.
