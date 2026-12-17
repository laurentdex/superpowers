import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { aVenir } from '../js/a-venir.js';
const products = [...JSON.parse(readFileSync(new globalThis.URL('../data/products.json', import.meta.url))).products, ...aVenir];
const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 8765, URL = `http://localhost:${PORT}/`;
let server, browser;
before(async () => {
  server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: new globalThis.URL('..', import.meta.url).pathname, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(opts = {}, setup) {
  const page = await browser.newPage(opts);
  if (setup) await setup(page);
  await page.goto(URL);
  await page.waitForSelector('#collection .card');
  return page;
}
const withUrl = products.find(p => p.url);
const soon = products.find(p => !p.url);

test('9 fiches (6 boutique + 3 à venir), prix affiché', async () => {
  const page = await open();
  assert.equal(await page.locator('#collection .card').count(), 9);
  assert.match(await page.locator(`.card[data-id="${withUrl.id}"] .prix`).innerText(), /54,99\s€/u);
  await page.close();
});

test('la fiche ouvre le bon lien Spreadshirt', async () => {
  const page = await open();
  await page.click(`.card[data-id="${withUrl.id}"]`);
  const a = page.locator('#fiche .commander');
  assert.ok(await page.locator('#fiche').evaluate(d => d.open));
  assert.equal(await a.getAttribute('href'), withUrl.url);
  assert.equal(await a.getAttribute('target'), '_blank');
  assert.match(await a.getAttribute('rel'), /noopener/);
  await page.close();
});

test('article bientôt disponible : pas de bouton commander', async () => {
  const page = await open();
  assert.match(await page.locator(`.card[data-id="${soon.id}"] .bientot`).innerText(), /Bientôt disponible/i);
  await page.click(`.card[data-id="${soon.id}"]`);
  assert.equal(await page.locator('#fiche .commander').count(), 0);
  assert.match(await page.locator('#fiche').innerText(), /Bientôt disponible/i);
  assert.doesNotMatch(await page.locator('#fiche').innerText(), /€/);
  await page.close();
});

test('fermeture par ×, Échap et clic à côté ; défilement rétabli', async () => {
  const page = await open();
  const isOpen = () => page.locator('#fiche').evaluate(d => d.open);
  await page.click(`.card[data-id="${withUrl.id}"]`); await page.click('#fiche .fermer');
  assert.equal(await isOpen(), false);
  await page.click(`.card[data-id="${withUrl.id}"]`); await page.keyboard.press('Escape');
  assert.equal(await isOpen(), false);
  await page.click(`.card[data-id="${withUrl.id}"]`); await page.mouse.click(5, 5);
  assert.equal(await isOpen(), false);
  await page.waitForFunction(() => getComputedStyle(document.body).overflow !== 'hidden', null, { timeout: 2000 });
  await page.close();
});

test('téléphone 375px : pas de défilement horizontal, × accessible', async () => {
  const page = await open({ viewport: { width: 375, height: 740 } });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 375);
  await page.click(`.card[data-id="${withUrl.id}"]`);
  const box = await page.locator('#fiche .fermer').boundingBox();
  assert.ok(box && box.y >= 0 && box.x + box.width <= 375);
  await page.close();
});

test('images Spreadshirt bloquées : fiches de taille égale', async () => {
  const page = await open({}, p => p.route('**/image.spreadshirtmedia.net/**', r => r.abort()));
  const hs = await page.locator('#collection .card').evaluateAll(cs => cs.map(c => Math.round(c.getBoundingClientRect().height)));
  assert.equal(new Set(hs).size, 1, hs.join(','));
  await page.close();
});

test('bannière : les deux visuels du trône', async () => {
  const page = await open();
  const srcs = await page.locator('.hero .slide img').evaluateAll(is => is.map(i => i.getAttribute('src')));
  assert.deepEqual(srcs, ['images/trone.jpg', 'images/groupe-trone.jpg']);
  assert.equal(await page.locator('.hero .logo-hero').getAttribute('src'), 'images/logo-de3x.png');
  await page.close();
});

test('fond gris des photos, contact et Instagram', async () => {
  const page = await open();
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(38, 38, 38)');
  assert.equal(await page.locator('footer a[href="mailto:de3xofficiel@gmail.com"]').count(), 1);
  assert.equal(await page.locator('footer a[href="https://www.instagram.com/dexwearz/"]').count(), 1);
  assert.ok(await page.locator('#modeles img').count() >= 2);
  await page.close();
});

test('catalogue illisible : articles à venir + lien vers la boutique', async () => {
  const page = await browser.newPage();
  await page.route('**/data/products.json', r => r.abort());
  await page.goto(URL);
  await page.waitForSelector('#collection .card');
  assert.equal(await page.locator('#collection .card').count(), 3);
  assert.equal(await page.locator('.secours a[href="https://de3xofficiel.myspreadshop.fr/"]').count(), 1);
  await page.close();
});

test('fiche : tailles disponibles affichées', async () => {
  const page = await open();
  await page.click(`.card[data-id="${withUrl.id}"]`);
  assert.match(await page.locator('#fiche .tailles').innerText(), /S.*M.*L.*XL.*XXL/s);
  await page.close();
});

test('photo Spreadshirt refusée : logo DE3X à la place, pas d’image cassée', async () => {
  const page = await open({}, p => p.route('**/image.spreadshirtmedia.net/**', r => r.fulfill({ status: 403, body: '' })));
  await page.waitForFunction(() => [...document.querySelectorAll('#collection .card img')]
    .every(i => i.complete), null, { timeout: 5000 });
  const srcs = await page.locator(`.card[data-id="${withUrl.id}"] img`).evaluate(i => [i.getAttribute('src'), i.naturalWidth]);
  assert.equal(srcs[0], 'images/logo-de3x.png');
  assert.ok(srcs[1] > 0);
  await page.close();
});
