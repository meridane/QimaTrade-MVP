# QIMA PERFORMANCE — état de l'instrumentation Run11 (2026-12-05)

Référence : PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Fichiers inspectés

- `package.json`, blob `eed48b0f88bd5335aa9e4129e13ecb3d213ae97e`.
- `.github/workflows/ci.yml`, blob `558c350b9cb8d7cb54042bc350932bfa1f2ff8c8`.

## Observations

Les scripts npm déclarés sont `dev`, `build`, `start`, `typecheck` et `test:e2e`. Aucun script de benchmark dédié n'est déclaré dans ce manifeste.

Le workflow CI contient de nombreux tests de contrat PostgreSQL et de concurrence. La recherche ciblée du workflow n'a trouvé aucune commande explicite `pgbench`, `EXPLAIN ANALYZE` ou étape nommée comme profilage/benchmark. Cette observation ne prouve pas qu'aucun outil de mesure n'existe ailleurs dans le dépôt.

## Protocole avant optimisation

- Environnement jetable, PostgreSQL 16 et 17.6.
- Charge, volume et nombre d'échantillons fixés et consignés.
- Mesures SQL séparées des mesures HTTP/PostgREST.
- p50/p95, EXPLAIN ANALYZE, BUFFERS et nombre de requêtes.
- Comparaison à configuration identique et répétitions suffisantes.

Aucune mesure numérique disponible dans les fichiers inspectés. Aucune optimisation recommandée ni appliquée. Aucun benchmark exécuté.
