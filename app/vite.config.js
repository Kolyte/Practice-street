import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// VitePWA adds a "service worker": a helper that saves the app's files on the
// phone, so Practice Street still opens with no internet.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*', 'audio/**/*.mp3'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,mp3,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
        // Penny's ElevenLabs code only works online, so don't store it on the phone
        globIgnores: ['**/elevenlabs-*.js'],
      },
      manifest: {
        name: 'Practice Street',
        short_name: 'Practice St',
        description: 'Make your mistakes on Practice Street, not on your real bank.',
        theme_color: '#f2f2f7',
        background_color: '#f2f2f7',
        display: 'standalone',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Keep Penny's ElevenLabs code in its own file, loaded only when someone talks to her
        manualChunks: (id) => (/node_modules\/(@elevenlabs|livekit)/.test(id) ? 'elevenlabs' : undefined),
      },
    },
  },
  // While developing, send /api requests to the tutor server (server/index.js)
  server: {
    proxy: { '/api': 'http://localhost:3001' },
  },
  preview: {
    proxy: { '/api': 'http://localhost:3001' },
  },
})
