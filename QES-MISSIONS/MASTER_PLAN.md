# QES — Plan directeur de construction

> Source de pilotage : `MISSION_REGISTRY.yml`  
> Dépôt de coordination : `meridane/QimaTrade-MVP`  
> Branche de travail actuelle : `chore/qes-mission-control-bootstrap`  
> Statut du plan : BASELINE — à maintenir à jour avec les preuves de chaque mission.

## 1. Objectif

Construire QES (Qima Engineering Supervisor) comme un système fiable de pilotage de missions techniques, avec un contrôleur Python unique sur Kali, deux agents OpenCode préexistants (Kali et Ubuntu), des missions versionnées dans GitHub, des rapports vérifiables et une progression strictement conditionnée par les verdicts.

Ce plan est un backlog directeur. Les missions restent non exécutables tant que leur périmètre, leurs preuves attendues, leurs interdictions et leurs critères PASS ne sont pas définis dans leur fiche individuelle.

## 2. Règle de progression non négociable

1. Une seule mission QES active à la fois.
2. Kali et Ubuntu peuvent contribuer en parallèle à la même mission si la fiche décrit explicitement leurs rôles et l'ordre de dépendance.
3. Les deux rapports sont distincts. Un agent ne peut pas valider son propre travail comme verdict final.
4. Le contrôleur ne marque PASS que si tous les critères obligatoires sont démontrés, que les artefacts existent, que leurs empreintes sont vérifiées et que les vérifications indépendantes requises sont terminées.
5. `PARTIAL_PASS`, `BLOCKED`, `FAIL`, absence de rapport, rapport incomplet, timeout ou divergence = arrêt. La mission suivante reste verrouillée.
6. Après un échec, les agents doivent diagnostiquer la cause, proposer une correction dans le périmètre autorisé, appliquer cette correction si elle est autorisée, puis rejouer les contrôles concernés. Chaque tentative est journalisée.
7. Aucun contournement automatique du gate. Si le blocage dépend d'une décision humaine, d'un secret, d'un droit, d'un accès distant, d'un budget ou d'une autorisation, le contrôleur s'arrête et demande l'intervention de l'opérateur.
8. PASS ne signifie jamais autorisation de merger, déployer, appliquer une migration ou toucher Production. Ces actions restent soumises à une autorisation explicite séparée.

## 3. Tableau maître des missions

Les états ci-dessous reflètent les informations disponibles au moment de la création du plan. Ils ne remplacent pas les rapports et preuves canoniques. Les missions PLANIFIÉES ne peuvent pas être lancées avant que leur fiche soit créée et validée.

| Ordre | Mission | Domaine / résultat attendu | Kali | Ubuntu | Dépend de | État initial |
|---:|---|---|---|---|---|---|
| 0 | M27.2.6-RECONCILIATION | Vérifier et archiver les preuves du test runtime déjà annoncé 15/15 sur les deux hôtes ; ne pas relancer les tests interdits | preuves locales | preuves locales | — | EVIDENCE_RECORDED — audit des artefacts requis |
| 1 | QA485-SCOPE-CORRECTION | Conserver le verdict historique BLOCKED et documenter le mauvais périmètre initial sans réécrire l'historique | rapport QA485 | rapport QA485 | 0 | BLOCKED — historique conservé |
| 2 | QA486-RECONCILIATION | Réconcilier QES Core / QimaTrade, les quatre mécanismes d'idempotence et vérifier indépendamment les preuves Kali | recherche principale + rapport corrigé | recherche indépendante + Phase B | 0, 1 | IN_PROGRESS — PARTIAL_PASS proposé |
| 3 | QES-DECISIONS-001 | Résoudre les décisions d'architecture D1–D6 et la décision humaine Q1 ; enregistrer décisions, options, impacts et approbations | analyse technique | revue contradictoire | 2 | BLOCKED_BY_HUMAN / à instruire |
| 4 | QES-BASELINE-001 | Établir l'inventaire canonique des dépôts, branches, worktrees, services, composants, propriétaires et frontières QES/QimaTrade | inventaire Kali | inventaire Ubuntu | 3 | PLANNED |
| 5 | QES-ARCHITECTURE-001 | Stabiliser architecture cible, composants, contrats, flux, responsabilités, ADR et diagrammes | proposition | revue indépendante | 4 | PLANNED |
| 6 | QES-DATA-001 | Stabiliser le modèle de données QES, migrations SQLite, compatibilité, contraintes, versionnement et stratégie de sauvegarde | implémentation/revue | audit indépendant | 5 | PLANNED |
| 7 | QES-MISSION-CONTROL-001 | Finaliser cycle de vie mission/tâche, états, leases, mutations, idempotence, reprise et invariants | implémentation | audit/tests indépendants | 6 | PLANNED |
| 8 | QES-EVENTBUS-001 | Finaliser EventBus, contrats d'événements, déduplication, persistance, replay, DLQ et rétention | implémentation | audit/tests indépendants | 6, 7 | PLANNED |
| 9 | QES-WORKERS-001 | Finaliser workers, heartbeat, lease expiry, retries, cancellation, supervision et arrêt propre | implémentation | audit/tests indépendants | 7, 8 | PLANNED |
| 10 | QES-DISPATCHER-001 | Construire le contrôleur Python unique Kali : GitHub fetch, pinning des sessions, dispatch SSH/API, journal durable, anti-double-envoi et reprise | propriétaire / implémentation | cible distante existante, sans dispatcher permanent | 2, 7, 8, 9 | PLANNED |
| 11 | QES-RESULTS-001 | Attendre la fin, récupérer les réponses complètes, collecter les rapports, vérifier SHA-256 et publier les livrables sur GitHub | orchestration | rapport et artefacts | 10 | PLANNED |
| 12 | QES-GATES-001 | Implémenter le registre de missions et le verrou PASS-only ; interdire toute mission suivante si le verdict final n'est pas PASS | contrôleur | seconde revue | 10, 11 | PLANNED |
| 13 | QES-SELF-REPAIR-001 | Définir boucle de diagnostic/correction/retest bornée, journal des tentatives, limites d'autonomie et escalade humaine | orchestration | analyse indépendante des corrections | 12 | PLANNED |
| 14 | QES-SECURITY-001 | Revoir secrets, permissions, SSH, OpenCode API, GitHub token, redaction, moindre privilège et threat model | audit | audit croisé | 10, 11, 12 | PLANNED |
| 15 | QES-OBSERVABILITY-001 | Centraliser logs structurés, traces, événements, métriques, coûts/temps, erreurs et audit trail | implémentation | vérification | 7–14 | PLANNED |
| 16 | QES-RECOVERY-001 | Tester reprise après crash, redémarrage contrôlé, état durable, idempotence, sauvegarde/restauration et absence de duplication | tests Kali | tests Ubuntu | 7–15 | PLANNED |
| 17 | QES-INTEGRATION-001 | Exécuter les scénarios intégrés multi-agents et vérifier les contrats de bout en bout dans un environnement non-Production | exécution | exécution indépendante | 14–16 | PLANNED |
| 18 | QES-ACCEPTANCE-001 | Réaliser la recette fonctionnelle et technique, vérifier tous les critères d'acceptation et clôturer les risques | preuves | validation indépendante | 17 | PLANNED |
| 19 | QES-OPERATIONS-001 | Documenter installation, configuration, procédures, dépannage, rotation des secrets, sauvegardes et maintenance | rédaction | revue | 18 | PLANNED |
| 20 | QES-RELEASE-001 | Préparer le paquet de livraison et le plan de mise en service ; aucune mise en Production sans approbation explicite | préparation | audit final | 19 | PLANNED |

