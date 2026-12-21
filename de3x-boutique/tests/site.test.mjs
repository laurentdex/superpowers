import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { aVenir } from '../js/a-venir.js';
import { categorie } from '../js/catalog.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 8765, URL = `http://localhost:${PORT}/`;
const SHOP = 'https://de3xofficiel.myspreadshop.fr/';

// Catalogue fixe (le vrai change toutes les heures).
const art = (nom, extra = {}) => ({
  id: nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-'),
  nom, productTypeId: '2963', produit: 'Sweat à capuche unisexe oversize épais SPREAD',
  produitEn: 'Unisex Heavyweight Oversize Hoodie SPREAD', description: `${nom}.`, prix: 54.99,
  images: ['images/trone.jpg', 'images/trio.jpg'], url: `${SHOP}${encodeURIComponent(nom)}?sellable=x`,
  tailles: ['S', 'M', 'L', 'XL', 'XXL'], couleurs: ['noir'], fournisseur: 'spreadshirt', ...extra,
});
const MATIERE = {
  fr: { resume: 'Sweat à capuche oversize épais.', details: ['100 % coton bio'], coupe: 'coupe oversize' },
  en: { resume: 'Heavy oversize hoodie.', details: ['100% organic cotton'], coupe: 'oversize fit' },
};
const catalogue = [
  art('PALESTINE — Pinceau Rouge', { matiere: MATIERE }), art('GAZA — Pinceau Rouge', { productTypeId: '999' }),
  art('Alhamdoulillah — Gothique Blanc'), art('IN ALLAH WE TRUST — Lettrage Noir'),
  art('OTTOMAN EMPIRE — Épines'), art('CONSTANTINOPLE 1453 — Ronces'), art('SALAH AD-DIN — Aigle Ayyoubide 1187'),
  art('DE3X — Logo', { produitEn: undefined }),
];
const COMPLEMENTS = { 2963: { fr: 'Grammage : 350 g/m²', en: 'Weight: 350 g/m²' } };
const tous = [...catalogue, ...aVenir];
const publie = catalogue[0], sansMatiere = catalogue[1], soon = aVenir[0];

