# QimaTrade TESTS — 6 décembre 2026

## Référence
PR #26 HEAD vérifié : `61002cb21aaa738a7f018794ab84bff41a2c6eb2`. PR OPEN / DRAFT / non fusionnée.

## Résultats GitHub Actions
QIMA CI #2036 : SUCCESS. Le job Verify / browser tests est SUCCESS. Les étapes Playwright, TypeScript, audit npm, build et tests de contrat SQL sont réussies.
- PostgreSQL 16 : job SUCCESS, notamment concurrence CREATE_OFFER, idempotence, validation avant persistance, ACL, RLS legacy et isolation du runner.
- PostgreSQL 17.6 : job SUCCESS, mêmes familles de régression.
- CodeQL #1962 : SUCCESS.

QA304/QA305 sont présents dans l'historique de validation antérieur, mais ce rapport n'attribue pas un résultat nominatif nouveau à ces cas sans relire leurs logs dédiés.

## Interprétation des échecs attendus
Les jobs qui simulent volontairement une panne pendant le setup/cleanup prepared-transactions ont une conclusion FAILURE. Les étapes d'assertion qui vérifient que le cleanup a été exécuté et que l'échec n'est pas masqué sont SUCCESS. Ce n'est pas assimilé à un échec inattendu de la suite principale.

## Suite
Rechercher une lacune métier distincte après comparaison des tests existants. Ne pas dupliquer les scénarios de replay, concurrence ou changed-payload déjà couverts. Aucun test local n'a été exécuté dans cette revue.