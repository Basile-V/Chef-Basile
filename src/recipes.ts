import ingredients from '../content/ingredients.json'
import tags from '../content/tags.json'
import type { Book, Recipe } from './types.ts'

// ponytail: toutes les recettes sont dans le bundle, à charger une par une au-delà de quelques centaines.
const files = import.meta.glob<Recipe>('../content/recettes/*.json', { eager: true, import: 'default' })

export const book: Book = {
  recipes: Object.fromEntries(
    Object.entries(files).map(([path, recipe]) => [path.slice(path.lastIndexOf('/') + 1, -'.json'.length), recipe]),
  ),
  // Le contenu des JSON est vérifié par content.test.ts, que le build exécute.
  ingredients: ingredients as Book['ingredients'],
  tags,
}
