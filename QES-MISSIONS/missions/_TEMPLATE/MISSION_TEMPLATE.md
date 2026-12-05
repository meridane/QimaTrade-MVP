# [MISSION-ID] — [Titre]

- Statut initial : PLANNED
- Priorité :
- Dépendances (toutes doivent être PASS) :
- Références Git immuables :
- Responsable du verdict consolidé : contrôleur Kali
- Revue indépendante : obligatoire / non requise (justification)

## 1. Objectif

Décrire le résultat observable attendu.

## 2. Non-objectifs

Lister explicitement ce qui ne doit pas être fait.

## 3. Périmètre exact

- Dépôts :
- Branches / commits :
- Worktrees :
- Chemins autorisés :
- Environnements autorisés :
- Zones non accessibles / non vérifiables :

## 4. Rôles et ordre d'exécution

### Kali — agent principal

Responsabilités, phases, livrables.

### Ubuntu — agent indépendant

Responsabilités, phases, livrables. Si la revue doit être indépendante, préciser ce qui ne peut être lu avant la fin de la phase indépendante.

### Handoff

Préciser les artefacts et conditions nécessaires avant que l'autre agent commence.

## 5. Politique d'exécution

Choisir et détailler :
- READ_ONLY
- ANALYSIS_ONLY
- DESIGN_ONLY
- DEVELOPMENT_BRANCH_ONLY
- TEST_ENVIRONMENT_ONLY
- DOCS_ONLY
- PREPARATION_ONLY

Aucune autorisation implicite de Production, merge, déploiement, migration partagée, redémarrage ou opération destructive.

## 6. Phases ordonnées

Pour chaque phase : objectif, opérations permises, preuves requises, condition de sortie.

## 7. Livrables obligatoires

- Rapport Kali :
- Rapport Ubuntu :
- Rapport consolidé :
- Artefacts :
- Manifeste SHA-256 :
- Logs / traces expurgés :

## 8. Critères de verdict

### PASS

Tous les critères obligatoires sont prouvés, les tests exigés passent, les rapports sont complets, les empreintes sont vérifiées et la revue indépendante est terminée si requise.

### PARTIAL_PASS

Une partie est démontrée, mais au moins un critère obligatoire reste ouvert. Ne débloque jamais la mission suivante.

### BLOCKED

Accès, secret, décision, autorisation ou dépendance humaine requis. Ne pas contourner.

### FAIL

Un critère obligatoire échoue ou une violation est détectée.

## 9. Diagnostic et réparation autonome

- Causes d'échec à rechercher :
- Fichiers/actions modifiables :
- Corrections permises :
- Tests de non-régression :
- Nombre maximal de cycles : 3 par défaut.
- Conditions d'escalade humaine :

Les agents ne peuvent jamais élargir eux-mêmes le périmètre ou les autorisations.

## 10. Sécurité et interdictions

Préciser secrets, données personnelles, Production, services, bases, migrations, commits, pushes, merges, déploiements, redémarrages et opérations destructives.

## 11. Historique des tentatives

Chaque tentative ajoute une entrée horodatée sans écraser les preuves précédentes.

| Attempt | UTC | Cause | Correction | Tests | Revue indépendante | Verdict |
|---:|---|---|---|---|---|---|

## 12. Déclaration finale de l'agent

Indiquer ce qui a été réellement exécuté, ce qui n'a pas été exécuté, les limites et les preuves. Ne jamais déclarer PASS sans preuves.
