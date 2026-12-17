// Catalogue DE3X. Pour ajouter ou modifier un article, copiez un bloc et changez les valeurs.
// url : lien de l'article sur la boutique Spreadshirt (null = « Bientôt disponible »).
const SHOP = 'https://de3xofficiel.myspreadshop.fr/';
const IMG = 'https://image.spreadshirtmedia.net/image-server/v1/products/';
const img = (code, nom) =>
  `${IMG}${code}/views/1/${encodeURIComponent(nom)}.png?width=800&height=800&appearanceId=1257&backgroundColor=E8E5DF`;
const HOODIE = 'Sweat à capuche unisexe oversize épais.';

export const products = [
  {
    id: 'palestine-rouge', nom: 'PALESTINE — Rouge', prix: 54.99, fournisseur: 'spreadshirt', url: null,
    description: `Palestine, en lettres rouges et en arabe. Un nom qu'on porte haut. ${HOODIE}`,
    images: ['images/trone.jpg', 'images/trio.jpg', 'images/lunettes.jpg'],
  },
  {
    id: 'gaza', nom: 'GAZA', prix: 54.99, fournisseur: 'spreadshirt', url: null,
    description: `Gaza — غزة. Rouge sur noir, sans détour. ${HOODIE}`,
    images: ['images/gaza.jpg', 'images/trio.jpg', 'images/groupe-trone.jpg'],
  },
  {
    id: 'palestine-gothique', nom: 'PALESTINE — Gothique', prix: 54.99, fournisseur: 'spreadshirt', url: null,
    description: `Palestine en lettres gothiques blanches. ${HOODIE}`,
    images: ['images/palestine-gothique.jpg', 'images/trio.jpg', 'images/mannequins.jpg'],
  },
  {
    id: 'alhamdoulillah-gothique', nom: 'Alhamdoulillah — Gothique Blanc', prix: 54.99, fournisseur: 'spreadshirt',
    url: SHOP + 'alhamdoulillah+gothique+blanc-A6b2421a86dbbe86868ce7c84?sellable=gNOJDL4R8yF7a3zAwm0N-2963-22&appearance=1257',
    description: `La gratitude, écrite en gothique blanc. ${HOODIE}`,
    images: [img('T2963A1257PA9736PT17X39Y77D361177378W30100H11608', 'Alhamdoulillah — Gothique Blanc'), 'images/mannequins.jpg'],
  },
  {
    id: 'ottoman-empire-epines', nom: 'OTTOMAN EMPIRE — Épines', prix: 54.99, fournisseur: 'spreadshirt',
    url: SHOP + 'ottoman+empire+epines-A6b2421a84eb6c937d56b62f3?sellable=DqgAQ5aBoRH9zmXLXQyq-2963-22&appearance=1257',
    description: `L'Empire, couronné d'épines. ${HOODIE}`,
    images: [img('T2963A1257PA9736PT17X45Y19D361177338W29000H23190', 'OTTOMAN EMPIRE — Épines')],
  },
  {
    id: 'ottoman-empire', nom: 'OTTOMAN — Empire', prix: 54.99, fournisseur: 'spreadshirt',
    url: SHOP + 'ottoman+empire-A6b2421a8eedd245e01b43106?sellable=DqgAQ5aAOnfVrgXLE18d-2963-22&appearance=1257',
    description: `Six siècles d'histoire sur le torse. ${HOODIE}`,
    images: [img('T2963A1257PA9736PT17X39Y50D361177580W30100H17002', 'OTTOMAN — Empire')],
  },
  {
    id: 'constantinople-ronces', nom: 'CONSTANTINOPLE 1453 — Ronces', prix: 54.99, fournisseur: 'spreadshirt',
    url: SHOP + 'constantinople+1453+ronces-A6b2421a86dbbe86868ce7c83?sellable=3Le4n9bDJQhvn4kLyreO-2963-22&appearance=1257',
    description: `1453. La date, entourée de ronces. ${HOODIE}`,
    images: [img('T2963A1257PA9736PT17X40Y34D361177337W30000H20260', 'CONSTANTINOPLE 1453 — Ronces'), 'images/groupe-trone.jpg'],
  },
  {
    id: 'constantinople-chiffres', nom: 'CONSTANTINOPLE 1453 — Chiffres Arabes', prix: 54.99, fournisseur: 'spreadshirt',
    url: SHOP + 'constantinople+1453+chiffres+arabes-A6b2421a7eedd245e01b42af9?sellable=bNOJMYbRY3t8y7B4M1qz-2963-22&appearance=1257',
    description: `Constantinople, ١٤٥٣ en chiffres arabes. ${HOODIE}`,
    images: [img('T2963A1257PA9736PT17X40Y34D361177375W30000H20260', 'CONSTANTINOPLE 1453 — Chiffres Arabes'), 'images/mannequins.jpg'],
  },
  {
    id: 'constantinople-empire', nom: 'CONSTANTINOPLE 1453 — Empire', prix: 54.99, fournisseur: 'spreadshirt',
    url: SHOP + 'constantinople+1453+empire-A6b2421a84eb6c937d56b62f4?sellable=rNeJ8d97RDcqeOLvLpVy-2963-22&appearance=1257',
    description: `La conquête, en lettres d'empire. ${HOODIE}`,
    images: [img('T2963A1257PA9736PT17X40Y34D361177377W30000H20260', 'CONSTANTINOPLE 1453 — Empire')],
  },
];
