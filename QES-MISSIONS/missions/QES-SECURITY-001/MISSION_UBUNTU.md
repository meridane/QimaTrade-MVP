# QES-SECURITY-001 — Security hardening, secret handling and least-privilege review

- Dépendances PASS obligatoires : QES-DISPATCHER-001, QES-RESULTS-001, QES-GATES-001
- Politique : READ_ONLY_THEN_DEVELOPMENT_BRANCH_ONLY
- Verdict consolidé : contrôleur Kali uniquement
- Revue indépendante : obligatoire

## Objectif
Audit threat model, secret flows, logging/redaction, GitHub permissions, OpenCode API authentication, localhost binding, SSH restrictions, dependency risks and least privilege. Never print secrets. Make only scoped branch-local fixes. Credential rotation requires operator authorization.

## Règles
- Source de vérité : `QES-MISSIONS/MISSION_REGISTRY.yml`, branche `chore/qes-mission-control-bootstrap`.
- Vérifier toutes les dépendances PASS avant d'agir.
- Respecter strictement la politique READ_ONLY_THEN_DEVELOPMENT_BRANCH_ONLY. Modifications de code uniquement dans un worktree/branche isolé autorisé.
- Aucun accès Production, migration partagée, déploiement, merge, redémarrage, opération destructive, secret ou fichier .env.
- Ne créer aucune session OpenCode, ne modifier aucun statut du registre et ne lancer aucune autre mission.
- Préserver les preuves. En cas de décision humaine ou d'accès manquant : arrêter et signaler BLOCKED.

## Critères PASS obligatoires
- [ ] No credentials are committed, logged or included in reports.
- [ ] GitHub and OpenCode access use least privilege.
- [ ] SSH and API exposure are restricted and verified.
- [ ] Threat model and secret rotation procedure are documented.

## Rapport
Inclure UTC, hôte, refs/commits, périmètre, opérations réellement effectuées, tests, chemins/lignes, SHA-256, faits/hypothèses/limites, preuves pour chaque critère et verdict proposé.
Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL.
Aucun PASS sans preuve vérifiable.

## Auditeur indépendant Ubuntu
Consigne d'abord ton analyse indépendante avant de lire le rapport Kali. Vérifie séparément les preuves, tests, chemins, hashes et critères. Pour les changements de code, audite le worktree autorisé sans écraser le travail Kali. Signale les divergences. Ne modifie pas le registre. Retourne le rapport entre marqueurs :
<!-- QES_REPORT_START -->
[rapport]
<!-- QES_REPORT_END -->
