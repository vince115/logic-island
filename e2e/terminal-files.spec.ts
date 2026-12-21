import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import type { LessonMeta } from '@/content/curriculum/schema';
import { record } from './requests';
import { openLists } from './support/catalog';

/*
 * TERMINAL-LAZY (2026-12-15): what the browser really asks for. Every request of the page is recorded, whoever makes it
 * (the HTML's scripts, preload and modulepreload links, Next's prefetches, import(), workers), each script among them is
 * read, and none may have anything of the simulated terminal in it, on a page without one.
 *
 * A script is recognized by its text, not its name, which changes with every build: for each source file of the terminal,
 * the strings no other code of src has (the lessons' texts aside: those are on the page, not in a script). So one module of the engine that the bundler puts into a shared file
 * is found too, not just the engine's own file. Only what reads like a sentence counts (20 characters and more, from a letter on, with a space or
 * Chinese): 「PathPrefix」, the alphabet and a row of hyphens are also in React, Next and the TypeScript compiler.
 * tests/terminal-lazy.test.ts follows the imports in the source.
 *
 * P0: the same, on the same pages, for the devops-explorer (tests/devops-lazy.test.ts): a lesson asks only for the explorers it shows.
 * LLM-LAZY: and for the language explorers and their engine (tests/llm-lazy.test.ts), all but its random numbers, which others use.
 */
const SOURCE = ['src/components/curriculum/terminal-lesson.tsx', 'src/components/labs/terminal-lab.tsx'], LAB = '/learn/linux-terminal';
const filesIn = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? filesIn(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);

const inTerminal = (file: string) => file.startsWith('src/lib/terminal/') || SOURCE.includes(file);
/** The explorers of the devops-explorer, by the list of a lesson's devops content that has them, and what else is the devops-explorer's. */
const EXPLORERS = { histories: 'deployment-history', rollouts: 'rollout-simulator', dashboards: 'dashboard-view', logs: 'log-viewer', traces: 'trace-view', slos: 'slo-view', scalings: 'scaling-simulator', pipelines: 'pipeline-runs', retrainings: 'retraining-timeline' } as const;
const explorer = (list: keyof typeof EXPLORERS) => `src/components/curriculum/${EXPLORERS[list]}.tsx`, LISTS = Object.keys(EXPLORERS) as (keyof typeof EXPLORERS)[];
/** What does not come with every explorer: its exercise and fields, its calculation and its check (OPS08 scaling, OPS09 pipelines, OPS12 the same pipelines over the days). */
const WITH: Partial<Record<keyof typeof EXPLORERS, string[]>> = {
  scalings: ['src/components/curriculum/scaling-exercise.tsx', 'src/components/curriculum/scaling-form.tsx', 'src/lib/devops/scaling-check.ts', 'src/lib/devops/scaling.ts'],
  pipelines: ['src/components/curriculum/pipeline-exercise.tsx', 'src/components/curriculum/promotion-form.tsx', 'src/lib/devops/pipeline-check.ts', 'src/lib/devops/pipeline.ts'],
  retrainings: ['src/components/curriculum/retrain-exercise.tsx', 'src/components/curriculum/retrain-form.tsx', 'src/components/curriculum/promotion-form.tsx', 'src/lib/devops/retrain-check.ts', 'src/lib/devops/pipeline-check.ts', 'src/lib/devops/pipeline.ts'] };
const comesWith = (list: keyof typeof EXPLORERS, file: string) => explorer(list) === file || !!WITH[list]?.includes(file);
const BOX = 'src/components/curriculum/devops-exercise.tsx', inDevops = (file: string) => file.startsWith('src/lib/devops/') || file === BOX || LISTS.some(l => comesWith(l, file));
/** The devops explorers a lesson does not show, with what comes with them and with none that it shows, and all of the devops-explorer for a lesson without one. */
const notItsDevops = (l: LessonMeta) => { const d = curriculum.contents[l.lessonId]?.devops; return d ? (file: string) => LISTS.some(k => comesWith(k, file)) && !LISTS.some(k => d[k]?.length && comesWith(k, file)) : inDevops; };

/** The language explorers: a lesson that shows one asks for all of them, together with their entry (LLM-ENTRY), and no other lesson for any. */
const LLM = 'src/components/curriculum/llm-explorer.tsx', LLM_ALL = [LLM, ...['decoder', 'chat', 'call', 'evals', 'context', 'structured', 'tool', 'passage', 'nearest', 'chunk', 'hybrid', 'guard', 'preference', 'grade', 'adapter', 'inference', 'quantize', 'golden'].map(kind => `src/components/curriculum/${kind}-explorer.tsx`)], inLlm = (file: string) => LLM_ALL.includes(file) || file.startsWith('src/lib/llm/') && file !== 'src/lib/llm/prng.ts', hasLlm = (l: LessonMeta) => !!curriculum.contents[l.lessonId]?.llm;

