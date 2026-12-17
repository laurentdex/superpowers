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
