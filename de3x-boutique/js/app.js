import { aVenir } from './a-venir.js';
import { formatPrice, orderLink, mergeCatalog } from './catalog.js';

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

/* ---------- Collection ---------- */
function carte(p) {
  const c = el('button', 'card');
  c.type = 'button';
  c.dataset.id = p.id;
  const boite = el('span', 'boite-image');
  const img = avecSecours(el('img'));
  img.src = p.images[0];
  img.alt = p.nom;
  img.loading = 'lazy';
  boite.append(img);
  const infos = el('span', 'card-infos');
  infos.append(el('span', 'nom', p.nom));
  if (p.produit) infos.append(el('span', 'produit', p.produit));
  infos.append(orderLink(p)
    ? el('span', 'prix', formatPrice(p.prix))
    : el('span', 'bientot', 'Bientôt disponible'));
  c.append(boite, infos);
  c.addEventListener('click', () => ouvrir(p));
  return c;
}

async function chargerCatalogue() {
  try {
    const r = await fetch('data/products.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    return Array.isArray(data.products) ? data.products : [];
  } catch {
    $('.secours').hidden = false;
    return [];
  }
}

/* ---------- Fiche article ---------- */
const fiche = $('#fiche');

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

function ouvrir(p) {
  montrer(p.images[0], p.nom);
  $('#fiche-vignettes').replaceChildren(...(p.images.length > 1 ? p.images.map((src, i) => {
    const b = el('button', 'vignette');
    b.type = 'button';
    b.setAttribute('aria-label', `Photo ${i + 1} sur ${p.images.length}`);
    const im = avecSecours(el('img'));
    im.src = src; im.alt = ''; im.loading = 'lazy';
    b.append(im);
    b.addEventListener('click', () => montrer(src, p.nom));
    return b;
  }) : []));
  $('#fiche-produit').textContent = p.produit || '';
  $('#fiche-nom').textContent = p.nom;
  $('#fiche-description').textContent = p.description;
  const lien = orderLink(p);
  $('#fiche-prix').textContent = lien ? formatPrice(p.prix) : '';
  const opts = [];
  if (lien && p.tailles?.length) opts.push(options('Tailles disponibles', p.tailles, 'tailles'));
  if (lien && p.couleurs?.length) opts.push(options('Couleurs', p.couleurs, 'couleurs'));
  $('#fiche-options').replaceChildren(...opts);
  const action = $('#fiche-action');
  if (lien) {
    const a = el('a', 'bouton commander', 'Commander sur Spreadshirt');
    a.setAttribute('href', lien);
    a.target = '_blank';
    a.rel = 'noopener';
    action.replaceChildren(a, el('p', 'note', 'Taille et couleur au choix sur la page de commande.'));
  } else {
    action.replaceChildren(el('p', 'bientot', 'Bientôt disponible'));
  }
  document.body.style.overflow = 'hidden';
  fiche.showModal();
  fiche.scrollTop = 0;
}

fiche.addEventListener('close', () => { document.body.style.overflow = ''; });
$('.fermer', fiche).addEventListener('click', () => fiche.close());
fiche.addEventListener('click', e => { if (e.target === fiche) fiche.close(); });

const synced = await chargerCatalogue();
$('#collection').replaceChildren(...mergeCatalog(synced, aVenir).map(carte));

/* ---------- En-tête opaque après la bannière ---------- */
const entete = $('.entete');
const majEntete = () => entete.classList.toggle('solide', scrollY > innerHeight * 0.6);
addEventListener('scroll', majEntete, { passive: true });
majEntete();
