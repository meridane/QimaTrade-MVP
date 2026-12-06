# QIMA PERFORMANCE — 6 décembre 2026, 15:49 KST

## Référence
HEAD PR #26 : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Migration : `20261027090000_fix_create_offer_action_status_contract.sql`.

## Profil statique du chemin
Avant le verrou d'idempotence, le RPC effectue des vérifications de membership, profil/acteur, Product Master actif, Demand et action publiée. Il calcule ensuite le hash, acquiert le verrou consultatif tenant + clé et lit la ligne idempotence avec `FOR UPDATE`.

Un rejeu terminé retourne le résultat stocké ; une création neuve écrit action_execution et idempotency_keys, appelle `create_offer_v1()`, met à jour les deux enregistrements puis écrit action_event.

Ceci décrit le nombre et l'ordre des opérations visibles dans le code ; ce n'est pas une mesure de latence ni une preuve que ces lectures sont coûteuses.

## Plan de mesure
Comparer séparément :
1. création initiale ;
2. rejeu exact terminé ;
3. rejeu avec payload différent ;
4. concurrence sur même tenant/clé ;
5. même clé sur tenants distincts.

Pour chaque cas, fixer volume, cache chaud/froid, nombre d'échantillons et version PostgreSQL. Collecter p50/p95, EXPLAIN (ANALYZE, BUFFERS) lorsque pertinent, plans et paramètres de session. Conserver les sorties brutes et ne comparer que des environnements équivalents.

## Résultats
Aucun benchmark exécuté dans cette intervention. p50/p95, temps SQL, allocations et N+1 : non mesurés. Aucun chiffre ni optimisation revendiqué.

## Suite
Retrouver et vérifier la provenance du runner QA486 ; l'exécuter uniquement sur PostgreSQL jetable explicitement identifié, jamais sur Production. Comparer PostgreSQL 16 et 17.6.
