# Guide admin

Ce guide sert à gérer le site au quotidien. L’adresse de connexion est `/connexion`. Après connexion, vous arrivez sur `/admin`.

En bas du menu : **Voir le site** ouvre le site public, **Déconnexion** ferme la session.

Une demande envoyée par un visiteur n’est jamais une réservation déjà confirmée. Vous confirmez ensuite par WhatsApp ou par téléphone.

## 1. Traiter une réservation

1. Ouvrez **Réservations**. Le chiffre à côté du menu indique les nouvelles demandes.
2. Ouvrez la demande.
3. Appelez la personne, ou touchez **Confirmer sur WhatsApp**.
4. Changez le statut : Confirmé, Refusé ou Terminé.

Vous pouvez filtrer par statut, par date, ou chercher un nom / un téléphone.

## 2. Traiter un message

1. Ouvrez **Messages**.
2. Ouvrez le message.
3. Répondez sur WhatsApp, par téléphone ou par e-mail.
4. Passez le statut à **Traité**.

## 3. Marquer un plat indisponible

1. Ouvrez **Carte**.
2. Cherchez le plat.
3. Touchez **Marquer indisponible**. Sur le site, le plat reste visible, grisé, avec « Victime de son succès ».
4. Quand il revient, touchez **Marquer disponible**.

## 4. Modifier un plat ou un prix

1. Ouvrez **Carte**, puis **Modifier** sur le plat.
2. Changez le nom, la description, le prix en FCFA, la photo ou le texte alternatif.
3. Laissez **Publié** coché pour que le plat reste visible.
4. Enregistrez.

Le texte alternatif est obligatoire dès qu’il y a une photo : c’est la phrase lue si l’image ne s’affiche pas.

## 5. Changer les horaires

1. Ouvrez **Horaires**.
2. Pour chaque jour, indiquez une ou plusieurs plages. Sans plage, le jour est fermé.
3. Pour un jour férié, ajoutez une fermeture exceptionnelle.
4. Vérifiez l’aperçu Ouvert / Fermé, puis enregistrez.

Les horaires du site et la pastille de l’accueil suivent cette page.

## 6. Publier un événement

1. Ouvrez **Événements**, puis **Ajouter** ou **Modifier**.
2. Indiquez le titre, les dates, le lieu, le texte et l’affiche, avec un texte alternatif.
3. Cochez **Publié** pour l’afficher sur le site. Décochez pour le garder en brouillon.
4. Enregistrez.

« À venir » ou « passé » se calcule tout seul à partir des dates.

## 7. Valider un avis

1. Ouvrez **Avis**. Le chiffre à côté du menu indique les avis en attente. L’onglet **À valider** les liste.
2. Ouvrez un avis. Vous pouvez corriger une faute dans le prénom ou le texte. La note ne se change pas.
3. Touchez **Publier** pour l’afficher sur l’accueil et sur `/avis`. S’il y a une erreur, l’avis n’est pas mis en ligne.
4. Touchez **Refuser** pour qu’il n’apparaisse nulle part. **Supprimer** le retire définitivement.
5. L’onglet **Publiés** montre les avis visibles. **Ajouter un avis** sert uniquement à un vrai avis reçu sur place ou sur Google.
6. L’e-mail et le téléphone éventuels restent dans le détail de la demande. Ils ne sont jamais publiés.
7. Dans **Établissement**, renseignez **Lien des avis Google** seulement quand la fiche Google existe, avec une adresse `https://`.

## 8. Changer la vidéo de l’accueil

1. Préparez trois fichiers : la vidéo principale en MP4 (720 × 900, sans son), la version mobile dont le nom reprend le même chemin avec `-540` avant `.mp4`, et une image poster.
2. Ouvrez **Établissement**, section **Vidéo de l’accueil**.
3. Choisissez le poster, puis la vidéo principale, puis la vidéo mobile.
4. Vérifiez le texte alternatif du poster, puis enregistrez.

Sur le site, le poster s’affiche d’abord. La vidéo ne se charge ensuite que si le mouvement est autorisé et si la connexion est rapide, sans économie de données. Sur téléphone, c’est la version `-540` qui est lue. En mouvement réduit ou en connexion lente, le poster reste seul.

La vidéo réseaux sociaux n’est pas utilisée sur le site : c’est un fichier à part, à publier dans l’application de votre choix.

## Mot de passe oublié

1. Allez sur `/connexion`.
2. Saisissez votre e-mail, puis touchez **Mot de passe oublié**.
3. Ouvrez le lien reçu par e-mail. Il mène à `/reinitialiser-mot-de-passe`.
4. Choisissez un mot de passe d’au moins 8 caractères, puis reconnectez-vous.

Si le lien a expiré, redemandez un e-mail depuis `/connexion`. Ne partagez pas votre mot de passe.
