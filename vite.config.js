import { webcrypto } from 'node:crypto'; if (!globalThis.crypto) { globalThis.crypto = webcrypto; }; if (!global.crypto) { global.crypto = webcrypto; }

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: false,
        type: 'module',
      },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png'],
      manifest: {
        name: 'Cartelera Industrial',
        short_name: 'Cartelera',
        description: 'Sistema de monitoreo industrial en tiempo real',
        theme_color: '#0a0a0f',
        background_color: '#0a0a0f',
        display: 'standalone',
        orientation: 'landscape',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\/api\//,
            handler: 'NetworkOnly',
            options: {
              cacheName: 'api-cache',
            }
          }
        ]
      }
    })
  ],
  server: { 
    port: 5173,
    host: true
  }
});
