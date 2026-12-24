import { aVenir } from './a-venir.js';
import { formatPrice, orderLink, mergeCatalog, categorie, CATEGORIES, phares, avecHoodie } from './catalog.js';
import { t, langue, brancherBascule } from './i18n.js';
import { creerSlider } from './slider3d.js';
import { creerPanier, imageCouleur, nomCouleur, compteur } from './panier.js';

const $ = (sel, root = document) => root.querySelector(sel);
// Photo indisponible (ex. design encore en vérification chez Spreadshirt) : logo DE3X à la place.
const SECOURS = 'images/logo-de3x.png';
function avecSecours(img) {
  img.addEventListener('error', () => {
    const defaut = img.dataset.defaut;
    if (defaut && img.getAttribute('src') !== defaut) { img.src = defaut; return; }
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
const ECHANGES = 'https://help.spreadshirt.com/hc/fr/articles/207165559-%C3%89changes-et-retours';
// Article commandable via le panier DE3X (données Spreadshirt complètes).
const avecPanier = p => Boolean(orderLink(p) && p.sellableId && p.variantes?.length);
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
// Mentions entourées de rouge, tirées des données Spreadshirt (rien d'inventé) :
// - t-shirts : grammage au-dessus de 180 g/m², et « Oversize » si la coupe l'est ;
// - sweats et hoodies : « Oversize » + « Grammage lourd », seulement si oversize ET 400 g/m² ou plus.
// Dans le carrousel, « Oversize » reste affiché même si le grammage n'est pas connu.
function mentions(p, carrousel) {
  const l = langue();
  const type = `${p.produit || ''} ${p.produitEn || ''}`;
  const oversize = /oversize/i.test(type);
  const ligne = (p.matiere?.[l]?.details || p.matiere?.fr?.details || []).find(d => /\d\s*g\/m²/i.test(d));
  const g = Number(/(\d+)\s*g\/m²/i.exec(ligne || '')?.[1] || 0);
  const m = el('span', 'mentions');
  const ajouter = (cls, texte) => m.append(el('span', cls, texte));
  if (/t-?shirt/i.test(type)) {
    if (oversize) ajouter('mention-coupe', t('mention.oversize'));
    if (g > 180) ajouter('mention-grammage', t('mention.grammage', { g }));
  } else {
    const lourd = oversize && g >= 400;
    if (lourd || (carrousel && oversize)) ajouter('mention-coupe', t('mention.oversize'));
    if (lourd) ajouter('mention-grammage', t('mention.lourd', { g }));
  }
  return m.children.length ? m : null;
}

function carte(p, { carrousel = false } = {}) {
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
  const ms = mentions(p, carrousel);
  if (ms) infos.append(ms);
  const lien = orderLink(p);
  infos.append(lien ? el('span', 'prix', formatPrice(p.prix, langue())) : el('span', 'bientot', t('bientot')));
  voir.append(boite, infos);
  voir.addEventListener('click', () => ouvrir(p));
  let acheter;
  if (avecPanier(p)) {
    // ACHETER ouvre la fiche : couleur, taille et quantité se choisissent sur DE3X WEAR.
    acheter = el('button', 'acheter', t('acheter'));
    acheter.type = 'button';
    acheter.addEventListener('click', () => ouvrir(p));
  } else {
    acheter = lien ? lienExterne(lien, 'acheter', t('acheter')) : el('span', 'acheter acheter-vide');
  }
  c.append(voir, acheter);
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

/* ---------- Collection en 5 catégories, avec filtre et pages ---------- */
const PAR_PAGE = 12;
let filtre = 'tout';
let page = 1;
function dessinerCollection() {
  // Articles rangés par catégorie, puis découpés en pages de 12.
  const cats = CATEGORIES.filter(c => filtre === 'tout' || c.id === filtre);
  const ranges = cats.flatMap(c => articles.filter(p => categorie(p.nom) === c.id));
  const total = Math.max(1, Math.ceil(ranges.length / PAR_PAGE));
  page = Math.min(page, total);
  const visibles = ranges.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const groupes = [];
  for (const cat of cats) {
    const liste = visibles.filter(p => categorie(p.nom) === cat.id);
    // Catégorie encore vide : annoncée une seule fois, sur la dernière page.
    const vide = page === total && !ranges.some(p => categorie(p.nom) === cat.id);
    if (!liste.length && !vide) continue;
    const g = el('section', 'groupe');
    g.dataset.cat = cat.id;
    g.id = `cat-${cat.id}`;
    g.append(el('h3', 'titre-groupe', cat.titre));
    if (liste.length) {
      const grille = el('div', 'grille');
      grille.append(...liste.map(p => carte(p)));
      g.append(grille);
    } else {
      g.append(el('p', 'vide', t(cat.id === 'underground' ? 'underground.vide' : 'categorie.vide')));
    }
    groupes.push(g);
  }
  $('#collection').replaceChildren(...groupes);
  dessinerPages(total, ranges.length);
}

function dessinerPages(total, nombre) {
  const nav = $('.pages');
  nav.hidden = total < 2;
  const bouton = (cls, texte, cible) => {
    const b = el('button', cls, texte);
    b.type = 'button';
    b.disabled = cible < 1 || cible > total;
    b.addEventListener('click', () => allerPage(cible));
    return b;
  };
  const numeros = el('div', 'pages-numeros');
  for (let n = 1; n <= total; n++) {
    const b = bouton('page-numero', String(n), n);
    b.setAttribute('aria-label', t('pages.aller', { n }));
    if (n === page) b.setAttribute('aria-current', 'page');
    numeros.append(b);
  }
  nav.replaceChildren(bouton('bouton page-prec', t('pages.prec'), page - 1), numeros,
    bouton('bouton page-suiv', t('pages.suiv'), page + 1),
    el('p', 'pages-statut', t('pages.statut', { n: page, total, nombre })));
}

// Nouvelle page : on remonte au début de la collection.
function allerPage(n) {
  page = n;
  dessinerCollection();
  const titre = $('#collection-titre');
  titre.focus({ preventScroll: true });
  titre.scrollIntoView();
}

function appliquerFiltre(cat) {
  filtre = cat;
  page = 1;
  marquerFiltre();
  dessinerCollection();
}
function marquerFiltre() {
  for (const b of document.querySelectorAll('.filtres [data-cat]')) b.setAttribute('aria-pressed', String(b.dataset.cat === filtre));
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
  marquerFiltre();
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
function montrer(src, nom, defaut = src) {
  const img = $('#fiche-image');
  img.classList.remove('secours-img');
  img.dataset.defaut = defaut;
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

// Choix couleur, taille, quantité et bouton « Ajouter au panier » (articles avec panier).
function choixPanier(p) {
  const depart = new URL(p.url).searchParams.get('appearance');
  const choix = { couleur: (p.variantes.find(v => v.id === depart) || p.variantes[0]).id, taille: null, quantite: 1 };
  const blocCouleur = el('div', 'options choix-couleur');
  const blocTaille = el('div', 'options choix-taille');
  const ajouterB = el('button', 'bouton ajouter-panier', t('fiche.ajouter'));
  ajouterB.type = 'button';
  const aide = el('p', 'note aide-taille', t('fiche.choisir'));
  const boutons = (valeurs, actif, onClick) => {
    const ul = el('ul', 'choix');
    for (const [id, texte] of valeurs) {
      const li = el('li');
      const b = el('button', null, texte);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === actif));
      b.addEventListener('click', () => onClick(id));
      li.append(b);
      ul.append(li);
    }
    return ul;
  };
  const majPhotos = () => {
    montrer(imageCouleur(p.images[0], choix.couleur), p.nom, p.images[0]);
    document.querySelectorAll('#fiche-vignettes img').forEach((im, i) => {
      im.dataset.defaut = p.images[i];
      im.src = imageCouleur(p.images[i], choix.couleur);
    });
  };
  const dessinerChoix = () => {
    const v = p.variantes.find(x => x.id === choix.couleur);
    if (!v.tailles.some(x => x.id === choix.taille)) choix.taille = null;
    blocCouleur.replaceChildren(el('p', 'options-titre', `${t('fiche.couleur')} : ${nomCouleur(v)}`),
      boutons(p.variantes.map(x => [x.id, nomCouleur(x)]), choix.couleur, id => { choix.couleur = id; dessinerChoix(); majPhotos(); }));
    blocTaille.replaceChildren(el('p', 'options-titre', t('fiche.taille')),
      boutons(v.tailles.map(x => [x.id, x.nom]), choix.taille, id => { choix.taille = id; dessinerChoix(); }));
    ajouterB.disabled = !choix.taille;
    aide.hidden = Boolean(choix.taille);
  };
  const blocQuantite = el('div', 'options quantite');
  blocQuantite.append(el('p', 'options-titre', t('quantite')), compteur(1, q => { choix.quantite = q; }));
  ajouterB.addEventListener('click', () => {
    if (!choix.taille) return;
    fiche.close();
    panier.ajouter(p, choix.couleur, choix.taille, choix.quantite);
  });
  dessinerChoix();
  return { blocCouleur, blocTaille, blocQuantite, ajouterB, aide, majPhotos };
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
    b.addEventListener('click', () => montrer(im.getAttribute('src'), p.nom, src)); // vignette dans la couleur choisie
    return b;
  }) : []));
  $('#fiche-produit').textContent = produitDe(p);
  $('#fiche-nom').textContent = p.nom;
  $('#fiche-description').textContent = avecHoodie(p.description);
  const lien = orderLink(p);
  $('#fiche-prix').textContent = lien ? formatPrice(p.prix, langue()) : '';
  const opts = [];
  const cp = avecPanier(p) ? choixPanier(p) : null;
  if (cp) opts.push(cp.blocCouleur, cp.blocTaille);
  else if (lien && p.tailles?.length) opts.push(options(t('fiche.tailles'), p.tailles, 'tailles'));
  if (lien) {
    // Rassurer au moment du choix de la taille (les avis disent que Spreadshirt taille souvent grand).
    const echange = el('p', 'echange-taille', `${t('fiche.echange')} `);
    echange.append(lienExterne(ECHANGES, null, t('fiche.echange.lien')));
    opts.push(echange);
  }
  if (cp) opts.push(cp.blocQuantite);
  else if (lien && p.couleurs?.length) opts.push(options(t('fiche.couleurs'), p.couleurs, 'couleurs'));
  const matiere = blocMatiere(p);
  if (matiere && !cp) opts.push(matiere); // avec panier : sous le bouton d'ajout
  $('#fiche-options').replaceChildren(...opts);
  const action = $('#fiche-action');
  if (cp) {
    action.replaceChildren(cp.ajouterB, cp.aide, el('p', 'note', t('fiche.demande')), ...(matiere ? [matiere] : []));
    cp.majPhotos();
  } else if (lien) {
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

const panier = creerPanier({ avecSecours, lienExterne, orderLink });
panier.definirArticles(synced);
const slider = creerSlider($('#phares .s3d'));
function dessiner() {
  slider.maj(phares(synced).map(p => carte(p, { carrousel: true })));
  $('#phares').hidden = !synced.length;
  dessinerFiltres();
  dessinerCollection();
  if (ficheCourante) ouvrir(ficheCourante);
  panier.dessiner();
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
