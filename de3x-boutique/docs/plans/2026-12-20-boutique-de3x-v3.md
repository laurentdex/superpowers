# Boutique DE3X v3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produits phares + bouton ACHETER, 5 catégories, matière & coupe, fabrication à la demande, FR/EN, page Histoire, en-têtes de sécurité.

**Architecture:** Site statique existant (`/home/user/de3x`, branche `main`, déployée par Cloudflare à chaque push). Nouveaux modules ES : `js/i18n.js` (dictionnaire + bascule), logique pure dans `js/catalog.js` (catégories, phares). Robot `scripts/sync.mjs` enrichi (matière FR/EN). Page `histoire.html` + `js/histoire.js`. Fichier `_headers` Cloudflare.

**Tech Stack:** HTML/CSS/JS sans dépendance, Node 22 `node:test`, Playwright préinstallé.

**Spec:** `de3x-boutique/docs/2026-12-20-boutique-de3x-v3-design.md`

## Global Constraints
- Zéro dépendance ; `npm test` = `node --test tests/*.test.mjs` doit rester vert.
- « LA RUE PARLE. », noms des designs et titres « DE3X __ … » ne sont jamais traduits.
- Aucun chiffre (grammage, délai) ni fait historique inventé.
- Pas de `<a>` dans un `<button>`. Liens externes `target="_blank" rel="noopener"`.
- Aucun style/script inline dans le HTML (CSP) ; manipulations CSSOM en JS autorisées.
- Existant préservé : logo de secours des photos, fiche, Escape/croix/fond ferment, mobile 375 px sans débordement.
- Travail dans `/home/user/de3x` ; à la fin, copie miroir vers `/home/user/superpowers/de3x-boutique` (branche `claude/modest-wozniak-t2rfjf`).
- Le lien « Histoire » n'est PAS ajouté au menu dans ce plan (après relecture du propriétaire).

## Review Focus
1. Catalogue réel (22 articles, doublons de nom hoodie/tee) : phares sans doublon de design, catégories correctes.
2. Bascule EN puis rechargement : langue conservée, prix au format anglais, fiche ouverte en EN.
3. Ancienne carte « à venir » qui ferait doublon avec un article publié (cas PALESTINE — Pinceau Rouge).
4. CSP réelle : aucune violation console sur accueil et Histoire (polices Google, images Spreadshirt).
5. `products.json` sans champ `matiere` (ancien format) : la fiche s'affiche sans bloc, sans erreur.

---

### Task 1: Logique catalogue (catégories, phares, à venir)

**Files:** Modify `js/catalog.js`, `js/a-venir.js`; Test `tests/catalog.test.mjs`

**Interfaces — Produces:**
- `CATEGORIES: {id, titre}[]` dans l'ordre resistance, faith, heritage, core, underground ; titres `DE3X __ RESISTANCE` …
- `categorie(nom: string) → id` (mots sans accents/casse : resistance: palestine gaza keffieh coeur ; faith: alhamdoulillah allah ; heritage: constantinople ottoman barbarossa salah ; core: de3x kouffik ; sinon underground). Mot entier.
- `PHARES = ['palestine pinceau rouge','alhamdoulillah','ottoman empire epines','constantinople 1453 ronces']`
- `phares(produits, motcles = PHARES, n = 4) → produit[]` : uniquement produits avec `orderLink`, premier match par mot-clé (nom normalisé contient), pas deux fois le même `nom`, complété par les premiers publiés de noms distincts.
- `formatPrice(n, lang = 'fr')` : fr → `54,99 €`, en → `€54.99`.

