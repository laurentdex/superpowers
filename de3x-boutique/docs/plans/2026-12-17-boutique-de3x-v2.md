# Boutique DE3X v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the DE3X storefront and make its catalog refresh itself hourly from the Spreadshop.

**Architecture:** `scripts/sync.mjs` (Node 22, no deps) reads `https://de3xofficiel.myspreadshop.fr/all` (+ `?page=N`), parses `.sprd-product-tile` blocks into `data/products.json`. The page loads that JSON at runtime and merges the hand-kept "à venir" list. A GitHub Actions workflow runs the sync hourly and commits changes; Cloudflare Pages redeploys on push.

**Tech Stack:** HTML/CSS/vanilla ES modules, Node `node:test`, preinstalled Playwright, GitHub Actions.

**Spec:** `de3x-boutique/docs/2026-12-17-boutique-de3x-v2-design.md` (v1 spec still holds where v2 is silent).

## Global Constraints
- Zero runtime dependencies. Commit on `claude/modest-wozniak-t2rfjf`.
- Background ≈ #262626 (sampled from the throne photos), surfaces #2f2f2f, accent red #d7261e, text #f2efe9.
- Contact `de3xofficiel@gmail.com`; Instagram `https://www.instagram.com/dexwearz/`.
- Copy (verbatim): « LA RUE PARLE. », « Des mots qui ont un sens. », « Des vêtements qui prennent position. », « Une identité qui ne s'excuse pas. », « STREETWEAR · CULTURE · HERITAGE · IDENTITY », « BEFORE THE NOISE. », « L'ÉVEIL EST TERMINÉ. ».
- The sync never writes an empty or shrunken-to-zero catalog: 0 products parsed ⇒ exit code 1, file untouched.
- Order links: only URLs starting `https://de3xofficiel.myspreadshop.fr/` (existing `orderLink`).

## Review Focus
1. Shop page markup changes / fetch fails ⇒ sync exits 1, `data/products.json` unchanged (test in Task 1).
2. `data/products.json` missing or unreadable in the browser ⇒ page still shows the "à venir" items and a sentence pointing to the Spreadshop, no blank grid (Task 2 e2e).
3. Same design sold on several products (hoodie + tee) ⇒ each product is its own card with its own link; ids unique (Task 1).
4. A coming-soon design goes live ⇒ its "Bientôt disponible" card disappears (match by `motcle`, accent/case-insensitive) (Task 2 unit test).
5. HTML entities in names/URLs (`&amp;`, `&#x27;`) ⇒ decoded once; stored URL equals the real link (Task 1).

---

### Task 1: Spreadshop sync
**Files:** Create `scripts/sync.mjs`, `tests/sync.test.mjs`, `data/products.json`; fixture `tests/fixtures/spreadshop-all.html` (real page, 6 tiles, saved 2026-12-17).
**Interfaces — Produces:**
- `parseTiles(html: string) -> Product[]` where `Product = {id, nom, produit, description, prix:number, images:string[], url, tailles:string[], couleurs:string[], fournisseur:"spreadshirt"}`; `nom` = part of the tile name before " - ", `produit` = part after; `id` = slug from URL path + `-` + sellable product type (e.g. `alhamdoulillah+gothique+blanc` → `alhamdoulillah-gothique-blanc-2963`); `tailles` excludes `.out-of-stock`; image URL rewritten to `width=800&height=800` keeping the other params.
- `sync({fetchPage: (url)=>Promise<string>, outFile}) -> Promise<number>` — walks `?page=1..` until a page adds no new ids (max 20), throws if total 0, writes pretty JSON `{updated: ISOString, products: Product[]}` only when products changed (ignoring `updated`).
- CLI: `node scripts/sync.mjs` → real fetch, writes `data/products.json`, exit 1 on error.
- [ ] Step 1: tests — fixture gives 6 products; first: nom `Alhamdoulillah — Gothique Blanc`, produit `Sweat à capuche unisexe oversize épais SPREAD`, prix 54.99, url exactly `https://de3xofficiel.myspreadshop.fr/alhamdoulillah+gothique+blanc-A6b2421a86dbbe86868ce7c84?sellable=gNOJDL4R8yF7a3zAwm0N-2963-22&appearance=1257`, tailles `['S','M','L','XL','XXL']`, couleurs `['noir']`, image contains `width=800`; ids unique; `parseTiles('<html></html>')` → `[]`; `sync` with a fetchPage returning empty html rejects and leaves an existing outFile byte-identical; `sync` called twice with same fixture rewrites nothing the 2nd time (mtime/contents unchanged); duplicate tile across pages counted once.
- [ ] Step 2: `npm test` → new tests FAIL.
- [ ] Step 3: implement (regex over tile blocks split on `<div class="sprd-product-tile">`; decode `&amp; &quot; &#x27; &#39; &lt; &gt;`).
- [ ] Step 4: `npm test` → PASS; generate `data/products.json` from the fixture (`node -e` with fetchPage reading the fixture).
- [ ] Step 5: commit "synchronisation Spreadshop".

