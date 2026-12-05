# QES-DATA-001 — Stabilize QES data model, SQLite migrations and schema invariants

- Statut initial dans le registre : PLANNED
- Dépendances PASS obligatoires : QES-ARCHITECTURE-001
- Politique : DEVELOPMENT_BRANCH_ONLY
- Verdict consolidé : contrôleur Kali uniquement
- Revue indépendante : obligatoire (Kali et Ubuntu)
- Dossier de mission : `QES-MISSIONS/missions/QES-DATA-001/`

## Objectif
Implement or complete the canonical QES data model and SQLite migrations in an isolated development branch/worktree only. Define schema versioning, constraints, indexes, uniqueness, compatibility and rollback. Use disposable test databases. Never connect to or migrate shared/Production databases.

## Périmètre et règles
- Source de vérité : `QES-MISSIONS/MISSION_REGISTRY.yml` sur la branche `chore/qes-mission-control-bootstrap`.
- Examiner le dépôt, les décisions approuvées et les preuves nécessaires avant toute action.
- N'effectuer que les opérations compatibles avec la politique DEVELOPMENT_BRANCH_ONLY.
- Pour les changements de code, utiliser un worktree/branche isolé et ne modifier que les fichiers strictement nécessaires.
- Ne jamais modifier Production, une base partagée, des secrets ou des fichiers .env.
- Aucun merge, déploiement, migration distante, redémarrage ou opération destructive.
- Ne créer aucune session OpenCode et ne lancer aucune autre mission.
- Ne jamais modifier le registre ni déclarer soi-même la mission suivante READY.
- Préserver les preuves précédentes et journaliser chaque tentative.
- Si une décision humaine, un accès, une autorisation ou un secret est nécessaire, arrêter et proposer BLOCKED.

## Critères PASS (tous obligatoires)
- [ ] Schema and migration order are reproducible from a clean test database.
- [ ] Constraints, uniqueness, compatibility and rollback behavior are tested.
- [ ] No shared or Production database is modified.

## Format du rapport
Le rapport doit inclure hôte, UTC, commit/ref, périmètre, opérations réellement effectuées, commandes/tests, chemins/lignes, SHA-256, faits/hypothèses/limites, critères ci-dessus cochés uniquement avec preuves, divergences et verdict proposé.
Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL

Aucun PASS sans preuve reproductible pour chaque critère.

## Instructions — agent principal Kali
1. Vérifier que les dépendances sont toutes PASS dans le registre. Si non, ne pas exécuter les phases de travail : rapporter BLOCKED.
2. Lire la documentation QES existante et le contexte du projet sans extrapoler.
3. Implement or complete the canonical QES data model and SQLite migrations in an isolated development branch/worktree only. Define schema versioning, constraints, indexes, uniqueness, compatibility and rollback. Use disposable test databases. Never connect to or migrate shared/Production databases.
4. Produire les livrables et tests exigés par les critères.
5. Préparer le rapport complet. Ne pas publier ni modifier le registre : le contrôleur est l'unique publisher.
6. Inclure le rapport entre les marqueurs exacts :
<!-- QES_REPORT_START -->
[rapport Markdown]
<!-- QES_REPORT_END -->
