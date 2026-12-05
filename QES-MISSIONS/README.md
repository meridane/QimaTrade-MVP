# QES-MISSIONS — Mission Control

Ce dossier est un espace de pilotage indépendant ajouté au dépôt `QimaTrade-MVP`.
Il ne modifie pas le code applicatif QimaTrade.

## Objectif

- Stocker les prompts de mission dans GitHub.
- Permettre à Kali et Ubuntu de récupérer leur prompt respectif.
- Envoyer le prompt à une session OpenCode **déjà existante** sur la machine locale.
- Déposer les rapports de chaque machine dans des fichiers séparés.
- Garder les verdicts et décisions distincts des rapports des agents.

## Structure

```text
QES-MISSIONS/
├── README.md
├── missions/
│   └── QA486/
│       ├── MISSION_KALI.md
│       ├── MISSION_UBUNTU.md
│       └── REPORT_TEMPLATE.md
├── reports/
│   └── QA486/
│       └── README.md
└── tools/
    ├── qes_dispatch.py
    └── .env.example
```

## Utilisation locale

Le script doit être exécuté séparément sur Kali et Ubuntu. Il ne peut pas réveiller
une autre machine ni piloter un OpenCode distant. Il ne crée aucune session.

1. Configurer les variables d'environnement décrites dans `tools/.env.example`.
2. Sur Kali, vérifier le prompt :
   `python3 QES-MISSIONS/tools/qes_dispatch.py --mission QA486 --role kali`
3. Sur Ubuntu :
   `python3 QES-MISSIONS/tools/qes_dispatch.py --mission QA486 --role ubuntu`
4. Après vérification du prompt affiché, l'envoyer explicitement avec `--dispatch`.

Le mode par défaut est toujours un aperçu. Aucun prompt n'est envoyé sans `--dispatch`.

## Configuration requise

- `QES_GITHUB_RAW_BASE` : URL raw jusqu'au dossier `QES-MISSIONS/missions`.
- `OPENCODE_SERVER_URL` : serveur OpenCode local, lié à loopback.
- `OPENCODE_SESSION_ID` : identifiant de la session OpenCode existante sur cette machine.

Ne pas exposer le serveur OpenCode à Internet. Ne jamais placer de token, mot de passe,
clé API, fichier `.env` ou donnée sensible dans ce dossier GitHub public.

## Rapports

Kali et Ubuntu doivent écrire dans des fichiers différents :

- `reports/QA486/QA486_KALI_REPORT.md`
- `reports/QA486/QA486_UBUNTU_REPORT.md`

Chaque agent peut proposer un verdict. Le verdict final est séparé et ne doit être
validé qu'après comparaison des preuves. Un rapport `PASS` ne déclenche pas à lui seul
la mission suivante.

## Limites actuelles

Cette première version récupère et envoie le prompt à une session locale existante.
Elle ne :
- lance pas OpenCode si le serveur est arrêté ;
- n'exécute pas Kali depuis Ubuntu ni Ubuntu depuis Kali ;
- ne surveille pas la fin d'une mission ;
- ne publie pas automatiquement les rapports ;
- ne décide pas de l'autorisation QES Core ;
- ne déclenche pas automatiquement la mission suivante.

Ces fonctions nécessiteront une couche d'orchestration et des contrôles de verdict
séparés. Aucune action Production, migration, merge ou déploiement n'est automatisée.
