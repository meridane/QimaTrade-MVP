# QES-DISPATCHER-001 — Build one Kali-hosted Python controller for existing Kali and Ubuntu OpenCode sessions

- Statut initial dans le registre : PLANNED
- Dépendances PASS obligatoires : QA486-RECONCILIATION, QES-MISSION-CONTROL-001, QES-EVENTBUS-001, QES-WORKERS-001
- Politique : DEVELOPMENT_BRANCH_ONLY
- Verdict consolidé : contrôleur Kali uniquement
- Revue indépendante : obligatoire (Kali et Ubuntu)
- Dossier de mission : `QES-MISSIONS/missions/QES-DISPATCHER-001/`

## Objectif
Complete the single Kali-hosted dispatcher. Read mission definitions from the pinned GitHub branch; verify immutable prompt hashes; use only configured pre-existing Kali/Ubuntu OpenCode sessions; deliver through localhost API and SSH relay. Persist intent before dispatch. On timeout reconcile session history before retry. Never create sessions or install a permanent Ubuntu dispatcher.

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
- [ ] Kali is the only permanent controller host.
- [ ] Ubuntu is reached through SSH/API; no permanent Ubuntu dispatcher is installed.
- [ ] Only pinned pre-existing OpenCode session IDs are used.
- [ ] Mission delivery is durable and duplicate-safe.
- [ ] No prompt is resent after an ambiguous timeout without reconciliation.

## Format du rapport
Le rapport doit inclure hôte, UTC, commit/ref, périmètre, opérations réellement effectuées, commandes/tests, chemins/lignes, SHA-256, faits/hypothèses/limites, critères ci-dessus cochés uniquement avec preuves, divergences et verdict proposé.
Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL

Aucun PASS sans preuve reproductible pour chaque critère.

## Instructions — auditeur indépendant Ubuntu
1. Commencer par une analyse indépendante du périmètre et des exigences, sans lire le rapport Kali avant d'avoir consigné les constats indépendants.
2. Vérifier les références, chemins, commits, preuves, tests et résultats de manière indépendante.
3. Pour une mission de développement, auditer les changements Kali dans le worktree/branche autorisé ; ne pas écraser ni modifier le travail principal.
4. Rejouer les tests pertinents lorsque cela est sûr et permis. Vérifier chaque critère PASS avec des preuves.
5. Signaler les divergences et les critères non démontrés. Ne jamais accorder PASS par complaisance.
6. Inclure le rapport complet entre les marqueurs exacts :
<!-- QES_REPORT_START -->
[rapport Markdown]
<!-- QES_REPORT_END -->
