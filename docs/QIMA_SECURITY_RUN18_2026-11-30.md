# QIMA SECURITY Run 18 — 2026-11-30

## Scope

This checkpoint follows PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. Work remains isolated on `work/qima-security-error-boundary-20261127-0441`; no changes were made to PR #26.

## Finding and change

Review of `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql` found that it explicitly granted EXECUTE on the SECURITY DEFINER wrapper to `authenticated`, but did not revoke PostgreSQL's default PUBLIC EXECUTE or a possible direct `anon` grant at the point where the wrapper was introduced.

A later migration, `20261110070000_harden_public_rpc_execute_acl.sql`, already applies the centralized PUBLIC/anon revocation to this wrapper and has a seven-function disposable ACL regression. The change in this run is defense-in-depth at the earlier CREATE_OFFER migration boundary, not a claim that Production was exploitable.

The migration now revokes EXECUTE from PUBLIC and anon before granting it to authenticated. Any separate explicit service_role grant is not targeted.

Added `tests/sql/test-create-offer-wrapper-execute-privileges.sql`, which checks in disposable `qima_test` that:
- authenticated retains EXECUTE;
- anon has no effective EXECUTE;
- PUBLIC has no EXECUTE ACL entry.

The CREATE_OFFER integration runner invokes this fixture after the wrapper ACL migration. No Production database, data, secret, grant, policy, or migration application was touched.

## Commit and validation

Code commit: `936c2dc8a528d2bea14491f87fc8f30777c7b346`.

- QIMA CI #2368: https://github.com/meridane/QimaTrade-MVP/actions/runs/46328087408
- CodeQL: https://github.com/meridane/QimaTrade-MVP/actions/runs/46328087398 — SUCCESS.
- TypeScript, dependency audit, production build, browser smoke tests, and isolated QIMA security fixture — SUCCESS.
- The CREATE_OFFER integration/concurrency step, including the new ACL fixture, — SUCCESS on PostgreSQL 16 and 17.6.
- Full runner write-privilege characterization on PostgreSQL 16 and 17.6 remains IN PROGRESS; the later explicit seven-function EXECUTE ACL step remains pending.
- Prepared-transaction expected-failure harnesses reported their injected failures; their blocking assertion jobs passed. The skipped harness was skipped as expected and its assertion passed.
- Vercel Preview status: SUCCESS.

Overall QIMA CI #2368 is not yet complete. No overall SUCCESS is claimed.

## Limitations

Supabase project `yyulzlnrfcbaxovzjbnh` is INACTIVE. Live Production ACLs and RLS remain unverified. The migration change is branch-only and has not been applied to Production.

## Next

Wait for PostgreSQL 16/17.6 runner-privilege characterization and the explicit EXECUTE ACL regression step to finish. Then record the final CI outcome.

## Final CI closeout — 2026-11-30 10:18 KST

The previously pending run is now complete:

- QIMA CI [#2368](https://github.com/meridane/QimaTrade-MVP/actions/runs/46328087408), code HEAD `936c2dc8a528d2bea14491f87fc8f30777c7b346`: **SUCCESS**.
- Verify job `141551400320`: **470 Playwright passed (37.2s)**; dependency audit, TypeScript, Next.js build, browser tests, and isolated QIMA security fixture all succeeded.
- PostgreSQL 16 integration job `141551400247`: **SUCCESS**.
- PostgreSQL 17.6 compatibility job `141551400138`: **SUCCESS**.
- Both PostgreSQL jobs completed the CREATE_OFFER integration/concurrency suite, wrapper-owner and membership regressions, and seven-function EXECUTE ACL regression.
- CodeQL [#2290](https://github.com/meridane/QimaTrade-MVP/actions/runs/46328087398): **SUCCESS**.
- Vercel Preview for the code HEAD: **SUCCESS**.

The expected-failure prepared-transaction harness jobs report their injected failures by design; the separate assertion jobs succeeded. The expected skipped harness was skipped and its assertion succeeded. No unexpected failing job remains.

The earlier statement in this Run18 note that the runner-privilege characterization and seven-function ACL step were still in progress is superseded by this final result. No Production ACL/RLS state is inferred from disposable PostgreSQL evidence. The branch-only migration has not been applied to Production.
