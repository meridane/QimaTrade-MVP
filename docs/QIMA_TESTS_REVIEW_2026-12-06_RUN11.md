# QIMA TESTS review — 6 décembre 2026, Run11

Référence : PR #26, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Branche : `work/qima-tests-run11-20261206-0058`, créée depuis ce HEAD.

## Couverture CREATE_OFFER observée

Dans `tests/e2e/create-offer-route-contract.spec.ts`, le helper de simulation expose `createOfferRpcTransportFailureAfterCommit` et un état de replay durable simulé. Les cas QA304/QA305 ont déjà été consignés dans le registre historique comme scénarios de perte de réponse après commit et de réutilisation de clé avec payload différent.

Les tests et résultats ne doivent pas être dupliqués : le job Verify de QIMA CI #2036 a réussi avec 435 tests Playwright. Les logs détaillés précédemment associés à ce run identifient QA304 et QA305 comme réussis. Les résultats SQL PostgreSQL 16 (48/48) et 17.6 (33/33) sont également enregistrés dans la clôture historique.

## Décision

Aucun nouveau test QA304/QA305 ajouté. La prochaine recherche doit cibler un parcours différent, en partant des branches de récupération après erreur et des assertions de non-écriture, et vérifier d'abord qu'aucun scénario équivalent n'existe déjà.

## Validation de cette modification

- Changement documentaire uniquement.
- Aucun test local exécuté pendant cette mission.
- Aucun nouveau workflow push attendu si le workflow conserve `paths-ignore: docs/**`.
- Les résultats de CI #2036 concernent le HEAD de PR, pas ce commit documentaire.

## Prochaine étape

Faire l'inventaire des scénarios E2E/SQL de récupération et comparer les assertions de persistance avant de proposer un test nouveau. Toute nouvelle caractérisation doit utiliser un environnement jetable et rollback.
