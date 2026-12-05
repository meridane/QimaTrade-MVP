# QES — Exécution des missions restantes

Les prompts Kali et Ubuntu sont préchargés sur GitHub. Ce préchargement ne change aucun statut et ne constitue pas une autorisation de dispatch.

## Missions restantes
- [QES-SELF-REPAIR-001](./QES-SELF-REPAIR-001/MISSION_KALI.md) — Bounded autonomous diagnosis, repair and regression verification ([Ubuntu](./QES-SELF-REPAIR-001/MISSION_UBUNTU.md))
- [QES-SECURITY-001](./QES-SECURITY-001/MISSION_KALI.md) — Security hardening, secret handling and least-privilege review ([Ubuntu](./QES-SECURITY-001/MISSION_UBUNTU.md))
- [QES-OBSERVABILITY-001](./QES-OBSERVABILITY-001/MISSION_KALI.md) — Structured logs, traces, metrics and audit trail ([Ubuntu](./QES-OBSERVABILITY-001/MISSION_UBUNTU.md))
- [QES-RECOVERY-001](./QES-RECOVERY-001/MISSION_KALI.md) — Crash recovery, durable state, backup and restore validation ([Ubuntu](./QES-RECOVERY-001/MISSION_UBUNTU.md))
- [QES-INTEGRATION-001](./QES-INTEGRATION-001/MISSION_KALI.md) — End-to-end multi-agent integration tests in non-Production environment ([Ubuntu](./QES-INTEGRATION-001/MISSION_UBUNTU.md))
- [QES-ACCEPTANCE-001](./QES-ACCEPTANCE-001/MISSION_KALI.md) — Final technical and functional acceptance ([Ubuntu](./QES-ACCEPTANCE-001/MISSION_UBUNTU.md))
- [QES-OPERATIONS-001](./QES-OPERATIONS-001/MISSION_KALI.md) — Operations, installation, recovery and maintenance documentation ([Ubuntu](./QES-OPERATIONS-001/MISSION_UBUNTU.md))
- [QES-RELEASE-001](./QES-RELEASE-001/MISSION_KALI.md) — Prepare release package and deployment plan ([Ubuntu](./QES-RELEASE-001/MISSION_UBUNTU.md))

## Automatisation
Le registre `MISSION_REGISTRY.yml` est la source de vérité. Un contrôleur unique sur Kali lit les prompts sur GitHub et utilise les sessions OpenCode existantes. Il collecte les deux rapports, vérifie les preuves et calcule le verdict consolidé. **Après PASS seulement**, il marque la mission terminée et prépare la prochaine mission dont toutes les dépendances sont PASS. PARTIAL_PASS, BLOCKED, FAIL, timeout, divergence ou preuve manquante arrêtent la file. Les agents ne modifient jamais le registre.

Le contrôleur actuellement présent ne réalise pas encore l'avancement automatique du registre après PASS. Cette évolution doit être implémentée et testée avant le mode overnight. GitHub héberge les missions et l'état ; l'exécution des sessions OpenCode privées reste pilotée par le contrôleur Kali.
