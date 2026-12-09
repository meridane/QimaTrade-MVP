TESTS — 9 décembre 2026

Base de référence : 1cdbaf78c94dad528d6874a55efc51748cfe96f6.

Constat source : tests/sql/create-offer-runtime.sql vérifie déjà (a) qu'une première création avec un Product Master déjà inactif échoue avec PRODUCT_MASTER_NOT_FOUND et (b) qu'un changement de productMasterId sous une même clé est rejeté par IDEMPOTENCY_KEY_REUSE. Ces scénarios ne couvrent pas « création réussie, désactivation du Product Master original, rejeu strictement identique ».

Ordre observé dans execute_create_offer_v1 : vérification du Product Master actif avant recherche de la clé idempotente. Le rejeu devrait donc actuellement être rejeté par PRODUCT_MASTER_NOT_FOUND. Il s'agit d'une prédiction tirée du code, pas d'une preuve runtime ni d'une décision métier.

Exécution : NON EFFECTUÉE. Aucun runner PostgreSQL jetable ni accès DATABASE_URL n'est disponible dans cette exécution. Aucun résultat de test n'est inventé.

Protocole à exécuter dans une base éphémère PostgreSQL 16 puis 17.6 :
1. Créer l'offre avec le Product Master fixture actif.
2. Capturer les comptes offers, action_executions, idempotency_keys et action_events.
3. Désactiver le Product Master fixture dans cette base jetable.
4. Rejouer les mêmes arguments et la même clé.
5. Capturer SQLSTATE/message et comparer les quatre comptes ; aucune écriture supplémentaire ne doit être observée.
6. Terminer par ROLLBACK et confirmer l'absence de persistance.

Blocage/décision : si le résultat est PRODUCT_MASTER_NOT_FOUND, faire confirmer la règle métier : un rejeu d'une opération déjà achevée doit-il restituer le résultat précédent même si le référentiel est devenu inactif, ou appliquer les validations actuelles avant l'idempotence ? Ne modifier le RPC qu'après cette décision.

Sécurité : aucune donnée, migration, secret, grant ou policy Supabase Production touchée.