// Panier DE3X : affichage et échanges avec /api/panier (qui crée le vrai panier Spreadshirt).
// Les prix, frais de port et le lien de paiement affichés sont ceux renvoyés par Spreadshirt.
import { lire, ecrire, ajouter, changerQuantite, retirer, nombre, cleDe, MAX_QUANTITE } from './panier-etat.js';
import { t, langue } from './i18n.js';
import { formatPrice } from './catalog.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// Photo Spreadshirt de l'article dans une autre couleur (même image, autre « appearance »).
export function imageCouleur(src, couleur) {
  if (!/spreadshirtmedia\.net/.test(src || '') || !couleur) return src;
  return src.replace(/appearanceId=\d+/, `appearanceId=${couleur}`).replace(/(\/T\d+A)\d+(P)/, `$1${couleur}$2`);
}
export const nomCouleur = v => (langue() === 'en' && v?.nomEn) || v?.nom || '';

// Compteur − n + (1 à 10), réutilisé dans la fiche et dans le panier.
export function compteur(valeur, onChange) {
  const bloc = el('div', 'compteur');
  const moins = el('button', 'moins', '−');
  const plus = el('button', 'plus', '+');
  const sortie = el('output', null, String(valeur));
  for (const [b, cle] of [[moins, 'quantite.moins'], [plus, 'quantite.plus']]) { b.type = 'button'; b.setAttribute('aria-label', t(cle)); }
  sortie.setAttribute('aria-label', t('quantite'));
  const maj = v => {
    valeur = v;
    sortie.textContent = String(v);
    moins.disabled = v <= 1;
    plus.disabled = v >= MAX_QUANTITE;
  };
  moins.addEventListener('click', () => { if (valeur > 1) { maj(valeur - 1); onChange(valeur); } });
  plus.addEventListener('click', () => { if (valeur < MAX_QUANTITE) { maj(valeur + 1); onChange(valeur); } });
  maj(valeur);
  bloc.append(moins, sortie, plus);
  return bloc;
}

