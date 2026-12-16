import { expect, test, type Page, type Route } from '@playwright/test';
import { lessons } from '@/content/curriculum';
import { WAIT_LIMIT } from '@/components/nav/links-wait';
import { record } from './requests';

/*
 * TERMINAL-PREFETCH (2026-12-16): the island's lessons in the sidebar are fetched ahead once the page's terminal is there, so that
 * they do not share a slow connection with it (src/components/nav/links-wait.ts). Here the files of the page's parts are held at the
 * network: what was fetched meanwhile is seen in the requests. tests/links-wait.test.tsx has the rest (leaving the page, a second one).
 */
const at = (id: string) => `/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`, TERMINAL = at('LNX03'), PLAIN = at('KUB13'), LINKED = at('CICD12');
const terminal = (page: Page) => page.locator('main [data-terminal-exercise] form input[autocapitalize]').first();
/** The drawer of a phone is opened, as a learner does to see the lessons; beside the page they are there already. */
async function openSidebar(page: Page) { const menu = page.getByRole('button', { name: '選單', exact: true }); if (await menu.isVisible()) { await menu.click(); await expect(page.locator('#site-sidebar')).toHaveAttribute('role', 'dialog'); } }
const tree = (page: Page) => page.locator('#site-sidebar nav[aria-label$="目錄"]');
/** The lessons to be seen in the sidebar's list, without this one and those the page links to itself. */
const inSidebar = (page: Page) => tree(page).evaluate(nav => {
  const path = (a: HTMLAnchorElement) => new URL(a.href).pathname, own = new Set([location.pathname, ...[...document.querySelectorAll<HTMLAnchorElement>('main a[href]')].map(path)]), box = nav.parentElement!.getBoundingClientRect();
  return [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="/curriculum/"]')].filter(a => { const r = a.getBoundingClientRect(); return r.height && r.top >= Math.max(0, box.top) && r.bottom <= Math.min(innerHeight, box.bottom); }).map(path).filter(p => !own.has(p));
});

/** Opens the page with every script held that its HTML does not name as its own: the files of its parts. */
async function openHeld(page: Page, path: string, then: (route: Route) => Promise<void> = route => route.continue()) {
  const html = await (await page.request.get(path)).text(), own = new Set([...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1])), held: Route[] = []; let open = false;
  await page.route('**/_next/static/**/*.js', route => { if (open) return then(route); if (own.has(new URL(route.request().url()).pathname)) return route.continue(); held.push(route); });
  const asked = record(page.context()); await page.goto(path); await openSidebar(page);
  // The sidebar's other links have been fetched: so had these, if they were to be. Both are seen by the same observer.
  await expect.poll(() => asked.asked('/learn'), { message: '側欄的其他連結已經先取' }).toBe(true); await page.waitForTimeout(500);
  return { ...asked, held, release: async () => { open = true; await Promise.all(held.splice(0).map(then)); } };
}
const ahead = (paths: string[], fetched: (path: string) => boolean) => paths.filter(fetched);

test.describe('TERMINAL-PREFETCH：側欄的課等終端機好了才先取', () => {
  test.describe('直接開啟', () => {
    test.beforeEach(({ browserName }) => test.skip(browserName !== 'chromium', 'page.route 在 WebKit 攔不住已預先載入的檔案'));

    test('終端機還沒到：側欄的課沒有先取；到了就全部先取，焦點留在原來的連結，終端機可以用', async ({ page }) => {
      const { fetched, held, release } = await openHeld(page, TERMINAL), list = await inSidebar(page); expect(list.length).toBeGreaterThan(1); expect(held.length).toBeGreaterThan(0);
      expect(ahead(list, fetched)).toEqual([]);
      const link = tree(page).locator(`a[href="${list[1]}"]`); await link.focus();
      await release(); await expect(terminal(page)).toBeEnabled();
      await expect.poll(() => list.filter(p => !fetched(p)), { message: '看得到的課都已經先取' }).toEqual([]); await expect(link).toBeFocused();
      // On a phone the open drawer covers the page.
      if (await page.locator('#site-sidebar[role=dialog]').count()) await page.keyboard.press('Escape');
      await terminal(page).fill('pwd'); await terminal(page).press('Enter'); await expect(page.locator('main [data-terminal-exercise] [role=log]').first()).toContainText('/home/');
    });

    test('終端機還沒到就按側欄的課：照樣打開那一課', async ({ page }) => {
      const { fetched, release } = await openHeld(page, TERMINAL), [, next] = await inSidebar(page); expect(fetched(next)).toBe(false);
      const link = tree(page).locator(`a[href="${next}"]`); await link.focus(); await page.keyboard.press('Enter'); await release();
      await expect(page).toHaveURL(next); await expect(page.getByRole('heading', { level: 1 })).toHaveText(lessons.find(l => next === `/curriculum/${l.slug}`)!.title);
    });

    test('終端機下載失敗：說明沒有載入，側欄的課照常先取', async ({ page }) => {
      const { fetched, release } = await openHeld(page, TERMINAL, route => route.fulfill({ status: 404, body: '' })), list = await inSidebar(page); expect(ahead(list, fetched)).toEqual([]);
      await release(); await expect(page.locator('main').getByRole('alert').first()).toContainText('沒有載入成功');
      await expect.poll(() => list.filter(p => !fetched(p)), { message: '看得到的課都已經先取' }).toEqual([]);
    });

    test('終端機一直沒有來：過了時限，側欄的課照常先取', async ({ page }) => {
      await page.clock.install();
      const { fetched, held } = await openHeld(page, TERMINAL), list = await inSidebar(page); expect(ahead(list, fetched)).toEqual([]);
      await page.clock.fastForward(WAIT_LIMIT);
      await expect.poll(() => list.filter(p => !fetched(p)), { message: '看得到的課都已經先取' }).toEqual([]); expect(held.length, '終端機的檔案還沒到').toBeGreaterThan(0);
    });

    test('沒有終端機的頁面：自己的部分還沒到，側欄的課也照常先取，和以前一樣', async ({ page }) => {
      const { fetched, held } = await openHeld(page, PLAIN), list = await inSidebar(page); expect(held.length).toBeGreaterThan(0); expect(list.length).toBeGreaterThan(1);
      await expect.poll(() => list.filter(p => !fetched(p)), { message: '看得到的課都已經先取' }).toEqual([]);
    });
  });

  test('從別的島的連結進入：終端機還沒到，新的島的課沒有先取；到了就先取', async ({ page }) => {
    const { asked, fetched, settled } = record(page.context()); await page.goto(PLAIN);
    const link = page.locator(`main a[href="${LINKED}"]`).first(); await link.scrollIntoViewIfNeeded(); await expect.poll(() => asked(LINKED), { message: '那一頁的資料已經先取' }).toBe(true); await settled(page);
    const held: Route[] = []; let open = false; await page.route('**/_next/static/**/*.js', route => { if (open) return route.continue(); held.push(route); });
    await link.click(); await expect(page).toHaveURL(LINKED); await expect(page.locator('main').getByText('終端機正在載入…').first()).toBeVisible();
    await openSidebar(page); const list = await inSidebar(page); expect(list.length).toBeGreaterThan(1); await page.waitForTimeout(500); expect(ahead(list, fetched)).toEqual([]);
    open = true; await Promise.all(held.splice(0).map(r => r.continue())); await expect(terminal(page)).toBeEnabled();
    await expect.poll(() => list.filter(p => !fetched(p)), { message: '看得到的課都已經先取' }).toEqual([]);
  });
});
