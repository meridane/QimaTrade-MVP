# QimaTrade TESTS review — 2026-12-06

## Baseline

- Source branch: `fix/create-offer-status-contract`
- Verified source HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Test file: `tests/e2e/create-offer-route-contract.spec.ts`
- Blob SHA: `cfec2192c14f4bfeb67048b138550d81beff31ea`

## Coverage reconciliation

The earlier claim that the post-commit transport-loss fixture was not invoked is not valid for this HEAD. The fetched test file contains two explicit scenarios:

- QA304: the first RPC commits and the response is lost; retry with the same idempotency key and payload replays the committed result and asserts one creation.
- QA305: after the committed response is lost, retry with the same key and a changed payload is rejected with `IDEMPOTENCY_KEY_REUSE`, preserving the first result.

The fixture flag and both test bodies are present in the current source. Do not add duplicate tests.

## Remaining test evidence gap

Individual execution is now confirmed from QIMA CI #2036, Verify job 140059149975, on the verified HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`: Playwright reports QA304 at `create-offer-route-contract.spec.ts:3288` as PASS (16 ms) and QA305 at line 3384 as PASS (13 ms). The same Verify job reports 435 passed (38.0 s). PostgreSQL 16 and 17.6 jobs are also SUCCESS in CI #2036. This is CI evidence for the exact PR HEAD, not a Production guarantee.

## Next safe action

Fetch the Verify job steps/logs for the PR-head QIMA CI run and search for both test titles. If the runner output omits titles, improve only the reporting/summary mechanism in a separate TESTS branch, not the business contract.

## Validation

- Static source inspection only; no test execution is claimed by this documentation commit.
- No fixture data outside disposable test environments was changed.


## Verified CI evidence — 2026-12-06

- QIMA CI #2036: https://github.com/meridane/QimaTrade-MVP/actions/runs/45874542998
- Verify job: `140059149975` — SUCCESS.
- QA304: PASS, test index 426, 16 ms.
- QA305: PASS, test index 427, 13 ms.
- Playwright: 435 passed (38.0 s).
- PostgreSQL 16 job `140059150451`: SUCCESS; PostgreSQL 17.6 job `140059150508`: SUCCESS.
- The workflow's expected-failure cleanup harnesses fail at the injected setup/cleanup steps by design; their separate assertion jobs succeed. The skipped harness is also asserted successfully.
