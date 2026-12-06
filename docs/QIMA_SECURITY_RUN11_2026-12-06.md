# QIMA SECURITY — 6 décembre 2026, 15:49 KST

## Référence
- PR #26 : `fix/create-offer-status-contract`
- HEAD vérifié : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`
- Migration examinée : `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- Registre : `docs/QIMA_V1_FUNCTION_REGISTER.md`, blob `62402d582cf9f60b229b5214745d62507448fed7`

## Contrôles statiques constatés
Le RPC `public.execute_create_offer_v1` est PL/pgSQL SECURITY DEFINER avec `search_path TO 'public'`. Il vérifie `auth.uid()`, le tenant requis, le membership `dt_memberships(tenant_id,user_id)`, le profil acteur et l'égalité de `p_provider_actor_id` avec l'acteur du profil.

Les entrées quantité/prix rejettent NULL, NaN et ±Infinity ; la devise est limitée à USD, EUR, KRW, MAD et CNY. Le RPC sérialise le couple tenant + clé avec `pg_advisory_xact_lock(hashtextextended(...))`, puis lit la ligne correspondante avec `FOR UPDATE`. Un hash différent provoque `IDEMPOTENCY_KEY_REUSE`.

## Limites / risques
- Les contrôles ci-dessus sont des propriétés du code de migration, pas une preuve de la configuration effective de Production.
- Le test synthétique multi-tenant ne démontre pas à lui seul l'absence de fuite en Production.
- Le registre mentionne des tables historiques `public` avec RLS sans policies ; ce point nécessite une vérification actuelle des grants et usages, table par table. Aucun privilège n'a été modifié.
- La migration vérifie l'existence du Product Master actif et de la Demand avant le contrôle d'idempotence. Le comportement d'un rejeu après modification de ces dépendances mérite une décision métier et un test dédié.

## Résultat
Aucune vulnérabilité confirmée. Aucun accès Production, aucune écriture, migration, policy, grant ou secret modifié.

## Contrôles
- QIMA CI #2036 : SUCCESS sur le HEAD de référence.
- CodeQL #1962 : SUCCESS sur le HEAD de référence.
- Aucun test nouveau exécuté sur cette branche documentaire.

## Suite
Obtenir le DDL autoritatif et les grants/RLS effectifs via un environnement non-Production autorisé ; vérifier les dépendances de `profiles`, `idempotency_keys`, `action_definitions`, `product_masters` et `demands`.
