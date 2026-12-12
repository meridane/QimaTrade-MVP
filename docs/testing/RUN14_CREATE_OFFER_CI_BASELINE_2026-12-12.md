# RUN14 — CREATE_OFFER CI baseline and regression coverage

Date: 2026-12-12 12:49 KST  
Repository: `meridane/QimaTrade-MVP`  
Reference PR: #26, `fix/create-offer-status-contract`  
Verified PR HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Source-of-truth checks

GitHub PR metadata reports OPEN, DRAFT, not merged, base `main`, mergeable=true. The PR head ref compares identical to the verified SHA (0 ahead / 0 behind).

For that exact SHA, GitHub Actions returned:
- QIMA CI run #2036: completed / success.
- QIMA CodeQL run #1962: completed / success.
- Combined commit status: Vercel success.

The QIMA CI job inventory confirms successful PostgreSQL 16 and PostgreSQL 17.6 compatibility jobs and a successful Verify job. Two prepared-transaction failure-simulation jobs conclude failure by design; their separate assertion jobs conclude success. The skipped-result harness is also explicitly skipped and its assertion job succeeds. These job-level conclusions must not be reported as an unexpected suite regression.

## CREATE_OFFER coverage observed in the workflow

The Verify job runs contract checks for:
- numeric idempotency characterization and replay-state preservation;
- request-hash field coverage and tenant-scoped locking;
- concurrent identical requests and queued changed-payload rejection;
- finite/non-finite numeric boundaries, zero quantity, negative quantity/price, NULL and zero-price behavior;
- JSONB key-order equivalence, array-order sensitivity, SQL NULL versus JSONB null;
- default-parameter replay compatibility;
- actor/provider guards and pre-persistence no-write behavior;
- runner URL allowlisting and full runner privilege contract.

The PostgreSQL 16 and 17.6 jobs additionally execute integration/concurrency suites, runner privilege characterization, legacy offers RLS mechanics, wrapper-owner/membership regressions, and seven-function EXECUTE ACL regression. All listed steps in both compatibility jobs concluded success in run #2036.

## Decision

No additional privilege-guard test is added in this run: the current workflow already contains a full privilege contract plus runtime characterization on both PostgreSQL versions. A new test would need a demonstrably distinct failure mode to avoid duplication.

## Validation limits

This is a GitHub-run inspection, not a new local test execution. The results apply to the verified PR HEAD above. Disposable PostgreSQL/RLS fixtures do not establish the effective policies or grants currently installed in Supabase Production. No Production data, migration, secret, grant, or policy was changed.
