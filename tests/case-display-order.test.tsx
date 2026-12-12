// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { caseExamples, CaseExerciseView } from '@/components/curriculum/case-lesson';
import { Rich } from '@/components/curriculum/rich';
import { curriculum, lessons } from '@/content/curriculum';
import { cardName, checkCaseAnswer } from '@/lib/case/check';
import { displayedCards, displayedExercise, orderTells } from '@/lib/case/display-order';
import type { CaseAnswer, CaseExercise, CaseLessonContent, CaseScenario } from '@/lib/case/types';

/*
 * MIS-5: no classify exercise gives its answer away by position. The order a learner sees (the board's items and the
 * scenario's card list above it) is decided in one place, src/lib/case/display-order.ts: the lesson's own order when it
 * tells nothing, otherwise a fixed shuffle. Checked on every classify exercise of every published lesson, in the
 * functions, in the HTML the page is built from, and on the board while it is used: the order is decided once, before the
 * board gets its items, so nothing a learner does moves them. 重設 (reset) clears every choice and the results and keeps
 * the order. Items are known by their card's id everywhere (React keys, answers, results), never by their place.
 */
// The page's board is a lazy component; here it is the real board, rendered at once.
vi.mock('@/components/curriculum/case-lazy', async () => ({ CaseExerciseBox: (await import('@/components/curriculum/case-board')).CaseExerciseBox }));

afterEach(cleanup);

type Classify = CaseExercise & { kind: 'classify' };
const all = lessons.flatMap(l => { const cases = curriculum.contents[l.lessonId]?.cases; return (cases?.exercises ?? []).flatMap(e => e.kind === 'classify' ? [{ lesson: l.lessonId, cases: cases!, e, s: cases!.scenarios.find(s => s.id === e.scenario)! }] : []); });
const nameOf = (s: CaseScenario, items: readonly string[]) => items.map(i => `「${cardName(s, i)}」的類別`);
const tells = (e: Classify, order: readonly string[]) => orderTells(order.map(i => e.answer[i]), e.categories.map(c => c.id));

describe('orderTells: what a position gives away', () => {
  const o = (text: string, options = 'ABCDEFGH') => orderTells([...text], [...options]);
  it('each category in one block, or nearly so', () => {
    for (const text of ['AABBCC', 'CCAABB', 'AAAAABBBBB', 'AAABBBCCCDDD', 'AABCC']) expect(o(text), text).toBe('clustered');
    expect(o('AAABCCCCABBDD'), 'one item out of its block').toBe('clustered');
  });
  it('a repeating pattern', () => { for (const text of ['ABABAB', 'ABCABCABC', 'BACBACBA', 'ABCDABCDAB', 'ABABABABBB', 'BAABABABAB']) expect(o(text), text).toBe('cyclic'); });
  it('one item per category in the order of the options, or the reverse', () => { expect(o('ABCDEF', 'ABCDEF')).toBe('options'); expect(o('FEDCBA', 'ABCDEF')).toBe('options'); expect(o('BADCFE', 'ABCDEF')).toBeUndefined(); });
  it('a mixed order tells nothing; nor does a single category or an empty list', () => { for (const text of ['ABCBACA', 'CADBDACB', 'AAAA', 'A', '']) expect(o(text), text).toBeUndefined(); });
});

