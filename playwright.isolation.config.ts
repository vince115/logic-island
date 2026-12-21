import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/*
 * ISOLATION-BROWSERS: a learner's page stays in its frame, in the two engines the suite of every other spec does not run
 * in. Each engine keeps a page in by rules of its own, so a pass in Chromium says nothing about them. The job
 * `isolation` of .github/workflows/e2e.yml runs this on main. (This WebKit is Playwright's, not Safari on an iPhone.)
 * With it goes the rule for a message of Firefox's own (engine-noise.ts), which only that browser can show to be right,
 * and the images chosen by `sizes` (responsive-images.spec.ts, P1-51): what went wrong there went wrong in WebKit alone.
 * One size for each engine: WebKit's rules are the same on a desktop, and the job is to take less than ten minutes.
 */
export default defineConfig({
  ...base,
  testMatch: ['preview-isolation.spec.ts', 'engine-noise.spec.ts', 'responsive-images.spec.ts', 'link-hints-gap.spec.ts'],
  testIgnore: [],
  projects: [
    { name: 'mobile-webkit', use: { ...devices['iPhone 13'] } },
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 1000 } } },
    // LINK-HINTS: the whole Chromium, which connects early as Chrome does; the headless shell of the other specs never does.
    { name: 'whole-chromium', testMatch: 'link-hints.spec.ts', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
  ],
});
