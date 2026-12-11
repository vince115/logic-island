import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE_BOX_RULE, SITE_MOTION_RULE } from './support/webcode-browser';

/*
 * The page that hosts the web-code frames in the browser tests (tests/support/webcode-browser.ts) has the site's rules
 * that reach a frame element, so a check sizes and resizes a frame as on a lesson page (RWD-1 found the difference: a
 * width that came a frame late). FIX-HYDRATION: they are kept equal to src/app/globals.css, which changed (reduced
 * motion: transitions take 0s), so these tests do not go on reproducing a rule the site no longer has.
 */
describe('the host page of the web-code browser tests', () => {
  const site = readFileSync('src/app/globals.css', 'utf8');
  it.each([['border-box sizing', SITE_BOX_RULE], ['reduced motion', SITE_MOTION_RULE]])('has the site\'s %s rule as it is in globals.css', (_, rule) => {
    expect(site).toContain(rule);
  });
});
