# QES-MISSIONS — Programme de construction et Mission Control

Ce dossier pilote la construction de QES. Il est séparé du code métier QimaTrade-MVP.

## Documents de référence

1. **[`MASTER_PLAN.md`](./MASTER_PLAN.md)** — plan directeur et tableau de toutes les missions.
2. **[`MISSION_REGISTRY.yml`](./MISSION_REGISTRY.yml)** — registre machine-readable, source de vérité du contrôleur.
3. **[`GOVERNANCE.md`](./GOVERNANCE.md)** — règles de progression, PASS-only, réparations autonomes et escalade humaine.
4. **[`missions/_TEMPLATE/MISSION_TEMPLATE.md`](./missions/_TEMPLATE/MISSION_TEMPLATE.md)** — modèle obligatoire pour chaque fiche de mission.

## Architecture d'exécution cible

- Un seul contrôleur Python permanent sur Kali.
- Deux sessions OpenCode existantes et épinglées : Kali et Ubuntu.
- Kali orchestre les deux agents via API/SSH ; aucun dispatcher permanent n'est installé sur Ubuntu.
- Les missions et prompts sont récupérés depuis GitHub à un commit précis.
- Les rapports Kali et Ubuntu sont distincts.
- Le contrôleur vérifie les preuves, les SHA-256 et le verdict consolidé, puis publie les rapports sur GitHub.
- Une seule mission QES est active à la fois.

## Verrou de progression

**Seul un verdict consolidé `PASS` débloque la mission suivante.**

`PARTIAL_PASS`, `BLOCKED`, `FAIL`, rapport manquant, timeout ou divergence arrêtent la file. Le contrôleur lance alors le protocole de diagnostic et de réparation autorisé. Après trois cycles infructueux ou en cas de dépendance humaine, il s'arrête et attend l'opérateur.

Un PASS n'autorise jamais automatiquement un merge, un déploiement, une migration sur une base partagée ou un accès Production.

## Mission QA486 en cours

QA486 reste en cours de réconciliation. Le rapport Kali doit être corrigé (notamment suppression du secret exposé et qualification de l'origine du DDL), puis Ubuntu doit exécuter la vérification indépendante Phase B. **Aucune mission suivante ne doit être envoyée avant le PASS consolidé de QA486.**

## Structure

```text
QES-MISSIONS/
├── README.md
├── MASTER_PLAN.md
├── MISSION_REGISTRY.yml
├── GOVERNANCE.md
├── missions/
│   ├── _TEMPLATE/
│   │   └── MISSION_TEMPLATE.md
│   └── QA486/
│       ├── MISSION_KALI.md
│       ├── MISSION_UBUNTU.md
│       └── REPORT_TEMPLATE.md
├── reports/
│   └── QA486/
│       ├── README.md
│       ├── QA486_KALI_REPORT.md
│       └── QA486_UBUNTU_REPORT.md
└── tools/
    ├── qes_controller.py
    ├── requirements.txt
    ├── .env.example
    └── .gitignore
```

## Contrôleur Python (Kali uniquement)

Le contrôleur courant est `tools/qes_controller.py`. Il lit le registre GitHub, vérifie le gate, utilise les sessions existantes et publie les rapports via la CLI GitHub.

Installation sur Kali :
1. Cloner le dépôt et se placer sur la branche de contrôle.
2. Installer les dépendances : `python3 -m pip install --user -r QES-MISSIONS/tools/requirements.txt`.
3. Copier `.env.example` vers `tools/controller.env` et vérifier les identifiants de sessions et l'alias SSH.
4. Vérifier que `gh auth status` est valide et que `ssh ubuntu` fonctionne.
5. Exécuter d'abord `python3 QES-MISSIONS/tools/qes_controller.py status`.

Le contrôleur ne doit être exécuté que sur Kali. Il conserve un journal SQLite local ignoré par Git. Le mode dispatch exige une mission READY, toutes ses dépendances PASS, le déverrouillage explicite du registre et une confirmation par identifiant de mission.

Important : QA486 est une mission carry-in déjà IN_PROGRESS. Le contrôleur refuse volontairement de la renvoyer. La version actuelle doit encore être validée sur les deux hôtes avant tout dispatch de nouvelle mission. Aucun test réel d'envoi n'a été lancé pendant la création de ces fichiers.

Les dossiers et fiches de mission suivants sont créés uniquement lorsque leurs dépendances sont satisfaites. Le registre liste le programme complet prévu ; il ne constitue pas une autorisation de lancer les missions futures.
