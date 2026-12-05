# QIMA SECURITY — vérification Run11 (2026-12-05)

Référence commune : PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.
Fichier inspecté : `lib/decision-tree/server.ts`, blob `649cdb02028aa1bbd1c81def5d2da623feaa18e4`.

## Constats directement observés

- `getTenantForUser(userId)` filtre `dt_memberships` par `user_id`, puis utilise `limit(1).maybeSingle()` sans ordre explicite (lignes 21–24).
- `loadPublishedTree()` et `createDecisionSession()` acceptent un `DecisionContext` optionnel. Si fourni, `userId` et `tenantId` sont repris directement par ces helpers (lignes 28–33 et 80–85).
- `getProductMastersForNode()` vérifie l'utilisateur et l'existence d'un membership, puis filtre `product_masters` par `subcategory_id` et `status`, sans filtre applicatif explicite `tenant_id` (lignes 64–76).

## Limites de preuve

Ce fichier seul ne montre ni les appelants complets, ni le schéma effectif, ni les policies RLS appliquées à la requête. Le code observé ne prouve donc pas une lecture inter-tenant exploitable. Le modèle de propriété de `product_masters` (global ou tenant-scoped) reste à établir à partir d'une migration ou d'un schéma non-production autoritatif.

## Suite défensive

1. Tracer les appelants des deux helpers et la provenance de chaque `DecisionContext`.
2. Retrouver les migrations/contraintes de `product_masters` et `dt_memberships`.
3. Sur base jetable uniquement, caractériser membership absent, unique et multiple.
4. Ne modifier aucune policy, grant, donnée ou migration Production.

Aucune vulnérabilité confirmée. Aucun test de sécurité exécuté dans cette mission. Rapport documentaire seulement.
