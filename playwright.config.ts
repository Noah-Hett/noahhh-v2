import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against the built, prerendered site (dist/), served by `vite preview`, because the
// issues they guard (snapshot visibility, route preloads, first-load layout shift) only exist in the build.
// `npm run test:e2e` builds first; `npx playwright test` reuses whatever is in dist/.
const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
