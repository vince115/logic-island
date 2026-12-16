import { existsSync, readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { WEB_TEST_NAME } from '@/lib/webcode/lesson';
import { drawn } from './browser-input';
import { settled } from './web-previews';
import { HALF_A_BUTTON, heightAt, HEIGHTS_FILE, movedBy, slowestTimer, type HeightsFile } from '../scripts/preview-heights/marks';

/*
 * CLICK-LOST-B (2026-12-15): a web-code preview began 122 px tall and grew to its page's height, with the test results,
 * the console and the rest coming in below it, so everything under it moved while a lesson loaded: 650 px in the middle
 * one of the 95 lessons with previews, 4,859 px in FE15. A press on 「檢查」 whose button moved away before it was let go
 * did nothing in WebKit. Now each preview has the height it ends with from the start (preview-heights.json, measured by
 * `pnpm preview-heights`; tests/preview-heights.test.ts says when one is out of date).
 *
 * Not from the fonts of the machine: that the kept height is there at the first paint, that nothing gives it back, and that
 * the buttons stay where they are when a page is run again. How far the pages still move depends on the fonts: the last
 * tests hold every lesson to half a button with those of the machine they run on.
 */
const at = (id: string) => `/curriculum/${lessons.find(l => l.lessonId === id)!.slug}`;
const web = lessons.filter(l => curriculum.contents[l.lessonId]?.webCode);
const kept = () => existsSync(HEIGHTS_FILE) ? (JSON.parse(readFileSync(HEIGHTS_FILE, 'utf8')) as HeightsFile).previews : {};
/**
 * How far a button may move when a page is run again. The heights are the tallest of what was measured (the plan's
 * §2): there nothing moves. Firefox, not measured, sets some text a few px taller than those, so a preview there can be
 * that much over its room; what holds there is that a press still lands. How far it was is written on the test.
 */
const near = (browser: string) => browser === 'firefox' ? HALF_A_BUTTON : 1;

/** Every preview's id, width and height now. */
const places = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-web-preview]')].map(p => {
  const of = p.closest<HTMLElement>('[data-web-example], [data-web-exercise]')!, r = p.getBoundingClientRect();
  return { id: (of.dataset.webExample ?? of.dataset.webExercise)!, width: r.width, height: r.height };
}));
/**
 * Where the page's last button is, in every frame since the lesson stood: how far it moves is how far the page moves. One
 * button from the first frame on, as others come in with the previews. The lesson stands when its case boards, which the
 * server sends after the page, are in their places (case-lazy.tsx): in WebKit 38 to 107 ms after the first paint, which is
 * not measured here (KNOWN_ISSUES). Until 2026-12-16 only the kept heights were compared
 * with the last ones, and what was taller while it loaded than when it was done went unseen: 「正在載入 TypeScript 編譯器並
 * 檢查頁面的模組…」, two lines on a phone above an answer of one, moved FE14 by 123 px.
 */
const watchLastButton = (page: Page) => page.addInitScript(() => {
  if (window.top !== window) return;
  const seen: number[] = (window as unknown as { __last: number[] }).__last = [];
  let button: HTMLElement | undefined;
  const look = () => {
    const stands = document.readyState !== 'loading' && ![...document.querySelectorAll('main p')].some(p => p.textContent === '練習正在載入…');
    if (stands && !button?.isConnected) button = [...document.querySelectorAll<HTMLElement>('main button')].filter(b => b.offsetParent).at(-1);
    if (button) { const top = Math.round(button.getBoundingClientRect().top + scrollY); if (top !== seen.at(-1)) seen.push(top); }
    requestAnimationFrame(look);
  };
  look();
});
/** The furthest that button was from where it ended (px, down is positive). */
const lastButtonMoved = (page: Page) => page.evaluate(() => {
  const seen = (window as unknown as { __last: number[] }).__last, end = seen.at(-1)!;
  return { places: seen.length, moved: seen.map(y => end - y).reduce((far, d) => Math.abs(d) > Math.abs(far) ? d : far, 0) };
});
/** What the previews' pages report waits until release(): the lesson is ready, and its previews are as if still loading. */
async function holdReports(page: Page) {
  await page.addInitScript(() => {
    if (window.top !== window) return;
    const w = window as unknown as { __held: MessageEvent[]; __open: boolean; __release: () => void };
    w.__held = []; w.__open = false;
    addEventListener('message', e => {
      if (w.__open || !(e.data as { li?: string } | null)?.li) return;
      e.stopImmediatePropagation(); w.__held.push(e);
    }, true);
    // Chromium keeps a dispatched event stopped, so a new one goes out; Firefox makes none with another window as its source,
    // and there the held one is dispatched again (its first dispatch is over).
    const again = (e: MessageEvent) => { try { return new MessageEvent('message', { data: e.data, origin: e.origin, source: e.source }); } catch { return e; } };
    w.__release = () => { w.__open = true; for (const e of w.__held.splice(0)) dispatchEvent(again(e)); };
  });
  return { arrived: (n: number) => expect.poll(() => page.evaluate(() => (window as unknown as { __held: unknown[] }).__held.length), { timeout: 30_000 }).toBeGreaterThanOrEqual(n),
    release: () => page.evaluate(() => (window as unknown as { __release: () => void }).__release()) };
}

