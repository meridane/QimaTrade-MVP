# QimaTrade SECURITY — 6 décembre 2026

## Périmètre et référence
PR #26 est OPEN, DRAFT, non fusionnée, mergeable selon la lecture GitHub du 6 décembre 2026 à 06:15 KST. HEAD exact : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`; base `main`. Ce rapport est une revue de preuve, pas une certification de Production.

## Preuves CI du HEAD
- QIMA CI #2036 : SUCCESS.
- CodeQL #1962 : SUCCESS.
- Le job PostgreSQL 16 et le job PostgreSQL 17.6 sont SUCCESS.
- Les contrôles ACL, membership, RLS legacy offers, isolation du runner et replay idempotent figurent parmi les étapes réussies.
- Les deux jobs de simulation d'échec de cleanup prepared-transactions concluent FAILURE par conception ; les jobs d'assertion dédiés sont SUCCESS. Le scénario skipped est aussi contrôlé.

## Limites
Ces tests s'exécutent sur des bases jetables et fixtures. Ils prouvent le comportement du code testé dans ces environnements, pas les grants, policies ou données effectivement présents en Supabase Production. Aucune vulnérabilité n'est déclarée sur la base d'un test synthétique.

## Actions de suivi
1. Comparer les DDL et ACL attendus avec un snapshot non-production autorisé.
2. Vérifier le propriétaire et les privilèges des fonctions SECURITY DEFINER.
3. Garder la propriété tenant du catalogue Product Masters comme question ouverte tant que le DDL autoritatif n'est pas établi.

Aucune donnée, migration, secret, grant ou policy Supabase Production n'a été modifié. Aucun déploiement ni changement de protection GitHub.