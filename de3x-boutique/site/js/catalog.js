const SHOP = 'https://de3xofficiel.myspreadshop.fr/';
const fmt = {
  fr: new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }),
  en: new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }),
};

export function formatPrice(n, lang = 'fr') {
  return (fmt[lang] || fmt.fr).format(n);
}

export function validateProduct(p) {
  const problems = [];
  for (const k of ['id', 'nom', 'description']) {
    if (typeof p[k] !== 'string' || !p[k].trim()) problems.push(`${k} manquant`);
  }
  if (!(typeof p.prix === 'number' && p.prix > 0)) problems.push('prix invalide');
  if (!Array.isArray(p.images) || p.images.length === 0) problems.push('aucune image');
  return problems;
}

// « Sweat à capuche » (texte Spreadshirt) devient « Hoodie (sweat à capuche) » à l'affichage.
export function avecHoodie(texte) {
  return (texte || '').replace(/(hoodie \()?(s)weat à capuche/gi,
    (tout, deja, s) => (deja ? tout : `${s === 'S' ? 'H' : 'h'}oodie (sweat à capuche)`));
}

export function orderLink(p) {
  return typeof p.url === 'string' && p.url.startsWith(SHOP) ? p.url : null;
}

const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function mergeCatalog(synced, aVenir) {
  const noms = synced.map(p => normalize(p.nom));
  return [...synced, ...aVenir.filter(a => !noms.some(n => n.includes(normalize(a.motcle))))];
}

// ---- Les 5 catégories DE3X : classement automatique par mot du nom ----
export const CATEGORIES = [
  { id: 'resistance', titre: 'DE3X — RESISTANCE', mots: ['palestine', 'gaza', 'keffieh', 'coeur'] },
  { id: 'faith', titre: 'DE3X — FAITH', mots: ['alhamdoulillah', 'allah'] },
  { id: 'heritage', titre: 'DE3X — HERITAGE', mots: ['constantinople', 'ottoman', 'barbarossa', 'salah'] },
  { id: 'core', titre: 'DE3X — CORE', mots: ['de3x', 'kouffik'] },
  { id: 'underground', titre: 'DE3X — UNDERGROUND', mots: [] },
];

const mots = s => normalize(s.replace(/œ/gi, 'oe')).split(' ');

export function categorie(nom) {
  const m = new Set(mots(nom || ''));
  return (CATEGORIES.find(c => c.mots.some(w => m.has(w))) || CATEGORIES.at(-1)).id;
}

// ---- Produits phares : mots-clés du nom, dans l'ordre (une ligne par produit) ----
export const PHARES = [
  'palestine pinceau rouge',
  'palestine lettrage gothique noir',
  'palestine lettrage death metal cyan',
  'gaza pinceau rouge',
  'in allah we trust lettrage noir',
  'allah the greatest noir',
  'alhamdoulillah gothique blanc',
  'constantinople 1453 nouveau',
];
// Un même design existe en t-shirt et en sweat : on montre d'abord le sweat à capuche oversize.
const SWEAT_CAPUCHE = '2963';

export function phares(produits, motcles = PHARES, n = PHARES.length) {
  const publies = produits.filter(p => orderLink(p));
  const choisis = [];
  const noms = new Set();
  const prendre = p => { if (p && !noms.has(p.nom) && choisis.length < n) { noms.add(p.nom); choisis.push(p); } };
  for (const m of motcles) {
    const trouves = publies.filter(p => !noms.has(p.nom) && normalize(p.nom).includes(normalize(m)));
    prendre(trouves.find(p => String(p.productTypeId) === SWEAT_CAPUCHE) || trouves[0]);
  }
  for (const p of publies) prendre(p);
  return choisis;
}
