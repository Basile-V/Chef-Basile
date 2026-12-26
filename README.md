# Chef Basile

Mes recettes, pour moi et mes proches. On cherche par nom, catégorie ou ingrédient, ou on coche ce qu'il y a dans le frigo.

- Portions ajustables, mode cuisine qui garde l'écran allumé.
- Filtres par type, origine, thème, régime, temps, difficulté et saison.
- Favoris et liste de courses, enregistrés sur l'appareil.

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
