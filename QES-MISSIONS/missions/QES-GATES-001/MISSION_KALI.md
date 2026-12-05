# QES-GATES-001 — Enforce a registry-driven PASS-only sequential mission gate

- Statut initial dans le registre : PLANNED
- Dépendances PASS obligatoires : QES-RESULTS-001
- Politique : DEVELOPMENT_BRANCH_ONLY
- Verdict consolidé : contrôleur Kali uniquement
- Revue indépendante : obligatoire (Kali et Ubuntu)
- Dossier de mission : `QES-MISSIONS/missions/QES-GATES-001/`

## Objectif
Implement registry-driven sequential state machine. Only controller-computed consolidated PASS may mark mission PASS and set exactly the next dependency-satisfied mission READY. PARTIAL_PASS/BLOCKED/FAIL/missing evidence/timeout/divergence stop. Agents cannot edit registry state or trigger next mission. Persist auditable transitions.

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
- [ ] Only PASS unlocks the next mission.
- [ ] PARTIAL_PASS, BLOCKED, FAIL, missing evidence and conflicting verdicts halt progression.
- [ ] The next mission cannot be started by an agent directly.
- [ ] State transitions are persisted and auditable.

## Format du rapport
Le rapport doit inclure hôte, UTC, commit/ref, périmètre, opérations réellement effectuées, commandes/tests, chemins/lignes, SHA-256, faits/hypothèses/limites, critères ci-dessus cochés uniquement avec preuves, divergences et verdict proposé.
Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL

Aucun PASS sans preuve reproductible pour chaque critère.

## Instructions — agent principal Kali
1. Vérifier que les dépendances sont toutes PASS dans le registre. Si non, ne pas exécuter les phases de travail : rapporter BLOCKED.
2. Lire la documentation QES existante et le contexte du projet sans extrapoler.
3. Implement registry-driven sequential state machine. Only controller-computed consolidated PASS may mark mission PASS and set exactly the next dependency-satisfied mission READY. PARTIAL_PASS/BLOCKED/FAIL/missing evidence/timeout/divergence stop. Agents cannot edit registry state or trigger next mission. Persist auditable transitions.
4. Produire les livrables et tests exigés par les critères.
5. Préparer le rapport complet. Ne pas publier ni modifier le registre : le contrôleur est l'unique publisher.
6. Inclure le rapport entre les marqueurs exacts :
<!-- QES_REPORT_START -->
[rapport Markdown]
<!-- QES_REPORT_END -->
