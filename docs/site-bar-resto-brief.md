# Brief — Site vitrine bar-restaurant & espace événementiel — fait foi

> Le lire EN ENTIER avant de coder et le relire avant chaque commit. Quand le code diffère du brief, c'est le brief qui gagne. Les éléments notés [À FOURNIR] viennent du client : ne jamais les inventer.

## 1. Contexte
Nouvel établissement à Lomé (Togo) qui vient d'ouvrir, avec plusieurs pôles sous un même toit :
- bar,
- restaurant,
- pâtisserie,
- fast-food,
- espace de fêtes et d'événements (privatisation, anniversaires, mariages, soirées d'entreprise).

Nom de l'établissement : [À FOURNIR] (utiliser « Nom de l'établissement » en attendant, dans un seul fichier de configuration).

Objectifs du site, dans cet ordre :
1. Donner envie de venir (ambiance, photos, vidéos).
2. Montrer la carte et les prix.
3. Faire réserver une table ou demander un devis pour l'espace de fêtes (WhatsApp en priorité).
4. Annoncer les événements à venir et montrer les événements passés.
5. Permettre au client de tout mettre à jour lui-même depuis un espace admin.

Public : majoritairement sur téléphone, connexion mobile parfois lente. Conception MOBILE D'ABORD.

## 2. Règles non négociables
- Nouveau projet dans un NOUVEAU dossier, NOUVEAU dépôt GitHub, NOUVEAU projet Supabase et NOUVEAU projet Vercel. Ne jamais modifier le dossier du portfolio.
- AUCUN contenu inventé : pas de faux avis, faux prix, faux plats, faux événements, fausses photos de banque d'images présentées comme réelles. Tant que le contenu manque : états vides propres ou textes de remplacement clairement marqués « [À REMPLACER] », visibles uniquement en développement.
- Aucune clé secrète dans le code ni dans une variable VITE_. SUPABASE_SERVICE_ROLE_KEY uniquement côté serveur (fonctions api/ sur Vercel, et script de seed local via .env.local).
- RLS sur toutes les tables, même modèle que le portfolio (table admins + public.is_admin() en SECURITY DEFINER avec search_path = '').
- Montrer tout SQL et S'ARRÊTER avant exécution par l'utilisateur.
- Langue : français. Prévoir vue-i18n pour pouvoir ajouter l'anglais plus tard, sans le traduire maintenant.
- Monnaie : FCFA, format « 3 500 FCFA » (espace insécable). Fuseau horaire : Africa/Lome.

## 3. Reprise du système du portfolio
Le dossier du portfolio est disponible en local (chemin donné par l'utilisateur). Y COPIER (pas de lien, pas d'import entre projets) :
- tokens (src/styles/tokens.css) clair ET sombre, polices Geist / Fraunces italique / Geist Mono auto-hébergées, easing var(--ease) ;
- composants UI : Button (texte qui roule), Card, SectionHeader (titres mot par mot), Eyebrow, BrowserFrame/PhoneFrame si utiles, Marquee, CursorBadge, lightbox accessible, MobileTabBar ;
- mode sombre (script anti-flash dans le <head>, bascule, theme-color) ;
- utilitaires de mouvement (chargement après le premier affichage, révélations au scroll, sécurité de révélation à 1,5 s, recréation à chaque navigation, prefers-reduced-motion) ;
- composants admin de la refonte (AdminLayout, Sidebar, ItemList, FormField, ImageUploader, ConfirmDialog, Toast, StatusBadge, SaveBar, Skeleton) ;
- correctifs déjà appris : pas de 100vw, rechargement unique en cas de chunk périmé, Cache-Control no-cache sur index.html.

Mêmes couleurs que le portfolio : papier #F6F3EE, encre #15130F, accent #0D7251 (et leurs équivalents sombres). Toutes les couleurs passent par les tokens, pour qu'une couleur de marque du client puisse remplacer l'accent dans un seul fichier plus tard. Logo du client [À FOURNIR] : header, footer, favicon, image Open Graph.

## 4. Stack
Vue 3 + Vite + Vue Router + Pinia + vue-i18n, Supabase (Postgres, Auth, Storage), Vercel (site + fonctions api/), GSAP et Lenis chargés après le premier affichage, Vercel Web Analytics.

## 5. Base de données (migration unique, à valider avant exécution)
Colonnes communes aux tables de contenu : id uuid, slug unique (trigger fill_slug), position, is_published (défaut true), created_at, updated_at (trigger).

