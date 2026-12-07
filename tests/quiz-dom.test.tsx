// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Quiz } from '@/components/curriculum/quiz';
import { curriculum } from '@/content/curriculum';
import type { QuizQuestion } from '@/content/curriculum/schema';

/*
 * After a wrong answer the quiz names the correct option. Options use the same inline markup as the rest of the lesson
 * (`code` in backticks, rendered by <Rich>), so the named answer must be rendered the same way as in the option list:
 * as <code>, never with literal backticks. Before this fix the verdict line wrote the option as plain text.
 */
afterEach(() => { cleanup(); localStorage.clear(); });

const questions: QuizQuestion[] = [
  { id: 'q1', prompt: '字體堆疊最後要加上什麼？', options: ['一個英文字體', '通用字族 `sans-serif`', '網路字型', '什麼都不用'], answer: 1, explanation: '最後加上 `sans-serif`。' },
  { id: 'q2', prompt: '哪一個是相對亮度的權重？', options: ['0.2126', '0.5', '0.3333', '1'], answer: 0, explanation: '紅色的權重是 0.2126。' },
];

const verdicts = () => [...document.querySelectorAll('[data-result] p:first-child')];

describe('quiz verdict after submitting', () => {
  it('renders the correct option of a wrong answer through Rich: <code>, no literal backticks', () => {
    render(<Quiz lessonId="ZZ01" questions={questions}/>);
    const [q1, q2] = screen.getAllByRole('group');
    fireEvent.click(within(q1).getByRole('radio', { name: '一個英文字體' }));
    fireEvent.click(within(q2).getByRole('radio', { name: '0.5' }));
    fireEvent.click(screen.getByRole('button', { name: '提交答案' }));
    const [v1, v2] = verdicts();
    expect(v1.textContent).toBe('答錯了，正確答案是：通用字族 sans-serif');
    expect(v1.textContent).not.toContain('`');
    expect(v1.querySelector('code')?.textContent).toBe('sans-serif');
    expect(v2.textContent).toBe('答錯了，正確答案是：0.2126');
  });

  it('keeps 答對了 for a right answer', () => {
    render(<Quiz lessonId="ZZ01" questions={questions}/>);
    const [q1, q2] = screen.getAllByRole('group');
    fireEvent.click(within(q1).getByRole('radio', { name: '通用字族 sans-serif' }));
    fireEvent.click(within(q2).getByRole('radio', { name: '0.2126' }));
    fireEvent.click(screen.getByRole('button', { name: '提交答案' }));
    expect(verdicts().map(v => v.textContent)).toEqual(['答對了', '答對了']);
  });

  it('no published lesson names a correct option whose backticks would be left unbalanced', () => {
    // Rich only pairs backticks; an odd count would leave one literal backtick in the verdict and in the option list.
    const odd = Object.values(curriculum.contents).flatMap(c => (c?.quiz ?? []).filter(q => (q.options[q.answer].match(/`/g)?.length ?? 0) % 2).map(q => q.id));
    expect(odd).toEqual([]);
  });
});
