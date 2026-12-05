# QIMA SECURITY review — 6 décembre 2026, Run11

Référence examinée : PR #26, HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Branche d'audit : `work/qima-security-run11-20261206-0058`, créée directement depuis ce HEAD.

## Éléments vérifiés dans le code

Fichier `lib/decision-tree/server.ts` :

- `getTenantForUser(userId)` filtre `dt_memberships` par `user_id`, puis applique `limit(1).maybeSingle()` sans ordre explicite.
- `loadPublishedTree()` et `createDecisionSession()` acceptent un `DecisionContext` optionnel. Lorsque le contexte est fourni, `userId` et `tenantId` sont utilisés directement par ces helpers.
- `getProductMastersForNode()` authentifie l'utilisateur et exige un membership, puis interroge `product_masters` par `subcategory_id` et `status`, sans filtre applicatif explicite `tenant_id`.

La migration Decision Tree déjà identifiée, `supabase/migrations/20260829090000_create_decision_tree_v1.sql`, définit des tables `dt_*` avec RLS et une fonction de vérification d'accès tenant. Cela décrit le contenu versionné de cette migration, pas l'état effectif de Production.

## Conclusion limitée

Constats confirmés dans le code : sélection implicite d'un membership et absence de filtre tenant explicite dans la requête Product Masters examinée.

Non démontrés : fuite inter-tenant, contournement RLS, absence de policy en Production ou exposition non autorisée. Le modèle de propriété de `product_masters` (catalogue global ou tenant-scoped), les migrations qui le créent et les appelants du contexte doivent être établis avant toute correction.

## Contrôles et restrictions

- Revue statique seulement ; aucun test d'accès inter-tenant n'a été exécuté dans cette mission.
- Aucun secret, grant, policy, migration ou donnée Supabase Production modifié.
- Aucun déploiement, merge ou changement de protection.
- Le registre canonique n'a pas été réécrit ; ce journal compagnon est append-only.

## Prochaine étape

Retrouver la migration/DDL autoritative de `product_masters`, puis tracer tous les appelants qui construisent `DecisionContext`. Ne pas modifier l'autorisation avant d'avoir établi le contrat métier du catalogue.
