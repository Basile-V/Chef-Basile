# Chef Basile

Site statique de recettes, en français, pour Basile et ses proches. On trouve une recette par nom, catégorie ou ingrédient. Claude ajoute les recettes à partir de photos de fiches papier.

## Commandes

```sh
npm run dev      # développement, http://localhost:5173
npm run check    # oxlint, types, puis tests (contenu compris)
npm run build    # check, build dans dist/, puis une page HTML par recette
npm run preview  # sert dist/, http://localhost:4173
npm run photo -- <recette> <image>  # prépare la photo d'un plat
npm run find-photo -- <mots>        # cherche des photos libres sur Wikimedia Commons
```

## Carte

- `content/` : les données, en JSON. Une recette par fichier dans `recettes/`, dont le nom fait l'adresse. `ingredients.json` est le dictionnaire, `tags.json` les listes fermées.
- `src/types.ts` : format du contenu. `src/content.test.ts` : son contrôle. Les deux changent ensemble.
- `src/quantity.ts` et `src/search.ts` : toute la logique, en fonctions pures. Elles reçoivent le contenu en argument (`Book`), car Vite (`src/recipes.ts`) et Node (`scripts/load.ts`) ne le chargent pas pareil.
- `src/fixture.ts` : petit livre stable pour les tests de logique. Ne pas tester la logique sur le vrai contenu.
- `src/pages/` : une page par adresse, choisie dans `App.tsx`. `Home.tsx` sert chaque onglet de `SECTIONS` (`src/search.ts`).
- `src/storage.ts` : seul accès à `localStorage`.
- `scripts/pages.ts` : après le build, écrit `dist/recettes/<slug>.html` avec titre et photo, pour l'aperçu dans les messageries. React affiche la page.
- `scripts/photo.ts` : redimensionne une photo et retire ses métadonnées (position GPS). Toute photo passe par lui.
- `vite.config.ts` : mode hors ligne. `.env` : adresse publique du site, seule valeur à changer si elle bouge.

Les règles détaillées se chargent selon le dossier touché : `.claude/rules/recettes.md` pour le contenu, `.claude/rules/react.md` pour le code. Pour ajouter une recette, suivre le skill `ajouter-recette`. Pour illustrer un plat, le skill `ajouter-photo`.

## Principes

- **Tout est statique.** Pas de serveur, de base de données, de compte ni de requête vers un autre site (police, CDN, statistiques). Seuls les scripts de développement utilisent le réseau.
- **Dépendances à l'exécution : `react` et `react-dom`.** Pas de routeur, de store ni de lib CSS ou UI. De vrais liens, et l'état des filtres dans l'adresse.
- **Ce qui se déduit ne se saisit pas** : régime, temps total et ingrédients d'une recette liée sont calculés.
- **Une règle vit à un seul endroit.** Si un type ou un test peut la vérifier, l'y mettre plutôt que l'écrire ici.
- Code en anglais, interface et contenu en français.
- Un raccourci assumé porte un commentaire `ponytail:` qui nomme sa limite.

## Autonomie

- **Seul** : modifier les fichiers, lancer les contrôles.
- **Après accord explicite** : committer du code, publier une recette (commit et push sur `main`, qui met en ligne).
- **Jamais** : inventer une quantité illisible, affaiblir un test pour le faire passer, ajouter une dépendance sans demande.

En fin de tour, le hook `.claude/hooks/check.sh` relance `npm run check` si le dépôt a changé. En cas d'échec, corriger la cause.

## Vérifier un changement d'interface

Regarder le résultat : captures avec Chrome (`--headless=new --screenshot`) en 390 et 1280 px, sans erreur en console. Outils de navigateur dans un dossier temporaire, jamais dans le projet.

## Git

Conventional Commits en français : `feat(recettes): ajoute la tarte Tatin`, `fix: …`. Un commit ne mélange pas code et recettes. README et CLAUDE.md changent dans le même commit que ce qu'ils décrivent.