export function creerPanier({ avecSecours, lienExterne, orderLink }) {
  const dialog = $('#panier');
  const icone = $('.nav-panier');
  let etat = lire(localStorage);
  let articles = new Map();
  let resultat = null;
  let enCours = false;
  let erreur = false;
  let numero = 0;

  const enregistrer = () => ecrire(localStorage, etat);
  const varianteDe = (p, couleur) => p?.variantes?.find(v => v.id === couleur);

  async function synchroniser() {
    const n = ++numero;
    erreur = false;
    if (!etat.lignes.length) {
      resultat = null; enCours = false; etat.basketId = null; enregistrer(); dessiner();
      return;
    }
    enCours = true;
    dessiner();
    try {
      const r = await fetch('/api/panier', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ basketId: etat.basketId,
          lignes: etat.lignes.map(({ sellableId, couleur, taille, quantite }) => ({ sellableId, couleur, taille, quantite })) }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      if (n !== numero) return; // une demande plus récente est partie entre-temps
      resultat = j;
      etat.basketId = j.basketId || null;
      enregistrer();
    } catch {
      if (n !== numero) return;
      resultat = null;
      erreur = true;
    }
    enCours = false;
    dessiner();
  }

  function modifier(nouvel) {
    etat = nouvel;
    enregistrer();
    synchroniser();
  }

  function ligneDom(l) {
    const p = articles.get(l.id);
    if (!p) return null;
    const v = varianteDe(p, l.couleur);
    const taille = v?.tailles.find(x => x.id === l.taille);
    const li = el('li', 'panier-ligne');
    const img = avecSecours(el('img'));
    img.src = imageCouleur(p.images[0], l.couleur);
    img.dataset.defaut = p.images[0];
    img.alt = '';
    img.loading = 'lazy';
    const infos = el('div', 'panier-infos');
    infos.append(el('p', 'panier-nom', p.nom),
      el('p', 'panier-detail', t('panier.ligne', { couleur: nomCouleur(v), taille: taille?.nom || '' })));
    const r = resultat?.lignes?.find(x => cleDe(x) === cleDe(l));
    const prix = el('p', 'panier-prix', r && !enCours ? formatPrice(r.prix * l.quantite, langue()) : '…');
    const cle = cleDe(l);
    const q = compteur(l.quantite, v2 => modifier(changerQuantite(etat, cle, v2)));
    const retirerB = el('button', 'retirer', '×');
    retirerB.type = 'button';
    retirerB.setAttribute('aria-label', t('panier.retirer', { nom: p.nom }));
    retirerB.addEventListener('click', () => modifier(retirer(etat, cle)));
    infos.append(q);
    li.append(img, infos, el('div', 'panier-droite'));
    li.lastChild.append(retirerB, prix);
    return li;
  }

  function dessiner() {
    const n = nombre(etat);
    const pastille = $('.pastille', icone);
    pastille.hidden = n === 0;
    pastille.textContent = String(n);
    icone.setAttribute('aria-label', t('panier.ouvrir', { n }));

    $('.panier-vide', dialog).hidden = etat.lignes.length > 0;
    $('.panier-lignes', dialog).replaceChildren(...etat.lignes.map(ligneDom).filter(Boolean));
    const ok = resultat && !erreur;
    $('.sous-total', dialog).textContent = ok ? formatPrice(resultat.sousTotal, langue()) : '—';
    $('.port', dialog).textContent = ok ? formatPrice(resultat.port, langue()) : '—';
    $('.total', dialog).textContent = ok ? formatPrice(resultat.total, langue()) : '—';
    $('.panier-statut', dialog).textContent = enCours ? t('panier.maj') : '';

    const payer = $('.payer', dialog);
    const lien = !enCours && ok && etat.lignes.length ? resultat.paiement : null;
    if (lien) { payer.setAttribute('href', lien); payer.setAttribute('aria-disabled', 'false'); }
    else { payer.removeAttribute('href'); payer.setAttribute('aria-disabled', 'true'); }

    const zone = $('.panier-erreur', dialog);
    zone.hidden = !erreur;
    if (erreur) {
      const liste = el('ul');
      for (const l of etat.lignes) {
        const p = articles.get(l.id);
        if (!p) continue;
        const li = el('li');
        li.append(lienExterne(orderLink(p) || p.url, null, p.nom));
        liste.append(li);
      }
      zone.replaceChildren(el('p', null, t('panier.erreur')), liste);
    }
  }

  function ouvrir() {
    if (!dialog.open) {
      document.body.style.overflow = 'hidden';
      dialog.showModal();
    }
    synchroniser();
  }

  icone.addEventListener('click', ouvrir);
  $('.fermer-panier', dialog).addEventListener('click', () => dialog.close());
  $('.continuer', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; });
  $('.payer', dialog).addEventListener('click', e => { if (!e.currentTarget.getAttribute('href')) e.preventDefault(); });

  return {
    // Catalogue chargé : on oublie les lignes dont l'article, la couleur ou la taille n'existe plus.
    definirArticles(liste) {
      articles = new Map(liste.filter(p => p.sellableId && p.variantes?.length).map(p => [p.id, p]));
      // Catalogue introuvable (panne passagère) : on garde le panier du client tel quel.
      if (!articles.size) { dessiner(); return; }
      const avant = etat.lignes.length;
      etat = { ...etat, lignes: etat.lignes.filter(l => {
        const p = articles.get(l.id);
        return p && p.sellableId === l.sellableId && varianteDe(p, l.couleur)?.tailles.some(x => x.id === l.taille);
      }) };
      if (etat.lignes.length !== avant) enregistrer();
      dessiner();
    },
    ajouter(p, couleur, taille, quantite) {
      etat = ajouter(etat, { id: p.id, sellableId: p.sellableId, couleur, taille, quantite });
      enregistrer();
      $('.panier-statut', dialog).textContent = t('panier.ajoute', { nom: p.nom });
      ouvrir();
    },
    dessiner,
  };
}