describe('every classify exercise of every published lesson', () => {
  it('there are lessons whose own order tells, so the checks below are not empty', () => {
    expect(all.length).toBeGreaterThanOrEqual(146);
    expect(all.filter(({ e }) => tells(e, e.items)).length).toBeGreaterThan(40);
  });
  it('the board order and the card list tell nothing, and hold the same items and cards', () => {
    for (const { lesson, cases, e, s } of all) {
      const shown = displayedExercise(cases, e) as Classify, cards = displayedCards(cases, s);
      expect([...shown.items].sort(), `${lesson} ${e.id}`).toEqual([...e.items].sort());
      expect({ ...shown, items: e.items }, `${lesson} ${e.id}: nothing but the order changes`).toEqual(e);
      expect([...cards].sort((a, b) => a.id < b.id ? -1 : 1), `${lesson} ${s.id}`).toEqual([...s.cards!].sort((a, b) => a.id < b.id ? -1 : 1));
      expect(tells(e, shown.items), `${lesson} ${e.id}: board`).toBeUndefined();
      expect(tells(e, cards.map(c => c.id).filter(i => e.items.includes(i))), `${lesson} ${e.id}: card list`).toBeUndefined();
    }
  });
  it('the 47 whose items the lesson lists category by category (MIS-4b found them) are all shown mixed', () => {
    const GROUPED = `
    sa03-x-feasibility sa05-x-moscow sa06-x-parts sa15-x-adr mis02-x-enterprise mis02-x-systems mis05-x-shared mis05-x-risks mis09-x-types mis10-x-flows
    mis10-x-strategies mis10-x-tech mis12-x-levels mis13-x-parts mis13-x-bias mis14-x-govern mis14-x-frameworks mis14-x-metrics mis15-x-pdca
    mis15-x-elements mis16-x-principles mis16-x-issues ui01-x-criteria ui03-x-principles ui11-x-icon-text ui11-x-alt-kind ui14-x-forms ui15-x-kinds
    ixd01-x-affordances ixd01-x-feedback ixd02-x-kinds ixd05-x-fields ixd06-x-empties ixd09-x-log ixd10-x-gestures ixd11-x-purpose dsy02-x-names
    dsy02-x-hardcoded dsy03-x-tiers dsy03-x-place dsy04-x-vary dsy05-x-anatomy dsy05-x-prune dsy07-x-owner cld01-x-traits cld01-x-models cld01-x-deploy`.trim().split(/\s+/);
    expect(GROUPED).toHaveLength(47);
    for (const id of GROUPED) {
      const { cases, e } = all.find(x => x.e.id === id)!, shown = (displayedExercise(cases, e) as Classify).items;
      const runs = (order: readonly string[]) => order.filter((i, n) => e.answer[i] !== e.answer[order[n - 1]]).length;
      expect(runs(shown), id).toBeGreaterThan(new Set(Object.values(e.answer)).size);
      expect(tells(e, shown), id).toBeUndefined();
    }
  });
  it('an order that tells nothing is the lesson\'s own', () => {
    for (const { cases, e } of all) if (!tells(e, e.items)) expect((displayedExercise(cases, e) as Classify).items, e.id).toEqual(e.items);
  });
  it('the same every time, and applying it twice changes nothing', () => {
    for (const { cases, e, s } of all) {
      const once = displayedExercise(cases, e);
      expect(displayedExercise(structuredClone(cases), structuredClone(e)), e.id).toEqual(once);
      const again: CaseLessonContent = { ...cases, scenarios: cases.scenarios.map(x => ({ ...x, ...(x.cards && { cards: displayedCards(cases, x) }) })) };
      expect(displayedExercise(again, once), e.id).toEqual(once);
      expect(displayedCards(again, again.scenarios.find(x => x.id === s.id)!), s.id).toEqual(displayedCards(cases, s));
    }
  });
  it('cards outside the exercise keep their places', () => {
    for (const { cases, s } of all) {
      const moving = new Set(all.filter(x => x.s === s).flatMap(x => x.e.items));
      displayedCards(cases, s).forEach((c, i) => { if (!moving.has(s.cards![i].id)) expect(c, `${s.id} ${i}`).toBe(s.cards![i]); });
    }
  });
});

/*
 * A mixed order is no use when the cards carry an order of their own: SA05's stories were numbered S1–S9 and Must was
 * exactly S1–S4. Every mark a card shows is read (a running number, a letter, an ordinal, a date, a weekday, a time, the
 * first number in the text, the number in its source), the items are put in that order, and the order must tell nothing.
 * The same for a table of the lesson that lists the items.
 */
