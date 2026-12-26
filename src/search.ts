import { expand, totalMinutes } from './quantity.ts'
import { DIFFICULTIES, SEASONS, type Book, type Difficulty, type Season } from './types.ts'

export type Diet = 'vegetarien' | 'vegan'
export const DIETS: Record<Diet, string> = { vegetarien: 'Végétarien', vegan: 'Vegan' }
export const MAX_MINUTES = [30, 60, 120]

/** Les onglets, par adresse. Un type cité ici quitte l'onglet Recettes. */
export const SECTIONS = {
  '/': { label: 'Recettes', type: undefined },
  '/cocktails': { label: 'Cocktails', type: 'cocktail' },
  '/pates': { label: 'Pâtes de base', type: 'pate-de-base' },
} as const
export type Section = keyof typeof SECTIONS
export const SECTION_PATHS = Object.keys(SECTIONS) as Section[]

export const sectionOf = (type: string): Section => SECTION_PATHS.find((path) => SECTIONS[path].type === type) ?? '/'

export type Filters = {
  text: string
  types: string[]
  origins: string[]
  themes: string[]
  diet?: Diet
  maxMinutes?: number
  difficulties: Difficulty[]
  inSeason: boolean
  favorites: boolean
  ingredients: string[]
  /** Vrai : classer selon ce que j'ai. Faux : contient tous les ingrédients choisis. */
  fridge: boolean
}

export type Result = { slug: string; missing: string[] }

const STOP_WORDS = new Set(['a', 'au', 'aux', 'avec', 'd', 'de', 'des', 'du', 'en', 'et', 'l', 'la', 'le', 'les', 'sans'])

/** Mots sans accent, sans majuscule et au singulier. */
export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !STOP_WORDS.has(word))
    .map((word) => (word.length > 3 ? word.replace(/[sx]$/, '') : word))
}

export function ingredientsOf(book: Book, slug: string) {
  return [...new Set(expand(book, slug).map((line) => line.ingredient))]
}

export function dietOf(book: Book, slug: string): Diet | undefined {
  const animals = ingredientsOf(book, slug).map((id) => book.ingredients[id]?.animal)
  if (animals.includes('chair')) return undefined
  return animals.includes('produit') ? 'vegetarien' : 'vegan'
}

export function seasonOf(date: Date): Season {
  // Mars à mai : printemps, et ainsi de suite. Janvier et février rejoignent décembre.
  return SEASONS[Math.floor(((date.getMonth() + 10) % 12) / 3)] ?? 'hiver'
}

export function isInSeason(book: Book, slug: string, date: Date) {
  return book.recipes[slug]?.seasons?.includes(seasonOf(date)) ?? false
}

function missingFor(book: Book, slug: string, have: string[]) {
  const needed = expand(book, slug).filter(
    ({ ingredient, optional }) => !optional && !book.ingredients[ingredient]?.staple && !have.includes(ingredient),
  )
  return [...new Set(needed.map((line) => line.ingredient))]
}

export function hasFilters(filters: Filters) {
  // La bascule « avec ce que j'ai » seule ne filtre rien.
  return formatFilters({ ...filters, fridge: false }) !== ''
}

// ponytail: comparaison par début de mot, sans tolérance aux fautes de frappe.
export function search(book: Book, filters: Filters, favorites: string[], today: Date): Result[] {
  const tokens = words(filters.text)
  const { types, origins, themes, ingredients, difficulties, diet, maxMinutes } = filters
  const allows = (list: string[], value = '') => list.length === 0 || list.includes(value)
  const matches = (text: string) => {
    const haystack = words(text)
    return tokens.every((token) => haystack.some((word) => word.startsWith(token)))
  }

  const results = Object.entries(book.recipes).flatMap(([slug, recipe]) => {
    const contained = ingredientsOf(book, slug)
    const kept =
      allows(types, recipe.type) &&
      allows(origins, recipe.origin) &&
      (themes.length === 0 || recipe.themes.some((theme) => themes.includes(theme))) &&
      (difficulties.length === 0 || difficulties.includes(recipe.difficulty)) &&
      (!maxMinutes || totalMinutes(book, slug) <= maxMinutes) &&
      (!diet || dietOf(book, slug) === 'vegan' || dietOf(book, slug) === diet) &&
      (!filters.inSeason || isInSeason(book, slug, today)) &&
      (!filters.favorites || favorites.includes(slug)) &&
      (ingredients.length === 0 ||
        (filters.fridge
          ? ingredients.some((id) => contained.includes(id))
          : ingredients.every((id) => contained.includes(id))))
    if (!kept) return []

    const labels = [
      recipe.title,
      book.tags.types[recipe.type],
      book.tags.origins[recipe.origin ?? ''],
      ...recipe.themes.map((theme) => book.tags.themes[theme]),
      ...contained.flatMap((id) => [id, book.ingredients[id]?.plural]),
    ]
    if (!matches(labels.join(' '))) return []

    const missing = filters.fridge && ingredients.length > 0 ? missingFor(book, slug, ingredients) : []
    const rank = [
      missing.length,
      tokens.length > 0 && !matches(recipe.title) ? 1 : 0,
      !hasFilters(filters) && !isInSeason(book, slug, today) ? 1 : 0,
    ]
    return [{ slug, missing, rank, title: recipe.title }]
  })

  return results
    .sort((a, b) => {
      const index = a.rank.findIndex((value, i) => value !== b.rank[i])
      return index < 0 ? a.title.localeCompare(b.title, 'fr') : (a.rank[index] ?? 0) - (b.rank[index] ?? 0)
    })
    .map(({ slug, missing }) => ({ slug, missing }))
}

/** L'adresse est une entrée libre : on ne garde que les valeurs connues. */
export function parseFilters(book: Book, params: URLSearchParams): Filters {
  const list = (key: string, known: object) =>
    (params.get(key) ?? '').split(',').filter((value) => Object.hasOwn(known, value))
  const diet = params.get('regime')
  const maxMinutes = Number(params.get('temps'))
  return {
    text: params.get('q') ?? '',
    types: list('type', book.tags.types),
    origins: list('origine', book.tags.origins),
    themes: list('theme', book.tags.themes),
    diet: diet === 'vegetarien' || diet === 'vegan' ? diet : undefined,
    maxMinutes: MAX_MINUTES.includes(maxMinutes) ? maxMinutes : undefined,
    difficulties: list('niveau', DIFFICULTIES).map((value) => Number(value) as Difficulty),
    inSeason: params.get('saison') === '1',
    favorites: params.get('favoris') === '1',
    ingredients: list('avec', book.ingredients),
    fridge: params.get('frigo') === '1',
  }
}

export function formatFilters(filters: Filters): string {
  const values = {
    q: filters.text,
    type: filters.types.join(),
    origine: filters.origins.join(),
    theme: filters.themes.join(),
    regime: filters.diet ?? '',
    temps: String(filters.maxMinutes ?? ''),
    niveau: filters.difficulties.join(),
    saison: filters.inSeason ? '1' : '',
    favoris: filters.favorites ? '1' : '',
    avec: filters.ingredients.join(),
    frigo: filters.fridge ? '1' : '',
  }
  return new URLSearchParams(Object.entries(values).filter(([, value]) => value)).toString()
}
