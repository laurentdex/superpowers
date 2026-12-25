import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aVenir } from '../../site/js/a-venir.js';
import {
  formatPrice, validateProduct, orderLink, mergeCatalog, categorie, CATEGORIES, phares, PHARES, avecHoodie,
} from '../../site/js/catalog.js';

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

test('avecHoodie : « Hoodie (sweat à capuche) », casse gardée, jamais doublé', () => {
  assert.equal(avecHoodie('Sweat à capuche unisexe'), 'Hoodie (sweat à capuche) unisexe');
  assert.equal(avecHoodie('Notre sweat à capuche Premium'), 'Notre hoodie (sweat à capuche) Premium');
  assert.equal(avecHoodie('Hoodie (sweat à capuche) unisexe'), 'Hoodie (sweat à capuche) unisexe');
  assert.equal(avecHoodie('Sweat unisexe oversize'), 'Sweat unisexe oversize');
  assert.equal(avecHoodie(undefined), '');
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

test('5 catégories, dans l’ordre, titres DE3X —', () => {
  assert.deepEqual(CATEGORIES.map(c => c.id), ['resistance', 'faith', 'heritage', 'core', 'underground']);
  assert.deepEqual(CATEGORIES.map(c => c.titre),
    ['DE3X — RESISTANCE', 'DE3X — FAITH', 'DE3X — HERITAGE', 'DE3X — CORE', 'DE3X — UNDERGROUND']);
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

test('phares : les 8 articles choisis, dans l’ordre, en sweat à capuche même si le t-shirt vient avant', () => {
  const noms = [
    'PALESTINE — Pinceau Rouge', 'PALESTINE — Lettrage Gothique Noir', 'PALESTINE — Lettrage Death Metal Cyan',
    'GAZA — Pinceau Rouge', 'IN ALLAH WE TRUST — Lettrage Noir', 'ALLAH THE GREATEST — Noir | DE3X FAITH',
    'ALHAMDOULILLAH — gothique blanc', 'CONSTANTINOPLE 1453 — Nouveau',
  ];
  assert.equal(PHARES.length, 8);
  const catalogue = [art('PALESTINE — lettrage gothique', { id: 'leurre' }), ...boutique, ...[...noms].reverse().flatMap(nom => [
    art(nom, { id: `${nom}-tee`, productTypeId: '2372' }), art(nom, { id: `${nom}-sweat`, productTypeId: '2963' }),
  ])];
  const ps = phares(catalogue);
  assert.deepEqual(ps.map(p => p.nom), noms);
  assert.ok(ps.every(p => p.productTypeId === '2963'), ps.map(p => p.id).join());
  assert.ok(ps.every(p => orderLink(p)));
});

test('phares complète avec les premiers publiés, sans doublon ni article à venir', () => {
  const ps = phares([...aVenir, ...boutique], ['introuvable']);
  assert.equal(ps.length, Math.min(8, new Set(boutique.filter(p => orderLink(p)).map(p => p.nom)).size));
  assert.equal(new Set(ps.map(p => p.nom)).size, ps.length);
  assert.ok(ps.every(p => orderLink(p)));
  assert.equal(ps[0].nom, 'IN ALLAH WE TRUST — Lettrage Noir');
  assert.deepEqual(phares([]), []);
});
