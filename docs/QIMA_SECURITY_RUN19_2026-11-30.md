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


## Open tenant-visibility dependency — 2026-11-30

This is an audit dependency to resolve, **not a confirmed vulnerability**.

- Current branch review of `app/offers/actions.ts` shows that `getOfferContext` obtains the authenticated profile and membership context, then reads `demands` by ID through the user-scoped Supabase server client. It does not add an explicit tenant predicate to that read; access therefore depends on the effective `demands` RLS policy.
- The same file's `createOffer` path also reads the demand by ID before dispatching CREATE_OFFER. The legacy `app/demands/conversation/actions.ts` path likewise relies on RLS for its demand lookup.
- The historical `docs/LIVE_SUPABASE_CREATE_OFFER_SECURITY_REVIEW.md` (read-only review dated 2026-10-27) recorded that the inspected `demands` table had no `tenant_id` column and that supplier answerability/publication semantics were unresolved. It also recorded a small then-current sample of draft/incomplete demands. These are historical observations, not a current schema or data assertion.
- The Supabase project metadata was rechecked during this run and reports `INACTIVE`; effective current RLS policies and table columns cannot be revalidated.
- Do not infer a cross-tenant exposure from the absence of an explicit predicate alone: the server client is user-scoped and RLS may enforce the intended visibility. Conversely, do not claim the boundary is proven without current policy evidence.
- Do not invent a `tenant_id` column, alter RLS, or define supplier eligibility in code. The next safe gate is an approved read-only schema/policy snapshot plus the product decision defining when a demand is answerable by a supplier.

No code, migration, data, grant, secret, or policy was changed for this note.

## Tracked migration inventory — 2026-11-30

A read-only source inventory was performed on the SECURITY branch head `266f699f0a19087b96e22943342dbd9e663950d6`.

- Reviewed all 22 tracked SQL files under `supabase/migrations/` in this branch.
- No migration in that inventory contains `CREATE POLICY ... ON public.demands`, `ALTER TABLE public.demands ENABLE ROW LEVEL SECURITY`, or a creation of `public.demands`.
- The tracked `product_requests` migration explicitly enables RLS and defines own-tenant SELECT and INSERT policies through `dt_memberships`.
- The tracked `offers` migration defines an INSERT policy requiring `provider_actor_id = current_profile_actor_id()`; that policy does not itself define demand visibility.
- The CREATE_OFFER SECURITY DEFINER function checks that `p_demand_id` exists, but the tracked function body has no tenant predicate on that lookup. The demand model has no tenant ownership contract in the reviewed migration history.
- The Product Request bridge also reads/creates `demands` through a SECURITY DEFINER function. The later hardening migration adds membership checks for the source Product Request; it does not establish a general supplier-visible demand policy.

Interpretation:
- This is a repository migration-history observation only. It does **not** prove that RLS is disabled, absent, or permissive in the live Supabase project; the table may predate this migration set or be managed by external schema history.
- Combined with the inactive Supabase project and the unresolved supplier-answerability rule, effective demand visibility remains **UNVERIFIED**.
- No exploit or cross-tenant disclosure is confirmed. Do not change schema, grants, RLS, or application filtering until an approved current schema/policy snapshot and the product visibility rule are available.

No code, migration, data, grant, secret, or policy was changed by this inventory.


## ACL regression CI closeout — 2026-11-30 17:44 KST