test.afterEach(({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

/** A page with a console and links, one with test results, one with requests and stored data, one drawn smaller, one of a fixed height, a design panel. */
const KINDS = ['WEB03', 'FE12', 'FE10', 'RWD02', 'MOB08', 'UI04', 'WEB12'] as const;
for (const id of KINDS) test(`${id}：還沒載入時，每個預覽就是預留的高度，載入後不縮小`, async ({ page }) => {
  test.setTimeout(90_000);
  let release!: () => void; const released = new Promise<void>(r => { release = r; });
  // As in steady-notes.spec.ts: the preloads are taken out of the document, since WebKit and Firefox do not hold a preloaded script.
  await page.route('**/curriculum/*', async route => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch(), headers = { ...response.headers() }; delete headers.link;
    await route.fulfill({ response, headers, body: (await response.text()).replace(/<link\b[^>]*\bas="script"[^>]*>/g, '') });
  });
  await page.route('**/_next/static/**/*.js', async route => { await released; await route.continue(); });
  await page.goto(at(id), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].every(l => l.sheet));
  await drawn(page);
  const before = await places(page), heights = kept(), content = curriculum.contents[id]!.webCode!;
  expect(before.map(p => p.id).sort()).toEqual([...content.examples, ...content.exercises].map(p => p.id).sort());
  for (const p of before) expect(Math.abs(p.height - heightAt(heights[p.id], p.width)), `${p.id}：寬 ${p.width} px 時高 ${p.height} px`).toBeLessThanOrEqual(1.5);
  release();
  await settled(page);
  const after = await places(page);
  after.forEach((p, i) => expect(p.height, p.id).toBeGreaterThanOrEqual(before[i].height - 1.5));
});

test('按住「檢查」的同時，上面的預覽都載入完成：放開之後照樣開始檢查', async ({ page, browserName }) => {
  const held = await holdReports(page), content = curriculum.contents.WEB03!.webCode!, all = content.examples.length + content.exercises.length;
  await page.goto(at('WEB03'));
  const box = page.locator('[data-web-exercise="web03-ex-anchor"]'), button = box.getByRole('button', { name: '檢查' });
  await expect(button).toBeEnabled();
  await held.arrived(all);
  await button.evaluate(b => b.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const tall = () => page.evaluate(() => document.documentElement.scrollHeight), before = await tall(), place = (await button.boundingBox())!;
  await page.mouse.move(place.x + place.width / 2, place.y + place.height / 2);
  await page.mouse.down();
  await held.release();
  await settled(page);
  const moved = Math.round((await button.boundingBox())!.y - place.y), grew = await tall() - before;
  await page.mouse.up();
  await expect(box.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 15_000 });
  expect(Math.abs(moved), '按鈕移動的距離').toBeLessThanOrEqual(HALF_A_BUTTON);
  // In Firefox the previews above may grow a few px each (see near()); it keeps the button in place by scrolling.
  test.info().annotations.push({ type: 'preview-move', description: JSON.stringify({ test: 'held', browser: browserName, moved, grew }) });
  if (browserName !== 'firefox') expect(grew, '整頁在按住時長高的距離').toBeLessThanOrEqual(HALF_A_BUTTON);
});

/** Where the buttons are in the page: a browser that keeps the place by scrolling would hide a move on the screen. */
const tops = (...buttons: Locator[]) => Promise.all(buttons.map(b => b.evaluate(e => e.getBoundingClientRect().top + scrollY)));
/** A preview's place: its height, how tall its content is by itself, and the frame in it. */
const inside = (box: Locator) => box.locator('[data-web-preview]').evaluate(p => {
  const live = p.firstElementChild as HTMLElement, frame = p.querySelector('iframe')!.getBoundingClientRect(), last = live.lastElementChild!.getBoundingClientRect(), r = live.getBoundingClientRect();
  return { width: r.width, height: r.height, content: last.bottom - r.top, frame: frame.height, under: last.top - frame.bottom };
});
/** A page shorter than any of the lesson's, and one taller than its place but not than a preview may be (WEB_LIMITS.maxHeight). */
const SHORT = '<p>短</p>', LONG = '<div style="height:540px">長</div><p id="end">結尾</p>';
/** After a run: nothing is cut off, the frame is as tall as its page, and the end of the page can be seen in it. */
async function expectWhole(box: Locator) {
  const now = await inside(box), page = box.locator('iframe').contentFrame();
  expect(now.content, '預覽下面的說明沒有超出').toBeLessThanOrEqual(now.height + 1);
  expect(now.under, '說明沒有蓋到頁面').toBeGreaterThanOrEqual(0);
  const end = await page.locator('#end').evaluate(e => ({ bottom: e.getBoundingClientRect().bottom, window: innerHeight, tall: document.documentElement.scrollHeight }));
  expect(end.bottom, '頁面的結尾看得到').toBeLessThanOrEqual(end.window);
  expect(end.tall, '頁面不必在框裡捲動').toBeLessThanOrEqual(end.window);
}

test('範例改短、改長、還原後再執行：改短時按鈕不移動，改長時內容完整，還原後和一開始一樣', async ({ page, browserName }) => {
  test.setTimeout(60_000);
  // The lowest one, so that the long page is sure to need more than its place.
  const heights = kept(), example = curriculum.contents.WEB03!.webCode!.examples.toSorted((a, b) => (heights[a.id]?.heights[0] ?? 0) - (heights[b.id]?.heights[0] ?? 0))[0];
  await page.goto(at('WEB03'));
  await settled(page);
  const box = page.locator(`[data-web-example="${example.id}"]`), html = box.getByRole('textbox', { name: 'HTML' });
  await box.locator('summary', { hasText: '動手改這個範例' }).click();
  const run = box.getByRole('button', { name: '執行' }), undo = box.getByRole('button', { name: '還原' });
  await run.evaluate(b => b.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const first = await inside(box), start = await tops(run, undo);
  // An editor is as many rows high as its text (6 at least), so where the buttons are is read once the text is in.
  await html.fill(SHORT);
  const before = await tops(run, undo);
  await run.click(); await settled(page);
  expect((await inside(box)).frame, '頁面真的變矮了').toBeLessThan(first.frame - 50);
  const shorter = await tops(run, undo);
  test.info().annotations.push({ type: 'preview-move', description: JSON.stringify({ test: 'example shorter', browser: browserName, moved: shorter.map((y, i) => y - before[i]) }) });
  shorter.forEach((y, i) => expect(Math.abs(y - before[i]), '改短之後').toBeLessThanOrEqual(near(browserName)));

  await html.fill(LONG); await run.click(); await settled(page);
  expect((await inside(box)).frame, '頁面真的變高了').toBeGreaterThan(first.frame + 50);
  await expectWhole(box);

  await undo.click(); await settled(page);
  const last = await inside(box);
  expect([last.height, last.frame].map(Math.round), '還原之後').toEqual([first.height, first.frame].map(Math.round));
  (await tops(run, undo)).forEach((y, i) => expect(Math.abs(y - start[i]), '還原之後').toBeLessThanOrEqual(1));
});

test('練習改短、改長、重設後再執行：「執行」「檢查」「重設」都不移動，下面的步驟只在改長時往下移', async ({ page, browserName }) => {
  test.setTimeout(60_000);
  await page.goto(at('WEB03'));
  await settled(page);
  const box = page.locator('[data-web-exercise="web03-ex-anchor"]'), html = box.getByRole('textbox').first(), [run, check, reset] = ['執行', '檢查', '重設'].map(name => box.getByRole('button', { name }));
  const steps = box.getByRole('heading', { name: '檢查的步驟' });
  await check.evaluate(b => b.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const first = await inside(box), start = await tops(run, check, reset), [top] = await tops(steps);
  // As above, the editor's rows follow its text: the places are read with the text in.
  let before: number[] = [], below = 0, seen = 0;
  const typed = async (text: string) => { await html.fill(text); before = await tops(run, check, reset); [below] = await tops(steps); seen = (await check.boundingBox())!.y; };
  const still = async (when: string) => {
    const now = await tops(run, check, reset);
    test.info().annotations.push({ type: 'preview-move', description: JSON.stringify({ test: `exercise ${when}`, browser: browserName, moved: now.map((y, i) => y - before[i]) }) });
    now.forEach((y, i) => expect(Math.abs(y - before[i]), when).toBeLessThanOrEqual(near(browserName)));
    expect(Math.abs((await check.boundingBox())!.y - seen), `${when}，在畫面上`).toBeLessThanOrEqual(near(browserName));
  };

  await typed(SHORT); await run.click(); await settled(page);
  expect((await inside(box)).frame, '頁面真的變矮了').toBeLessThan(first.frame - 50);
  await still('改短之後');
  expect(Math.abs((await tops(steps))[0] - below), '改短之後，檢查的步驟').toBeLessThanOrEqual(near(browserName));
  await check.click();
  await expect(box.getByText(/還沒通過：\d+ 項未通過。/)).toBeVisible({ timeout: 15_000 });
  await settled(page);
  await still('檢查之後');

  await typed(LONG); await run.click(); await settled(page);
  expect((await inside(box)).frame, '頁面真的變高了').toBeGreaterThan(first.frame + 50);
  await expectWhole(box);
  await still('改長之後');
  expect((await tops(steps))[0], '改長之後，檢查的步驟在預覽下面').toBeGreaterThan(below);

  await reset.click(); await settled(page);
  const last = await inside(box);
  expect([last.height, last.frame].map(Math.round), '重設之後').toEqual([first.height, first.frame].map(Math.round));
  (await tops(run, check, reset)).forEach((y, i) => expect(Math.abs(y - start[i]), '重設之後').toBeLessThanOrEqual(1));
  expect(Math.abs((await tops(steps))[0] - top), '重設之後，檢查的步驟').toBeLessThanOrEqual(1);
});

test('FE11：推薦晚 1.5 秒才到，預覽下面的按鈕從預覽出現起就沒有移動', async ({ page, browserName }) => {
  // This one's height was measured before its answer was in, and everything below it moved when the answer came (2026-12-15).
  const id = 'fe11-x-stream';
  await page.addInitScript(id => {
    if (window.top !== window) return;
    const seen = { looks: 0, moves: new Map<Element, { name: string; from: number; least: number; most: number }>(), reports: [] as { at: number; answered: boolean }[] };
    (window as unknown as { __seen: () => unknown }).__seen = () => ({ looks: seen.looks, reports: seen.reports, moves: [...seen.moves.values()] });
    const preview = () => document.querySelector(`[data-web-exercise="${id}"] [data-web-preview]`), frame = () => preview()?.querySelector('iframe');
    addEventListener('message', e => {
      const tree = (e.data as { tree?: unknown } | null)?.tree;
      if (tree && e.source === frame()?.contentWindow) seen.reports.push({ at: performance.now(), answered: JSON.stringify(tree).includes('星空觀察手冊') });
    });
    (function look() {
      if (frame()) {
        const above = preview()!;
        seen.looks++;
        for (const b of document.querySelectorAll('main button, main summary, main input')) {
          if (above.contains(b) || !(above.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) || !b.checkVisibility()) continue;
          const top = b.getBoundingClientRect().top + scrollY, was = seen.moves.get(b);
          if (!was) seen.moves.set(b, { name: (b.textContent!.trim() || b.getAttribute('aria-label') || b.tagName).slice(0, 20), from: top, least: top, most: top });
          else { was.least = Math.min(was.least, top); was.most = Math.max(was.most, top); }
        }
      }
      requestAnimationFrame(look);
    })();
  }, id);
  await page.goto(at('FE11'));
  await expect(page.locator(`[data-web-exercise="${id}"] iframe`).contentFrame().locator('#recs li')).toHaveText(['海風與燈塔', '星空觀察手冊'], { timeout: 30_000 });
  await settled(page);
  const { looks, moves, reports } = await page.evaluate(() => (window as unknown as { __seen: () => { looks: number; moves: { name: string; least: number; most: number }[]; reports: { at: number; answered: boolean }[] } }).__seen());
  const first = reports[0], late = reports.find(r => r.answered);
  expect(first.answered, '預覽先出現，那時推薦還沒到').toBe(false);
  expect(late!.at - first.at, '推薦真的晚了 1.5 秒').toBeGreaterThan(1300);
  expect(moves.length, '預覽下面真的有按鈕').toBeGreaterThan(3);
  const most = moves.map(m => ({ name: m.name, by: Math.round((m.most - m.least) * 10) / 10 })).sort((a, b) => b.by - a.by)[0];
  test.info().annotations.push({ type: 'preview-move', description: JSON.stringify({ test: 'late answer', browser: browserName, moved: [most.by], buttons: moves.length, looks }) });
  expect(most.by, `預覽下面移動最多的是「${most.name}」`).toBeLessThanOrEqual(near(browserName));
});

test('視窗變寬、變窄、手機轉向：依新的寬度決定高度，不留著舊的', async ({ page }) => {
  test.setTimeout(60_000);
  const heights = kept();
  for (const id of ['WEB03', 'RWD02']) {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto(at(id));
    const widths = new Set<number>();
    for (const [width, height] of [[320, 568], [568, 320], [1440, 900], [375, 667], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await settled(page);
      const now = await page.locator('[data-web-preview]').evaluateAll(all => all.map(p => ({ least: p.querySelector('[data-kept]')!.getBoundingClientRect().height, height: p.getBoundingClientRect().height, content: p.firstElementChild!.lastElementChild!.getBoundingClientRect().bottom - p.getBoundingClientRect().top })));
      (await places(page)).forEach((p, i) => {
        widths.add(p.width);
        expect(Math.abs(now[i].least - heightAt(heights[p.id], p.width)), `${p.id}，視窗 ${width} px，寬 ${p.width} px：預留 ${now[i].least} px`).toBeLessThanOrEqual(1.5);
        expect(now[i].height, `${p.id}：沒有比預留的或內容更高`).toBeLessThanOrEqual(Math.max(now[i].least, now[i].content) + 1.5);
      });
    }
    expect(widths.size, '真的試了不同的寬度').toBeGreaterThanOrEqual(5);
  }
});

test('改短之後的留白只是空白：沒有東西、沒有底色，螢幕閱讀器讀到的也一樣', async ({ page }) => {
  await page.goto(at('WEB03'));
  await settled(page);
  const box = page.locator('[data-web-exercise="web03-ex-anchor"]'), place = box.locator('[data-web-preview]');
  await box.getByRole('textbox').first().fill(SHORT);
  await box.getByRole('button', { name: '執行' }).click();
  await settled(page);
  const { height, content } = await inside(box);
  expect(height - content, '有留白').toBeGreaterThan(50);
  expect(await place.evaluate(p => {
    const live = p.firstElementChild as HTMLElement, last = live.lastElementChild!.getBoundingClientRect(), kept = [...p.querySelectorAll('[data-kept], [data-kept] *')];
    const paint = [p, live, ...kept].flatMap(e => [null, '::before', '::after'].map(x => getComputedStyle(e, x)));
    // What a closed <details> holds is not drawn, though Chromium gives it a place. The kept height is drawn by nothing (paint).
    return { below: [...p.querySelectorAll('*')].filter(e => e !== live && !kept.includes(e) && e.checkVisibility() && e.getBoundingClientRect().bottom > last.bottom + 1).map(e => e.tagName), busy: p.querySelectorAll('[aria-busy], progress, [role="progressbar"]').length,
      painted: paint.filter((s, i) => (i % 3 ? !['none', 'normal'].includes(s.content) : s.backgroundImage !== 'none' || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderBottomWidth) > 0 || s.boxShadow !== 'none')).length };
  })).toEqual({ below: [], busy: 0, painted: 0 });
  const read = await place.ariaSnapshot();
  await place.evaluate(p => p.querySelector<HTMLElement>('[data-kept]')!.style.setProperty('display', 'none', 'important'));
  expect((await inside(box)).height).toBeLessThan(height - 50);
  expect(await place.ariaSnapshot()).toBe(read);
});

test('預覽的框不在尺寸容器裡，框裡的頁面照自己的寬度排版', async ({ page }) => {
  // WebKit at times lays out a frame inside a size container at no width first, and a grid in its page keeps the rows of
  // that layout: RWD06's first page (four blocks, 50 + 60 + 160 + 40 px and three 10 px gaps) was 448 px instead of 340
  // in 11 of 160 loads, in none without the container (2026-12-15).
  // Every island with previews has one lesson here: they all draw them with the same component.
  test.setTimeout(120_000);
  const each = ['WEB03', 'FE01', 'MOB05', 'UI05', 'UX13', 'DSY05', 'IXD10', 'RWD06'], island = (id: string) => id.replace(/\d+$/, '');
  expect(each.map(island).sort(), '每一座有網頁預覽的島各一堂').toEqual([...new Set(web.map(l => island(l.lessonId)))].sort());
  for (const id of each) {
    await page.goto(at(id));
    await settled(page);
    const around = await page.locator('[data-web-preview] iframe').evaluateAll(all => all.flatMap(f => {
      const found: string[] = [];
      for (let e = f.parentElement; e; e = e.parentElement) if (getComputedStyle(e).containerType !== 'normal') found.push(`${(f as HTMLIFrameElement).title}：${e.tagName}.${e.className}`);
      return found;
    }));
    expect(around, `${id}：框外面的尺寸容器`).toEqual([]);
  }
  const frame = page.locator('[data-web-example="rwd06-areas-responsive"] iframe');
  expect(await frame.evaluate(f => (f as HTMLIFrameElement).offsetHeight), 'RWD06 第一個範例的框：頁面 340 px 加上框線').toBe(342);
});

test('可切換寬度的預覽：外框和欄位一樣寬，放得下時不寫「縮小」', async ({ page }) => {
  // The room's height follows from its width (aspect-ratio) up to the frame's height. WebKit let that limit narrow the
  // room too, to a hair under the frame's width, and the page then said 「縮小成 100% 顯示」: a line more (2026-12-15).
  test.setTimeout(120_000);
  let fits = 0;
  for (const width of [412, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ['MOB02', 'MOB03', 'RWD06', 'UI05']) {
      await page.goto(at(id));
      await settled(page);
      const all = await page.locator('[data-web-preview] figure:has([role="group"] button[aria-pressed="true"])').evaluateAll(all => all.flatMap(f => {
        const frame = f.querySelector('iframe')!, own = frame.offsetWidth, at = frame.parentElement!.getBoundingClientRect(), room = at.width, under = at.height - frame.getBoundingClientRect().height, column = f.getBoundingClientRect().width, note = f.textContent!.match(/頁面寬 \d+px(，縮小成 \d+% 顯示)?/);
        return note ? [{ title: frame.title, own, room, under, column, small: !!note[1] }] : [];
      }));
      expect(all.length, `${id}：可切換寬度的預覽`).toBeGreaterThan(0);
      for (const p of all) {
        expect(Math.abs(p.room - p.column), `${id}「${p.title}」，視窗 ${width} px：外框 ${p.room}，欄位 ${p.column}`).toBeLessThanOrEqual(0.1);
        expect(Math.abs(p.under), `${id}「${p.title}」，視窗 ${width} px：外框和畫出來的框一樣高`).toBeLessThanOrEqual(1);
        expect(p.small, `${id}「${p.title}」，視窗 ${width} px：框寬 ${p.own}，欄位 ${p.column}`).toBe(p.column < p.own);
        if (p.column >= p.own) fits++;
      }
    }
  }
  expect(fits, '真的有放得下的').toBeGreaterThan(5);
});

test.describe('沒有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('預覽不會執行，所以不留空白', async ({ page }) => {
    await page.goto(at('WEB03'));
    const all = await page.locator('[data-web-preview]').evaluateAll(all => all.map(p => {
      const live = p.firstElementChild!, last = live.lastElementChild!.getBoundingClientRect();
      return { least: p.querySelector('[data-kept]')!.getBoundingClientRect().height, blank: Math.abs(Math.round(live.getBoundingClientRect().bottom - last.bottom)) };
    }));
    expect(all.length).toBeGreaterThan(5);
    for (const p of all) expect(p).toEqual({ least: 0, blank: 0 });
  });
});

