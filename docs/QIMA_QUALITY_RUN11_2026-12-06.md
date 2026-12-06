# QIMA QUALITY — 6 décembre 2026, 15:49 KST

## Référence
HEAD PR #26 : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Migration : `20261027090000_fix_create_offer_action_status_contract.sql`.
Contrat : `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`.

## Constat
Le RPC expose 18 paramètres ordonnés. L'appel aval `public.create_offer_v1()` transmet 15 paramètres métier positionnels. Le test shell compare explicitement les deux séquences attendues, ce qui protège contre un décalage silencieux de mapping.

La fonction fixe `search_path` à `public`, qualifie les objets `public.*`, et sépare les validations, le contrôle idempotence et la persistance. Le statut public de résultat est `succeeded`, tandis que les états persistés utilisent notamment `RUNNING`, `COMPLETED` et `IN_PROGRESS`.

Le sélecteur de `action_definitions` utilise `LIMIT 1` sans `ORDER BY`. Ce n'est un défaut que si plusieurs lignes peuvent satisfaire le prédicat ; la contrainte d'unicité effective doit être vérifiée avant toute correction. Même prudence pour la sélection `profiles`.

## Documentation
Le registre indique en tête une vérification au 24 novembre, alors que des entrées de journal ultérieures existent. Cela mérite une clarification documentaire future, mais le registre canonique n'a pas été réécrit dans cette exécution.

## Validation
- QIMA CI #2036 et CodeQL #1962 : SUCCESS sur le HEAD de référence.
- Aucune CI déclenchée pour cette note documentaire.
- Aucun refactoring, suppression ou changement du contrat SQL.

## Suite
Vérifier les contraintes uniques autoritatives, puis faire une revue des tests de contrat et de l'accessibilité du parcours d'offre avant toute modification applicative.