let server, browser;
before(async () => {
  server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: new globalThis.URL('..', import.meta.url).pathname, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) { try { await fetch(URL); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(opts = {}, setup, chemin = '') {
  const page = await browser.newPage(opts);
  await page.route('**/data/products.json', r => r.fulfill({ json: { updated: 'x', products: catalogue } }));
  await page.route('**/data/complements.json', r => r.fulfill({ json: COMPLEMENTS }));
  if (setup) await setup(page);
  await page.goto(URL + chemin);
  await page.waitForSelector('#collection .card', { state: 'attached' });
  return page;
}
const carte = id => `#collection .card[data-id="${id}"]`;

test('les incontournables : 6 produits publiés avec prix et bouton ACHETER', async () => {
  const page = await open();
  const cartes = page.locator('#phares .card');
  assert.equal(await cartes.count(), 6);
  assert.equal(await cartes.first().getAttribute('data-id'), publie.id);
  for (let i = 0; i < 6; i++) {
    const c = cartes.nth(i);
    assert.match(await c.locator('.prix').innerText(), /54,99\s€/u);
    const a = c.locator('a.acheter');
    const id = await c.getAttribute('data-id');
    assert.equal(await a.getAttribute('href'), catalogue.find(x => x.id === id).url);
    assert.equal(await a.getAttribute('target'), '_blank');
    assert.match(await a.getAttribute('rel'), /noopener/);
  }
  assert.equal(await page.locator('#phares a.acheter').first().getAttribute('href'), publie.url);
  await page.close();
});

test('collection : ACHETER sur chaque article publié, jamais sur un article à venir', async () => {
  const page = await open();
  for (const p of catalogue) assert.equal(await page.locator(`${carte(p.id)} a.acheter`).getAttribute('href'), p.url, p.id);
  assert.equal(await page.locator(`${carte(soon.id)} a.acheter`).count(), 0);
  assert.match(await page.locator(`${carte(soon.id)} .bientot`).innerText(), /Bientôt disponible/i);
  assert.equal(await page.locator('#collection .card').count(), tous.length);
  await page.close();
});

test('5 catégories DE3X, UNDERGROUND vide annoncé', async () => {
  const page = await open();
  const titres = await page.locator('#collection .groupe h3').allInnerTexts();
  assert.deepEqual(titres.map(t => t.trim()),
    ['DE3X — RESISTANCE', 'DE3X — FAITH', 'DE3X — HERITAGE', 'DE3X — CORE', 'DE3X — UNDERGROUND']);
  for (const p of tous) {
    assert.equal(await page.locator(carte(p.id)).evaluate(c => c.closest('.groupe').dataset.cat), categorie(p.nom), p.nom);
  }
  assert.match(await page.locator('.groupe[data-cat="underground"] .vide').innerText(), /expérimentales/i);
  await page.close();
});

test('filtre FAITH puis TOUT', async () => {
  const page = await open();
  await page.click('.filtres [data-cat="faith"]');
  assert.equal(await page.locator('.filtres [data-cat="faith"]').getAttribute('aria-pressed'), 'true');
  const visibles = await page.locator('#collection .card:visible').evaluateAll(cs => cs.map(c => c.dataset.id));
  assert.deepEqual(visibles.sort(), tous.filter(p => categorie(p.nom) === 'faith').map(p => p.id).sort());
  await page.click('.filtres [data-cat="tout"]');
  assert.equal(await page.locator('#collection .card:visible').count(), tous.length);
  await page.close();
});

test('lien #cat-heritage : accueil filtré sur HERITAGE', async () => {
  const page = await open({}, null, '#cat-heritage');
  assert.equal(await page.locator('.filtres [data-cat="heritage"]').getAttribute('aria-pressed'), 'true');
  const cats = await page.locator('#collection .card:visible').evaluateAll(cs => cs.map(c => c.closest('.groupe').dataset.cat));
  assert.ok(cats.length > 0 && cats.every(c => c === 'heritage'));
  await page.close();
});

test('bouton EN : site en anglais, LA RUE PARLE. conservé, choix mémorisé', async () => {
  const page = await open();
  assert.equal(await page.locator('.langues [data-lang="fr"]').getAttribute('aria-pressed'), 'true');
  await page.click('.langues [data-lang="en"]');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.equal((await page.locator('#phares h2').textContent()).trim(), 'The essentials');
  assert.equal((await page.locator('.hero h1').textContent()).trim(), 'LA RUE PARLE.');
  assert.match(await page.locator('#phares .card .prix').first().innerText(), /€54\.99/);
  assert.match(await page.locator('#phares a.acheter').first().innerText(), /buy/i);
  assert.match(await page.locator(`${carte(soon.id)} .bientot`).innerText(), /coming soon/i);
  await page.reload();
  await page.waitForSelector('#collection .card');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.equal((await page.locator('#phares h2').textContent()).trim(), 'The essentials');
  await page.click('.langues [data-lang="fr"]');
  assert.equal((await page.locator('#phares h2').textContent()).trim(), 'Les incontournables');
  await page.close();
});

test('fiche : matière & coupe (complément manuel en tête), absente si inconnue', async () => {
  const page = await open();
  await page.click(`${carte(publie.id)} .voir`);
  const m = await page.locator('#fiche .matiere').innerText();
  assert.match(m, /Matière & coupe/i);
  assert.ok(m.indexOf('350 g/m²') >= 0 && m.indexOf('350 g/m²') < m.indexOf('100 % coton bio'), m);
  assert.match(m, /coupe oversize/);
  assert.match(await page.locator('#fiche').innerText(), /à la demande/i);
  await page.click('#fiche .fermer');
  await page.click(`${carte(sansMatiere.id)} .voir`);
  assert.equal(await page.locator('#fiche .matiere').count(), 0);
  await page.close();
});

test('fiche en anglais : type de vêtement et matière en anglais', async () => {
  const page = await open();
  await page.click('.langues [data-lang="en"]');
  await page.click(`${carte(publie.id)} .voir`);
  assert.equal(await page.locator('#fiche-produit').textContent(), 'Unisex Heavyweight Oversize Hoodie SPREAD');
  const m = await page.locator('#fiche .matiere').innerText();
  assert.match(m, /Fabric & fit/i);
  assert.match(m, /Weight: 350 g\/m²/);
  assert.match(m, /100% organic cotton/);
  assert.match(await page.locator('#fiche .commander').innerText(), /order on spreadshirt/i);
  await page.close();
});

test('hoodie (sweat à capuche) sur les cartes et dans la fiche', async () => {
  const page = await open();
  const attendu = 'Hoodie (sweat à capuche) unisexe oversize épais SPREAD';
  assert.equal(await page.locator(`${carte(publie.id)} .produit`).textContent(), attendu);
  await page.click(`${carte(publie.id)} .voir`);
  assert.equal(await page.locator('#fiche-produit').textContent(), attendu);
  assert.match(await page.locator('#fiche .matiere').textContent(), /Hoodie \(sweat à capuche\) oversize épais/);
  await page.close();
});

test('section fabrication à la demande', async () => {
  const page = await open();
  const txt = await page.locator('#fabrication').innerText();
  assert.match(txt, /à la demande/i);
  assert.match(txt, /au moment du paiement/i);
  await page.close();
});

test('la fiche ouvre le bon lien Spreadshirt', async () => {
  const page = await open();
  await page.click(carte(publie.id));
  const a = page.locator('#fiche .commander');
  assert.ok(await page.locator('#fiche').evaluate(d => d.open));
  assert.equal(await a.getAttribute('href'), publie.url);
  assert.equal(await a.getAttribute('target'), '_blank');
  assert.match(await a.getAttribute('rel'), /noopener/);
  await page.close();
});

test('article bientôt disponible : pas de bouton commander', async () => {
  const page = await open();
  await page.click(carte(soon.id));
  assert.equal(await page.locator('#fiche .commander').count(), 0);
  assert.match(await page.locator('#fiche').innerText(), /Bientôt disponible/i);
  assert.doesNotMatch(await page.locator('#fiche').innerText(), /€/);
  await page.close();
});

test('fermeture par ×, Échap et clic à côté ; défilement rétabli', async () => {
  const page = await open();
  const isOpen = () => page.locator('#fiche').evaluate(d => d.open);
  await page.click(carte(publie.id)); await page.click('#fiche .fermer');
  assert.equal(await isOpen(), false);
  await page.click(carte(publie.id)); await page.keyboard.press('Escape');
  assert.equal(await isOpen(), false);
  await page.click(carte(publie.id)); await page.mouse.click(5, 5);
  assert.equal(await isOpen(), false);
  await page.waitForFunction(() => getComputedStyle(document.body).overflow !== 'hidden', null, { timeout: 2000 });
  await page.close();
});

test('téléphone 375px : pas de défilement horizontal, × et FR|EN accessibles', async () => {
  const page = await open({ viewport: { width: 375, height: 740 } });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 375);
  assert.ok(await page.locator('.langues [data-lang="en"]').isVisible());
  await page.click(carte(publie.id));
  const box = await page.locator('#fiche .fermer').boundingBox();
  assert.ok(box && box.y >= 0 && box.x + box.width <= 375);
  await page.close();
});

for (const largeur of [320, 360, 390]) {
  test(`téléphone ${largeur}px : menu complet visible, 2 articles par ligne, rien ne dépasse`, async () => {
    const page = await open({ viewport: { width: largeur, height: 780 } });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= largeur, 'défilement horizontal');
    const zones = [];
    for (const sel of ['a[href="#collection-titre"]', 'a[href="#modeles"]', 'a[href="#manifeste"]', 'a[href="histoire.html"]',
      'a.nav-instagram', '.langues', 'a.nav-boutique', '.marque']) {
      const b = await page.locator(`.entete ${sel}`).boundingBox();
      assert.ok(b && b.width > 0 && b.x >= 0 && b.x + b.width <= largeur && b.y >= 0, `${sel} visible`);
      zones.push([sel, b]);
    }
    for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) {
      const [na, a] = zones[i], [nb, b] = zones[j];
      const chevauche = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      assert.ok(!chevauche, `${na} chevauche ${nb}`);
    }
    for (const grille of ['#phares-grille', '#collection .grille']) {
      const xs = await page.locator(`${grille} > .card`).evaluateAll(cs => cs.slice(0, 4).map(c => Math.round(c.getBoundingClientRect().left)));
      assert.equal(new Set(xs).size, 2, `${grille} : 2 colonnes (${xs})`);
    }
    for (const sel of ['#phares-grille .card .acheter', '#phares-grille .card .prix', '#phares-grille .card .nom']) {
      const ok = await page.locator(sel).first().evaluate(e => { const r = e.getBoundingClientRect(), c = e.closest('.card').getBoundingClientRect();
        return r.width > 0 && r.left >= c.left - 1 && r.right <= c.right + 1 && e.scrollWidth <= e.clientWidth + 1; });
      assert.ok(ok, `${sel} tient dans la carte`);
    }
    // Un clic dans le menu amène la section sous l’en-tête, sans la cacher.
    await page.locator('.entete a[href="#manifeste"]').click();
    await page.waitForTimeout(900);
    const haut = await page.evaluate(() => document.querySelector('.entete').getBoundingClientRect().bottom);
    const sec = await page.evaluate(() => document.getElementById('manifeste').getBoundingClientRect().top);
    assert.ok(sec >= haut - 2, `section cachée sous l’en-tête (${sec} < ${haut})`);
    await page.close();
  });
}

