import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../worker/index.js';

const CLE = 'cle-secrete-test';
const env = { SPREADSHIRT_API_KEY: CLE, ASSETS: { fetch: async () => new Response('page', { status: 200 }) } };
const ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const ligne = (q = 2) => ({ sellableId: 'lNOJedY7djtAzjXya7B5-2963-22', couleur: '1257', taille: '3', quantite: q });
const panierSpread = (items) => ({
  id: ID,
  basketItems: items.map(it => ({ quantity: it.quantity, description: 'Sweat à capuche unisexe oversize épais SPREAD',
    element: { id: it.element.id, properties: [...it.element.properties,
      { key: 'sizeLabel', value: 'M' }, { key: 'appearanceLabel', value: 'noir' }] },
    price: { display: 54.99 } })),
  priceItems: { display: 54.99 * items.reduce((n, i) => n + i.quantity, 0) },
  shipping: { price: { display: 9.99 } },
  priceTotal: { display: 54.99 * items.reduce((n, i) => n + i.quantity, 0) + 9.99 },
  links: [{ type: 'defaultCheckout', href: 'https://checkout.spreadshirt.fr/?basketId=x' },
    { type: 'shopCheckout', href: `https://checkout.spreadshirt.fr/?basketId=${ID}&shopId=100809975` }],
});

// Faux Spreadshirt : garde le panier en mémoire, note les appels.
let appels, stock, reponseForcee;
function brancher() {
  appels = []; stock = null; reponseForcee = null;
  globalThis.fetch = async (url, opt = {}) => {
    appels.push({ url: String(url), method: opt.method || 'GET', headers: opt.headers || {}, body: opt.body });
    if (reponseForcee) return reponseForcee();
    const u = new URL(url);
    if (opt.method === 'POST' && u.pathname === '/api/v1/baskets') {
      stock = JSON.parse(opt.body).basketItems;
      return new Response(JSON.stringify({ id: ID }), { status: 201 });
    }
    if (u.pathname === `/api/v1/baskets/${ID}`) {
      if (!stock) return new Response('{}', { status: 404 });
      if (opt.method === 'PUT') { stock = JSON.parse(opt.body).basketItems; return new Response('{}', { status: 200 }); }
      return new Response(JSON.stringify(panierSpread(stock)), { status: 200 });
    }
    return new Response('?', { status: 500 });
  };
}
const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

const req = (corps, { method = 'POST', origin = 'https://de3xwear.fr', chemin = '/api/panier' } = {}) =>
  new Request(`https://de3xwear.fr${chemin}`, { method, headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}) },
    ...(method === 'POST' ? { body: typeof corps === 'string' ? corps : JSON.stringify(corps) } : {}) });

