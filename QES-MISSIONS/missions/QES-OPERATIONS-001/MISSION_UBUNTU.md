# QES-OPERATIONS-001 — Operations, installation, recovery and maintenance documentation

- Dépendances PASS obligatoires : QES-ACCEPTANCE-001
- Politique : DOCS_ONLY
- Verdict consolidé : contrôleur Kali uniquement
- Revue indépendante : obligatoire

## Objectif
Write operator documentation for installation, configuration, starting/stopping Kali controller, overnight supervision, monitoring, troubleshooting, logs, backup/restore, recovery, access control, secret handling and maintenance. Use verified commands only.

## Règles
- Source de vérité : `QES-MISSIONS/MISSION_REGISTRY.yml`, branche `chore/qes-mission-control-bootstrap`.
- Vérifier toutes les dépendances PASS avant d'agir.
- Respecter strictement la politique DOCS_ONLY. Modifications de code uniquement dans un worktree/branche isolé autorisé.
- Aucun accès Production, migration partagée, déploiement, merge, redémarrage, opération destructive, secret ou fichier .env.
- Ne créer aucune session OpenCode, ne modifier aucun statut du registre et ne lancer aucune autre mission.
- Préserver les preuves. En cas de décision humaine ou d'accès manquant : arrêter et signaler BLOCKED.

## Critères PASS obligatoires
- [ ] Installation, configuration, troubleshooting, backup, recovery and security procedures are complete.

## Rapport
Inclure UTC, hôte, refs/commits, périmètre, opérations réellement effectuées, tests, chemins/lignes, SHA-256, faits/hypothèses/limites, preuves pour chaque critère et verdict proposé.
Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL.
Aucun PASS sans preuve vérifiable.

## Auditeur indépendant Ubuntu
Consigne d'abord ton analyse indépendante avant de lire le rapport Kali. Vérifie séparément les preuves, tests, chemins, hashes et critères. Pour les changements de code, audite le worktree autorisé sans écraser le travail Kali. Signale les divergences. Ne modifie pas le registre. Retourne le rapport entre marqueurs :
<!-- QES_REPORT_START -->
[rapport]
<!-- QES_REPORT_END -->
