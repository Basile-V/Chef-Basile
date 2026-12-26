import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fixture as book } from './fixture.ts'
import { expand, formatAmount, formatMinutes, ingredientName, shoppingList, totalMinutes } from './quantity.ts'

const amount = (list: ReturnType<typeof shoppingList>, id: string) =>
  list.flatMap((aisle) => aisle.items).find((item) => item.ingredient === id)

test('une recette liée se déplie selon ses propres portions', () => {
  // La pâte donne 2 fonds : une tarte de 6 parts en prend la moitié, 9 parts en prennent les trois quarts.
  assert.equal(expand(book, 'tarte')[0]?.qty, 250)
  assert.equal(expand(book, 'tarte', 9)[0]?.qty, 375)
})

test('le temps total compte la pâte', () => {
  assert.equal(totalMinutes(book, 'tarte'), 150)
  assert.equal(formatMinutes(150), '2 h 30')
  assert.equal(formatMinutes(65), '1 h 05')
  assert.equal(formatMinutes(60), '1 h')
  assert.equal(formatMinutes(45), '45 min')
  assert.equal(formatMinutes(20200), '14 jours')
})

test('quantités lisibles', () => {
  assert.equal(formatAmount(1500, 'g'), '1,5 kg')
  assert.equal(formatAmount(0.75, 'kg'), '750 g')
  assert.equal(formatAmount(187.5, 'g'), '188 g')
  assert.equal(formatAmount(12.5, 'cl'), '12,5 cl')
  assert.equal(formatAmount(150, 'cl'), '1,5 l')
  assert.equal(formatAmount(1 / 3), '0,33')
  assert.equal(formatAmount(1.5, 'gousse'), '1,5 gousse')
  assert.equal(formatAmount(3, 'gousse'), '3 gousses')
  assert.equal(formatAmount(3, 'c. à s.'), '3 c. à s.')
  assert.equal(formatAmount(undefined), '')
})

test('le pluriel commence à 2, sauf derrière une unité', () => {
  assert.equal(ingredientName(book, { ingredient: 'œuf', qty: 1 }), 'œuf')
  assert.equal(ingredientName(book, { ingredient: 'œuf', qty: 1.5 }), 'œuf')
  assert.equal(ingredientName(book, { ingredient: 'œuf', qty: 3 }), 'œufs')
  assert.equal(ingredientName(book, { ingredient: 'pomme', qty: 1.5, unit: 'kg' }), 'pommes')
  assert.equal(ingredientName(book, { ingredient: 'farine', qty: 200, unit: 'g' }), 'farine')
})

test('la liste de courses additionne, convertit et range par rayon', () => {
  const list = shoppingList(book, { tarte: 6, pate: 2, boeuf: 4, 'riz-saute': 2, omelette: 2 })
  assert.deepEqual(list.map((aisle) => aisle.label), ['Frais', 'Épicerie'])
  assert.equal(amount(list, 'beurre')?.amount, '425 g')
  assert.equal(amount(list, 'riz')?.amount, '1,2 kg')
  assert.equal(amount(list, 'œuf')?.name, 'œufs')
  assert.equal(amount(list, 'sel')?.amount, '')
  assert.equal(amount(list, 'eau'), undefined)
})

test('des unités incompatibles restent séparées', () => {
  const mixed = structuredClone(book)
  mixed.recipes.omelette?.ingredients.push({ ingredient: 'pomme', qty: 2 })
  assert.equal(amount(shoppingList(mixed, { tarte: 6, omelette: 2 }), 'pomme')?.amount, '1,5 kg + 2')
})

test('une recette supprimée ne casse pas la liste', () => {
  assert.deepEqual(shoppingList(book, { disparue: 4 }), [])
})
