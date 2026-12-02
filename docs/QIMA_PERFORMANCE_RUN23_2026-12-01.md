# QimaTrade PERFORMANCE — Run23: alias-aware query budget guard

Date: 2026-12-01 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-performance-baseline-20261127-0441`  
Related PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31)

## Starting evidence

- Starting branch HEAD: `9960995dad50a0e0ddb2a23eed9966109b60bb57`.
- The prior named-callback guard commit `93c0a073e4cb19e37d3e43f13e77e46d25db9b05` was validated by QIMA CI [#2399](https://github.com/meridane/QimaTrade-MVP/actions/runs/46499812031): Verify **SUCCESS**, **440/440 Playwright**, PostgreSQL 16 and 17.6 integration jobs **SUCCESS**, CodeQL [#2321](https://github.com/meridane/QimaTrade-MVP/actions/runs/46499812983) **SUCCESS**, and Vercel Preview **SUCCESS**.
- That guard resolves direct named function declarations and arrow/function-expression variables passed as collection callbacks, in addition to inline callbacks and explicit loops.

## Change and first validation

- Commit [`f5520fdef9a9cf90221292fbe551027bddf61715`](https://github.com/meridane/QimaTrade-MVP/commit/f5520fdef9a9cf90221292fbe551027bddf61715) added recursive resolution of identifier aliases with cycle protection.
- The first synthetic fixture kept both direct callback invocations and alias invocations. Because the detector returns unique AST query-call nodes, both invocations point to the same two function-body call nodes; they do not create two additional AST nodes.
- QIMA CI [#46506152585](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506152585) therefore reported a test-fixture assertion failure: **expected 8, received 6**. Verify reported **439 passed / 1 failed**. The failed test was only `query budget guard detects Supabase calls in array callbacks and loop bodies`; TypeScript, dependency audit and production build succeeded. CodeQL [#46506152630](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506152630) **SUCCESS**.
- The PostgreSQL 16 and 17.6 jobs for that run were still active at the time of this journal snapshot; their results are not inferred from the Verify failure.

## Corrected test fixture

- Commit [`900ea774134effabda8f74c13106c0806dadf9f7`](https://github.com/meridane/QimaTrade-MVP/commit/900ea774134effabda8f74c13106c0806dadf9f7) removes the direct callback invocations from the synthetic fixture so the named function and arrow callbacks are exercised only through one- and two-step aliases.
- A cyclic alias is retained as a negative case to verify that recursive resolution terminates.
- The expected count is six unique Supabase call nodes: two inline callbacks, two alias-resolved callbacks, and two explicit loop-body calls. This is a detector unit-test count, not a measurement of runtime query count.
- The test title now explicitly names callback aliases.

## Validation of the corrected commit — pending

- Corrected code/test HEAD: `900ea774134effabda8f74c13106c0806dadf9f7`.
- QIMA CI [#46506602759](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602759) was **PENDING** with no jobs published at the last check; the preceding CI run was still completing its PostgreSQL jobs.
- CodeQL [#46506602753](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602753) was **IN PROGRESS**.
- Vercel Preview for the corrected commit: **SUCCESS**.
- No PASS is claimed for the corrected Playwright assertion until the new Verify job runs.

## Scope and safety

- Only `tests/e2e/offer-context-query-budget.spec.ts` was changed in code. No application query, RPC, SQL migration, database schema, or business contract changed.
- The detector is a static regression guard. Synthetic tests do not prove a production N+1 or a production performance defect.
- No Supabase Production data/schema, secret, grant, RLS policy, deployment, PR merge, force-push, or branch-protection setting was changed.

## Post-push status update — 2026-12-01

- CodeQL [#46506602753](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602753) for corrected code/test commit `900ea774134effabda8f74c13106c0806dadf9f7`: **SUCCESS**.
- QIMA CI [#46506602759](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602759) remains **PENDING** with no jobs published. The previous pull-request CI run [#46506152585](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506152585) is still in progress on its PostgreSQL 16 and 17.6 full-runner privilege characterization steps. The workflow uses a PR concurrency group with `cancel-in-progress: false`, so the corrected run is queued rather than cancelling the previous validation.
- The previous run's Verify job is **FAILURE** solely because the synthetic test expected eight AST call nodes while the detector correctly returned six unique call nodes; its exact assertion is recorded above. Its TypeScript, dependency audit and build steps succeeded. PostgreSQL jobs remain in progress and are not attributed a result yet.
- Vercel Preview for corrected code commit `900ea774`: **SUCCESS**. Vercel for this documentation-only journal update is pending at the last check.
- No CI result is claimed for corrected Playwright behavior until #46506602759 starts and completes its Verify job.

## Next step

Wait for CI #46506602759 and CodeQL #46506602753. If the alias-only fixture passes, append the exact Verify, PostgreSQL, CodeQL and Preview outcomes to this journal. If it fails, inspect the actual assertion/log before making another change.


## Final validation closeout — 2026-12-01

- The corrected code/test commit [`900ea774134effabda8f74c13106c0806dadf9f7`](https://github.com/meridane/QimaTrade-MVP/commit/900ea774134effabda8f74c13106c0806dadf9f7) completed QIMA CI [#2401](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602759) with overall **SUCCESS**.
- Verify job `142161631817` is **SUCCESS**. The Playwright log reports **440 passed (36.4s)**; the alias-aware synthetic query-budget test is explicitly PASS. Dependency audit reports 0 vulnerabilities at the configured threshold; TypeScript, production build, Chromium, browser tests, and the isolated QIMA security-contract fixture all succeeded.
- PostgreSQL 16 integration job `142161631751` is **SUCCESS**; PostgreSQL 17.6 compatibility job `142161631748` is **SUCCESS**. Their completed step summaries show successful CREATE_OFFER integration, runner privilege characterization, and wrapper/ACL regression steps.
- CodeQL [#2323](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602753) is **SUCCESS**. Vercel Preview for corrected code/test commit `900ea774` is **SUCCESS**.
- The preceding run [#46506152585](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506152585) remains a useful diagnostic record: Verify failed only because the first synthetic fixture expected eight AST nodes while the detector correctly returned six unique call nodes. Its PostgreSQL 16 and 17.6 jobs both subsequently completed **SUCCESS**. The corrected fixture removed duplicate direct invocations and passed in #2401.
- The two prepared-transaction harness jobs with injected setup/cleanup failures retain their expected **FAILURE** conclusions; their separate blocking assertion jobs are **SUCCESS**. The skipped-result harness is **SKIPPED** as designed, with its assertion job **SUCCESS**. No unexpected failing job remains in #2401.
- This closeout is documentation-only. The current PR #31 branch HEAD before this update was `8c6fbb78d57ae5a0dcf3000c0e954c5a70c2ad33`; the validated code/test parent is `900ea774`. The new documentation commit does not change the tested source or test fixture.
- Scope remains limited to the static AST regression guard and its synthetic detector tests. No production query, application behavior, RPC, migration, database schema, Supabase Production data, secret, grant, RLS policy, or persistent configuration was changed. No Production deployment, merge, force-push, or branch-protection change was performed.
