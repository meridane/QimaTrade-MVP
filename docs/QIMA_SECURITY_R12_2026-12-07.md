# SECURITY — RLS audit gate (2026-12-07 06:30 KST)

## Baseline
- Repository: meridane/QimaTrade-MVP
- Reference commit used to create this isolated branch: 61002cb21aaa738a7f018794ab84bff41a2c6eb2
- PR #26 remains OPEN, DRAFT, not merged, mergeable=true; head branch fix/create-offer-status-contract, base main.
- Canonical register read from that branch: blob 62402d582cf9f60b229b5214745d62507448fed7.

## Evidence
The canonical register's initial Supabase audit reports 31 historical public tables with RLS enabled and no policies, and 16 auth objects without policies in that audit snapshot. It also records 102 historical/MVP public tables. These are historical observations, not a current catalog snapshot.

The register explicitly requires table-by-table analysis and warns against applying a global policy. No current Supabase catalog query was available in this run. GitHub code search for RLS/GRANT migration patterns returned no matches, so no additional migration claim is made.

## Risk classification
- Confirmed: the repository register contains a historical observation requiring revalidation.
- Not confirmed: current effective table privileges, current policy inventory, exposure to anon/authenticated, or exploitability.
- No vulnerability is declared from the historical snapshot alone.

## Next safe action
Obtain read-only catalog output from an authorized non-production Supabase staging connection:
- pg_class/pg_namespace relrowsecurity and relforcerowsecurity for public tables;
- pg_policies;
- information_schema.role_table_grants / has_table_privilege for anon and authenticated;
- view definitions and SECURITY DEFINER routines referencing the tables.
Classify each table by current application use before proposing any change.

## Safety
No Supabase connection, data, migration, secret, grant, policy, or persistent configuration was changed. Documentation only. No tests run; GitHub code search returned no matching excerpts.
