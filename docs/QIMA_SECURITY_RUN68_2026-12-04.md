# QIMA SECURITY Run68 — QA288 PostgreSQL 16 failure triage

Date: 2026-12-04 (KST)  
Branch: `work/qima-security-error-boundary-20261127-0441`  
Starting SECURITY HEAD: `4936f8d090d98287e65fdaca5a63e143e84ace86`  
PR #26 reference HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`

## Initial repository state

- PR #26 was fetched from GitHub: OPEN, DRAFT, not merged, mergeable; head `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- The canonical function register was fetched from `fix/create-offer-status-contract`; blob `62402d582cf9f60b229b5214745d62507448fed7`. The ranged reader returned the latest QA484 closeout text.
- Reference checks on PR #26: QIMA CI #2036 and CodeQL #1962 are SUCCESS.
- SECURITY PR #27 head before this journal: `4936f8d090d98287e65fdaca5a63e143e84ace86`; its QIMA CI #2551 had FAILURE and CodeQL #2471 SUCCESS. A subsequent documentation commit's CI #2552 / CodeQL #2472 both completed SUCCESS.

## QA288 evidence from the failed job log

Workflow: [QIMA CI #2551](https://github.com/meridane/QimaTrade-MVP/actions/runs/47203340796)  
Failed job: CREATE_OFFER PostgreSQL integration tests (job `144600682110`)  
PostgreSQL 17.6 compatibility job: SUCCESS (job `144600681705`)  
Verify TypeScript/audit/build/browser job: SUCCESS (job `144600682273`)  
CodeQL #2471: SUCCESS.

The failed job log records this sequence:

1. QA287 successfully observed one granted and one waiting advisory lock for concurrent first-time requests with four empty optional strings; both callers returned the single stored result and no duplicate offer/execution/event was left.
2. QA288 then reported: `expected A granted and B waiting on the same advisory lock; observed '0|0|0|0'`.
3. The log immediately records A's successful result JSON.
4. B raised `IDEMPOTENCY_KEY_REUSE` from `execute_create_offer_v1` (PL/pgSQL line 104).

This is materially more precise than treating the event as a proven RPC locking defect. The observed terminal outcomes are consistent with the intended changed-payload rejection. The failed assertion concerns the lock-observation snapshot: at the time sampled, the query observed no granted/waiting lock rows. The log alone does not establish whether the test sampled too late, synchronized incorrectly, or exposed a PostgreSQL 16 timing difference.

## Source inspection

- Read `tests/sql/test-create-offer-membership-revocation-lock.sh` (blob `8b9c7a5763f7a01f2b9192edc46ce94bbce8fe55`). This is the membership-revocation test and is not QA288's changed-payload advisory-lock scenario; it was not modified.
- Read `tests/sql/create-offer-runtime.sql` (blob `de7e5d9b6af5ebc1d133d37f97423881d33688c7`). It contains the broad CREATE_OFFER replay suite, but the literal QA288 label was not present in that file snapshot.
- Read migration `20261129002000_harden_create_offer_tenant_membership_lock.sql` (blob `b6eaff8afd2da5e2f12e8e35d2d7af29cb9bd833`). The RPC takes a transaction-scoped advisory lock derived from tenant and idempotency key, then checks the persisted key/hash and raises `IDEMPOTENCY_KEY_REUSE` when the same key carries a different effective request.
- The QA288 source block was not located by repository code search or in the inspected runtime SQL file. Its exact observer loop and synchronization barriers therefore remain unverified.

## Assessment

**Confirmed:** QA288's PostgreSQL 16 job failed its lock-state observation; A returned success; B returned the expected `IDEMPOTENCY_KEY_REUSE`; PostgreSQL 17.6's corresponding job passed; CodeQL and the Verify job passed.

**Not confirmed:** a production race, advisory-lock implementation defect, RLS bypass, or exploitable vulnerability. Disposable CI fixtures do not establish Production behavior.

## Next safe action

Locate the exact QA288 block in the current branch (likely another SQL/concurrency fixture or an embedded heredoc), then inspect its process barriers and observer query. Reproduce repeatedly on disposable PostgreSQL 16 and 17.6. Preserve the assertion that B must wait behind A; do not weaken it to accept zero locks, add arbitrary sleeps, or alter the RPC until a deterministic reproduction identifies the cause.

## Safety

No application code, SQL migration, fixture, production data, Supabase grant, RLS policy, secret, or persistent configuration was changed. No Production deployment, PR merge, force-push, or branch-protection change was made. This commit is documentation-only.
