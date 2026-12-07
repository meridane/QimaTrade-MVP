# Run 12 — CREATE_OFFER ACL scope review

Date: 2026-12-08 (KST)  
Reference PR HEAD: `1c3495ba8bf3870105d98d45813d757159720ade`

## Evidence inspected

- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql` (blob `fd834071a8291de548eec756b9b72d250e287d64`)
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`)
- `tests/sql/test-create-offer-runner-privilege-contract.sh` (blob `ee645f455ede4b228f2b7c615e698c3ace449378`)

## Finding

The restriction migration explicitly revokes all privileges on the low-level `public.create_offer_v1(...)` from `PUBLIC`, `anon`, and `authenticated`, then grants EXECUTE to the trusted wrapper owner. It grants EXECUTE on `public.execute_create_offer_v1(...)` to `authenticated`.

That migration does **not itself** revoke EXECUTE on the wrapper from `PUBLIC`. Because CREATE FUNCTION normally grants EXECUTE to PUBLIC unless altered by default privileges, the effective wrapper ACL depends on creation-time/default ACL and prior migrations. The inspected migration alone cannot establish whether PUBLIC can execute the wrapper.

This is an unverified ACL boundary, **not a confirmed vulnerability**. The function body checks `auth.uid()` and tenant membership, but those checks do not replace least-privilege EXECUTE grants.

## Existing coverage / safe next check

QA373–QA381 already exercise runner-role capability and catalog visibility boundaries; they do not, from the inspected static contract, prove the effective ACL of the application wrapper for PUBLIC/anon/authenticated.

Next isolated probe should create the exact wrapper signature in a disposable PostgreSQL database, vary default privileges, apply the branch migrations, then inspect `pg_proc.proacl` / `aclexplode` and `has_function_privilege` for PUBLIC, anon, authenticated, and the wrapper owner. No Supabase connection is needed.

## Validation and limits

- Static source inspection: completed.
- PostgreSQL ACL probe: pending.
- Production schema, grants, policies, secrets, and data: untouched.
- No vulnerability is claimed from source inspection or a synthetic probe.
