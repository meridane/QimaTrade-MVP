# SECURITY checkpoint — 2026-12-06 23:51 KST

## Evidence inspected
- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql` (blob `22f7b0654ce077c0d610f716c02935c6c6c42d7f`)
- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql` (blob `827ec2ff583534a7c22c3be748982740e7c8349f`)
- `tests/sql/function-execute-acl-regression.sql` (blob `b3d5721d9756b036d1a515d1788d017efad8f01e`)
- `tests/sql/test-create-offer-runner-privilege-contract.sh` (blob `ee645f455ede4b228f2b7c615e698c3ace449378`)

## Findings
1. The CREATE_OFFER RPC is SECURITY DEFINER with `search_path=public`; it checks `auth.uid()`, tenant membership and provider actor before persistence.
2. The ACL migration explicitly revokes EXECUTE from PUBLIC and anon for `execute_create_offer_v1`, then grants EXECUTE to authenticated. It also does this for two helper functions.
3. The ACL regression fixture deliberately seeds default PUBLIC and direct anon EXECUTE, snapshots function owners, reapplies the migrations, and checks the resulting ACL. This is a synthetic migration/fixture test.
4. The runner privilege contract is designed to reject unsafe runner role configurations before fixture DDL/DML.

## Risk classification
- Confirmed in repository: the migration and its disposable ACL test exist.
- Not confirmed: whether this migration has been applied to Supabase Production, and the effective live ACL/RLS state. No production introspection or mutation was performed.
- No exploit or production vulnerability is established by the fixture.

## Validation
- PR #26 HEAD CI #2035: overall SUCCESS; PostgreSQL 16 and 17.6 jobs SUCCESS; CodeQL #1961 SUCCESS; Vercel status SUCCESS.
- This commit changes documentation only. No security tests were newly executed by this commit.

## Next step
Obtain read-only, authorized staging catalog snapshots for function owners, effective EXECUTE privileges, schema CREATE privileges and relevant RLS policies. Compare them to the intended migration contract before drawing any live-environment conclusion.

No Production data/schema, migration, secret, grant or persistent policy was changed.