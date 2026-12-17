import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseTiles, sync } from '../scripts/sync.mjs';

const html = readFileSync(new URL('./fixtures/spreadshop-all.html', import.meta.url), 'utf8');
const tmp = () => join(mkdtempSync(join(tmpdir(), 'de3x-')), 'products.json');

test('parseTiles lit les 6 articles de la boutique', () => {
  const ps = parseTiles(html);
  assert.equal(ps.length, 6);
  const p = ps[0];
  assert.equal(p.nom, 'Alhamdoulillah — Gothique Blanc');
  assert.equal(p.produit, 'Sweat à capuche unisexe oversize épais SPREAD');
  assert.equal(p.prix, 54.99);
  assert.equal(p.url, 'https://de3xofficiel.myspreadshop.fr/alhamdoulillah+gothique+blanc-A6b2421a86dbbe86868ce7c84?sellable=gNOJDL4R8yF7a3zAwm0N-2963-22&appearance=1257');
  assert.deepEqual(p.tailles, ['S', 'M', 'L', 'XL', 'XXL']);
  assert.deepEqual(p.couleurs, ['noir']);
  assert.equal(p.id, 'alhamdoulillah-gothique-blanc-2963');
  assert.equal(p.fournisseur, 'spreadshirt');
  assert.match(p.images[0], /width=800&height=800/);
  assert.doesNotMatch(p.images[0], /&amp;/);
  assert.equal(new Set(ps.map(p => p.id)).size, 6);
});

test('parseTiles sur une page sans article → liste vide', () => {
  assert.deepEqual(parseTiles('<html></html>'), []);
});

test('sync refuse une page vide et garde le fichier existant', async () => {
  const out = tmp();
  writeFileSync(out, 'ANCIEN');
  await assert.rejects(sync({ fetchPage: async () => '<html></html>', outFile: out }));
  assert.equal(readFileSync(out, 'utf8'), 'ANCIEN');
});

test('sync refuse si la boutique est injoignable', async () => {
  const out = tmp();
  writeFileSync(out, 'ANCIEN');
  await assert.rejects(sync({ fetchPage: async () => { throw new Error('réseau'); }, outFile: out }));
  assert.equal(readFileSync(out, 'utf8'), 'ANCIEN');
});

test('sync parcourt les pages, compte chaque article une fois, ne réécrit pas sans changement', async () => {
  const out = tmp();
  const pages = [];
  const fetchPage = async url => { pages.push(url); return html; };
  assert.equal(await sync({ fetchPage, outFile: out }), 6);
  assert.ok(pages.length >= 2, 'doit essayer la page suivante');
  const first = readFileSync(out, 'utf8');
  const data = JSON.parse(first);
  assert.equal(data.products.length, 6);
  assert.ok(data.updated);
  const m1 = statSync(out).mtimeMs;
  await new Promise(r => setTimeout(r, 20));
  await sync({ fetchPage, outFile: out });
  assert.equal(readFileSync(out, 'utf8'), first);
  assert.equal(statSync(out).mtimeMs, m1);
});
