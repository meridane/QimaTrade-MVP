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


## Addendum — localisation exacte dans le HEAD de référence

Relecture ciblée du fichier `tests/sql/create-offer-runtime.sql` :

- QA86 se trouve autour des lignes 9 100.
- Les préconditions de fixture et la construction des variantes de hash sont autour des lignes 9 187–9 220.
- Les trois états idempotents et les appels qui attendent `PRODUCT_MASTER_NOT_FOUND` sont autour des lignes 9 221–9 280.
- Les assertions de conservation des lignes idempotentes, des exécutions, de l'offre et des événements se terminent autour des lignes 9 298–9 390.

La variante inactive de QA86 utilise l'identifiant synthétique `40000000-0000-4000-8000-000000000099`, distinct du Product Master actif associé au hash d'origine `40000000-0000-4000-8000-000000000001`. Cette différence confirme pourquoi QA86 ne couvre pas la mutation de statut du même enregistrement après une création réussie.

Le corps du RPC confirme également que les validations Product Master et Demand précèdent le hash, le verrou advisory et la lecture de `idempotency_keys`. Ce constat est une lecture statique du code versionné, pas une mesure runtime.

Aucune exécution SQL locale ou CI dédiée n'a été lancée dans cette exécution. Le constat ne prouve ni vulnérabilité ni anomalie de données.
