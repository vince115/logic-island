import { test as base, expect, type Locator, type Page } from '@playwright/test';
import { focusReady, isSiteConsoleError, isSitePageError, pickByTyping, trackNavigation } from './browser-input';
import { curriculum, lessons } from '@/content/curriculum';
import { kindLabel, mayJoin, normName, PROFILES, quote } from '@/lib/model/profiles';
import { ruleDef, ruleLabel, scopeLabel } from '@/lib/model/rules';
import { impactLines } from '@/lib/model/impact';
import { describeModel } from '@/lib/model/text';
import { MEMBER_LABELS, memberText, sameMember, VISIBILITY_NAMES } from '@/lib/model/class';
import { expand, lifelineText } from '@/lib/model/sequence';
import { eventsOf, guardsUsed, playMachine, stepText } from '@/lib/model/state';
import { activeRules, checkModel, fixedContext } from '@/lib/model/check';
import { siteLevels } from '@/lib/model/sitemap';
import { pageAbove, pagesUnder, placeUnder, removePage } from '@/lib/model/sitemap-edit';
import { exampleContext, exampleViolations } from '@/lib/model/validate';
import type { ModelContext, ModelDiagram, ModelDiagramExample, ModelEdge, ModelExercise, ModelGroup, ModelMember, ModelNode, ModelVisibility } from '@/lib/model/types';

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
 * SA-2c (SA08 and SA09): the builder also adds class members with their visibility, multiplicities, and a sequence
 * diagram's messages (one of them put before another) and fragments; a wide screen's class and sequence diagrams keep
 * every text inside its box and the drawing, apart from the others (SA0 §11; only a browser knows the real widths),
 * and a narrow one shows a sequence diagram as its numbered lines alone.
 * SA-3 (SA10): the builder also writes a transition's guard and action and ticks the events a state ignores; a state
 * machine is run by sending it events with the keyboard.
 * SA-4 (SA12 and SA15): the builder also draws architecture diagrams (layers, the system boundary, a container diagram
 * beside the context diagram it opens); their texts are checked like a class diagram's.
 * UX-3 (UX10): the builder also draws site maps, where a page is put under another with its 「上一層」 menu, not a
 * relationship added; moving a page takes the pages under it along.
 */
const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [async ({ page }, use) => {
    const errors: string[] = [];
    // Outside Chromium, the engine's own messages listed in e2e/browser-input.ts are recorded on the test, not counted.
    trackNavigation(page);
    page.on('console', message => { if (isSiteConsoleError(page, message)) errors.push(message.text()); });
    page.on('pageerror', error => { if (isSitePageError(page, error)) errors.push(error.message); });
    await use();
    expect(errors, 'Console 與未捕捉錯誤').toEqual([]);
  }, { auto: true }],
});
const modelLessons = lessons.filter(l => curriculum.contents[l.lessonId]?.models?.exercises.length);
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * Picks the option that reads `text` in a select by typing it (type-ahead), without opening its menu: key events for
 * every character (e2e/browser-input.ts). An engine with no key events for the text's characters sets the option with
 * selectOption and the test records `keyboard-not-covered`.
 */