- [ ] Step 1: tests — `categorie('PALESTINE — Pinceau Rouge')==='resistance'`, `'IN ALLAH WE TRUST — Lettrage Noir'→faith`, `'SALAH AD-DIN — Aigle'→heritage`, `'BARBAROSSA HAYREDDIN'→heritage`, `'Cœur keffieh'→resistance`, `'Neon Circuit'→underground` ; `phares(synced)` renvoie 4 articles de noms distincts, le 1er est PALESTINE — Pinceau Rouge ; `phares` sur liste sans match complète à 4 ; `formatPrice(54.99,'en')` matche `/^€54\.99$/` ; `mergeCatalog(synced, aVenir)` ne contient aucun article à venir dont le design est publié (palestine rouge, gaza).
- [ ] Step 2: lancer `node --test tests/catalog.test.mjs` → FAIL (exports absents).
- [ ] Step 3: implémenter ; dans `a-venir.js`, retirer `palestine-rouge` (publié) — garder `palestine-gothique` ; `gaza` est masqué par mergeCatalog. Ajuster le test existant « 3 à venir » au nouveau nombre.
- [ ] Step 4: test → PASS ; `npm test` peut échouer côté site (compte de cartes) : corrigé en Task 4.
- [ ] Step 5: commit.

### Task 2: Robot — matière & coupe FR/EN

**Files:** Modify `scripts/sync.mjs`; Test `tests/sync-api.test.mjs`

**Interfaces — Produces:** chaque article API gagne `productTypeId: string`, `produitEn: string`, `matiere: { fr: {resume, details: string[], coupe}, en: {…} }` (champs vides omis). `apiUrl(path, params, locale='fr_FR')`. `nettoyer(html) → string[]` (lignes : `<li>`, `<br>`, `\r\n` séparent ; balises retirées ; entités `&amp; &quot; &#39; &lt; &gt; &nbsp;` décodées ; vides retirés).

- [ ] Step 1: tests — le faux `productType` a `shortDescription`, `description: 'Doux.\\r\\n<ul class="x"><li>Grammage : 350 g/m²</li><li>100 % coton</li></ul>'`, `sizeFitHint: 'oversize fit'` ; en `en_GB` noms anglais. Assert `p.matiere.fr.details` = `['Doux.','Grammage : 350 g/m²','100 % coton']`, `p.matiere.en.resume` anglais, `p.produitEn` anglais, `p.productTypeId==='2963'`, deux appels productTypes (fr_FR, en_GB) pour un seul type ; l'échec de l'appel en_GB ne fait pas échouer (matière en absente). Adapter l'assertion existante `locale=fr_FR` sur tous les appels → tous sauf ceux en en_GB.
- [ ] Step 2: FAIL. Step 3: implémenter. Step 4: PASS + `npm test` du fichier. Step 5: commit.

### Task 3: Traductions et bascule FR/EN

**Files:** Create `js/i18n.js`; Test `tests/i18n.test.mjs`

**Interfaces — Produces:** `TEXTES = { fr: {...}, en: {...} }` mêmes clés ; `langue() → 'fr'|'en'` (localStorage `de3x-lang`, défaut fr) ; `t(cle)` ; `appliquer(root=document)` : `[data-i18n]` → textContent, `[data-i18n-aria]` → aria-label, `[data-i18n-alt]` → alt ; met `document.documentElement.lang` ; `brancherBascule(bouton, onChange)` : boutons `[data-lang]` avec `aria-pressed`, mémorise, appelle `appliquer` puis `onChange`.

- [ ] Step 1: test unitaire — mêmes clés en fr/en, aucune valeur vide, aucune valeur égale à « LA RUE PARLE. ». Step 2: FAIL. Step 3: implémenter (le module ne touche `localStorage`/`document` que dans les fonctions). Step 4: PASS. Step 5: commit.

### Task 4: Accueil — phares, catégories, ACHETER, matière, fabrication, FR/EN

**Files:** Modify `index.html`, `js/app.js`, `css/style.css`; Create `data/complements.json` (`{}` documenté : `{"2963": {"fr": "…", "en": "…"}}`); Test `tests/site.test.mjs`

**Interfaces — Consumes:** Task 1, 2, 3.

