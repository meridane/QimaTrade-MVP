# QimaTrade PERFORMANCE — 6 décembre 2026

## Référence
PR #26 HEAD vérifié : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Vérification
Les chemins suivants ont été demandés sur la branche PR et GitHub a renvoyé 404 :
- `tests/sql/benchmark-create-offer-idempotency-lookup.sql`
- `tests/sql/run-create-offer-idempotency-benchmark.sh`

Ils ne sont donc pas établis comme présents sur le HEAD de PR #26. Des rapports précédents citaient ces chemins sur une branche de baseline distincte ; cela ne prouve pas leur intégration dans la PR.

## Décision
Aucun benchmark n'a été lancé et aucune mesure p50/p95 n'est revendiquée. Ne pas importer le runner d'une autre branche sans comparaison de provenance, revue de sécurité et validation du périmètre.

## Prochaine étape
Retrouver le commit/branche source du benchmark QA486, comparer son diff avec le HEAD PR et confirmer que son runner n'accepte que PostgreSQL jetable local. Ensuite seulement, lancer PostgreSQL 16 et 17.6 en environnement isolé et enregistrer p50/p95, EXPLAIN ANALYZE et BUFFERS. Aucune optimisation sans mesure.