import { expect, type Page } from '@playwright/test';
import { addStyle } from './browser-input';

const SIZES = ['xs', 'sm', 'base', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'] as const;

/**
 * Makes all of the site's text twice as large (TESTING_STATUS: 200% text): headings and the site's header too, not only what a lesson
 * says. Returns once it is (`drawn` says why that is not at once): a page measured before that says nothing about large text, and FE10's
 * passed at random as not too wide. Until 2026-12-17 only the four smaller sizes grew, and 41 lessons with a long word in a heading were
 * wider than a phone without a test that saw it (LARGE-TEXT-ALL).
 */
export async function enlargeText(page: Page) {
  // A probe for each size: with reduced motion, as the tests run, every change takes .01 ms, so one probe given the next size would still have the size before.
  const sizes = () => page.evaluate(names => names.map(name => { const probe = document.createElement('i'); probe.style.fontSize = `var(--text-${name})`; document.body.append(probe); const px = parseFloat(getComputedStyle(probe).fontSize); probe.remove(); return px; }), SIZES);
  const brand = () => page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.site-header .brand')!).fontSize));
  const before = await sizes(), name = await brand();
  expect(new Set(before).size, '九種文字尺寸都讀得到').toBe(SIZES.length);
  await addStyle(page, `:root{${SIZES.map((size, i) => `--text-${size}:${before[i] * 2}px!important`).join(';')}}`);
  expect(await sizes(), '文字已經是兩倍大').toEqual(before.map(px => px * 2));
  expect(await brand(), '文字已經是兩倍大').toBe(name * 2);
}

/**
 * Buttons that lie, in part or whole, outside a box that hides what does not fit: the page is no wider for them, and they cannot be read or
 * pressed. The tab 「JavaScript」 above the code of 93 lessons was one (2026-12-17). A box that scrolls is no such box, and neither is a 3D map: a name there
 * lies where its island is, and the list under the map has every island as a button of its own.
 */
export const cutButtons = (page: Page) => page.evaluate(() => [...document.querySelectorAll('button')].flatMap(button => {
  const at = button.getBoundingClientRect(); if (!at.width || getComputedStyle(button).visibility === 'hidden') return [];
  for (let box = button.parentElement; box && box !== document.body; box = box.parentElement) {
    const style = getComputedStyle(box); if (/auto|scroll/.test(style.overflowX) || style.position === 'fixed' || box.querySelector(':scope > canvas, :scope > div > canvas')) return [];
    if (/hidden|clip/.test(style.overflowX) && at.right > box.getBoundingClientRect().right + 1) return [button.textContent!.trim() || button.getAttribute('aria-label')];
  }
  return [];
}));
