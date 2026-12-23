// Textes du site en français et en anglais + bouton FR | EN.
// Jamais traduits : le slogan « STREET TALK », les noms des designs, les titres « DE3X — … »,
// et les slogans de marque (BEFORE THE NOISE., L'ÉVEIL EST TERMINÉ., la ligne STREETWEAR · CULTURE …).
export const TEXTES = {
  fr: {
    'nav.collection': 'Collection', 'nav.modeles': 'Modèles', 'nav.manifeste': 'Manifeste',
    'nav.boutique': 'Boutique', 'nav.histoire': 'Histoire', 'nav.accueil': 'Accueil',
    'lang.aria': 'Langue du site',
    'hero.l1': 'Des mots qui ont un sens.', 'hero.l2': 'Des vêtements qui prennent position.',
    'hero.bouton': 'Découvrir la collection',
    'phares.titre': 'Les incontournables', 'phares.texte': 'Les pièces phares DE3X, prêtes à commander.',
    'mention.oversize': 'Oversize', 'phares.slider': 'Carrousel des incontournables', 'phares.prec': 'Pièce précédente', 'phares.suiv': 'Pièce suivante',
    'phares.aller': 'Voir la pièce {n} : {nom}', 'phares.statut': '{nom}, pièce {n} sur {total}',
    'collection.titre': 'La collection', 'collection.texte': 'Hoodies & tee-shirts. Paiement et livraison par Spreadshirt.',
    'filtres.aria': 'Filtrer par catégorie', 'filtres.tout': 'Tout',
    'bientot': 'Bientôt disponible', 'categorie.vide': 'De nouvelles pièces arrivent bientôt.',
    'underground.vide': 'Créations expérimentales — bientôt.',
    'acheter': 'Acheter', 'voir.aria': 'Voir la fiche :',
    'secours.texte': 'Retrouvez tous les articles sur', 'secours.lien': 'la boutique officielle DE3X',
    'fabrication.sur': 'Fabrication', 'fabrication.titre': 'Fabriqué à la demande',
    'fabrication.l1': 'Chaque pièce DE3X est imprimée par Spreadshirt après votre commande, dans votre taille.',
    'fabrication.l2': 'Pas de stock qui dort, pas d’invendus jetés : on ne produit que ce qui sera porté.',
    'fabrication.l3': 'Les délais et frais de livraison sont indiqués par Spreadshirt au moment du paiement.',
    'modeles.titre': 'Les modèles', 'modeles.texte': 'Une identité qui ne s’excuse pas.',
    'manifeste.sur': 'Manifeste', 'manifeste.l3': 'Une identité qui ne s’excuse pas.',
    'detail.bouton': 'Voir la collection',
    'pied.boutique': 'Boutique Spreadshirt', 'pied.petit': 'Paiement, impression et livraison sécurisés par Spreadshirt. © DE3X',
    'fiche.fermer': 'Fermer', 'fiche.photo': 'Photo {i} sur {n}',
    'fiche.tailles': 'Tailles disponibles', 'fiche.couleurs': 'Couleurs',
    'fiche.commander': 'Commander sur Spreadshirt', 'fiche.note': 'Taille et couleur au choix sur la page de commande.',
    'fiche.matiere': 'Matière & coupe', 'fiche.coupe': 'Coupe :',
    'fiche.demande': 'Imprimé à la demande, après votre commande.',
    'histoire.titre': 'L’histoire derrière chaque pièce',
    'histoire.texte': 'Des personnages, des dates et des engagements. Ce que portent nos créations.',
    'histoire.voir': 'Voir les pièces',
  },
  en: {
    'nav.collection': 'Collection', 'nav.modeles': 'Models', 'nav.manifeste': 'Manifesto',
    'nav.boutique': 'Shop', 'nav.histoire': 'Story', 'nav.accueil': 'Home',
    'lang.aria': 'Site language',
    'hero.l1': 'Words that mean something.', 'hero.l2': 'Clothes that take a stand.',
    'hero.bouton': 'Discover the collection',
    'phares.titre': 'The essentials', 'phares.texte': 'DE3X signature pieces, ready to order.',
    'mention.oversize': 'Oversize', 'phares.slider': 'Essentials carousel', 'phares.prec': 'Previous piece', 'phares.suiv': 'Next piece',
    'phares.aller': 'Show piece {n}: {nom}', 'phares.statut': '{nom}, piece {n} of {total}',
    'collection.titre': 'The collection', 'collection.texte': 'Hoodies & tees. Payment and delivery by Spreadshirt.',
    'filtres.aria': 'Filter by category', 'filtres.tout': 'All',
    'bientot': 'Coming soon', 'categorie.vide': 'New pieces are on their way.',
    'underground.vide': 'Experimental pieces — coming soon.',
    'acheter': 'Buy', 'voir.aria': 'View details:',
    'secours.texte': 'Find every piece on', 'secours.lien': 'the official DE3X shop',
    'fabrication.sur': 'Production', 'fabrication.titre': 'Made to order',
    'fabrication.l1': 'Every DE3X piece is printed by Spreadshirt after you order, in your size.',
    'fabrication.l2': 'No idle stock, no unsold pieces thrown away: we only make what will be worn.',
    'fabrication.l3': 'Delivery times and costs are shown by Spreadshirt at checkout.',
    'modeles.titre': 'The models', 'modeles.texte': 'An identity that makes no apology.',
    'manifeste.sur': 'Manifesto', 'manifeste.l3': 'An identity that makes no apology.',
    'detail.bouton': 'See the collection',
    'pied.boutique': 'Spreadshirt shop', 'pied.petit': 'Secure payment, printing and delivery by Spreadshirt. © DE3X',
    'fiche.fermer': 'Close', 'fiche.photo': 'Photo {i} of {n}',
    'fiche.tailles': 'Available sizes', 'fiche.couleurs': 'Colours',
    'fiche.commander': 'Order on Spreadshirt', 'fiche.note': 'Choose size and colour on the order page.',
    'fiche.matiere': 'Fabric & fit', 'fiche.coupe': 'Fit:',
    'fiche.demande': 'Printed to order, after you buy.',
    'histoire.titre': 'The story behind every piece',
    'histoire.texte': 'People, dates and commitments. What our designs carry.',
    'histoire.voir': 'See the pieces',
  },
};

const CLE = 'de3x-lang';

export function langue() {
  try { return localStorage.getItem(CLE) === 'en' ? 'en' : 'fr'; } catch { return 'fr'; }
}

export function t(cle, vars = {}) {
  const txt = TEXTES[langue()][cle] ?? TEXTES.fr[cle] ?? cle;
  return txt.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

export function appliquer(root = document) {
  document.documentElement.lang = langue();
  for (const e of root.querySelectorAll('[data-i18n]')) e.textContent = t(e.dataset.i18n);
  for (const e of root.querySelectorAll('[data-i18n-aria]')) e.setAttribute('aria-label', t(e.dataset.i18nAria));
  for (const b of root.querySelectorAll('.langues [data-lang]')) b.setAttribute('aria-pressed', String(b.dataset.lang === langue()));
}

// Branche les boutons [data-lang] du bloc .langues ; onChange redessine le contenu dynamique.
export function brancherBascule(onChange = () => {}) {
  for (const b of document.querySelectorAll('.langues [data-lang]')) {
    b.addEventListener('click', () => {
      try { localStorage.setItem(CLE, b.dataset.lang); } catch { /* navigation privée : choix non mémorisé */ }
      appliquer();
      onChange(langue());
    });
  }
  appliquer();
}
