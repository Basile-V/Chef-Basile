import type { Book, IngredientLine, Unit } from './types.ts'

/** Déplie une recette en ingrédients, recettes liées comprises, pour un nombre de portions donné. */
export function expand(book: Book, slug: string, servings?: number): IngredientLine[] {
  const recipe = book.recipes[slug]
  if (!recipe) return []
  const factor = (servings ?? recipe.servings.count) / recipe.servings.count
  return recipe.ingredients.flatMap((line) => {
    if ('title' in line) return []
    if ('recipe' in line) return expand(book, line.recipe, line.qty * factor)
    return [scale(line, factor)]
  })
}

export function scale(line: IngredientLine, factor: number): IngredientLine {
  return line.qty === undefined ? line : { ...line, qty: line.qty * factor }
}

/** Préparation, cuisson et repos, recettes liées comprises. */
export function totalMinutes(book: Book, slug: string): number {
  const recipe = book.recipes[slug]
  if (!recipe) return 0
  const { prep, cook = 0, rest = 0 } = recipe.minutes
  return recipe.ingredients.reduce(
    (total, line) => total + ('recipe' in line ? totalMinutes(book, line.recipe) : 0),
    prep + cook + rest,
  )
}

export function formatMinutes(minutes: number) {
  // Au-delà de deux jours (fermentations), les heures ne parlent plus.
  if (minutes >= 2880) return `${Math.round(minutes / 1440)} jours`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`
}

export function formatNumber(value: number) {
  return value.toLocaleString('fr-FR', { maximumFractionDigits: value < 10 ? 2 : value < 100 ? 1 : 0 })
}

// Les unités d'une même famille s'additionnent, converties dans la première.
const FAMILIES: Partial<Record<Unit, { base: Unit; factor: number }>> = {
  g: { base: 'g', factor: 1 },
  kg: { base: 'g', factor: 1000 },
  ml: { base: 'ml', factor: 1 },
  cl: { base: 'ml', factor: 10 },
  l: { base: 'ml', factor: 1000 },
}
const INVARIABLE: Unit[] = ['g', 'kg', 'ml', 'cl', 'l', 'c. à s.', 'c. à c.']

export function formatAmount(qty: number | undefined, unit?: Unit): string {
  if (qty === undefined) return ''
  if (!unit) return formatNumber(qty)
  if (unit === 'g' && qty >= 1000) return `${formatNumber(qty / 1000)} kg`
  if (unit === 'kg' && qty < 1) return `${formatNumber(qty * 1000)} g`
  if (unit === 'ml' && qty >= 1000) return `${formatNumber(qty / 1000)} l`
  if (unit === 'ml' && qty >= 10) return `${formatNumber(qty / 10)} cl`
  if (unit === 'cl' && qty >= 100) return `${formatNumber(qty / 100)} l`
  if (unit === 'l' && qty < 1) return `${formatNumber(qty * 100)} cl`
  return `${formatNumber(qty)} ${unit}${qty >= 2 && !INVARIABLE.includes(unit) ? 's' : ''}`
}

/** En français, le pluriel commence à 2 : « 1,5 oignon », mais « 1,5 kg de pommes ». */
export function ingredientName(book: Book, { ingredient, qty, unit }: IngredientLine) {
  const plural = book.ingredients[ingredient]?.plural
  return plural && (unit || (qty ?? 1) >= 2) ? plural : ingredient
}

export type ShoppingItem = { ingredient: string; name: string; amount: string }
export type ShoppingAisle = { label: string; items: ShoppingItem[] }

/** Additionne les ingrédients de plusieurs recettes (slug et portions), rangés par rayon. */
export function shoppingList(book: Book, selection: Record<string, number>): ShoppingAisle[] {
  const lines = Object.entries(selection).flatMap(([slug, servings]) => expand(book, slug, servings))
  const byIngredient = Map.groupBy(lines, (line) => line.ingredient)
  // L'eau du robinet n'a rien à faire dans une liste de courses.
  byIngredient.delete('eau')

  const items = [...byIngredient].map(([ingredient, group]) => {
    const totals = new Map<Unit | undefined, number>()
    for (const { qty, unit } of group) {
      if (qty === undefined) continue
      const { base, factor } = (unit && FAMILIES[unit]) ?? { base: unit, factor: 1 }
      totals.set(base, (totals.get(base) ?? 0) + qty * factor)
    }
    const sums = [...totals].map(([unit, qty]) => ({ ingredient, unit, qty }))
    const plural = sums.find((sum) => ingredientName(book, sum) !== ingredient)
    return {
      ingredient,
      name: plural ? ingredientName(book, plural) : ingredient,
      amount: sums.map(({ qty, unit }) => formatAmount(qty, unit)).join(' + '),
    }
  })

  return Object.entries(book.tags.aisles)
    .map(([aisle, label]) => ({
      label,
      items: items
        .filter(({ ingredient }) => book.ingredients[ingredient]?.aisle === aisle)
        .sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    }))
    .filter(({ items }) => items.length > 0)
}
