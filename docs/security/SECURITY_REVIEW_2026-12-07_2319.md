# SECURITY review — 2026-12-07 23:19 KST

Repository: `meridane/QimaTrade-MVP`
PR: #26 — `fix/create-offer-status-contract`
Baseline: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Evidence inspected

- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql` (blob `fd834071a8291de548eec756b9b72d250e287d64`)
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`)
- `tests/sql/test-create-offer-runner-privilege-contract.sh`

## Confirmed from source

The restriction migration revokes all privileges on the low-level `public.create_offer_v1(...)` from `PUBLIC`, `anon`, and `authenticated`. It validates that the wrapper exists, is SECURITY DEFINER, and has an owner that is neither a client role nor reachable through membership from `anon` or `authenticated`. It grants the trusted owner USAGE on schema public and EXECUTE on the low-level function, then grants EXECUTE on `execute_create_offer_v1(...)` to `authenticated`.

## Open ACL question — not a confirmed vulnerability

The inspected migration does not itself issue an explicit `REVOKE ALL ... FROM PUBLIC, anon` for the wrapper. A GRANT to authenticated does not remove a pre-existing PUBLIC EXECUTE privilege. The effective result depends on the wrapper's creation-time ACL and any applicable default privileges / prior revocations.

Required next evidence:
1. Locate the original CREATE FUNCTION migration and all later ACL changes for the wrapper.
2. Inspect effective ACLs (`proacl`, `aclexplode`, `has_function_privilege`) in an isolated disposable PostgreSQL fixture.
3. Compare only with an explicitly authorized staging catalog export.

No production role, grant, policy, secret, data, or migration was changed. No exploit or production exposure is claimed.

## Validation

Static source inspection only. No PostgreSQL runtime ACL probe was executed in this run.