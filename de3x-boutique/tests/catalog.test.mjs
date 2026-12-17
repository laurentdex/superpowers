import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aVenir } from '../js/a-venir.js';
import { formatPrice, validateProduct, orderLink, mergeCatalog } from '../js/catalog.js';

const synced = JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url))).products;

test('formatPrice en euros, format français', () => {
  assert.match(formatPrice(54.99), /^54,99\s€$/u);
});

test('orderLink refuse null et les domaines étrangers', () => {
  assert.equal(orderLink({ url: null }), null);
  assert.equal(orderLink({ url: 'https://evil.com/x' }), null);
  assert.equal(orderLink({ url: 'https://de3xofficiel.myspreadshop.fr.evil.com/x' }), null);
  assert.equal(orderLink(synced[0]), synced[0].url);
});

test('articles à venir : 3, valides, sans lien, avec mot-clé', () => {
  assert.equal(aVenir.length, 3);
  for (const p of aVenir) {
    assert.deepEqual(validateProduct(p), [], p.id);
    assert.equal(p.url, null);
    assert.ok(p.motcle);
  }
});

test('mergeCatalog : boutique d’abord, puis les articles à venir', () => {
  const all = mergeCatalog(synced, aVenir);
  assert.equal(all.length, synced.length + 3);
  assert.equal(all[0].id, synced[0].id);
  assert.equal(new Set(all.map(p => p.id)).size, all.length);
});

test('mergeCatalog cache un article à venir dès qu’il est en boutique (accents/casse ignorés)', () => {
  const live = [{ ...synced[0], id: 'gaza-x', nom: 'GAZA — Rouge' }];
  const all = mergeCatalog(live, aVenir);
  assert.ok(!all.some(p => p.id === 'gaza'));
  assert.ok(mergeCatalog(synced, aVenir).some(p => p.id === 'gaza'));
  const pg = [{ ...synced[0], id: 'pg', nom: 'PALESTINE — Gothique' }];
  assert.ok(!mergeCatalog(pg, aVenir).some(p => p.id === 'palestine-gothique'));
});

test('chaque article à venir a sa propre photo principale', () => {
  const firsts = aVenir.map(p => p.images[0]);
  assert.equal(new Set(firsts).size, firsts.length);
});

test('mergeCatalog ignore la ponctuation (tiret simple, sans tiret)', () => {
  for (const nom of ['Palestine - Rouge', 'PALESTINE ROUGE', 'Palestine – rouge']) {
    const live = [{ ...synced[0], id: 'x', nom }];
    assert.ok(!mergeCatalog(live, aVenir).some(p => p.id === 'palestine-rouge'), nom);
  }
});
