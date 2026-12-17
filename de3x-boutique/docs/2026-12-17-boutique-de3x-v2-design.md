# Boutique DE3X v2 — design (court)

## Intention
Site moderne à l'image DE3X, qui se met à jour seul : tout article publié sur
https://de3xofficiel.myspreadshop.fr/ apparaît sur le site en moins d'une heure, sans intervention.

## Validé par le client
- Mise à jour automatique toutes les heures (option 1) : un programme relit la page « Tous les produits »
  de la boutique, refait la liste d'articles et remet le site en ligne.
- Fond gris de la teinte des photos du trône (≈ #262626), accent rouge, polices et boutons modernes.
- Arrivée : les 2 visuels les plus importants en bannière (trône seul, trône + 2 personnages), en alternance.
- Mannequins visibles (photo des 5, trio), logo DE3X (fourni, blanc sur transparent).
- Logos/visuels d'ambiance : Palestine rouge, Palestine metal, palestine gothique, cœur keffieh, texture rouge, gros plan lunettes, gros plan imprimé.
- Contact : de3xofficiel@gmail.com · Instagram @dexwearz.
- Textes : LA RUE PARLE. / Des mots qui ont un sens. Des vêtements qui prennent position. / Une identité qui ne s'excuse pas. /
  STREETWEAR · CULTURE · HERITAGE · IDENTITY / BEFORE THE NOISE. / L'ÉVEIL EST TERMINÉ.

## Anti-objectifs
- Une mise à jour ratée qui vide la boutique (si la lecture échoue ou trouve 0 article, on garde la liste précédente et le programme échoue → e-mail GitHub).
- Un bouton « Commander » vers une page morte ; un site lent ou cassé sur téléphone.

## Approches (choix : 1)
1. Relecture horaire de la page boutique → `data/products.json` → remise en ligne. Design conservé ; délai ≤ 1 h ; fragile si Spreadshirt change sa page (alors e-mail, site intact).
2. Boutique officielle intégrée (JS Spreadshirt) — instantané mais look Spreadshirt.
3. Mixte vitrine manuelle + boutique intégrée — plus lourd, vitrine manuelle.

## Laissé au constructeur
Mise en page exacte, animations, recadrages ; les articles « à venir » (Palestine rouge, Gaza, palestine gothique)
restent affichés « Bientôt disponible » jusqu'à ce qu'un article Spreadshirt portant ce nom apparaisse.
