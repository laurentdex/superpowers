// Textes de la page Histoire (FR / EN). Faits historiques établis uniquement.
// motcle : sert à illustrer le bloc avec la photo d'un article publié (sinon `image`).
export const BLOCS = [
  {
    id: 'palestine', cat: 'resistance', motcle: 'palestine', image: 'images/logo-palestine-rouge.webp',
    titre: { fr: 'PALESTINE — فلسطين', en: 'PALESTINE — فلسطين' },
    fr: 'Une terre, un peuple, une mémoire. Porter ce nom, c’est affirmer que l’identité palestinienne existe et qu’elle ne s’efface pas. Nos designs Palestine sont une prise de position : la solidarité avec un peuple qui vit sous occupation depuis des décennies et qui réclame la dignité, la justice et la liberté. Rouge comme le sang versé, noir comme le deuil, porté haut comme un drapeau.',
    en: 'A land, a people, a memory. Wearing this name means stating that Palestinian identity exists and will not be erased. Our Palestine designs take a stand: solidarity with a people who have lived under occupation for decades and who demand dignity, justice and freedom. Red like the blood that was shed, black like mourning, worn high like a flag.',
  },
  {
    id: 'gaza', cat: 'resistance', motcle: 'gaza', image: 'images/gaza.jpg',
    titre: { fr: 'GAZA — غزة', en: 'GAZA — غزة' },
    fr: 'L’une des plus anciennes villes du monde, carrefour du commerce entre l’Égypte, l’Arabie et la Méditerranée depuis l’Antiquité. Aujourd’hui, une bande de terre d’environ 365 km² où vivent plus de deux millions de personnes, sous blocus et frappée par la guerre. Porter Gaza, c’est refuser l’oubli et rappeler qu’il y a des vies derrière les chiffres.',
    en: 'One of the oldest cities in the world, a crossroads of trade between Egypt, Arabia and the Mediterranean since Antiquity. Today, a strip of land of about 365 km² where more than two million people live, under blockade and struck by war. Wearing Gaza means refusing to forget, and remembering there are lives behind the numbers.',
  },
  {
    id: 'coeur-keffieh', cat: 'resistance', motcle: 'keffieh', image: 'images/coeur-keffieh.jpg',
    titre: { fr: 'CŒUR KEFFIEH', en: 'KEFFIYEH HEART' },
    fr: 'Le keffieh, foulard aux motifs noirs et blancs, est devenu le symbole de l’identité palestinienne. Selon la tradition, ses motifs évoquent le filet de pêche et la mer, les feuilles d’olivier et la terre, les routes du commerce. Notre cœur enveloppé de keffieh dit une chose simple : cette cause, on la porte au cœur.',
    en: 'The keffiyeh, a black and white patterned scarf, has become the symbol of Palestinian identity. By tradition, its patterns stand for the fishing net and the sea, the olive leaves and the land, the trade routes. Our heart wrapped in a keffiyeh says one simple thing: this cause is carried in the heart.',
  },
  {
    id: 'alhamdoulillah', cat: 'faith', motcle: 'alhamdoulillah', image: 'images/mannequins.jpg',
    titre: { fr: 'ALHAMDOULILLAH — الحمد لله', en: 'ALHAMDOULILLAH — الحمد لله' },
    fr: '« Louange à Dieu. » Ces mots figurent au début de la Fatiha, la sourate qui ouvre le Coran. C’est une parole de gratitude que l’on prononce dans la joie comme dans l’épreuve, pour un repas, une rencontre ou une journée de plus. Une phrase courte, qui remet chaque chose à sa place.',
    en: '“Praise be to God.” These words appear at the start of the Fatiha, the chapter that opens the Quran. It is a word of gratitude spoken in joy as in hardship, for a meal, a meeting or one more day. A short phrase that puts everything back in its place.',
  },
  {
    id: 'in-allah-we-trust', cat: 'faith', motcle: 'in allah we trust', image: 'images/logo-de3x.png',
    titre: { fr: 'IN ALLAH WE TRUST', en: 'IN ALLAH WE TRUST' },
    fr: '« En Allah nous plaçons notre confiance. » Le tawakkul, la confiance en Dieu, est une valeur centrale de l’islam : faire tout ce qui dépend de soi, puis s’en remettre à Lui pour le reste. Un rappel porté sur soi, face au bruit du monde.',
    en: '“In Allah we place our trust.” Tawakkul, trust in God, is a core value of Islam: do everything that depends on you, then rely on Him for the rest. A reminder you wear, in the face of the world’s noise.',
  },
  {
    id: 'constantinople', cat: 'heritage', motcle: 'constantinople', image: 'images/groupe-trone.jpg',
    titre: { fr: 'CONSTANTINOPLE 1453', en: 'CONSTANTINOPLE 1453' },
    fr: 'Le 29 mai 1453, après un siège d’environ 53 jours, le sultan ottoman Mehmed II, âgé de 21 ans, entre dans Constantinople. La prise de la ville met fin à l’Empire byzantin, vieux de plus de mille ans. Mehmed, surnommé « Fatih », le Conquérant, en fait la capitale de son empire : elle deviendra Istanbul.',
    en: 'On 29 May 1453, after a siege of about 53 days, the 21-year-old Ottoman sultan Mehmed II entered Constantinople. The fall of the city ended the Byzantine Empire, more than a thousand years old. Mehmed, known as “Fatih”, the Conqueror, made it the capital of his empire: it would become Istanbul.',
  },
  {
    id: 'ottoman', cat: 'heritage', motcle: 'ottoman', image: 'images/lunettes.jpg',
    titre: { fr: 'L’EMPIRE OTTOMAN', en: 'THE OTTOMAN EMPIRE' },
    fr: 'Fondé vers 1299 par Osman Ier en Anatolie, l’Empire ottoman a duré plus de six siècles, jusqu’en 1922. À son apogée, sous Soliman le Magnifique au XVIe siècle, il s’étendait sur trois continents, de l’Europe centrale au Moyen-Orient et à l’Afrique du Nord. Un empire de bâtisseurs, de juristes, de poètes et de soldats.',
    en: 'Founded around 1299 by Osman I in Anatolia, the Ottoman Empire lasted more than six centuries, until 1922. At its height, under Suleiman the Magnificent in the 16th century, it spanned three continents, from Central Europe to the Middle East and North Africa. An empire of builders, jurists, poets and soldiers.',
  },
  {
    id: 'barbarossa', cat: 'heritage', motcle: 'barbarossa', image: 'images/imprime-gros-plan.jpg',
    titre: { fr: 'BARBAROSSA HAYREDDIN', en: 'BARBAROSSA HAYREDDIN' },
    fr: 'Hayreddin Barberousse (vers 1478–1546). Corsaire devenu grand amiral, kapudan pacha, de la flotte ottomane sous Soliman le Magnifique. En 1538, à la bataille de Préveza, il bat la flotte de la Sainte Ligue et assure aux Ottomans la maîtrise de la Méditerranée orientale pour des décennies. Un nom qui faisait trembler les côtes d’Europe.',
    en: 'Hayreddin Barbarossa (c. 1478–1546). A corsair who became grand admiral, kapudan pasha, of the Ottoman fleet under Suleiman the Magnificent. In 1538, at the Battle of Preveza, he defeated the fleet of the Holy League and gave the Ottomans control of the eastern Mediterranean for decades. A name that made the coasts of Europe tremble.',
  },
  {
    id: 'salah-ad-din', cat: 'heritage', motcle: 'salah', image: 'images/trone.jpg',
    titre: { fr: 'SALAH AD-DIN', en: 'SALAH AD-DIN' },
    fr: 'Salah ad-Din al-Ayyubi, dit Saladin (1137 ou 1138–1193). Sultan d’Égypte et de Syrie, fondateur de la dynastie ayyoubide. En 1187, il remporte la bataille de Hattin puis reprend Jérusalem aux croisés. Respecté jusque chez ses ennemis, il reste dans l’histoire comme un modèle de courage, de droiture et de chevalerie.',
    en: 'Salah ad-Din al-Ayyubi, known as Saladin (1137 or 1138–1193). Sultan of Egypt and Syria, founder of the Ayyubid dynasty. In 1187 he won the Battle of Hattin, then took Jerusalem back from the Crusaders. Respected even by his enemies, he remains in history as a model of courage, integrity and chivalry.',
  },
  {
    id: 'de3x', cat: 'core', motcle: 'de3x', image: 'images/logo-de3x.png',
    titre: { fr: 'DE3X', en: 'DE3X' },
    fr: 'DE3X, c’est le cœur de la marque : streetwear, culture, héritage, identité. Des mots qui ont un sens. Des vêtements qui prennent position. Une identité qui ne s’excuse pas. Chaque pièce raconte une histoire, et chaque histoire mérite d’être portée. Ici, c’est STREET TALK : la rue parle, et on l’écoute.',
    en: 'DE3X is the heart of the brand: streetwear, culture, heritage, identity. Words that mean something. Clothes that take a stand. An identity that makes no apology. Every piece tells a story, and every story deserves to be worn. Here, it’s STREET TALK. And we listen.',
  },
];
