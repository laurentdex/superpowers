const SHOP = 'https://de3xofficiel.myspreadshop.fr/';
const fmt = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });

export function formatPrice(n) {
  return fmt.format(n);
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
