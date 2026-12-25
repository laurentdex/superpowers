import { BLOCS } from './histoire-textes.js';
import { CATEGORIES, orderLink } from './catalog.js';
import { t, langue, brancherBascule } from './i18n.js';

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Photo d'un article publié correspondant au design, sinon le visuel du site.
let produits = [];
try {
  const r = await fetch('data/products.json', { cache: 'no-cache' });
  if (r.ok) produits = (await r.json()).products || [];
} catch { /* pas de catalogue : visuels du site */ }
const enBoutique = b => produits.filter(x => orderLink(x) && normalize(x.nom || '').includes(normalize(b.motcle)));
function imageDe(b) {
  const p = enBoutique(b).find(x => x.images?.[0]);
  return p ? p.images[0] : b.image;
}

function bloc(b) {
  const l = langue();
  const art = el('article', 'bloc-histoire');
  art.dataset.id = b.id;
  const fig = el('figure');
  const img = el('img');
  img.src = imageDe(b);
  img.alt = b.titre[l];
  img.loading = 'lazy';
  img.addEventListener('error', () => { if (img.getAttribute('src') !== b.image) img.src = b.image; });
  fig.append(img);
  const txt = el('div', 'texte-histoire');
  txt.append(el('h3', null, b.titre[l]), el('p', null, b[l]));
  // Lien vers la collection seulement si le design a des articles en boutique.
  if (enBoutique(b).length) {
    const a = el('a', 'voir-pieces', t('histoire.voir'));
    a.setAttribute('href', `index.html#cat-${b.cat}`);
    txt.append(a);
  }
  art.append(fig, txt);
  return art;
}

function dessiner() {
  const groupes = CATEGORIES.filter(c => BLOCS.some(b => b.cat === c.id)).map(c => {
    const g = el('section', 'groupe-histoire');
    g.dataset.cat = c.id;
    g.append(el('h2', 'titre-groupe', c.titre), ...BLOCS.filter(b => b.cat === c.id).map(bloc));
    return g;
  });
  document.getElementById('histoire').replaceChildren(...groupes);
}

brancherBascule(dessiner);
dessiner();
