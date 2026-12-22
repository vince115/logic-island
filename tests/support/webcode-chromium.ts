import type { LaunchOptions } from '@playwright/test';

/** The Chromium of the web-code tests (webcode-browser.ts), by WEB_CODE_CHROMIUM: the headless shell, or with "whole" the whole one. */
export function chromiumOf(asked: string | undefined): LaunchOptions {
  if (asked === undefined) return {};
  if (asked === 'whole') return { channel: 'chromium' };
  throw new Error(`WEB_CODE_CHROMIUM is "whole" or not set, not "${asked}"`);
}
