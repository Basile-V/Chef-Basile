// npm run photo -- <recette> <image> : prépare la photo d'un plat pour le site.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'

const [slug = '', image = ''] = process.argv.slice(2)
if (!/^[a-z0-9-]+$/.test(slug) || !existsSync(`content/recettes/${slug}.json`) || !existsSync(image)) {
  console.error('Usage : npm run photo -- <recette> <image>\nLa recette doit exister dans content/recettes/, et l’image être lisible.')
  process.exit(1)
}

const temporary = mkdtempSync(join(tmpdir(), 'photo-'))
try {
  let source = image
  // sharp ne lit pas le HEIC des iPhone, l'outil de macOS si.
  if (/\.hei[cf]$/i.test(image)) {
    source = join(temporary, 'photo.jpg')
    execFileSync('sips', ['-s', 'format', 'jpeg', image, '--out', source], { stdio: 'ignore' })
  }
  // sharp retire toutes les métadonnées, position GPS comprise. autoOrient applique d'abord la rotation.
  const photo = sharp(source).autoOrient()
  let quality = 80
  let large: Buffer
  do {
    large = await photo.clone().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality, mozjpeg: true }).toBuffer()
    quality -= 10
  } while (large.length > 300_000 && quality >= 40)

  writeFileSync(`public/photos/${slug}.jpg`, large)
  await photo.clone().resize(240, 240).jpeg({ quality: 75, mozjpeg: true }).toFile(`public/photos/${slug}-mini.jpg`)
  console.log(`public/photos/${slug}.jpg et ${slug}-mini.jpg créées. Ajouter "photo": true à content/recettes/${slug}.json.`)
} finally {
  rmSync(temporary, { recursive: true })
}
