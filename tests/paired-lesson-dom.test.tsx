// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { curriculum } from '@/content/curriculum';
import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import { CASE_EXERCISE_NOTICE } from '@/components/curriculum/case-lesson';
import { databaseExamples, DatabaseLessonBody } from '@/components/curriculum/database-lesson';
import { caseLesson, caseMeta, campus, defects, exercises as caseExercises } from './support/case-fixture';
import { hierarchyExample, hierarchyExercise } from './support/webcode-design-fixture';
import { webContent } from './support/webcode-fixture';

/*
 * UI-0c: the lesson page of a lesson that pairs web-code with case-analysis (the product owner's decision 1, UI0 §6.2a;
 * the UI island's † exercises, IXD's later). Its pages and its case scenarios are both examples, shown where its sections
 * place them; its page exercises come first, then the case exercises under their own heading (個案分析練習) with their
 * own notice, as a python-code lesson's explorer exercises follow its program exercises (LLM-0). Every other lesson keeps
 * one exercise section. The lazy parts (the design view, the case board) are stand-ins here: they are
 * tests/webcode-controls-dom.test.tsx and tests/case-board-dom.test.tsx.
 */
vi.mock('next/dynamic', async () => {
  const { createElement } = await import('react');
  return { default: () => (props: { example?: { id: string }; exercise?: { id: string } }) => createElement('div', { 'data-lazy': props.example?.id ?? props.exercise?.id ?? '' }) };
});
afterEach(cleanup);
// Issue 340: WebKit and Firefox still connect to a host that the page names (e2e/link-hints-gap.spec.ts), so no notice says that nothing gets out.
const saysWhatIsLeft = (text: string) => { expect(text).not.toMatch(/不能連線到網路|無法連線到網路/); expect(text).toContain('Safari 與 Firefox 仍可能先連到程式裡寫的主機'); };

const web02 = curriculum.lessons.find(l => l.lessonId === 'WEB02')!;
/** A synthetic lesson on a curriculum island (the page needs one), pairing a W18 panel lesson with two case exercises. */
const pairedMeta = (): LessonMeta => ({ ...web02, capabilities: ['web-code', 'case-analysis'], activity: 'dom-explorer' });
const pairedContent = (web: LessonContent['webCode'] = { modes: ['beginner'], examples: [hierarchyExample()], exercises: [hierarchyExercise()] }): LessonContent => ({
  lessonId: 'WEB02', motivation: '介面的問題要能說出來：先改頁面，再把問題歸到判準。',
  sections: [
    { id: 'page', title: '頁面', blocks: [{ type: 'p', text: '商品卡。' }, ...web!.examples.map(e => ({ type: 'example' as const, id: e.id }))] },
    { id: 'cases', title: '情境', blocks: [{ type: 'p', text: '工作清單與缺陷。' }, { type: 'example', id: 'campus' }, { type: 'example', id: 'defects' }] },
  ],
  examples: [], exercises: [], quiz: [{ id: 'q1', prompt: '哪一個是設計判準？', options: ['一致性', '字型檔'], answer: 0, explanation: '一致性是判準。' }],
  webCode: web, cases: { scenarios: [campus(), defects()], exercises: caseExercises().filter(x => x.id === 'x-phases' || x.id === 'x-total-cost') },
});
function page(lesson: LessonMeta, content: LessonContent) {
  const examples = databaseExamples(content);
  return render(<main><DatabaseLessonBody lesson={lesson} content={content} renderSection={s => <section key={s.id} id={s.id}><h2>{s.title}</h2>
    {s.blocks.map((b, i) => b.type === 'example' ? <div key={i} data-example={b.id}>{examples.get(b.id)}</div> : null)}</section>}/></main>);
}
/** The page's section headings, without the progress panel's at the end (LessonCompletion). */
const headings = (root: HTMLElement) => [...root.querySelectorAll('h2')].filter(h => !h.closest('[aria-labelledby="completion-heading"]')).map(h => h.textContent);
const toc = (root: HTMLElement) => [...root.querySelectorAll('nav[aria-label="本課內容"] a')].map(a => [a.getAttribute('href'), a.textContent]);
const titles = (section: Element) => [...section.querySelectorAll('article h3')].map(h => h.textContent);
const note = (section: Element) => section.querySelector('[role="note"]')!.textContent!;