test('page Histoire sur téléphone 360px : menu complet visible, titre non caché', async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  await page.route('**/data/products.json', r => r.fulfill({ json: { products: [] } }));
  await page.goto(URL + 'histoire.html');
  await page.waitForSelector('.bloc-histoire');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 360);
  for (const sel of ['a[href="index.html#collection-titre"]', 'a[href="index.html#manifeste"]', 'a[href="histoire.html"]']) {
    assert.ok(await page.locator(`.entete ${sel}`).isVisible(), sel);
  }
  const haut = await page.evaluate(() => document.querySelector('.entete').getBoundingClientRect().bottom);
  const h1 = await page.evaluate(() => document.querySelector('h1').getBoundingClientRect().top);
  assert.ok(h1 >= haut, `titre caché (${h1} < ${haut})`);
  await page.close();
});

test('images bloquées : cartes de la collection de taille égale', async () => {
  const page = await open({}, p => p.route('**/images/trone.jpg', r => r.abort()));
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
  assert.equal(await page.locator('footer a[href="https://www.instagram.com/de3xwear.fr/"]').count(), 1);
  assert.equal(await page.locator('a[href*="dexwearz"]').count(), 0);
  assert.ok(await page.locator('#modeles img').count() >= 2);
  await page.close();
});

test('logo Instagram cliquable dans l’en-tête, visible sur téléphone', async () => {
  for (const chemin of ['', 'histoire.html']) {
    const page = await browser.newPage({ viewport: { width: 375, height: 740 } });
    await page.goto(URL + chemin);
    const lien = page.locator('.entete a.nav-instagram');
    assert.equal(await lien.getAttribute('href'), 'https://www.instagram.com/de3xwear.fr/');
    assert.equal(await lien.getAttribute('target'), '_blank');
    assert.match(await lien.getAttribute('rel'), /noopener/);
    assert.match(await lien.getAttribute('aria-label'), /Instagram/);
    assert.ok(await lien.locator('svg').isVisible(), chemin || 'accueil');
    await page.close();
  }
});

