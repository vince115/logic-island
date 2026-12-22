import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

/*
 * ISOLATION-BROWSERS: a learner's page stays in its frame, in the two engines the suite of every other spec does not run
 * in. Each engine keeps a page in by rules of its own, so a pass in Chromium says nothing about them. The job
 * `isolation` of .github/workflows/e2e.yml runs this on main. (This WebKit is Playwright's, not Safari on an iPhone.)
 * With it goes the rule for a message of Firefox's own (engine-noise.ts), which only that browser can show to be right,
 * the images chosen by `sizes` (responsive-images.spec.ts, P1-51), which went wrong in WebKit alone, and the checks on
 * both sides of a breakpoint (one-pixel-resize.spec.ts, P1-56), which went wrong in Firefox alone; and on a zoomed page
 * (page-zoom.spec.ts), in Firefox and the whole Chromium, which can be zoomed as a learner does it.
 * And a learner's page finds its frame at its size when it starts (preview-start.spec.ts, P1-58), in the whole Chromium: the
 * suite's headless shell has no process of its own for a sandboxed frame, which is where that went wrong.
 * The heights the previews keep free (preview-heights.spec.ts) went wrong there too, for the same reason.
 * One size for each engine: WebKit's rules are the same on a desktop, and the job is to take less than ten minutes.
 */
const EACH = ['preview-isolation.spec.ts', 'engine-noise.spec.ts', 'responsive-images.spec.ts', 'one-pixel-resize.spec.ts', 'link-hints-gap.spec.ts'];
export default defineConfig({
  ...base,
  testMatch: EACH,
  testIgnore: [],
  projects: [
    { name: 'mobile-webkit', use: { ...devices['iPhone 13'] } },
    { name: 'desktop-firefox', testMatch: [...EACH, 'page-zoom.spec.ts'], use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 1000 } } },
    // LINK-HINTS: the whole Chromium, which connects early as Chrome does; the headless shell of the other specs never does.
    // The channel is what makes it the whole one: without it a test's `page` is the headless shell's.
    { name: 'whole-chromium', testMatch: ['link-hints.spec.ts', 'page-zoom.spec.ts', 'preview-start.spec.ts', 'preview-heights.spec.ts'], use: { ...devices['Desktop Chrome'], channel: 'chromium', viewport: { width: 1440, height: 1000 } } },
  ],
});
