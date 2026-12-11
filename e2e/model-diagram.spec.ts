import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { kindLabel, normName, PROFILES, quote } from '@/lib/model/profiles';
import { ruleLabel, scopeLabel } from '@/lib/model/rules';
import { describeModel } from '@/lib/model/text';
import { fixedContext } from '@/lib/model/check';
import { exampleContext } from '@/lib/model/validate';
import type { ModelContext, ModelDiagram, ModelEdge, ModelExercise, ModelGroup, ModelNode } from '@/lib/model/types';

/*
 * SA-2a: the model-diagram capability (MD1, SA0_MODEL_DIAGRAM_CAPABILITY.md §9–§11 and §18) on its lesson pages, desktop
 * and phone. Every published lesson with a model exercise is picked from the data (SA06 使用案例建模 since SA-2a), never
 * from a fixed list, and every one of its exercises goes through the real editor (model-editor.tsx) by keyboard only:
 * 「檢查」 on the starting diagram does not pass; the reference diagram is then built from the starting one the way a
 * keyboard user would (typing an option's name into a focused select, Enter on a focused button), focus moving to each
 * new row; 「檢查」 then passes and keeps focus, and the editor's text version is the reference diagram's, line by line.
 * Every example diagram is drawn with its text version, and a diagram that shows mistakes on purpose names the rules it
 * breaks the way the engine labels them. The page says both 「UML 的規定」 and 「本課的規則」 (the product owner's
 * condition, §14.1a, 3). At 375 px the page does not scroll sideways and every select of the editor is at least 16 px
 * (iOS zooms the page on smaller text); the console stays clean. The editor is a lazy chunk: the home page, /curriculum
 * and a lesson without a model exercise never request it.
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('pageerror', error => errors.push(error.message));
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const modelLessons = lessons.filter(l => curriculum.contents[l.lessonId]?.models?.exercises.length);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * Types text as key presses into the focused element (as e2e/case-analysis.spec.ts does): a focused select picks the
 * option whose name starts with what is typed (type-ahead), without opening its menu; each character goes through the
 * DevTools protocol because Playwright's keyboard only knows the keys of a US layout (both projects run Chromium).
 */
async function typeKeys(page: Page, text: string) {
  const cdp = await page.context().newCDPSession(page);
  for (const ch of text) {
    const space = ch === ' ' ? { code: 'Space', windowsVirtualKeyCode: 32 } : {};
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch, unmodifiedText: ch, ...space });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, ...space });
  }
  await cdp.detach();
}
/** Picks the option that reads `text` in a select, by typing it. */
async function choose(page: Page, select: Locator, text: string) {
  await select.focus();
  await typeKeys(page, text);
  await expect(select.locator('option:checked'), text).toHaveText(text);
}
async function press(control: Locator, key: string) {
  await control.focus();
  await control.page().keyboard.press(key);
}

/**
 * The steps from the starting diagram to the reference, by name (the editor makes its own ids): relationships and
 * elements the reference does not have are deleted, the missing groups, elements and relationships are added (each
 * element where the reference puts it), and a kept relationship whose label differs is relabelled. `built` is the
 * reference in the order the editor will hold it (kept parts first, then the added ones), for its text version.
 */
