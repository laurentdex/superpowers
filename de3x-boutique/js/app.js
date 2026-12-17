import { products } from './products.js';
import { formatPrice, orderLink } from './catalog.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

function carte(p) {
  const c = el('button', 'card');
  c.type = 'button';
  c.dataset.id = p.id;
  const boite = el('div', 'boite-image');
  const img = el('img');
  img.src = p.images[0];
  img.alt = p.nom;
  img.loading = 'lazy';
  boite.append(img);
  c.append(boite, el('span', 'nom', p.nom));
  c.append(orderLink(p)
    ? el('span', 'prix', formatPrice(p.prix))
    : el('span', 'bientot', 'Bientôt disponible'));
  c.addEventListener('click', () => ouvrir(p));
  return c;
}

const fiche = $('#fiche');

function montrer(src, nom) {
  const img = $('#fiche-image');
  img.src = src;
  img.alt = nom;
}

function ouvrir(p) {
  montrer(p.images[0], p.nom);
  const vignettes = $('#fiche-vignettes');
  vignettes.replaceChildren(...(p.images.length > 1 ? p.images.map(src => {
    const b = el('button', 'vignette');
    b.type = 'button';
    b.setAttribute('aria-label', `Voir une autre photo de ${p.nom}`);
    const i = el('img');
    i.src = src; i.alt = ''; i.loading = 'lazy';
    b.append(i);
    b.addEventListener('click', () => montrer(src, p.nom));
    return b;
  }) : []));
  $('#fiche-nom').textContent = p.nom;
  $('#fiche-description').textContent = p.description;
  const lien = orderLink(p);
  $('#fiche-prix').textContent = lien ? formatPrice(p.prix) : '';
  const action = $('#fiche-action');
  if (lien) {
    const a = el('a', 'bouton commander', 'Commander sur Spreadshirt');
    a.setAttribute('href', lien);
    a.target = '_blank';
    a.rel = 'noopener';
    action.replaceChildren(a);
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

$('#collection').replaceChildren(...products.map(carte));
