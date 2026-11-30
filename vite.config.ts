import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: [
        'favicon.svg',
        'og-cover.png',
        'icons/*.png',
        'media/higgsfield/*.jpg',
        'media/demo/*.jpg',
        'media/garage/*.jpg',
      ],
      manifest: {
        name: 'Infricar',
        short_name: 'Infricar',
        description:
          "Keep your car's value, service dates, fuel costs and documents in one place.",
        theme_color: '#050507',
        background_color: '#050507',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['automotive', 'productivity', 'utilities'],
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Garage reveal',
            short_name: 'Garage',
            url: '/app?tab=garage',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Explore the demo',
            short_name: 'Demo',
            url: '/demo',
            icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'],
        // The FCM worker has its own scope and must never be precached as an
        // app asset, or Workbox would install it at "/" and replace itself.
        globIgnores: ['firebase-messaging-sw.js'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            urlPattern: /\/media\/higgsfield\/.*\.(?:mp4|webm)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'carvia-cinema',
              expiration: { maxEntries: 6, maxAgeSeconds: 60 * 60 * 24 * 30 },
              rangeRequests: true,
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) {
            return 'vendor-motion';
          }
          if (id.includes('@react-spring') || id.includes('@use-gesture')) {
            return 'vendor-interaction';
          }
          if (id.includes('@supabase')) return 'vendor-supabase';
          if (id.includes('firebase') || id.includes('@firebase')) return 'vendor-firebase';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('recharts')) return 'vendor-charts';
          if (id.includes('jspdf') || id.includes('html2canvas') || id.includes('pdf-lib')) {
            return 'vendor-pdf';
          }
          if (id.includes('tesseract')) return 'vendor-ocr';
          if (id.includes('react-router')) return 'vendor-router';
          if (id.includes('/node_modules/react-dom/')) return 'vendor-react';
          if (id.includes('/node_modules/react/')) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
});