function steps(e: ModelExercise) {
  const s = e.starter, r = e.solution, p = PROFILES[r.notation];
  const nodeKey = (n: ModelNode) => `${n.kind}|${normName(n.name)}`;
  const groupKey = (g: ModelGroup) => `${g.kind}|${normName(g.name)}`;
  const name = (d: ModelDiagram, id: string) => normName(d.nodes.find(n => n.id === id)!.name);
  const ends = (d: ModelDiagram, x: ModelEdge) => {
    const ab = [name(d, x.from), name(d, x.to)];
    return `${x.kind}|${(p.edges[x.kind].directed ? ab : ab.sort()).join('>')}`;
  };
  const rGroups = new Map((r.groups ?? []).map(g => [groupKey(g), g])), sGroups = new Map((s.groups ?? []).map(g => [groupKey(g), g]));
  const rNodes = new Map(r.nodes.map(n => [nodeKey(n), n]));
  const rEdges = new Map(r.edges.map(x => [ends(r, x), x]));
  const keptNodes = s.nodes.filter(n => rNodes.has(nodeKey(n)));
  const keptEdges = s.edges.filter(x => rEdges.has(ends(s, x)) && keptNodes.some(n => n.id === x.from) && keptNodes.some(n => n.id === x.to));
  const ordered = <T, K>(kept: T[], all: T[], key: (x: T) => K, has: (k: K) => boolean) => [...kept, ...all.filter(x => !has(key(x)))];
  // The editor keeps the starting diagram's level (a DFD's `view` and `refines`, MD2); the learner edits only its elements.
  const built: ModelDiagram = {
    notation: r.notation,
    ...s.view ? { view: s.view } : {},
    ...s.refines ? { refines: s.refines } : {},
    groups: ordered((s.groups ?? []).filter(g => rGroups.has(groupKey(g))).map(g => rGroups.get(groupKey(g))!), r.groups ?? [], groupKey, k => sGroups.has(k)),
    nodes: ordered(keptNodes.map(n => rNodes.get(nodeKey(n))!), r.nodes, nodeKey, k => keptNodes.some(n => nodeKey(n) === k)),
    edges: ordered(keptEdges.map(x => rEdges.get(ends(s, x))!), r.edges, x => ends(r, x), k => keptEdges.some(x => ends(s, x) === k)),
  };
  return {
    p, built,
    deleteEdges: s.edges.filter(x => !keptEdges.includes(x)),
    deleteNodes: s.nodes.filter(n => !keptNodes.includes(n)),
    deleteGroups: (s.groups ?? []).filter(g => !rGroups.has(groupKey(g))),
    addGroups: (r.groups ?? []).filter(g => !sGroups.has(groupKey(g))),
    addNodes: r.nodes.filter(n => !keptNodes.some(k => nodeKey(k) === nodeKey(n))),
    keptNodes: keptNodes.map(n => [n, rNodes.get(nodeKey(n))!] as const),
    addEdges: r.edges.filter(x => !keptEdges.some(k => ends(s, k) === ends(r, x))),
    relabel: keptEdges.map(x => [x, rEdges.get(ends(s, x))!] as const).filter(([a, b]) => (a.label ?? '') !== (b.label ?? '')),
  };
}

/** Builds the exercise's reference diagram from its starting one in the editor, by keyboard only. */
async function buildReference(page: Page, box: Locator, e: ModelExercise) {
  const plan = steps(e), { p } = plan, r = e.solution, s = e.starter;
  const sName = (id: string) => s.nodes.find(n => n.id === id)!.name, rNode = (id: string) => r.nodes.find(n => n.id === id)!;
  const term = (n: { name: string }) => e.terms.find(t => normName(t.name) === normName(n.name))!.name;
  const arrow = (kind: string) => p.edges[kind].directed ? '→' : '—';
  const where = (n: ModelNode, groups: readonly ModelGroup[]) => {
    const g = groups.find(x => x.id === n.in);
    return g ? `在${kindLabel(p, g.kind)}${quote(g.name)}內` : `在${[...new Set(groups.map(x => kindLabel(p, x.kind)))].join('、')}外`;
  };
  for (const x of plan.deleteEdges) await press(box.getByRole('button', { name: `刪除關係：${quote(sName(x.from))} ${arrow(x.kind)} ${quote(sName(x.to))}`, exact: true }), 'Enter');
  for (const n of plan.deleteNodes) await press(box.getByRole('button', { name: `刪除元素：${n.name}`, exact: true }), 'Enter');
  for (const g of plan.deleteGroups) await press(box.getByRole('button', { name: `刪除元素：${g.name}`, exact: true }), 'Enter');
  const add = async (kind: string, name: string) => {
    await choose(page, box.getByRole('combobox', { name: '新增元素的種類', exact: true }), kindLabel(p, kind));
    await choose(page, box.getByRole('combobox', { name: '新增元素：詞庫中的詞', exact: true }), name);
    await press(box.getByRole('button', { name: '新增元素', exact: true }), 'Enter');
    // Focus moves to the new row.
    await expect(box.getByRole('group', { name: `${kindLabel(p, kind)}：${name}`, exact: true }).locator(':focus'), name).toHaveCount(1);
  };
  for (const g of plan.addGroups) await add(g.kind, term(g));
  const groups = r.groups ?? [];
  for (const n of plan.addNodes) await add(n.kind, term(n));
  // Each element where the reference puts it (a use case is added inside the boundary, an actor outside).
  for (const n of [...plan.keptNodes.map(([, b]) => b), ...plan.addNodes]) {
    const position = box.getByRole('combobox', { name: `${quote(term(n))}的位置`, exact: true });
    if (await position.count() && await position.locator('option:checked').textContent() !== where(n, groups)) await choose(page, position, where(n, groups));
  }
  for (const [x, y] of plan.relabel) {
    const info = p.edges[x.kind];
    await choose(page, box.getByRole('combobox', { name: `${quote(sName(x.from))} ${arrow(x.kind)} ${quote(sName(x.to))}的${info.labelName}`, exact: true }), y.label ?? `（不寫${info.labelName}）`);
  }
  for (const x of plan.addEdges) {
    const info = p.edges[x.kind];
    let [from, to] = [rNode(x.from), rNode(x.to)];
    // The editor offers an end only where the profile allows it; an association reads either way.
    if (!info.ends.some(([f, t]) => f === from.kind && t === to.kind)) [from, to] = [to, from];
    await choose(page, box.getByRole('combobox', { name: '新增關係的種類', exact: true }), `${info.label}（${info.option ?? info.endsText}）`);
    await choose(page, box.getByRole('combobox', { name: `新增關係：${info.directed ? '從' : '一端'}`, exact: true }), `${kindLabel(p, from.kind)}：${term(from)}`);
    await choose(page, box.getByRole('combobox', { name: `新增關係：${info.directed ? '到' : '另一端'}`, exact: true }), `${kindLabel(p, to.kind)}：${term(to)}`);
    if (info.labelName) await choose(page, box.getByRole('combobox', { name: `新增關係：${info.labelName}`, exact: true }), x.label ?? `（不寫${info.labelName}）`);
    await press(box.getByRole('button', { name: '新增關係', exact: true }), 'Enter');
    const legend = `${info.label}：${quote(term(from))} ${arrow(x.kind)} ${quote(term(to))}${x.label ? `（${info.labelName}：${x.label}）` : ''}`;
    await expect(box.getByRole('group', { name: legend, exact: true }).locator(':focus'), legend).toHaveCount(1);
  }
  return plan.built;
}

