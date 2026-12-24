# Checklist de lancement

À faire avant d’ouvrir le site au public. Une case par action.

Qui :
- **moi** : le développeur du projet
- **le client** : l’établissement
- **toi** : l’agent, dans ce dépôt

État au 18 décembre 2026 : l’admin et le SEO technique sont en production sur `https://resto-tass.vercel.app`. Le contenu affiché est encore celui de démonstration. Les pages légales sont des pages d’attente.

## Accès et comptes

- [ ] Confirmer dans Supabase que les inscriptions publiques restent désactivées. **moi**
- [ ] Fournir l’e-mail du compte admin du client. **le client**
- [ ] Créer ce compte dans Supabase Auth, l’ajouter à la table `admins`, et envoyer le lien de connexion. **moi**
- [ ] Choisir le mot de passe du compte client, depuis `/connexion` ou le lien reçu. **le client**
- [ ] Vérifier que le compte développeur et le compte client ouvrent `/admin`, et qu’un visiteur non connecté est renvoyé vers `/connexion`. **moi**

## Sauvegardes et surveillance

- [ ] Avant toute suppression de la démo, exporter la base complète (schéma et données) et conserver le fichier hors du dépôt. **toi**
- [ ] Sauvegarder tout le bucket `media` en local avec `node scripts/backup-media.mjs`, hors du dépôt. **toi**
- [ ] Après le passage au plan payant, vérifier dans Supabase que les sauvegardes automatiques sont actives et qu’une restauration de test est possible. **moi**
- [ ] Mettre en place une surveillance de disponibilité du site public, du type UptimeRobot, avec alerte e-mail. **moi**
- [ ] Contrôler chaque mois qu’une réservation, un message de contact et un avis arrivent bien sur `NOTIFY_EMAIL`. **moi**

## Contenu réel

- [ ] Fournir le nom définitif de l’établissement, le logo, le slogan et la description courte. **le client**
- [ ] Remplacer « Bar Resto » par le nom réel, dans la configuration du site et dans l’admin Établissement. **moi**
- [ ] Fournir téléphone, WhatsApp, e-mail, adresse, quartier, lien Google Maps, horaires et réseaux. **le client**
- [ ] Saisir ces coordonnées et ces horaires dans l’admin. **le client**
- [ ] Relire la pastille Ouvert / Fermé, la page Contact et le pied de page. **moi**
- [ ] Fournir les vraies photos, la carte, les prix, les formules et les événements. **le client**
- [ ] Saisir pôles, carte, événements, galerie, promotions et formules dans l’admin, avec un texte alternatif sur chaque image. **le client**
- [ ] Vidéo du hero à remplacer par une version du vrai lieu si le client le souhaite. **le client**
- [ ] Publier uniquement de vrais avis. Sans avis publié, l’accueil affiche seulement « Donnez-nous votre avis ». **le client**
- [ ] Renseigner `google_reviews_url` dans l’admin Établissement quand la fiche Google existe. **le client**
- [ ] Supprimer tout le contenu de démonstration depuis le tableau de bord, bouton « Supprimer tout le contenu de démonstration ». **le client**
- [ ] Vérifier que le bandeau « Site en préparation » a disparu et qu’aucun slug `demo-*` n’est encore publié. **moi**
- [ ] Retirer les crédits photo de démonstration devenus inutiles, ou les remplacer par les crédits des photos réelles. **toi**

## Pages légales et SEO

- [ ] Fournir raison sociale, RCCM, NIF, adresse, responsable de publication, hébergeurs (Vercel, Supabase et sa région, Resend), données collectées par les formulaires, finalité, durée de conservation, droits des personnes et contact. **le client**
- [ ] Rédiger les mentions légales et la politique de confidentialité à partir de ces informations. **moi**
- [ ] Faire relire ces textes : relecture juridique recommandée. **moi** + **le client**
- [ ] Remplacer les pages d’attente `/mentions-legales` et `/politique-de-confidentialite` par ces textes. **toi**
- [x] Générer `sitemap.xml` au build, événements publiés inclus, sans `/admin`, `/connexion` ni `/reinitialiser-mot-de-passe`. **toi**
- [x] Publier `robots.txt` : autoriser le site public, interdire `/admin`, `/connexion` et `/reinitialiser-mot-de-passe`, pointer vers le sitemap. **toi**
- [ ] Mettre à jour le JSON-LD Restaurant, les titres, descriptions, Open Graph et canonical avec le nom et l’adresse réels. Le `postalCode` est facultatif : pas d’usage courant des codes postaux à Lomé, on l’ignore. **toi**
- [x] Contrôler que `/connexion` et `/admin` restent en `noindex`. **toi**

