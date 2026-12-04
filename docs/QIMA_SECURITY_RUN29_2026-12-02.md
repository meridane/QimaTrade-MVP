# QIMA SECURITY — Run 29 (2026-12-02)

## Scope

Close the cross-tenant session-reference finding without changing the separate product decision about direct session state writes.

- Branch: `work/qima-security-error-boundary-20261127-0441`
- Prior HEAD: `d22fec7c071e387a937c0e70cdcd45c760b296e1`
- Migration commit: `ebfc6428e141015321f3c45b68463c0967481349`
- Fixture commit: `db05f9a24086460f8a797f8de2555ea47f34ecf9`
- Migration: `supabase/migrations/20261202003800_enforce_dt_session_tree_reference_consistency.sql`
- Fixture: `supabase/fixtures/qima_dt_tenant_rls_visibility.sql`

## Change

The new additive migration replaces only the `dt_sessions_all` policy definition. Its existing tenant-membership and owner checks are preserved. The `WITH CHECK` clause now additionally requires:

1. the selected `tree_version_id` to resolve to a tree owned by the session tenant;
2. the `current_node_id` to belong to that exact tree version.

The migration does not rewrite rows and does not change grants. It is branch-local and has not been applied to Supabase Production.

The disposable two-tenant fixture was updated for both synthetic users:
- cross-tenant `current_node_id` UPDATE must now be rejected;
- INSERT using another tenant's tree version/node must be rejected;
- INSERT using the actor's own version but another version's node must be rejected.

The existing characterization that a same-tenant owner can update `status` directly remains intentionally unchanged. That is a separate RPC-only contract decision and is not silently altered by this migration.

## Validation status at publication

- Static review of the migration and fixture: completed.
- QIMA CI / PostgreSQL 16 and 17.6: awaiting the new branch run.
- CodeQL: awaiting the new branch run.
- No local PostgreSQL execution was available in this pass; no SQL pass is claimed before CI.
- Previous baseline: QIMA CI #2437 and CodeQL #2359 passed before this new migration.

## Safety

No Supabase Production data/schema, migration application, secret, grant, persistent RLS policy, or configuration was changed. The policy replacement exists only as an unapplied migration on this draft SECURITY branch. No Production deployment, PR merge, force-push, or protection-rule change was performed.

## Next step

Run the new disposable fixture on PostgreSQL 16 and 17.6. If the RLS subqueries or policy replacement fail, correct the branch-only migration and re-run. If they pass, separately request the decision on whether direct UPDATE/DELETE of `dt_sessions` should be revoked in favor of RPC-only state transitions.


## Runner wiring follow-up — 2026-12-02

The disposable runner was updated so the new migration is applied in **both** canonical Decision Tree test databases, not only the two-tenant RLS database:

- `qima_dt_submit_test`: apply the migration after `20261201170000_revalidate_dt_submit_answer_membership.sql`.
- `qima_dt_rls_test`: apply the same migration before `qima_dt_tenant_rls_visibility.sql`.

This keeps both disposable databases on the same Decision Tree migration sequence. The runner change is in commits `ee750e0399151cb2bd96a41f0e9f3718fee20aa5` and `d25bd50e509d245c718ac177be038fbcbbe167a2`.

At this checkpoint, QIMA CI #2447 is PENDING and CodeQL #2369 is IN PROGRESS. The earlier QIMA CI #2445 was cancelled before jobs were published when the runner update superseded its HEAD; no test result is attributed to #2445. Vercel reports the provider build-rate-limit failure, separate from GitHub Actions.

No new migration has been applied to Production.


## Same-tenant alternate-version coverage — 2026-12-02

A review of the first cross-reference fixture found that its "node outside selected version" cases used a node from the other tenant. Those cases proved tenant isolation but did not independently prove the exact-version predicate, because the tenant predicate could reject them first.

The disposable fixture now creates a second published version under each tenant's existing tree, with one node belonging only to that second version. For each authenticated user it first verifies that this alternate-version node is visible within the same tenant, then asserts:

- UPDATE of the owned session to a node from the other tenant is rejected;
- UPDATE to a node from another version in the same tenant is rejected;
- INSERT using the user's own tenant/version and a node from the other version in that same tenant is rejected;
- the existing INSERT using the other tenant's version/node remains separately covered.

This isolates the exact `node.tree_version_id = session.tree_version_id` condition rather than relying on cross-tenant denial alone.

