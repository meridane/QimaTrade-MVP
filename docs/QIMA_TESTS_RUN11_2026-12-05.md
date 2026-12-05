# QIMA TESTS — réconciliation Run11 (2026-12-05)

Référence : PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Fichier inspecté : `tests/e2e/create-offer-route-contract.spec.ts`, blob `cfec2192c14f4bfeb67048b138550d81beff31ea`.

## Résultat de cartographie

Les cas QA304 et QA305 sont bien invoqués dans la suite E2E actuelle :

- QA304 : première requête enregistrée, perte simulée de réponse après commit (ECONNRESET), retry avec même clé et même payload, rejeu du résultat, compteur de création restant à 1.
- QA305 : même perte après commit, puis retry avec payload modifié ; réponse attendue 400 `IDEMPOTENCY_KEY_REUSE`, résultat initial préservé et aucune deuxième création.

Les blocs de test sont situés vers les lignes 3288–3384 (QA304) et 3386–3483 (QA305) du blob inspecté. La fixture garde l'état de replay en mémoire et compare les entrées RPC.

## Décision

Ne pas ajouter un doublon QA304/QA305. La fixture simule un stockage idempotent local à la suite ; elle caractérise le contrat de route, mais ne remplace pas une preuve d'intégration contre PostgreSQL/PostgREST réel.

## Prochaine vérification utile

Récupérer les logs Playwright détaillés d'une exécution CI associée exactement au SHA de code qui contient ces cas, puis vérifier les noms des tests et leur statut individuel. Ne pas attribuer à ces deux cas le succès d'une campagne ancienne ou d'un autre SHA.

Aucun test n'a été exécuté pendant cette mission. Rapport documentaire seulement.


## Preuve d'exécution Playwright — QIMA CI #2036

Les logs du job `Typecheck, audit, build and browser tests` (job `140098173976`) ont été consultés directement. Le run est associé au SHA `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

- QA304 : test nommé `CREATE_OFFER route does not retry a lost post-commit response and a same-key retry replays the committed result`, résultat **PASS**, test 426, durée 6 ms.
- QA305 : test nommé `CREATE_OFFER route rejects a changed payload after a lost post-commit response without replacing the committed result`, résultat **PASS**, test 427, durée 7 ms.
- Le job Verify termine avec **435 passed (35.7s)**.
- Jobs PostgreSQL 16 et 17.6 : **SUCCESS** dans le même run.

Cela clôt la question de preuve individuelle pour ces deux scénarios sur le SHA du run CI #2036. Cette preuve ne valide pas les nouveaux commits documentaires de cette mission, qui n'ont pas déclenché de CI.
