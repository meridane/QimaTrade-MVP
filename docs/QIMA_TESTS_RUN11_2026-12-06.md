# QIMA TESTS — 6 décembre 2026, 15:49 KST

## Référence
HEAD PR #26 : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Test de contrat : `tests/sql/test-create-offer-tenant-idempotency-scope-contract.sh`.
Runtime : `tests/sql/create-offer-runtime.sql`.

## Couverture vérifiée par lecture
Le script statique vérifie la signature ordonnée à 18 paramètres, un verrou consultatif tenant + clé, le verrou avant la lecture, le filtre tenant + clé, `FOR UPDATE`, le hash de requête, le rejet `IDEMPOTENCY_KEY_REUSE`, la persistance/mise à jour tenant-scoped et le mapping ordonné des 15 arguments de `create_offer_v1()`.

Il exige aussi le scénario runtime `fixture-same-key-two-tenants`, les rejeux indépendants des deux tenants et le rejet d'un payload modifié sans affecter l'autre tenant.

La CI de référence expose en outre des tests d'intégration et de concurrence, des rejeux isolés Product Master/Demand/provider actor, des validations sans écriture (devise, prix non fini), les valeurs par défaut et les ACL.

## Lacune candidate, non encore spécifiée
Le RPC valide Product Master actif, Demand existante et action publiée avant de consulter la clé d'idempotence. Un rejeu exact après changement de l'une de ces dépendances pourrait donc suivre un chemin différent du premier appel. Le comportement attendu (retour du résultat initial ou revalidation) est un contrat métier à définir ; aucun test ne doit imposer l'un des deux sans cette décision.

## Exécution
- QIMA CI #2036 : SUCCESS sur le HEAD de référence ; jobs PostgreSQL 16 et 17.6 réussis.
- Le script contractuel a été lu mais n'a pas été exécuté localement dans cette intervention.
- Aucun test nouveau ajouté ; aucune duplication introduite.

## Suite
Faire valider la sémantique de rejeu, puis écrire un test transactionnel isolé qui modifie une dépendance entre la création initiale et le rejeu. Vérifier le résultat exact et l'absence de seconde écriture sur PostgreSQL 16 et 17.6.
