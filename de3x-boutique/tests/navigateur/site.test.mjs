import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { aVenir } from '../../site/js/a-venir.js';
import { categorie } from '../../site/js/catalog.js';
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
  server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: new globalThis.URL('../../site/', import.meta.url).pathname, stdio: 'ignore' });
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

// Les 8 incontournables, dans l’ordre voulu (avec des leurres : t-shirt listé avant, nom voisin).
const HUIT = [
  'PALESTINE — Pinceau Rouge', 'PALESTINE — Lettrage Gothique Noir', 'PALESTINE — Lettrage Death Metal Cyan',
  'GAZA — Pinceau Rouge', 'IN ALLAH WE TRUST — Lettrage Noir', 'ALLAH THE GREATEST — Noir | DE3X FAITH',
  'ALHAMDOULILLAH — gothique blanc', 'CONSTANTINOPLE 1453 — Nouveau',
];
const MATIERE_HOODIE = {
  fr: { resume: 'Sweat à capuche oversize épais.', details: ['Coupe oversize', 'Grammage lourd : 400 g/m²', 'Composition : 70 % coton'], coupe: 'taille normal' },
  en: { resume: 'Oversized heavyweight hoodie.', details: ['Oversized fit', 'Heavy fabric weight: 400 g/m²'], coupe: 'true to size' },
};
const catalogueHuit = [
  art('PALESTINE — lettrage gothique'), art('ALLAH THE GREATEST — Blanc | DE3X FAITH'),
  ...HUIT.map(n => art(n, { id: art(n).id + '-tee', productTypeId: '2372', prix: 39.99 })),
  ...[...HUIT].reverse().map((n, i) => art(n, i === 0 ? {} : { matiere: MATIERE_HOODIE })),
  art('OTTOMAN EMPIRE — Épines'),
];
const openHuit = (opts = {}) => open(opts, p => p.route('**/data/products.json', r => r.fulfill({ json: { products: catalogueHuit } })));
const centre = page => page.locator('#phares .s3d-piste > .card.centre');
const nomCentre = async page => (await centre(page).locator('.nom').textContent()).trim();
const attendreCentre = (page, nom) => page.waitForFunction(n => document.querySelector('#phares .card.centre .nom')?.textContent.trim() === n, nom);

test('incontournables : slider 3D avec les 8 hoodies dans l’ordre, 54,99 € et ACHETER vers Spreadshirt', async () => {
  const page = await openHuit();
  const cartes = page.locator('#phares .s3d-piste > .card');
  assert.deepEqual(await cartes.locator('.nom').allTextContents(), HUIT);
  for (let i = 0; i < 8; i++) {
    const c = cartes.nth(i);
    assert.match(await c.locator('.prix').textContent(), /54,99\s€/u);
    const id = await c.getAttribute('data-id');
    assert.equal(id, art(HUIT[i]).id, 'sweat à capuche, pas le t-shirt');
    const a = c.locator('a.acheter');
    assert.equal(await a.getAttribute('href'), art(HUIT[i]).url);
    assert.equal(await a.getAttribute('target'), '_blank');
    assert.match(await a.getAttribute('rel'), /noopener/);
  }
  assert.equal(await page.locator('#phares h2').textContent(), 'Les incontournables');
  assert.equal(await page.locator('#phares .entete-section p').textContent(), 'Les pièces phares DE3X, prêtes à commander.');
  await page.close();
});

