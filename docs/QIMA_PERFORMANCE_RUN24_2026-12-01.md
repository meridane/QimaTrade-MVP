# QimaTrade PERFORMANCE — Run24: unwrap typed callback aliases

Date: 2026-12-01 (KST)  
Repository: `meridane/QimaTrade-MVP`  
Mission branch: `work/qima-performance-baseline-20261127-0441`  
Related PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31)

## Starting evidence

- Starting branch HEAD after Run23 closeout: `aa3ad4908a03c3e8fc8083466111ecddc8474a54`.
- Run23 corrected callback-alias fixture completed QIMA CI [#2401](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602759) **SUCCESS**: Verify **440 Playwright passed (36.4s)**, PostgreSQL 16 and 17.6 integration jobs **SUCCESS**, CodeQL [#2323](https://github.com/meridane/QimaTrade-MVP/actions/runs/46506602753) **SUCCESS**, Vercel Preview for code/test commit `900ea774` **SUCCESS**.
- The earlier Run23 diagnostic CI #2400 had one fixture-count assertion failure (expected 8, received 6 unique AST call nodes); its PostgreSQL 16 and 17.6 jobs later completed successfully. The corrected fixture passed in #2401.

## Change

- Code commit [`62941c89`](https://github.com/meridane/QimaTrade-MVP/commit/62941c89b2cf02982ce7d76894543b91063aaccb) changes only `tests/e2e/offer-context-query-budget.spec.ts`.
- Added `unwrapCallbackExpression` to follow TypeScript expression wrappers around collection callback arguments and variable initializers: parentheses, `as` assertions, angle-bracket type assertions, non-null assertions, and `satisfies` expressions.
- The alias resolver now applies the same unwrapping to variable initializers before deciding whether the initializer is a function, function expression, or another identifier alias.
- The synthetic detector test adds four distinct callback bodies reached through typed wrappers and updates the unique AST call-node expectation from 6 to 10. Existing alias-cycle protection and loop/callback coverage remain.

## Validation of code/test commit — in progress

- Corrected code/test HEAD: `62941c89b2cf02982ce7d76894543b91063aaccb`.
- QIMA CI [#2402](https://github.com/meridane/QimaTrade-MVP/actions/runs/46524745663): **IN PROGRESS** at the journal snapshot. Verify is in dependency audit; PostgreSQL 16 is configuring apt retries; PostgreSQL 17.6 is installing the client. Prepared-transaction harness assertion jobs already completed successfully; injected setup/cleanup failure jobs have their expected negative conclusions.
- CodeQL [#2324](https://github.com/meridane/QimaTrade-MVP/actions/runs/46524745675): **IN PROGRESS** at initialization.
- Vercel Preview for code/test commit `62941c89`: **PENDING** at the journal snapshot.
- No PASS is claimed for the new typed-wrapper cases until Verify completes. PostgreSQL and CodeQL outcomes are not inferred from earlier commits.

## Scope and safety

- Test-only AST guard and synthetic fixtures. No application query, RPC, SQL migration, database schema, business contract, or runtime behavior changed.
- The static guard is a regression aid, not a production profiler. Its synthetic tests do not prove a production N+1 or production performance defect.
- No Supabase Production data/schema, secret, grant, RLS policy, persistent configuration, Production deployment, PR merge, force-push, or branch-protection setting was changed.
