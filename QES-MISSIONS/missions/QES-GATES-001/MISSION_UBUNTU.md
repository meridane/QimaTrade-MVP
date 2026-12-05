# QES-GATES-001 — Revue indépendante Ubuntu

- Dépendance PASS : QES-RESULTS-001
- Politique : DEVELOPMENT_BRANCH_ONLY
- Revue indépendante obligatoire.

Vérifie le moteur de gate séquentiel dans le worktree autorisé. Confirme par tests que seul un verdict consolidé PASS du contrôleur débloque la mission suivante. PARTIAL_PASS, BLOCKED, FAIL, absence de preuve, timeout, divergence ou rapport invalide doivent arrêter la file. Vérifie qu'un agent ne peut ni modifier le registre ni lancer une autre mission. Vérifie persistance, audit trail, reprise et tests négatifs. Aucun merge, déploiement, accès Production, migration partagée, redémarrage ou création de session.

Critères PASS :
- [ ] Seul PASS consolidé débloque la mission suivante.
- [ ] PARTIAL_PASS, BLOCKED, FAIL, preuves manquantes et verdicts divergents arrêtent la progression.
- [ ] Aucun agent ne peut démarrer la mission suivante directement.
- [ ] Les transitions sont persistées et auditables.

Rapport avec UTC, commit, commandes, résultats, chemins et SHA-256. Verdict proposé : PASS / PARTIAL_PASS / BLOCKED / FAIL.

<!-- QES_REPORT_START -->
[rapport]
<!-- QES_REPORT_END -->