/*
 * What made seven pages taller with the fonts of another system was in their layout (2026-12-16), and it is held there:
 * a mark in the list of test results is as wide whichever font has it (✗ is 9 px in one and 13 in another, and the name
 * behind it went to a second line), in every lesson that has such a list.
 */
const tested = web.filter(l => { const { examples, exercises } = curriculum.contents[l.lessonId]!.webCode!; return [...examples.map(e => e.files), ...exercises.map(e => e.starter)].some(f => Object.keys(f.modules ?? {}).some(name => WEB_TEST_NAME.test(name))); });
test('測試結果的清單：每一課的 ✓、✗、○ 一樣寬，後面的名稱對齊', async ({ page }) => {
  test.setTimeout(120_000);
  expect(tested.map(l => l.lessonId)).toContain('FE12');
  const seen = new Set<string>();
  for (const l of tested) {
    await page.goto(at(l.lessonId));
    await settled(page);
    const marks = await page.locator('[data-web-preview] li[data-state] > span[aria-hidden]').evaluateAll(all => all.map(m => { const r = m.getBoundingClientRect(); return { text: m.textContent!, width: Math.round(r.width * 10) / 10, em: parseFloat(getComputedStyle(m).fontSize) }; }));
    expect(marks.length, l.lessonId).toBeGreaterThan(0);
    for (const m of marks) { seen.add(m.text); expect(m.width, `${l.lessonId} 的 ${m.text}`).toBeCloseTo(m.em, 0); }
  }
  expect([...seen]).toEqual(expect.arrayContaining(['✓', '✗']));
});

