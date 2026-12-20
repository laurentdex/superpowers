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
  { id: 'resistance', titre: 'DE3X __ RESISTANCE', mots: ['palestine', 'gaza', 'keffieh', 'coeur'] },
  { id: 'faith', titre: 'DE3X __ FAITH', mots: ['alhamdoulillah', 'allah'] },
  { id: 'heritage', titre: 'DE3X __ HERITAGE', mots: ['constantinople', 'ottoman', 'barbarossa', 'salah'] },
  { id: 'core', titre: 'DE3X __ CORE', mots: ['de3x', 'kouffik'] },
  { id: 'underground', titre: 'DE3X __ UNDERGROUND', mots: [] },
];

const mots = s => normalize(s.replace(/œ/gi, 'oe')).split(' ');

export function categorie(nom) {
  const m = new Set(mots(nom || ''));
  return (CATEGORIES.find(c => c.mots.some(w => m.has(w))) || CATEGORIES.at(-1)).id;
}

// ---- Produits phares : mots-clés du nom, dans l'ordre (une ligne à changer) ----
export const PHARES = ['palestine pinceau rouge', 'alhamdoulillah', 'ottoman empire epines', 'constantinople 1453 ronces'];

export function phares(produits, motcles = PHARES, n = 4) {
  const publies = produits.filter(p => orderLink(p));
  const choisis = [];
  const noms = new Set();
  const prendre = p => { if (p && !noms.has(p.nom) && choisis.length < n) { noms.add(p.nom); choisis.push(p); } };
  for (const m of motcles) prendre(publies.find(p => !noms.has(p.nom) && normalize(p.nom).includes(normalize(m))));
  for (const p of publies) prendre(p);
  return choisis;
}