Comportement : section `#phares` sous la bannière (4 cartes) ; barre `.filtres` [TOUT]+5 (`aria-pressed`) ; en TOUT, groupes `.groupe[data-cat]` avec titre ; catégorie vide → encart bientôt (UNDERGROUND « Créations expérimentales — bientôt ») ; carte = `div.card[data-id]` contenant `button.voir` (image + nom → fiche) et, si publié, `a.acheter` (ACHETER/BUY) ; fiche : produit en EN si `produitEn`, bloc `.matiere` (complément manuel en tête, puis resume, details, coupe) si présent, rappel fabrication à la demande ; section `#fabrication` après la collection ; bascule `FR | EN` dans l'en-tête ; tous les textes fixes en `data-i18n` ; re-rendu dynamique au changement de langue.

- [ ] Step 1: tests e2e (réécrire ceux qui comptaient 9 cartes : compter à partir des données) — 4 phares avec prix et `a.acheter` href = `orderLink` ; chaque carte publiée de la collection a `a.acheter` vers Spreadshirt, aucune carte à venir n'en a ; filtre FAITH n'affiche que des cartes de catégorie faith, TOUT les remet ; UNDERGROUND vide affiche l'encart ; bascule EN → `#phares h2` = « THE ESSENTIALS », h1 = « LA RUE PARLE. », `html[lang=en]`, prix `€54.99`, rechargement conserve EN ; fiche avec `matiere` (via `page.route` sur `data/products.json` injectant une matière) affiche `.matiere` ; sans matière, pas de bloc ; tests existants (fermeture, 375 px, secours photo, hauteurs égales des cartes de la collection) toujours verts.
- [ ] Step 2: FAIL. Step 3: implémenter. Step 4: `npm test` → PASS. Capture mobile + bureau, vérifiée à l'œil. Step 5: commit.

### Task 5: Page Histoire

**Files:** Create `histoire.html`, `js/histoire.js`, `js/histoire-textes.js`; Modify `css/style.css`; Test `tests/histoire.test.mjs`

Blocs groupés par catégorie (RESISTANCE : Palestine, Gaza, Cœur keffieh ; FAITH : Alhamdoulillah, In Allah We Trust ; HERITAGE : Constantinople 1453, Empire ottoman, Barbarossa Hayreddin, Salah ad-Din ; CORE : DE3X), texte FR et EN de 60–110 mots, faits de la spec uniquement, visuel du site (logos Palestine, cœur, photos, logo DE3X). Lien « Voir les pièces » → `index.html#cat-<id>` (l'accueil active le filtre depuis le hash). Même en-tête (avec bascule FR/EN), pied, fond. Non lié dans le menu.

- [ ] Step 1: tests e2e — 4 groupes, ≥ 9 blocs, chaque bloc a titre, texte non vide, image chargée ; bascule EN change le texte du bloc Constantinople et conserve « LA RUE PARLE. » ; `index.html#cat-faith` ouvre l'accueil filtré FAITH ; 375 px sans débordement horizontal.
- [ ] Step 2: FAIL. Step 3: implémenter. Step 4: PASS. Step 5: commit.

### Task 6: Sécurité

**Files:** Create `_headers`; Test `tests/securite.test.mjs`

`_headers` pour `/*` : CSP `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https://image.spreadshirtmedia.net data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'; object-src 'none'; upgrade-insecure-requests`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`, `Strict-Transport-Security: max-age=31536000`.

- [ ] Step 1: test — lit `_headers`, vérifie chaque en-tête ; e2e : `page.route('http://localhost:*/**')` ajoute la CSP du fichier aux réponses HTML, ouvre accueil et histoire, aucune erreur console contenant « Content Security Policy », cartes affichées. Step 2: FAIL. Step 3: créer le fichier. Step 4: PASS. Step 5: commit.

## Fin
`npm test` vert ; revue finale par un relecteur neuf ; push `main` (déploiement), vérification du site en ligne (Firecrawl) ; copie miroir + push branche superpowers ; envoyer au propriétaire le lien de relecture `…/histoire.html`.
