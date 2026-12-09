# QA — précision du périmètre Product Master inactif

Date : 2026-12-09  
Branche : `work/qima-tests-run12-20261209`  
Base de référence : `1cdbaf78c94dad528d6874a55efc51748cfe96f6`

## Résultat de la relecture du SQL canonique

Fichiers relus sur `fix/create-offer-status-contract` :

- `supabase/migrations/20261027090000_fix_create_offer_action_status_contract.sql`
- `tests/sql/create-offer-runtime.sql`

La migration vérifie `product_masters.status = 'active'` et lève `PRODUCT_MASTER_NOT_FOUND` avant le calcul du hash et la recherche idempotente.

Le test SQL existant autour des lignes 1267–1283 de `create-offer-runtime.sql` utilise le Product Master synthétique `40000000-0000-4000-8000-000000000099`, dont le statut est inactif, pour vérifier le rejet d'une **première tentative**. Il vérifie ensuite qu'aucune offre n'a été créée pour les cas de validation rejetés.

Le test existant autour des lignes 887–934 vérifie qu'une clé déjà utilisée avec un Product Master actif rejette un second appel dont le `productMasterId` est différent, via `IDEMPOTENCY_KEY_REUSE`. Ce n'est pas un test de désactivation du Product Master original.

## Lacune précisément délimitée

Aucun des deux scénarios SQL ci-dessus ne démontre le comportement suivant :

1. créer avec succès une offre en utilisant le Product Master actif `40000000-0000-4000-8000-000000000001` ;
2. changer son statut en inactif dans la transaction de fixture jetable ;
3. rejouer exactement les mêmes arguments et la même clé ;
4. observer si le RPC lève `PRODUCT_MASTER_NOT_FOUND` avant le lookup idempotent ;
5. vérifier que les lignes idempotency, execution, offer et event restent inchangées.

La prédiction tirée de l'ordre du code est `PRODUCT_MASTER_NOT_FOUND`, mais elle n'a pas été exécutée. Ce n'est ni un défaut confirmé ni une décision métier.

## Proposition de caractérisation

Ajouter un bloc QA autonome au runtime SQL, uniquement dans la fixture PostgreSQL CI :

- capturer le résultat initial et les compteurs des quatre tables ;
- désactiver le Product Master synthétique dans la transaction jetable ;
- rejouer les mêmes paramètres ;
- capturer exactement `PRODUCT_MASTER_NOT_FOUND` ;
- comparer les compteurs et les enregistrements avant/après ;
- terminer par le rollback global déjà assuré par le runner.

Ne pas modifier le RPC, le contrat API, les données de Production, ni les migrations Production. Ne pas dupliquer QA409 (changement d'identifiant Product Master actif) ni le test de première tentative inactive.

## Validation et limites

- Analyse statique de la migration et des blocs SQL existants : terminée.
- Exécution PostgreSQL du scénario post-création : en attente.
- PostgreSQL 16 et 17.6 : en attente pour ce nouveau scénario.
- Aucune vulnérabilité ou anomalie métier confirmée.
- Aucun accès ni changement Supabase Production.
