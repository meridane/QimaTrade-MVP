# QA — Product Master inactif lors d'un rejeu CREATE_OFFER

Date : 2026-12-09  
Référence : PR #26, HEAD vérifié `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Piste : TESTS

## État de la preuve existante

La migration `20261027090000_fix_create_offer_action_status_contract.sql` vérifie que le Product Master est actif **avant** de calculer le hash de la requête, de prendre le verrou advisory et de rechercher la clé idempotente.

Le test `QA86` dans `tests/sql/create-offer-runtime.sql` apporte déjà une preuve synthétique ciblée de cet ordre :

- il prépare des lignes idempotentes terminales `COMPLETED`, `FAILED` et `IN_PROGRESS` ;
- il appelle le RPC avec un Product Master inactif (référence différente de celle du hash stocké) ;
- il attend `PRODUCT_MASTER_NOT_FOUND` pour les trois états ;
- il vérifie que les lignes préexistantes et leurs résultats ne sont pas modifiés.

Le test simple de première création avec Product Master inactif est également présent. QA409 couvre, séparément, le changement de Product Master actif sous une même clé et attend `IDEMPOTENCY_KEY_REUSE`.

## Limite précise de couverture

QA86 ne simule pas la transition temporelle suivante : créer réellement une offre avec le Product Master X actif, faire passer **ce même X** à `draft`, puis rejouer strictement le même payload et la même clé.

Le résultat `PRODUCT_MASTER_NOT_FOUND` est fortement prédit par l'ordre du RPC et par QA86, mais ce scénario exact n'a pas été exécuté. Il ne faut donc pas le présenter comme un résultat observé.

## Décision de cette exécution

Aucun nouveau test SQL n'a été ajouté : avant d'ajouter un cas presque équivalent, il faut déterminer si le test QA86 satisfait déjà le besoin de non-régression ou si la transition d'état du même Product Master est une exigence distincte.

Aucune modification du RPC, du schéma ou des fixtures n'a été effectuée. Aucune donnée Supabase n'a été touchée.

## Validation

- Lecture du RPC : effectuée sur le HEAD de PR #26.
- Lecture de `tests/sql/create-offer-runtime.sql` : effectuée, notamment QA86.
- CI de référence sur le HEAD : QIMA CI #2035 SUCCESS ; CodeQL #1961 SUCCESS.
- Nouvelle CI de ce journal : non déclenchée (documentation uniquement, `docs/**` exclu des déclencheurs push/PR du workflow).
- Test PostgreSQL spécifique de la transition du même Product Master : en attente.
- Risque métier : hypothèse à arbitrer uniquement si le scénario exact est exécuté et que le comportement observé contredit le contrat attendu.

## Prochaine étape

Si la transition du même Product Master est jugée distincte, ajouter un test SQL isolé après QA409, sur la base jetable `qima_test`, avec restauration de `status='active'` à la fin du scénario. Exécuter sur PostgreSQL 16 et 17.6. Ne modifier le RPC qu'après résultat reproductible et décision métier.