const CN = '一二三四五六七八九十', STEMS = '甲乙丙丁戊己庚辛壬癸';
const number = (m: RegExpExecArray | null) => m ? Number(m[1].replace(/,/g, '')) * 1000 + Number(m[2] ?? 0) : undefined;
const MARKS: Record<string, (text: string) => number | undefined> = {
  'running number': t => number(/^[^\d]{0,5}?(\d+)(?:-(\d+))?/.exec(t)), // S1 …, S1「…, 範例 2，…, 第 3 題…, P7-1 …
  letter: t => /^[^\x00-\x7f]{0,4}\s?([A-Za-z])(?![A-Za-z0-9])/.exec(t)?.[1].toUpperCase().charCodeAt(0), // A …, 方案 B：…
  ordinal: t => { const c = /^[^\x00-\x7f]{0,4}?([一二三四五六七八九十甲乙丙丁戊己庚辛壬癸①-⑳])(?=[\s、，：:.．）)「]|$)/.exec(t)?.[1]; return !c ? undefined : CN.includes(c) ? CN.indexOf(c) : STEMS.includes(c) ? STEMS.indexOf(c) : c.charCodeAt(0); },
  date: t => { const m = /(\d{1,2})\s*月\s*(\d{1,2})\s*日/.exec(t) ?? /\d{4}[-/](\d{1,2})[-/](\d{1,2})/.exec(t); return m ? Number(m[1]) * 100 + Number(m[2]) : undefined; },
  weekday: t => { const c = /(?:週|星期)([一二三四五六日天])/.exec(t)?.[1]; return c && '一二三四五六日天'.indexOf(c); },
  time: t => { const m = /(\d{1,2}):(\d{2})/.exec(t); return m ? Number(m[1]) * 60 + Number(m[2]) : undefined; },
  'first number': t => number(/(\d[\d,]*(?:\.\d+)?)/.exec(t)),
} as Record<string, (text: string) => number | undefined>;
type Marked = { text: string; source?: string; kind: string };
/** The marks whose order gives the grouping away. A mark counts when most items have one and most of those differ. */
const tellingMarks = (items: readonly Marked[], options: readonly string[]) => {
  const read: [string, (i: Marked) => number | undefined][] = [...Object.entries(MARKS).map(([name, mark]): [string, (i: Marked) => number | undefined] => [name, i => mark(i.text.replace(/`/g, ''))]),
    ['number in the source', i => number(/(\d+)/.exec(i.source ?? ''))]];
  return read.filter(([, mark]) => {
    const have = items.flatMap(i => { const at = mark(i); return at === undefined || Number.isNaN(at) ? [] : [{ at, kind: i.kind }]; });
    if (have.length < 3 || have.length < items.length * 0.6 || new Set(have.map(h => h.at)).size < have.length * 0.6) return false;
    return orderTells(have.sort((a, b) => a.at - b.at).map(h => h.kind), options) !== undefined;
  }).map(([name]) => name);
};

describe('the cards\' own labels give nothing away either', () => {
  const marked = (text: string, options: string) => text.split(' ').map((x, i): Marked => ({ text: options.replace('#', String(i + 1)), kind: x }));
  it('finds the three that did: SA05 (S1–S9), UX06 (S1–S8) and DSY08 (範例 1–9), as they were published', () => {
    expect(tellingMarks(marked('must must must must should should should could wont', 'S# 身為館員，我想要登記借書'), ['must', 'should', 'could', 'wont'])).toContain('running number');
    expect(tellingMarks(marked('differ same unseen differ same unseen differ same', 'S#「電話幾乎沒停過。」'), ['same', 'differ', 'unseen'])).toContain('running number');
    expect(tellingMarks(marked('copy copy old partial partial inside inside fake copy', '範例 #，加入購物車'), ['copy', 'partial', 'old', 'inside', 'fake'])).toContain('running number');
  });
  it('reads letters, ordinals, dates, weekdays, times and sources, and passes a mixed order', () => {
    const grouped = ['a', 'a', 'a', 'b', 'b', 'b'], mixed = ['a', 'b', 'b', 'a', 'a', 'b'], of = (kinds: string[], text: (i: number) => string, source?: (i: number) => string) => tellingMarks(kinds.map((kind, i) => ({ kind, text: text(i), source: source?.(i) })), ['a', 'b']);
    for (const [name, text] of [['letter', (i: number) => `方案 ${'ABCDEF'[i]}：外包`], ['letter', (i: number) => `${'ABCDEF'[i]} 外包`], ['ordinal', (i: number) => `第${CN[i]}：外包`], ['ordinal', (i: number) => `${STEMS[i]}、外包`],
      ['date', (i: number) => `外包在 ${i + 3} 月 5 日開始`], ['weekday', (i: number) => `週${CN[i]}開會`], ['time', (i: number) => `早上 ${i + 8}:30 開會`]] as const) {
      expect(of(grouped, text), text(0)).toContain(name);
      expect(of(mixed, text), text(0)).toEqual([]);
    }
    expect(of(grouped, () => '外包', i => `第 ${i + 1} 項`)).toEqual(['number in the source']);
  });
  /**
   * Looked at one by one, with the coordinator's agreement (2026-12-12): each exercise by its id, with the marks it may
   * have and why. No pattern: a new exercise, or another mark on one of these, fails until it is looked at too.
   */
  const JUDGED: readonly { id: string; marks: string[]; why: string }[] = [
    { id: 'sa16-x-classes', marks: ['running number', 'first number'], why: 'amounts of money sorted into equivalence classes: the amount is the question' },
    { id: 'ixd01-x-feedback', marks: ['first number'], why: 'how long each operation takes decides the feedback it needs: the time is the question' },
    { id: 'ixd04-x-messages', marks: ['first number'], why: 'five of the eight messages hold a number, each of another kind (copies of a book, an hour, an error code, a date): a coincidence' },
  ];
  it('no other classify exercise of a published lesson has a mark whose order tells', () => {
    const found = all.flatMap(({ e, s }) => {
      const marks = tellingMarks(e.items.map(i => { const c = s.cards!.find(x => x.id === i)!; return { text: c.text, source: c.source, kind: e.answer[i] }; }), e.categories.map(c => c.id));
      return marks.length ? [{ id: e.id, marks }] : [];
    });
    expect(found).toEqual(JUDGED.map(({ id, marks }) => ({ id, marks })));
  });
  it('no table of the lesson lists the items in an order that tells', () => {
    const found = all.flatMap(({ cases, e, s }) => cases.scenarios.flatMap(x => (x.tables ?? []).flatMap(t => t.head.flatMap((_, column) => {
      const label = (i: string) => s.cards!.find(c => c.id === i)!.text.replace(/`/g, '').split(/[\s：:，「]/)[0];
      const order = [...new Set(t.rows.flatMap(r => e.items.filter(i => r[column] === i || (label(i).length > 1 && r[column] === label(i)))))];
      return order.length >= Math.max(3, e.items.length * 0.6) && tells(e, order) ? [`${e.id}: table ${t.id}`] : [];
    }))));
    expect(found).toEqual([]);
  });
});

