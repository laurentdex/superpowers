// Contenu du panier gardé sur l'appareil du client (localStorage), sans affichage.
// Une ligne = { id (article DE3X), sellableId, couleur, taille, quantite }.
// basketId = panier Spreadshirt correspondant (mis à jour à chaque changement).
export const CLE_STOCKAGE = 'de3x-panier';
export const MAX_QUANTITE = 10;
const vide = () => ({ basketId: null, lignes: [] });
const borne = q => Math.min(MAX_QUANTITE, Math.max(1, Math.trunc(Number(q)) || 1));
export const cleDe = l => `${l.sellableId}|${l.couleur}|${l.taille}`;

const valide = l => l && typeof l.id === 'string' && typeof l.sellableId === 'string'
  && typeof l.couleur === 'string' && typeof l.taille === 'string' && Number.isInteger(l.quantite);

export function lire(stockage) {
  try {
    const e = JSON.parse(stockage.getItem(CLE_STOCKAGE) || 'null');
    if (!e || !Array.isArray(e.lignes)) return vide();
    return {
      basketId: typeof e.basketId === 'string' ? e.basketId : null,
      lignes: e.lignes.filter(valide).map(l => ({ id: l.id, sellableId: l.sellableId, couleur: l.couleur, taille: l.taille, quantite: borne(l.quantite) })),
    };
  } catch {
    return vide();
  }
}

export function ecrire(stockage, etat) {
  try { stockage.setItem(CLE_STOCKAGE, JSON.stringify(etat)); } catch { /* stockage plein ou bloqué : panier pour cette visite seulement */ }
}

export function ajouter(etat, ligne) {
  const cle = cleDe(ligne);
  const existe = etat.lignes.some(l => cleDe(l) === cle);
  const lignes = existe
    ? etat.lignes.map(l => (cleDe(l) === cle ? { ...l, quantite: borne(l.quantite + ligne.quantite) } : l))
    : [...etat.lignes, { ...ligne, quantite: borne(ligne.quantite) }];
  return { ...etat, lignes };
}

export const changerQuantite = (etat, cle, q) =>
  ({ ...etat, lignes: etat.lignes.map(l => (cleDe(l) === cle ? { ...l, quantite: borne(q) } : l)) });
export const retirer = (etat, cle) => ({ ...etat, lignes: etat.lignes.filter(l => cleDe(l) !== cle) });
export const nombre = etat => etat.lignes.reduce((n, l) => n + l.quantite, 0);
