import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}', 'photos/*-mini.jpg'],
        // Ouvrir une photo dans un onglet ne doit pas afficher l'application.
        navigateFallbackDenylist: [/^\/photos\//],
        // Les grandes photos sont gardées une fois vues, puis rafraîchies en arrière-plan.
        runtimeCaching: [
          {
            urlPattern: /\/photos\/.*\.jpg$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'photos', expiration: { maxEntries: 200 } },
          },
        ],
      },
      manifest: {
        name: 'Chef Basile',
        short_name: 'Chef Basile',
        description: 'Les recettes de Basile',
        lang: 'fr',
        display: 'standalone',
        theme_color: '#fbf6ee',
        background_color: '#fbf6ee',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