### Task 2: v2 page
**Files:** Modify `index.html`, `css/style.css`, `js/app.js`, `js/catalog.js`, `tests/site.test.mjs`, `tests/catalog.test.mjs`; replace `js/products.js` with `js/a-venir.js`; add images: `images/logo-de3x.png` (a9312d7d), `logo-palestine-rouge.png` (797a2b4f), `fond-rouge.jpg` (72c6a297), `logo-palestine-metal.png` (4fd0aa12), `imprime-gros-plan.jpg` (0a8db9fe), `coeur-keffieh.jpg` (4f23a142), `logo-palestine-gothique.png` (651ab14a) — PNGs resized ≤1200px keeping alpha, JPGs ≤1600px q82; favicon from the DE3X logo.
**Interfaces — Consumes:** `data/products.json` from Task 1. **Produces:** `export const aVenir: {id,nom,motcle,description,prix,images,url:null,fournisseur}[]`; `mergeCatalog(synced: Product[], aVenir) -> Product[]` (synced first, then aVenir items whose normalized `motcle` is not contained in any normalized synced `nom`; normalize = lowercase, strip accents).
- [ ] Step 1: tests — unit: `mergeCatalog` hides `gaza` when synced has `GAZA — Rouge`, keeps it otherwise; e2e: hero has 2 slides `images/trone.jpg` and `images/groupe-trone.jpg`; 6+3 cards from fixture JSON; `.commander` href equals JSON url; with `data/products.json` request aborted, grid shows 3 coming-soon cards and a `.secours` link to the Spreadshop; footer has `mailto:de3xofficiel@gmail.com` and the Instagram link; body background computed `rgb(38, 38, 38)`; previous e2e checks (close ×/Esc/backdrop, 375px no overflow, equal card heights) kept.
- [ ] Step 2: run → FAIL.
- [ ] Step 3: build — sticky translucent header with logo image; full-height hero crossfading the two throne visuals (6 s, respects `prefers-reduced-motion`) with big logo + « LA RUE PARLE. » + button; collection grid (cards show nom, produit, prix; fiche shows tailles + couleurs when known); « Les modèles » band (mannequins.jpg, trio.jpg); manifeste band (cœur keffieh, lunettes, logos Palestine on fond-rouge, « BEFORE THE NOISE. », « L'ÉVEIL EST TERMINÉ. »); footer contact. Fonts: Anton (titles) + Inter.
- [ ] Step 4: `npm test` → PASS; screenshots desktop/phone to `docs/captures/`.
- [ ] Step 5: commit "design v2".

### Task 3: hourly automation + publishing guide
**Files:** Create `.github/workflows/sync.yml` (inside `de3x-boutique/`, effective once the folder is its own repo), `docs/MISE-EN-LIGNE.md`.
- [ ] Step 1: workflow — `on: schedule: cron '7 * * * *'` + `workflow_dispatch`; `permissions: contents: write`; steps checkout, setup-node 22, `node scripts/sync.mjs`, commit `data/products.json` as "mise à jour automatique du catalogue" only if changed, push. Validate: `python3 -c "import yaml,sys;yaml.safe_load(open(sys.argv[1]))" .github/workflows/sync.yml` → no error.
- [ ] Step 2: guide in French: create repo, push folder, Cloudflare Pages (no build command, output `/`), check the robot under Actions, GitHub emails on failure, change texts/« à venir » in `js/a-venir.js`.
- [ ] Step 3: `npm test` → PASS; commit "mise à jour horaire".
