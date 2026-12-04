# QIMA SECURITY — Run56 (2026-12-03)

## Scope

Focused review of the Decision Tree membership-lock helper and its existing disposable regression coverage. The goal was to identify a non-duplicative authorization test before changing the SECURITY branch.

- Repository: `meridane/QimaTrade-MVP`
- Branch: `work/qima-security-error-boundary-20261127-0441`
- PR #27: OPEN / DRAFT / not merged / mergeable=true at the initial read.
- PR #27 documentation HEAD: `5aa55eb25ab5af5a448287076bc9bd0de7fe6b0f`.
- Validated code/test parent: `b2059176d8b6af4912e5aa35962018b07293d9f6`.
- PR #26 source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Source review

Reviewed:

- `supabase/migrations/20261202180000_revalidate_dt_select_product_master_membership.sql`
- `supabase/fixtures/qima_dt_select_product_master_acl_assertions.sql`
- `supabase/fixtures/qima_dt_select_product_master_behavior.sql`
- `tests/sql/test-dt-select-product-master-membership-revocation-race.sh`
- `scripts/test-qima-security-fixture.sh`

The migration defines `dt_lock_tenant_membership(uuid, uuid)` as a narrowly scoped VOLATILE SECURITY DEFINER helper. It pins `search_path=public`, rejects a null JWT subject or a `p_user_id` different from `auth.uid()`, and holds the caller's membership row with `FOR KEY SHARE`. The caller RPC remains SECURITY INVOKER.

## Existing negative and positive behavior coverage

The disposable behavior fixture already executes the helper as `authenticated` and verifies:

1. A user ID different from `auth.uid()` returns false.
2. The authenticated caller's existing tenant membership returns true.
3. An empty JWT subject returns false.
4. A same-tenant member cannot select another user's session.
5. A mismatched `p_user_id`, missing/inactive product, and wrong classification are rejected.
6. Rejected RPC calls leave the session active and without a selected product.

The separate two-connection race script verifies revocation while the RPC is waiting for the session lock fails closed without changing session state, and that a successful RPC retains the membership lock until transaction commit. The runner invokes the migration, ACL assertions, behavior fixture, and race script against disposable PostgreSQL 16 and 17.6 containers.

## ACL versus behavior distinction

The ACL assertion fixture separately checks SECURITY INVOKER/DEFINER mode, trusted helper ownership, owner-role membership, VOLATILE, pinned search path, source binding to `auth.uid()` and `FOR KEY SHARE`, and authenticated-only EXECUTE (no anon/PUBLIC EXECUTE).

These catalog/source assertions do not replace the behavior fixture. Conversely, the synthetic behavior fixture does not establish live Supabase grants or prove a Production vulnerability.

## Validation evidence

QIMA CI [#2520](https://github.com/meridane/QimaTrade-MVP/actions/runs/46939947092) on validated code/test parent `b2059176`: SUCCESS. Its PostgreSQL 16 and 17.6 jobs both report the eight-function ACL fixture PASS (seven SECURITY DEFINER membership checks); Verify and CodeQL [#2441](https://github.com/meridane/QimaTrade-MVP/actions/runs/46939947037) also report SUCCESS.

PR #27's current documentation HEAD `5aa55eb2` has no workflow run returned for that exact SHA. Therefore the CI evidence above is attributed only to the validated code/test parent, not to this new documentation commit.

No new test was added: the direct helper mismatch/absent-subject cases and the revocation race are already covered by the existing behavior and race fixtures. Adding another equivalent test would be redundant.

## Remaining decision and safety boundary

The separate product decision remains unresolved: whether a session owner may directly change status/revision or delete a session, and whether observation/transition history must survive deletion. The current SECURITY characterization must not be converted into a grant/RLS change until that state-transition and retention contract is approved.

- No Supabase Production data, schema, migration, grant, role, membership, secret, RLS policy, or persistent configuration was queried or changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
- All behavioral evidence is from source review and disposable fixtures only.
