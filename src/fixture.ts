import type { Book } from './types.ts'

/** Petit livre stable pour les tests : le vrai contenu peut changer sans les casser. */
export const fixture: Book = {
  tags: {
    types: { dessert: 'Dessert', plat: 'Plat', 'pate-de-base': 'Pâte de base' },
    origins: { francaise: 'Française', asiatique: 'Asiatique' },
    themes: { fromage: 'Fromage', fruits: 'Fruits' },
    aisles: { frais: 'Frais', epicerie: 'Épicerie' },
  },
  ingredients: {
    farine: { aisle: 'epicerie' },
    beurre: { aisle: 'frais', animal: 'produit' },
    pomme: { aisle: 'frais', plural: 'pommes' },
    œuf: { aisle: 'frais', plural: 'œufs', animal: 'produit' },
    bœuf: { aisle: 'frais', animal: 'chair' },
    riz: { aisle: 'epicerie' },
    coriandre: { aisle: 'frais' },
    lait: { aisle: 'frais', animal: 'produit' },
    sel: { aisle: 'epicerie', staple: true },
    eau: { aisle: 'epicerie', staple: true },
  },
  recipes: {
    pate: {
      title: 'Pâte brisée', description: '-', type: 'pate-de-base', origin: 'francaise', themes: [], difficulty: 1,
      minutes: { prep: 15, rest: 60 }, servings: { count: 2, unit: 'fonds' },
      ingredients: [
        { ingredient: 'farine', qty: 500, unit: 'g' },
        { ingredient: 'beurre', qty: 250, unit: 'g' },
        { ingredient: 'eau', qty: 10, unit: 'cl' },
      ],
      steps: ['-'],
    },
    tarte: {
      title: 'Tarte aux pommes', description: '-', type: 'dessert', origin: 'francaise', themes: ['fruits'],
      seasons: ['automne', 'hiver'], difficulty: 2, minutes: { prep: 30, cook: 45 }, servings: { count: 6, unit: 'parts' },
      ingredients: [
        { recipe: 'pate', qty: 1 },
        { title: 'Garniture' },
        { ingredient: 'pomme', qty: 1.5, unit: 'kg' },
        { ingredient: 'beurre', qty: 50, unit: 'g' },
      ],
      steps: ['-'],
    },
    omelette: {
      title: 'Omelette', description: '-', type: 'plat', origin: 'francaise', themes: ['fromage'], difficulty: 1,
      minutes: { prep: 10 }, servings: { count: 2, unit: 'personnes' },
      ingredients: [{ ingredient: 'œuf', qty: 4 }, { ingredient: 'lait', qty: 5, unit: 'cl' }, { ingredient: 'sel' }],
      steps: ['-'],
    },
    'riz-saute': {
      title: 'Riz sauté', description: '-', type: 'plat', origin: 'asiatique', themes: [], difficulty: 1,
      minutes: { prep: 10, cook: 10 }, servings: { count: 2, unit: 'personnes' },
      ingredients: [{ ingredient: 'riz', qty: 200, unit: 'g' }, { ingredient: 'coriandre', optional: true }],
      steps: ['-'],
    },
    boeuf: {
      title: 'Bœuf au riz', description: '-', type: 'plat', origin: 'asiatique', themes: [], seasons: ['ete'], difficulty: 3,
      minutes: { prep: 20, cook: 10 }, servings: { count: 4, unit: 'personnes' },
      ingredients: [{ ingredient: 'bœuf', qty: 500, unit: 'g' }, { ingredient: 'riz', qty: 1, unit: 'kg' }],
      steps: ['-'],
    },
  },
}
