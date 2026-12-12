// The gallery shares a canvas scene across tabs. Keep the executable bundle
// small and let the browser load each photo or film only when needed.
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'
import sharp from 'sharp'
import { localize } from '../portfolio/localize.mjs'

const project = fileURLToPath(new URL('../', import.meta.url))
const output = join(project, 'public/portfolio')
const read = name => readFile(join(project, 'portfolio', name), 'utf8')
const json = async name => JSON.parse(await read(name + '.json'))
const bundle = async (dir, names, ext) =>
  (await Promise.all(names.split(' ').map(name => read(dir + '/' + name + '.' + ext)))).join('\n')

const media = {
  rotaSheet: '/images/agent/portfolio-agent-spritesheet.webp',
  g1: '/portfolio/media/operator-robot.jpg',
  pov: '/portfolio/media/global-zoom-view.jpg',
  cycle: '/portfolio/media/tour-photo.jpg',
}
for (const filename of (await readdir(join(output, 'media'))).sort()) {
  const match = /^(?:asset-(.+)\.webp|map-(\d)\.webp)$/.exec(filename)
  if (match) media[match[1] || 'moon' + match[2]] = '/portfolio/media/' + filename
}
for (const film of ['wave', 'leap', 'journey']) {
  const url = '/portfolio/media/' + film
  media[film] = url + '.mp4'
  media[film + 'Alt'] = url + '.webm'
  media[film + 'Poster'] = url + '-poster.jpg'
}
const sizes = {}
for (const [key, path] of Object.entries(media)) {
  if (!/\.(png|webp|jpg)$/.test(path)) continue
  const { width, height } = await sharp(join(project, 'public', path)).metadata()
  sizes[key] = [width, height]
}

const db = await json('works')
for (const {id, image} of Object.values(db).flat()) {
  if (image && !media[id]) throw new Error('Missing portfolio photo for ' + id)
}
const base = { works: db, viewingNotes: await json('viewingNotes'), identity: await json('identity'), record: await json('record') }
const scripts = await bundle('scripts', 'archive-ui orbit-photos orbit-splats orbit-panorama orbit-rota orbit-kit orbit-dock film-world birth system spiral map-globes universe detail-finish starlight atlas-main', 'js')
const search = await read('scripts/rota-search.js')
for (const locale of ['en', 'ja']) {
  const isEn = locale === 'en'
  const data = { sizes, isEn, locale, media: {
    ...media,
    apple: `/images/badges/app-store-${locale}-black.svg`,
    google: `/images/badges/google-play-${locale}.png`,
  } }
  for (const [key, value] of Object.entries(base)) {
    data[key] = isEn ? localize(value, await json('en/' + key)) : value
  }
  // Keep the logo association independent of the display language.
  data.activityLogos = base.record.Experience.map(item => item.title)
  const js = [
    "(() => { 'use strict'",
    'const {media, sizes, isEn, locale, works:db, viewingNotes, identity:profile, record:records, activityLogos} = ' + JSON.stringify(data),
    'const tr = (ja, en) => isEn ? en : ja',
    scripts.replace('/*SEARCH*/', () => search),
    '})()',
  ].join('\n')
  const filename = isEn ? 'site.en.js' : 'site.js'
  new Script(js, {filename})
  await writeFile(join(output, filename), js)
}
