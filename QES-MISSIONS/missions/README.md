# QES Mission Specifications

Toutes les missions restantes sont préchargées sur GitHub, même si leur statut est PLANNED ou BLOCKED. Le préchargement ne constitue jamais une autorisation de dispatch.

Chaque dossier `missions/<MISSION-ID>/` contient :
- `MISSION_KALI.md` — prompt de l'agent principal ;
- `MISSION_UBUNTU.md` — prompt de l'auditeur indépendant.

## Sources de vérité
- `../MISSION_REGISTRY.yml` : statuts, dépendances, critères PASS et gate machine.
- `ROADMAP_EXECUTION.md` : index des fiches préchargées.
- `../GOVERNANCE.md` : règles de progression et sécurité.
- `_TEMPLATE/MISSION_TEMPLATE.md` : structure de référence.

## Dispatch et progression
Le contrôleur Kali distribue uniquement la mission courante READY, dont toutes les dépendances sont PASS, aux deux sessions OpenCode existantes. Il collecte les rapports, vérifie les preuves et calcule le verdict consolidé.

**Seul PASS consolidé autorise la mission suivante.** Les agents ne modifient jamais le registre et ne lancent jamais une mission suivante. PARTIAL_PASS, BLOCKED, FAIL, timeout, divergence ou preuve manquante arrêtent la file.

Le contrôleur actuel ne met pas encore automatiquement à jour le registre et ne déclenche pas la mission suivante après PASS. Cette capacité doit être implémentée et testée avant le mode overnight.