for (const [nom, vp] of [['ordinateur', { width: 1280, height: 860 }], ['téléphone', { width: 360, height: 780 }]]) {
  test(`slider (${nom}) : flèches en boucle, les 8 liens ACHETER au centre, pas de défilement automatique`, async () => {
    const page = await openHuit({ viewport: vp });
    assert.equal(await nomCentre(page), HUIT[0]);
    await page.waitForTimeout(1500);
    assert.equal(await nomCentre(page), HUIT[0], 'défilement automatique');
    for (let i = 1; i <= 8; i++) {
      await page.locator('#phares .s3d-suiv').click();
      await attendreCentre(page, HUIT[i % 8]);
      const a = centre(page).locator('a.acheter');
      assert.equal(await a.getAttribute('href'), art(HUIT[i % 8]).url);
      assert.ok(await a.isVisible());
    }
    await page.locator('#phares .s3d-prec').click();
    await attendreCentre(page, HUIT[7]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= vp.width, 'défilement horizontal');
    // Voisines visibles en partie, plus petites, derrière la carte centrale.
    await page.waitForTimeout(900); // fin de l’animation
    const c = await centre(page).boundingBox();
    const voisine = page.locator('#phares .s3d-piste > .card[data-pos="1"]');
    const v = await voisine.boundingBox();
    assert.ok(v.x > c.x && v.x < c.x + c.width + 40 && v.x < vp.width, 'voisine visible en partie');
    assert.ok(v.height < c.height, 'voisine plus petite');
    assert.ok(Number(await voisine.evaluate(e => getComputedStyle(e).zIndex)) < Number(await centre(page).evaluate(e => getComputedStyle(e).zIndex)));
    await page.close();
  });
}

