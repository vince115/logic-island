import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/*
 * ISOLATION-BROWSERS: a learner's page stays in its frame, in the two engines the suite of every other spec does not run
 * in. Each engine keeps a page in by rules of its own, so a pass in Chromium says nothing about them. The job
 * `isolation` of .github/workflows/e2e.yml runs this on main. (This WebKit is Playwright's, not Safari on an iPhone.)
 */
export default defineConfig({
  ...base,
  testMatch: 'preview-isolation.spec.ts',
  projects: [
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile-webkit', use: { ...devices['iPhone 13'] } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 1000 } } },
  ],
});
