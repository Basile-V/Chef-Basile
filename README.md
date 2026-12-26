# Chef Basile

Mes recettes, pour moi et mes proches. On cherche par nom, catégorie ou ingrédient, ou on coche ce qu'il y a dans le frigo.

- Portions ajustables, mode cuisine qui garde l'écran allumé.
- Filtres par type, origine, thème, régime, temps, difficulté et saison.
- Catégories repliables, et des onglets à part pour les cocktails et les pâtes de base.
- Favoris et liste de courses, enregistrés sur l'appareil.
- Installable sur l'écran d'accueil, et utilisable hors ligne après une première visite.

## Lancer le site

Node 24.

```sh
npm install
npm run dev
```

`npm run check` contrôle le code et toutes les recettes. `npm run build` prépare la version en ligne.

## Ajouter une recette

**Avec Claude Code**, depuis le Mac : joindre la photo de la fiche au message, ou déposer plusieurs photos dans `import/` puis lancer `/ajouter-recette`. Claude montre les quantités lues et ses doutes. La recette n'est publiée qu'après validation.

**Depuis le téléphone** : taper `/remote-control` dans Claude Code sur le Mac, puis ouvrir la session dans l'onglet Code de l'app Claude et envoyer la photo. Le Mac doit rester allumé.

**À la main** : créer un fichier dans `content/recettes/`. Son nom devient l'adresse de la page.

```json
{
  "title": "Tarte aux pommes",
  "description": "La tarte du dimanche.",
  "type": "dessert",
  "origin": "francaise",
  "themes": ["fruits"],
  "seasons": ["automne", "hiver"],
  "difficulty": 1,
  "minutes": { "prep": 20, "cook": 35 },
  "servings": { "count": 6, "unit": "parts" },
  "ingredients": [
    { "recipe": "pate-brisee", "qty": 1 },
    { "ingredient": "pomme", "qty": 5 },
    { "ingredient": "sucre", "qty": 40, "unit": "g", "note": "de canne" }
  ],
  "steps": ["Foncer le moule avec la pâte.", "Disposer les pommes en lamelles.", "Cuire 35 min à 190 °C."]
}
```

- Les ingrédients viennent de [content/ingredients.json](content/ingredients.json), les catégories de [content/tags.json](content/tags.json).
- `{ "recipe": … }` lie une autre recette, par exemple une pâte. Ses ingrédients et son temps sont comptés automatiquement.
- Pas de quantité dans les étapes : elle deviendrait fausse en changeant les portions.
- Le régime végétarien ou vegan est déduit des ingrédients.

`npm run check` nomme le fichier et le champ en cas d'erreur.

### Photo du plat

```sh
npm run photo -- tarte-aux-pommes ~/Desktop/tarte.heic
```

La commande réduit l'image et retire ses métadonnées, dont la position GPS. Ajouter ensuite `"photo": true` à la recette. Les photos sont facultatives : la présentation, celle d'un carnet, est faite pour s'en passer.

Sans photo personnelle, `/ajouter-photo` dans Claude Code en cherche une sur Wikimedia Commons, sous licence libre. L'auteur est crédité sous la photo.

## Mettre en ligne

Le site est hébergé par Cloudflare Workers, en fichiers statiques seuls. Une fois le dépôt relié, chaque push sur `main` le met à jour.

Réglage initial, dans le tableau de bord Cloudflare :

1. Workers & Pages, puis importer le dépôt `Chef-Basile`. Le nom du Worker doit être `chef-basile`, comme dans [wrangler.jsonc](wrangler.jsonc).
2. Commande de build : `npm run build`. Commande de déploiement : `npx wrangler deploy`.
3. Reporter l'adresse obtenue dans [.env](.env), puis pousser : sans elle, les aperçus de partage n'ont pas d'image.

Si un contrôle échoue, rien n'est publié et le site garde sa version précédente.
