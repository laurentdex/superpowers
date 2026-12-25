// Relit la boutique Spreadshirt et met à jour site/data/products.json.
// Usage : node scripts/sync.mjs   (avec SPREADSHIRT_API_KEY : API officielle ; sinon page boutique)
// Échoue avec le code 1 si la lecture est vide ou incomplète : le fichier existant est conservé.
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
  return ecrire(outFile, products);
}

// ---- API officielle Spreadshirt (Public Shop API) ----
export const SHOP_ID = '100809975';
const API = `https://api.spreadshirt.net/api/v1/shops/${SHOP_ID}`;
const apiUrl = (path, params = {}, locale = 'fr_FR') => {
  const u = new URL(`${API}${path}`);
  for (const [k, v] of Object.entries({ ...params, mediaType: 'json', locale })) u.searchParams.set(k, v);
  return u.toString();
};

// Description HTML Spreadshirt → lignes de texte (listes, retours à la ligne, entités).
const ENTITES = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', sup2: '²', sup3: '³', deg: '°',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', laquo: '«', raquo: '»', ndash: '–', mdash: '—',
  bull: '•', hellip: '…', times: '×', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â',
  ccedil: 'ç', ocirc: 'ô', ucirc: 'û', ugrave: 'ù', icirc: 'î', iuml: 'ï', euml: 'ë', oelig: 'œ',
};
// Caractère d'un code numérique ; code invalide → rien (ne doit jamais faire échouer la synchro).
const car = n => (Number.isInteger(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
export function nettoyer(html) {
  return String(html || '')
    .replace(/\\r\\n|\\n|\r?\n/g, '\n')
    .replace(/<\s*(br|\/li|\/p|\/ul|li|p|ul)\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => car(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => car(Number(n)))
    .replace(/&([a-z0-9]+);/gi, (m, e) => ENTITES[e.toLowerCase()] ?? m)
    .split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function matiereDe(pt) {
  if (!pt) return null;
  const m = {};
  if (pt.shortDescription) m.resume = String(pt.shortDescription).trim();
  const details = nettoyer(pt.description);
  if (details.length) m.details = details;
  if (pt.sizeFitHint) m.coupe = String(pt.sizeFitHint).trim();
  return Object.keys(m).length ? m : null;
}
const slugUrl = nom => normalize(nom).replace(/ /g, '+');
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function syncApi({ fetchJson, outFile }) {
  const sellables = [];
  let count = 0;
  for (let page = 0; page < MAX_PAGES; page++) {
    const r = await fetchJson(apiUrl('/sellables', { page }));
    count = Number(r.count) || 0;
    sellables.push(...(r.sellables || []));
    if (!r.sellables?.length || sellables.length >= count) break;
  }
  if (sellables.length === 0) throw new Error('Aucun article renvoyé par l\'API : fichier conservé.');
  if (sellables.length < count) {
    throw new Error(`Seulement ${sellables.length} article(s) lu(s) sur ${count} annoncés : fichier conservé.`);
  }
  const types = new Map();
  const byId = new Map();
  for (const s of sellables) {
    if (!types.has(s.productTypeId)) {
      const fr = await fetchJson(apiUrl(`/productTypes/${s.productTypeId}`));
      let en = null;
      try { en = await fetchJson(apiUrl(`/productTypes/${s.productTypeId}`, {}, 'en_GB')); }
      catch { /* anglais indisponible : français seulement */ }
      types.set(s.productTypeId, { fr, en });
    }
    const { fr: pt, en: ptEn } = types.get(s.productTypeId);
    const app = s.defaultAppearanceId;
    let detail = null;
    try { detail = await fetchJson(apiUrl(`/sellables/${s.sellableId}`, { appearanceId: app, ideaId: s.ideaId })); }
    catch { /* détail indisponible : on garde l'aperçu */ }
    const enStock = new Set((pt.stockStates || [])
      .filter(st => st.appearance?.id === app && st.available).map(st => st.size?.id));
    const voulues = detail?.sizeIds ? new Set(detail.sizeIds) : null;
    const tailles = (pt.sizes || [])
      .filter(t => enStock.has(t.id) && (!voulues || voulues.has(t.id))).map(t => t.name);
    const nomsCouleurs = new Map((pt.appearances || []).map(a => [a.id, a.name]));
    const couleurs = (s.appearanceIds || []).map(id => nomsCouleurs.get(id)?.trim()).filter(Boolean);
    // Pour le panier : tailles réellement commandables, couleur par couleur (stock Spreadshirt).
    const nomsEn = new Map((ptEn?.appearances || []).map(a => [a.id, a.name]));
    const variantes = (s.appearanceIds || []).map(idC => {
      const dispo = new Set((pt.stockStates || [])
        .filter(st => st.appearance?.id === idC && st.available).map(st => st.size?.id));
      const taillesC = (pt.sizes || []).filter(t => dispo.has(t.id) && (!voulues || voulues.has(t.id)))
        .map(t => ({ id: String(t.id), nom: t.name }));
      const nomC = nomsCouleurs.get(idC)?.trim();
      return nomC && taillesC.length ? { id: String(idC), nom: nomC,
        ...(nomsEn.get(idC) ? { nomEn: nomsEn.get(idC).trim() } : {}), tailles: taillesC } : null;
    }).filter(Boolean);
    const images = (detail?.images?.length ? detail.images : [s.previewImage]).filter(i => i?.url).map(i => i.url);
    const nom = String(s.name || '').trim();
    const id = `${normalize(nom).replace(/ /g, '-')}-${s.productTypeId}`;
    if (!nom || !s.price?.amount || byId.has(id)) continue;
    byId.set(id, {
      id, nom, productTypeId: String(s.productTypeId), produit: pt.name || '',
      ...(ptEn?.name ? { produitEn: ptEn.name } : {}),
      description: s.description || (pt.name ? `${pt.name}.` : nom),
      prix: Number(s.price.amount), images,
      url: `${SHOP}${slugUrl(nom)}-A${s.ideaId}?sellable=${s.sellableId}&appearance=${app}`,
      tailles, couleurs, fournisseur: 'spreadshirt',
      sellableId: String(s.sellableId), ideaId: String(s.ideaId), variantes,
    });
    const matiere = {};
    const mFr = matiereDe(pt), mEn = matiereDe(ptEn);
    if (mFr) matiere.fr = mFr;
    if (mEn) matiere.en = mEn;
    if (Object.keys(matiere).length) byId.get(id).matiere = matiere;
  }
  return ecrire(outFile, [...byId.values()]);
}

function ecrire(outFile, products) {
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
  const outFile = fileURLToPath(new URL('../site/data/products.json', import.meta.url));
  const cle = process.env.SPREADSHIRT_API_KEY;
  let travail;
  if (cle) {
    // En-têtes exigés par la documentation Spreadshirt : clé + nom de l'application et contact.
    const headers = {
      authorization: `SprdAuth apiKey="${cle}"`,
      'user-agent': 'DE3X-Boutique/1.0 (https://de3xwear.fr; de3xofficiel@gmail.com)',
    };
    const fetchJson = async url => {
      const r = await fetch(url, { headers });
      if (!r.ok) throw new Error(`${url.split('?')[0]} → HTTP ${r.status}`);
      return r.json();
    };
    travail = syncApi({ fetchJson, outFile });
  } else {
    const fetchPage = async url => {
      const r = await fetch(url, { headers: { 'accept-language': 'fr-FR' } });
      if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
      return r.text();
    };
    travail = sync({ fetchPage, outFile });
  }
  travail
    .then(n => console.log(`${n} articles.`))
    .catch(e => { console.error(e.message); process.exit(1); });
}
