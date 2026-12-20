# Boutique DE3X — v3 : vendre plus vite, expliquer le sens

Date : 2026-12-20. Site existant : https://de3x.kenshiroalfaransy.workers.dev (bientôt https://de3xwear.fr),
dépôt `laurentdex/de3x`, site statique (HTML, CSS, JS sans dépendance) déployé par Cloudflare Workers.
Catalogue : `data/products.json`, mis à jour toutes les heures par le robot (`scripts/sync.mjs`, API officielle Spreadshirt).

## Intention

Le propriétaire veut que le visiteur **achète plus vite** et **comprenne le sens** des créations
(engagement pour la Palestine, foi, héritage historique). Liste qu'il a donnée et validée :

1. Produits phares (3–4) avec prix, visibles immédiatement.
2. Bouton d'achat direct vers la fiche Spreadshirt de chaque produit.
3. Page Histoire : origine et signification des créations historiques.
4. Sécurité du site et protections.
5. Grammage réel des vêtements et informations de coupe.
6. Explication de la fabrication à la demande.
7. Version anglaise via un bouton on/off ; « LA RUE PARLE. » reste tel quel.
8. Collection classée en 5 catégories (ajout du propriétaire).

## Objectifs

### 1. Les incontournables (produits phares)
Section juste sous la bannière (avant le bandeau défilant), titre « LES INCONTOURNABLES » / EN « THE ESSENTIALS ».
4 cartes : photo, nom, prix, bouton **ACHETER**. Liste par défaut (une ligne de config, par mot-clé de nom) :
Alhamdoulillah, OTTOMAN EMPIRE, CONSTANTINOPLE 1453 — Ronces, Palestine rouge. Un mot-clé sans article publié
est sauté ; si moins de 4 trouvés, on complète avec les premiers articles publiés. Les articles « à venir » n'y figurent pas.

### 2. Bouton ACHETER
Chaque carte publiée (phares et collection) porte un lien **ACHETER** vers son URL Spreadshirt (nouvel onglet).
Cliquer ailleurs sur la carte ouvre toujours la fiche détaillée. Les articles « à venir » gardent « Bientôt disponible »,
sans bouton. Le HTML doit rester valide : pas de lien dans un `<button>` (la carte devient un conteneur
avec un bouton « voir » et un lien « acheter »).

