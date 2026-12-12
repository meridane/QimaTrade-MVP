# QimaTrade — RUN11 repository evidence reconciliation
Date: 2026-12-12 16:49 KST
Repository: meridane/QimaTrade-MVP
Reference PR: #26
Reference branch: fix/create-offer-status-contract

## Verified live state
- GitHub PR API: OPEN, DRAFT, not merged; base main; mergeable=true; updated_at 2026-11-26T18:17:33Z; 312 changed files; 2,570 commits.
- Branch ref HEAD: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
- main HEAD: 0d35c13db81019867fe9929420b0a6916285fbf6.
- Direct compare main...fix/create-offer-status-contract: ahead_by=2570, behind_by=0, status=ahead. Merge base equals main HEAD.
- Latest main commits: 0d35c13d, 41c957db, 8fdcf11b, b204cae7, 1dba571b, 4b477430, 5e57e008, 49875d8f.
- PR description contains an older embedded snapshot (1cdbaf78, 20 Nov). Treat that embedded text as historical, not live metadata.

## Checks on the verified branch HEAD
- QIMA CI run 45874542998: completed, success.
- QIMA CodeQL run 45874542972: completed, success.
- Combined commit status: Vercel success.
- Run links:
  - https://github.com/meridane/QimaTrade-MVP/actions/runs/45874542998
  - https://github.com/meridane/QimaTrade-MVP/actions/runs/45874542972
  - https://vercel.com/bmk1/qimatrade-mvp/9MtZdTTGbePjr3wFoKRCAeLHaRe8

## Canonical function register
- Path: docs/QIMA_V1_FUNCTION_REGISTER.md
- Blob SHA at this snapshot: 62402d582cf9f60b229b5214745d62507448fed7.
- The first lines still say “Dernière vérification : 24 novembre 2026” and identify PR #26 as draft.
- The PR description's embedded status is older than the live branch ref. This report records the discrepancy; it does not rewrite the large canonical register.

## Mission branch isolation
Four branches were created from exactly 61002cb21aaa738a7f018794ab84bff41a2c6eb2:
- work/qima-security-20261212-1649
- work/qima-tests-20261212-1649
- work/qima-performance-20261212-1649
- work/qima-quality-20261212-1649

No branch was merged into another. No application code, SQL, migration, Supabase Production data, secret, grant, RLS policy, deployment, PR state, or repository protection was changed.

## Evidence limits and next work
- Successful CI/CodeQL and Vercel checks apply to the exact 61002cb2 snapshot only.
- CI success does not prove the live Supabase Production ACL/RLS state.
- SECURITY: obtain an authorized read-only effective ACL/RLS snapshot.
- TESTS: inspect current CI job matrix and identify only uncovered recovery/concurrency cases.
- PERFORMANCE: run a reproducible disposable-PostgreSQL benchmark before proposing optimizations.
- QUALITY: inspect sensitive changed paths and keep canonical register changes append-only.
- MKT-1.3 numeric canonicalization remains a business-contract decision; do not alter hashing or replay compatibility without approval.
