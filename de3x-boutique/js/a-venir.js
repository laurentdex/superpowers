// Articles annoncés mais pas encore en boutique.
// Chacun disparaît tout seul dès qu'un article Spreadshirt contient son « motcle » dans son nom.
const HOODIE = 'Sweat à capuche unisexe oversize épais.';

export const aVenir = [
  {
    id: 'palestine-rouge', nom: 'PALESTINE — Rouge', motcle: 'palestine — rouge', prix: 54.99,
    fournisseur: 'spreadshirt', url: null, produit: 'Sweat à capuche unisexe oversize épais',
    description: `Palestine, en lettres rouges et en arabe. Un nom qu'on porte haut. ${HOODIE}`,
    images: ['images/trone.jpg', 'images/logo-palestine-rouge.webp', 'images/trio.jpg'],
  },
  {
    id: 'gaza', nom: 'GAZA', motcle: 'gaza', prix: 54.99, fournisseur: 'spreadshirt', url: null, produit: 'Sweat à capuche unisexe oversize épais',
    description: `Gaza — غزة. Rouge sur noir, sans détour. ${HOODIE}`,
    images: ['images/gaza.jpg', 'images/trio.jpg', 'images/groupe-trone.jpg'],
  },
  {
    id: 'palestine-gothique', nom: 'PALESTINE — Gothique', motcle: 'palestine — gothique', prix: 54.99,
    fournisseur: 'spreadshirt', url: null, produit: 'Sweat à capuche unisexe oversize épais',
    description: `Palestine en lettres gothiques blanches. ${HOODIE}`,
    images: ['images/palestine-gothique.jpg', 'images/logo-palestine-gothique.png', 'images/trio.jpg'],
  },
];
