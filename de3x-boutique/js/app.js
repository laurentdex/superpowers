import { aVenir } from './a-venir.js';
import { formatPrice, orderLink, mergeCatalog, categorie, CATEGORIES, phares, avecHoodie } from './catalog.js';
import { t, langue, brancherBascule } from './i18n.js';
import { creerSlider } from './slider3d.js';

const $ = (sel, root = document) => root.querySelector(sel);
// Photo indisponible (ex. design encore en vérification chez Spreadshirt) : logo DE3X à la place.
const SECOURS = 'images/logo-de3x.png';
function avecSecours(img) {
  img.addEventListener('error', () => {
    if (img.getAttribute('src') !== SECOURS) { img.src = SECOURS; img.classList.add('secours-img'); }
  });
  return img;
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const lienExterne = (href, cls, text) => {
  const a = el('a', cls, text);
  a.setAttribute('href', href);
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
};
const produitDe = p => avecHoodie((langue() === 'en' && p.produitEn) || p.produit);

/* ---------- Bannière : alternance des deux visuels du trône ---------- */
const slides = [...document.querySelectorAll('.hero .slide')];
const points = [...document.querySelectorAll('.hero .points span')];
let courant = 0;
function montrerSlide(i) {
  slides[courant].classList.remove('actif'); points[courant]?.classList.remove('actif');
  courant = i;
  slides[courant].classList.add('actif'); points[courant]?.classList.add('actif');
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  setInterval(() => montrerSlide((courant + 1) % slides.length), 6000);
}

/* ---------- Cartes : « voir » ouvre la fiche, « acheter » va sur Spreadshirt ---------- */
// Mentions des incontournables, tirées des données Spreadshirt (rien d'inventé) :
// « Oversize » si la coupe l'indique, et la ligne de grammage réelle dans la langue choisie.
function mentions(p) {
  const l = langue();
  const m = el('span', 'mentions');
  if (/oversize/i.test(`${p.produit || ''} ${p.produitEn || ''}`)) m.append(el('span', 'mention-coupe', t('mention.oversize')));
  const details = p.matiere?.[l]?.details || p.matiere?.fr?.details || [];
  const grammage = details.find(d => /\d\s*g\/m²/i.test(d));
  if (grammage) m.append(el('span', 'mention-grammage', grammage.replace(/(\d)g\/m²/i, '$1 g/m²')));
  return m.children.length ? m : null;
}

function carte(p, { avecMentions = false } = {}) {
  const c = el('div', 'card');
  c.dataset.id = p.id;
  const voir = el('button', 'voir');
  voir.type = 'button';
  voir.setAttribute('aria-label', `${t('voir.aria')} ${p.nom}`);
  const boite = el('span', 'boite-image');
  const img = avecSecours(el('img'));
  img.src = p.images[0];
  img.alt = p.nom;
  img.loading = 'lazy';
  boite.append(img);
  const infos = el('span', 'card-infos');
  infos.append(el('span', 'nom', p.nom));
  const produit = produitDe(p);
  if (produit) infos.append(el('span', 'produit', produit));
  const ms = avecMentions && mentions(p);
  if (ms) infos.append(ms);
  const lien = orderLink(p);
  infos.append(lien ? el('span', 'prix', formatPrice(p.prix, langue())) : el('span', 'bientot', t('bientot')));
  voir.append(boite, infos);
  voir.addEventListener('click', () => ouvrir(p));
  c.append(voir, lien ? lienExterne(lien, 'acheter', t('acheter')) : el('span', 'acheter acheter-vide'));
  return c;
}

async function chargerJson(url, secours) {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } catch {
    return secours;
  }
}

/* ---------- Collection en 5 catégories, avec filtre ---------- */
let filtre = 'tout';
function dessinerCollection(articles) {
  const groupes = CATEGORIES.map(cat => {
    const g = el('section', 'groupe');
    g.dataset.cat = cat.id;
    g.id = `cat-${cat.id}`;
    g.append(el('h3', 'titre-groupe', cat.titre));
    const liste = articles.filter(p => categorie(p.nom) === cat.id);
    if (liste.length) {
      const grille = el('div', 'grille');
      grille.append(...liste.map(carte));
      g.append(grille);
    } else {
      g.append(el('p', 'vide', t(cat.id === 'underground' ? 'underground.vide' : 'categorie.vide')));
    }
    return g;
  });
  $('#collection').replaceChildren(...groupes);
  appliquerFiltre(filtre);
}

function appliquerFiltre(cat) {
  filtre = cat;
  for (const b of document.querySelectorAll('.filtres [data-cat]')) b.setAttribute('aria-pressed', String(b.dataset.cat === cat));
  for (const g of document.querySelectorAll('#collection .groupe')) g.hidden = cat !== 'tout' && g.dataset.cat !== cat;
}

function dessinerFiltres() {
  const tout = el('button', 'filtre', t('filtres.tout'));
  tout.type = 'button';
  tout.dataset.cat = 'tout';
  const boutons = [tout, ...CATEGORIES.map(c => {
    const b = el('button', 'filtre', c.titre.replace('DE3X — ', ''));
    b.type = 'button';
    b.dataset.cat = c.id;
    return b;
  })];
  for (const b of boutons) b.addEventListener('click', () => appliquerFiltre(b.dataset.cat));
  $('.filtres').replaceChildren(...boutons);
}

