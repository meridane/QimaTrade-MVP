# PERFORMANCE review — 7 décembre 2026, 15:31 KST

## Référence
PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. Runner: `tests/sql/run-create-offer-integration.sh`.

## Constat
Le runner utilise des délais de fixture pour rendre observable la concurrence autour du verrou consultatif. Ces délais servent à la synchronisation des tests; ils ne constituent pas une mesure de latence représentative du service.

## Protocole proposé
Environnement: base PostgreSQL jetable locale `qima_test`, exclusivement via le runner existant. Ne pas pointer vers Supabase.
Scénarios séparés:
1. Création initiale.
2. Rejeu exact.
3. Rejeu avec hash différent.
4. Concurrence identique.
5. Concurrence avec payload différent.

Pour chaque scénario, enregistrer version PostgreSQL, nombre d'échantillons, warm-up, p50/p95/p99, débit, erreurs et temps serveur/client. Capturer EXPLAIN (ANALYZE, BUFFERS) uniquement sur des requêtes représentatives en transaction annulée, en tenant compte des effets de cache. Ne pas comparer les résultats de fixture contenant pg_sleep aux latences applicatives.

## Blocage
Aucun benchmark exécuté dans ce cycle; aucun résultat de latence réel disponible. Ne pas optimiser avant une baseline reproductible.