test('slider : clavier, glisser à la souris, clic sur une voisine, clic photo = fiche produit', async () => {
  const page = await openHuit({ viewport: { width: 1280, height: 860 } });
  await page.locator('#phares .s3d').focus();
  await page.keyboard.press('ArrowRight');
  await attendreCentre(page, HUIT[1]);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await attendreCentre(page, HUIT[7]);
  await page.keyboard.press('ArrowRight');
  await attendreCentre(page, HUIT[0]);
  // Glisser vers la gauche = pièce suivante, sans ouvrir la fiche ni suivre un lien.
  await centre(page).scrollIntoViewIfNeeded();
  const b = await centre(page).boundingBox();
  const y = b.y + b.height * 0.35;
  await page.mouse.move(b.x + b.width * 0.7, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(b.x + b.width * 0.7 - i * 22, y);
  await page.mouse.up();
  await attendreCentre(page, HUIT[1]);
  assert.equal(await page.evaluate(() => document.getElementById('fiche').open), false, 'glisser a ouvert la fiche');
  assert.equal(page.url().startsWith('http://localhost'), true);
  // Clic sur une voisine : elle vient au centre.
  await page.waitForTimeout(900);
  const vb = await page.locator('#phares .s3d-piste > .card[data-pos="1"]').boundingBox();
  await page.mouse.click(vb.x + vb.width - 25, vb.y + vb.height / 2);
  await attendreCentre(page, HUIT[2]);
  assert.equal(await page.evaluate(() => document.getElementById('fiche').open), false);
  // Clic sur la photo centrale : la fiche produit actuelle s’ouvre.
  await centre(page).locator('.boite-image').click();
  await page.waitForFunction(() => document.getElementById('fiche').open);
  assert.equal((await page.locator('#fiche-nom').textContent()).trim(), HUIT[2]);
  await page.close();
});

test('slider : indicateurs 28 × 3 px (actif rouge), libellés FR/EN, glisser vertical laissé à la page', async () => {
  const page = await openHuit();
  const traits = page.locator('#phares .s3d-traits button');
  assert.equal(await traits.count(), 8);
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#phares .s3d-traits button span')).backgroundColor === 'rgb(215, 38, 30)');
  const t = await traits.nth(0).locator('span').evaluate(e => { const s = getComputedStyle(e); return [s.width, s.height]; });
  assert.deepEqual(t, ['28px', '3px']);
  assert.notEqual(await traits.nth(1).locator('span').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(215, 38, 30)');
  await traits.nth(4).click();
  await attendreCentre(page, HUIT[4]);
  assert.equal(await traits.nth(4).getAttribute('aria-current'), 'true');
  assert.equal(await page.locator('#phares .s3d-scene').evaluate(e => getComputedStyle(e).touchAction), 'pan-y');
  assert.equal(await page.locator('#phares .s3d-suiv').getAttribute('aria-label'), 'Pièce suivante');
  assert.match(await page.locator('#phares .s3d-statut').textContent(), /5 sur 8/);
  await page.click('.langues [data-lang="en"]');
  assert.equal(await page.locator('#phares .s3d-suiv').getAttribute('aria-label'), 'Next piece');
  assert.equal(await page.locator('#phares .s3d-prec').getAttribute('aria-label'), 'Previous piece');
  assert.match(await page.locator('#phares .s3d-statut').textContent(), /5 of 8/);
  assert.equal(await nomCentre(page), HUIT[4], 'la langue ne doit pas changer la pièce centrale');
  assert.match(await centre(page).locator('a.acheter').innerText(), /buy/i);
  await page.close();
});

test('slider : mentions OVERSIZE et grammage réel (FR/EN)', async () => {
  const page = await openHuit();
  const m = centre(page).locator('.mentions');
  assert.deepEqual(await m.locator('span').allTextContents(), ['Oversize', 'Grammage lourd : 400 g/m²']);
  // Sans donnée de grammage (dernière pièce du jeu de test) : seulement OVERSIZE, rien d’inventé.
  const derniere = page.locator('#phares .s3d-piste > .card').nth(7);
  assert.deepEqual(await derniere.locator('.mentions span').allTextContents(), ['Oversize']);
  await page.click('.langues [data-lang="en"]');
  assert.deepEqual(await centre(page).locator('.mentions span').allTextContents(), ['Oversize', 'Heavyweight: 400 g/m²']);
  await page.close();
});

test('slider : photo du hoodie entière (capuche non coupée), fond assorti', async () => {
  const page = await openHuit({ viewport: { width: 360, height: 780 } });
  await page.waitForTimeout(900);
  const r = await centre(page).locator('.boite-image').evaluate(b => {
    const i = b.querySelector('img').getBoundingClientRect(), c = b.getBoundingClientRect();
    return { haut: i.top - c.top, bas: c.bottom - i.bottom, fond: getComputedStyle(b).backgroundColor };
  });
  assert.ok(r.haut >= 4, `capuche coupée (marge haute ${r.haut})`);
  assert.ok(r.bas >= 0, `bas coupé (${r.bas})`);
  assert.equal(r.fond, 'rgb(47, 47, 47)', 'même gris que le fond des photos Spreadshirt (2f2f2f)');
  await page.close();
});

test('slider : mouvement réduit respecté, seule la carte centrale est atteignable au clavier', async () => {
  const page = await openHuit({ reducedMotion: 'reduce' });
  assert.equal(await centre(page).evaluate(e => getComputedStyle(e).transitionDuration.split(',').every(d => parseFloat(d) === 0)), true);
  const focusables = await page.locator('#phares .s3d-piste > .card:not(.centre) :is(a,button)').evaluateAll(es => es.filter(e => e.tabIndex >= 0).length);
  assert.equal(focusables, 0);
  assert.ok(await centre(page).locator('a.acheter').evaluate(e => e.tabIndex >= 0));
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

test('bouton EN : site en anglais, STREET TALK conservé, choix mémorisé', async () => {
  const page = await open();
  assert.equal(await page.locator('.langues [data-lang="fr"]').getAttribute('aria-pressed'), 'true');
  await page.click('.langues [data-lang="en"]');
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.equal((await page.locator('#phares h2').textContent()).trim(), 'The essentials');
  assert.equal((await page.locator('.hero h1').textContent()).trim(), 'STREET TALK');
  assert.doesNotMatch(await page.locator('body').innerText(), /LA RUE PARLE/i);
  assert.match(await page.locator('#phares .card.centre .prix').innerText(), /€54\.99/);
  assert.match(await page.locator('#phares .card.centre a.acheter').innerText(), /buy/i);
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
    for (const grille of ['#collection .grille']) {
      const xs = await page.locator(`${grille} > .card`).evaluateAll(cs => cs.slice(0, 4).map(c => Math.round(c.getBoundingClientRect().left)));
      assert.equal(new Set(xs).size, 2, `${grille} : 2 colonnes (${xs})`);
    }
    for (const sel of ['#phares .card.centre .acheter', '#phares .card.centre .prix', '#phares .card.centre .nom', '#collection .card .acheter']) {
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

for (const [nom, vp] of [['ordinateur', { width: 1366, height: 700 }], ['petit téléphone', { width: 320, height: 568 }], ['téléphone', { width: 393, height: 750 }]]) {
  test(`confiance (${nom}) : note et garanties visibles dès l’arrivée, sans chevauchement`, async () => {
    const page = await open({ viewport: vp });
    for (const lang of ['fr', 'en']) {
      await page.click(`.langues [data-lang="${lang}"]`);
      const b = await page.locator('.gages').boundingBox();
      assert.ok(b.y > 0 && b.y + b.height <= vp.height + 1, `barre hors écran (${b.y + b.height})`);
      const bouton = await page.locator('.hero .bouton').boundingBox();
      assert.ok(bouton.y + bouton.height <= b.y, 'le bouton chevauche la barre');
      const logo = await page.locator('.logo-hero').boundingBox() ?? await page.locator('.hero h1').boundingBox();
      const entete = await page.locator('.entete').boundingBox();
      assert.ok(logo.y >= entete.y + entete.height, 'la bannière passe sous l’en-tête');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= vp.width, 'défilement horizontal');
      assert.match(await page.locator('.gages-note').innerText(), /Spreadshirt/);
    }
    await page.close();
  });
}

test('confiance : barres fidèles aux pourcentages, avis attribués à Spreadshirt, liens officiels', async () => {
  const page = await open();
  const ps = await page.locator('.repartition li').evaluateAll(ls => ls.map(l => {
    const j = l.querySelector('.jauge');
    return [parseInt(l.querySelector('b').textContent, 10), Math.round(100 * j.firstElementChild.getBoundingClientRect().width / j.getBoundingClientRect().width)];
  }));
  assert.deepEqual(ps.map(p => p[0]), [66, 17, 7, 4, 6]);
  for (const [txt, barre] of ps) assert.equal(barre, txt);
  assert.match(await page.locator('#confiance').innerText(), /et non DE3X WEAR/);
  for (const a of await page.locator('#confiance a').all()) {
    assert.match(await a.getAttribute('href'), /^https:\/\/(fr\.trustpilot|help\.spreadshirt)\.com\//);
    assert.match(await a.getAttribute('rel'), /noopener/);
  }
  await page.close();
});

test('confiance : avis Trustpilot présentés comme des atouts, taille rassurante (échange gratuit), FR/EN', async () => {
  const page = await open();
  const r = page.locator('#confiance .avis-resume');
  assert.equal((await r.locator('h3').textContent()).trim(), 'Pourquoi les clients sont conquis');
  assert.deepEqual((await r.locator('li strong').allTextContents()).map(s => s.trim()),
    ['Une qualité remarquable', 'Ce que vous voyez, vous le recevez', 'Simple et rapide', 'Votre taille, sans risque']);
  const txt = (await r.locator('li').allTextContents()).join(' ');
  assert.doesNotMatch(txt, /emballage|léger|à savoir|taillent grand/i);
  assert.match(txt, /guide des tailles/);
  assert.match(txt, /échange est gratuit/);
  assert.match(await r.locator('.petit').textContent(), /1 955 avis récents sur Spreadshirt France/);
  await page.click('.langues [data-lang="en"]');
  assert.equal((await r.locator('h3').textContent()).trim(), 'Why customers love it');
  assert.match((await r.locator('li').allTextContents()).join(' '), /exchange is free/);
  await page.close();
});

test('fiche produit : « échange de taille gratuit » près des tailles, lien Spreadshirt, FR/EN, absent si non commandable', async () => {
  const page = await open();
  await page.click(carte(publie.id));
  const e = page.locator('#fiche .echange-taille');
  assert.match(await e.innerText(), /Doute sur la taille \? Échange gratuit chez Spreadshirt, selon leurs conditions\./);
  const a = e.locator('a');
  assert.equal(await a.getAttribute('href'), 'https://help.spreadshirt.com/hc/fr/articles/207165559-%C3%89changes-et-retours');
  assert.equal(await a.getAttribute('target'), '_blank');
  assert.match(await a.getAttribute('rel'), /noopener/);
  // Juste après la liste des tailles.
  assert.equal(await page.evaluate(() => document.querySelector('#fiche .echange-taille').previousElementSibling.textContent.includes('Tailles')), true);
  await page.click('#fiche .fermer');
  await page.click('.langues [data-lang="en"]');
  await page.click(carte(publie.id));
  assert.match(await e.innerText(), /Unsure about the size\? Free exchange with Spreadshirt, subject to their terms\./);
  await page.click('#fiche .fermer');
  await page.click(carte(soon.id));
  assert.equal(await page.locator('#fiche .echange-taille').count(), 0);
  await page.close();
});

const catalogueLong = [
  ...Array.from({ length: 29 }, (_, i) => art(`GAZA — Modèle ${i + 1}`)),
  ...Array.from({ length: 10 }, (_, i) => art(`Alhamdoulillah — Modèle ${i + 1}`)),
  ...Array.from({ length: 14 }, (_, i) => art(`OTTOMAN EMPIRE — Modèle ${i + 1}`)),
];
for (const [nom, vp] of [['ordinateur', { width: 1280, height: 860 }], ['téléphone', { width: 360, height: 780 }]]) {
  test(`pages (${nom}) : 12 articles maximum, numéros, suivant et précédent, tous les articles atteignables`, async () => {
    const page = await open({ viewport: vp, reducedMotion: 'reduce' }, p => p.route('**/data/products.json', r => r.fulfill({ json: { products: catalogueLong } })));
    const ids = () => page.locator('#collection .card').evaluateAll(cs => cs.map(c => c.dataset.id));
    const courante = () => page.locator('.page-numero[aria-current="page"]').textContent();
    assert.equal(await page.locator('.page-numero').count(), 5);
    assert.equal(await page.locator('.page-prec').isDisabled(), true);
    assert.equal(await page.locator('.page-suiv').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(215, 38, 30)');
    const vus = [];
    for (let n = 1; n <= 5; n++) {
      assert.equal(await courante(), String(n));
      const l = await ids();
      assert.ok(l.length > 0 && l.length <= 12);
      vus.push(...l);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= vp.width, 'défilement horizontal');
      if (n < 5) await page.click('.page-suiv');
    }
    assert.equal(new Set(vus).size, catalogueLong.length + aVenir.length);
    assert.equal(vus.length, new Set(vus).size, 'article en double');
    assert.equal(await page.locator('.page-suiv').isDisabled(), true);
    await page.click('.page-prec');
    assert.equal(await courante(), '4');
    await page.locator('.page-numero').nth(1).click();
    assert.equal(await courante(), '2');
    // On revient au début de la collection, sous l’en-tête ; la langue garde la page.
    await page.waitForFunction(() => { const y = document.querySelector('#collection-titre').getBoundingClientRect().top; return y >= document.querySelector('.entete').getBoundingClientRect().bottom - 2 && y < 200; });
    await page.click('.langues [data-lang="en"]');
    assert.equal(await courante(), '2');
    assert.match(await page.locator('.page-suiv').innerText(), /next/i);
    // Un filtre repart de la page 1 ; une seule page = pas de numéros.
    await page.click('.filtres [data-cat="faith"]');
    assert.equal((await ids()).length, 10);
    assert.equal(await page.locator('.pages').isVisible(), false);
    await page.click('.filtres [data-cat="heritage"]');
    assert.equal(await courante(), '1');
    assert.equal(await page.locator('.page-numero').count(), 2);
    await page.close();
  });
}

test('les modèles viennent juste après la collection', async () => {
  const page = await open();
  assert.equal(await page.evaluate(() => document.querySelector('main.collection').nextElementSibling.id), 'modeles');
  await page.close();
});

const tissu = (g, texte = 'Tissu') => ({ fr: { details: [`${texte} : ${g} g/m²`] }, en: { details: [`Fabric: ${g}g/m²`] } });
const catalogueMentions = [
  art('GAZA — Hoodie', { matiere: tissu(400, 'Grammage lourd') }),
  art('GAZA — Hoodie léger', { matiere: tissu(280) }),
  art('GAZA — Hoodie droit', { produit: 'Sweat à capuche', produitEn: 'Hoodie', matiere: tissu(400) }),
  art('GAZA — Tee oversize', { produit: 'T-shirt Premium bio oversize Unisexe', produitEn: 'Oversized T-Shirt', matiere: tissu(240) }),
  art('GAZA — Tee droit', { produit: 'T-shirt Premium bio Homme', produitEn: 'Organic T-Shirt', matiere: tissu(200) }),
  art('GAZA — Tee léger', { produit: 'T-shirt CRAFTER', produitEn: 'T-Shirt', matiere: tissu(155) }),
  art('GAZA — Tee 180', { produit: 'T-shirt', produitEn: 'T-Shirt', matiere: tissu(180) }),
  art('GAZA — Bonnet', { produit: 'Bonnet en jersey', produitEn: 'Jersey Beanie', matiere: tissu(200) }),
];
for (const largeur of [320, 360, 393, 1280]) {
  test(`collection ${largeur}px : mentions selon coupe et grammage, entourées de rouge, dans la carte`, async () => {
    const page = await open({ viewport: { width: largeur, height: 800 } }, p => p.route('**/data/products.json', r => r.fulfill({ json: { products: catalogueMentions } })));
    const lire = nom => page.locator(`${carte(art(nom).id)} .mentions span`).allTextContents();
    assert.deepEqual(await lire('GAZA — Hoodie'), ['Oversize', 'Grammage lourd : 400 g/m²']);
    assert.deepEqual(await lire('GAZA — Tee oversize'), ['Oversize', 'Grammage : 240 g/m²']);
    assert.deepEqual(await lire('GAZA — Tee droit'), ['Grammage : 200 g/m²']);
    for (const n of ['Hoodie léger', 'Hoodie droit', 'Tee léger', 'Tee 180', 'Bonnet']) assert.deepEqual(await lire(`GAZA — ${n}`), [], n);
    for (const lang of ['fr', 'en']) {
      await page.click(`.langues [data-lang="${lang}"]`);
      const defauts = await page.locator('#collection .mentions span').evaluateAll(es => es.filter(e => {
        const r = e.getBoundingClientRect(), c = e.closest('.card').getBoundingClientRect();
        return r.right > c.right - 4 || getComputedStyle(e).borderTopColor !== 'rgb(215, 38, 30)';
      }).map(e => e.textContent));
      assert.deepEqual(defauts, []);
    }
    assert.deepEqual(await page.locator(`${carte(art('GAZA — Hoodie').id)} .mentions span`).allTextContents(), ['Oversize', 'Heavyweight: 400 g/m²']);
    assert.equal(await page.locator('#phares .mention-grammage').first().evaluate(e => getComputedStyle(e).borderTopColor), 'rgb(215, 38, 30)');
    await page.close();
  });
}
