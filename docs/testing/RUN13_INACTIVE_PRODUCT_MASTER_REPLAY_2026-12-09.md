# TESTS — RUN13 : rejeu après désactivation du Product Master

La prédiction `PRODUCT_MASTER_NOT_FOUND` découle de l'ordre observé dans le RPC (validation du Product Master avant la recherche idempotente). Elle n'est pas un résultat runtime ni une décision métier.

Scénario à exécuter dans une base PostgreSQL jetable : création réussie avec Product Master actif, désactivation dans la fixture, rejeu strictement identique avec la même clé, vérification du résultat et des écritures, puis ROLLBACK. Aucun accès Production.
