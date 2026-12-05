# QES Reports

Un dossier de rapport est créé par mission : `reports/<MISSION-ID>/`.

Livrables minimum :
- `<MISSION-ID>_KALI_REPORT.md`
- `<MISSION-ID>_UBUNTU_REPORT.md` lorsque Ubuntu est assigné
- `<MISSION-ID>_CONSOLIDATED.md` généré par le contrôleur
- `SHA256SUMS.txt` pour les artefacts livrés

Les rapports d'agents sont des preuves, pas le verdict final. Le contrôleur ne débloque la mission suivante qu'après vérification et verdict consolidé PASS. Ne jamais publier de secret, fichier .env, token, mot de passe ou clé privée.
