import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { BLOCS } from '../../site/js/histoire-textes.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 8766, URL = `http://localhost:${PORT}/`;
let server, browser;
before(async () => {
  server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: new globalThis.URL('../../site/', import.meta.url).pathname, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(opts = {}, products = []) {
  const page = await browser.newPage(opts);
  await page.route('**/data/products.json', r => r.fulfill({ json: { products } }));
  await page.goto(`${URL}histoire.html`);
  await page.waitForSelector('.bloc-histoire');
  return page;
}

test('textes : FR et EN pour chaque bloc, 40 à 110 mots', () => {
  for (const b of BLOCS) {
    for (const l of ['fr', 'en']) {
      const n = b[l].split(/\s+/).length;
      assert.ok(n >= 40 && n <= 110, `${b.id}.${l} : ${n} mots`);
      assert.ok(b.titre[l]);
      assert.doesNotMatch(b[l], /the street (speaks|talks)/i, 'slogan traduit');
    }
  }
});

test('page Histoire : 4 catégories, tous les blocs avec titre, texte et image', async () => {
  const page = await open();
  const cats = await page.locator('.groupe-histoire').evaluateAll(gs => gs.map(g => g.dataset.cat));
  assert.deepEqual(cats, ['resistance', 'faith', 'heritage', 'core']);
  assert.equal(await page.locator('.bloc-histoire').count(), BLOCS.length);
  for (const b of BLOCS) {
    const bloc = page.locator(`.bloc-histoire[data-id="${b.id}"]`);
    assert.ok((await bloc.locator('h3').innerText()).trim());
    assert.ok((await bloc.locator('p').first().innerText()).length > 100);
    const img = bloc.locator('img');
    await img.scrollIntoViewIfNeeded();
    await page.waitForFunction(id => { const i = document.querySelector(`.bloc-histoire[data-id="${id}"] img`); return i.complete && i.naturalWidth > 0; }, b.id);
  }
  await page.close();
});

test('« Voir les pièces » seulement sur les blocs ayant des articles en boutique', async () => {
  const shop = 'https://de3xofficiel.myspreadshop.fr/';
  const page = await open({}, [
    { id: 'a', nom: 'GAZA — Pinceau Rouge', images: [], url: `${shop}gaza-A1` },
    { id: 'b', nom: 'SALAH AD-DIN — Aigle', images: [], url: '' },
  ]);
  const avecLien = await page.locator('.bloc-histoire:has(a.voir-pieces)').evaluateAll(bs => bs.map(b => b.dataset.id));
  assert.deepEqual(avecLien, ['gaza']);
  assert.equal(await page.locator('.bloc-histoire[data-id="gaza"] a.voir-pieces').getAttribute('href'), 'index.html#cat-resistance');
  await page.close();
});

test('page Histoire en anglais, slogan STREET TALK conservé', async () => {
  const page = await open();
  await page.click('.langues [data-lang="en"]');
  const txt = await page.locator('.bloc-histoire[data-id="constantinople"] p').first().innerText();
  assert.match(txt, /On 29 May 1453/);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.match(await page.locator('footer').innerText(), /STREET TALK/);
  assert.doesNotMatch(await page.locator('body').innerText(), /LA RUE PARLE/i);
  await page.reload();
  await page.waitForSelector('.bloc-histoire');
  assert.match(await page.locator('.bloc-histoire[data-id="constantinople"] p').first().innerText(), /On 29 May 1453/);
  await page.close();
});

test('page Histoire : téléphone 375px sans défilement horizontal', async () => {
  const page = await open({ viewport: { width: 375, height: 740 } });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 375);
  await page.close();
});

test('page Histoire dans le menu (accueil et Histoire) et en bas de page', async () => {
  const page = await browser.newPage();
  await page.goto(URL);
  assert.equal(await page.locator('.entete nav a[href="histoire.html"]').innerText(), 'HISTOIRE');
  assert.equal(await page.locator('footer a[href="histoire.html"]').count(), 1);
  await page.click('.langues [data-lang="en"]');
  assert.equal(await page.locator('.entete nav a[href="histoire.html"]').innerText(), 'STORY');
  await page.click('.langues [data-lang="fr"]');
  await page.click('.entete nav a[href="histoire.html"]');
  await page.waitForSelector('.bloc-histoire');
  assert.equal(await page.locator('.entete nav a[href="histoire.html"]').getAttribute('aria-current'), 'page');
  await page.close();
});
