# QA486 — Kali : recherche principale et réconciliation

## Objectif

Établir l'origine des références QA485 et déterminer précisément leur périmètre :

- `public.idempotency_keys`
- `execute_create_offer_v1`
- `Action Engine`

La recherche doit distinguer QES Core, QimaTrade-MVP, les worktrees locaux, les anciennes architectures
et les objets éventuellement présents uniquement dans un environnement distant non consulté.

## Contraintes obligatoires

- READ-ONLY sur code, migrations, documents, tests, worktrees et bases locales.
- Aucun accès Production ou connexion Supabase.
- Aucune modification de code ou de migration.
- Aucun commit, push, merge, déploiement ou redémarrage.
- Ne pas toucher aux sessions OpenCode existantes.
- Ne pas considérer une recherche locale comme preuve d'absence dans Production.
- Ne pas exposer de secrets ou fichiers `.env`.
- Le seul livrable autorisé est le rapport dans l'espace de rapports prévu.

## Phase 1 — Recherche dans les espaces locaux Kali

Rechercher les documents ayant introduit les références QA485 :
- mission d'origine ;
- spécification ou contrat ;
- rapports précédents ;
- décisions d'architecture ;
- historiques et branches/worktrees disponibles.

Délimiter les dépôts et chemins réellement examinés. Ne pas faire de recherche destructive.

## Phase 2 — Recherche dans le dépôt GitHub QimaTrade-MVP

Le dépôt de coordination est `meridane/QimaTrade-MVP`.
Examiner le contenu de la branche de travail ou du commit explicitement fourni par l'opérateur.
Ne pas modifier le dépôt.

Vérifier notamment les artefacts d'Action Engine et de Create Offer présents dans ce dépôt.
Ne pas supposer qu'ils sont identiques à une fonction PostgreSQL `execute_create_offer_v1`.

## Phase 3 — Cartographie des mécanismes

Comparer sans les fusionner :
1. `creation_idempotency_key`
2. `qes_mission_mutations.idempotency_key`
3. la table EventBus rapportée sous les noms `idempotency_keys` ou `qes_idempotency_keys`
4. une éventuelle table PostgreSQL `public.idempotency_keys`

Pour chaque mécanisme, documenter uniquement ce qui est prouvé :
- moteur de base de données ;
- chemin et lignes ;
- DDL ou structure ;
- portée d'unicité ;
- hash de requête ;
- comportement de replay ;
- états ;
- TTL/expiration ;
- tests correspondants.

## Phase 4 — Analyse de provenance

Déterminer si les références QA485 proviennent :
- de QES Core ;
- de QimaTrade ;
- d'une architecture antérieure ;
- d'une branche/worktree non intégrée ;
- d'un environnement distant non accessible dans cette mission ;
- d'une référence erronée.

Ne pas extrapoler au-delà des éléments trouvés.

## Rapport

Produire `reports/QA486/QA486_KALI_REPORT.md` selon le modèle `REPORT_TEMPLATE.md`.

Inclure :
- date UTC ;
- hôte et périmètre ;
- commit/ref exacts inspectés ;
- commandes de recherche et résultats ;
- chemins et numéros de lignes ;
- SHA-256 des artefacts essentiels ;
- faits / hypothèses / limites séparés ;
- comparaison avec QA485 Ubuntu et Kali ;
- questions non résolues ;
- verdict proposé : PASS, PARTIAL_PASS ou BLOCKED.

Le verdict ne peut pas être PASS si les objets centraux restent introuvables dans le périmètre déclaré.
Ne pas modifier le statut officiel de QA485.
