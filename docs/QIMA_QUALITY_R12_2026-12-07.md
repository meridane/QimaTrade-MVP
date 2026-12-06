# QUALITY — SQL contract and schema verification gate (2026-12-07 06:30 KST)

## Baseline
Reference commit: 61002cb21aaa738a7f018794ab84bff41a2c6eb2.
PR #26 OPEN/DRAFT, not merged. Canonical register blob read: 62402d582cf9f60b229b5214745d62507448fed7.

## Existing observations
- CREATE_OFFER RPC positional contract: 18 parameters.
- Downstream create_offer_v1 business arguments: 15.
- Action Definition selection filters action_key, version, status='published' and uses LIMIT 1 without an explicit ordering clause, according to the prior source review.

## What is not established
The fixture/schema constraints have not been authoritatively reconciled with staging. Therefore it is not established whether multiple published rows can match the selector. LIMIT 1 alone is not sufficient evidence of a production defect if a suitable uniqueness constraint exists.

## Safe next checks
- Inspect authoritative migration DDL for action_definitions and idempotency_keys.
- Inspect current staging indexes and unique constraints read-only.
- Search application callers and generated types before proposing signature or TypeScript changes.
- Do not add ORDER BY, uniqueness constraints, or refactor dead-code candidates without usage and schema evidence.

## Validation
Documentation-only change. No TypeScript, SQL, or application tests run. No application refactor performed.
