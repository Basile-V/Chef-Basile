import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { test } from 'node:test'
import { loadBook } from '../scripts/load.ts'
import { words } from './search.ts'
import { SEASONS, UNITS } from './types.ts'

// Les JSON n'ont pas de type vérifié : ce fichier est leur seul contrôle.
const book = loadBook()
const photos = new URL('../public/photos/', import.meta.url)
type Data = Record<string, unknown>

const isText = (value: unknown) => typeof value === 'string' && value.trim() !== ''
const isPositive = (value: unknown) => typeof value === 'number' && value > 0
const isTexts = (value: unknown) => Array.isArray(value) && value.length > 0 && value.every(isText)
const isOneOf = (list: readonly unknown[]) => (value: unknown) => list.includes(value)
const isListOf = (list: readonly unknown[]) => (value: unknown) =>
  Array.isArray(value) && value.every(isOneOf(list)) && new Set(value).size === value.length

type Check = [valid: (value: unknown) => boolean, expected: string]
const oneOf = (list: readonly unknown[]): Check => [isOneOf(list), `une valeur parmi ${list.join(', ')}`]
const listOf = (list: readonly unknown[]): Check => [isListOf(list), `une liste sans doublon parmi ${list.join(', ')}`]
const text: Check = [isText, 'un texte non vide']
const positive: Check = [isPositive, 'un nombre positif']
const flag: Check = [(value) => value === true, 'true, ou rien']

function check(where: string, data: unknown, required: Record<string, Check>, optional: Record<string, Check> = {}) {
  if (typeof data !== 'object' || data === null) return [`${where} : objet attendu`]
  const errors = Object.keys(data)
    .filter((key) => !(key in required) && !(key in optional))
    .map((key) => `${where} : champ inconnu « ${key} »`)
  for (const [key, [valid, expected]] of Object.entries({ ...required, ...optional })) {
    const value = (data as Data)[key]
    if (value === undefined ? key in required : !valid(value)) {
      errors.push(`${where} : « ${key} » doit être ${expected} (reçu : ${JSON.stringify(value)})`)
    }
  }
  return errors
}

function checkLine(where: string, line: Data) {
  if ('title' in line) return check(where, line, { title: text })
  if ('recipe' in line) {
    return check(where, line, { recipe: oneOf(Object.keys(book.recipes)), qty: positive }, { note: text })
  }
  const known: Check = [
    (value) => typeof value === 'string' && Object.hasOwn(book.ingredients, value),
    'un ingrédient de content/ingredients.json, au singulier',
  ]
  return check(where, line, { ingredient: known }, { qty: positive, unit: oneOf(UNITS), note: text, optional: flag })
}

const fail = (errors: string[]) => assert.equal(errors.length, 0, `\n${errors.join('\n')}`)

test('chaque recette respecte le format', () => {
  const { types, origins, themes } = book.tags
  const errors = Object.entries(book.recipes).flatMap(([slug, recipe]) => {
    const file = `content/recettes/${slug}.json`
    const lines: unknown = recipe.ingredients
    return [
      ...(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? [] : [`${file} : nom de fichier attendu en minuscules-et-tirets`]),
      ...check(
        file,
        recipe,
        {
          title: text,
          description: text,
          type: oneOf(Object.keys(types)),
          themes: listOf(Object.keys(themes)),
          difficulty: oneOf([1, 2, 3]),
          minutes: [(value) => typeof value === 'object', 'un objet'],
          servings: [(value) => typeof value === 'object', 'un objet'],
          ingredients: [(value) => Array.isArray(value) && value.length > 0, 'une liste non vide'],
          steps: [isTexts, 'une liste de textes'],
        },
        {
          origin: oneOf(Object.keys(origins)),
          seasons: listOf(SEASONS),
          photo: flag,
          photoCredit: [(value) => typeof value === 'object', 'un objet'],
          source: text,
          tips: [isTexts, 'une liste de textes'],
        },
      ),
      ...check(`${file} minutes`, recipe.minutes, { prep: positive }, { cook: positive, rest: positive }),
      ...check(`${file} servings`, recipe.servings, { count: positive, unit: text }),
      ...(recipe.photoCredit
        ? check(`${file} photoCredit`, recipe.photoCredit, {
            author: text,
            license: [(value) => typeof value === 'string' && /^(CC0|Public domain|CC BY(-SA)? \d\.\d)$/.test(value), 'une licence libre'],
            url: [(value) => typeof value === 'string' && value.startsWith('https://'), 'une adresse https'],
          })
        : []),
      ...(recipe.photoCredit && !recipe.photo ? [`${file} : « photoCredit » sans « photo »`] : []),
      ...(Array.isArray(lines) ? lines.flatMap((line, i) => checkLine(`${file} ingrédient ${i + 1}`, line)) : []),
    ]
  })
  fail(errors)
})

test('aucune quantité dans les étapes : elle serait fausse après un changement de portions', () => {
  const units = UNITS.map((unit) => unit.replaceAll('.', '\\.')).join('|')
  const quantity = new RegExp(`\\d\\s?(${units})s?(?![\\p{L}])`, 'u')
  fail(
    Object.entries(book.recipes).flatMap(([slug, { steps }]) =>
      steps.filter((step) => quantity.test(step)).map((step) => `content/recettes/${slug}.json : « ${step} »`),
    ),
  )
})

test('les recettes liées ne forment pas de boucle', () => {
  const visit = (slug: string, path: string[]): string[] => {
    if (path.includes(slug)) return [[...path, slug].join(' > ')]
    const lines = book.recipes[slug]?.ingredients ?? []
    return lines.flatMap((line) => ('recipe' in line ? visit(line.recipe, [...path, slug]) : []))
  }
  fail(Object.keys(book.recipes).flatMap((slug) => visit(slug, [])))
})

test('le dictionnaire est valide et sans doublon', () => {
  const seen = new Map<string, string>()
  const errors = Object.entries(book.ingredients).flatMap(([id, ingredient]) => {
    const where = `content/ingredients.json « ${id} »`
    const key = words(id).join(' ')
    const twin = seen.get(key)
    seen.set(key, id)
    return [
      ...(twin ? [`${where} : doublon de « ${twin} »`] : []),
      // La virgule sépare les ingrédients dans l'adresse de la page.
      ...(id.includes(',') ? [`${where} : virgule interdite`] : []),
      ...check(
        where,
        ingredient,
        { aisle: oneOf(Object.keys(book.tags.aisles)) },
        { plural: text, animal: oneOf(['produit', 'chair']), staple: flag },
      ),
    ]
  })
  fail(errors)
})

test('chaque photo est déclarée, légère et sans métadonnées', () => {
  const expected = Object.entries(book.recipes)
    .filter(([, recipe]) => recipe.photo)
    .flatMap(([slug]) => [`${slug}.jpg`, `${slug}-mini.jpg`])
  const errors = expected.filter((file) => !existsSync(new URL(file, photos))).map((file) => `${file} : photo absente`)
  for (const file of readdirSync(photos).filter((name) => !name.startsWith('.'))) {
    const url = new URL(file, photos)
    if (!expected.includes(file)) errors.push(`${file} : aucune recette avec "photo": true`)
    if (statSync(url).size > 300_000) errors.push(`${file} : plus de 300 Ko`)
    // Les métadonnées d'une photo de téléphone contiennent sa position GPS.
    if (/Exif\0\0|http:\/\/ns\.adobe\.com/.test(readFileSync(url, 'latin1'))) errors.push(`${file} : métadonnées présentes`)
  }
  fail(errors)
})
