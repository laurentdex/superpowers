# Boutique DE3X Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static DE3X storefront whose product cards open a detail window and send the buyer to the exact article on the Spreadshop to pay.

**Architecture:** Plain static site (no build, no dependencies). Product data lives in `js/products.js`; pure logic (price formatting, validation, order link) in `js/catalog.js`, tested with `node:test`; DOM rendering in `js/app.js`, tested end-to-end with the preinstalled Playwright.

**Tech Stack:** HTML, CSS, vanilla ES modules, Node `node:test`, Playwright (preinstalled, `require('playwright')`), `python3 -m http.server` for local serving. Hosting: Cloudflare Pages (later step, needs the user).

**Spec:** `de3x-boutique/docs/2026-12-17-boutique-de3x-design.md`

## Global Constraints
- Project root: `/home/user/superpowers/de3x-boutique/`, committed for now on the session branch `claude/modest-wozniak-t2rfjf` of this repo; moved to its own repo in Task 3.
- Zero runtime dependencies; no npm install.
- All visible text in French. Brand: "DE3X", tagline "LA RUE PARLE." (from the Spreadshop "about" text).
- Look: black/near-black background (#0b0b0b), off-white text, accent red #d7261e (from the hoodie prints).
- Every product has `fournisseur: "spreadshirt"` in v1.
- Order button opens the product's Spreadshop URL unchanged (query string included), `target="_blank" rel="noopener"`.

## Real catalog (scraped 2026-12-17 from https://de3xofficiel.myspreadshop.fr/all) — all "Sweat à capuche unisexe oversize épais SPREAD", 54,99 €
| id | nom | url |
|---|---|---|
| alhamdoulillah-gothique | Alhamdoulillah — Gothique Blanc | https://de3xofficiel.myspreadshop.fr/alhamdoulillah+gothique+blanc-A6b2421a86dbbe86868ce7c84?sellable=gNOJDL4R8yF7a3zAwm0N-2963-22&appearance=1257 |
| ottoman-empire-epines | OTTOMAN EMPIRE — Épines | https://de3xofficiel.myspreadshop.fr/ottoman+empire+epines-A6b2421a84eb6c937d56b62f3?sellable=DqgAQ5aBoRH9zmXLXQyq-2963-22&appearance=1257 |
| ottoman-empire | OTTOMAN — Empire | https://de3xofficiel.myspreadshop.fr/ottoman+empire-A6b2421a8eedd245e01b43106?sellable=DqgAQ5aAOnfVrgXLE18d-2963-22&appearance=1257 |
| constantinople-ronces | CONSTANTINOPLE 1453 — Ronces | https://de3xofficiel.myspreadshop.fr/constantinople+1453+ronces-A6b2421a86dbbe86868ce7c83?sellable=3Le4n9bDJQhvn4kLyreO-2963-22&appearance=1257 |
| constantinople-chiffres | CONSTANTINOPLE 1453 — Chiffres Arabes | https://de3xofficiel.myspreadshop.fr/constantinople+1453+chiffres+arabes-A6b2421a7eedd245e01b42af9?sellable=bNOJMYbRY3t8y7B4M1qz-2963-22&appearance=1257 |
| constantinople-empire | CONSTANTINOPLE 1453 — Empire | https://de3xofficiel.myspreadshop.fr/constantinople+1453+empire-A6b2421a84eb6c937d56b62f4?sellable=rNeJ8d97RDcqeOLvLpVy-2963-22&appearance=1257 |

Product images: `https://image.spreadshirtmedia.net/image-server/v1/products/<code>/views/1/<name>.png?width=800&height=800&appearanceId=1257&backgroundColor=111111` (codes as scraped). Also listed as `url: null` "Bientôt disponible": **Palestine (rouge)**, **Gaza**, **Palestine (metal)** — shown on the user's mannequin photos but not on the Spreadshop yet.

## Review Focus
1. Product with `url: null` → card shows "Bientôt disponible", no order button anywhere (no dead link).
2. Phone width 375px → no horizontal scroll, grid one column, detail window scrolls and its close button stays reachable.
3. Image that fails to load → card keeps its size and shows the product name (alt), layout intact.
4. Detail window closes by ×, Escape and backdrop click; page scroll is restored after closing.
5. Order link equals the stored URL byte-for-byte (the `&appearance=` param survives HTML escaping).

---

### Task 1: Catalog data and logic

**Files:**
- Create: `js/products.js`, `js/catalog.js`, `tests/catalog.test.mjs`, `package.json` (`{"type":"module","scripts":{"test":"node --test tests/"}}`), `.gitignore`

**Interfaces:**
- Produces: `export const products: Product[]` where `Product = {id, nom, description, prix /* number, euros */, images: string[], url: string|null, fournisseur: "spreadshirt"}`
- Produces: `formatPrice(n: number) -> string` ("54,99 €", narrow no-break space before €, French locale), `validateProduct(p) -> string[]` (list of problems, empty if fine), `orderLink(p) -> string|null` (url only if `p.url` starts with `https://de3xofficiel.myspreadshop.fr/`, else null)

- [ ] **Step 1: Write failing tests** — `formatPrice(54.99) === "54,99\u00a0€"` (use whatever space `Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'})` emits; assert via regex `/^54,99\s€$/u`); `orderLink({url:null}) === null`; `orderLink({url:"https://evil.com"}) === null`; `orderLink` of each real product returns its exact URL; every entry in `products` passes `validateProduct` (non-empty id/nom/description, prix > 0, ≥1 image, unique ids); 9 products, 6 with url.
- [ ] **Step 2:** `npm test` → FAIL (modules missing).
- [ ] **Step 3:** Implement `catalog.js` and fill `products.js` from the table above; descriptions are 1–2 short French lines in the DE3X voice. Coming-soon items use the local mannequin photos (Task 2) as images.
- [ ] **Step 4:** `npm test` → all pass.
- [ ] **Step 5:** `git add -- de3x-boutique && git commit -m "catalogue DE3X" -- de3x-boutique`

### Task 2: Page and design

**Files:**
- Create: `index.html`, `css/style.css`, `js/app.js`, `images/` (copy from uploads: `c1b9cd02-image.png`→`images/groupe-trone.png`, `45eb8588-image.png`→`images/trone.png`, `59470775-image.png`→`images/mannequins.png`, `6c9dab46-image.png`→`images/lunettes.png`; skip the blank white one), `tests/site.e2e.mjs`

**Interfaces:**
- Consumes: `products`, `formatPrice`, `orderLink`
- Produces DOM hooks used by tests: `#collection .card[data-id]`, `.card .prix`, `.card .bientot`, `#fiche` (`<dialog>`), `#fiche .commander` (`<a>`), `#fiche .fermer`

- [ ] **Step 1: Write failing e2e tests** (node:test + Playwright, server started in `before` via `python3 -m http.server 8765` in the project dir): 9 cards render; a card with url shows "54,99 €"; clicking it opens `#fiche` and `.commander` href equals the stored URL exactly and has `target=_blank` + `rel` containing `noopener`; a coming-soon card shows "Bientôt disponible" and its fiche has no `.commander`; Escape, × and backdrop click each close the dialog; at viewport 375×740 `document.documentElement.scrollWidth <= 375`; with image requests to `image.spreadshirtmedia.net` aborted (`page.route`) cards still render with equal heights.
- [ ] **Step 2:** `node --test tests/site.e2e.mjs` → FAIL.
- [ ] **Step 3:** Build: header (logo text DE3X, link "Collection"), hero with `images/groupe-trone.png` + "LA RUE PARLE." + button "Voir la collection", grid `#collection`, `<dialog id="fiche">` with image gallery (thumbnails swap main image), description, price, line "Taille et couleur au choix à l'étape suivante", button "Commander sur Spreadshirt", footer with "Paiement et livraison sécurisés par Spreadshirt" and link to the Spreadshop. Images `loading="lazy"`, fixed `aspect-ratio: 1` boxes so failures keep size.
- [ ] **Step 4:** `npm test` → all pass (unit + e2e).
- [ ] **Step 5:** Screenshot desktop (1440) and phone (iPhone 13) into `docs/captures/`; commit `"page boutique DE3X"`.

### Task 3: Publishing (needs the user)
- [ ] **Step 1:** Ask the user to create a GitHub repository for the site (offer one named `de3x-boutique`), push.
- [ ] **Step 2:** Write `docs/MISE-EN-LIGNE.md` in French: connect the repo to Cloudflare Pages (no build command, output dir `/`), resulting `…pages.dev` address, optional own domain, how to add/edit an article in `js/products.js`.
