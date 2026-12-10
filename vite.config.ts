import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import basicSsl from '@vitejs/plugin-basic-ssl';

// HTTPS=1 npm run dev → abre com HTTPS local (necessário para GPS e modo offline no celular).
const usarHttps = process.env.HTTPS === '1';

// Endereço base do site. No GitHub Pages o app fica em /vistoria-imoveis/;
// no computador e no Netlify fica na raiz (/). O workflow do GitHub define BASE_PATH.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    ...(usarHttps ? [basicSsl()] : []),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Vistoria de Imóveis',
        short_name: 'Vistoria',
        description: 'Vistoria de entrada e saída de imóveis para locação',
        lang: 'pt-BR',
        theme_color: '#1e3a5f',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // O gerador de PDF é grande; aumentamos o limite para ele também ficar disponível offline.
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: `${base}index.html`,
      },
    }),
  ],
  build: {
    chunkSizeWarningLimit: 1500, // o gerador de PDF é grande, mas só carrega ao gerar o laudo
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
