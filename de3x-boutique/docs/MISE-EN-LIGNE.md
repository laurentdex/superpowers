# Mettre le site DE3X en ligne (gratuit)

Il faut deux comptes gratuits : **GitHub** (où le site est rangé, et où tourne le programme de mise à jour) et **Cloudflare** (qui met le site en ligne).

## 1. Ranger le site sur GitHub
1. Créez un dépôt nommé `de3x-boutique` sur https://github.com/new. Il peut être privé.
2. Mettez-y **le contenu** du dossier `de3x-boutique/` (et non le dossier lui-même). Le fichier `index.html` doit être à la racine du dépôt, et le dossier `.github/` aussi.
   Claude peut faire cette étape pour vous dès que le dépôt existe.

## 2. Mettre le site en ligne avec Cloudflare Pages
1. Connectez-vous sur https://dash.cloudflare.com, puis ouvrez **Workers & Pages → Créer → Pages → Connecter à Git**.
2. Choisissez le dépôt `de3x-boutique`.
3. Réglages de construction :
   - Préréglage du framework : **Aucun**
   - Commande de construction : *(laisser vide)*
   - Répertoire de sortie : `/`
4. Cliquez sur **Enregistrer et déployer**. Votre adresse ressemble à `https://de3x-boutique.pages.dev`.
5. *(Facultatif)* Pour avoir votre propre adresse : **Domaines personnalisés**, puis ajoutez par exemple `de3x.fr` (le nom de domaine coûte environ 10 € par an).

## 3. La mise à jour automatique
- Toutes les heures, le programme « Mise à jour du catalogue » (onglet **Actions** du dépôt GitHub) relit
  https://de3xofficiel.myspreadshop.fr/all. S'il trouve des articles nouveaux ou modifiés, il met à jour le site, que Cloudflare remet en ligne en une à deux minutes.
- Pour lancer une mise à jour tout de suite : **Actions → Mise à jour du catalogue → Run workflow**.
- Si la lecture échoue (boutique injoignable, page Spreadshirt modifiée), **le site garde la dernière liste d'articles** et GitHub vous envoie un e-mail d'échec. Transférez cet e-mail à Claude pour qu'il adapte le programme.
- Bon à savoir : sur un dépôt sans aucune activité pendant 60 jours, GitHub met en pause les programmes horaires. Les mises à jour du catalogue comptent comme de l'activité. Si la pause arrive quand même, il suffit de cliquer sur **Enable workflow** dans l'onglet Actions.

## 4. Les articles « Bientôt disponible »
Ils sont dans `js/a-venir.js`. Chacun disparaît tout seul dès qu'un article de la boutique contient son mot-clé (`motcle`) dans son nom : par exemple `gaza` pour un article nommé « GAZA — Rouge ».
Si vous nommez vos articles autrement sur Spreadshirt, changez le `motcle`, ou supprimez simplement le bloc.

## 5. Changer les textes ou les photos
- Textes et sections : `index.html`
- Couleurs et polices : `css/style.css` (en haut du fichier)
- Photos : dossier `images/`
