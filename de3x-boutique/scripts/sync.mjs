// Relit la boutique Spreadshirt et met à jour data/products.json.
// Usage : node scripts/sync.mjs   (échoue avec le code 1 si rien n'est lu : le fichier existant est conservé)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SHOP = 'https://de3xofficiel.myspreadshop.fr/';
const MAX_PAGES = 20;

const decode = s => s
  .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const first = (re, s) => { const m = re.exec(s); return m ? decode(m[1]) : null; };
const all = (re, s) => [...s.matchAll(re)];

function parsePrice(txt) {
  const m = /([\d\s.\u00a0\u202f]+,\d{2})/.exec(txt || '');
  return m ? Number(m[1].replace(/[\s.\u00a0\u202f]/g, '').replace(',', '.')) : null;
}

function makeId(url) {
  const u = new URL(url);
  const slug = u.pathname.replace(/^\//, '').replace(/-A[0-9a-f]+$/i, '');
  const type = (u.searchParams.get('sellable') || '').split('-')[1] || '0';
  return `${decodeURIComponent(slug).replace(/\+/g, '-').toLowerCase()}-${type}`;
}

function resizeImage(src) {
  const u = new URL(src);
  u.searchParams.set('width', '800');
  u.searchParams.set('height', '800');
  return u.toString();
}

export function parseTiles(html) {
  const blocks = html.split('<div class="sprd-product-tile">').slice(1);
  const out = [];
  for (const b of blocks) {
    const url = first(/class="sprd-product-tile__overlay"[^>]*href="([^"]+)"/, b);
    const name = first(/sprd-product-tile__product-info__name">([^<]+)</, b);
    const img = first(/<img[^>]*src="([^"]+)"/, b);
    const prix = parsePrice(first(/sprd-product-tile__product-info__price">([^<]+)</, b));
    if (!url || !url.startsWith(SHOP) || !name || !prix) continue;
    const sep = name.lastIndexOf(' - ');
    const nom = (sep > 0 ? name.slice(0, sep) : name).trim();
    const produit = sep > 0 ? name.slice(sep + 3).trim() : '';
    const tailles = all(/<li class="([^"]*)sprd-product-tile__size-row__item">([^<]+)</g, b)
      .filter(m => !m[1].includes('out-of-stock')).map(m => decode(m[2]).trim());
    const couleurs = all(/appearance-list__button"?[^>]*>\s*<span class="sr-only">([^<]+)</g, b)
      .map(m => decode(m[1]).trim());
    out.push({
      id: makeId(url), nom, produit,
      description: produit ? `${produit}.` : nom,
      prix, images: img ? [resizeImage(img)] : [], url, tailles, couleurs,
      fournisseur: 'spreadshirt',
    });
  }
  return out;
}

// Total d'articles et taille de page annoncés par la boutique dans sa propre page.
export function parseListing(html) {
  const m = /\\?"limit\\?":(\d+),\\?"offset\\?":\d+,\\?"count\\?":(\d+)/.exec(html);
  return m ? { limit: Number(m[1]), count: Number(m[2]) } : null;
}

export async function sync({ fetchPage, outFile }) {
  const premiere = await fetchPage(`${SHOP}all`);
  const listing = parseListing(premiere);
  if (!listing || listing.limit <= 0) throw new Error('Total d\'articles introuvable dans la page boutique : fichier conservé.');
  const nbPages = Math.min(MAX_PAGES, Math.max(1, Math.ceil(listing.count / listing.limit)));
  const byId = new Map();
  for (let page = 1; page <= nbPages; page++) {
    const html = page === 1 ? premiere : await fetchPage(`${SHOP}all?page=${page}`);
    for (const p of parseTiles(html)) if (!byId.has(p.id)) byId.set(p.id, p);
  }
  const products = [...byId.values()];
  if (products.length === 0) throw new Error('Aucun article lu sur la boutique : fichier conservé.');
  if (products.length < listing.count) {
    throw new Error(`Seulement ${products.length} article(s) lu(s) sur ${listing.count} annoncés : fichier conservé.`);
  }
  if (existsSync(outFile)) {
    try {
      const old = JSON.parse(readFileSync(outFile, 'utf8'));
      if (JSON.stringify(old.products) === JSON.stringify(products)) return products.length;
    } catch { /* fichier illisible : on le remplace */ }
  }
  writeFileSync(outFile, JSON.stringify({ updated: new Date().toISOString(), products }, null, 2) + '\n');
  return products.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outFile = fileURLToPath(new URL('../data/products.json', import.meta.url));
  const fetchPage = async url => {
    const r = await fetch(url, { headers: { 'accept-language': 'fr-FR' } });
    if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
    return r.text();
  };
  sync({ fetchPage, outFile })
    .then(n => console.log(`${n} articles.`))
    .catch(e => { console.error(e.message); process.exit(1); });
}
