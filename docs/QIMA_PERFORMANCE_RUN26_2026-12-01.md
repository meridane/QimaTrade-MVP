# PERFORMANCE Run26 — reproducible AST detector baseline

Date: 2026-12-01 (KST)

## Verified starting point

- PR #26 remains OPEN / DRAFT / not merged at HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- PERFORMANCE branch before this run: `ff6ad5cf8c5d115ccfb5f8f7ea5c17a7e9685232`.
- Run25 code/test validation is complete: QIMA CI #2403 **SUCCESS**, 440/440 Playwright; PostgreSQL 16 and 17.6 **SUCCESS**; CodeQL #2325 **SUCCESS**. Documentation CI #2404 also completed SUCCESS on its own documentation HEAD.
- The object-property callback detector's 13 expected unique calls were included in the 440 passing Playwright tests.

## Change

- Commit [`83125468`](https://github.com/meridane/QimaTrade-MVP/commit/83125468fdf8c2ff8ef754d9677c683a52138d31) adds a reproducible baseline test to `tests/e2e/offer-context-query-budget.spec.ts`.
- Follow-up commit [`70c27d3`](https://github.com/meridane/QimaTrade-MVP/commit/70c27d3aae801e217ef70e286352d8d1385dd2f7) corrects the generated-source separators so synthetic declarations are separated by actual newline characters before parsing.
- The benchmark generates fixed TypeScript sources with 8, 24, and 48 object-property callbacks.
- Each size receives 3 warm-up detector runs and 20 measured samples.
- It records source character count, AST node count, parse p50/p95, and detector p50/p95 in a `[QIMA_AST_BASELINE]` JSON log line.
- It asserts the exact number of detected repeated Supabase calls but deliberately has no wall-clock pass/fail threshold. Timing is recorded as a baseline, not treated as a portable performance guarantee.
- This benchmark measures the static test detector on synthetic source. It does not measure application HTTP/PostgREST latency or prove a production N+1.

## Validation status

- CodeQL run #2334 on HEAD `70c27d3`: **SUCCESS**.
- QIMA CI [#2412](https://github.com/meridane/QimaTrade-MVP/actions/runs/46548280593) on HEAD `70c27d3`: **PENDING**, with no jobs published at the latest check.
- Vercel Preview for the code HEAD was **SUCCESS** at the latest status read.
- The benchmark's parse/detector timing output is not yet available because the QIMA CI Verify job has not started.
- The earlier 440/440 Run25 result is not attributed to this new benchmark test.

## Next step

- Wait for QIMA CI #2412 to publish and complete its Verify and PostgreSQL 16/17.6 jobs.
- Capture the `[QIMA_AST_BASELINE]` lines, including all three source sizes, and append the actual CI measurements in the closeout.
- Compare the detector p50/p95 growth across 8/24/48 callbacks before considering optimization. Do not add timing thresholds or refactor the resolver without a reproducible signal.
- Real HTTP/PostgREST profiling remains blocked by the inactive Supabase project and absence of an authorized staging environment.

## Safety

- No application runtime query, RPC, SQL migration, business contract, Supabase Production data/schema, secret, grant, RLS policy, or persistent configuration was changed.
- No Production deployment, PR merge, force-push, or branch-protection change was performed.
