# Boutique DE3X — design (court)

## Intention
Un site vitrine à l'univers DE3X (fond sombre, visuels trône/mannequins) qui présente les articles
et envoie le client commander sur la boutique Spreadshirt https://de3xofficiel.myspreadshop.fr/.
Hébergement gratuit, vraie adresse web. Plus tard : d'autres fournisseurs (Printify…).

## Objectifs / non-objectifs / anti-objectifs
- Objectifs : accueil fort (visuel trône + logo), grille d'articles (photo, nom, prix),
  fiche article (photos, description, tailles, prix), bouton « Commander » → l'article précis sur Spreadshirt.
- Non-objectifs (v1) : paiement sur le site, panier propre, comptes clients.
- Anti-objectifs : un bouton qui mène à une page Spreadshirt vide/erronée ; un site lent ou cassé sur mobile ;
  des prix affichés différents de Spreadshirt sans moyen simple de les corriger.

## Contraintes
- Spreadshirt n'accepte pas de commandes créées par un site tiers : le client paie sur Spreadshirt (validé).
- Gratuit : site statique (HTML/CSS/JS, aucune dépendance), hébergé sur Cloudflare Pages (adresse `…pages.dev`),
  domaine propre en option (~10 €/an).

## Approches
1. **Site vitrine + lien vers l'article Spreadshirt** (choisi) — contrôle total du look, gratuit, robuste.
2. Spreadshop intégré en JavaScript dans la page — moins de travail de fiches, mais look imposé par Spreadshirt.
3. Paiement sur le site (Stripe) + Printify — n'atteint pas Spreadshirt ; reporté à une phase 2.
Choix : 1, validé par le client (« paiement sur Spreadshirt ça me va »).

## Décidé
- Articles décrits dans un seul fichier `products.js` (nom, prix, description, photos, tailles, lien, fournisseur).
- Champ `fournisseur` (« spreadshirt » pour tous en v1) pour accueillir Printify plus tard.

## Laissé au constructeur
- Typographies, animations, mise en page exacte ; recadrage/compression des photos ;
  récupération des liens et prix réels depuis la boutique Spreadshirt.
