# TESTS — RUN14 : périmètre du rejeu inactif

Les tests existants couvrent le rejet d'une première création lorsque le Product Master est déjà inactif et le conflit de réutilisation d'une clé avec un autre Product Master. Ils ne démontrent pas le comportement du rejeu d'une création déjà réussie après désactivation du Product Master original.

Le nouveau cas reste à caractériser sur PostgreSQL jetable. Ne pas modifier le RPC avant d'avoir un résultat reproductible et, si le comportement est ambigu, une décision métier.