## Domaine et e-mails

- [ ] Choisir et acheter le nom de domaine. **le client**
- [ ] Ajouter le domaine au projet Vercel et renseigner les DNS. **moi**
- [ ] Rediriger `resto-tass.vercel.app` vers le domaine final. **moi**
- [ ] Mettre à jour `VITE_SITE_URL` sur Vercel avec l’URL définitive, sans slash final. **moi**
- [ ] Redéployer pour mettre à jour canonical, sitemap et Open Graph avec le domaine final. **moi**
- [ ] Ajouter le domaine dans Supabase : Site URL et Redirect URLs de `/connexion` et `/reinitialiser-mot-de-passe`. **moi**
- [ ] Vérifier le domaine d’envoi dans Resend. **moi**
- [ ] Définir `NOTIFY_FROM` sur Vercel avec une adresse de ce domaine, à la place de `Bar Resto <onboarding@resend.dev>`. **moi**
- [ ] Confirmer que `NOTIFY_EMAIL` reçoit une réservation et un message de contact. **moi**
- [ ] Supprimer ces demandes de test dans l’admin. **moi**
- [ ] Envoyer le sitemap dans Google Search Console. **moi**

## Plans payants

- [ ] Passer le projet Supabase sur un plan payant, pour éviter la pause et garder les sauvegardes. **moi**
- [ ] Passer le projet Vercel sur un plan adapté à un site public (usage commercial, domaine, analytics). **moi**
- [ ] Vérifier après le changement de plan que le site, l’admin et les fonctions de réservation, de contact et d’avis répondent. **toi**

## Google Business Profile

- [ ] Créer ou revendiquer la fiche Google Business Profile de l’établissement. **le client**
- [ ] Y renseigner le même nom, la même adresse, le même téléphone et les mêmes horaires que le site. **le client**
- [ ] Ajouter le lien du site et le lien de réservation. **le client**
- [ ] Reporter le lien Google Maps définitif dans l’admin Établissement. **le client**

## Tests finaux

- [ ] Parcourir l’accueil, la carte, les événements, l’espace de fêtes, la galerie, les avis, la réservation et le contact, sur téléphone et sur ordinateur, en clair et en sombre. **moi**
- [ ] Envoyer une vraie demande de table et un message de contact, puis les traiter dans l’admin, y compris WhatsApp et Appeler. **moi**
- [ ] Envoyer un avis depuis le téléphone, le valider dans l’admin, et vérifier qu’il apparaît sur l’accueil et `/avis`. Un avis refusé n’apparaît nulle part. **moi**
- [ ] Vérifier qu’une demande n’est jamais présentée comme une réservation déjà confirmée. **toi**
- [ ] Relancer Lighthouse mobile en production, 1 chauffe + 5 passages en cache vide, sur l’accueil, la carte, l’espace de fêtes et `/avis` : Performance médiane ≥ 90, Accessibilité 100, CLS < 0,05. **toi**
- [ ] Contrôler le JS initial public ≤ 100 Ko gzip, et que l’admin ne se charge pas sur le site public. **toi**
- [ ] Faire relire le site par le client, contenu et prix compris, avant d’annoncer l’ouverture. **le client**

## Formation et passation

- [ ] Faire une séance de prise en main de l’admin avec le client. **moi**
- [x] Rédiger le guide admin de 2 pages dans `docs/guide-admin.md`. **toi**
- [ ] Remettre ce guide au client. **moi**
- [ ] Décider qui possède les comptes GitHub, Vercel, Supabase, Resend et le nom de domaine. **moi** + **le client**

## Ouverture au public

À faire après le contenu réel, la suppression de la démo, les pages légales, le domaine et les tests finaux. Juste avant l’annonce.

- [ ] Dans Vercel, limiter Deployment Protection aux Preview, pour que le domaine public n’exige plus le partage. **moi**
- [ ] Ouvrir le domaine final dans une fenêtre privée, sans lien de partage, et confirmer que le site s’affiche. **moi**
- [ ] Après l’ouverture, tester l’aperçu d’un lien du site sur WhatsApp et sur Facebook. **moi**
- [ ] Annoncer l’ouverture et retirer tout accès de préproduction encore utile seulement aux tests. **moi**
