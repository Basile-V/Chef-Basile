// Après le build : une page HTML par recette. Les messageries lisent son titre et sa photo sans exécuter React.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { loadEnv } from 'vite'
import { loadBook } from './load.ts'

const site = loadEnv('production', '.').VITE_SITE_URL
if (!site) throw new Error('VITE_SITE_URL absent de .env')
if (site.endsWith('.example')) console.warn('Attention : VITE_SITE_URL est provisoire, les aperçus de partage n’auront pas d’image.')

const template = readFileSync('dist/index.html', 'utf8')
const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')

function replace(html: string, pattern: RegExp, value: string) {
  if (!pattern.test(html)) throw new Error(`index.html : ${pattern} introuvable`)
  // Une fonction, car « $ » a un sens particulier dans un texte de remplacement.
  return html.replace(pattern, (_, before: string, after: string) => before + escape(value) + after)
}

mkdirSync('dist/recettes', { recursive: true })
const { recipes } = loadBook()
for (const [slug, { title, description, photo }] of Object.entries(recipes)) {
  const values: [RegExp, string][] = [
    [/(<title>).*(<\/title>)/, `${title} · Chef Basile`],
    [/(name="description" content=").*?(")/, description],
    [/(property="og:title" content=").*?(")/, title],
    [/(property="og:description" content=").*?(")/, description],
    [/(property="og:url" content=").*?(")/, `${site}/recettes/${slug}`],
    [/(property="og:image" content=").*?(")/, photo ? `${site}/photos/${slug}.jpg` : `${site}/icon-512.png`],
  ]
  writeFileSync(`dist/recettes/${slug}.html`, values.reduce((html, [pattern, value]) => replace(html, pattern, value), template))
}
console.log(`${Object.keys(recipes).length} pages de recette écrites`)
