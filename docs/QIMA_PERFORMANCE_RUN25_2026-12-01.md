# QimaTrade PERFORMANCE — Run25: resolve object-property callbacks

Date: 2026-12-01 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-performance-baseline-20261127-0441`  
Related PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31)

## Starting evidence

- Starting branch HEAD: `354e2bacabd87ac6509a5f7c5abfc21f09817145`.
- Run24 code/test commit `62941c89` is now fully validated: QIMA CI [#2402](https://github.com/meridane/QimaTrade-MVP/actions/runs/46524745663) **SUCCESS**, Verify **440 Playwright passed (37.9s)**, PostgreSQL 16 and 17.6 **SUCCESS**, CodeQL [#2324](https://github.com/meridane/QimaTrade-MVP/actions/runs/46524745675) **SUCCESS**, Vercel Preview **SUCCESS**. See [Run24 closeout](QIMA_PERFORMANCE_RUN24_2026-12-01.md).

## Change

- Code commit [`bb87073d`](https://github.com/meridane/QimaTrade-MVP/commit/bb87073d6f1a4ab3eb9161daaf2d2deca1d74f74) changes only `tests/e2e/offer-context-query-budget.spec.ts`.
- The callback resolver now follows callbacks stored on a local object-literal variable when passed as a property callback (for example `items.map(callbackHandlers.load)`) or a static element-access callback (for example `items.map(callbackHandlers["load"])`).
- Supported object-literal members are property assignments, methods, and shorthand properties. Property initializers may resolve to inline functions or named function/variable aliases. Static property names include identifier, string, numeric, and static computed names.
- Resolution tracks identifier and object-property keys to terminate alias and self-referential property cycles.
- The synthetic fixture adds object-property arrow, method, named-function property, direct alias, static bracket alias, and cyclic-property cases. It expects 13 unique repeated Supabase call nodes; the cycle contributes no false positive.

## Validation — in progress

- Current code/test HEAD: `bb87073d6f1a4ab3eb9161daaf2d2deca1d74f74`.
- QIMA CI [#2403](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529474446): **IN PROGRESS** at the snapshot. Verify job `142239253464` is active; it has passed the earlier workflow-isolation, cleanup-assertion, numeric-idempotency, concurrency, and replay-contract steps. At the snapshot it is still executing the geography-default replay regression; TypeScript, npm audit, build, and Playwright have not yet produced final results for this commit.
- PostgreSQL 16 job `142239253595` and PostgreSQL 17.6 job `142239253384` are initializing disposable containers; integration tests have not yet completed.
- CodeQL [#2325](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529474339) is **IN PROGRESS**.
- Vercel Preview for code/test commit `bb87073d` is **PENDING** at the snapshot.
- Expected prepared-transaction harness failure/skipped outcomes are isolated and their assertion jobs are successful; these are not unexpected CI failures.
- No PASS is claimed for the new object-property callback cases until Verify/Playwright completes. No result is inferred from Run24.

## Scope and safety

- Test-only TypeScript AST guard and synthetic fixture. No application query, RPC, SQL migration, database schema, business contract, or runtime behavior changed.
- The detector remains a conservative static regression aid, not a production profiler. It does not establish that a production N+1 exists or that all dynamic callback forms are resolved.
- No Supabase Production data/schema, secret, grant, RLS policy, persistent configuration, Production deployment, PR merge, force-push, or branch-protection setting was changed.


## Progress update — 2026-12-01 07:38 KST

- CodeQL [#2325](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529474339) for code/test commit `bb87073d` has completed **SUCCESS**.
- QIMA CI [#2403](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529474446) remains **IN PROGRESS**. Verify job `142239253464` has passed dependency audit, TypeScript, production build, and Chromium installation; Playwright browser smoke tests are now running. PostgreSQL 16 job `142239253595` remains in its integration/concurrency suite; PostgreSQL 17.6 job `142239253384` is running the supported-currency acceptance/exact-replay regression. No Playwright or PostgreSQL final result is claimed yet.
- The documentation-head push `a5caa404` also triggered QIMA CI [#2404](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529603463) (**PENDING**) and CodeQL run `46529603327` (**IN PROGRESS**); its Vercel status is **PENDING**. These checks are tracked separately from #2403 and do not replace the code/test commit's results.
- The expected setup/cleanup harness failures and skipped-result harness remain intentional; their separate assertion jobs are **SUCCESS**. No unexpected failure is currently recorded.


## Final closeout — QIMA CI #2403 / documentation CI #2404 (2026-12-01 09:10 KST)

- Code/test commit [`bb87073d6f1a4ab3eb9161daaf2d2deca1d74f74`](https://github.com/meridane/QimaTrade-MVP/commit/bb87073d6f1a4ab3eb9161daaf2d2deca1d74f74) is now fully validated by QIMA CI [#2403](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529474446): **440/440 Playwright passed (37.6s)**. The log explicitly reports the query-budget detector regression as passed (test 401), followed by the existing bounded-query tests.
- In CI #2403, npm audit, TypeScript, Next.js production build, Chromium, and the isolated QIMA security-contract fixture all completed successfully. PostgreSQL 16 job `142239253595` and PostgreSQL 17.6 job `142239253384` completed **SUCCESS**; their integration/concurrency and CREATE_OFFER replay/profile steps passed.
- The prepared-transaction setup/cleanup harness jobs have expected **FAILURE** conclusions from deliberate injected failures. Their independent assertion jobs completed **SUCCESS**. The skipped-result harness is intentionally **SKIPPED** with its guard assertion successful. No unexpected failed job remains; overall CI #2403 is **SUCCESS**.
- CodeQL [#2325](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529474339) for code/test commit `bb87073d` completed **SUCCESS**.
- Documentation-triggered QIMA CI [#2404](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529603463), on documentation commit `a5caa404`, also completed **SUCCESS**: Verify **440/440 Playwright passed (38.1s)**, PostgreSQL 16 and 17.6 **SUCCESS**, with only the intentional failure/skipped harness conclusions described above. CodeQL run [`46529603327`](https://github.com/meridane/QimaTrade-MVP/actions/runs/46529603327) completed **SUCCESS**.
- The current branch documentation HEAD is `28fe51838a4549664897fa20f482562badbc3e4b`; its combined Vercel status is **SUCCESS**. The CI #2404 result is not attributed to this later documentation-only HEAD.
- The object-property callback fixture's 13 unique expected repeated-call nodes are included in the 440 passing Playwright suite. This is a synthetic static-analysis regression test, not evidence that a production N+1 exists or that all dynamic callback forms are covered.
- No application runtime query, RPC, SQL migration, business contract, Supabase Production data/schema, secret, grant, RLS policy, or persistent configuration was changed by Run25. No Production deployment, PR merge, force-push, or branch-protection change was performed.

## Next performance task

- Stop expanding the static detector without a measured gap. The next useful performance task is to record a reproducible baseline for the detector's own analysis cost (fixed synthetic source sizes and repeated runs) and separately preserve the existing QA486 PostgreSQL lookup baseline. Do not optimize the resolver until those measurements show a material regression.
- Real HTTP/PostgREST profiling remains blocked by the inactive Supabase project and absence of an authorized staging environment.