test('Next.js 模型的「重新載入」看得出是按鈕：有邊框與底色，手機上至少 44 px 高', async ({ page }) => {
  await page.goto(at('FE15'));
  // First the previews, then the button: asking for a role over and over works out the whole of this long page each time, and
  // in Firefox that held the types' check up from 2 to 8 s.
  await settled(page);
  const button = page.getByRole('button', { name: '重新載入', exact: true }).first();
  await expect(button).toBeVisible();
  await drawn(page);
  const look = await button.evaluate(b => { const s = getComputedStyle(b), around = getComputedStyle(b.closest('[role="status"]')!); return { border: s.borderTopStyle + ' ' + s.borderTopWidth, filled: s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== around.backgroundColor, height: b.getBoundingClientRect().height }; });
  expect(look).toMatchObject({ border: 'solid 1px', filled: true });
  expect(look.height).toBeGreaterThanOrEqual(page.viewportSize()!.width <= 760 ? 44 : 24);
});

/*
 * How far each lesson moves between its first paint and when its previews are done, with the fonts of the machine the test
 * runs on: all its previews together no more than half a button, and no lesson is let off. Until 2026-12-16 this was only
 * written down. The heights were measured with a Mac's fonts alone, and on the workflow's Linux seven of the 190 pages
 * moved by 23 to 54 px; they are now measured with fonts as wide as Linux's too (scripts/preview-heights/linux-fonts.ts).
 * The numbers are still in the run's text, as `preview-move`. Firefox is the one browser whose heights are not measured: there
 * they are written down and not judged (the plan's 「剩下的情況」).
 */
