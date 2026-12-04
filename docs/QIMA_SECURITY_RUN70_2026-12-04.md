# QIMA SECURITY RUN70 — Decision Tree session foreign keys and reachable routes

Date: 2026-12-04

## Scope

Read-only review of the original Decision Tree schema migration and the current application route tree on the SECURITY branch. This is a repository-code characterization only. No application code, migration, grant, policy, database row, or production resource was changed.

## Authoritative schema evidence

Migration: `supabase/migrations/20260829090000_create_decision_tree_v1.sql`

The initial schema declares:

- `dt_sessions.tenant_id -> dt_tenants.id ON DELETE CASCADE`
- `dt_sessions.tree_version_id -> dt_tree_versions.id ON DELETE RESTRICT`
- `dt_sessions.user_id -> auth.users.id ON DELETE RESTRICT`
- `dt_sessions.current_node_id -> dt_nodes.id ON DELETE RESTRICT`
- `dt_observations.session_id -> dt_sessions.id ON DELETE CASCADE`
- `dt_transitions.session_id -> dt_sessions.id ON DELETE CASCADE`
- `dt_transitions.observation_id -> dt_observations.id ON DELETE CASCADE`

The initial migration also creates `dt_sessions_all` for authenticated users, scoped by tenant access and `user_id = auth.uid()`. The later migration `20261202003800_enforce_dt_session_tree_reference_consistency.sql` replaces that policy to add tree/version/node consistency checks; it does not change the DELETE action or introduce soft-delete behavior.

## Reachable application route evidence

The complete `app/api/decision-tree/session` directory on this branch contains only `route.ts`. That route exports `POST` only: it authenticates the user, requires a tenant membership, loads the published tree, and creates a session. It exports no `DELETE`, `PATCH`, or `PUT` handler.

The Decision Tree page's “Restart” action calls this same endpoint with `POST` to create a fresh session. It does not issue a delete request for the previous session.

The inspected answer and select-product routes also expose POST handlers for their respective RPC-backed operations. No user-facing session-delete route was found in the complete Decision Tree route directory.

## Assessment

- **Confirmed in repository schema:** deleting a session cascades to its observations and transitions; deleting a tenant cascades to sessions; deleting a referenced tree version, user, or current node is restricted by the corresponding session foreign key.
- **Confirmed in inspected application surface:** the Decision Tree session endpoint creates sessions only; the page's restart action creates a new session and does not delete the old one.
- **Not established:** whether another non-Decision-Tree administrative surface can delete sessions, whether the deployed Production schema matches this branch, whether abandoned-session retention is a product requirement, or whether old sessions are cleaned up by an external process.
- **No vulnerability confirmed:** the cascade is an explicit schema behavior. The inspected user-facing Decision Tree route does not expose session deletion.

## Safe next checks

1. Search all application server actions and administrative routes for generic table deletes against `dt_sessions`, not only the Decision Tree route directory.
2. Inspect any scheduled cleanup/retention jobs and document their scope before assessing whether old sessions accumulate.
3. Obtain product policy for abandoned-session retention before proposing soft deletion, archival, or a cleanup RPC.
4. Keep any additional deletion/cascade tests inside disposable PostgreSQL fixtures with rollback.

No Supabase Production data, schema, migrations, secrets, grants, or persistent RLS policies were accessed or modified. No Production deployment, PR merge, force-push, or branch-protection change was performed.