- settings (ligne unique) : nom, slogan, description courte, téléphone, numéro WhatsApp (format international), email, adresse, lien Google Maps, latitude/longitude, horaires (jsonb : par jour, une ou plusieurs plages, fermetures exceptionnelles), réseaux sociaux, texte d'annonce (bandeau) avec dates de début/fin, gamme de prix.
- poles : nom, accroche, description, image de couverture, vidéo facultative, horaires spécifiques facultatifs (sinon ceux de settings), lien WhatsApp avec message prérempli propre au pôle.
- menu_categories : nom, pôle, position.
- menu_items : nom, description, prix_fcfa (integer), image facultative, catégorie, étiquettes (text[] : nouveau, épicé, végétarien, maison, best-seller), is_available (« victime de son succès »), is_featured (mis en avant sur l'accueil).
- events : titre, sous-titre, date et heure de début, de fin, lieu (pôle ou espace), affiche (portrait), image de couverture (paysage), description, prix d'entrée facultatif, lien ou bouton de réservation, vidéo (URL YouTube/Vimeo ou fichier), galerie après l'événement. « À venir » ou « passé » est CALCULÉ à partir des dates, jamais saisi.
- event_media : event_id, type (image/vidéo), fichier ou URL, légende, position.
- gallery_items : type (image/vidéo), fichier ou URL, poster, légende, album (ambiance, plats, pâtisserie, soirées, espace de fêtes), pôle facultatif.
- promotions : titre, texte, image, lien, date de début, date de fin, emplacement (bandeau, accueil, carte). Affichées uniquement entre leurs dates.
- packages (formules de l'espace de fêtes) : nom, capacité min/max, description, ce qui est inclus (text[]), prix « à partir de » facultatif (sinon « sur devis »), images.
- testimonials : auteur, texte, note facultative, source, is_published défaut FALSE. Uniquement de vrais avis saisis par le client.
- reservation_requests : type (table / espace de fêtes / événement), nom, téléphone, email facultatif, date souhaitée, heure, nombre de personnes, formule ou événement concerné, message, statut (nouveau, confirmé, refusé, terminé), created_at. Aucun accès anon ; insertion uniquement via la fonction serveur ; lecture et mise à jour réservées à l'admin.
- contact_messages : même modèle.
- page_views (facultatif, même modèle que l'onglet Visiteurs du portfolio).
- admins.

Bucket « media » public : lecture par URL, aucune policy de listage public, écriture et suppression réservées à l'admin, policies limitées à bucket_id = 'media'. Types : jpeg, png, webp, avif, mp4, pdf. Taille max 10 Mo par fichier.

## 6. Médias (images et vidéos)
- Images : compression WebP dans le navigateur avant envoi (1600 px max + variante 600 px), aperçu, recadrage par point focal facultatif.
- Vidéos : mode par défaut = lien YouTube/Vimeo (lecteur chargé seulement au clic, avec poster). Fichier dans Storage seulement pour les courtes boucles d'ambiance : avertissement au-delà de 3 Mo, refus au-delà de 10 Mo, recommandation affichée : 15 à 30 s, 720p, sans son. Poster obligatoire.
- Vidéo d'ambiance de l'accueil : muette, en boucle, preload="none" + poster, lancée seulement sur grand écran ou si la connexion le permet (pas en saveData ni en 2G/3G, pas en mouvement réduit). Sur mobile lent : poster seul.

## 7. Site public
Barre mobile (< 768 px) : « Carte », « Réserver » (au centre, accent plein), « WhatsApp ».
Header : logo, navigation (Carte, Événements, Espace de fêtes, Galerie, Contact), pastille « Ouvert » / « Fermé · ouvre à 11 h » calculée en direct depuis les horaires (fuseau Africa/Lome), bascule clair/sombre, CTA « Réserver ».

### Accueil
1. Bandeau d'annonce facultatif (settings ou promotion active).
2. Hero : vidéo d'ambiance ou photo, H1 avec un mot en Fraunces italique (proposer 3 variantes à l'utilisateur), sous-titre, pastilles réelles (quartier, « Ouvert / Fermé », pôles), boutons « Réserver une table » et « Voir la carte ».
3. Les pôles : cartes (bar, restaurant, pâtisserie, fast-food, espace de fêtes) avec photo, accroche, horaires du jour et lien.
4. Prochain événement : grande carte (affiche, date, compte à rebours si < 7 jours, bouton réserver). Masqué s'il n'y en a pas.
5. Plats vedettes : is_featured, avec prix.
6. Promotion en cours : masquée s'il n'y en a pas.
7. Événements passés : pile de cartes déplaçable (reprise de ProjectDeck) avec les couvertures, ouvrant la page de l'événement.
8. Galerie : extrait en maçonnerie, lightbox.
9. Avis : uniquement les publiés ; masqué sinon.
10. Infos pratiques : adresse, horaires de la semaine (jour courant mis en avant), carte Google Maps chargée seulement au clic (façade statique avant), bouton « Itinéraire ».
11. Footer encre : logo, réseaux, téléphone, WhatsApp, horaires, mentions légales, nom géant animé.

### La carte (/carte)
Onglets par pôle, puis catégories en ancres collantes ; recherche simple ; filtres par étiquette ; prix en FCFA ; plats indisponibles grisés avec la mention « Victime de son succès » ; plat ouvert en fiche (image, description). Bouton « Commander sur WhatsApp » qui prérempli un message avec le nom du plat (pas de panier ni de paiement en ligne dans cette version).

### Événements (/evenements et /evenements/:slug)
À venir (ordre chronologique) puis passés (ordre inverse). Page d'un événement : affiche, date, lieu, description, bouton réserver (formulaire ou WhatsApp), et pour un événement passé : galerie et vidéo. JSON-LD Event pour les événements à venir.

### Espace de fêtes (/espace-de-fetes)
Présentation de l'espace (photos, vidéo, capacités), formules (packages) avec ce qui est inclus et « à partir de » ou « sur devis », types d'événements accueillis, galerie des fêtes passées, formulaire de demande de devis (type d'événement, date, nombre d'invités, formule, budget facultatif, message) + bouton WhatsApp.

### Galerie (/galerie)
Albums en filtres, maçonnerie, lightbox (images et vidéos), chargement progressif.

### Contact & accès (/contact)
Formulaire, téléphone, WhatsApp, email, carte, horaires, réseaux.

### Pages légales
Mentions légales et politique de confidentialité, informations du client [À FOURNIR].

## 8. Réservations et formulaires
- Fonction serveur api/reservation et api/contact : validation, champ piège anti-robot, limite de 5 envois par heure par empreinte anonyme, enregistrement dans Supabase avec la clé serveur, puis notification (email via Web3Forms ou Resend si la clé est fournie).
- Toujours proposer aussi WhatsApp : message prérempli avec les informations saisies.
- Message de confirmation clair : « Demande reçue, nous vous confirmons par WhatsApp ou par téléphone. » Une demande n'est jamais présentée comme une réservation confirmée.

## 9. Espace admin
Même apparence que la refonte admin du portfolio. Barre latérale :
- Général : Tableau de bord, Réservations (badge des nouvelles), Messages, Visiteurs (si activé), Établissement (settings), Horaires.
- Contenu : Pôles, Carte (catégories et plats, avec bascule rapide disponible / indisponible directement dans la liste), Événements (avec médias), Promotions, Galerie, Formules de l'espace de fêtes, Avis.
- En bas : Voir le site, Déconnexion.
Tableau de bord : réservations à traiter, prochains événements, promotions actives et à venir, plats indisponibles, derniers éléments modifiés.
Réservations : liste filtrable par statut et date, détail, boutons « Confirmer sur WhatsApp » et « Appeler », changement de statut.
Horaires : éditeur par jour (plages multiples) et fermetures exceptionnelles, avec aperçu de la pastille Ouvert/Fermé.
Connexion : email + mot de passe, mot de passe oublié, inscriptions désactivées dans Supabase. Prévoir deux comptes admin : le client et le développeur.

## 10. SEO local
- JSON-LD Restaurant (ou FoodEstablishment) avec adresse, géolocalisation, horaires, téléphone, servesCuisine, priceRange, menu (URL de /carte), et Event pour chaque événement à venir.
- Title et description par page, Open Graph (image générée depuis le logo et une photo), sitemap.xml généré au build (événements inclus), robots.txt, canonical.
- Textes avec le quartier et « Lomé » de façon naturelle.

## 11. Performance, accessibilité, qualité
- JS initial ≤ 100 Ko gzip ; admin, lightbox, carte Google Maps, lecteurs vidéo et GSAP hors du chargement initial.
- Lighthouse mobile (1 chauffe + 5 passages en cache vide) sur l'accueil, la carte et l'espace de fêtes, en clair et en sombre : Performance médiane ≥ 90, Accessibilité 100, CLS < 0,05.
- Contraste AA, cibles ≥ 44 px, clavier, focus visible, un seul H1 par page, alt sur toutes les images (champ alt obligatoire dans l'admin).
- Tests à 360, 390, 768, 1280 px ; navigation interne sans actualisation ; aucun débordement horizontal.

## 12. Déroulé
0. Initialiser le projet, copier le système du portfolio, configurer .env.example, .gitignore (.env, .env.local, .vercel, tools-local/). Montrer la structure.
1. Migration SQL complète : la montrer et S'ARRÊTER.
2. Après exécution par l'utilisateur : client Supabase, stores Pinia, fallback vide.
3. Site public, page par page, un commit par page.
4. Fonctions serveur (réservation, contact).
5. Espace admin.
6. SEO, pages légales, analytics.
7. Vérifications complètes, push, Preview Vercel, récapitulatif avec la liste de ce que le client doit fournir et saisir.
Chaque étape sur une branche dédiée, fusionnée dans main uniquement si les vérifications sont vertes. Ne jamais laisser de modifications non commitées sur main.

## 13. Checklist de lancement (avant ouverture publique)
- Retirer la protection Vercel de la production (Deployment Protection → previews uniquement), pour que le domaine public et Lighthouse ne passent plus par le partage SSO.
- Supprimer le contenu de démonstration (`demo-*`, bandeau « Site en préparation », promotions / événements / plats de seed).
