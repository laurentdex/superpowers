// Panier DE3X : choix dans la fiche, panier modifiable, total, paiement Spreadshirt.
// /api/panier est simulé ici (le vrai programme est testé dans worker.test.mjs).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 8768, URL = `http://localhost:${PORT}/`;
const SHOP = 'https://de3xofficiel.myspreadshop.fr/';
const IMG = 'https://image.spreadshirtmedia.net/image-server/v1/products/T2963A1257PA1/views/1,width=650,height=650,appearanceId=1257,backgroundColor=2f2f2f/x.jpg';
const PAIEMENT = 'https://checkout.spreadshirt.fr/?basketId=11111111-2222-4333-8444-555555555555&shopId=100809975';

const art = (nom, extra = {}) => ({
  id: nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'),
  nom, productTypeId: '2963', produit: 'Sweat à capuche unisexe oversize épais SPREAD', produitEn: 'Unisex Heavyweight Oversize Hoodie SPREAD',
  description: `${nom}.`, prix: 54.99, images: [IMG], url: `${SHOP}${encodeURIComponent(nom)}?sellable=x&appearance=1257`,
  tailles: ['S', 'M'], couleurs: ['noir', 'blanc'], fournisseur: 'spreadshirt', ...extra,
});
const hoodie = art('PALESTINE — Pinceau Rouge', {
  matiere: { fr: { resume: 'Sweat épais.', details: ['Grammage lourd : 400 g/m²'] } },
  sellableId: 'selA-2963-22', ideaId: 'ideeA',
  variantes: [
    { id: '1257', nom: 'noir', nomEn: 'black', tailles: [{ id: '2', nom: 'S' }, { id: '3', nom: 'M' }] },
    { id: '2', nom: 'blanc', nomEn: 'white', tailles: [{ id: '4', nom: 'L' }] },
  ],
});
const tee = art('GAZA — Pinceau Rouge', {
  productTypeId: '812', prix: 29.99, sellableId: 'selB-812-7', ideaId: 'ideeB',
  variantes: [{ id: '1', nom: 'blanc', nomEn: 'white', tailles: [{ id: '3', nom: 'M' }] }],
});
const ancien = art('DE3X — Logo'); // sans variantes : ancien bouton vers Spreadshirt
const catalogue = [hoodie, tee, ancien];

// Faux /api/panier : 54,99 € / 29,99 € l'unité, 9,99 € de port.
function fauxPanier(page, { echec = false } = {}) {
  const demandes = [];
  return page.route('**/api/panier', async r => {
    const corps = JSON.parse(r.request().postData());
    demandes.push(corps);
    if (echec) return r.fulfill({ status: 502, json: { erreur: 'indisponible' } });
    const lignes = corps.lignes.map(l => ({ ...l, description: 'Sweat', couleurNom: 'noir', tailleNom: 'M', prix: l.sellableId.startsWith('selB') ? 29.99 : 54.99 }));
    const sousTotal = Math.round(lignes.reduce((n, l) => n + l.prix * l.quantite, 0) * 100) / 100;
    const vide = !lignes.length;
    await r.fulfill({ json: { basketId: vide ? null : '11111111-2222-4333-8444-555555555555', lignes, sousTotal,
      port: vide ? 0 : 9.99, total: vide ? 0 : Math.round((sousTotal + 9.99) * 100) / 100, paiement: vide ? null : PAIEMENT } });
  }).then(() => demandes);
}

