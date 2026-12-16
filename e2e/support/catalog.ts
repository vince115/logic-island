import { expect, type Page } from '@playwright/test';

/**
 * Opens the lesson lists of /curriculum the way a learner does, folded away since 2026-12-16: `island`'s by its heading,
 * or every list by 全部展開. A closed list's rows and links are in the page but not shown, so getByRole finds none of
 * them and they cannot be pressed. Returns once the lists are shown.
 */
export async function openLists(page: Page, island?: string) {
  if (island) await page.locator(`#island-${island}`).click();
  else await page.getByRole('button', { name: '全部展開' }).first().click();
  const lists = page.locator(island ? `details[data-list="${island}"]` : 'details[data-list]');
  for (const list of await lists.all()) await expect(list.locator('ol').first()).toBeVisible();
}
