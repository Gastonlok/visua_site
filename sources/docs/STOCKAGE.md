# Stockage des médias (Cloudflare R2)

Les images, vidéos et PDF importés vont dans un espace R2 privé. La base garde le nom, la taille, la catégorie et l'emplacement (`storage` : `r2` ou `database`). Sans variables `R2_*`, les nouveaux fichiers restent dans PostgreSQL. Les adresses `/media-files/…` et `/media-images/…` ne changent pas.

- **Import** : vidéos et PDF partent du navigateur vers R2 avec un lien signé d'une heure, limité à la taille et au type annoncés. Le site contrôle ensuite le contenu avant de l'afficher. Les images passent par le site, qui les optimise.
- **Lecture** : après contrôle des droits, le site renvoie vers un lien temporaire : jusqu'à 5 h pour un fichier publié, 2 h pour un aperçu privé. Un lien déjà ouvert reste donc valable jusqu'à son expiration après un retrait.
- **Suppression** : des déclencheurs inscrivent les fichiers à effacer dans `storage_deletions`. La file est traitée à chaque import ou suppression de média, et reprise après une panne.
- **Limite** : les imports sont refusés au-delà de 9 Go (`R2_MAX_BYTES`), sous les 10 Go inclus. Les sauvegardes placées dans R2 comptent aussi dans ces 10 Go, mais pas dans ce calcul.

## Règle CORS
Dans chaque espace de médias : **Settings > CORS Policy**. En production, garder uniquement `https://visuaa.io`.

    [{"AllowedOrigins":["https://visuaa.io"],"AllowedMethods":["GET","PUT"],"AllowedHeaders":["content-type","if-none-match","range"],"ExposeHeaders":["Content-Length","Content-Range","ETag"],"MaxAgeSeconds":3600}]

## Vérifier un espace
`pnpm check:r2` lit `.env.r2.local`, essaie import, lecture, refus et suppression avec un fichier temporaire. Ajouter l'origine à contrôler : `pnpm check:r2 https://visuaa.io`.

## Mettre en ligne
1. Appliquer la migration `0008_object_storage.sql`, compatible avec la version précédente du site.
2. Ajouter `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` et `R2_BUCKET` sur Vercel, puis déployer.

Une fois des fichiers dans R2, ne pas revenir à une version du site antérieure à cette migration : elle ne saurait pas les lire.
