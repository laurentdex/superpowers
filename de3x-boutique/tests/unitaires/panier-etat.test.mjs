import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lire, ecrire, ajouter, changerQuantite, retirer, nombre, cleDe, CLE_STOCKAGE } from '../../site/js/panier-etat.js';

const memoire = (init = {}) => { const m = new Map(Object.entries(init)); return {
  getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const l = (extra = {}) => ({ id: 'palestine-pinceau-rouge-2963', sellableId: 'sel-2963-22', couleur: '1257', taille: '3', quantite: 1, ...extra });

test('panier : vide au départ, et vide si le stockage est illisible ou d’un autre format', () => {
  assert.deepEqual(lire(memoire()), { basketId: null, lignes: [] });
  assert.deepEqual(lire(memoire({ [CLE_STOCKAGE]: '{pas du json' })), { basketId: null, lignes: [] });
  assert.deepEqual(lire(memoire({ [CLE_STOCKAGE]: JSON.stringify({ lignes: 'x' }) })), { basketId: null, lignes: [] });
  assert.deepEqual(lire(memoire({ [CLE_STOCKAGE]: JSON.stringify({ lignes: [{ sellableId: 3 }, l()] }) })).lignes, [l()]);
  assert.deepEqual(lire({ getItem() { throw new Error('bloqué'); } }), { basketId: null, lignes: [] });
});

test('panier : ajouter additionne les mêmes articles, plafonne à 10, garde l’ordre', () => {
  let e = { basketId: null, lignes: [] };
  e = ajouter(e, l({ quantite: 2 }));
  e = ajouter(e, l({ quantite: 3 }));
  e = ajouter(e, l({ taille: '4' }));
  assert.deepEqual(e.lignes.map(x => [x.taille, x.quantite]), [['3', 5], ['4', 1]]);
  e = ajouter(e, l({ quantite: 9 }));
  assert.equal(e.lignes[0].quantite, 10);
  assert.equal(nombre(e), 11);
});

test('panier : changer la quantité (1 à 10), retirer, enregistrer puis relire', () => {
  const s = memoire();
  let e = ajouter(ajouter({ basketId: null, lignes: [] }, l()), l({ couleur: '2' }));
  e = changerQuantite(e, cleDe(l()), 4);
  assert.equal(e.lignes[0].quantite, 4);
  assert.equal(changerQuantite(e, cleDe(l()), 0).lignes[0].quantite, 1);
  assert.equal(changerQuantite(e, cleDe(l()), 99).lignes[0].quantite, 10);
  e = retirer(e, cleDe(l({ couleur: '2' })));
  assert.equal(e.lignes.length, 1);
  ecrire(s, { ...e, basketId: 'abc' });
  assert.deepEqual(lire(s), { basketId: 'abc', lignes: [l({ quantite: 4 })] });
  assert.doesNotThrow(() => ecrire({ setItem() { throw new Error('plein'); } }, e));
});
