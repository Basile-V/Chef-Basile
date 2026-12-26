export const UNITS = [
  'g', 'kg', 'ml', 'cl', 'l', 'c. à s.', 'c. à c.',
  'pincée', 'gousse', 'tranche', 'botte', 'brin', 'feuille', 'sachet', 'boîte', 'trait',
] as const
export const SEASONS = ['printemps', 'ete', 'automne', 'hiver'] as const
export const DIFFICULTIES = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' } as const

export type Unit = (typeof UNITS)[number]
export type Season = (typeof SEASONS)[number]
export type Difficulty = keyof typeof DIFFICULTIES

export type IngredientLine = { ingredient: string; qty?: number; unit?: Unit; note?: string; optional?: true }
/** `qty` compte dans l'unité de portion de la recette liée : 1 fond, 30 petits choux. */
export type RecipeLine = { recipe: string; qty: number; note?: string }
export type Line = { title: string } | IngredientLine | RecipeLine

export type Recipe = {
  title: string
  description: string
  type: string
  origin?: string
  themes: string[]
  /** Absent : toute l'année. */
  seasons?: Season[]
  difficulty: Difficulty
  minutes: { prep: number; cook?: number; rest?: number }
  servings: { count: number; unit: string }
  photo?: true
  /** Auteur d'une photo trouvée sur internet. Absent : photo personnelle. */
  photoCredit?: { author: string; license: string; url: string }
  source?: string
  ingredients: Line[]
  steps: string[]
  tips?: string[]
}

export type Ingredient = {
  aisle: string
  plural?: string
  /** `produit` : végétarien mais pas vegan. `chair` : ni l'un ni l'autre. */
  animal?: 'produit' | 'chair'
  /** Fond de placard : jamais compté comme manquant. */
  staple?: true
}

export type Tags = Record<'types' | 'origins' | 'themes' | 'aisles', Record<string, string>>

/** Tout le contenu. Les fonctions pures le reçoivent en argument : Vite et Node le chargent chacun à leur façon. */
export type Book = {
  recipes: Record<string, Recipe>
  ingredients: Record<string, Ingredient>
  tags: Tags
}
