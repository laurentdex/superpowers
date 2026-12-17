import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { syncApi, SHOP_ID } from '../scripts/sync.mjs';

const tmp = () => join(mkdtempSync(join(tmpdir(), 'de3x-api-')), 'products.json');
const API = `https://api.spreadshirt.net/api/v1/shops/${SHOP_ID}`;

const sellable = (n, extra = {}) => ({
  sellableId: `sel${n}-2963-22`, ideaId: `idee${n}`, productTypeId: '2963',
  price: { amount: 54.99, currencyId: '1' },
  name: n === 1 ? 'Alhamdoulillah — Gothique Blanc' : `Modèle ${n}`,
  previewImage: { url: `https://image.spreadshirtmedia.net/apercu${n}.jpg`, type: 'MODEL' },
  appearanceIds: ['1257', '2'], defaultAppearanceId: '1257', ...extra,
});

const productType = {
  id: '2963', name: 'Sweat à capuche unisexe oversize épais SPREAD',
  appearances: [{ id: '1257', name: 'noir' }, { id: '2', name: 'blanc' }],
  sizes: [{ id: '2', name: 'S' }, { id: '3', name: 'M' }, { id: '4', name: 'L' }],
  stockStates: [
    { appearance: { id: '1257' }, size: { id: '2' }, available: true },
    { appearance: { id: '1257' }, size: { id: '3' }, available: false },
    { appearance: { id: '1257' }, size: { id: '4' }, available: true },
  ],
};

// Fausse API : n articles, pages de `limit`.
function fauxApi(n, { limit = 48, count = n } = {}) {
  const appels = [];
  const all = Array.from({ length: n }, (_, i) => sellable(i + 1));
  const fetchJson = async url => {
    appels.push(url);
    const u = new URL(url);
    if (u.pathname.endsWith('/sellables')) {
      const page = Number(u.searchParams.get('page'));
      return { count, limit, offset: page * limit, sellables: all.slice(page * limit, (page + 1) * limit) };
    }
    if (u.pathname.includes('/sellables/')) {
      const id = u.pathname.split('/').pop();
      const s = all.find(x => x.sellableId === id);
      return { ...s, sizeIds: ['2', '3', '4'], images: [
        { url: `https://image.spreadshirtmedia.net/${id}-modele.jpg`, type: 'MODEL' },
        { url: `https://image.spreadshirtmedia.net/${id}-produit.jpg`, type: 'PRODUCT' },
      ] };
    }
    if (u.pathname.endsWith('/productTypes/2963')) return productType;
    throw new Error(`URL inattendue ${url}`);
  };
  return { fetchJson, appels };
}

test('syncApi construit les articles depuis l\'API officielle', async () => {
  const out = tmp();
  const { fetchJson, appels } = fauxApi(2);
  assert.equal(await syncApi({ fetchJson, outFile: out }), 2);
  const p = JSON.parse(readFileSync(out, 'utf8')).products[0];
  assert.equal(p.id, 'alhamdoulillah-gothique-blanc-2963');
  assert.equal(p.nom, 'Alhamdoulillah — Gothique Blanc');
  assert.equal(p.produit, 'Sweat à capuche unisexe oversize épais SPREAD');
  assert.equal(p.prix, 54.99);
  assert.equal(p.url, 'https://de3xofficiel.myspreadshop.fr/alhamdoulillah+gothique+blanc-Aidee1?sellable=sel1-2963-22&appearance=1257');
  assert.deepEqual(p.tailles, ['S', 'L']);            // M en rupture
  assert.deepEqual(p.couleurs, ['noir', 'blanc']);
  assert.deepEqual(p.images, [
    'https://image.spreadshirtmedia.net/sel1-2963-22-modele.jpg',
    'https://image.spreadshirtmedia.net/sel1-2963-22-produit.jpg',
  ]);
  assert.equal(p.fournisseur, 'spreadshirt');
  // un seul appel au type de produit, partagé par les deux articles
  assert.equal(appels.filter(a => a.includes('/productTypes/')).length, 1);
  assert.ok(appels.every(a => a.startsWith(API) && a.includes('mediaType=json') && a.includes('locale=fr_FR')));
});

test('syncApi lit toutes les pages annoncées', async () => {
  const out = tmp();
  const { fetchJson, appels } = fauxApi(5, { limit: 2 });
  assert.equal(await syncApi({ fetchJson, outFile: out }), 5);
  assert.equal(appels.filter(a => new URL(a).pathname.endsWith('/sellables')).length, 3);
});

test('syncApi refuse une boutique vide et garde le fichier', async () => {
  const out = tmp();
  writeFileSync(out, 'ANCIEN');
  await assert.rejects(syncApi({ fetchJson: fauxApi(0).fetchJson, outFile: out }));
  assert.equal(readFileSync(out, 'utf8'), 'ANCIEN');
});

test('syncApi refuse une lecture incomplète et garde le fichier', async () => {
  const out = tmp();
  writeFileSync(out, 'ANCIEN');
  await assert.rejects(syncApi({ fetchJson: fauxApi(3, { count: 9 }).fetchJson, outFile: out }), /3 article\(s\) lu\(s\) sur 9/);
  assert.equal(readFileSync(out, 'utf8'), 'ANCIEN');
});

test('syncApi refuse si l\'API répond une erreur et garde le fichier', async () => {
  const out = tmp();
  writeFileSync(out, 'ANCIEN');
  await assert.rejects(syncApi({ fetchJson: async () => { throw new Error('HTTP 401'); }, outFile: out }), /401/);
  assert.equal(readFileSync(out, 'utf8'), 'ANCIEN');
});

test('syncApi : détail indisponible → photo d\'aperçu, sans faire échouer', async () => {
  const out = tmp();
  const base = fauxApi(1);
  const fetchJson = async url => {
    if (new URL(url).pathname.includes('/sellables/')) throw new Error('HTTP 404');
    return base.fetchJson(url);
  };
  await syncApi({ fetchJson, outFile: out });
  const p = JSON.parse(readFileSync(out, 'utf8')).products[0];
  assert.deepEqual(p.images, ['https://image.spreadshirtmedia.net/apercu1.jpg']);
  assert.deepEqual(p.tailles, ['S', 'L']);
});
