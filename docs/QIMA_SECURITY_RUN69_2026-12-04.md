# QIMA SECURITY RUN69 — Decision Tree session deletion boundary

Date: 2026-12-04

## Scope

Read-only review of the SECURITY branch fixture and application service. No application code, migrations, grants, policies, or database rows were changed.

## Evidence inspected

- `supabase/fixtures/qima_dt_tenant_rls_visibility.sql` (blob `c3bf6ce66d63135288307fc2f6c56839fa588bf9`)
- `lib/decision-tree/server.ts` (blob `649cdb02028aa1bbd1c81def5d2da623feaa18e4`)

## Exact fixture sequence

The fixture runs in a fresh disposable database inside one transaction and ends with `ROLLBACK`.

1. It first asserts the modeled authenticated role has no direct INSERT/UPDATE/DELETE on `dt_observations` and `dt_transitions`.
2. It temporarily grants those three privileges only to isolate and exercise the underlying RLS write policies; these temporary grants are inside the rolled-back fixture.
3. It tests tenant visibility and write-policy behavior using synthetic users and tenants.
4. It explicitly revokes the temporary runtime-history DML grants.
5. As tenant A's authenticated user, it deletes that user's own `dt_sessions` row.
6. It verifies the linked observation and transition rows are gone.
7. It repeats the owner-delete/cascade characterization for tenant B.
8. The outer transaction rolls back all synthetic rows and temporary privilege changes.

The fixture therefore demonstrates a specific distinction: direct runtime-history DML can be revoked while a permitted parent-row DELETE still causes FK cascade effects. The fixture's assertions characterize the tested schema/role model; they do not establish the deployed Production grants, policies, FK definitions, or actual data-retention requirements.

## Application-path observation

In `lib/decision-tree/server.ts`, `createDecisionSession` inserts into `dt_sessions` directly through the authenticated Supabase client. `loadSession` scopes the session lookup by both session ID and authenticated user ID before loading observations. `submitAnswer` and `selectProductMaster` use RPCs for their state-changing operations.

This code review does not establish that direct DELETE is reachable from a user-facing application route. The fixture demonstrates database capability under its modeled grants, not an exposed HTTP endpoint.

## Assessment

- **Confirmed in disposable fixture:** an authenticated owner can delete its own session under the fixture's modeled default DML grants; FK cascade removes related observation and transition history despite direct history-table DML revokes.
- **Not established:** Production exposure, a user-facing delete route, unintended data loss, violation of a retention requirement, or an exploitable vulnerability.
- **Decision needed before remediation:** whether session deletion is an intended user capability and whether runtime history must be retained/auditable after session closure.

## Safe next checks

1. Trace the authoritative migrations that create the three foreign keys and their `ON DELETE` actions.
2. Trace all application routes/actions that can issue DELETE against `dt_sessions`; distinguish reachable user actions from fixture-only SQL capability.
3. Compare the resulting schema and grants only in disposable PostgreSQL fixtures.
4. If product policy requires retention, propose a separate reviewed change; do not silently change FK behavior or RLS.

No Supabase Production data, schema, migrations, secrets, grants, or persistent RLS policies were accessed or modified. No deployment or PR merge was performed.
