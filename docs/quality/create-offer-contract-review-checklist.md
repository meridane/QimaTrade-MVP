# CREATE_OFFER schema and contract review checklist

This checklist separates source-level observations from authoritative database facts.

- [ ] Verify unique constraint/index for idempotency scope (tenant + key).
- [ ] Verify whether published action definitions are unique for
      (action_key, version), and how status transitions are enforced.
- [ ] Verify RPC argument order against the TypeScript caller and SQL signature.
- [ ] Verify all JSON response branches against the public route allowlist.
- [ ] Verify error paths do not expose PostgREST details/hint or internal SQL.
- [ ] Verify SECURITY DEFINER routines have a fixed safe search_path and minimal
      EXECUTE grants.
- [ ] Verify views/materialized views do not bypass intended tenant isolation.
- [ ] Verify generated database types correspond to the migration revision.
- [ ] Run typecheck, targeted SQL contract tests, Playwright, and CI on the exact
      candidate code commit before proposing any application refactor.

## Evidence rules
A fixture's constraints do not establish Production schema constraints.
A textual shell assertion does not establish runtime behavior.
A missing static search result does not prove a function is unused.
No refactor, index, policy, grant, or business-contract change is authorized by
this checklist alone.
