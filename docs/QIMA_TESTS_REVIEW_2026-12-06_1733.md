# TESTS review — 2026-12-06 17:33 KST

## Reference
PR #26 head verified before work: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. This branch was created from that exact SHA; PR #26 was not changed.

## Existing contract coverage
The current shell contract test checks the 18-parameter RPC signature/order, advisory lock before lookup, tenant+key predicate, `FOR UPDATE`, request-hash rejection, tenant-scoped persistence/update, 15-argument `create_offer_v1` mapping, the synthetic same-key/two-tenant runtime case, and Verify workflow invocation.

The migration's existing-replay branch returns stored results for COMPLETED/FAILED rows after comparing the request hash. The dependency checks (profile, active Product Master, Demand, published action) occur before that branch.

## Candidate regression — not yet implemented
1. Create a successful offer in a disposable PostgreSQL fixture.
2. Change one dependency's state (first candidate: active Product Master to draft).
3. Replay the identical tenant/key/payload.
4. Assert the documented expected response and that offer/execution/event counts do not increase.

This case is not equivalent to the existing same-key/two-tenant or changed-payload tests. However, the expected behavior is a business-contract decision: should a successful replay return its stored result despite current dependency state, or should current dependencies be revalidated? No assumption is encoded and no test was added until that contract is established.

## Validation
The existing PR-head GitHub Actions runs were read separately. This docs-only branch did not run shell, PostgreSQL, Playwright, or CI tests. No result is claimed for this commit.

## Next step
Once replay semantics are approved, add one focused transactional fixture case and run the contract script plus PostgreSQL 16/17.6 integration jobs.