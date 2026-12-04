# Decision Tree RPC security follow-up — 2026-12-05

## Scope and source separation

This is a read-only comparison of the Decision Tree implementation on the PR #26 reference and the separate SECURITY mission branch `work/qima-security-error-boundary-20261127-0441`. The SECURITY branch contains additive migrations and disposable-fixture tests that are not present at the same paths on the PR #26 reference. They are evidence about the isolated mission branch only; they are not treated as deployed or merged into PR #26.

No Production database was queried or changed. No migration, grant, policy, secret, or persistent configuration was changed by this audit.

## Authoritative RPC definitions found on the SECURITY branch

### `dt_submit_answer`

Migration: `supabase/migrations/20261201170000_revalidate_dt_submit_answer_membership.sql`

Verified source properties:

- PL/pgSQL, `SECURITY DEFINER`, fixed `search_path = public`.
- Rejects a null JWT subject and rejects `p_user_id` unless it equals `auth.uid()`.
- Checks membership for the session tenant, locks the session row with `FOR UPDATE`, then revalidates and locks the exact membership with `FOR KEY SHARE`.
- Checks session ownership, active status, expected revision, current node, node/version consistency, rule target/version consistency, and tree/tenant consistency.
- Resolves the transition from stored rules; the client does not supply a rule ID or target node.
- Checks the idempotency command before the revision check, so a retry can return the original result.
- Revokes default/public execution and grants EXECUTE to `authenticated`.

The separate disposable ACL fixture `supabase/fixtures/qima_dt_submit_answer_security_assertions.sql` checks the SECURITY DEFINER owner is not a client role or its member, checks the pinned search path, denies PUBLIC/anon EXECUTE, and retains authenticated EXECUTE. It also checks the expected Decision Tree RLS policy inventory.

### `dt_select_product_master`

Migration: `supabase/migrations/20261202180000_revalidate_dt_select_product_master_membership.sql`

Verified source properties:

- RPC remains `SECURITY INVOKER`, with fixed `search_path = public`.
- Locks the session row and checks both session ID and supplied user ID.
- Calls `dt_lock_tenant_membership` before reading/updating selection state.
- Validates that the product is active and belongs to the current node's classification.
- Updates only the selected product and session completion state after validation.
- Revokes PUBLIC/anon execution and grants EXECUTE to authenticated.

The helper `dt_lock_tenant_membership` is narrowly scoped: it rejects a missing JWT subject or a user ID different from `auth.uid()`, takes `FOR KEY SHARE` on the exact membership row, returns only a boolean, pins `search_path`, and is VOLATILE SECURITY DEFINER. Its ACL removes PUBLIC/anon execution and grants authenticated execution.

Migration `20261202143000_restrict_dt_select_product_master_execute.sql` independently records the explicit EXECUTE ACL restriction for the selection RPC.

## Existing synthetic regression coverage found

On the SECURITY branch:

- `supabase/fixtures/qima_dt_submit_answer_security_assertions.sql`: function owner, SECURITY DEFINER, fixed search path, EXECUTE ACL, BYPASSRLS and policy-shape assertions.
- `supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql`: SECURITY INVOKER contract for the RPC and SECURITY DEFINER/volatile/search-path/identity/row-lock contract for the membership helper.
- `supabase/fixtures/qima_dt_select_product_master_behavior.sql`: mismatched caller, another member's session, absent/mismatched JWT identity, missing/inactive product, wrong classification, and successful owner selection; transaction ends with ROLLBACK.
- `tests/sql/test-dt-select-product-master-membership-revocation-race.sh` and `tests/sql/test-dt-submit-answer-membership-revocation-race.sh`: dedicated revocation/concurrency harnesses exist on that branch.

The SECURITY mission PR #27 head `8bcad858` has QIMA CI #2560 and CodeQL #2480 completed successfully. That CI result validates the branch snapshot as a whole; it does not establish live Production behavior or prove that every synthetic case reproduces a Production attack.

## Revised interpretation of the earlier audit

1. The earlier statement that the RPC definitions had not been located was incomplete across branches. They are present in the separate SECURITY mission branch under the migration paths above.
2. The implicit tenant choice in `getTenantForUser` on the PR #26 reference remains a confirmed application-context ambiguity.
3. The SECURITY branch's RPCs independently bind writes to the authenticated user, session owner, session tenant membership, and classification/version constraints.
4. The TypeScript Product Master listing still accepts a node ID independently and does not visibly bind it to a selected session tenant. Whether this is a data-boundary issue depends on the authoritative Product Master RLS and whether those records are intentionally shared. No disclosure is established.
5. No cross-tenant data disclosure, RLS bypass, unauthorized RPC execution, or exploitable Production vulnerability is confirmed by this source review.

## Remaining verification

- Compare the Product Master RLS policy and intended global-versus-tenant ownership contract before changing the listing query.
- Confirm whether the multi-tenant active-context decision is an explicit product requirement.
- Keep the SECURITY migrations and race tests isolated until their diffs are compared with the other mission branches and all required CI is complete.
- Do not cherry-pick or merge these changes into PR #26 as part of this audit.

## Validation

- Read-only source review of the named files on the SECURITY mission branch.
- No local PostgreSQL run in this execution.
- No Production data, migration, grants, policies, secrets, deployment, PR merge, force-push, or branch protection was touched.