const PARTS = 10;
for (let part = 0; part < PARTS; part++) test(`每一課載入時，預覽推開下面的內容不超過半個按鈕（第 ${part + 1} 組）`, async ({ page, browserName }) => {
  test.setTimeout(180_000);
  const far: string[] = [];
  // As most people have it: with reduced motion, text just laid out is for a frame or two of another size (globals.css).
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await watchLastButton(page);
  for (const l of web.filter((_, i) => i % PARTS === part)) {
    await page.goto(at(l.lessonId));
    await settled(page);
    const timer = slowestTimer(curriculum.contents[l.lessonId]!.webCode!);
    if (timer) { await page.waitForFunction(ms => performance.now() > ms, timer + 500); await settled(page); }
    const now = await places(page), moved = movedBy(now, kept()), button = await lastButtonMoved(page);
    const line = JSON.stringify({ id: l.lessonId, width: page.viewportSize()!.width, page: moved.page, previews: Object.fromEntries(Object.entries(moved.previews).filter(([, d]) => d > 2)), button: button.moved, places: button.places });
    console.log(`preview-move ${line}`);
    expect(now.length, l.lessonId).toBeGreaterThan(0);
    if (moved.page > HALF_A_BUTTON || Math.abs(button.moved) > HALF_A_BUTTON) far.push(line);
  }
  if (browserName !== 'firefox') expect(far, '這幾課載入時，最後一個按鈕（button）移動太多，或預覽比預留的高（page）：page 請執行 `pnpm preview-heights` 加上課程代號；只有 button 時，請看載入中的文字或版面是不是和載入後不一樣高').toEqual([]);
});