describe('the page', () => {
  const dom = (node: React.ReactNode) => { const box = document.createElement('div'); box.innerHTML = renderToString(node); return box; };
  it('draws the board, the card list and the reference answers in that order', () => {
    for (const { lesson, cases, e, s } of all) {
      const shown = displayedExercise(cases, e) as Classify, view = dom(<CaseExerciseView exercise={e} content={cases}/>);
      const selects = [...view.querySelectorAll('select')].map(x => x.getAttribute('aria-label')!);
      expect(selects, `${lesson} ${e.id}`).toEqual(nameOf(s, shown.items));
      const reference = [...view.querySelectorAll('details')].at(-1)!.querySelectorAll('ul:first-of-type > li'), label = (id: string) => e.categories.find(c => c.id === id)!.label;
      expect([...reference].slice(0, shown.items.length).map((li, i) => li.textContent!.includes(`→ ${label(e.answer[shown.items[i]])}`)), `${lesson} ${e.id}: reference`).toEqual(shown.items.map(() => true));
      const example = caseExamples({ cases } as never).find(([id]) => id === s.id)![1], list = dom(example).querySelector(`ul[aria-label="${s.title}的項目"]`)!;
      expect([...list.children].map(li => li.textContent), `${lesson} ${s.id}: cards`).toEqual(displayedCards(cases, s).map(c => dom(<Rich text={c.text}/>).textContent + (c.source ? `（${c.source}）` : '')));
    }
  });
});

