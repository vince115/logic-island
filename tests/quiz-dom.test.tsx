// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Quiz } from '@/components/curriculum/quiz';
import { curriculum } from '@/content/curriculum';
import type { LessonId, QuizQuestion } from '@/content/curriculum/schema';

/*
 * After a wrong answer the quiz names the correct option. Options use the same inline markup as the rest of the lesson
 * (`code` in backticks, rendered by <Rich>; nothing else is markup), so the named answer must be rendered exactly as in
 * the option list: as <code>, never with literal backticks. Before this fix the verdict line wrote the option as plain
 * text. Choosing, scoring and the passing rule are unchanged.
 */
afterEach(() => { cleanup(); localStorage.clear(); });

const PREFIX = '答錯了，正確答案是：';
const questions: QuizQuestion[] = [
  { id: 'q1', prompt: '字體堆疊最後要加上什麼？', options: ['一個英文字體', '通用字族 `sans-serif`', '網路字型', '什麼都不用'], answer: 1, explanation: '最後加上 `sans-serif`。' },
  { id: 'q2', prompt: '哪一個是相對亮度的權重？', options: ['0.2126', '0.5', '0.3333', '1'], answer: 0, explanation: '紅色的權重是 0.2126。' },
];

/** The verdict line of each question, without its icon. */
const verdictHtml = (fieldset: HTMLElement) => {
  const p = fieldset.querySelector('[data-result] p')!.cloneNode(true) as HTMLElement;
  p.querySelector('svg')?.remove();
  return p.innerHTML;
};
/** How the option list renders the correct option (the label marked after submitting). */
const optionHtml = (fieldset: HTMLElement) => fieldset.querySelector('label[data-correct="true"] span')!.innerHTML;

/** Renders a quiz, chooses `pick(q)` in every question, submits; returns the fieldsets and the status line. */
function answer(qs: QuizQuestion[], pick: (q: QuizQuestion) => number) {
  render(<Quiz lessonId="ZZ01" questions={qs}/>);
  const groups = screen.getAllByRole('group');
  qs.forEach((q, n) => fireEvent.click(within(groups[n]).getAllByRole('radio')[pick(q)]));
  fireEvent.click(screen.getByRole('button', { name: '提交答案' }));
  return { groups, status: screen.getByRole('status').textContent };
}
const wrong = (q: QuizQuestion) => (q.answer + 1) % q.options.length;

