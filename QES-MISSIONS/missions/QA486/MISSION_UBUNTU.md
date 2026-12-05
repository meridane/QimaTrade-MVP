# QA486 — Ubuntu : audit indépendant et validation des preuves Kali

## Objectif

Réaliser une recherche indépendante sur l'origine des références QA485, puis vérifier les preuves
produites par Kali. Ubuntu est l'auditeur indépendant : il ne doit pas recopier le raisonnement Kali.

## Contraintes obligatoires

- READ-ONLY.
- Aucun accès Production ou connexion Supabase.
- Aucune modification de code, migration, configuration ou base.
- Aucun commit, push, merge, déploiement ou redémarrage.
- Ne pas toucher aux sessions OpenCode existantes.
- Ne pas lire le rapport Kali avant d'avoir terminé et consigné la Phase A.
- Ne pas inventer de preuves.
- Le seul livrable autorisé est le rapport dans l'espace de rapports prévu.

## Phase A — Recherche indépendante (avant lecture du rapport Kali)

Rechercher sur Ubuntu :
- l'origine documentaire de `public.idempotency_keys` ;
- les références à `execute_create_offer_v1`, `create_offer` et `Action Engine` ;
- les migrations et contrats d'idempotence réels ;
- les worktrees, rapports et documents d'architecture pertinents.

Distinguer :
- absence sur cet hôte ;
- absence dans un dépôt ou ref précis ;
- absence dans l'historique local recherché ;
- absence Production, qui ne peut pas être affirmée sans accès autorisé.

Cartographier séparément :
1. `creation_idempotency_key`
2. `qes_mission_mutations.idempotency_key`
3. table EventBus rapportée comme `idempotency_keys` ou `qes_idempotency_keys`
4. éventuelle table PostgreSQL `public.idempotency_keys`

Pour chaque objet : chemins, lignes, type de stockage, contraintes et comportement démontrés.

Consigner les résultats indépendants avant de lire le rapport Kali.

## Phase B — Vérification du relais Kali

Quand le rapport et les artefacts Kali sont disponibles dans GitHub :
- vérifier leurs SHA-256 ;
- retrouver les fichiers sources dans le périmètre annoncé ;
- vérifier chemins, lignes et contenus ;
- identifier les éléments absents ou non reproductibles ;
- comparer les résultats avec la recherche indépendante Ubuntu ;
- signaler toute contradiction ou confusion QES Core / QimaTrade.

Ne pas accepter un rapport comme preuve sans vérifier les artefacts sources cités.

## Rapport

Produire `reports/QA486/QA486_UBUNTU_REPORT.md` selon `REPORT_TEMPLATE.md`.

Inclure :
- résultats Phase A consignés avant lecture Kali ;
- date UTC, hôte, périmètre et refs inspectées ;
- commandes de recherche ;
- chemins, lignes et SHA-256 ;
- vérification des preuves Kali ;
- divergences et limites ;
- faits / hypothèses séparés ;
- verdict proposé : PASS, PARTIAL_PASS ou BLOCKED.

Ne pas modifier le statut officiel de QA485.