describe('grading does not depend on the order', () => {
  const same = (cases: CaseLessonContent, e: Classify, s: CaseScenario, answer: CaseAnswer, what: string) => {
    const a = checkCaseAnswer(e, s, answer), b = checkCaseAnswer(displayedExercise(cases, e), s, answer);
    // One message lists the items put in the same category, in the order they are shown: the names are compared as a set.
    const names = (m: string) => m.replace(/（(「.*」)）/, (_, list: string) => `（${list.split('、').sort().join('、')}）`);
    const set = (c: typeof a) => c.failures.map(f => JSON.stringify([f.rule, f.key, names(f.message)])).sort();
    expect([b.ok, set(b)], `${e.id}: ${what}`).toEqual([a.ok, set(a)]);
    return b;
  };
  it('the reference, every accepted alternative, every listed mistake, one wrong item at a time and an empty answer are graded as before', () => {
    for (const { cases, e, s } of all) {
      expect(new Set(e.items).size, `${e.id}: ids are unique`).toBe(e.items.length);
      expect(same(cases, e, s, e.answer, 'reference').ok, e.id).toBe(true);
      for (const [item, others] of Object.entries(e.accept ?? {})) for (const c of others) same(cases, e, s, { ...e.answer, [item]: c }, `${item} also accepts ${c}`);
      for (const m of e.mistakes) expect(same(cases, e, s, m.answer as CaseAnswer, m.why).ok, e.id).toBe(false);
      for (const item of e.items) for (const c of e.categories) same(cases, e, s, { ...e.answer, [item]: c.id }, `${item} as ${c.id}`);
      expect(same(cases, e, s, {}, 'empty').ok, e.id).toBe(false);
    }
  });
});

describe('the board keeps its order while it is used', () => {
  const lessonsWith = [...new Set(all.map(x => x.lesson))];
  it.each(lessonsWith)('%s: choosing, checking, rendering again and 重設 move nothing, and an answer stays with its item', lesson => {
    for (const { cases, e, s } of all.filter(x => x.lesson === lesson)) {
      const items = (displayedExercise(cases, e) as Classify).items, names = nameOf(s, items);
      const view = render(<CaseExerciseView exercise={e} content={cases}/>), board = within(view.container.querySelector('fieldset')!);
      const selects = () => board.getAllByRole('combobox') as HTMLSelectElement[];
      const order = (when: string) => expect(selects().map(x => x.getAttribute('aria-label')), `${e.id}: ${when}`).toEqual(names);
      const values = () => selects().map(x => x.value);
      order('at the start');
      expect(values(), e.id).toEqual(items.map(() => ''));
      // Chosen in the lesson's own order, found by name: each choice lands on its item.
      for (const item of e.items) fireEvent.change(selects()[items.indexOf(item)], { target: { value: e.answer[item] } });
      order('all chosen');
      expect(values(), e.id).toEqual(items.map(i => e.answer[i]));
      const before = selects();
      view.rerender(<CaseExerciseView exercise={structuredClone(e)} content={structuredClone(cases)}/>);
      order('rendered again');
      expect(values(), `${e.id}: choices kept`).toEqual(items.map(i => e.answer[i]));
      expect(selects().every((x, i) => x === before[i]), `${e.id}: the same controls, not new ones`).toBe(true);
      fireEvent.click(board.getByRole('button', { name: '檢查' }));
      order('checked');
      expect(view.container.textContent, e.id).toContain('全部通過');
      // One wrong item: the results name that item.
      const first = items[0], wrong = e.categories.find(c => c.id !== e.answer[first] && !e.accept?.[first]?.includes(c.id))!;
      fireEvent.change(selects()[0], { target: { value: wrong.id } });
      fireEvent.click(board.getByRole('button', { name: '檢查' }));
      order('checked with a mistake');
      expect(screen.getByRole('list', { name: '檢查結果' }).textContent, e.id).toContain(cardName(s, first));
      fireEvent.click(board.getByRole('button', { name: '重設' }));
      order('reset');
      expect(values(), `${e.id}: 重設 clears the choices`).toEqual(items.map(() => ''));
      expect(screen.queryByRole('list', { name: '檢查結果' }), `${e.id}: and the results`).toBeNull();
      view.unmount();
    }
  });
});
