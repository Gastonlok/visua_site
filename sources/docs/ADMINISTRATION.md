# Administration VISUAA

Se connecter sur `/connexion`, puis ouvrir `/dashboard`. Chaque compte dispose de ses propres rubriques. Les permissions sont contrôlées côté serveur pour chaque lecture et modification.

## Créer des sous-administrateurs

Dans **Utilisateurs et rôles**, renseigner le nom, l’adresse e-mail, un mot de passe initial de 12 caractères minimum et le rôle, puis créer le compte.

| Rôle | Accès |
| --- | --- |
| Administrateur principal | Tous les outils, création des comptes, modification des rôles, paramètres et journal d’activité. |
| Abonnements et assistance | Suivi administratif des abonnements et traitement de toutes les demandes d’information, d’aide, de démonstration ou de devis. |
| Contenus et médias | Gestion et publication des fiches, import et gestion des vidéos/documents, modification des visuels des pages. Aucun accès aux abonnements, demandes ou comptes. |
| Éditeur | Préparation des brouillons, soumission pour vérification et demandes liées à ses fiches. |
| Client / consultation | Catalogue public et demandes envoyées pendant sa connexion. |

Le rôle proposé par défaut à la création est Client / consultation. Transmettre les accès au destinataire par un canal sûr ; aucun e-mail automatique n’est envoyé. Le titulaire peut changer son mot de passe dans **Mon compte**.

L’administrateur peut modifier un rôle, désactiver un compte ou réinitialiser son mot de passe. Ces modifications révoquent les sessions existantes. Le dernier administrateur actif ne peut pas être désactivé ou rétrogradé. Un administrateur ne peut pas supprimer son propre compte.

## Abonnements

**Abonnements → Ajouter un abonnement** : renseigner le client, son e-mail, son organisation, l’offre convenue, les dates, le statut et les notes. Les statuts sont À confirmer, Actif, Suspendu, Terminé et Annulé. Les enregistrements se recherchent et se filtrent ; une échéance dépassée est signalée.

Le suivi est administratif : aucun encaissement, renouvellement automatique, e-mail ou changement des droits d’accès au catalogue n’est déclenché. Le responsable met le statut à jour selon l’accord conclu avec le client. La suppression d’un abonnement enlève ses informations de suivi ; le journal conserve l’action et l’identifiant sans recopier les coordonnées ni les notes.

## Demandes et assistance

Le profil Abonnements et assistance et l’administrateur principal peuvent lire toutes les demandes, changer leur statut (Nouvelle, Contactée, Devis, Clôturée) et supprimer leurs données. Le formulaire public accepte notamment les demandes d’information et d’aide. Les réponses se font par le canal choisi par l’équipe ; aucun message automatique n’est envoyé par le tableau de bord.

Les éditeurs ne voient que les demandes liées aux fiches dont ils sont auteurs. Les clients ne voient que leurs demandes envoyées pendant leur connexion. Une demande anonyme n’est pas automatiquement rattachée après inscription.

## Remplacer les visuels des pages

Dans **Visuels des pages** :

1. Choisir la page et l’emplacement : bannière principale, univers tourisme, métiers, cartes de découverte, etc.
2. Choisir **Image** ou **Vidéo animée**. Importer une image ou ouvrir les fichiers importés pour importer/sélectionner une vidéo.
3. Pour une vidéo, conserver ou importer une image de couverture.
4. Compléter la description accessible, le crédit/auteur et éventuellement la source HTTPS. Confirmer les droits de diffusion.
5. Vérifier l’aperçu, puis cliquer **Publier ce visuel**. Le lien **Ouvrir la page** permet de vérifier le résultat ; actualiser une page déjà ouverte.

L’éditeur couvre les visuels de l’accueil, les bannières du tourisme et des métiers (avec leurs catégories), le catalogue, les expériences, l’actualité, les organisations, les offres, le contact, l’aide, la page À propos, les espaces enfants, les pages d’information, la connexion et l’inscription. Les bannières occupent toute la largeur, avec un texte superposé au visuel comme sur l’accueil. Les images et médias propres à une fiche se modifient dans **Fiches du catalogue**.

Les vidéos sont muettes, en boucle, avec un bouton pause. Elles se mettent en pause hors écran et lorsque l’onglet est masqué. La préférence de réduction des animations et l’économie de données conservent la couverture sans téléchargement automatique. En cas d’échec de lecture, la couverture reste affichée.

**Restaurer le visuel d’origine** remet le média initial pour cet emplacement. Une vidéo utilisée dans une page ou une fiche ne peut pas être supprimée des fichiers importés avant son remplacement. Les modifications concurrentes sont refusées avec un message de rechargement.

## Médiathèque

Les ressources publiques (documents, vidéos, sons, galeries, visites à 360°), leurs catégories et leurs statistiques se gèrent dans **Médiathèque** : voir [MEDIATHEQUE.md](MEDIATHEQUE.md).

## Fichiers importés et fiches

Les images JPEG, PNG, WebP ou AVIF sont optimisées à l’import. **Médias et panoramas** accepte les vidéos MP4/WebM jusqu’à 100 Mo, les PDF jusqu’à 15 Mo et les sons jusqu’à 50 Mo. Les fichiers sont stockés dans Cloudflare R2 s’il est configuré, sinon dans la base ([détails](STOCKAGE.md)). Une vidéo non publiée reste accessible uniquement aux comptes autorisés à gérer les contenus. Aucun service de diffusion vidéo payant n’est ajouté.

Dans **Fiches du catalogue**, créer un métier, un territoire, un projet ou une démonstration. L’adresse de la fiche est fixée au premier enregistrement. Le parcours est Brouillon → À vérifier → Vérifié → Publié. L’administrateur principal et le responsable Contenus et médias peuvent publier, modifier les publications et archiver. L’éditeur travaille uniquement sur les brouillons et contenus à vérifier. Seuls les brouillons peuvent être supprimés définitivement.

Pour les contenus réels, les droits, crédits, sources et alternatives textuelles sont nécessaires à la publication selon le type de média. Les panoramas et vidéos 360° utilisent le format équirectangulaire ; une vidéo animée de bannière est une vidéo classique.

## Paramètres et journal

Les paramètres SEO, le nom de marque, les redirections et le journal sont réservés à l’administrateur principal. Les secrets et réglages de déploiement restent dans les variables d’environnement. Le journal conserve l’acteur, l’action et la cible, sans mots de passe ni copie des messages clients.
