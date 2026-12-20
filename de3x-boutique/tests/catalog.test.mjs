import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aVenir } from '../js/a-venir.js';
import {
  formatPrice, validateProduct, orderLink, mergeCatalog, categorie, CATEGORIES, phares, PHARES,
} from '../js/catalog.js';

const SHOP = 'https://de3xofficiel.myspreadshop.fr/';
const art = (nom, extra = {}) => ({
  id: nom.toLowerCase().replace(/[^a-z0-9]+/g, '-'), nom, description: nom, prix: 54.99,
  images: ['x.jpg'], url: `${SHOP}${encodeURIComponent(nom)}`, ...extra,
});
// Extrait du catalogue réel du 19/12 (doublons hoodie/tee compris).
const boutique = [
  art('IN ALLAH WE TRUST — Lettrage Noir'), art('IN ALLAH WE TRUST — Lettrage Noir', { id: 'iawt-tee' }),
  art('BARBAROSSA HAYREDDIN — Galère Ottomane'), art('SALAH AD-DIN — Aigle Ayyoubide 1187'),
  art('Alhamdoulillah — Gothique Blanc'), art('OTTOMAN EMPIRE — Épines'), art('CONSTANTINOPLE 1453 — Ronces'),
  art('PALESTINE — Pinceau Rouge'), art('GAZA — Pinceau Rouge'),
];

test('formatPrice en euros, selon la langue', () => {
  assert.match(formatPrice(54.99), /^54,99\s€$/u);
  assert.match(formatPrice(54.99, 'fr'), /^54,99\s€$/u);
  assert.match(formatPrice(54.99, 'en'), /^€54\.99$/u);
});

test('orderLink refuse null et les domaines étrangers', () => {
  assert.equal(orderLink({ url: null }), null);
  assert.equal(orderLink({ url: 'https://evil.com/x' }), null);
  assert.equal(orderLink({ url: 'https://de3xofficiel.myspreadshop.fr.evil.com/x' }), null);
  assert.equal(orderLink(boutique[0]), boutique[0].url);
});

test('articles à venir : valides, sans lien, avec mot-clé, photo principale propre', () => {
  assert.ok(aVenir.length >= 1);
  for (const p of aVenir) {
    assert.deepEqual(validateProduct(p), [], p.id);
    assert.equal(p.url, null);
    assert.ok(p.motcle);
  }
  const firsts = aVenir.map(p => p.images[0]);
  assert.equal(new Set(firsts).size, firsts.length);
});

test('mergeCatalog : boutique d’abord, aucun doublon, design publié non répété en « à venir »', () => {
  const all = mergeCatalog(boutique, aVenir);
  assert.equal(all[0].id, boutique[0].id);
  assert.equal(new Set(all.map(p => p.id)).size, all.length);
  const avenirs = all.filter(p => !p.url).map(p => p.id);
  assert.ok(!avenirs.includes('gaza') && !avenirs.includes('palestine-rouge'), avenirs.join());
});

test('mergeCatalog cache un article à venir dès qu’il est en boutique (accents, casse, ponctuation)', () => {
  for (const nom of ['PALESTINE — Gothique', 'Palestine - gothique', 'palestine gothique']) {
    assert.ok(!mergeCatalog([art(nom)], aVenir).some(p => p.id === 'palestine-gothique' && !p.url), nom);
  }
  assert.ok(mergeCatalog([], aVenir).some(p => p.id === 'palestine-gothique'));
});

test('5 catégories, dans l’ordre, titres DE3X __', () => {
  assert.deepEqual(CATEGORIES.map(c => c.id), ['resistance', 'faith', 'heritage', 'core', 'underground']);
  assert.deepEqual(CATEGORIES.map(c => c.titre),
    ['DE3X __ RESISTANCE', 'DE3X __ FAITH', 'DE3X __ HERITAGE', 'DE3X __ CORE', 'DE3X __ UNDERGROUND']);
});

test('categorie classe par mot du nom', () => {
  const cas = {
    'PALESTINE — Pinceau Rouge': 'resistance', 'GAZA — Pinceau Rouge': 'resistance', 'Cœur keffieh': 'resistance',
    'IN ALLAH WE TRUST — Lettrage Noir': 'faith', 'Alhamdoulillah — Gothique Blanc': 'faith',
    'SALAH AD-DIN — Aigle Ayyoubide 1187': 'heritage', 'BARBAROSSA HAYREDDIN': 'heritage',
    'OTTOMAN — Empire': 'heritage', 'CONSTANTINOPLE 1453 — Ronces': 'heritage',
    'DE3X — Logo': 'core', 'Kouffik': 'core', 'Neon Circuit': 'underground', 'Galaxie': 'underground',
  };
  for (const [nom, cat] of Object.entries(cas)) assert.equal(categorie(nom), cat, nom);
});

test('phares : 4 articles publiés, noms distincts, ordre des mots-clés', () => {
  assert.equal(PHARES[0], 'palestine pinceau rouge');
  const ps = phares(boutique);
  assert.equal(ps.length, 4);
  assert.deepEqual(ps.map(p => p.nom), [
    'PALESTINE — Pinceau Rouge', 'Alhamdoulillah — Gothique Blanc', 'OTTOMAN EMPIRE — Épines', 'CONSTANTINOPLE 1453 — Ronces',
  ]);
  assert.ok(ps.every(p => orderLink(p)));
});

test('phares complète avec les premiers publiés, sans doublon ni article à venir', () => {
  const ps = phares([...aVenir, ...boutique], ['introuvable']);
  assert.equal(ps.length, 4);
  assert.equal(new Set(ps.map(p => p.nom)).size, 4);
  assert.ok(ps.every(p => orderLink(p)));
  assert.equal(ps[0].nom, 'IN ALLAH WE TRUST — Lettrage Noir');
  assert.deepEqual(phares([]), []);
});
