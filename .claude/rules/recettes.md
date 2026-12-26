---
paths:
  - "content/**"
---

# Contenu des recettes

Le format exact est dans `src/types.ts`. `npm run check` signale les champs, tags et ingrédients inconnus. Ici, seulement ce qu'il ne peut pas vérifier.

## Ingrédients

- Un ingrédient s'écrit au singulier, sous son nom le plus général : `œuf` avec la note « jaunes seulement », `bœuf` avec la note « rumsteck, en lanières ». La recherche et les courses en dépendent.
- Chercher dans `ingredients.json` avant d'ajouter une entrée. Garder l'ordre alphabétique.
- `plural` seulement si l'ingrédient se compte (`pommes`, pas `farines`).
- `staple` seulement pour ce que toute cuisine possède : sel, poivre, eau, huiles.
- `animal` décide de l'affichage végétarien et vegan. **Une erreur ici trompe un proche.**
  - `chair` : viande, poisson, fruits de mer, et les cas discrets : gélatine, saindoux, lardons, anchois, nuoc-mâm, sauce d'huître, bouillon de volaille ou de bœuf, sauce Worcestershire.
  - `produit` : lait, beurre, crème, fromage, œuf, miel, et ce qui en contient : brioche, pâtes aux œufs, chocolat au lait, mayonnaise.
  - En cas de doute (bouillon cube, pesto, pâte du commerce), demander.
- Pas de quantité indiquée : omettre `qty`, ne pas l'estimer.
- `optional` pour ce dont la recette se passe vraiment. Il compte quand même dans le régime.

## Recettes liées

Une recette qui utilise une pâte ou une autre préparation du livre pointe vers elle : `{ "recipe": "pate-brisee", "qty": 1 }`. `qty` compte dans l'unité de portion de la recette liée (1 fond, 30 petits choux). Ne pas recopier ses ingrédients ni ajouter son temps.

## Rédaction

- Étapes à l'infinitif, courtes, une action principale chacune, dans l'ordre réel des gestes.
- **Aucune quantité d'ingrédient dans une étape** : écrire « ajouter la moitié du beurre ». Températures, durées et tailles de moule restent.
- `description` : une phrase qui donne envie, sans répéter le titre.
- `minutes` : `prep` est le temps actif, `cook` la cuisson, `rest` toute attente (repos, levée, marinade).
- `difficulty` : 1 sans technique, 2 avec un geste à réussir, 3 si la recette demande de l'expérience.
- `themes` : ce qui domine dans l'assiette. Un peu de gruyère râpé ne fait pas une recette « fromage ». `pasta` désigne les pâtes à manger, `pate-de-base` les pâtes à tarte, à choux ou à pizza.
- `seasons` : selon les fruits et légumes frais principaux. Omettre si la recette se fait toute l'année.
- `source` : l'origine de la fiche (« Cahier de Mamie »), ou le site d'où vient la recette.
