import { test } from 'node:test';
import assert from 'node:assert/strict';
import { products } from '../js/products.js';
import { formatPrice, validateProduct, orderLink } from '../js/catalog.js';

test('formatPrice en euros, format français', () => {
  assert.match(formatPrice(54.99), /^54,99\s€$/u);
});

test('orderLink refuse null et les domaines étrangers', () => {
  assert.equal(orderLink({ url: null }), null);
  assert.equal(orderLink({ url: 'https://evil.com/x' }), null);
  assert.equal(orderLink({ url: 'https://de3xofficiel.myspreadshop.fr.evil.com/x' }), null);
});

test('orderLink renvoie l’URL Spreadshop exacte', () => {
  const p = products.find(p => p.id === 'alhamdoulillah-gothique');
  assert.equal(orderLink(p), 'https://de3xofficiel.myspreadshop.fr/alhamdoulillah+gothique+blanc-A6b2421a86dbbe86868ce7c84?sellable=gNOJDL4R8yF7a3zAwm0N-2963-22&appearance=1257');
});

test('catalogue : 9 articles, 6 commandables, tous valides, ids uniques', () => {
  assert.equal(products.length, 9);
  assert.equal(products.filter(p => orderLink(p)).length, 6);
  for (const p of products) assert.deepEqual(validateProduct(p), [], p.id);
  assert.equal(new Set(products.map(p => p.id)).size, products.length);
  for (const p of products) assert.equal(p.fournisseur, 'spreadshirt');
});

test('validateProduct signale les champs manquants', () => {
  assert.ok(validateProduct({ id: '', nom: 'x', description: 'x', prix: 0, images: [] }).length >= 3);
});

test('chaque article a sa propre photo principale', () => {
  const firsts = products.map(p => p.images[0]);
  assert.equal(new Set(firsts).size, firsts.length, firsts.join('\n'));
});
