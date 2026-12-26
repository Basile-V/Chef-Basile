import { readdirSync, readFileSync } from 'node:fs'
import type { Book } from '../src/types.ts'

const content = new URL('../content/', import.meta.url)

function read(path: string) {
  try {
    return JSON.parse(readFileSync(new URL(path, content), 'utf8'))
  } catch (error) {
    throw new Error(`content/${path} : ${(error as Error).message}`)
  }
}

export function loadBook(): Book {
  const files = readdirSync(new URL('recettes/', content)).filter((file) => file.endsWith('.json'))
  return {
    recipes: Object.fromEntries(files.map((file) => [file.slice(0, -'.json'.length), read(`recettes/${file}`)])),
    ingredients: read('ingredients.json'),
    tags: read('tags.json'),
  }
}