function filtreDepuisAdresse() {
  const m = /^#cat-([a-z]+)$/.exec(location.hash);
  if (m && CATEGORIES.some(c => c.id === m[1])) {
    appliquerFiltre(m[1]);
    $('#collection-titre').scrollIntoView();
  }
}

/* ---------- Fiche article ---------- */
const fiche = $('#fiche');
let ficheCourante = null;

avecSecours($('#fiche-image'));
function montrer(src, nom) {
  const img = $('#fiche-image');
  img.classList.remove('secours-img');
  img.src = src;
  img.alt = nom;
}

function options(titre, valeurs, cls) {
  const bloc = el('div', `options ${cls}`);
  bloc.append(el('p', 'options-titre', titre));
  const liste = el('ul');
  for (const v of valeurs) liste.append(el('li', null, v));
  bloc.append(liste);
  return bloc;
}

let complements = {};
function blocMatiere(p) {
  const l = langue();
  const extra = complements[p.productTypeId]?.[l] || complements[p.productTypeId]?.fr;
  const m = p.matiere?.[l] || p.matiere?.fr;
  if (!extra && !m) return null;
  const bloc = el('div', 'matiere');
  bloc.append(el('p', 'options-titre', t('fiche.matiere')));
  if (extra) bloc.append(el('p', 'fort', extra));
  if (m?.resume) bloc.append(el('p', null, avecHoodie(m.resume)));
  if (m?.details?.length) {
    const ul = el('ul');
    for (const d of m.details) ul.append(el('li', null, avecHoodie(d)));
    bloc.append(ul);
  }
  if (m?.coupe) bloc.append(el('p', null, `${t('fiche.coupe')} ${m.coupe}`));
  return bloc;
}

function ouvrir(p) {
  ficheCourante = p;
  montrer(p.images[0], p.nom);
  $('#fiche-vignettes').replaceChildren(...(p.images.length > 1 ? p.images.map((src, i) => {
    const b = el('button', 'vignette');
    b.type = 'button';
    b.setAttribute('aria-label', t('fiche.photo', { i: i + 1, n: p.images.length }));
    const im = avecSecours(el('img'));
    im.src = src; im.alt = ''; im.loading = 'lazy';
    b.append(im);
    b.addEventListener('click', () => montrer(src, p.nom));
    return b;
  }) : []));
  $('#fiche-produit').textContent = produitDe(p);
  $('#fiche-nom').textContent = p.nom;
  $('#fiche-description').textContent = avecHoodie(p.description);
  const lien = orderLink(p);
  $('#fiche-prix').textContent = lien ? formatPrice(p.prix, langue()) : '';
  const opts = [];
  if (lien && p.tailles?.length) opts.push(options(t('fiche.tailles'), p.tailles, 'tailles'));
  if (lien && p.couleurs?.length) opts.push(options(t('fiche.couleurs'), p.couleurs, 'couleurs'));
  const matiere = blocMatiere(p);
  if (matiere) opts.push(matiere);
  $('#fiche-options').replaceChildren(...opts);
  const action = $('#fiche-action');
  if (lien) {
    action.replaceChildren(lienExterne(lien, 'bouton commander', t('fiche.commander')),
      el('p', 'note', t('fiche.note')), el('p', 'note', t('fiche.demande')));
  } else {
    action.replaceChildren(el('p', 'bientot', t('bientot')));
  }
  if (!fiche.open) {
    document.body.style.overflow = 'hidden';
    fiche.showModal();
    fiche.scrollTop = 0;
  }
}

fiche.addEventListener('close', () => { document.body.style.overflow = ''; ficheCourante = null; });
$('.fermer', fiche).addEventListener('click', () => fiche.close());
fiche.addEventListener('click', e => { if (e.target === fiche) fiche.close(); });

/* ---------- Chargement et langue ---------- */
const data = await chargerJson('data/products.json', null);
if (!Array.isArray(data?.products)) $('.secours').hidden = false;
const synced = Array.isArray(data?.products) ? data.products : [];
complements = await chargerJson('data/complements.json', {}) || {};
const articles = mergeCatalog(synced, aVenir);

const slider = creerSlider($('#phares .s3d'));
function dessiner() {
  slider.maj(phares(synced).map(p => carte(p, { avecMentions: true })));
  $('#phares').hidden = !synced.length;
  dessinerFiltres();
  dessinerCollection(articles);
  if (ficheCourante) ouvrir(ficheCourante);
}
brancherBascule(dessiner);
dessiner();
filtreDepuisAdresse();
addEventListener('hashchange', filtreDepuisAdresse);

/* ---------- En-tête opaque après la bannière ---------- */
const entete = $('.entete');
const majEntete = () => entete.classList.toggle('solide', scrollY > innerHeight * 0.6);
addEventListener('scroll', majEntete, { passive: true });
majEntete();
