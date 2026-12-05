// @ts-check
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'
import vercel from '@astrojs/vercel'
import sitemap from '@astrojs/sitemap'
import { archiveDirectoryIndexPlugin } from './scripts/archive/vite-plugin-archive-indexes.mjs'

// Rutas con `noindex`: fuera del sitemap para no mandar señales contradictorias.
const NOINDEX_PATHS = ['/pronosticos', '/overlay']

export default defineConfig({
  output: 'server',

  // Las URLs canónicas no llevan barra final (vercel.json redirige `/x/` → `/x`).
  // Sin esto, el sitemap listaba `/x/` y cada entrada era una redirección.
  trailingSlash: 'never',

  // URLs antiguas de artistas por id de Spotify → slug canónico.
  redirects: {
    '/artistas/0UWZUmn7sybxMCqrw9tGa7': { status: 301, destination: '/artistas/juanes' },
    '/artistas/2R21vXR83lH98kGeO99Y66': { status: 301, destination: '/artistas/anuel-aa' },
    '/artistas/4F4pp8NUW08JuXwnoxglpN': { status: 301, destination: '/artistas/bad-gyal' },
    '/artistas/0eHQ9o50hj6ZDNBt6Ys1sD': { status: 301, destination: '/artistas/yandel' },
    '/artistas/1y6tVxTqgNfqxTayfohSKJ-0IEzMvarfVycBJAXjjEZOL': {
      status: 301,
      destination: '/artistas/lucho-rk-la-pantera',
    },
  },

  vite: {
    plugins: [tailwindcss(), archiveDirectoryIndexPlugin()],
  },

  build: {
    inlineStylesheets: 'auto',
  },

  // imageService: las pocas imágenes de astro:assets (artistas) se optimizan
  // vía Vercel Image Optimization en lugar de sharp, que pesaba ~16 MB dentro
  // de la función serverless solo para el endpoint runtime /_image que ninguna
  // ruta usa (todas las páginas con imágenes locales son prerender).
  // `formats`: Vercel negocia AVIF (más ligero) con los navegadores que lo
  // aceptan y cae a WebP en el resto. `sizes` son los anchos por defecto.
  adapter: vercel({
    imageService: true,
    imagesConfig: {
      sizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
      domains: [],
      formats: ['image/avif', 'image/webp'],
    },
  }),

  integrations: [
    sitemap({
      filter: (page) => {
        const { pathname } = new URL(page)
        return !NOINDEX_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
      },
    }),
  ],

  site: 'https://www.infolavelada.com/',
})