async function choose(page: Page, select: Locator, text: string) {
  await pickByTyping(page, select, text, text);
  await expect(select.locator('option:checked'), text).toHaveText(text);
}
async function press(control: Locator, key: string) {
  await focusReady(control);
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
    // MD5: a state may have several transitions to another, told apart by what is written on them.
    const written = r.notation === 'state' ? `|${[x.label, x.guard, x.action].map(t => t ?? '').join('|')}` : '';
    return `${x.kind}|${(p.edges[x.kind].directed ? ab : ab.sort()).join('>')}${written}`;
  };
  const rGroups = new Map((r.groups ?? []).map(g => [groupKey(g), g])), sGroups = new Map((s.groups ?? []).map(g => [groupKey(g), g]));
  const rNodes = new Map(r.nodes.map(n => [nodeKey(n), n]));
  const rEdges = new Map(r.edges.map(x => [ends(r, x), x]));
  const keptNodes = s.nodes.filter(n => rNodes.has(nodeKey(n)));
  const keptEdges = s.edges.filter(x => rEdges.has(ends(s, x)) && keptNodes.some(n => n.id === x.from) && keptNodes.some(n => n.id === x.to));
  // MD3: a class's members in the order the editor will hold them: the starting diagram's, then the added ones.
  const members = (a: ModelNode, b: ModelNode): ModelNode => {
    const own = (a.members ?? []).map(m => b.members?.find(x => sameMember(x, m))).filter((m): m is ModelMember => !!m);
    return b.members ? { ...b, members: [...own, ...b.members.filter(m => !own.includes(m))] } : b;
  };
  const ordered = <T, K>(kept: T[], all: T[], key: (x: T) => K, has: (k: K) => boolean) => [...kept, ...all.filter(x => !has(key(x)))];
  // The editor keeps the starting diagram's level (a DFD's `view` and `refines`, MD2); the learner edits only its elements.
  const built: ModelDiagram = {
    notation: r.notation,
    ...s.view ? { view: s.view } : {},
    ...s.refines ? { refines: s.refines } : {},
    groups: ordered((s.groups ?? []).filter(g => rGroups.has(groupKey(g))).map(g => rGroups.get(groupKey(g))!), r.groups ?? [], groupKey, k => sGroups.has(k)),
    nodes: ordered(keptNodes.map(n => members(n, rNodes.get(nodeKey(n))!)), r.nodes, nodeKey, k => keptNodes.some(n => nodeKey(n) === k)),
    edges: ordered(keptEdges.map(x => rEdges.get(ends(s, x))!), r.edges, x => ends(r, x), k => keptEdges.some(x => ends(s, x) === k)),
  };
  // MD4: a sequence diagram's messages are added in order (the exercises start without any), then its fragments.
  if (p.layout === 'sequence') {
    expect([s.edges.length, s.fragments?.length ?? 0], `${e.id}: the starting diagram has no messages yet`).toEqual([0, 0]);
    built.edges = r.edges;
    if (r.fragments?.length) built.fragments = r.fragments;
  }
  // MD5: the events the machine knows are the starting diagram's; the ignored ones it has and the reference too stay, the others are ticked.
  const sameIgnore = (a: ModelDiagram, x: { node: string; event: string }, b: ModelDiagram, y: { node: string; event: string }) => name(a, x.node) === name(b, y.node) && normName(x.event) === normName(y.event);
  const keptIgnores = (s.ignores ?? []).filter(x => keptNodes.some(n => n.id === x.node)), ignores = r.ignores ?? [];
  const addIgnores = ignores.filter(y => !keptIgnores.some(x => sameIgnore(s, x, r, y)));
  if (s.events) built.events = s.events;
  const held = [...ignores.filter(y => !addIgnores.includes(y)), ...addIgnores];
  if (held.length) built.ignores = held;
  return {
    p, built, addIgnores,
    deleteIgnores: keptIgnores.filter(x => !ignores.some(y => sameIgnore(s, x, r, y))),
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

/** A member the reference gives class `n` that the starting diagram's class of that name lacks (undefined if none). */
function missing(e: ModelExercise, n: ModelNode): ModelMember | undefined {
  const start = e.starter.nodes.find(x => normName(x.name) === normName(n.name));
  return start ? n.members?.find(m => !start.members?.some(x => sameMember(x, m))) : undefined;
}

/** Builds the exercise's reference diagram from its starting one in the editor, by keyboard only. */
async function buildReference(page: Page, box: Locator, e: ModelExercise) {
  if (e.solution.notation === 'sitemap') return buildSiteMap(page, box, e);
  const plan = steps(e), { p } = plan, r = e.solution, s = e.starter;
  const sName = (id: string) => s.nodes.find(n => n.id === id)!.name, rNode = (id: string) => r.nodes.find(n => n.id === id)!;
  const term = (n: { name: string }) => e.terms.find(t => normName(t.name) === normName(n.name))!.name;
  const arrow = (kind: string) => p.edges[kind].directed ? '→' : '—';
  // MD4: a lifeline reads 「名稱:類別」, the class its term is offered with.
  const shown = (n: ModelNode) => lifelineText({ ...n, name: term(n) });
  const where = (n: ModelNode, groups: readonly ModelGroup[]) => {
    const g = groups.find(x => x.id === n.in);
    return g ? `在${kindLabel(p, g.kind)}${quote(g.name)}內` : `在${[...new Set(groups.map(x => kindLabel(p, x.kind)))].join('、')}外`;
  };
  // MD5: one of several transitions with the same ends is told apart by its number among them.
  const left = [...s.edges];
  for (const x of plan.deleteEdges) {
    const twins = left.filter(y => y.kind === x.kind && y.from === x.from && y.to === x.to), nth = twins.length > 1 ? `（第 ${twins.indexOf(x) + 1} 條）` : '';
    await press(box.getByRole('button', { name: `刪除關係：${quote(sName(x.from))} ${arrow(x.kind)} ${quote(sName(x.to))}${nth}`, exact: true }), 'Enter');
    left.splice(left.indexOf(x), 1);
  }
  for (const n of plan.deleteNodes) await press(box.getByRole('button', { name: `刪除元素：${n.name}`, exact: true }), 'Enter');
  for (const g of plan.deleteGroups) await press(box.getByRole('button', { name: `刪除元素：${g.name}`, exact: true }), 'Enter');
  const add = async (kind: string, name: string) => {
    await choose(page, box.getByRole('combobox', { name: '新增元素的種類', exact: true }), kindLabel(p, kind));
    await choose(page, box.getByRole('combobox', { name: '新增元素：詞庫中的詞', exact: true }), name);
    await press(box.getByRole('button', { name: '新增元素', exact: true }), 'Enter');
    // Focus moves to the new row.
    await expect(box.getByRole('group', { name: `${kindLabel(p, kind)}：${name}`, exact: true }).locator(':focus'), name).toHaveCount(1);
  };
  // MD3: the members a class still lacks, from the member bank, each with its visibility; focus moves to the bank, or
  // to the choice of class once the bank holds nothing more for it.
  const visibility = (v: ModelVisibility) => `${v} ${VISIBILITY_NAMES[v]}`;
  const addMembers = async (from: ModelNode | undefined, n: ModelNode) => {
    for (const m of n.members ?? []) {
      if (from?.members?.some(x => sameMember(x, m))) continue;
      const bank = box.getByRole('combobox', { name: '新增成員：成員庫中的成員', exact: true }), owner = box.getByRole('combobox', { name: '新增成員：加進哪一個', exact: true });
      await choose(page, owner, `${kindLabel(p, n.kind)}：${term(n)}`);
      await choose(page, bank, `${MEMBER_LABELS[m.kind]}：${memberText(m)}${m.abstract ? '（抽象）' : ''}`);
      if (m.visibility) await choose(page, box.getByRole('combobox', { name: '新增成員的可見性', exact: true }), visibility(m.visibility));
      await press(box.getByRole('button', { name: '新增成員', exact: true }), 'Enter');
      await expect(await bank.isDisabled() ? owner : bank, memberText(m)).toBeFocused();
    }
  };
  for (const g of plan.addGroups) await add(g.kind, term(g));
  const groups = r.groups ?? [];
  for (const n of plan.addNodes) await add(n.kind, shown(n));
  for (const n of [...plan.keptNodes, ...plan.addNodes.map(n => [undefined, n] as const)]) await addMembers(n[0], n[1]);
  // Each element where the reference puts it (a use case is added inside the boundary, an actor outside).
  for (const n of [...plan.keptNodes.map(([, b]) => b), ...plan.addNodes]) {
    const position = box.getByRole('combobox', { name: `${quote(term(n))}的位置`, exact: true });
    if (await position.count() && await position.locator('option:checked').textContent() !== where(n, groups)) await choose(page, position, where(n, groups));
  }
  for (const [x, y] of plan.relabel) {
    const info = p.edges[x.kind];
    await choose(page, box.getByRole('combobox', { name: `${quote(sName(x.from))} ${arrow(x.kind)} ${quote(sName(x.to))}的${info.labelName}`, exact: true }), y.label ?? `（不寫${info.labelName}）`);
  }
  if (p.layout === 'sequence') { await addMessages(page, box, e, shown); return plan.built; }
  for (const x of plan.addEdges) {
    const info = p.edges[x.kind];
    let [from, to] = [rNode(x.from), rNode(x.to)];
    // The editor offers an end only where the profile allows it; an association reads either way.
    if (!mayJoin(info, from.kind, to.kind)) [from, to] = [to, from];
    await choose(page, box.getByRole('combobox', { name: '新增關係的種類', exact: true }), `${info.label}（${info.option ?? info.endsText}）`);
    const roles = info.roles ?? (info.directed ? ['從', '到'] : ['一端', '另一端']);
    await choose(page, box.getByRole('combobox', { name: `新增關係：${roles[0]}`, exact: true }), `${kindLabel(p, from.kind)}：${term(from)}`);
    await choose(page, box.getByRole('combobox', { name: `新增關係：${roles[1]}`, exact: true }), `${kindLabel(p, to.kind)}：${term(to)}`);
    // MD3: how many at each end, named after the element there (a relationship with oneself: 「一端」 and 「另一端」).
    const side = (n: ModelNode, nth: string) => box.getByRole('combobox', { name: `新增關係：${quote(term(n))}${from === to ? nth : '那一端'}的多重性`, exact: true });
    if (x.ends?.from) await choose(page, side(from, '一端'), x.ends.from);
    if (x.ends?.to) await choose(page, side(to, '另一端'), x.ends.to);
    const label = box.getByRole('combobox', { name: `新增關係：${info.labelName}`, exact: true });
    if (info.labelName && (!info.labelOptional || await label.count())) await choose(page, label, x.label ?? `（不寫${info.labelName}）`);
    // MD5: a transition's guard and action, where the exercise offers any.
    for (const [part, what] of [['guard', '守衛'], ['action', '動作']] as const)
      if (r.notation === 'state' && (part === 'guard' ? e.guards : e.actions)?.length) await choose(page, box.getByRole('combobox', { name: `新增關係：${what}`, exact: true }), x[part] ?? `（不寫${what}）`);
    await press(box.getByRole('button', { name: '新增關係', exact: true }), 'Enter');
    const written = [x.label && `${info.labelName}：${x.label}`, x.guard && `守衛：${x.guard}`, x.action && `動作：${x.action}`].filter(Boolean).join('；');
    const legend = `${info.label}：${quote(term(from))} ${arrow(x.kind)} ${quote(term(to))}${x.ends ? `（${x.ends.from ?? '不寫'} 對 ${x.ends.to ?? '不寫'}）` : ''}${written ? `（${written}）` : ''}`;
    await expect(box.getByRole('group', { name: legend, exact: true }).locator(':focus'), legend).toHaveCount(1);
  }
  // MD5: the events a state ignores on purpose, as its checkboxes; the focus stays on the one just pressed.
  const tick = async (state: string, event: string, on: boolean) => {
    const one = box.getByRole('group', { name: `${quote(state)}忽略的事件`, exact: true }).getByRole('checkbox', { name: event, exact: true });
    await press(one, 'Space');
    await expect(one, `${state}：${event}`).toBeChecked({ checked: on });
    await expect(one).toBeFocused();
  };
  for (const x of plan.deleteIgnores) await tick(sName(x.node), x.event, false);
  for (const x of plan.addIgnores) await tick(term(rNode(x.node)), x.event, true);
  return plan.built;
}

/**
 * MD7: the reference's pages, from the top down so that the page above is always on the map: one the starting map lacks
 * is added with its 「上一層」 chosen, one that is elsewhere is moved with its own menu. Returns the map the editor holds
 * afterwards (the same changes made with its functions), whose pages are then each under the reference's page.
 */
async function buildSiteMap(page: Page, box: Locator, e: ModelExercise): Promise<ModelDiagram> {
  const r = e.solution, level = siteLevels(r);
  const find = (d: ModelDiagram, name: string) => d.nodes.find(n => normName(n.name) === normName(name));
  const above = (d: ModelDiagram, name: string) => { const up = pageAbove(d, find(d, name)!.id); return up && d.nodes.find(n => n.id === up)!.name; };
  let now = e.starter;
  for (const n of e.starter.nodes.filter(n => !find(r, n.name))) {
    await press(box.getByRole('button', { name: `刪除元素：${n.name}`, exact: true }), 'Enter');
    now = removePage(now, n.id);
  }
  for (const { name, id } of [...r.nodes].sort((a, b) => level.get(a.id)! - level.get(b.id)!)) {
    const up = above(r, name), here = find(now, name), own = box.getByRole('combobox', { name: `${quote(name)}的上一層`, exact: true });
    if (here && above(now, name) === up) continue;
    if (here) await choose(page, own, up ?? '（沒有上一層）');
    else {
      await choose(page, box.getByRole('combobox', { name: '新增元素：詞庫中的詞', exact: true }), e.terms.find(t => normName(t.name) === normName(name))!.name);
      await choose(page, box.getByRole('combobox', { name: '新增元素：上一層', exact: true }), up ?? '（沒有上一層）');
      await press(box.getByRole('button', { name: '新增元素', exact: true }), 'Enter');
      now = { ...now, nodes: [...now.nodes, { id: `new-${id}`, kind: 'page', name }] };
    }
    // Focus is on the page's own menu: it moved there with a new row, and stays there after a move.
    await expect(own, name).toBeFocused();
    now = placeUnder(now, find(now, name)!.id, up && find(now, up)!.id);
  }
  expect(now.nodes.map(n => [n.name, above(now, n.name)]).sort(), `${e.id}：每一頁的上一層`).toEqual(r.nodes.map(n => [n.name, above(r, n.name)]).sort());
  return now;
}

/** MD4: adds the reference's messages (the second one last, put before the next) and its fragments, by keyboard only. */
async function addMessages(page: Page, box: Locator, e: ModelExercise, shown: (n: ModelNode) => string) {
  const r = e.solution, p = PROFILES[r.notation], node = (id: string) => r.nodes.find(n => n.id === id)!;
  const pick = (name: string, text: string) => choose(page, box.getByRole('combobox', { name, exact: true }), text);
  const numbered = (i: number, x: ModelEdge) => `第 ${i + 1} 則：${x.label?.trim() || kindLabel(p, x.kind)}`;
  const addOne = async (x: ModelEdge, at: number, before?: ModelEdge) => {
    const info = p.edges[x.kind], option = (id: string) => `${kindLabel(p, node(id).kind)}：${shown(node(id))}`;
    await pick('新增訊息的種類', `${info.label}（${info.option}）`);
    await pick(`新增訊息：${info.roles![0]}`, option(x.from));
    await pick(`新增訊息：${info.roles![1]}`, option(x.to));
    await pick('新增訊息：訊息', x.label ?? '（不寫訊息）');
    await pick('新增訊息的順序', before ? `${numbered(at, before)} 之前` : '排在最後');
    await press(box.getByRole('button', { name: '新增訊息', exact: true }), 'Enter');
    // Focus moves to the new message's row, which says its position, its kind, its ends and its text.
    await expect(box.getByRole('combobox', { name: `第 ${at + 1} 則的訊息`, exact: true })).toBeFocused();
  };
  for (const [i, x] of r.edges.entries()) if (i !== 1 || r.edges.length < 3) await addOne(x, i > 1 ? i - 1 : i);
  if (r.edges.length >= 3) await addOne(r.edges[1], 1, r.edges[2]);
  const rows = box.getByRole('list', { name: '圖上的訊息，依時間排列' }).locator('legend');
  await expect(rows).toHaveText(r.edges.map((x, i) => new RegExp(`^第 ${i + 1} 則\\s+${kindLabel(p, x.kind)}：${[node(x.from), node(x.to)].map(n => quote(n.name)).join(' → ')}`)));
  const at = (id: string) => r.edges.findIndex(x => x.id === id), option = (id: string) => numbered(at(id), r.edges[at(id)]);
  const kinds: Record<string, string> = { alt: 'alt（依情況擇一）', opt: 'opt（條件成立才做）', loop: 'loop（重複）' };
  for (const [i, f] of (r.fragments ?? []).entries()) {
    const [first, ...more] = f.operands;
    await pick('新增片段的種類', kinds[f.kind]);
    await pick('新增片段：守衛', `[${first.guard}]`);
    await pick('新增片段：第一則訊息', option(first.first));
    await pick('新增片段：最後一則訊息', option(first.last));
    await press(box.getByRole('button', { name: '新增片段', exact: true }), 'Enter');
    for (const [k, o] of more.entries()) {
      const part = `第 ${i + 1} 個片段的第 ${k + 2} 個操作數`;
      await press(box.getByRole('button', { name: `新增操作數：第 ${i + 1} 個片段`, exact: true }), 'Enter');
      await expect(box.getByRole('combobox', { name: `${part}的守衛`, exact: true })).toBeFocused();
      await pick(`${part}的守衛`, `[${o.guard}]`);
      await pick(`${part}的最後一則訊息`, option(o.last));
      await pick(`${part}的第一則訊息`, option(o.first));
    }
  }
}

/** MD4: a sequence diagram's drawing gives way to its numbered lines on a screen up to 640 px wide (§5.5). */
const narrow = (page: Page) => (page.viewportSize()?.width ?? 0) <= 640;
async function expectDrawn(page: Page, drawing: Locator, notation: ModelDiagram['notation'], id: string) {
  if (notation === 'sequence' && narrow(page)) await expect(drawing, `${id}：窄螢幕只有文字版`).toHaveCount(0);
  else await expect(drawing, id).toBeVisible();
}
/**
 * What only a browser can check (§11): with the real fonts, every text of the drawing stays inside the drawing, a class's
 * or a lifeline's text inside its box, and no two texts of the drawing cover each other.
 */
const misplacedTexts = (drawing: Locator) => drawing.evaluate(el => {
  const svg = el as unknown as SVGSVGElement, view = svg.viewBox.baseVal, found: string[] = [];
  const texts = [...svg.querySelectorAll('text')].map(t => ({ t, text: t.textContent ?? '', b: t.getBBox() }));
  const inside = (b: DOMRect, x: number, y: number, w: number, h: number) => b.x >= x - 0.5 && b.y >= y - 0.5 && b.x + b.width <= x + w + 0.5 && b.y + b.height <= y + h + 0.5;
  for (const { t, text, b } of texts) {
    if (!inside(b, view.x, view.y, view.width, view.height)) found.push(`${text}：在圖的外面`);
    const g = t.closest('g:has(> rect)'), r = g?.querySelector<SVGRectElement>(':scope > rect')?.getBBox();
    // A fork's or a join's bar (8 wide) has its name below it, not in it.
    if (r && r.width > 20 && !inside(b, r.x, r.y, r.width, r.height)) found.push(`${text}：超出方框`);
  }
  for (const [i, a] of texts.entries()) for (const c of texts.slice(i + 1)) {
    const w = Math.min(a.b.x + a.b.width, c.b.x + c.b.width) - Math.max(a.b.x, c.b.x), h = Math.min(a.b.y + a.b.height, c.b.y + c.b.height) - Math.max(a.b.y, c.b.y);
    if (w > 1 && h > 3) found.push(`${a.text} 與 ${c.text} 重疊`);
  }
  return found;
});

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
    const drawn = async (d: Pick<ModelDiagramExample, 'id' | 'title' | 'diagram' | 'shows'>, ctx: ModelContext) => {
      const p = PROFILES[d.diagram.notation];
      const drawing = page.getByRole('img', { name: `${d.title}（${p.name}，文字版在圖下方）`, exact: true });
      await expectDrawn(page, drawing, d.diagram.notation, d.id);
      if (['class', 'sequence', 'activity', 'state', 'component'].includes(d.diagram.notation) && !narrow(page)) expect(await misplacedTexts(drawing), `${d.id}：圖上的文字`).toEqual([]);
      const lines = page.locator('figcaption', { has: page.getByText(`${d.title}（文字版）`, { exact: true }) }).locator('li');
      // Word for word, with 「（違反：…）」 at every element that breaks a rule and nowhere else: at the end of its line, or
      // on a site map, whose line lists several pages (MD7), beside the page itself.
      const broken = new Map<string, string[]>();
      for (const f of exampleViolations({ ...d, description: '' }, ctx)) for (const id of f.elements ?? []) broken.set(id, [...broken.get(id) ?? [], ruleLabel(d.diagram.notation, f.rule)]);
      await expect(lines, d.id).toHaveText(describeModel(d.diagram, broken, ctx));
    };
    for (const e of models.exercises) for (const f of e.fixed ?? []) await drawn(f, fixedContext(e));
    const examples = exampleContext(models.diagrams);
    for (const d of models.diagrams) {
      const p = PROFILES[d.diagram.notation];
      await drawn(d, examples);
      // The note right after the example's heading lists exactly the rules the example says it shows (in the notation's order).
      const notes = page.locator(`xpath=//h3[normalize-space()="${d.title}"]/following-sibling::div[@role="note"]`), note = notes.filter({ hasText: '這張圖刻意示範錯誤' });
      const shows = [...d.shows ?? []].sort((a, b) => p.rules.indexOf(a) - p.rules.indexOf(b));
      if (!shows.length) await expect(note, d.id).toHaveCount(0);
      else await expect(note.locator('li > strong'), d.id).toHaveText(shows.map(rule => ruleLabel(d.diagram.notation, rule)));
      // MD6: a second note says what a change of each element the example names affects.
      await expect(notes.filter({ hasText: '改動的影響' }).getByRole('listitem'), d.id).toHaveText(impactLines(d.diagram, d.impact ?? []));
    }
    // The product owner's condition (§14.1a, 3): each notation's own rules (UML, BPMN, DFD) and the lesson's stricter ones
    // are told apart in words.
    for (const notation of new Set([...models.diagrams.map(d => d.diagram.notation), ...models.exercises.map(e => e.solution.notation)]))
      if (PROFILES[notation].rules.some(id => ruleDef(id)!.scope === 'standard' && !ruleDef(id)!.standard)) await expect(page.locator('main')).toContainText(scopeLabel(notation, 'standard'));
    await expect(page.locator('main')).toContainText('本課的規則');
    // MD6: an architecture diagram's rules are all the lesson's, but the one C4 makes (a context diagram's one system).
    for (const e of models.exercises.filter(e => e.solution.notation === 'component')) {
      const own = activeRules(e).filter(id => ruleDef(id)!.scope === 'standard');
      expect(own, e.id).toEqual(e.solution.view === 'context' ? ['c4.context'] : []);
      for (const id of own) await expect(page.getByRole('article', { name: e.title, exact: true }), e.id).toContainText(`${ruleDef(id)!.standard} 的規定`);
    }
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
      const drawing = box.getByRole('img', { name: `${yours}（${p.name}，文字版在圖下方）`, exact: true });
      await expectDrawn(page, drawing, e.solution.notation, e.id);
      if (['class', 'sequence', 'activity', 'state', 'component'].includes(e.solution.notation) && !narrow(page)) expect(await misplacedTexts(drawing), `${e.id}：圖上的文字`).toEqual([]);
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

test('循序圖（SA09）：只用鍵盤移動訊息後不通過、移回來就通過，焦點留在按鈕；「依情境展開」照守衛列出送出的訊息', async ({ page }) => {
  test.setTimeout(180_000);
  // The first published sequence-diagram exercise with a fragment, and the first example that plays one.
  const lesson = modelLessons.find(l => curriculum.contents[l.lessonId]!.models!.exercises.some(e => e.solution.fragments?.length))!;
  const models = curriculum.contents[lesson.lessonId]!.models!, e = models.exercises.find(x => x.solution.fragments?.length)!;
  const example = models.diagrams.find(d => d.play && d.diagram.fragments?.some(f => f.kind === 'alt'))!;
  await page.goto(`/curriculum/${lesson.slug}`);
  // A scenario's messages, in words: who to whom, the text and the kind.
  const p = PROFILES.sequence;
  const sent = (d: ModelDiagram, holds: string[]) => expand(d, { holds }).map((i, k) => {
    const x = d.edges[i], name = (id: string) => quote(d.nodes.find(n => n.id === id)!.name);
    return `${k + 1}. ${name(x.from)} → ${name(x.to)}${x.label ? `：${x.label}` : ''}（${kindLabel(p, x.kind)}）`;
  });
  const plays = async (group: Locator, d: ModelDiagram) => {
    const guards = [...new Set(d.fragments!.filter(f => f.kind !== 'loop').flatMap(f => f.operands.map(o => o.guard)).filter(g => g !== 'else'))];
    const list = group.getByRole('list', { name: '這個情境送出的訊息' }).getByRole('listitem');
    await expect(list).toHaveText(sent(d, guards));
    for (const g of guards) await press(group.getByRole('checkbox', { name: `[${g}] 成立`, exact: true }), 'Space');
    await expect(list).toHaveText(sent(d, []));
  };
  await plays(page.getByRole('group', { name: `${example.title}：依情境展開`, exact: true }), example.diagram);

  const box = page.getByRole('article', { name: e.title, exact: true }), status = box.getByRole('status'), check = box.getByRole('button', { name: '檢查', exact: true });
  await expect(check).toBeVisible();
  await buildReference(page, box, e);
  await press(check, 'Enter');
  await expect(status).toHaveText('全部通過：每一條規則與需求都符合。');
  const first = e.solution.edges[0].label!;
  await press(box.getByRole('button', { name: `下移：第 1 則 ${quote(first)}`, exact: true }), 'Enter');
  await expect(box.getByRole('button', { name: `下移：第 2 則 ${quote(first)}`, exact: true })).toBeFocused();
  await expect(box.locator('[aria-live="polite"]').first()).toHaveText(`${quote(first)}現在是第 2 則訊息。`);
  await press(check, 'Enter');
  await expect(status).toHaveText(/^還有 \d+ 項不符合/);
  await press(box.getByRole('button', { name: `上移：第 2 則 ${quote(first)}`, exact: true }), 'Enter');
  // At the top 「上移」 is disabled, so focus goes to 「下移」.
  await expect(box.getByRole('button', { name: `下移：第 1 則 ${quote(first)}`, exact: true })).toBeFocused();
  await press(check, 'Enter');
  await expect(status).toHaveText('全部通過：每一條規則與需求都符合。');
  await plays(box.getByRole('group', { name: '你的循序圖：依情境展開', exact: true }), e.solution);
});

test('狀態圖（SA10）：只用鍵盤送出事件，狀態隨守衛改變，收回與重新開始；取消一個忽略的事件後不通過、勾回來就通過，焦點留在核取方塊', async ({ page }) => {
  test.setTimeout(180_000);
  // The first published example the reader may run, and the first exercise that asks every state about every event.
  const lesson = modelLessons.find(l => curriculum.contents[l.lessonId]!.models!.diagrams.some(d => d.play && d.diagram.notation === 'state'))!;
  const models = curriculum.contents[lesson.lessonId]!.models!, example = models.diagrams.find(d => d.play && d.diagram.notation === 'state')!;
  const e = models.exercises.find(x => x.rules?.includes('state.unhandled') && x.solution.ignores?.length)!;
  await page.goto(`/curriculum/${lesson.slug}`);
  /** Sends every event once with no guard holding and once with all of them, and compares each step with the engine's. */
  const runs = async (group: Locator, d: ModelDiagram) => {
    const events = eventsOf(d), guards = guardsUsed(d), list = group.getByRole('list', { name: '送出的事件' }).getByRole('listitem');
    const send = async (event: string) => press(group.getByRole('group', { name: '送出一個事件' }).getByRole('button', { name: event, exact: true }), 'Enter');
    const told = (sent: { event: string; holds?: string[] }[]) => playMachine(d, sent).steps.map(stepText);
    const sent: { event: string; holds?: string[] }[] = [];
    for (const event of events) { await send(event); sent.push({ event }); }
    for (const g of guards) await press(group.getByRole('checkbox', { name: `[${g}]`, exact: true }), 'Space');
    for (const event of events) { await send(event); sent.push({ event, ...guards.length ? { holds: guards } : {} }); }
    await expect(list).toHaveText(told(sent));
    const now = playMachine(d, sent).at!;
    await expect(group.locator('[aria-live="polite"]')).toHaveText(`第 ${sent.length} 個事件：${told(sent).at(-1)}現在在${kindLabel(PROFILES.state, now.kind)}${quote(now.name)}。`);
    await press(group.getByRole('button', { name: '收回上一個事件', exact: true }), 'Enter');
    await expect(list).toHaveText(told(sent.slice(0, -1)));
    await press(group.getByRole('button', { name: '重新開始', exact: true }), 'Enter');
    await expect(list).toHaveCount(0);
  };
  expect(eventsOf(example.diagram).length * 2, '讀者最多送 20 個事件').toBeLessThanOrEqual(20);
  await runs(page.getByRole('group', { name: `${example.title}：逐一送出事件`, exact: true }), example.diagram);

  const box = page.getByRole('article', { name: e.title, exact: true }), status = box.getByRole('status'), check = box.getByRole('button', { name: '檢查', exact: true });
  await expect(check).toBeVisible();
  await buildReference(page, box, e);
  await press(check, 'Enter');
  await expect(status).toHaveText('全部通過：每一條規則與需求都符合。');
  await runs(box.getByRole('group', { name: '你的狀態圖：逐一送出事件', exact: true }), e.solution);
  const first = e.solution.ignores![0], state = e.solution.nodes.find(n => n.id === first.node)!.name;
  const ignored = box.getByRole('group', { name: `${quote(state)}忽略的事件`, exact: true }).getByRole('checkbox', { name: first.event, exact: true });
  await press(ignored, 'Space');
  await expect(ignored).not.toBeChecked();
  await expect(ignored).toBeFocused();
  await expect(box.locator('[aria-live="polite"]').filter({ hasText: '不再忽略' })).toHaveText(`${quote(state)}不再忽略${quote(first.event)}。`);
  await press(check, 'Enter');
  await expect(status).toHaveText(/^還有 \d+ 項不符合/);
  await press(ignored, 'Space');
  await press(check, 'Enter');
  await expect(status).toHaveText('全部通過：每一條規則與需求都符合。');
});

test('容器圖（SA15）：只用鍵盤把一個容器移出系統邊界後不通過、移回來就通過，焦點留在位置選單', async ({ page }) => {
  test.setTimeout(180_000);
  // The first published exercise that opens a context diagram into its containers.
  const lesson = modelLessons.find(l => curriculum.contents[l.lessonId]!.models!.exercises.some(e => e.solution.view === 'container'))!;
  const e = curriculum.contents[lesson.lessonId]!.models!.exercises.find(x => x.solution.view === 'container')!, boundary = e.solution.groups!.find(g => g.kind === 'boundary')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = page.getByRole('article', { name: e.title, exact: true }), status = box.getByRole('status'), check = box.getByRole('button', { name: '檢查', exact: true });
  await expect(check).toBeVisible();
  await buildReference(page, box, e);
  const container = e.solution.nodes.find(n => n.kind === 'container')!;
  const position = box.getByRole('combobox', { name: `${quote(container.name)}的位置`, exact: true });
  await choose(page, position, '在系統邊界外');
  await expect(position).toBeFocused();
  await press(check, 'Enter');
  await expect(status).toHaveText(/^還有 \d+ 項不符合/);
  await expect(box.getByRole('list', { name: '檢查結果' })).toContainText(ruleLabel('component', 'c4.container'));
  await choose(page, position, `在系統邊界${quote(boundary.name)}內`);
  await expect(position).toBeFocused();
  await press(check, 'Enter');
  await expect(status).toHaveText('全部通過：每一條規則與需求都符合。');
});

test('網站地圖（UX10）：只用鍵盤把一頁連同底下的頁移到別處，太深就不通過並標在那些頁上，移回來就通過；選單不列出自己與底下的頁；重設回到起始圖', async ({ page }) => {
  test.setTimeout(180_000);
  // The first published exercise on a site map whose levels are limited.
  const lesson = modelLessons.find(l => curriculum.contents[l.lessonId]!.models!.exercises.some(e => e.solution.notation === 'sitemap' && e.rules?.includes('ia.depth')))!;
  const e = curriculum.contents[lesson.lessonId]!.models!.exercises.find(x => x.solution.notation === 'sitemap' && x.rules?.includes('ia.depth'))!;
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = page.getByRole('article', { name: e.title, exact: true }), status = box.getByRole('status'), check = box.getByRole('button', { name: '檢查', exact: true });
  const lines = box.locator('figcaption', { has: page.getByText('你的網站地圖（文字版）', { exact: true }) }).locator('li');
  await expect(check).toBeVisible();
  const start = await lines.allTextContents();
  expect(start.length).toBeGreaterThan(0);
  const built = await buildReference(page, box, e), named = (id: string) => built.nodes.find(n => n.id === id)!.name;
  await press(check, 'Enter');
  await expect(status).toHaveText('全部通過：每一條規則與需求都符合。');
  // An entry with pages under it goes under another entry, and they go along: a level too deep.
  const level = siteLevels(built), [one, other] = built.nodes.filter(n => level.get(n.id) === 2 && pagesUnder(built, n.id).length), under = pagesUnder(built, one.id);
  const menu = box.getByRole('combobox', { name: `${quote(one.name)}的上一層`, exact: true }), home = named(pageAbove(built, one.id)!);
  // No circle can be drawn: neither the page itself nor a page under it is in its menu; every other page is.
  expect((await menu.locator('option').allTextContents()).sort()).toEqual(['（沒有上一層）', ...built.nodes.filter(n => n !== one && !under.includes(n.id)).map(n => n.name)].sort());
  await choose(page, menu, other.name);
  await expect(menu).toBeFocused();
  const moved = placeUnder(built, one.id, other.id);
  await expect(lines).toHaveText(describeModel(moved));
  await press(check, 'Enter');
  await expect(status).toHaveText(/^還有 \d+ 項不符合/);
  await expect(check).toBeFocused();
  const result = checkModel(e, moved), marks = new Map<string, string[]>();
  for (const r of result.results) for (const f of r.failures) for (const id of f.elements ?? []) marks.set(id, [...marks.get(id) ?? [], r.label]);
  expect(under.map(id => marks.get(id)), '太深的是底下的每一頁').toEqual(under.map(() => [ruleLabel('sitemap', 'ia.depth')]));
  await expect(lines).toHaveText(describeModel(moved, marks));
  await expect(box.getByRole('list', { name: '檢查結果' })).toContainText(`${quote(named(under[0]))}在第 4 層`);
  await choose(page, menu, home);
  await expect(menu).toBeFocused();
  await press(check, 'Enter');
  await expect(status).toHaveText('全部通過：每一條規則與需求都符合。');
  // 「重設」: the starting map again, with no result, and it fails as it did at first.
  await press(box.getByRole('button', { name: '重設', exact: true }), 'Enter');
  await expect(lines).toHaveText(start);
  await expect(box.getByRole('list', { name: '檢查結果' })).toHaveCount(0);
  await press(check, 'Enter');
  await expect(status).toHaveText(/^還有 \d+ 項不符合/);
});

test('資料流程圖（SA07）：在觸控螢幕按「新增」「刪除」，焦點到那一列，不到選單；用滑鼠或鍵盤仍到選單', async ({ page, browserName, hasTouch }) => {
  // P1-62 (2026-12-23, iOS simulator): Safari on an iPhone opens a select's menu when the page focuses it during a press.
  // No engine here does, so what is held is the focus. A touch screen is what the browser says it has (maxTouchPoints):
  // Chromium's phone project says so, Playwright's Firefox does not even with `hasTouch`.
  const lesson = modelLessons.find(l => curriculum.contents[l.lessonId]!.models!.exercises.some(x => x.solution.notation === 'dfd'))!;
  const e = curriculum.contents[lesson.lessonId]!.models!.exercises.find(x => x.solution.notation === 'dfd')!;
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = page.getByRole('article', { name: e.title, exact: true }), button = (name: string | RegExp) => box.getByRole('button', { name, exact: true });
  await expect(button('檢查')).toBeVisible();
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (browserName === 'chromium') expect(touch).toBe(!!hasTouch);
  const point = (b: Locator) => hasTouch ? b.tap() : b.click();
  const row = box.locator('fieldset:focus'), menu = box.locator('select:focus');
  const landed = async (what: string) => {
    await expect(touch ? row : menu, what).toHaveCount(1);
    await expect(touch ? menu : row, what).toHaveCount(0);
  };
  // The starting diagram has the system alone: a relationship needs an external entity, whose own row has no select.
  const other = e.terms.find(t => t.kinds.includes('external') && !e.starter.nodes.some(n => normName(n.name) === normName(t.name)))!;
  await box.getByRole('combobox', { name: '新增元素的種類', exact: true }).selectOption({ label: kindLabel(PROFILES.dfd, 'external') });
  await box.getByRole('combobox', { name: '新增元素：詞庫中的詞', exact: true }).selectOption({ label: other.name });
  await point(button('新增元素'));
  await expect(button(`刪除元素：${other.name}`)).toBeFocused();
  // The ends chosen already are legal ones; the row of a relationship starts with the select of its data.
  const text = box.getByRole('combobox', { name: `新增關係：${PROFILES.dfd.edges.flow.labelName}`, exact: true }), said = box.locator('[aria-live="polite"]').filter({ hasText: /^已/ });
  for (const label of e.labels!.slice(0, 2)) {
    await text.selectOption({ label });
    await point(button('新增關係'));
    await expect(said).toContainText(label);
    await landed(`新增 ${label}`);
  }
  const added = box.getByRole('group', { name: new RegExp(`${e.labels![1]}）$`) });
  await expect(touch ? added.and(row) : added.locator('select:focus'), '在剛加的那一列').toHaveCount(1);
  await expect(added.getByRole('combobox'), '看得到剛加的那一列').toBeInViewport();
  await point(added.getByRole('button', { name: /^刪除關係/ }));
  await expect(said).toContainText('已刪除');
  await landed('刪除');
  // The keyboard goes straight to the select on the same page.
  await text.selectOption({ label: e.labels![1] });
  await press(button('新增關係'), 'Enter');
  await expect(menu).toHaveCount(1);
});

test('減少動態效果時，建模圖的方框和文字同時更新：新增成員的同一刻，每個方框量到的位置與大小就是它的屬性', async ({ page }) => {
  // globals.css gives every element a 0.01 ms transition when the learner asks for reduced motion, as playwright.config.ts
  // does. A rect's x, y, width and height are CSS properties, a text's x and y are not, so without the drawings' own rule
  // (db-activities.module.css) a box kept its old place and size until the next frame while its texts had already moved:
  // misplacedTexts, measuring in that frame, found a class's name and its last member outside the box (SA09 and SA11,
  // 2026-12-12). The member is added and the drawing read in the same task, so no frame can come in between.
  const lesson = modelLessons.find(l => curriculum.contents[l.lessonId]!.models!.exercises.some(x => x.solution.notation === 'class'))!;
  const e = curriculum.contents[lesson.lessonId]!.models!.exercises.find(x => x.solution.notation === 'class' && x.solution.nodes.some(n => missing(x, n)))!;
  const n = e.solution.nodes.find(x => missing(e, x))!, m = missing(e, n)!, p = PROFILES.class;
  await page.goto(`/curriculum/${lesson.slug}`);
  const box = page.getByRole('article', { name: e.title, exact: true });
  await expect(box.getByRole('button', { name: '檢查', exact: true })).toBeVisible();
  const term = e.terms.find(t => normName(t.name) === normName(n.name))!.name;
  await choose(page, box.getByRole('combobox', { name: '新增成員：加進哪一個', exact: true }), `${kindLabel(p, n.kind)}：${term}`);
  await choose(page, box.getByRole('combobox', { name: '新增成員：成員庫中的成員', exact: true }), `${MEMBER_LABELS[m.kind]}：${memberText(m)}${m.abstract ? '（抽象）' : ''}`);
  if (m.visibility) await choose(page, box.getByRole('combobox', { name: '新增成員的可見性', exact: true }), `${m.visibility} ${VISIBILITY_NAMES[m.visibility]}`);
  const drawing = box.getByRole('img', { name: '你的類別圖（類別圖，文字版在圖下方）', exact: true });
  const { moved, stale } = await drawing.evaluate(async svg => {
    const ATTRS = ['x', 'y', 'width', 'height'] as const;
    const shapes = () => [...svg.querySelectorAll('rect')];
    const said = (r: Element) => ATTRS.map(a => Number(r.getAttribute(a)));
    const before = shapes().map(said);
    [...svg.closest('article')!.querySelectorAll('button')].find(b => b.textContent?.trim() === '新增成員')!.click();
    // React commits the click's update in a microtask; this continues after it, still before any frame.
    await Promise.resolve();
    await Promise.resolve();
    const after = shapes();
    const drawn = (r: SVGRectElement) => { const b = r.getBBox(); return [b.x, b.y, b.width, b.height]; };
    const size = getComputedStyle(svg);
    return {
      moved: after.filter((r, i) => said(r).join() !== before[i]?.join()).length,
      stale: [
        ...after.filter(r => drawn(r).join() !== said(r).join()).map(r => `方框 ${said(r).join(',')} 畫在 ${drawn(r).join(',')}`),
        ...(size.width !== `${svg.getAttribute('width')}px` || size.height !== `${svg.getAttribute('height')}px` ? [`圖 ${svg.getAttribute('width')}×${svg.getAttribute('height')} 畫成 ${size.width}×${size.height}`] : []),
      ],
    };
  });
  expect(moved, '新增成員讓方框變了').toBeGreaterThan(0);
  expect(stale, '同一刻的方框').toEqual([]);
});

test('建模練習的編輯器延後載入：首頁、課綱與沒有建模練習的課不下載它，有建模練習的課在畫出練習後才下載', async ({ page }) => {
  // SA-2a: SA06 is the first lesson with a model exercise; SA-2b adds SA07 (BPMN and DFD, MD2); MIS-BPMN adds MIS04 and
  // MIS08 (1.1.0, BPMN beside their case exercises). DSY-4 adds DSY11 (BPMN, with case exercises); UX-1 adds UX02
  // (the design process in BPMN, beside its case exercises); SA-2c adds SA08 (class diagrams, MD3) and SA09 (sequence
  // diagrams, MD4); SA-3 adds SA10 (activity and state diagrams, MD5) and SA11 (class diagrams beside a program);
  // SA-4 adds SA12 and SA15 (architecture diagrams, MD6), SA13 (class diagrams) and SA14 (an activity diagram);
  // SA-6 adds SA20 (use cases, a sequence diagram, a state machine and containers); UX-3 adds UX10 (site maps, MD7) and
  // UX12 (user flows in BPMN); UX-4 adds UX15 (a site map and a flow).
  expect(modelLessons.map(l => l.lessonId)).toEqual(['SA06', 'SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA14', 'SA15', 'SA20', 'MIS04', 'MIS08', 'UX02', 'UX10', 'UX12', 'UX15', 'DSY11']);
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