for (const lesson of modelLessons) {
  test(`${lesson.lessonId} ${lesson.title}：範例圖都有文字版；每個建模練習的起始圖未通過，只用鍵盤建出參考圖後通過、焦點留在「檢查」、文字版與參考圖一致；375 px 不水平捲動、選單至少 16 px`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto(`/curriculum/${lesson.slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(lesson.title);
    const models = curriculum.contents[lesson.lessonId]!.models!;
    // Every example diagram, and every fixed diagram an exercise shows beside its editor (MD2), is drawn on the server
    // with its text version, described with the diagrams it can refer to (a level-1 DFD opens with the process it
    // decomposes): the lesson's examples for an example, the exercise's fixed diagrams for an exercise. A deliberate
    // mistake lists the engine's rules.
    const drawn = async (d: { id: string; title: string; diagram: ModelDiagram }, ctx: ModelContext) => {
      const p = PROFILES[d.diagram.notation];
      await expect(page.getByRole('img', { name: `${d.title}（${p.name}，文字版在圖下方）`, exact: true }), d.id).toBeVisible();
      const lines = page.locator('figcaption', { has: page.getByText(`${d.title}（文字版）`, { exact: true }) }).locator('li');
      const expected = describeModel(d.diagram, new Map(), ctx);
      await expect(lines, d.id).toHaveCount(expected.length);
      const shown = await lines.allTextContents();
      for (const [i, line] of expected.entries()) expect(shown[i].startsWith(line), `${d.id}: ${line}`).toBe(true);
    };
    for (const e of models.exercises) for (const f of e.fixed ?? []) await drawn(f, fixedContext(e));
    const examples = exampleContext(models.diagrams);
    for (const d of models.diagrams) {
      const p = PROFILES[d.diagram.notation];
      await drawn(d, examples);
      // The note right after the example's heading lists exactly the rules the example says it shows (in the notation's order).
      const note = page.locator(`xpath=//h3[normalize-space()="${d.title}"]/following-sibling::div[@role="note"]`);
      const shows = [...d.shows ?? []].sort((a, b) => p.rules.indexOf(a) - p.rules.indexOf(b));
      if (!shows.length) await expect(note, d.id).toHaveCount(0);
      else await expect(note.locator('li > strong'), d.id).toHaveText(shows.map(rule => ruleLabel(d.diagram.notation, rule)));
    }
    // The product owner's condition (§14.1a, 3): each notation's own rules (UML, BPMN, DFD) and the lesson's stricter ones
    // are told apart in words.
    for (const notation of new Set([...models.diagrams.map(d => d.diagram.notation), ...models.exercises.map(e => e.solution.notation)]))
      await expect(page.locator('main')).toContainText(scopeLabel(notation, 'standard'));
    await expect(page.locator('main')).toContainText('本課的規則');
    for (const e of models.exercises) {
      const box = page.getByRole('article', { name: e.title, exact: true });
      const status = box.getByRole('status');
      const check = box.getByRole('button', { name: '檢查', exact: true });
      await expect(check, e.id).toBeVisible();
      await press(check, 'Enter');
      await expect(status, `${e.id} start`).toHaveText(/^還有 \d+ 項不符合，第一項是「.+」。$/);
      const built = await buildReference(page, box, e);
      await press(check, 'Enter');
      await expect(status, `${e.id} reference`).toHaveText('全部通過：每一條規則與需求都符合。');
      await expect(check).toBeFocused();
      await expect(box.getByRole('list', { name: '檢查結果' }).getByText('未通過', { exact: true })).toHaveCount(0);
      // The editor's drawing has its text version, the same model line by line (with the exercise's fixed diagrams it
      // refers to). Its name has a space before a notation named in Latin letters: 「你的 BPMN 流程圖」, 「你的資料流程圖」.
      const p = PROFILES[e.solution.notation], yours = `你的${/^[A-Za-z]/.test(p.name) ? ' ' : ''}${p.name}`;
      await expect(box.getByRole('img', { name: `${yours}（${p.name}，文字版在圖下方）`, exact: true })).toBeVisible();
      await expect(box.locator('figcaption', { has: page.getByText(`${yours}（文字版）`, { exact: true }) }).locator('li')).toHaveText(describeModel(built, new Map(), fixedContext(e)));
    }
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await noOverflow(page), '375 px 沒有水平溢出').toBeLessThanOrEqual(0);
    for (const e of models.exercises) {
      const sizes = await page.getByRole('article', { name: e.title, exact: true }).locator('select').evaluateAll(all => all.map(s => parseFloat(getComputedStyle(s).fontSize)));
      expect(sizes.length, e.id).toBeGreaterThan(0);
      for (const size of sizes) expect(size, `${e.id}：375 px 時選單的字級（iOS 在 16 px 以下會放大頁面）`).toBeGreaterThanOrEqual(16);
    }
  });
}