test('worker : crée le panier Spreadshirt et renvoie prix, total et lien de paiement', async () => {
  brancher();
  const r = await worker.fetch(req({ lignes: [ligne(2)] }), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const j = await r.json();
  assert.equal(j.basketId, ID);
  assert.deepEqual(j.lignes, [{ sellableId: 'lNOJedY7djtAzjXya7B5-2963-22', couleur: '1257', taille: '3', quantite: 2,
    description: 'Sweat à capuche unisexe oversize épais SPREAD', couleurNom: 'noir', tailleNom: 'M', prix: 54.99 }]);
  assert.equal(j.sousTotal, 109.98);
  assert.equal(j.port, 9.99);
  assert.equal(j.total, 119.97);
  assert.equal(j.paiement, `https://checkout.spreadshirt.fr/?basketId=${ID}&shopId=100809975`);
  const post = appels.find(a => a.method === 'POST');
  assert.equal(post.headers.authorization, `SprdAuth apiKey="${CLE}"`);
  assert.deepEqual(JSON.parse(post.body).basketItems[0], { quantity: 2, element: { id: 'lNOJedY7djtAzjXya7B5-2963-22',
    type: 'sprd:sellable', shop: { id: '100809975' }, properties: [{ key: 'size', value: '3' }, { key: 'appearance', value: '1257' }] } });
  assert.match(appels.at(-1).url, /locale=fr_FR/);
  assert.ok(!JSON.stringify(j).includes(CLE), 'la clé ne sort jamais');
});

test('worker : panier existant mis à jour (PUT) ; panier expiré recréé', async () => {
  brancher();
  await worker.fetch(req({ lignes: [ligne(1)] }), env);
  const r = await worker.fetch(req({ basketId: ID, lignes: [ligne(3)] }), env);
  assert.equal((await r.json()).lignes[0].quantite, 3);
  assert.ok(appels.some(a => a.method === 'PUT'));
  stock = null; appels = [];
  const r2 = await worker.fetch(req({ basketId: ID, lignes: [ligne(1)] }), env);
  assert.equal(r2.status, 200);
  assert.ok(appels.some(a => a.method === 'POST'), 'nouveau panier après 404');
});

test('worker : panier déjà commandé ou refusé (PUT en erreur, hors 404) → nouveau panier', async () => {
  brancher();
  await worker.fetch(req({ lignes: [ligne(1)] }), env);
  const avant = globalThis.fetch;
  globalThis.fetch = async (url, opt = {}) => (opt.method === 'PUT' ? new Response('{}', { status: 409 }) : avant(url, opt));
  const r = await worker.fetch(req({ basketId: ID, lignes: [ligne(2)] }), env);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).lignes[0].quantite, 2);
  assert.ok(appels.some(a => a.method === 'POST' && JSON.parse(a.body).basketItems[0].quantity === 2));
});

test('worker : panier vide → zéros sans appeler Spreadshirt', async () => {
  brancher();
  const j = await (await worker.fetch(req({ lignes: [] }), env)).json();
  assert.deepEqual(j, { basketId: null, lignes: [], sousTotal: 0, port: 0, total: 0, paiement: null });
  assert.equal(appels.length, 0);
});

test('worker : demandes invalides refusées', async () => {
  brancher();
  const statut = async (corps, o) => (await worker.fetch(req(corps, o), env)).status;
  assert.equal(await statut('pas du json'), 400);
  assert.equal(await statut({ lignes: [ligne(0)] }), 400);
  assert.equal(await statut({ lignes: [ligne(11)] }), 400);
  assert.equal(await statut({ lignes: [{ ...ligne(), sellableId: '../x' }] }), 400);
  assert.equal(await statut({ lignes: [{ ...ligne(), couleur: 'noir' }] }), 400);
  assert.equal(await statut({ lignes: Array.from({ length: 21 }, (_, i) => ({ ...ligne(1), taille: String(i + 1) })) }), 400);
  assert.equal(await statut({ basketId: 'x/../y', lignes: [ligne()] }), 400);
  assert.equal(await statut({ lignes: [ligne()] }, { origin: 'https://site-pirate.example' }), 403);
  assert.equal(await statut(null, { method: 'GET' }), 405);
  assert.equal(await statut({ lignes: [] }, { chemin: '/api/autre' }), 404);
  assert.equal(appels.length, 0);
});

test('worker : clé absente → 503 ; Spreadshirt en panne → 502 sans détail', async () => {
  brancher();
  assert.equal((await worker.fetch(req({ lignes: [ligne()] }), { ...env, SPREADSHIRT_API_KEY: '' })).status, 503);
  reponseForcee = () => new Response('erreur interne avec détails', { status: 500 });
  const r = await worker.fetch(req({ lignes: [ligne()] }), env);
  assert.equal(r.status, 502);
  assert.deepEqual(await r.json(), { erreur: 'indisponible' });
});

test('worker : le reste du site est servi tel quel', async () => {
  const r = await worker.fetch(new Request('https://de3xwear.fr/index.html'), env);
  assert.equal(await r.text(), 'page');
});
