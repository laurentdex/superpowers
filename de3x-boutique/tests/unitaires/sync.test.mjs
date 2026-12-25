import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseTiles, sync } from '../../scripts/sync.mjs';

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

test('sync ne demande que les pages qui existent, ne réécrit pas sans changement', async () => {
  const out = tmp();
  const pages = [];
  const fetchPage = async url => { pages.push(url); return html; };
  assert.equal(await sync({ fetchPage, outFile: out }), 6);
  assert.deepEqual(pages, ['https://de3xofficiel.myspreadshop.fr/all']);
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

const meta = (count, limit) => html.replace(/\\"limit\\":48,\\"offset\\":0,\\"count\\":6/, `\\"limit\\":${limit},\\"offset\\":0,\\"count\\":${count}`);

test('lecture partielle (un article illisible) : refus, fichier conservé', async () => {
  const out = tmp();
  writeFileSync(out, 'ANCIEN');
  const abime = html.replace('<p class="sprd-product-tile__product-info__price">54,99 €</p>', '<p class="autre">?</p>');
  await assert.rejects(sync({ fetchPage: async () => abime, outFile: out }), /5 article/);
  assert.equal(readFileSync(out, 'utf8'), 'ANCIEN');
});

test('total introuvable dans la page : refus, fichier conservé', async () => {
  const out = tmp();
  writeFileSync(out, 'ANCIEN');
  const sansTotal = html.replace(/\\"count\\":6/, '');
  await assert.rejects(sync({ fetchPage: async () => sansTotal, outFile: out }));
  assert.equal(readFileSync(out, 'utf8'), 'ANCIEN');
});

test('boutique sur 2 pages : lit la page 2 et ses nouveaux articles', async () => {
  const out = tmp();
  const p1 = meta(7, 6);
  const tuile = html.split('<div class="sprd-product-tile">')[1];
  const p2 = '<div class="sprd-product-tile">' + tuile
    .replaceAll('alhamdoulillah+gothique+blanc-A6b2421a86dbbe86868ce7c84', 'gaza+rouge-A123')
    .replaceAll('Alhamdoulillah — Gothique Blanc', 'GAZA — Rouge');
  const vus = [];
  const n = await sync({ fetchPage: async url => { vus.push(url); return url.endsWith('page=2') ? p2 : p1; }, outFile: out });
  assert.equal(n, 7);
  assert.deepEqual(vus, ['https://de3xofficiel.myspreadshop.fr/all', 'https://de3xofficiel.myspreadshop.fr/all?page=2']);
  assert.ok(JSON.parse(readFileSync(out, 'utf8')).products.some(p => p.nom === 'GAZA — Rouge'));
});

test('nom contenant une apostrophe encodée', () => {
  const t = parseTiles(html.replaceAll('Alhamdoulillah — Gothique Blanc', 'L&#x27;Éveil'));
  assert.equal(t[0].nom, "L'Éveil");
});