- Code commit: `f6842effa1f78b5a086c166cee8cec7093407783`, changing only `tests/sql/test-create-offer-wrapper-execute-privileges.sql`.
- QIMA CI [#2375](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293009) completed **SUCCESS**. Verify job `141634665503` reports **470 Playwright passed (37.3s)**; TypeScript, dependency audit, Next.js build, Chromium, and the isolated QIMA security fixture passed.
- PostgreSQL 16 job `141634665595` and PostgreSQL 17.6 job `141634665602` both completed **SUCCESS**. The wrapper-owner / low-level function ACL regression and seven-function EXECUTE ACL fixture completed successfully on both versions.
- CodeQL [#2297](https://github.com/meridane/QimaTrade-MVP/actions/runs/46354293008) completed **SUCCESS**.
- The prepared-transaction setup/cleanup harness jobs report their injected **FAILURE** outcomes by design; the separate assertion jobs are **SUCCESS**. The skipped-result harness is **SKIPPED** as expected and its blocking assertion is **SUCCESS**.
- The Vercel status for code commit `f6842eff` was **FAILURE**. The later current branch HEAD `25d12187` has a **SUCCESS** Vercel status. No cause is inferred for the earlier provider status.
- Current SECURITY branch HEAD `25d1218771506886babca425224b79476b0b4a31` is documentation-only after the validated code commit; comparison shows seven commits ahead of `f6842eff`, with only this journal file changed.
- This closeout records disposable PostgreSQL evidence only. It does not establish live Supabase ACL/RLS state or a Production vulnerability. No Production data/schema, migration, secret, grant, policy, or persistent configuration was changed. No Production deployment, merge, force-push, or branch-protection change. PR #26 was not modified.


## Read-only SECURITY DEFINER / search_path inventory — 2026-11-30 19:09 KST

Scope:
- Read all 22 tracked SQL migration files under `supabase/migrations/` at the SECURITY branch HEAD before this documentation update.
- Enumerated function declarations and inspected their declaration headers for `SECURITY DEFINER` and a fixed `SET search_path`.
- The scan found 9 SECURITY DEFINER declarations across 7 distinct function names. Both redefinitions of `dt_publish_product_request` and `execute_create_offer_v1` were counted separately.
- All 9 SECURITY DEFINER declarations include an explicit fixed `search_path = public` (some use PostgreSQL's equivalent `SET search_path TO 'public'` spelling).
- The two observed SECURITY INVOKER declarations, `dt_submit_answer` in its initial migration and `dt_select_product_master`, also specify a fixed `search_path = public`.
- Distinct SECURITY DEFINER functions observed: `dt_has_tenant_access`, `dt_publish_product_request`, `current_profile_actor_id`, `dt_submit_answer`, `get_action_definition_v1`, `execute_create_offer_v1`, and `is_message_participant`.

Interpretation and limits:
- This is a static migration-header inventory, not a proof that every function body is safe. It does not establish effective privileges, ownership, schema contents, dynamic-SQL safety, or the live Supabase configuration.
- No missing fixed search_path was identified in the tracked function declarations examined. This is a bounded positive finding, not a general security certification.
- The previously recorded `public.demands` RLS/tenant-visibility dependency remains UNVERIFIED. A fixed search_path does not resolve demand visibility or prove the effective live policies.
- No migration, function, grant, policy, secret, database data, or persistent configuration was changed. No Production access or deployment was attempted.

Next:
- Preserve this inventory as a baseline. Revisit only when a new migration adds/redefines a function, or when an approved read-only schema/privilege snapshot becomes available.


## Follow-up SECURITY DEFINER body qualification review — 2026-11-30

Scope:
- Re-read the nine tracked SECURITY DEFINER declarations across seven function names in the 22-migration inventory.
- Inspected relation-bearing clauses in each function body (FROM, JOIN, INSERT, UPDATE, and DELETE) rather than relying only on the declaration header.

Observed in the reviewed declarations:
- Every relation reference found in the function bodies is schema-qualified (the application tables are referenced as `public.*`; identity lookups use the explicit `auth.uid()` schema-qualified function).
- No dynamic SQL statement was found inside the reviewed SECURITY DEFINER function bodies.
- The dynamic role grant in `20261027100000_restrict_direct_create_offer_rpc.sql` is migration-time SQL, not function-body SQL; the role identifier is passed through PostgreSQL `format('%I', ...)`, and the target function/schema are explicitly qualified.
- No function-body relation lookup in this bounded review depends on resolving an unqualified table name through `search_path`.

Interpretation and limits:
- This reduces the specific concern that a caller-controlled search path or a shadow relation could redirect the reviewed table references. It does not certify all expression/operator/type resolution, function ownership, effective schema CREATE privileges, function logic, or live Supabase ACL/RLS state.
- The fixed `search_path = public` inventory remains a static migration finding only. The live project's current schema ACLs and RLS remain unavailable because the QIMA Supabase project is INACTIVE.
- No vulnerability is confirmed by this source review. No code, migration, grant, policy, secret, database data, or persistent configuration was changed.

Next:
- Preserve this as a bounded source baseline. Revisit if a reviewed function body gains unqualified relation references or dynamic SQL, or when an approved read-only live schema/privilege snapshot becomes available.
