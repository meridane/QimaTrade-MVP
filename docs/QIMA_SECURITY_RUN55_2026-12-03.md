# QIMA SECURITY Run55 — Decision Tree session write boundary

Date: 2026-12-03 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Branch: `work/qima-security-error-boundary-20261127-0441`  
PR: [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)

## Provenance and CI state

- PR #26 remains OPEN / DRAFT / not merged / mergeable=true at `61002cb21aaa738a7f018794ab84bff41a2c6eb2`, base `main`, 2,570 commits ahead / 0 behind, 312 files.
- Canonical `docs/QIMA_V1_FUNCTION_REGISTER.md` was read from PR #26: blob `62402d582cf9f60b229b5214745d62507448fed7`, 15,930 lines / 2,979,982 characters.
- SECURITY PR #27 code/test HEAD `b2059176d8b6af4912e5aa35962018b07293d9f6) is validated by [QIMA CI #2520](https://github.com/meridane/QimaTrade-MVP/actions/runs/46939947092): SUCCESS, 487/487 Playwright, TypeScript, npm audit, build, PostgreSQL 16 and 17.6 SUCCESS. Both PostgreSQL logs explicitly report the eight-function / seven-SECURITY-DEFINER ACL fixture PASS.
- CodeQL #2441: SUCCESS. Vercel for that code/test HEAD: SUCCESS.
- This journal is an additional source-level characterization; it does not alter the validated fixture or migrations.

## Source facts

### Direct grants

Migration `supabase/migrations/20260829102000_grant_authenticated_v1_decision_tree_access.sql` grants authenticated:

```sql
grant insert, update, delete
on public.dt_sessions, public.dt_observations,
   public.dt_transitions, public.product_requests
to authenticated;
```

The later Security Gate revokes direct INSERT/UPDATE/DELETE on `dt_observations` and `dt_transitions`, but the source does not revoke the same table-level DML from `dt_sessions`.

### Session RLS

The current policy replacement `supabase/migrations/20261202003800_enforce_dt_session_tree_reference_consistency.sql` defines `dt_sessions_all` as `FOR ALL TO authenticated`.

Its USING condition binds the row to:
- `dt_has_tenant_access(tenant_id)`
- `user_id = auth.uid()`

Its WITH CHECK additionally requires the selected tree version, tree tenant, and current node references to be coherent.

It does not encode a column-level or state-transition rule for `status` or `revision`.

### Existing disposable characterization

`supabase/fixtures/qima_dt_tenant_rls_visibility.sql` first verifies that authenticated has no direct DML on observations/transitions, then temporarily grants those privileges inside the rolled-back fixture to characterize RLS separately.

While running as the synthetic authenticated session owner, the fixture asserts:
- Updating the owner's session revision affects one row.
- Updating the owner's session status to `completed` affects one row and emits the characterization notice that this can happen without `dt_submit_answer`.
- Cross-tenant session updates affect zero rows.
- Reassigning tenant/user or moving current_node_id to a foreign tenant or a different tree version is rejected by WITH CHECK.
- Updating a same-tenant/session transition is allowed only while the fixture temporarily widens the explicitly revoked history DML ACL; cross-tenant and cross-session updates are rejected.
- After history DML is revoked again, deleting an owner-scoped session cascades to its observations and transitions despite those direct history-table revokes.

The fixture ends with ROLLBACK. These are synthetic PostgreSQL observations, not a query of Supabase Production.

## Risk classification

**Confirmed in source and the disposable fixture:** the modeled authenticated owner can directly update their own session status/revision and can delete their own session; session deletion cascades to runtime history. The RLS boundary is tenant/user scoped, but it is not a state-machine boundary for the session row.

**Not established:** whether this behavior is exposed in the currently paused/inactive Supabase Production project, whether clients can reach these table grants in the live schema, or whether direct status changes/deletion violate the intended product contract. No Production vulnerability is declared.

## Design dependency

The RPC `dt_select_product_master` is intentionally SECURITY INVOKER and updates `dt_sessions.selected_product_master_id`, `status`, and `updated_at`. `dt_submit_answer` is SECURITY DEFINER and performs its own locking, membership revalidation, revision checks, and transition creation.

Therefore simply revoking all authenticated UPDATE on `dt_sessions` would break the current invoker RPC unless its execution model or grants change. Narrow column grants alone would still allow direct updates to the status column if it remains granted. The intended state-transition and session-retention contract must be decided before changing grants, RLS, triggers, or function security mode.

## Options for a later reviewed change

1. If direct owner edits and deletion are intended, document that session history is disposable and cascade deletion is the supported retention behavior.
2. If only RPC-mediated transitions are intended, redesign the invoker RPC/grant boundary or add a narrowly scoped server-enforced transition guard; preserve tenant membership locking and test the concurrent revocation cases.
3. If history must survive session removal, use a reviewed archive/soft-delete or independent retention design rather than relying on the current cascading foreign keys.

No option is selected in this run. No migration or policy change is proposed as ready to apply.

## Safety

- No data, migration, grant, role, membership, secret, RLS policy, or persistent configuration in Supabase Production was changed or queried.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
- The synthetic fixture is characterization evidence only.
- The next step is to obtain the intended session state-transition and history-retention contract, then add/adjust disposable tests before proposing any branch-local schema change.
