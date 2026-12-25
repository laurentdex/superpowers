# DE3X WEAR — dossier du site

Site https://de3xwear.fr, relié à la boutique Spreadshirt https://de3xofficiel.myspreadshop.fr/ (shop 100809975).
Spreadshirt gère le paiement, l'impression, la livraison et le service après-vente.

## Rangement

| Dossier | Contenu |
|---|---|
| `site/` | **Le seul dossier publié** : pages HTML, `css/`, `js/`, `images/`, `data/` (catalogue), `_headers` (sécurité), `sitemap.xml` |
| `worker/` | Programme Cloudflare pour `/api/panier` (crée les paniers Spreadshirt avec la clé secrète) |
| `scripts/` | Robot de mise à jour du catalogue (`sync.mjs`), lancé toutes les heures par GitHub Actions |
| `tests/unitaires/` | Tests rapides sans navigateur |
| `tests/navigateur/` | Tests dans un vrai navigateur (Playwright) |
| `docs/` | Conception, plans, captures, guide de mise en ligne |
| `.claude/skills/` | Skills propres à ce site |
| `.github/workflows/` | Robot horaire |

## Règles

- Aucune dépendance : HTML, CSS et modules JavaScript simples.
- Lancer les tests : `npm test` (Node 22 et Playwright).
- Sécurité : CSP stricte dans `site/_headers` (pas de script ni de style en ligne).
- La clé Spreadshirt (`SPREADSHIRT_API_KEY`) est un secret dans Cloudflare et dans GitHub. Elle n'apparaît jamais dans le code.
- Chaque envoi sur `main` remet le site en ligne. Le robot y écrit aussi : faire `git pull` avant d'envoyer.
- Textes en français et en anglais (`site/js/i18n.js`).
- Animations : les skills GSAP sont dans `.claude/skills/`. Si GSAP est utilisé, copier son fichier dans `site/js/vendor/` (la CSP interdit les scripts venant d'un autre site, donc pas de CDN). Toujours respecter `prefers-reduced-motion`, et ne jamais gêner le panier ni la lecture sur téléphone.
- Design : le skill `hallmark` ne touche au site existant que sur demande expresse. L'identité DE3X (noir, rouge, logos, slogan STREET TALK, typographie) prime sur ses thèmes et ses règles de style.
