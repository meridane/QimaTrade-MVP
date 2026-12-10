# RUN22 — QIMA project availability boundary (2026-12-11)

## Read-only status verification

The connected Supabase project inventory and a direct project-details read both returned:

- Project name: `QIMA`
- Project ref: `yyulzlnrfcbaxovzjbnh`
- Region: `ap-southeast-1`
- PostgreSQL engine: 17
- Project status: `INACTIVE`
- Project creation date: 2026-08-11

The two independent read-only responses agree. No database query was attempted because the project is inactive.

## Register reconciliation

The canonical register at PR HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2` has a verification header dated 2026-11-24 that describes QIMA as `ACTIVE_HEALTHY`. That historical status conflicts with the current connected-project status observed on 2026-12-11.

This report does not infer when or why the project became inactive. The register's older status should be treated as historical, not as a current availability guarantee.

## Security and operational boundary

- No project resume, restore, reset, branch creation, migration, SQL execution, or data access was attempted.
- No secrets, grants, RLS policies, or database configuration were read or changed.
- No alternate project (including QES-STAGING) was substituted for QIMA.
- No vulnerability is inferred from project inactivity.

## Consequences

Read-only verification of live QIMA RPC grants, RLS policies, table definitions, and idempotency constraints is blocked until the QIMA project is active and authorized access is available. Continue source-level review and isolated local/CI fixture analysis in the meantime.

## Evidence

- Supabase `list_projects`: QIMA returned `INACTIVE`.
- Supabase `get_project` for `yyulzlnrfcbaxovzjbnh`: independently returned `INACTIVE`.
- GitHub canonical register: blob `62402d582cf9f60b229b5214745d62507448fed7`, verification header dated 2026-11-24.
