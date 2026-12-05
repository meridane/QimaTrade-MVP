# QES-INTEGRATION-001 — End-to-end multi-agent integration tests in non-Production environment

- Dépendances PASS obligatoires : QES-RECOVERY-001
- Politique : TEST_ENVIRONMENT_ONLY
- Verdict consolidé : contrôleur Kali uniquement
- Revue indépendante : obligatoire

## Objectif
Run end-to-end tests in isolated non-Production environment with test fixtures. Cover happy path, PARTIAL_PASS, BLOCKED, FAIL, timeout, duplicate delivery, partial agent delivery, recovery and report integrity. No Production access or destructive live action.

## Règles
- Source de vérité : `QES-MISSIONS/MISSION_REGISTRY.yml`, branche `chore/qes-mission-control-bootstrap`.
- Vérifier toutes les dépendances PASS avant d'agir.
- Respecter strictement la politique TEST_ENVIRONMENT_ONLY. Modifications de code uniquement dans un worktree/branche isolé autorisé.
- Aucun accès Production, migration partagée, déploiement, merge, redémarrage, opération destructive, secret ou fichier .env.
- Ne créer aucune session OpenCode, ne modifier aucun statut du registre et ne lancer aucune autre mission.
- Préserver les preuves. En cas de décision humaine ou d'accès manquant : arrêter et signaler BLOCKED.

## Critères PASS obligatoires
- [ ] Happy path, failure, timeout, duplicate, partial delivery and recovery scenarios pass.
- [ ] Both agent reports and consolidated verdict are reproducible.

## Rapport
Inclure UTC, hôte, refs/commits, périmètre, opérations réellement effectuées, tests, chemins/lignes, SHA-256, faits/hypothèses/limites, preuves pour chaque critère et verdict proposé.
Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL.
Aucun PASS sans preuve vérifiable.

## Auditeur indépendant Ubuntu
Consigne d'abord ton analyse indépendante avant de lire le rapport Kali. Vérifie séparément les preuves, tests, chemins, hashes et critères. Pour les changements de code, audite le worktree autorisé sans écraser le travail Kali. Signale les divergences. Ne modifie pas le registre. Retourne le rapport entre marqueurs :
<!-- QES_REPORT_START -->
[rapport]
<!-- QES_REPORT_END -->
