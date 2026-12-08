# SECURITY — Run 20 (8 décembre 2026)

Base d'investigation : PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`.

## Éléments relus

- `supabase/migrations/20261027100000_restrict_direct_create_offer_rpc.sql`
- `supabase/migrations/20261110070000_harden_public_rpc_execute_acl.sql`
- Fonction wrapper `public.execute_create_offer_v1` et fonction basse couche `public.create_offer_v1`.

La migration de restriction révoque EXECUTE sur la fonction basse couche pour `PUBLIC`, `anon` et `authenticated`, puis accorde EXECUTE au propriétaire de confiance du wrapper SECURITY DEFINER. Elle vérifie aussi que ce propriétaire n'est ni un rôle client ni membre accessible par les rôles clients. Le wrapper reçoit explicitement EXECUTE pour `authenticated`.

## Analyse défensive

La frontière recherchée est cohérente dans le SQL versionné : client authentifié -> wrapper contrôlé -> fonction basse couche exécutée avec le propriétaire du wrapper. La migration ACL ultérieure révoque les droits PUBLIC/anon sur les RPC exposées et accorde explicitement l'accès authentifié prévu.

Cela ne prouve pas que les privilèges effectifs du projet Supabase correspondent aux migrations. Aucun accès staging/Production n'a été utilisé et aucun test synthétique ne permet de déclarer une vulnérabilité confirmée.

## Contrôles et limites

- Migration SQL lue statiquement : PASS.
- Vérifications PostgreSQL 16/17.6 du HEAD parent : PASS selon QIMA CI #2036.
- Catalogue réel de rôles, memberships, ACL et RLS : EN ATTENTE d'un accès staging autorisé.
- Aucune donnée, migration, secret, grant ou policy persistante modifié.

## Prochaine étape

Sur staging uniquement, comparer `pg_proc.prosecdef`, `pg_proc.proowner`, `information_schema.role_routine_grants`, memberships et `pg_policies` avec les attentes des migrations. Ne pas extrapoler à Production.
