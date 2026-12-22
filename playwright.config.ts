import { defineConfig, devices } from '@playwright/test';

// E2E runs against the production build (`pnpm build` first), because the service worker
// only exists there.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-chrome', use: { ...devices['Pixel 5'] } }],
  webServer: [
    {
      command: 'pnpm exec vite preview --port 4173 --strictPort',
      url: 'http://localhost:4173',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      // the same build with the "Ask a teacher" server (D77); an empty database every time
      command: 'node scripts/ask-dev.mjs --memory --port 4321',
      url: 'http://localhost:4321',
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