describe('quiz verdict after submitting', () => {
  it('renders the correct option of a wrong answer through Rich: <code>, no literal backticks', () => {
    const { groups } = answer(questions, wrong);
    const [v1, v2] = groups.map(g => g.querySelector('[data-result] p')!);
    expect(v1.textContent).toBe(`${PREFIX}通用字族 sans-serif`);
    expect(v1.textContent).not.toContain('`');
    expect(v1.querySelector('code')?.textContent).toBe('sans-serif');
    expect(v2.textContent).toBe(`${PREFIX}0.2126`);
  });

  it('renders plain, code, mixed, emphasis-like and HTML-like options exactly as the option list does, escaped', () => {
    const kinds: [string, string][] = [
      ['plain', '只是文字'],
      ['code', '`display: grid`'],
      ['mixed', '先 `git add` 再 `git commit -m "x"`，最後推送'],
      ['emphasis-like', '**粗體** 與 *斜體* 不是標記'],
      ['html-like', '<b>不是</b> 元素 & `<img src=x>`'],
    ];
    const qs = kinds.map(([id, text]): QuizQuestion => ({ id, prompt: id, options: ['甲', text, '丙', '丁'], answer: 1, explanation: id }));
    const { groups } = answer(qs, () => 0);
    groups.forEach((g, n) => {
      expect(verdictHtml(g), kinds[n][0]).toBe(PREFIX + optionHtml(g));
      expect(g.querySelector('[data-result] p')!.textContent, kinds[n][0]).not.toContain('`');
    });
    // Only backticks are markup: ** and * stay text, and HTML is escaped (no element is created from option text).
    expect(groups[3].querySelector('[data-result] p')!.textContent).toBe(`${PREFIX}**粗體** 與 *斜體* 不是標記`);
    expect(groups[4].querySelector('[data-result] p b, [data-result] p img')).toBeNull();
    expect(groups[4].querySelector('[data-result] p code')?.textContent).toBe('<img src=x>');
    expect(groups[2].querySelectorAll('[data-result] p code')).toHaveLength(2);
  });

  it('keeps 答對了 for a right answer, and the score and passing rule are unchanged', () => {
    const { groups, status } = answer(questions, q => q.answer);
    expect(groups.map(g => g.querySelector('[data-result] p')!.textContent)).toEqual(['答對了', '答對了']);
    expect(status).toBe('答對 2／2 題，通過！');
    cleanup();
    expect(answer(questions, wrong).status).toBe('答對 0／2 題，還差 2 題才通過。');
  });

  // FIX-HYDRATION acceptance (2026-12-12): 「提交答案」 turned into 「重新作答」 in the same button element, so a quick
  // second press (Enter twice, a double click) submitted the quiz and at once cleared every answer and the score.
  it('a second press right after submitting keeps the result: Enter twice, or a double click, does not start over', () => {
    const { status } = answer(questions, q => q.answer);
    expect(status).toBe('答對 2／2 題，通過！');
    // Enter twice on the submit button: the second press lands on whatever has focus now.
    cleanup();
    render(<Quiz lessonId="ZZ01" questions={questions}/>);
    const groups = screen.getAllByRole('group');
    questions.forEach((q, n) => fireEvent.click(within(groups[n]).getAllByRole('radio')[q.answer]));
    const submit = screen.getByRole('button', { name: '提交答案' });
    submit.focus();
    fireEvent.click(submit, { detail: 0 }); // Enter on a button is a click with no pointer (detail 0)
    const retry = screen.getByRole('button', { name: '重新作答' });
    expect(document.activeElement, 'focus is not on 重新作答').not.toBe(retry);
    expect(document.activeElement?.textContent).toBe('答對 2／2 題，通過！');
    fireEvent.click(document.activeElement!, { detail: 0 });
    expect(screen.getByRole('status').textContent).toBe('答對 2／2 題，通過！');
    // A double click: the second click (detail 2) falls on 重新作答, which now stands where 提交答案 stood.
    fireEvent.click(retry, { detail: 2 });
    expect(screen.getByRole('status').textContent).toBe('答對 2／2 題，通過！');
    expect(groups.map(g => g.querySelectorAll('input:checked').length)).toEqual([1, 1]);
    // A single press of 重新作答 still starts over.
    fireEvent.click(retry, { detail: 1 });
    expect(screen.getByRole('status').textContent).toBe('');
    expect(document.activeElement, 'focus returns to 提交答案').toBe(screen.getByRole('button', { name: '提交答案' }));
  });

  // Real lessons across the archipelagos: CS (A05, D04), AI (AIF01, LLM01, plain answers), design (UI07), web (WEB03,
  // FE03), systems (LNX02, KUB05). All wrong: each verdict names the correct option as the option list renders it; all
  // right: every verdict is 答對了 and the lesson passes.
  it.each(['A05', 'D04', 'AIF01', 'LLM01', 'UI07', 'WEB03', 'FE03', 'LNX02', 'KUB05'] as LessonId[])('%s: verdicts match the option list; scoring unchanged', id => {
    const qs = curriculum.contents[id]!.quiz;
    const all = answer(qs, wrong);
    all.groups.forEach(g => expect(verdictHtml(g)).toBe(PREFIX + optionHtml(g)));
    expect(all.groups.map(g => g.querySelector('[data-result] p')!.textContent).join('')).not.toContain('`');
    expect(all.status).toMatch(new RegExp(`^答對 0／${qs.length} 題`));
    cleanup();
    const right = answer(qs, q => q.answer);
    expect(right.groups.every(g => g.querySelector('[data-result] p')!.textContent === '答對了')).toBe(true);
    expect(right.status).toBe(`答對 ${qs.length}／${qs.length} 題，通過！`);
  });

  it('no published lesson names a correct option whose backticks would be left unbalanced', () => {
    // Rich only pairs backticks; an odd count would leave one literal backtick in the verdict and in the option list.
    const odd = Object.values(curriculum.contents).flatMap(c => (c?.quiz ?? []).filter(q => (q.options[q.answer].match(/`/g)?.length ?? 0) % 2).map(q => q.id));
    expect(odd).toEqual([]);
  });
});

describe('a quiz submitted with questions left out', () => {
  const choose = (n: number, option = 0) => fireEvent.click(within(screen.getAllByRole('group')[n]).getAllByRole('radio')[option]);
  const submit = () => fireEvent.click(screen.getByRole('button', { name: '提交答案' }));
  const status = () => screen.getByRole('status').textContent;
  const three = [...questions, { ...questions[0], id: 'q3' }];

  it('says so until the last one is answered, and then no longer, without another press', () => {
    render(<Quiz lessonId="ZZ01" questions={three}/>);
    choose(0);
    submit();
    expect(status()).toBe('還有題目沒有作答。');
    choose(1);
    expect(status(), 'one is still left out').toBe('還有題目沒有作答。');
    choose(2);
    expect(status()).toBe('');
    submit();
    expect(status()).toContain('／3 題');
  });

  it('says it again when a new round is submitted with one left out, not before', () => {
    render(<Quiz lessonId="ZZ01" questions={three}/>);
    submit();
    three.forEach((_, n) => choose(n));
    submit();
    fireEvent.click(screen.getByRole('button', { name: '重新作答' }));
    expect(status()).toBe('');
    choose(0);
    expect(status()).toBe('');
    submit();
    expect(status()).toBe('還有題目沒有作答。');
  });
});
