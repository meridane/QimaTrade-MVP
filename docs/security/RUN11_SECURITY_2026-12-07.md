# SECURITY review — 7 décembre 2026, 15:31 KST

## Référence
PR #26 HEAD: `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. Revue statique de la migration `20261027090000_fix_create_offer_action_status_contract.sql` et de `20261027100000_restrict_direct_create_offer_rpc.sql`.

## Faits observés
- Le wrapper `execute_create_offer_v1` refuse un utilisateur sans `auth.uid()`, un tenant absent et un membership non trouvé pour le couple tenant/utilisateur.
- Le provider actor demandé doit correspondre à l'acteur du profil authentifié.
- La fonction basse couche `create_offer_v1` fait l'objet d'une révocation EXECUTE pour PUBLIC, anon et authenticated.
- La migration vérifie que le propriétaire du wrapper est non-client, non-membre des rôles clients et que le wrapper reste SECURITY DEFINER.
- Le wrapper utilise `search_path = public`; la qualification explicite des objets doit rester vérifiée sur l'ensemble du corps SQL.

## Limite importante
Les lectures Product Master et Demand utilisent leurs identifiants sans prédicat tenant explicite dans le wrapper. Cela ne prouve pas une fuite : le modèle peut traiter ces objets comme globaux. Le schéma autoritatif, les contraintes et les règles de partage n'ont pas été vérifiés sur une base active.

## Suite sûre
1. Obtenir le DDL autoritatif de staging QIMA.
2. Cartographier FK, ownership, RLS et policies pour Demand/Product Master/Offer.
3. Caractériser les accès avec deux tenants synthétiques dans une base jetable.
4. Ne qualifier aucun finding de vulnérabilité confirmée avant preuve de données accessibles hors du périmètre autorisé.

## Validation et limites
Lecture statique uniquement. Aucun accès DB, aucune donnée, migration, secret, GRANT ou policy Production modifié. Aucun test d'exploitation exécuté.