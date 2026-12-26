// npm run find-photo -- <mots ou Category:Nom> : cherche des photos libres sur Wikimedia Commons.
// Télécharge les aperçus dans import/photos/ et affiche auteur, licence et adresses. Développement seulement.
import { mkdirSync, writeFileSync } from 'node:fs'

const query = process.argv.slice(2).join(' ').trim()
if (!query) {
  console.error('Usage : npm run find-photo -- <mots, de préférence en anglais>')
  process.exit(1)
}

type Meta = Record<string, { value: string } | undefined>
type Info = { url: string; thumburl: string; descriptionurl: string; width: number; height: number; mime: string; extmetadata: Meta }
type Page = { index?: number; title: string; imageinfo?: Info[] }

const headers = { 'User-Agent': 'recipe-photo-finder/1.0' }
// Réutilisation et modification permises. Exclut les licences NC, ND et tout ce qui n'est pas reconnu.
const FREE = /^(cc0|public domain|pdm|cc by(-sa)? \d)/i
const plain = (html = '') =>
  html.replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim()

async function get(url: string) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, { headers })
    if (response.ok) return response
    // Commons limite le débit : on attend le délai demandé, puis on abandonne plutôt que d'insister.
    const delay = Number(response.headers.get('retry-after')) || 5
    if (response.status !== 429 || attempt === 3 || delay > 30) {
      throw new Error(`Commons répond ${response.status}${response.status === 429 ? ` : réessayer dans ${delay} s` : ''}`)
    }
    await new Promise((resolve) => setTimeout(resolve, delay * 1000))
  }
}

const params = new URLSearchParams({
  action: 'query', format: 'json', formatversion: '2',
  // Une catégorie est mieux triée, et répond même quand la recherche de Commons est surchargée.
  ...(query.startsWith('Category:')
    ? { generator: 'categorymembers', gcmtitle: query, gcmtype: 'file', gcmlimit: '50' }
    : { generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '20' }),
  prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '500',
  iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
})
const { query: found, error } = (await (await get(`https://commons.wikimedia.org/w/api.php?${params}`)).json()) as {
  query?: { pages: Page[] }
  error?: { info: string }
}
if (error) throw new Error(`Commons : ${error.info}`)

const photos = (found?.pages ?? [])
  .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
  .flatMap(({ title, imageinfo }) => (imageinfo?.[0] ? [{ title, ...imageinfo[0] }] : []))
  .filter(({ mime, width, extmetadata }) =>
    mime === 'image/jpeg' && width >= 1000 && FREE.test(extmetadata.LicenseShortName?.value ?? ''))
  .slice(0, 8)
if (photos.length === 0) console.log('Aucune photo libre trouvée. Essayer d’autres mots.')

mkdirSync('import/photos', { recursive: true })
const slug = query.toLowerCase().replace(/[^a-z0-9]+/g, '-')
for (const [index, photo] of photos.entries()) {
  const preview = `import/photos/${slug}-${index + 1}.jpg`
  writeFileSync(preview, Buffer.from(await (await get(photo.thumburl)).arrayBuffer()))
  console.log(
    [
      `${index + 1}. ${photo.title.replace(/^File:/, '')} (${photo.width}×${photo.height})`,
      `   aperçu  : ${preview}`,
      `   auteur  : ${plain(photo.extmetadata.Artist?.value) || 'inconnu'}`,
      `   licence : ${photo.extmetadata.LicenseShortName?.value}`,
      `   page    : ${photo.descriptionurl}`,
      // La version 1280 px suffit au site et ménage Commons.
      `   image   : ${(photo.width > 1280 ? photo.thumburl.replace('/500px-', '/1280px-') : photo.url).split('?')[0]}`,
    ].join('\n'),
  )
}
