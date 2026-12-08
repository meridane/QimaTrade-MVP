# PERFORMANCE — Run 20 (8 décembre 2026)

Base d'investigation : PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Constat dans la fixture PostgreSQL

`tests/sql/fixtures/create-offer-schema.sql` ajoute volontairement des délais dans `create_offer_v1` :
- 0,5 seconde pour les appels ordinaires ;
- 1,5 seconde pour le scénario inter-tenant.

Ces attentes sont des instruments de synchronisation destinés à élargir la fenêtre d'observation des courses. Elles ne sont pas des mesures de latence applicative et doivent être exclues des baselines.

## Protocole proposé

Exécuter sur PostgreSQL jetable, sans sleep artificiel dans la mesure de performance :

1. lecture idempotente à froid puis après échauffement ;
2. plusieurs sessions sur le même tenant/clé ;
3. plusieurs sessions sur des clés distinctes ;
4. plusieurs tenants partageant la même valeur de clé ;
5. relever latence par appel, débit, p50/p95/p99, erreurs, waits advisory/transactionnels et plans.

Conserver version PostgreSQL, paramètres, nombre de sessions, durée, seed synthétique et SHA des scripts. Séparer le temps d'attente du verrou du temps CPU/exécution.

## Résultats

Aucun benchmark n'a été exécuté pendant ce run. QA486 reste une baseline de recherche indexée sur fixture et ne représente pas le RPC complet.

## Contrôles et sécurité

- Inspection statique de la fixture : PASS.
- QIMA CI #2036 sur le HEAD parent : SUCCESS.
- Mesures multi-session : EN ATTENTE d'un runner PostgreSQL jetable.
- Aucune optimisation, migration ou donnée Supabase modifiée.
