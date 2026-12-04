# QIMA SECURITY Run54 — clôture du fixture ACL à huit fonctions

Date : 2026-12-03 (KST)  
Dépôt : `meridane/QimaTrade-MVP`  
Branche : `work/qima-security-error-boundary-20261127-0441`  
PR : [#27 SECURITY](https://github.com/meridane/QimaTrade-MVP/pull/27)

## État initial de PR #26

- PR #26 reste OPEN / DRAFT / non fusionnée / mergeable.
- Branche : `fix/create-offer-status-contract`.
- HEAD vérifié : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
- Base : `main`, HEAD `0d35c13db81019867fe9929420b0a6916285fbf6`.
- 2 570 commits en avance, 0 en retard, 312 fichiers modifiés.
- QIMA CI #2036 et CodeQL #1962 : SUCCESS ; Vercel Preview : SUCCESS.
- Registre canonique `docs/QIMA_V1_FUNCTION_REGISTER.md` relu sur ce HEAD : blob `62402d582cf9f60b229b5214745d62507448fed7`, 15 930 lignes, dernière vérification inscrite au 24 novembre 2026.

## Clôture réelle du fixture ACL

La CI [QIMA CI #2520](https://github.com/meridane/QimaTrade-MVP/actions/runs/46939947092), associée au HEAD SECURITY `b2059176d8b6af4912e5aa35962018b07293d9f6`, est **SUCCESS**.

- Verify : SUCCESS ; Playwright **487/487** ; npm audit, TypeScript, build Next.js, Chromium et fixture QIMA : SUCCESS.
- PostgreSQL 16 — job `143671482462` : SUCCESS. Le log contient `function EXECUTE ACL regression PASS` et `covered functions: 8; SECURITY DEFINER owner membership checks: 7`.
- PostgreSQL 17.6 — job `143671483741` : SUCCESS. Le log contient les mêmes deux assertions.
- Les migrations ACL ont été exécutées uniquement dans les bases jetables créées par les runners CI ; le nettoyage des bases a réussi.
- CodeQL [#2441](https://github.com/meridane/QimaTrade-MVP/actions/runs/46939947037) : SUCCESS.
- Statut Vercel du HEAD `b2059176` : SUCCESS.

Les jobs de simulation des échecs de setup/cleanup des transactions préparées terminent en FAILURE intentionnellement ; leurs jobs d'assertion séparés sont SUCCESS. Le job de simulation skipped est SKIPPED intentionnellement et son assertion est SUCCESS. L'ensemble du workflow QIMA CI #2520 conclut SUCCESS.

## Portée exacte du contrôle

Le fixture `tests/sql/function-execute-acl-regression.sql` couvre huit fonctions :

- Sept SECURITY DEFINER avec contrôle de membership direct/indirect des rôles clients.
- Une SECURITY INVOKER, `dt_select_product_master`, contrôlée séparément pour son mode.
- `get_action_definition_v1(text, integer)` conserve `STABLE` et `search_path=public` avant et après les migrations ACL.
- L'identité des propriétaires est comparée avant/après.
- Les droits EXECUTE effectifs et les ACL explicites sont vérifiés pour `anon`, `authenticated` et PUBLIC.

Le runner `tests/sql/run-function-execute-acl-regression.sh` refuse les URL hors loopback `qima_test`, crée une base jetable distincte `qima_acl_test`, exécute le fixture puis supprime cette base.

## Incohérence de libellé workflow

Le log PostgreSQL 17.6 de #2520 affiche encore le nom d'étape « Run seven-function EXECUTE ACL regression on PostgreSQL 17 », alors que le même log affiche le résultat à huit fonctions et sept fonctions SECURITY DEFINER. Il s'agit d'un libellé obsolète, pas d'un échec du test.

Un correctif du seul libellé a été publié séparément sur la branche PERFORMANCE, qui possède déjà les modifications de `.github/workflows/ci.yml` :
- Commit : [`143e02a4`](https://github.com/meridane/QimaTrade-MVP/commit/143e02a4236946dac3365eff8b8616e5c0be2941)
- Fichier : `.github/workflows/ci.yml`
- Ancien libellé remplacé par « Run eight-function EXECUTE ACL regression on PostgreSQL 17 ».
- Le fichier a été relu ; exactement une occurrence remplacée.
- Aucune fusion croisée n'a été effectuée. La nouvelle CI/Vercel de PERFORMANCE reste à confirmer.

## Limites et garanties

- Les tests ACL sont des caractérisations synthétiques sur PostgreSQL jetable ; ils ne prouvent pas l'état réel des rôles, grants ou policies de Supabase Production.
- Aucun risque Production n'est déclaré confirmé sur la seule base de ces fixtures.
- Aucune donnée ou migration Supabase Production, aucun secret, grant, membership, rôle, policy RLS ou clé étrangère Production n'a été modifié.
- Aucun déploiement Production, merge de PR, force-push ou changement de protection n'a été effectué.
- Le blocage métier sur la conservation de l'historique Decision Tree après suppression d'une session reste ouvert.
- Le contrat de rétention de `ActionContext.idempotencyKey` reste à clarifier.

## Prochaine étape

Le fixture ACL à huit fonctions est maintenant validé sur PostgreSQL 16 et 17.6 dans QIMA CI #2520. Continuer l'audit source RLS/RPC et la caractérisation synthétique des memberships transverses sans modifier Supabase Production. Conserver les quatre missions isolées et comparer leurs diffs avant toute intégration.