test('catalogue illisible : articles à venir + lien vers la boutique', async () => {
  const page = await browser.newPage();
  await page.route('**/data/products.json', r => r.abort());
  await page.goto(URL);
  await page.waitForSelector('#collection .card');
  assert.equal(await page.locator('#collection .card').count(), aVenir.length);
  assert.equal(await page.locator('#phares .card').count(), 0);
  assert.equal(await page.locator('.secours a[href="https://de3xofficiel.myspreadshop.fr/"]').count(), 1);
  await page.close();
});

test('fiche : tailles disponibles affichées', async () => {
  const page = await open();
  await page.click(carte(publie.id));
  assert.match(await page.locator('#fiche .tailles').innerText(), /S.*M.*L.*XL.*XXL/s);
  await page.close();
});

test('photo refusée : logo DE3X à la place, pas d’image cassée', async () => {
  const page = await open({}, p => p.route('**/images/trone.jpg', r => r.fulfill({ status: 403, body: '' })));
  const img = page.locator(`${carte(publie.id)} img`);
  await img.scrollIntoViewIfNeeded();
  await page.waitForFunction(s => { const i = document.querySelector(s); return i.complete && i.naturalWidth > 0; },
    `${carte(publie.id)} img`, { timeout: 5000 });
  const [src, w] = await img.evaluate(i => [i.getAttribute('src'), i.naturalWidth]);
  assert.equal(src, 'images/logo-de3x.png');
  assert.ok(w > 0);
  await page.close();
});
