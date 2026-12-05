# QES-DECISIONS-001 — Resolve QES architecture decisions D1-D6 and human approval Q1

- Statut initial dans le registre : BLOCKED
- Dépendances PASS obligatoires : QA486-RECONCILIATION
- Politique : ANALYSIS_ONLY
- Verdict consolidé : contrôleur Kali uniquement
- Revue indépendante : obligatoire (Kali et Ubuntu)
- Dossier de mission : `QES-MISSIONS/missions/QES-DECISIONS-001/`

## Objectif
Prepare decision records for D1-D6 with options, evidence, trade-offs, consequences and recommendation. Identify Q1 precisely and prepare a clear operator decision request. Do not decide D1-D6 on behalf of the operator if governance requires human ownership. Do not mark Q1 approved/rejected without explicit operator evidence. If Q1 is absent, report BLOCKED and list exactly what the operator must answer.

## Périmètre et règles
- Source de vérité : `QES-MISSIONS/MISSION_REGISTRY.yml` sur la branche `chore/qes-mission-control-bootstrap`.
- Examiner le dépôt, les décisions approuvées et les preuves nécessaires avant toute action.
- N'effectuer que les opérations compatibles avec la politique ANALYSIS_ONLY.
- Pour les changements de code, utiliser un worktree/branche isolé et ne modifier que les fichiers strictement nécessaires.
- Ne jamais modifier Production, une base partagée, des secrets ou des fichiers .env.
- Aucun merge, déploiement, migration distante, redémarrage ou opération destructive.
- Ne créer aucune session OpenCode et ne lancer aucune autre mission.
- Ne jamais modifier le registre ni déclarer soi-même la mission suivante READY.
- Préserver les preuves précédentes et journaliser chaque tentative.
- Si une décision humaine, un accès, une autorisation ou un secret est nécessaire, arrêter et proposer BLOCKED.

## Critères PASS (tous obligatoires)
- [ ] Each D1-D6 decision has options, evidence, trade-offs, owner and recorded decision.
- [ ] Q1 is explicitly approved or rejected by the operator.
- [ ] No agent invents or assumes human approval.

## Format du rapport
Le rapport doit inclure hôte, UTC, commit/ref, périmètre, opérations réellement effectuées, commandes/tests, chemins/lignes, SHA-256, faits/hypothèses/limites, critères ci-dessus cochés uniquement avec preuves, divergences et verdict proposé.
Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL

Aucun PASS sans preuve reproductible pour chaque critère.

## Instructions — agent principal Kali
1. Vérifier que les dépendances sont toutes PASS dans le registre. Si non, ne pas exécuter les phases de travail : rapporter BLOCKED.
2. Lire la documentation QES existante et le contexte du projet sans extrapoler.
3. Prepare decision records for D1-D6 with options, evidence, trade-offs, consequences and recommendation. Identify Q1 precisely and prepare a clear operator decision request. Do not decide D1-D6 on behalf of the operator if governance requires human ownership. Do not mark Q1 approved/rejected without explicit operator evidence. If Q1 is absent, report BLOCKED and list exactly what the operator must answer.
4. Produire les livrables et tests exigés par les critères.
5. Préparer le rapport complet. Ne pas publier ni modifier le registre : le contrôleur est l'unique publisher.
6. Inclure le rapport entre les marqueurs exacts :
<!-- QES_REPORT_START -->
[rapport Markdown]
<!-- QES_REPORT_END -->
