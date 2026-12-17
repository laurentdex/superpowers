import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { products } from '../js/products.js';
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

test('9 fiches, prix affiché', async () => {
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