### 3. Page Histoire (`histoire.html`)
Même en-tête, pied de page, polices, fond gris et style que l'accueil ; lien « Histoire » dans le menu.
Un bloc par sujet, regroupé par catégorie, avec un visuel du site (logo Palestine, cœur keffieh, photos
mannequins, logo DE3X à défaut) et un texte court (60–110 mots), factuel, qui met en avant le personnage ou l'engagement :
- RESISTANCE : Palestine (identité, terre, keffieh comme symbole), Gaza, Cœur keffieh.
- FAITH : Alhamdoulillah (« louange à Dieu », gratitude), In Allah We Trust.
- HERITAGE : Constantinople 1453 (prise par Mehmed II le 29 mai 1453, fin de l'Empire byzantin),
  Empire ottoman (fondé vers 1299 par Osman Ier, jusqu'en 1922), Barbarossa (Hayreddin, grand amiral ottoman,
  bataille de Préveza 1538), Salah ad-Din (fondateur de la dynastie ayyoubide, reprend Jérusalem en 1187).
- CORE : DE3X, Kouffik — courte présentation de la marque (textes du manifeste), sans inventer d'histoire de Kouffik.
Chaque bloc ayant des articles en boutique offre un lien « Voir les pièces » vers la catégorie dans la collection.
Les textes sont rédigés par l'agent et relus par le propriétaire avant mise en ligne finale.

### 4. Sécurité
Fichier `_headers` servi par Cloudflare : Content-Security-Policy (soi-même, Google Fonts,
image.spreadshirtmedia.net, pas de script tiers), X-Content-Type-Options nosniff, Referrer-Policy
strict-origin-when-cross-origin, X-Frame-Options DENY / frame-ancestors 'none', Permissions-Policy restrictive,
Strict-Transport-Security. Le site ne collecte aucune donnée ; aucun secret dans le code (la clé API reste un secret GitHub).
Tous les liens externes en `rel="noopener"`. Tests e2e inchangés sous la CSP (pas de style ou script inline bloqué).

### 5. Matière et coupe
Le robot enregistre pour chaque article les informations du type de vêtement fournies par Spreadshirt
(`shortDescription`, `description` nettoyée du HTML en lignes de texte, `sizeFitHint`), en français et en anglais
(appel `productTypes` avec `locale=fr_FR` puis `en_GB`). La fiche affiche un bloc « Matière & coupe » / « Fabric & fit ».
**Aucun chiffre inventé** : si Spreadshirt ne donne pas le grammage, le bloc montre ce qui existe ; le propriétaire sera
prévenu pour fournir la valeur.

### 6. Fabrication à la demande
Section de l'accueil (après la collection) et rappel court dans la fiche : chaque pièce est imprimée après la commande
par Spreadshirt, pas de stock ni de gaspillage, délais et frais affichés par Spreadshirt au moment du paiement.
Aucun délai chiffré inventé.

### 7. FR / EN
Bouton dans l'en-tête « FR | EN » (aria-pressed), choix mémorisé (localStorage), `lang` du document mis à jour,
langue initiale = choix mémorisé sinon français. Textes fixes marqués `data-i18n` avec un dictionnaire FR/EN dans un module JS.
Ne sont jamais traduits : « LA RUE PARLE. », noms des designs, noms de catégories « DE3X __ … », slogans anglais déjà existants.
Contenus dynamiques (catégories, phares, fiche, « Bientôt disponible », prix formatés selon la langue) suivent la langue.
Le type de vêtement et « Matière & coupe » utilisent la version anglaise fournie par Spreadshirt quand elle existe.
Le lien ACHETER reste vers la boutique française (seule boutique).

### 8. Cinq catégories
DE3X __ RESISTANCE, DE3X __ FAITH, DE3X __ HERITAGE, DE3X __ CORE, DE3X __ UNDERGROUND.
Classement automatique par mots du nom (sans accents ni casse) :
RESISTANCE : palestine, gaza, keffieh, coeur ; FAITH : alhamdoulillah, allah ;
HERITAGE : constantinople, ottoman, barbarossa, salah ; CORE : de3x, kouffik ; sinon UNDERGROUND.
Collection : barre de boutons [TOUT] + 5 catégories qui filtrent la grille ; en mode TOUT, articles groupés sous
le titre de leur catégorie. Une catégorie vide affiche un encart « Bientôt » (UNDERGROUND : « Créations expérimentales — bientôt »).
Les articles « à venir » sont classés de la même façon.

## Non-objectifs
- Pas de panier ni de paiement sur le site (Spreadshirt s'en charge).
- Pas de traduction automatique ni de boutique anglaise séparée.
- Pas de configuration du domaine de3xwear.fr dans ce travail (fait par le propriétaire dans Cloudflare/OVH ;
  l'adresse du robot sera mise à jour ensuite).

## Anti-objectifs
- Inventer des chiffres (grammage, délais) ou des faits historiques.
- Traduire « LA RUE PARLE. ».
- Casser l'existant : mise à jour horaire, logo de secours des photos, fiche, accessibilité, affichage mobile 375 px.

## Contraintes
Zéro dépendance ; Node 22 `node:test` + Playwright préinstallé pour les tests ; même charte (fond #262626, rouge #d7261e,
Anton + Inter). Développement dans `/home/user/de3x` (branche main, déployée), copie miroir dans `superpowers/de3x-boutique`.

## Approches
1. **Retenue — prolonger le site statique actuel** : nouveaux modules JS (catégories, i18n, phares), page `histoire.html`,
   `_headers` Cloudflare, robot enrichi. Cohérent avec l'existant, gratuit, testable.
2. Écarter : générateur de site / framework (Astro, Next) — dépendances et réécriture pour un gain nul ici.
3. Écarter : traduction via un service externe — script tiers, coût, qualité incertaine, contredit la CSP.

## Décisions de l'agent (après relecture)
- **Relecture de la page Histoire** : la page est mise en ligne *sans lien dans le menu* ; le propriétaire la relit
  à son adresse directe. Le lien « Histoire » du menu est ajouté après son accord (petit commit séparé).
- **Données Spreadshirt de matière/coupe** : le robot est construit et testé sur une réponse au format de la
  documentation officielle (champs `shortDescription`, `description`, `sizeFitHint`) ; la vraie réponse est vérifiée
  au premier passage horaire, avant d'annoncer quoi que ce soit au propriétaire.
- **Descriptions des designs en anglais** : le texte saisi par le propriétaire sur Spreadshirt reste tel quel en mode EN
  (pas de second passage API, pas de dictionnaire par design) ; seuls les textes du site, le type de vêtement et
  « Matière & coupe » changent de langue.
- **Grammage fourni à la main** : fichier `data/complements.json`, tenu à la main et jamais réécrit par le robot,
  indexé par type de vêtement (`productTypeId`) avec `fr`/`en` ; la fiche l'affiche en tête de « Matière & coupe ».
  Le robot enregistre donc `productTypeId` sur chaque article.
- **Palestine rouge en produit phare** : sauté tant qu'il n'est pas publié ; remplacé automatiquement par le premier
  article publié, puis apparaît dès sa publication.

## Laissé au constructeur
Mise en forme exacte, textes anglais, découpage des modules, ordre des sections secondaires.
