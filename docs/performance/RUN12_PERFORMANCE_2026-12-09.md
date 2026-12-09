# PERFORMANCE — Run 12

Base vérifiée : `1cdbaf78c94dad528d6874a55efc51748cfe96f6`.

## État
- QIMA CI #1656 : SUCCESS ; CodeQL #1588 : SUCCESS.
- Les mesures QA486 antérieures portent sur une fixture temporaire et une seule session ; elles ne démontrent pas la contention applicative.

## Protocole suivant
PostgreSQL jetable 16 et 17.6, sessions concurrentes contrôlées : (1) même clé/payload, (2) même clé/payload différent, (3) clés indépendantes même tenant, (4) tenants distincts. Enregistrer p50/p95/p99, débit, erreurs, temps d'attente du verrou et durée transactionnelle. Répéter après échauffement ; conserver les résultats bruts et la configuration.

## Statut
Benchmark multi-session NOT RUN. Aucune optimisation sans profil mesuré.