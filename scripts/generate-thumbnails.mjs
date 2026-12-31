import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { encodeAvif } from './avif.mjs'
import { getRecentPodcastEpisodes } from './podcast-feed.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_DIR = path.join(__dirname, '../public')

const PODCAST_THUMBNAILS_DIR = path.join(__dirname, '.cache/podcast-thumbs')

const STATIC_THUMBNAILS = []
const imageOptions = { maxPixels: 16_777_216 }

async function fileExists(filePath) {
  return fs.access(filePath).then(
    () => true,
    () => false,
  )
}

async function writeModernFormats(inputBuffer, outputBasePath) {
  await Promise.all([
    new Bun.Image(inputBuffer, imageOptions).webp({ quality: 82 }).write(`${outputBasePath}.webp`),
    encodeAvif(new Bun.Image(inputBuffer, imageOptions), 55).then((bytes) =>
      Bun.write(`${outputBasePath}.avif`, bytes),
    ),
  ])
}

async function generateStaticThumbnails() {
  console.log('\n→ Miniaturas locales')

  for (const relativePath of STATIC_THUMBNAILS) {
    const inputPath = path.join(PUBLIC_DIR, relativePath)
    const outputPath = inputPath.replace(/\.webp$/, '.avif')

    if (await fileExists(outputPath)) {
      console.log(`  ${relativePath} · avif ya existe`)
      continue
    }

    await Bun.write(outputPath, await encodeAvif(new Bun.Image(inputPath), 55))
    console.log(`  ${relativePath} · avif generado`)
  }
}

function getThumbnailCandidates(videoId) {
  return [
    `https://i.ytimg.com/vi_webp/${videoId}/maxresdefault.webp`,
    `https://i.ytimg.com/vi_webp/${videoId}/sddefault.webp`,
    `https://i.ytimg.com/vi_webp/${videoId}/hqdefault.webp`,
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
  ]
}

async function fetchThumbnail(videoId) {
  for (const url of getThumbnailCandidates(videoId)) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000) })
      if (!response.ok) continue

      const buffer = await response.bytes()
      const metadata = await new Bun.Image(buffer, imageOptions).metadata()

      // YouTube serves a tiny placeholder when maxresdefault does not exist.
      if (metadata.width === 120 && metadata.height === 90) continue

      return { buffer, source: url, width: metadata.width, height: metadata.height }
    } catch {
      // Try the next candidate.
    }
  }

  throw new Error(`No se pudo descargar una miniatura válida para ${videoId}`)
}

const PODCAST_CONCURRENCY = 6

async function mapPool(items, concurrency, fn) {
  const limit = Math.min(concurrency, items.length)
  let nextIndex = 0

  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex++
        await fn(items[index], index)
      }
    }),
  )
}

async function processPodcastEpisode(episode) {
  if (!/^[\w-]{11}$/.test(episode.videoId)) throw new Error('Identificador de vídeo no válido')
  const outputBasePath = path.join(PODCAST_THUMBNAILS_DIR, episode.videoId)
  const webpPath = `${outputBasePath}.webp`
  const avifPath = `${outputBasePath}.avif`

  if ((await fileExists(webpPath)) && (await fileExists(avifPath))) {
    console.log(`  ${episode.videoId} · ya existe`)
    return
  }

  const thumbnail = await fetchThumbnail(episode.videoId)
  await writeModernFormats(thumbnail.buffer, outputBasePath)

  console.log(
    `  ${episode.videoId} · ${thumbnail.width}x${thumbnail.height} desde ${
      new URL(thumbnail.source).pathname
    }`,
  )
}

async function generatePodcastThumbnails() {
  console.log('\n→ Miniaturas del podcast')

  await fs.mkdir(PODCAST_THUMBNAILS_DIR, { recursive: true })

  const episodes = await getRecentPodcastEpisodes()
  if (episodes.length === 0) {
    console.log('  No hay episodios recientes')
    return
  }

  await mapPool(episodes, PODCAST_CONCURRENCY, processPodcastEpisode)
}

await generateStaticThumbnails()

try {
  await generatePodcastThumbnails()
} catch (error) {
  console.warn(`\n⚠ No se pudieron regenerar las miniaturas del podcast: ${error.message}`)
  console.warn('  Se mantienen las miniaturas existentes en caché.')

  const cachedFiles = await fs.readdir(PODCAST_THUMBNAILS_DIR).catch(() => [])
  if (cachedFiles.length === 0) {
    console.error('  No hay miniaturas en caché; abortando.')
    process.exit(1)
  }
}

console.log('\n✔ Miniaturas listas')
