import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Chess Practice',
        short_name: 'Chess',
        description: 'Chess lessons, puzzles and opening trainer for kids and grown-ups',
        theme_color: '#2b2d42',
        background_color: '#f7f3e9',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/puzzles/'),
            handler: 'CacheFirst',
            options: { cacheName: 'puzzles', expiration: { maxEntries: 200 } },
          },
        ],
        globIgnores: ['puzzles/**'],
      },
    }),
  ],
});