## 4. Domaines à ne pas confondre

- **QES Core** : moteur de supervision, missions, workers, EventBus, dispatch, audit et orchestration.
- **QimaTrade-MVP** : application métier distincte. Ses tables PostgreSQL, Action Engine et contrats ne deviennent pas des composants QES par simple proximité documentaire.
- **n8n / anciens prototypes** : références historiques à inventorier ; ne pas les considérer comme architecture cible sans décision ADR.
- **Contrôleur Python** : outil d'orchestration sur Kali ; il n'est pas un second moteur QES et ne doit pas créer une session OpenCode.

## 5. Critères obligatoires pour PASS

Une mission ne peut passer à PASS que si :
- tous les critères de sa fiche sont cochés par des preuves ;
- les tests exigés ont réellement été exécutés et leurs résultats conservés ;
- les chemins, commits/refs et SHA-256 sont vérifiables ;
- le rapport Kali est présent si Kali est assigné ;
- le rapport Ubuntu est présent si Ubuntu est assigné ;
- les divergences sont résolues ou explicitement classées comme non bloquantes selon la fiche ;
- l'auditeur indépendant a terminé sa revue lorsqu'elle est requise ;
- aucune violation des contraintes n'a été détectée ;
- le verdict consolidé est signé par le contrôleur à partir des preuves, et non recopié depuis le verdict d'un agent.

## 6. Politique de correction autonome

En cas de FAIL ou PARTIAL_PASS :
1. Geler la progression et conserver l'état de la mission.
2. Collecter les logs, rapports et artefacts sans écraser les preuves précédentes.
3. Classer la cause : défaut technique, test manquant, preuve manquante, divergence, environnement, autorisation humaine.
4. Demander à Kali une analyse de cause racine ; Ubuntu réalise une contre-analyse indépendante.
5. Si une correction est autorisée par la fiche, la réaliser sur une branche/worktree de développement isolé.
6. Ajouter un rapport de correction et les tests de non-régression.
7. Refaire uniquement les contrôles nécessaires, puis la revue indépendante.
8. Réévaluer le verdict. Pas de PASS par simple absence d'erreur.
9. Après 3 cycles infructueux, ou immédiatement si une intervention humaine est requise, passer en BLOCKED et notifier l'opérateur. Le nombre de cycles peut être augmenté explicitement dans la fiche de mission.

## 7. Gouvernance et sécurité

Interdictions par défaut :
- Production et bases distantes ;
- application de migrations sur une base partagée ;
- déploiement, merge, release ou redémarrage de services ;
- création de sessions OpenCode ;
- modification de secrets ou affichage de credentials ;
- suppression ou écrasement de preuves ;
- lancement d'une mission suivante sans PASS consolidé.

Les missions de développement peuvent autoriser des modifications de code dans une branche isolée. Elles doivent préciser les chemins autorisés, les tests, les limites et le plan de retour arrière. En l'absence de cette précision, le mode est READ-ONLY.

## 8. Mise à jour du plan

Toute nouvelle mission doit être ajoutée d'abord à `MISSION_REGISTRY.yml`, puis à ce tableau, avec :
- identifiant unique ;
- objectif et livrables ;
- dépendances ;
- rôles Kali/Ubuntu ;
- périmètre et interdictions ;
- critères PASS ;
- preuves attendues ;
- politique de correction ;
- état et historique.

Le contrôleur lit le registre comme source de vérité. Ce document est la vue lisible par l'opérateur.
