import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/*
 * The whole suite in the two other engines, for a run by hand; CI does not run it (e2e.yml runs only what
 * playwright.isolation.config.ts names there). This WebKit is Playwright's, not Safari on a Mac or an iPhone.
 * A trace keeps no snapshots: its picture of the whole page at every step takes WebKit about 1.5 s before and after each
 * step on KUB14 (17,300 elements), so three of that lesson's tests ran out of their 30 s with it, and took 1.5 s without
 * (measured 2026-12-23).
 */
export default defineConfig({
  ...base,
  use: { ...base.use, trace: { mode: 'retain-on-failure', snapshots: false } },
  projects: [
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 1000 } } },
  ],
});
