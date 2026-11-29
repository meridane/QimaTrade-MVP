# QimaTrade — PERFORMANCE Run16: temporary-table local buffer metrics

Date: 2026-11-29 (Asia/Seoul)

## Scope

- Repository: `meridane/QimaTrade-MVP`
- PR: [#31 PERFORMANCE](https://github.com/meridane/QimaTrade-MVP/pull/31)
- Parent investigation baseline: PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Branch: `work/qima-performance-baseline-20261127-0441`
- SQL benchmark commit: `48b6c1f4c5486961678f17bff13c4f65c2599853`
- Static-test commit: `046c30c5e074ac7926a76e84d29054843b91fe31`

## Change

The disposable benchmark uses a temporary table. Its existing shared-buffer-only output was incomplete for this relation type because temporary-table pages are accounted for as local buffers.

The benchmark now records `Local Hit Blocks` and `Local Read Blocks` alongside shared hits/reads, and the static query-budget test requires both metrics to remain reported. No application query, index, or business contract was changed.

## Validation

- Prior tenant-scoped benchmark: [CI #2318](https://github.com/meridane/QimaTrade-MVP/actions/runs/46244954826) passed 439 Playwright tests, the query-budget check, PostgreSQL 16 and 17.6, TypeScript, npm audit, build, CodeQL, and Vercel.
- New validation: [CI #2323](https://github.com/meridane/QimaTrade-MVP/actions/runs/46252830062) browser job: SUCCESS, **439 Playwright passed in 37.4 seconds**. The benchmark step (step 8) completed successfully on PostgreSQL 16 and 17.6. PostgreSQL 16 has completed full runner write-privilege characterization (step 27) and the legacy offers INSERT RLS checks (steps 28–29); wrapper-owner/function-ACL runner URL validation (step 30) is in progress. PostgreSQL 17.6 remains in full runner write-privilege characterization (step 27). Job logs are not yet available for extracting the new local-buffer counts.
- Current PR-head documentation commit `b6e09d033400e0d8394e4bd05b19e4cfa0486a83` triggered [CI #2328](https://github.com/meridane/QimaTrade-MVP/actions/runs/46253008353), pending with no jobs published at the latest poll.
- CodeQL #2246 and #2251: SUCCESS.
- Vercel Preview on the current PR head: FAILURE due provider `build-rate-limit`; this is an external Preview quota status, not a PostgreSQL benchmark failure.

## Interpretation

No new performance numbers are claimed until CI #2323 finishes and the actual local-buffer values are retrieved from both PostgreSQL job logs. The previous QA487 measurements remain synthetic disposable-runner measurements, not Supabase Production latency.

## Next step

Confirm the local-buffer fields are emitted on PostgreSQL 16 and 17.6, record their values and plan shape, then close Run16 without optimizing SQL absent real measurements.