let marks: Map<string, string> | undefined;
/** The strings only one source file of the terminal, the devops-explorer or the language explorers has, and no other code: string → that file. */
function ownMarks() {
  if (marks) return marks;
  const owner = new Map<string, string | null>();
  for (const path of filesIn('src')) {
    const file = path.split('\\').join('/'); if (file.startsWith('src/content/curriculum/content/')) continue;
    const code = readFileSync(path, 'utf8');
    // In quotes, or the text of an element: some explorers have no sentence of their own in quotes.
    const texts = [...[...code.matchAll(/(["'`])(\p{L}[^"'`\\\n$]{19,})\1/gu)].map(m => m[2]), ...file.endsWith('x') ? [...code.matchAll(/>(\p{L}[^<>{}&"'`\\\n$]{19,})</gu)].map(m => m[1].trimEnd()) : []];
    for (const text of texts) if (/[ \p{sc=Han}]/u.test(text)) owner.set(text, owner.has(text) && owner.get(text) !== file ? null : file);
  }
  return marks = new Map([...owner].filter((e): e is [string, string] => !!e[1] && (inTerminal(e[1]) || inDevops(e[1]) || inLlm(e[1]))));
}

const known = new Map<string, string[]>();
/** Of the scripts asked for, those with code of the files that `which` names: script → those source files. */
async function scriptsWith(which: (file: string) => boolean, page: Page, urls: Iterable<string>) {
  const found: Record<string, string[]> = {};
  for (const url of urls) {
    if (!/\.m?js$/.test(new URL(url).pathname)) continue;
    if (!known.has(url)) {
      const r = await page.request.get(url); expect(r.ok(), url).toBe(true); const text = await r.text();
      known.set(url, [...new Set([...ownMarks()].filter(([mark]) => text.includes(mark)).map(([, file]) => file))]);
    }
    const from = known.get(url)!.filter(which); if (from.length) found[new URL(url).pathname] = from;
  }
  return found;
}
/**
 * Reads the page to its end, as a learner does: links that come into view, and those pointed at, are fetched ahead.
 *
 * Nothing else of the site waits to be seen, so this goes from link to link, and on only when every page linked to in the
 * window has been fetched: Next gives up a fetch whose link has left the window. Screen by screen, the same page asked for
 * one thing or another from run to run, and FE15, 130 screens on a phone, took 25 of CI's 30 seconds to scroll.
 */
async function readThrough(page: Page, { fetched, settled }: ReturnType<typeof record>) {
  await expect(page.locator('main fieldset[data-hydration-gate]:disabled')).toHaveCount(0, { timeout: 30_000 });
  const done = new Set<string>();
  for (;;) {
    const inView = await page.evaluate(done => {
      const path = (a: HTMLAnchorElement) => new URL(a.href).pathname, links = [...document.querySelectorAll<HTMLAnchorElement>('main a[href^="/"]')].filter(a => a.getClientRects().length);
      const next = links.find(a => !done.includes(path(a))); if (!next) return undefined;
      next.scrollIntoView({ block: 'center', behavior: 'instant' });
      return [...new Set([next, ...links.filter(a => { const r = a.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })].map(path))];
    }, [...done]);
    if (!inView) break;
    await expect.poll(() => inView.filter(p => !fetched(p)), { message: '看得到的連結，它們的頁面都已經先取', intervals: [50] }).toEqual([]);
    inView.forEach(p => done.add(p));
  }
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  for (const rel of ['prev', 'next']) { const link = page.locator(`main a[rel="${rel}"]`); if (await link.count()) { await link.hover(); await link.focus(); } }
  await settled(page);
}

const open = lessons.filter(l => l.lessonStatus === 'complete'), hasTerminal = (l: LessonMeta) => !!curriculum.contents[l.lessonId]?.terminal;
/** The first lesson of each kind without a terminal: what it is made of (its capabilities, its activity, links to the labs, whose page has the terminal lab too). */
const kinds = new Map<string, LessonMeta>();
for (const l of open) if (!hasTerminal(l)) { const kind = [...[...l.capabilities].sort(), l.activity, l.labs?.length && '連到互動實驗'].filter(Boolean).join('、') || '只有課文與視覺化'; if (!kinds.has(kind)) kinds.set(kind, l); }
/** And the last one of each island, which uses most of what the island has (FE15: the TypeScript compiler, React and Next). */
for (const id of new Set(open.map(l => l.islandId))) { const last = open.filter(l => l.islandId === id && !hasTerminal(l)).at(-1); if (last && ![...kinds.values()].includes(last)) kinds.set(`${id} 的最後一堂`, last); }
/** And one whose next lesson has a terminal: its page is fetched ahead. */
const before = open.find((l, i) => !hasTerminal(l) && open[i + 1]?.islandId === l.islandId && hasTerminal(open[i + 1]))!;
const lesson = open.find(hasTerminal)!;

test.describe('TERMINAL-LAZY：不用終端機的頁面，瀏覽器沒有要過終端機的任何程式', () => {
  for (const [kind, l] of kinds) test(`${l.lessonId}（${kind}）`, async ({ page, context }) => {
    const asked = record(context), { urls } = asked;
    await page.goto(`/curriculum/${l.slug}`);
    await readThrough(page, asked);
    expect([...urls].filter(u => /\.js$/.test(new URL(u).pathname)).length, '看得到這一頁要的程式檔').toBeGreaterThan(5);
    expect(await scriptsWith(inTerminal, page, urls)).toEqual({});
    expect(await scriptsWith(notItsDevops(l), page, urls), 'P0：也沒有這一課用不到的 DevOps 探索器').toEqual({});
    if (!hasLlm(l)) expect(await scriptsWith(inLlm, page, urls), 'LLM-LAZY：也沒有語言模型探索器').toEqual({});
  });

  test(`${before.lessonId}：下一堂是終端機課，先取了那一頁的資料，沒有先取終端機`, async ({ page, context }) => {
    const asked = record(context), { urls, fetched } = asked, next = open[open.indexOf(before) + 1];
    await page.goto(`/curriculum/${before.slug}`);
    await readThrough(page, asked);
    expect(fetched(`/curriculum/${next.slug}`), '下一堂的資料已經先取').toBe(true);
    expect(await scriptsWith(inTerminal, page, urls)).toEqual({});
  });

  for (const [name, list, target] of [['完整課綱連到終端機課', '/curriculum', `/curriculum/${lesson.slug}`], ['實驗列表連到終端機實驗', '/learn', LAB]] as const) test(`${name}：先取的是那一頁的資料；按下去之後才要終端機，而且可以用`, async ({ page, context }) => {
    const { urls, asked, settled } = record(context);
    await page.goto(list);
    if (list === '/curriculum') await openLists(page, lesson.islandId);
    const link = page.locator(`main a[href="${target}"]`).first();
    await link.scrollIntoViewIfNeeded(); await link.hover(); await link.focus();
    await expect.poll(() => asked(target), { message: '那一頁的資料已經先取' }).toBe(true);
    await settled(page);
    expect(await scriptsWith(inTerminal, page, urls)).toEqual({});

    await link.click();
    await expect(page).toHaveURL(target);
    // By its name where there are several: they come one after another, and 「the first」 is another one a moment later.
    const terminal = target === LAB ? page.locator('main') : page.locator(`main [data-terminal-exercise="${curriculum.contents[lesson.lessonId]!.terminal!.exercises[0].id}"]`), input = terminal.locator('form input[autocapitalize]');
    await input.fill('pwd'); await input.press('Enter');
    await expect(terminal.locator('[role=log]')).toContainText('/home/');
    expect(Object.values(await scriptsWith(inTerminal, page, urls)).flat()).toContain('src/lib/terminal/shell.ts');
  });
});

test('TERMINAL-LAZY：有終端機的頁面要了終端機的程式，上面的檢查認得出來', async ({ page, context }) => {
  const { urls, settled } = record(context);
  for (const path of [`/curriculum/${lesson.slug}`, LAB]) { await page.goto(path); await expect(page.locator('main form input[autocapitalize]').first()).toBeEnabled(); await settled(page); }
  const found = new Set(Object.values(await scriptsWith(inTerminal, page, urls)).flat());
  expect([...found]).toEqual(expect.arrayContaining([...SOURCE, ...['shell', 'git-cli', 'nginx', 'docker', 'kubectl', 'terraform'].map(f => `src/lib/terminal/${f}.ts`)]));
  expect(found.size).toBeGreaterThan(150);
});

test.describe('P0：DevOps 探索器只給用到的課', () => {
  const devops = open.filter(l => curriculum.contents[l.lessonId]?.devops), has = (l: LessonMeta, k: keyof typeof EXPLORERS) => !!curriculum.contents[l.lessonId]!.devops![k]?.length;

  test('每一種探索器都在顯示它的課裡，上面的檢查認得出來', async ({ page, context }) => {
    const left = new Set(LISTS);
    for (const l of devops) {
      const own = LISTS.filter(k => has(l, k)); if (!own.some(k => left.has(k))) continue;
      const { urls, settled } = record(context);
      await page.goto(`/curriculum/${l.slug}`); await settled(page);
      // The exercise box and the check of its answers come with the exercises: OPS19 shows an error budget and has none.
      const files = Object.values(await scriptsWith(inDevops, page, urls)).flat(), box = [BOX, 'src/lib/devops/check.ts'], exercises = curriculum.contents[l.lessonId]!.devops!.exercises.length > 0;
      if (!exercises) expect(files.filter(f => box.includes(f)), `${l.lessonId}：沒有練習，就沒有要練習的程式`).toEqual([]);
      expect(files, l.lessonId).toEqual(expect.arrayContaining([...own.map(explorer), ...exercises ? box : [], ...own.flatMap(k => (WITH[k] ?? []).filter(f => f.startsWith('src/lib/')))]));
      expect(await scriptsWith(notItsDevops(l), page, urls), `${l.lessonId}：沒有這一課用不到的探索器`).toEqual({});
      own.forEach(k => left.delete(k));
    }
    expect([...left]).toEqual([]);
  });

  test('從課綱按連結進入：先取的是那一頁的資料；按下去之後才要探索器，練習可以檢查', async ({ page, context }) => {
    const { urls, asked, settled } = record(context), target = devops.find(l => has(l, 'rollouts'))!, path = `/curriculum/${target.slug}`;
    await page.goto('/curriculum');
    await openLists(page, target.islandId);
    const link = page.locator(`main a[href="${path}"]`).first();
    await link.scrollIntoViewIfNeeded(); await link.hover(); await link.focus();
    await expect.poll(() => asked(path), { message: '那一頁的資料已經先取' }).toBe(true);
    await settled(page);
    expect(await scriptsWith(inDevops, page, urls)).toEqual({});

    await link.click();
    await expect(page).toHaveURL(path);
    // By its name: this lesson has eight, they come in two goes when the browser is slow, and 「the first」 was the third one when it was pressed and another when it was looked at.
    const rollout = page.locator('main [data-devops-explorer="rollout"]').filter({ has: page.getByRole('heading', { name: curriculum.contents[target.lessonId]!.devops!.rollouts![0].title, exact: true }) });
    await rollout.getByRole('button', { name: '下一步' }).click();
    await expect(rollout).toContainText('第 1 分鐘（共');
    await page.locator('main').getByRole('button', { name: '檢查答案' }).first().click();
    await expect(page.locator('main')).toContainText('還沒通過');
  });
});

test.describe('LLM-LAZY：語言模型探索器只給用到的課', () => {
  const llm = open.filter(hasLlm);

  test('用到的課都要了探索器，上面的檢查認得出來', async ({ page, context }) => {
    expect(llm.length).toBeGreaterThan(0);
    for (const l of llm) {
      const { urls, settled } = record(context);
      await page.goto(`/curriculum/${l.slug}`); await settled(page);
      const found = Object.values(await scriptsWith(inLlm, page, urls)).flat();
      expect(found, l.lessonId).toEqual(expect.arrayContaining(LLM_ALL));
    }
  });

  test('從課綱按連結進入：先取的是那一頁的資料；按下去之後才要探索器，練習可以檢查', async ({ page, context }) => {
    const { urls, asked, settled } = record(context), target = llm[0], path = `/curriculum/${target.slug}`;
    await page.goto('/curriculum');
    await openLists(page, target.islandId);
    const link = page.locator(`main a[href="${path}"]`).first();
    await link.scrollIntoViewIfNeeded(); await link.hover(); await link.focus();
    await expect.poll(() => asked(path), { message: '那一頁的資料已經先取' }).toBe(true);
    await settled(page);
    expect(await scriptsWith(inLlm, page, urls)).toEqual({});

    await link.click();
    await expect(page).toHaveURL(path);
    await expect(page.locator('main [data-llm-explorer]').first()).toBeVisible();
    await page.locator('main').getByRole('button', { name: '檢查答案' }).first().click();
    await expect(page.locator('main')).toContainText('還沒通過');
    expect(Object.values(await scriptsWith(inLlm, page, urls)).flat()).toContain(LLM);
  });
});