test('記錄這台機器的字型：預覽頁面用的通用字型各是哪一套、一行多高、標點多寬', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', '字型名稱要用 Chromium 的開發工具讀');
  await page.setContent('<!DOCTYPE html><html lang="zh-Hant"><body></body></html>');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  for (const family of ['serif', 'sans-serif', 'system-ui', 'monospace', 'ui-monospace, SFMono-Regular, Menlo, monospace']) {
    const texts = { latin: 'The quick brown fox 0123456789', han: '永和書店借閱須知海風燈塔', marks: '「永」，（和）。「書」：「店」、' }, seen: Record<string, unknown> = {};
    for (const [name, text] of Object.entries(texts)) {
      await page.evaluate(({ family, text }) => { document.body.innerHTML = '<span id="t" style="display:inline-block;white-space:nowrap;font-size:16px"></span>'; const t = document.getElementById('t')!; t.style.fontFamily = family; t.textContent = text; }, { family, text });
      const { root } = await cdp.send('DOM.getDocument'), { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#t' });
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId }), box = (await page.locator('#t').boundingBox())!;
      seen[name] = [fonts.map(f => f.familyName).join('+'), Math.round(box.width * 10) / 10, box.height];
    }
    console.log(`preview-fonts ${JSON.stringify({ family, ...seen })}`);
    expect(Object.keys(seen)).toHaveLength(3);
  }
  // A text field without a width is as wide as its font says letters are; a symbol comes from whichever font has it.
  const made = await page.evaluate(() => {
    const size = (html: string, style: string) => { document.body.innerHTML = html; const e = document.body.firstElementChild as HTMLElement; e.style.cssText = style; const r = e.getBoundingClientRect(); return [Math.round(r.width * 100) / 100, Math.round(r.height * 100) / 100]; };
    const SIZES = [13.3333, 14, 15, 16, 18], FAMILIES = ['Arial', 'sans-serif', 'system-ui', 'serif', 'monospace'], SITE = 'Arial,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    const of = (html: string) => Object.fromEntries(FAMILIES.map(f => [f, SIZES.map(px => size(html, `padding:0;border:0;font-family:${f};font-size:${px}px`)[0])]));
    return {
      controls: { text: of('<input>'), text12: of('<input size="12">'), text16: of('<input size="16">'), search: of('<input type="search">'), number: of('<input type="number">'), textarea: of('<textarea></textarea>'), date: of('<input type="date">') },
      symbols: Object.fromEntries([SITE, 'sans-serif', 'system-ui'].map(f => [f === SITE ? 'site' : f, Object.fromEntries([...'✓✗○●★☆▾▍…—–×−→←↗↕◀▶▲▼☰✕♥♡⚑≡─・›'].map(c => [c, size(`<span>${c}</span>`, `display:inline-block;font-family:${f};font-size:16px`)]))])),
    };
  });
  console.log(`preview-controls ${JSON.stringify(made.controls)}`);
  console.log(`preview-symbols ${JSON.stringify(made.symbols)}`);
});
