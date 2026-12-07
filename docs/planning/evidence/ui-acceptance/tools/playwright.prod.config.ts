import { defineConfig, devices } from '@playwright/test';
// Scratch only: the repository's E2E against the Production site (no local server).
export default defineConfig({
  testDir: './e2e', fullyParallel: false, retries: 0, workers: 2,
  use: { baseURL: 'https://logic-island-psi.vercel.app', reducedMotion: 'reduce', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile-chromium', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
});
