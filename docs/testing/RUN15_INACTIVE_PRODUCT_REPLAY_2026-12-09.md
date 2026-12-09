# TESTS — RUN15 : rejeu après désactivation

Hypothèse à vérifier : le contrôle du Product Master précède la lecture de la clé idempotente et pourrait donc retourner `PRODUCT_MASTER_NOT_FOUND` au rejeu. Aucun test runtime n'est revendiqué ici. Mesurer l'état des offres, clés idempotentes et événements avant/après, dans une transaction jetable terminée par ROLLBACK.
