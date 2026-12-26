import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fixture as book } from './fixture.ts'
import { dietOf, formatFilters, parseFilters, search, seasonOf, type Filters, sectionOf } from './search.ts'

const winter = new Date(2026, 11, 26)
const none = parseFilters(book, new URLSearchParams())
const run = (filters: Partial<Filters>, favorites: string[] = []) =>
  search(book, { ...none, ...filters }, favorites, winter)
const slugs = (...args: Parameters<typeof run>) => run(...args).map((result) => result.slug)

test('le texte ignore accents, pluriels et ligatures', () => {
  assert.deepEqual(slugs({ text: 'oeuf' }), ['omelette'])
  assert.deepEqual(slugs({ text: 'ŒUFS' }), ['omelette'])
  assert.deepEqual(slugs({ text: 'pate' }), ['pate'])
  assert.deepEqual(slugs({ text: 'desserts' }), ['tarte'])
  assert.deepEqual(slugs({ text: 'tarte aux pommes' }), ['tarte'])
  assert.deepEqual(slugs({ text: 'pizza' }), [])
})

test('un titre correspondant passe devant un ingrédient, pâte liée comprise', () => {
  assert.deepEqual(slugs({ text: 'riz' }), ['boeuf', 'riz-saute'])
  assert.deepEqual(slugs({ text: 'farine' }), ['pate', 'tarte'])
})

test('« ou » dans une famille, « et » entre familles', () => {
  assert.deepEqual(slugs({ types: ['dessert', 'plat'] }), ['boeuf', 'omelette', 'riz-saute', 'tarte'])
  assert.deepEqual(slugs({ types: ['dessert', 'plat'], origins: ['francaise'] }), ['omelette', 'tarte'])
  assert.deepEqual(slugs({ types: ['dessert'], origins: ['asiatique'] }), [])
})

test('régime déduit des ingrédients, et un plat vegan est aussi végétarien', () => {
  assert.equal(dietOf(book, 'boeuf'), undefined)
  assert.equal(dietOf(book, 'riz-saute'), 'vegan')
  assert.equal(dietOf(book, 'tarte'), 'vegetarien', 'le beurre de la pâte compte')
  assert.deepEqual(slugs({ diet: 'vegan' }), ['riz-saute'])
  assert.deepEqual(slugs({ diet: 'vegetarien' }), ['omelette', 'pate', 'riz-saute', 'tarte'])
})

test('temps, difficulté et favoris', () => {
  assert.deepEqual(slugs({ maxMinutes: 30 }), ['boeuf', 'omelette', 'riz-saute'])
  assert.deepEqual(slugs({ difficulties: [2, 3] }), ['boeuf', 'tarte'])
  assert.deepEqual(slugs({ favorites: true }, ['tarte']), ['tarte'])
})

test('contient tous les ingrédients choisis', () => {
  assert.deepEqual(slugs({ ingredients: ['riz'] }), ['boeuf', 'riz-saute'])
  assert.deepEqual(slugs({ ingredients: ['riz', 'bœuf'] }), ['boeuf'])
})

test('avec ce que j’ai : le moins de manquants d’abord, hors placard et optionnels', () => {
  assert.deepEqual(run({ ingredients: ['riz', 'œuf'], fridge: true }), [
    { slug: 'riz-saute', missing: [] },
    { slug: 'boeuf', missing: ['bœuf'] },
    { slug: 'omelette', missing: ['lait'] },
  ])
})

test('les saisons suivent les mois, et passent devant sans filtre', () => {
  const months = [0, 1, 2, 4, 5, 7, 8, 10, 11].map((month) => seasonOf(new Date(2026, month, 15)))
  assert.deepEqual(months, [
    'hiver', 'hiver', 'printemps', 'printemps', 'ete', 'ete', 'automne', 'automne', 'hiver',
  ])
  assert.equal(slugs({})[0], 'tarte')
  assert.deepEqual(slugs({ inSeason: true }), ['tarte'])
})

test('les filtres survivent à un aller-retour par l’adresse, et l’inconnu est ignoré', () => {
  const filters: Filters = {
    text: 'œuf & lait', types: ['plat'], origins: ['francaise'], themes: ['fromage'], diet: 'vegetarien', maxMinutes: 60,
    difficulties: [1, 2], inSeason: true, favorites: true, ingredients: ['œuf', 'lait'], fridge: true,
  }
  assert.deepEqual(parseFilters(book, new URLSearchParams(formatFilters(filters))), filters)
  assert.deepEqual(parseFilters(book, new URLSearchParams('type=toString&regime=x&temps=7&niveau=9&avec=kryptonite')), none)
})

test('cocktails et pâtes de base ont leur onglet, le reste est dans Recettes', () => {
  assert.equal(sectionOf('cocktail'), '/cocktails')
  assert.equal(sectionOf('pate-de-base'), '/pates')
  assert.equal(sectionOf('plat'), '/')
})
