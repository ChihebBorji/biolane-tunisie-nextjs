# BiolaneTunisie.tn — Prototype Next.js / préparation WordPress headless

## Ce qui est prêt
- Maquette **fonctionnelle** de la homepage dans le style Biolane (mais **pas** reproduction pixel-perfect de la maquette sélectionnée).
- Pages catalogue, 5 univers, fiches produit et page partenariat.
- 24 images originales provenant de l'archive fournie, regroupées en produits provisoires.
- Références et catégories modifiables dans `data/catalogue-provisoire.json`.
- Inventaires CSV pour validation superviseur dans `data/`.
- Vérification API WordPress prévue dans `src/lib/catalogue.ts`.

## Ce qui n'est PAS encore prêt
- **L'API WordPress n'est pas connectée** : le site lit actuellement des données JSON locales.
- Aucune image mère-bébé n'a été substituée au hero approuvé : le visuel hero est temporaire (dégradé CSS).
- Le formulaire partenariat est une présentation NON active (évite de perdre des demandes).
- Les descriptions commerciales, l'état des stocks, les prix, les allégations et les classements ne sont PAS validés.
- L'Espace Pro avec identifiants n'est pas inclus (hors périmètre du lancement).
- Le site n'a pas été mis en ligne et n'a pas été testé par `npm install`/`npm run build` dans cet environnement.

## Installation sous Windows / PowerShell
```
cd <dossier-decompressé>
npm install
Copy-Item .env.example .env.local
npm run dev
```
Ouvrir http://localhost:3000 .

## Validation du superviseur
1. Ouvrir `data/catalogue-a-valider.csv` dans Excel.
2. Vérifier catégories, noms, formats, disponibilité ; corriger sans toucher aux fichiers d'origine.
3. Reconcilier les corrections dans `data/catalogue-provisoire.json`.

## WordPress headless — prochaine intégration
1. Vérifier que `/wp-json/` est accessible sur le WordPress retenu.
2. Installer/configurer un type de contenu `produit` et sa taxonomie `univers` (ou vérifier les capacités d'extension du plan WordPress.com).
3. Définir les champs : `reference`, `nom`, `univers`, `format`, `description`, `images`, `statut`, `mise_en_avant`.
4. Publier 2 produits de test uniquement sur un environnement de staging.
5. Modifier `getProducts()` et `getProduct()` dans `src/lib/catalogue.ts` pour mapper les données WordPress vers le type Product.
6. Mettre en place revalidation et gestion des erreurs. **Ne jamais exposer de secrets CMS en `NEXT_PUBLIC_*`.**
7. Configurer un backend/solution de formulaire avec anti-spam et consentement, avant de lancer.

## Note
Les couleurs HEX sont les approximations visuelles basées sur la charte PPTX fournie. Les univers restent provisoires jusqu'à validation.
Le WordPress actuellement en production **n'a pas été modifié**.
