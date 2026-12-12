# QIMA Security — live evidence freshness and read-only recheck gate

Date: 2026-12-12 (KST)
Repository: `meridane/QimaTrade-MVP`
PR: [#26](https://github.com/meridane/QimaTrade-MVP/pull/26)
Reference PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
Base: `main` at `0d35c13db81019867fe9929420b0a6916285fbf6`

## Scope and evidence boundary

This note reconciles repository evidence only. No Supabase connection was opened in this run, no live catalog query was executed, and no Production data, grants, policies, secrets, or migrations were changed.

The existing `docs/LIVE_SUPABASE_CREATE_OFFER_SECURITY_REVIEW.md` records read-only observations made on 2026-10-27. Those observations are historically useful but are not a current 2026-12-12 permission snapshot.

## Historical findings requiring revalidation

The 2026-10-27 review recorded:

1. `public.create_offer_v1` was executable by `authenticated` and not by `anon` at that observation time. The function was described as SECURITY DEFINER and did not independently establish that the selected tenant was eligible to answer the selected demand.
2. `public.execute_create_offer_v1` checked tenant membership and actor identity, but the review did not find a canonical tenant-to-demand eligibility relationship.
3. The deployed wrapper definition at that time differed from the proposed branch migration. The branch migration was explicitly not applied to Production.
4. A read-only inventory reported 20 SECURITY DEFINER functions in public, 17 executable by authenticated, and none of those 20 executable by anon in that particular privilege query.
5. The inspected profile lookup had a uniqueness invariant on auth_user_id; the review did not treat LIMIT 1 alone as a confirmed nondeterminism defect.

These are dated findings. Do not describe them as the current effective ACL or as a confirmed exploitable vulnerability without a fresh query and caller/authorization analysis.

## Repository-side controls inspected

- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql` explicitly revokes PUBLIC/anon and grants authenticated EXECUTE for three named RPC signatures.
- `supabase/migrations/20261110080000_harden_authenticated_helper_anon_acl.sql` applies the same intended role boundary to four helper/RPC signatures.
- `supabase/fixtures/qima_security_contract_tests.sql` exercises synthetic client-role attributes, role membership, fixture ownership, schema/table privileges, and real denied reads on a disposable fixture.
- CI #2036 reports both PostgreSQL 16 and 17.6 ACL regression jobs successful, including the seven-function EXECUTE ACL regression and the SECURITY DEFINER wrapper access regression.

These tests validate the fixture and migration contract. They do not prove that Production has those migrations applied or that its current ACLs match the branch.

## Non-blocking next gate: read-only live snapshot

When an authorized read-only Supabase connection is available, collect one timestamped snapshot without changing state:

1. For each of the seven explicitly hardened function signatures, record `pg_get_function_identity_arguments`, `prosecdef`, `proconfig`, owner, raw `proacl`, and effective `has_function_privilege` results for PUBLIC/anon/authenticated.
2. Enumerate policies for the related tables from `pg_policies`, including command, roles, USING and WITH CHECK expressions.
3. Confirm whether the two ACL migrations are present in migration history; do not infer application from repository presence.
4. Compare the deployed function definitions with the branch migrations and document drift without replaying migrations.
5. Trace legitimate application callers before recommending any privilege reduction.

Do not query or export row contents. Do not use service-role credentials for application impersonation. Do not write, revoke, grant, alter policies, or run migrations.

## Current disposition

- Confirmed current Production vulnerability: **none established by this run**.
- Historical permission observations: **documented, dated 2026-10-27; revalidation required**.
- Synthetic regression evidence: **present; PostgreSQL 16/17.6 CI passed on reference HEAD**.
- Production ACL/RLS state: **unknown in this run**.
- Business authorization rule for supplier eligibility: **requires explicit product decision; do not infer it from tenant membership alone**.

## Validation

- PR #26 metadata fetched from GitHub: OPEN, DRAFT, unmerged; head SHA `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- QIMA CI #2036: SUCCESS; both PostgreSQL jobs and the seven-function EXECUTE ACL regression completed successfully.
- CodeQL #1962: SUCCESS.
- Markdown-only evidence note; no runtime test is applicable.
- No Production access or mutation, no deployment, no PR merge, no force-push, and no protection-rule change.