- Fixture path: `supabase/fixtures/qima_dt_tenant_rls_visibility.sql`
- Fixture blob before change: `a82448b227ccf3182ebcbf888482fcc9420eb0b0`
- Fixture commit: `512854ef7a42198ee2093063af9abc385e02c24d`
- Validation: pending fresh QIMA CI on the updated SECURITY branch; no PostgreSQL pass is claimed before that run.
- All rows, JWT claims, and grants remain synthetic and inside the disposable fixture transaction ending in ROLLBACK.
- No Supabase Production data/schema, migration application, secret, grant, persistent policy, deployment, merge, force-push, or protection rule was changed.


## Same-tenant version fixture count correction — 2026-12-02

The first CI execution after adding a second published version per tenant failed in the earlier read-visibility assertions: the fixture still expected one tree version and two nodes per tenant. The new synthetic setup correctly exposes two versions and three nodes per tenant under the tenant-scoped SELECT policy.

- Failing run: QIMA CI #2449, Verify job `142826169410`.
- Exact assertion: `tenant A can see 2 tree versions, expected 1`; the fixture stopped before reaching the new same-tenant mismatch assertions.
- This was a fixture expectation error, not a migration or application failure.
- Corrected both tenants' expected counts to 2 tree versions and 3 nodes.
- Corrected fixture commit: `1b17db727799cc113eb368d3397e3100fdd9e0f1`.
- PostgreSQL 16 and 17.6 jobs from #2449 were still running at correction time; no result from them is attributed to the corrected fixture.
- Fresh validation is required. No PostgreSQL pass is claimed for the corrected same-tenant test yet.
- All data remains synthetic in the disposable fixture transaction. No Supabase Production changes were made.


## Session-delete cascade characterization — 2026-12-02

A further read-only schema review found that both `dt_observations.session_id` and `dt_transitions.session_id` reference `dt_sessions(id)` with `ON DELETE CASCADE`. The current `dt_sessions_all` policy is `FOR ALL`, and the modeled default grants include DELETE on sessions. The security-gate migration revokes direct DML on observations/transitions, but referential-action triggers may still cascade when an owner deletes a session.

The disposable fixture now checks this explicitly for both synthetic users:
1. restore the explicit INSERT/UPDATE/DELETE revokes on `dt_observations` and `dt_transitions` after the separate RLS policy tests;
2. DELETE the authenticated owner's own session under the modeled session grant and `dt_sessions_all` policy;
3. reset to the fixture owner and inspect the physical observation/transition rows to determine whether the FK cascade removed them;
4. repeat for tenant B.

This is a characterization test, not a claim that Production history can be deleted. It runs inside the outer transaction and ends with ROLLBACK. The result is pending fresh CI.

- Fixture commit: `c12e4d0ce389ce343fcec7ecd44c829c7b4bebb5`
- The expected behavior is deliberately asserted as a characterization of the current disposable schema; if it does not occur, the test will fail rather than infer a cascade.
- No Production grants, policies, rows, migrations, secrets, or deployments were changed.


The cascade characterization restores the fixture owner role before issuing the REVOKE that reinstates the migration's explicit history-table ACLs. This avoids attempting a privilege-management statement as the authenticated test role. The correction is in commit `afd1529295d118835173d4614ab2e8c612bf212f`; the fresh CI must validate the complete fixture.


## Latest validation checkpoint — 2026-12-02

The run associated with the first same-tenant alternate-version fixture, QIMA CI [#2449](https://github.com/meridane/QimaTrade-MVP/actions/runs/46698793017), failed in the Verify fixture before reaching the new same-tenant assertions. Exact failure: the tenant A visibility assertion still expected one tree version after the fixture added a second version. The expected counts were corrected for both tenants (2 versions, 3 nodes). The independent CREATE_OFFER PostgreSQL 16/17.6 jobs from #2449 were still running at the next poll; no result is claimed for the corrected fixture from that run.

The current SECURITY HEAD is `31a8ab7dad11028436dbd10a1d8f6a66852efc3e`. Its fresh runs are:
- QIMA CI [#2456](https://github.com/meridane/QimaTrade-MVP/actions/runs/46699938614): PENDING, no jobs published at the last check.
- CodeQL [#2378](https://github.com/meridane/QimaTrade-MVP/actions/runs/46699938388): IN PROGRESS.
- Vercel: FAILURE with the provider's build-rate-limit response; this is not evidence of an application build error.

The fixture now additionally characterizes owner DELETE of `dt_sessions` after restoring the explicit direct-DML revokes on `dt_observations` and `dt_transitions`, then checks physical child rows as the disposable fixture owner. This test is not yet executed by CI and is not a Production finding.
