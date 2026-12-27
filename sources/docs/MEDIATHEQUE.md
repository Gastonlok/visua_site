# Médiathèque

Adresse publique : `/mediatheque`. Administration : tableau de bord, rubrique « Médiathèque » (administrateurs et responsables de contenu).
Elle remplace la bibliothèque : `/bibliotheque` et toutes ses adresses redirigent définitivement vers les nouvelles.

## Ajouter une ressource

1. « Ajouter une ressource », puis choisir le type : vidéo, vidéo 360°, panorama 360°, galerie photo, audio, guide, brochure, livre ou rapport.
2. Importer le fichier. La première page d’un PDF ou une image de la vidéo sert de couverture ; elle peut être remplacée.
3. Remplir le titre, le résumé, la catégorie, puis si utile les sujets, les mots-clés et les métiers ou destinations associés.
4. Cocher la confirmation des droits. Une vidéo ou un son demande aussi une description ou une transcription.
5. « Aperçu » montre la page exacte, visible par l’équipe seulement. « Publier » la met en ligne.

« Importer plusieurs fichiers » crée un brouillon par PDF, vidéo ou son. Les photos choisies ensemble forment une seule galerie.
Une ressource publiée peut être retirée du site (brouillon) ou archivée. La suppression est possible seulement hors ligne ; elle efface aussi les statistiques, mais pas le fichier importé.

Catégories : trois niveaux au maximum, avec une image facultative. Une catégorie vide n’apparaît pas sur le site. Celles d’origine peuvent être renommées, déplacées ou masquées, mais pas supprimées.
Une ressource apparaît aussi sur les fiches associées et sur les pages Métiers et Tourisme.

## Limites et contrôles

| Réglage Vercel | Fichier | Par défaut |
| --- | --- | --- |
| `MEDIA_MAX_VIDEO_MB` | Vidéo MP4 ou WebM | 100 |
| `MEDIA_MAX_AUDIO_MB` | Son MP3, M4A, OGG ou WAV | 50 |
| `MEDIA_MAX_PANORAMA_MB` | Panorama JPEG, PNG ou WebP | 30 |
| `MEDIA_MAX_PDF_MB` | PDF | 15 |

Le PDF et le panorama sont lus en entier par le site pour être contrôlés : garder ces deux limites modestes. L’espace total reste limité à 4,5 Go (`R2_MAX_BYTES`, voir STOCKAGE.md).

- L’extension, le type annoncé, la taille et les premiers octets doivent concorder. Un fichier refusé est supprimé.
- Un PDF qui contient un script ou lance un programme est refusé. **Ce contrôle ne remplace pas un antivirus.**
- Un panorama doit être deux fois plus large que haut. Il est réenregistré avant l’envoi, sans la position ni l’appareil. Les photos des galeries sont aussi réenregistrées.
- Les fichiers et les photos d’une ressource non publiée répondent « introuvable » au public. Un lien R2 déjà obtenu avant le retrait peut fonctionner encore quelques heures.

## Statistiques

Le site garde un total de vues et de téléchargements par ressource et par jour, sans cookie, sans adresse IP et sans rien sur le visiteur. Une vue compte une fois par onglet. Les robots connus sont ignorés. Ces chiffres donnent une tendance ; ils ne sont pas protégés contre quelqu’un qui voudrait les gonfler.

## Correspondance avec le cahier des charges

| Modèle demandé | Table |
| --- | --- |
| MediaResource | `library_items` |
| MediaFile | `media_assets` (fichier principal), `library_item_images` et `uploaded_images` (photos) |
| MediaCategory, MediaResourceCategory | `library_terms` (`rubrique`), `library_items.rubrique` : une catégorie par ressource |
| MediaTag, MediaResourceTag | `library_terms` (`sujet`), `library_items.subjects` et `keywords` |
| MediaRelation | `library_item_fiches` ; les ressources similaires sont calculées |
| MediaView, MediaDownload | `library_stats` |

- **Drizzle** au lieu de Prisma : c’est l’outil déjà en place, avec ses migrations et ses sauvegardes.
- **Cloudflare R2 et sharp**, sans Cloudinary.
- **Recherche en mémoire** sur les ressources publiées, déjà gardées en cache : sans accents, tous les mots, titres d’abord. À reprendre dans PostgreSQL au-delà de quelques milliers de ressources.
- **PDF.js** se charge seulement quand un document s’ouvre. Ses polices et décodeurs sont dans `public/pdfjs` : les recopier depuis `node_modules/pdfjs-dist` à chaque mise à jour du paquet.
- Les catégories d’origine sont dans `lib/library-terms.ts` ; une ligne de `library_terms` portant le même identifiant les remplace.

## Tests

`node --import ./tests/loader.mjs tests/library.mjs` et `npx playwright test library`.
À vérifier sur un vrai appareil : l’entrée en réalité virtuelle avec un casque et la lecture d’une vidéo 360° importée.
