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

## Instructions — agent principal Kali
1. Vérifier que les dépendances sont toutes PASS dans le registre. Si non, ne pas exécuter les phases de travail : rapporter BLOCKED.
2. Lire la documentation QES existante et le contexte du projet sans extrapoler.
3. Complete the single Kali-hosted dispatcher. Read mission definitions from the pinned GitHub branch; verify immutable prompt hashes; use only configured pre-existing Kali/Ubuntu OpenCode sessions; deliver through localhost API and SSH relay. Persist intent before dispatch. On timeout reconcile session history before retry. Never create sessions or install a permanent Ubuntu dispatcher.
4. Produire les livrables et tests exigés par les critères.
5. Préparer le rapport complet. Ne pas publier ni modifier le registre : le contrôleur est l'unique publisher.
6. Inclure le rapport entre les marqueurs exacts :
<!-- QES_REPORT_START -->
[rapport Markdown]
<!-- QES_REPORT_END -->