describe('a lesson pairing web-code with case-analysis', () => {
  it('shows both kinds of examples where its sections place them: the page (W18 design view) and the case scenarios', () => {
    const { container } = page(pairedMeta(), pairedContent());
    expect(container.querySelector('[data-example="card-sizes"] [data-lazy="card-sizes"]')).not.toBeNull();
    for (const [id, title] of [['campus', '校園圖書館借還書系統'], ['defects', '各階段發現的缺陷']])
      expect(container.querySelector(`[data-example="${id}"]`)!.textContent, id).toContain(title);
  });
  it('lists the page exercises first and the case exercises after them under their own heading, each with its own notice', () => {
    const { container } = page(pairedMeta(), pairedContent());
    expect(headings(container)).toEqual(['頁面', '情境', '觀念測驗', '設計練習', '個案分析練習']);
    expect(toc(container).slice(-3)).toEqual([['#quiz', '觀念測驗'], ['#exercises', '設計練習'], ['#case-exercises', '個案分析練習']]);
    const exercises = container.querySelector('#exercises')!, cases = container.querySelector('#case-exercises')!;
    expect(exercises.compareDocumentPosition(cases) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(titles(exercises)).toEqual(['商品卡的主次與可讀性']);
    expect(exercises.querySelector('[data-lazy="card-hierarchy"]')).not.toBeNull();
    expect(titles(cases)).toEqual(['工作項目屬於哪個階段', '修正成本合計']);
    expect([...cases.querySelectorAll('[data-lazy]')].map(x => x.getAttribute('data-lazy'))).toEqual(['x-phases', 'x-total-cost']);
    // The design notice only above the pages, the case notice only above the cases.
    expect(note(exercises)).toMatch(/^設計練習的頁面在這個瀏覽器的沙盒框架裡顯示/);
    expect(note(exercises)).not.toContain(CASE_EXERCISE_NOTICE);
    saysWhatIsLeft(note(exercises)!);
    expect(note(exercises)).toMatch(/網站不會上傳或儲存你的答案；練習不計入學習進度。$/);
    expect(note(cases)).toBe(`${CASE_EXERCISE_NOTICE}網站不會上傳或儲存你的答案；練習不計入學習進度。`);
    expect(cases.getAttribute('aria-labelledby')).toBe('case-exercises-heading');
  });
  it('calls the page exercises 網頁練習 when the lesson states no design modes', () => {
    const { container } = page(pairedMeta(), pairedContent(webContent()));
    expect(headings(container).slice(-2)).toEqual(['網頁練習', '個案分析練習']);
    expect(note(container.querySelector('#exercises')!)).toMatch(/^網頁練習在這個瀏覽器的沙盒框架裡執行/);
    saysWhatIsLeft(note(container.querySelector('#exercises')!)!);
  });
  it('keeps one exercise section when only one of the two has exercises (the cases or the pages are examples only)', () => {
    const onlyPages = pairedContent();
    onlyPages.cases = { ...onlyPages.cases!, exercises: [] };
    const a = page(pairedMeta(), onlyPages).container;
    expect(headings(a).slice(-1)).toEqual(['練習']);
    expect(a.querySelector('#case-exercises')).toBeNull();
    cleanup();
    const onlyCases = pairedContent();
    onlyCases.webCode = { ...onlyCases.webCode!, exercises: [] };
    const b = page(pairedMeta(), onlyCases).container;
    expect(headings(b).slice(-1)).toEqual(['練習']);
    expect(b.querySelector('#case-exercises')).toBeNull();
    expect(titles(b.querySelector('#exercises')!)).toEqual(['工作項目屬於哪個階段', '修正成本合計']);
  });
});

describe('every other lesson is as it was', () => {
  it('a case-analysis lesson: one exercise section 練習 with the case notice', () => {
    const { container } = page(caseMeta(), caseLesson());
    expect(headings(container).slice(-1)).toEqual(['練習']);
    expect(container.querySelector('#case-exercises')).toBeNull();
    expect(note(container.querySelector('#exercises')!)).toBe(`${CASE_EXERCISE_NOTICE}網站不會上傳或儲存你的答案；練習不計入學習進度。`);
  });
  it('a web-code lesson: one exercise section 練習 with the web notice', () => {
    const { container } = page(web02, curriculum.contents.WEB02!);
    expect(headings(container).slice(-1)).toEqual(['練習']);
    expect(container.querySelector('#case-exercises')).toBeNull();
    expect(toc(container).at(-1)).toEqual(['#exercises', '練習']);
  });
});

describe('a lesson with the terminal and the choice of a recovery plan (CLD15)', () => {
  it('asks for the plan after the terminal exercises: it is the second half of the last stage', () => {
    const { container } = page(curriculum.lessons.find(l => l.lessonId === 'CLD15')!, curriculum.contents.CLD15!);
    const list = titles(container.querySelector('#exercises')!);
    expect(list).toHaveLength(7);
    expect(list.slice(-2).map(x => x!.match(/第六關（[上下]）/)?.[0])).toEqual(['第六關（上）', '第六關（下）']);
  });
});