let server, browser;
before(async () => {
  server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: new globalThis.URL('../../site/', import.meta.url).pathname, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

async function ouvrirSite({ viewport, echec, contexte } = {}) {
  const ctx = contexte || await browser.newContext({ viewport: viewport || { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.route('**/data/products.json', r => r.fulfill({ json: { products: catalogue } }));
  await page.route('**/data/complements.json', r => r.fulfill({ json: {} }));
  await page.route('**/image.spreadshirtmedia.net/**', r => r.fulfill({ path: new globalThis.URL('../../site/images/trio.jpg', import.meta.url).pathname }));
  const demandes = await fauxPanier(page, { echec });
  await page.goto(URL);
  await page.waitForSelector('#collection .card', { state: 'attached' });
  return { page, demandes, ctx };
}
const carte = id => `#collection .card[data-id="${id}"]`;
const fiche = '#fiche';
async function choisirEtAjouter(page, { produit = hoodie, couleur, taille = 'M', plus = 0 } = {}) {
  await page.click(`${carte(produit.id)} .voir`);
  if (couleur) await page.click(`${fiche} .choix-couleur button:text-is("${couleur}")`);
  await page.click(`${fiche} .choix-taille button:text-is("${taille}")`);
  for (let i = 0; i < plus; i++) await page.click(`${fiche} .quantite .plus`);
  await page.click(`${fiche} .ajouter-panier`);
  await page.waitForSelector('#panier[open] .panier-ligne');
}

test('fiche : couleurs et tailles réellement disponibles, quantité, « Ajouter » actif seulement avec une taille', async () => {
  const { page, ctx } = await ouvrirSite();
  await page.click(`${carte(hoodie.id)} .voir`);
  assert.deepEqual(await page.locator(`${fiche} .choix-couleur button`).allTextContents(), ['noir', 'blanc']);
  assert.equal(await page.locator(`${fiche} .choix-couleur button[aria-pressed="true"]`).textContent(), 'noir');
  assert.deepEqual(await page.locator(`${fiche} .choix-taille button`).allTextContents(), ['S', 'M']);
  const ajouter = page.locator(`${fiche} .ajouter-panier`);
  assert.equal(await ajouter.textContent(), 'Ajouter au panier');
  assert.ok(await ajouter.isDisabled(), 'pas de taille choisie');
  await page.click(`${fiche} .choix-couleur button:text-is("blanc")`);
  assert.deepEqual(await page.locator(`${fiche} .choix-taille button`).allTextContents(), ['L']);
  assert.match(await page.locator('#fiche-image').getAttribute('src'), /appearanceId=2,/, 'la photo suit la couleur');
  assert.match(await page.locator('#fiche-image').getAttribute('src'), /T2963A2P/);
  await page.click(`${fiche} .choix-taille button:text-is("L")`);
  assert.equal(await page.locator(`${fiche} .choix-taille button[aria-pressed="true"]`).textContent(), 'L');
  assert.ok(!(await ajouter.isDisabled()));
  const q = page.locator(`${fiche} .quantite output`);
  assert.equal(await q.textContent(), '1');
  assert.ok(await page.locator(`${fiche} .quantite .moins`).isDisabled());
  for (let i = 0; i < 12; i++) await page.click(`${fiche} .quantite .plus`).catch(() => {});
  assert.equal(await q.textContent(), '10', 'plafond 10');
  assert.equal(await page.locator(`${fiche} a.commander`).count(), 0, 'plus de détour par Spreadshirt');
  assert.match(await page.locator(`${fiche} .echange-taille`).innerText(), /Échange gratuit/);
  // Bouton d'ajout juste après la quantité, avant le bloc matière (moins de défilement sur téléphone).
  assert.ok(await page.evaluate(() => {
    const b = document.querySelector('#fiche .ajouter-panier'), q = document.querySelector('#fiche .quantite');
    const m = document.querySelector('#fiche .matiere');
    return (q.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) && (!m || (b.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING));
  }));
  await ctx.close();
});

test('panier : ajout, total Spreadshirt, lien de paiement, demande exacte envoyée', async () => {
  const { page, demandes, ctx } = await ouvrirSite();
  await choisirEtAjouter(page, { plus: 1 });
  const p = page.locator('#panier');
  await page.waitForFunction(() => document.querySelector('#panier .payer')?.getAttribute('href'));
  assert.equal(await p.locator('.panier-ligne').count(), 1);
  assert.match(await p.locator('.panier-ligne').innerText(), /PALESTINE — Pinceau Rouge/);
  assert.match(await p.locator('.panier-ligne').innerText(), /noir · Taille M/);
  assert.equal(await p.locator('.panier-ligne output').textContent(), '2');
  assert.match(await p.locator('.sous-total').textContent(), /109,98\s€/);
  assert.match(await p.locator('.port').textContent(), /9,99\s€/);
  assert.match(await p.locator('.total').textContent(), /119,97\s€/);
  assert.equal(await p.locator('.payer').getAttribute('href'), PAIEMENT);
  assert.equal(await p.locator('.payer').getAttribute('target'), null, 'même onglet');
  assert.match(await p.innerText(), /Paiement sécurisé par Spreadshirt/);
  assert.deepEqual(demandes.at(-1).lignes, [{ sellableId: 'selA-2963-22', couleur: '1257', taille: '3', quantite: 2 }]);
  assert.equal(await page.locator('.nav-panier .pastille').textContent(), '2');
  assert.match(await page.locator('.nav-panier').getAttribute('aria-label'), /2/);
  await ctx.close();
});

test('panier : quantité, deuxième article, retrait, panier vide', async () => {
  const { page, demandes, ctx } = await ouvrirSite();
  await choisirEtAjouter(page);
  await page.click('#panier .fermer-panier');
  await choisirEtAjouter(page, { produit: tee });
  const p = page.locator('#panier');
  assert.equal(await p.locator('.panier-ligne').count(), 2);
  await p.locator('.panier-ligne').first().locator('.plus').click();
  await page.waitForFunction(() => /139,97/.test(document.querySelector('#panier .sous-total')?.textContent || ''));
  assert.equal(demandes.at(-1).lignes[0].quantite, 2);
  await p.locator('.panier-ligne').nth(1).locator('.retirer').click();
  await page.waitForFunction(() => document.querySelectorAll('#panier .panier-ligne').length === 1);
  await page.waitForFunction(() => /109,98/.test(document.querySelector('#panier .sous-total')?.textContent || ''));
  await p.locator('.panier-ligne .retirer').click();
  await page.waitForSelector('#panier .panier-vide:not([hidden])');
  assert.equal(await p.locator('.payer').getAttribute('href'), null, 'rien à payer');
  assert.equal(await p.locator('.payer').getAttribute('aria-disabled'), 'true');
  assert.ok(await page.locator('.nav-panier .pastille').isHidden());
  await ctx.close();
});

test('panier : gardé après rechargement ; article disparu du catalogue retiré', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const { page } = await ouvrirSite({ contexte: ctx });
  await choisirEtAjouter(page);
  await page.evaluate(() => {
    const e = JSON.parse(localStorage.getItem('de3x-panier'));
    e.lignes.push({ id: 'article-supprime-2963', sellableId: 'selZ-2963-22', couleur: '1257', taille: '3', quantite: 1 });
    localStorage.setItem('de3x-panier', JSON.stringify(e));
  });
  const { page: p2, demandes } = await ouvrirSite({ contexte: ctx });
  await p2.waitForFunction(() => document.querySelector('.nav-panier .pastille')?.textContent === '1');
  await p2.click('.nav-panier');
  await p2.waitForSelector('#panier[open] .panier-ligne');
  assert.equal(await p2.locator('#panier .panier-ligne').count(), 1);
  await p2.waitForFunction(() => document.querySelector('#panier .payer')?.getAttribute('href'));
  assert.ok(demandes.every(d => d.lignes.every(l => l.sellableId !== 'selZ-2963-22')));
  await ctx.close();
});

test('panier : catalogue momentanément introuvable → panier du client conservé', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const { page } = await ouvrirSite({ contexte: ctx });
  await choisirEtAjouter(page);
  const p2 = await ctx.newPage();
  await p2.route('**/data/products.json', r => r.fulfill({ status: 500, body: 'panne' }));
  await p2.route('**/data/complements.json', r => r.fulfill({ json: {} }));
  await p2.goto(URL);
  await p2.waitForSelector('.secours:not([hidden])', { state: 'attached' });
  const { page: p3 } = await ouvrirSite({ contexte: ctx });
  await p3.waitForFunction(() => document.querySelector('.nav-panier .pastille')?.textContent === '1');
  await ctx.close();
});

test('panier : Spreadshirt injoignable → message clair et lien vers chaque article, pas de bouton mort', async () => {
  const { page, ctx } = await ouvrirSite({ echec: true });
  await choisirEtAjouter(page);
  await page.waitForSelector('#panier .panier-erreur:not([hidden])');
  assert.match(await page.locator('#panier .panier-erreur').innerText(), /momentanément indisponible/);
  assert.equal(await page.locator('#panier .panier-erreur a').getAttribute('href'), hoodie.url);
  assert.equal(await page.locator('#panier .payer').getAttribute('href'), null);
  assert.equal(await page.locator('#panier .payer').getAttribute('aria-disabled'), 'true');
  await ctx.close();
});

test('cartes : ACHETER ouvre la fiche pour choisir ; article sans données de panier garde le lien Spreadshirt', async () => {
  const { page, ctx } = await ouvrirSite();
  const b = page.locator(`${carte(hoodie.id)} .acheter`);
  assert.equal(await b.evaluate(e => e.tagName), 'BUTTON');
  await b.click();
  await page.waitForSelector('#fiche[open]');
  assert.equal(await page.locator('#fiche-nom').textContent(), hoodie.nom);
  await page.click('#fiche .fermer');
  assert.equal(await page.locator(`${carte(ancien.id)} a.acheter`).getAttribute('href'), ancien.url);
  await page.click(`${carte(ancien.id)} .voir`);
  assert.equal(await page.locator('#fiche a.commander').getAttribute('href'), ancien.url);
  assert.equal(await page.locator('#fiche .ajouter-panier').count(), 0);
  await ctx.close();
});

test('panier en anglais : textes traduits, contenu gardé', async () => {
  const { page, ctx } = await ouvrirSite();
  await choisirEtAjouter(page);
  await page.click('#panier .fermer-panier');
  await page.click('.langues [data-lang="en"]');
  await page.click('.nav-panier');
  await page.waitForSelector('#panier[open]');
  assert.equal((await page.locator('#panier-titre').textContent()).trim(), 'Your cart');
  assert.equal((await page.locator('#panier .payer').textContent()).trim(), 'Proceed to checkout');
  assert.match(await page.locator('#panier .panier-ligne').innerText(), /black · Size M/);
  assert.match(await page.locator('#panier').innerText(), /Secure payment by Spreadshirt/);
  await page.click('#panier .fermer-panier');
  await page.click(`${carte(hoodie.id)} .voir`);
  assert.equal(await page.locator('#fiche .ajouter-panier').textContent(), 'Add to cart');
  await ctx.close();
});

test('téléphone 360 px : icône panier visible, panier plein écran, rien ne dépasse', async () => {
  const { page, ctx } = await ouvrirSite({ viewport: { width: 360, height: 780 } });
  const icone = await page.locator('.nav-panier').boundingBox();
  assert.ok(icone && icone.x + icone.width <= 360 && icone.y < 60, 'icône dans la première ligne de l’en-tête');
  await choisirEtAjouter(page);
  await page.waitForTimeout(400); // fin de l'animation d'ouverture
  const b = await page.locator('#panier').boundingBox();
  // Toute la largeur (à part la place réservée à la barre de défilement des navigateurs d'ordinateur, absente sur téléphone).
  assert.ok(b.x <= 1 && b.x + b.width >= 360 - 16 && b.height >= 770, `plein écran (${b.x} ${b.width}×${b.height})`);
  await page.waitForFunction(() => document.querySelector('#panier .payer')?.getAttribute('href'));
  const payer = await page.locator('#panier .payer').boundingBox();
  assert.ok(payer.y + payer.height <= 780, 'bouton de paiement visible sans défiler');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360);
  await ctx.close();
});
