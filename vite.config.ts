/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';
import pkg from './package.json' with { type: 'json' };

/** "0.0.1 · 00ae592 · 2026-12-20": testers quote it in feedback so a report names its build. */
function buildStamp(): string {
  let sha = 'dev';
  try {
    sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    // not a git checkout: keep "dev"
  }
  return `${pkg.version} · ${sha} · ${new Date().toISOString().slice(0, 10)}`;
}

const THEME = '#0f7c80';

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(buildStamp()) },
  plugins: [
    react(),
    VitePWA({
      // "prompt": a new service worker waits until the user taps "reload" in the update toast.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/*.webp'],
      manifest: {
        name: 'PhysicsGURU',
        short_name: 'PhysicsGURU',
        description: 'A/L භෞතික විද්‍යා අතථ්‍ය විද්‍යාගාරය',
        lang: 'si',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        theme_color: THEME,
        background_color: '#f6f3ec',
        icons: [
          { src: 'icons/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'icons/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache everything needed to play offline: shell, lazy experiment chunks, fonts, icons.
        globPatterns: ['**/*.{js,css,html,woff2,png,webp,svg,webmanifest,json}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // Take control on the very first visit so a student can go offline without reloading.
        // (skipWaiting stays off: later updates still wait for the "reload" toast.)
        clientsClaim: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
  server: { host: true },
  preview: { host: true, port: 4173 },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/server/**/*.test.ts'],
    environment: 'node',
  },
});
