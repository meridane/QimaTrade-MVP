# QimaTrade SECURITY — Run19 (2026-11-30)

## Scope

Extend the existing disposable PostgreSQL ACL regression so it proves both sides of the CREATE_OFFER wrapper boundary:
1. authenticated clients can execute the supported SECURITY DEFINER wrapper;
2. anon/PUBLIC cannot execute the wrapper;
3. client roles cannot bypass the wrapper by directly executing the low-level `create_offer_v1` function;
4. only the trusted wrapper owner retains low-level EXECUTE, and that owner is not reachable through role membership from anon/authenticated.

## Change

- Code commit: `f6842effa1f78b5a086c166cee8cec7093407783`.
- File: `tests/sql/test-create-offer-wrapper-execute-privileges.sql`.
- Added exact low-level function signature lookup.
- Asserted the wrapper remains SECURITY DEFINER.
- Asserted its owner is not a member reachable from anon/authenticated.
- Asserted the trusted owner retains low-level EXECUTE.
- Asserted authenticated, anon, and PUBLIC do not retain low-level EXECUTE.
- Existing wrapper ACL assertions remain intact.
- No migration or application code was changed.

## Validation status

- Commit was published on `work/qima-security-error-boundary-20261127-0441`.
- At the first post-push check, GitHub Actions runs/check-runs had not yet been published; Vercel Preview was PENDING.
- No PostgreSQL result is claimed for this new assertion until the disposable integration jobs complete.

## Risk interpretation

The test checks ACL state in the isolated CI database after branch migrations. It does not prove the same ACL is deployed in Supabase Production and does not establish a production exploit.

## Isolation and safety

- SECURITY branch only; no other mission branch or PR #26 changed.
- No Supabase Production data/schema, migration deployment, secret, grant, RLS policy, or persistent configuration was modified.
- No Production deployment, merge, force-push, or branch-protection change.

## Next

1. Confirm the CREATE_OFFER PostgreSQL integration job executes this fixture successfully on PostgreSQL 16 and 17.6.
2. Inspect the resulting ACL assertions and CodeQL.
3. Record final status after the complete workflow closes.


## Post-push status update

- QIMA CI [#2373](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293009) is **IN PROGRESS** on code commit `f6842effa1f78b5a086c166cee8cec7093407783`.
- CodeQL [#2295](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293008) is **SUCCESS**.
- PostgreSQL 16 and 17.6 jobs have started the isolated CREATE_OFFER integration/concurrency suite; no failure is reported at this checkpoint.
- Verify has completed TypeScript, dependency audit, and production build successfully and is running Chromium/Playwright.
- The new low-level ACL assertions have not yet been reported by the completed PostgreSQL jobs. No PASS is claimed for them until the jobs finish.


## Additional check update

- CodeQL [#2295](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293008) completed **SUCCESS**.
- QIMA CI [#2373](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293009) remains **IN PROGRESS**. Verify has completed the production build and is running the isolated security fixture; PostgreSQL 16/17.6 are in the full CREATE_OFFER integration/runner-permission checks. No unexpected failed step is reported in the main jobs at this read.
- The Vercel status for code commit `f6842eff` is **FAILURE / Canceled from the Vercel Dashboard**. This is a Preview-provider cancellation, not a GitHub Actions or application-test failure. No Production deployment was attempted.


## Final validation closeout — QIMA CI #2382 (2026-11-30 14:48 KST)

- Current SECURITY branch head before this documentation closeout: `35a9f2046444cf35ad6aedbdabf916485c306ee8`; code change: `f6842effa1f78b5a086c166cee8cec7093407783`.
- QIMA CI [#2382](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354553837) completed **SUCCESS**. Verify reports **470 Playwright tests passed (36.3s)**; dependency audit, TypeScript, production build, Chromium, and the isolated QIMA security fixture succeeded.
- Disposable PostgreSQL 16 job **SUCCESS**. Its log contains the exact assertion: `PASS: CREATE_OFFER wrapper is authenticated-only and low-level EXECUTE is restricted to its trusted owner`, followed by `ROLLBACK`.
- Disposable PostgreSQL 17.6 job **SUCCESS** and contains the same exact assertion followed by `ROLLBACK`.
- PostgreSQL 16 completed the explicit RPC EXECUTE ACL regression; PostgreSQL 17.6 completed the wrapper-owner/membership and seven-function EXECUTE ACL regressions.
- CodeQL [#2304](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354553889) completed **SUCCESS**.
- Vercel Preview reports **FAILURE** with the provider target `upgradeToPro=build-rate-limit`. This is a Preview quota limitation, not a GitHub Actions, TypeScript, build, or Playwright failure.
- Prepared-transaction setup/cleanup harness jobs have intentional failure conclusions; their independent assertion jobs succeeded. The skipped harness is expected and its assertion succeeded.
- Risk interpretation: the direct-call ACL boundary is verified only in disposable PostgreSQL 16/17.6 after branch migrations. This does not prove the same ACL is deployed in Supabase Production or establish a Production exploit.
- No Production data/schema, Supabase migration deployment, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was performed.

## Next

- Keep the ACL fixture as the regression guard. Revisit only if a distinct RPC boundary or authorized live-environment evidence becomes available.
