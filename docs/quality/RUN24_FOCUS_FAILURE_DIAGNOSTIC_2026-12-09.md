# QIMA QUALITY — diagnostic de restauration du focus

Date : 2026-12-09 05:51 KST  
Référence : PR #26 HEAD `61002cb21aaa738a7f018794ab84bff41a2c6eb2`  
Branche isolée : `work/qima-quality-focus-diagnostic-20261209-0551`

## Preuve observée

La CI QIMA #2119 (run `45968255550`) de la mission QUALITY échoue dans le job navigateur. Le job PostgreSQL 16 et PostgreSQL 17.6 réussit ; CodeQL #2044 (run `45968255521`) réussit.

Test en échec :

`tests/e2e/offer-country-select-accessibility.spec.ts:26`

Assertion ligne 47 :

```ts
await expect(southKorea).toBeFocused();
```

Après `Tab`, Playwright résout bien le bouton « South Korea », mais rapporte `Received: inactive`. Le même résultat survient au retry. L'échec est donc reproductible dans ce run, pas simplement un timeout transitoire.

## Interprétation prudente

Le contrôle ne prouve pas encore si la cause se trouve dans la gestion de focus du composant, l'ordre de tabulation, le rendu conditionnel ou le montage/démontage du menu. Le log seul ne permet pas de choisir entre ces hypothèses.

Les deux jobs PostgreSQL en échec affichent des codes de sortie injectés (setup 47, nettoyage 52) dans des scénarios négatifs prévus ; leurs jobs d'assertion correspondants réussissent. Ils ne constituent pas le défaut navigateur.

## Suite requise

1. Récupérer le composant CountrySelect et le test depuis le HEAD exact de la branche QUALITY.
2. Examiner la capture et la trace Playwright jointes au run #2119.
3. Vérifier le focus réel après chaque transition (ouverture, Tab, Escape, sélection), sans remplacer l'assertion par une attente plus faible.
4. Corriger uniquement après identification de la cause racine.
5. Relancer le test ciblé, puis la CI complète.

## Limites et sécurité

- Aucun correctif applicatif n'est proposé dans ce diagnostic.
- Aucun défaut de sécurité n'est inféré de cet échec d'accessibilité.
- Aucun accès staging, donnée, migration, secret, grant ou policy Supabase Production n'a été utilisé ou modifié.
- Aucun déploiement Production, merge ou changement de protection n'a été effectué.
- Ce commit documentaire n'a pas de nouvelle CI applicative attendue (chemin `docs/**`).
