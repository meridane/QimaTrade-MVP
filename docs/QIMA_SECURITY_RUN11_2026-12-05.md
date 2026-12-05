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


## Complément migration — frontière Decision Tree

Migration inspectée : `supabase/migrations/20260829090000_create_decision_tree_v1.sql`, blob `474f03a51c400aeee0757577f5b47b8c9c1a0198`.

- `public.dt_memberships` a une clé primaire composite `(tenant_id, user_id)` (ligne 14) : plusieurs memberships par utilisateur sont structurellement possibles.
- La migration active RLS sur les tables Decision Tree listées (lignes 112–120).
- `dt_has_tenant_access(p_tenant_id)` vérifie le couple `tenant_id` / `auth.uid()` dans `dt_memberships` (lignes 122–135).
- Les policies `dt_trees`, `dt_tree_versions`, `dt_nodes`, `dt_rules`, `dt_sessions`, `dt_observations` et `dt_transitions` imposent cette frontière (lignes 138–162).

Cette migration est une preuve du contrat SQL défini dans le dépôt, pas de l'état actuellement appliqué en Production. La liste des migrations consultée ne contient pas de création de `product_masters`; son origine et son éventuelle propriété tenant restent donc non établies.

Ce résultat renforce l'hypothèse qu'un utilisateur peut avoir plusieurs memberships, mais ne démontre pas que le helper applicatif choisit un tenant incorrect ni qu'une lecture inter-tenant est possible.
