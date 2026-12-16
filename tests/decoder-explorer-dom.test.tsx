// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DecoderExplorerView } from '@/components/curriculum/decoder-explorer';
import { llmContentProblems, llmQueryValue } from '@/lib/llm/lesson';
import { beamExplorer, decoderContent, decoderExercises, repeatExplorer } from './support/decoder-fixture';

/* ENG-LLM-B: the two views of decoder-explorer.tsx, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const items = (name: RegExp) => within(screen.getByRole('list', { name })).getAllByRole('listitem').map(li => li.textContent!);

describe('beam search', () => {
  it('steps: which sentences stay, what they follow, and how often the model was asked', () => {
    const { container } = render(<DecoderExplorerView explorer={beamExplorer()}/>);
    expect(container.textContent).toContain('示意資料'); expect(live(container)).toContain('再只留下分數最高的 2 句');
    press(/下一步/); expect(items(/第 1 步的句子/).map(t => t.slice(0, 4))).toEqual(['甲…留下', '乙…留下']); expect(live(container)).toContain('共問了模型 1 次');
    press(/下一步/); const two = items(/第 2 步的句子/); expect(two.map(t => t.slice(0, 5))).toEqual(['乙丁…留下', '甲丙…留下', '甲丁…刪掉', '甲戊…刪掉', '乙丙…刪掉']); expect(two[0]).toContain('機率 0.3600'); expect(two[0]).toContain('分數 −1.02 · 接在上一步的第 2 句');
    press(/下一步/); expect(live(container)).toContain('搜尋完成'); expect(items(/最後的排名/)[0]).toContain('乙丁（結束）：總和 −1.02，3 個 token，平均 −0.34');
  });
  it('the table compares the four widths; another width starts over; reset goes back', () => {
    render(<DecoderExplorerView explorer={beamExplorer()}/>);
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => r.textContent!); expect(rows).toHaveLength(4); expect(rows[0]).toMatch(/^1甲丙（結束）0\.23983$/); expect(rows[1]).toMatch(/^2乙丁（結束）0\.35935$/);
    press(/下一步/); press('1 句（greedy）'); expect(screen.getByRole('button', { name: '1 句（greedy）' }).getAttribute('aria-pressed')).toBe('true'); expect(screen.queryByRole('list', { name: /步的句子/ })).toBeNull();
    press('恢復預設設定'); expect(screen.getByRole('button', { name: '2 句' }).getAttribute('aria-pressed')).toBe('true');
  });
});
describe('the repetition penalty and stop sequences', () => {
  const end = () => fireEvent.keyDown(screen.getByRole('button', { name: /下一步/ }), { key: 'End' });
  it('goes round without the penalty, and ends with it; each change says why it stopped', () => {
    const { container } = render(<DecoderExplorerView explorer={repeatExplorer()}/>);
    end(); expect(live(container)).toContain('停止的原因：到達長度上限。輸出的文字：「好很好很好很」');
    press('2'); expect(live(container)).toContain('提示裡的 token 也算出現過'); end(); expect(live(container)).toContain('選了「<end>」'); expect(live(container)).toContain('停止的原因：選到結束 token。輸出的文字：「好」');
    expect(items(/第 2 步的候選/)).toEqual([expect.stringContaining('沒出現過：logit 0.90'), expect.stringContaining('出現過：logit 1.50 → 0.75'), expect.stringContaining('沒出現過：logit −0.50')]);
    press('1（不懲罰）'); press('「很好很」'); end(); expect(live(container)).toContain('停止的原因：出現停止序列「很好很」。輸出的文字：「好」');
    press('恢復預設設定'); expect(screen.getByRole('button', { name: '不使用' }).getAttribute('aria-pressed')).toBe('true');
  });
});
describe('a lesson with them', () => {
  it('every answer follows from the data', () => { expect(llmContentProblems(decoderContent())).toEqual([]); });
  it('refuses a wrong answer, settings that are not offered, ties and no end', () => {
    const c = decoderContent(), [best] = decoderExercises(); if (best.kind !== 'field') throw new Error('a field');
    expect(llmContentProblems({ ...c, exercises: [{ ...best, blank: { ...best.blank, answer: '甲丙' }, mistakes: [{ answer: { value: '乙丁' }, why: 'x' }] }] })[0]).toContain('does not follow from the data');
    for (const q of [{ of: 'repeat-text', explorer: 'd-repeat', penalty: 3 }, { of: 'repeat-text', explorer: 'd-repeat', penalty: 1, stop: '沒有' }, { of: 'beam-asked', explorer: 'd-repeat', width: 2 }, { of: 'beam-asked', explorer: 'd-beam', width: 5 }, { of: 'repeat-probability', explorer: 'd-repeat', penalty: 1, step: 9, token: '很' }] as const) expect(() => llmQueryValue(q, c)).toThrow();
    const problems = (d: object, base = repeatExplorer()) => llmContentProblems({ decoders: [{ ...base, ...d } as never], exercises: [] });
    expect(problems({ penalties: [2], penalty: 2 })[0]).toContain('with 1'); expect(problems({ stop: '沒有' })[0]).toContain('stop sequences'); expect(problems({ penalties: [1, 2 / 1.2] })).not.toEqual([]); expect(problems({ most: 99 })).not.toEqual([]);
    expect(problems({ most: 2 }, beamExplorer() as never)[0]).toContain('does not end'); expect(problems({ model: { contexts: beamExplorer().model.contexts } }, beamExplorer() as never)[0]).toContain('end token');
  });
});