test('建模練習的編輯器延後載入：首頁、課綱與沒有建模練習的課不下載它，有建模練習的課在畫出練習後才下載', async ({ page }) => {
  // SA-2a: SA06 is the first lesson with a model exercise; SA-2b adds SA07 (BPMN and DFD, MD2); MIS-BPMN adds MIS04 and
  // MIS08 (1.1.0, BPMN beside their case exercises). DSY-4 adds DSY11 (BPMN, with case exercises); UX-1 adds UX02
  // (the design process in BPMN, beside its case exercises).
  expect(modelLessons.map(l => l.lessonId)).toEqual(['SA06', 'SA07', 'MIS04', 'MIS08', 'UX02', 'DSY11']);
  // The editor chunk carries its own labels and the use-case rules' ids; no other page's script does.
  const seen: string[] = [];
  page.on('response', async r => {
    if (!/\.js(\?|$)/.test(r.url())) return;
    try { if (/新增元素的種類|uc\.include-cycle/.test(await r.text())) seen.push(r.url()); } catch { /* gone */ }
  });
  const without = lessons.find(l => l.islandId === 'systems-analysis' && !curriculum.contents[l.lessonId]?.models)!;
  for (const path of ['/', '/curriculum', `/curriculum/${without.slug}`]) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(seen, `no editor on ${path}`).toEqual([]);
  }
  await page.goto(`/curriculum/${modelLessons[0].slug}`);
  await expect(page.getByRole('combobox', { name: '新增元素的種類' }).first()).toBeVisible();
  await expect.poll(() => seen.length).toBeGreaterThan(0);
});
