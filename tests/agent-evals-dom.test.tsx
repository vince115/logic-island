// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentExerciseBox } from '@/components/curriculum/agent-exercise';
import { BenchmarkExplorerView } from '@/components/curriculum/benchmark-explorer';
import { TrialsExplorerView } from '@/components/curriculum/trials-explorer';
import { AG20 } from '@/content/curriculum/content/AG20';
import { AG21 } from '@/content/curriculum/content/AG21';
import { checkAgentAnswer, type AgentExercise } from '@/lib/agent/lesson';

/* AG20 `trials` and AG21 `benchmark` as a learner meets them: every control, what it changes, and the restart that puts them all back. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!, reset = () => fireEvent.click(screen.getByRole('button', { name: /恢復預設設定/ }));
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const pressed = (group: string) => within(screen.getByRole('group', { name: group })).getAllByRole('button').filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent);
const [once, streak, way] = AG20.agents!.trials!, [seen, grading, env] = AG21.agents!.benchmarks!;

describe('TrialsExplorerView', () => {
  it('says it is made-up data, and shows the rate and its range for the first two runs of every task', () => {
    const c = render(<TrialsExplorerView explorer={once}/>).container; expect(c.textContent).toContain('示意資料'); expect(c.textContent).toContain('不是真的 Agent 跑出來的'); expect(live(c)).toContain('共 12 次，成功 9 次，成功率 75.0%'); expect(live(c)).toContain('46.8% 到 91.1%');
    expect(pressed('每一題跑幾次')).toEqual(['2 次']); expect(screen.queryByRole('group', { name: '怎麼評分' })).toBeNull(); expect(screen.queryByRole('group', { name: '連續幾次都成功' })).toBeNull();
  });
  it('more runs: the range narrows, and k only offers what was run', () => {
    const c = render(<TrialsExplorerView explorer={streak}/>).container; expect(live(c)).toContain('共 48 次，成功 38 次，成功率 79.2%'); expect(live(c)).toContain('65.7% 到 88.3%');
    press('連續幾次都成功', '連續 8 次'); expect(live(c)).toContain('連續 8 次都成功的估計：33.3%'); press('每一題跑幾次', '2 次'); expect(within(screen.getByRole('group', { name: '連續幾次都成功' })).queryByRole('button', { name: '連續 8 次' })).toBeNull(); expect(pressed('連續幾次都成功')).toEqual(['連續 2 次']); expect(live(c)).toContain('連續 2 次都成功的估計');
  });
  it('the outcome alone, or the outcome and the trace, with the lucky runs named in words', () => {
    const c = render(<TrialsExplorerView explorer={way}/>).container; expect(live(c)).toContain('其中 6 次結果對、軌跡錯。只看結果的時候，它們都算成功。'); press('怎麼評分', /結果和軌跡都要對/ as unknown as string);
    expect(live(c)).toContain('成功 32 次，成功率 66.7%'); expect(live(c)).toContain('它們沒有算成功。'); expect(c.textContent).toContain('結果對，軌跡錯'); expect(c.textContent).toContain('沒有查就動手'); expect(c.textContent).toContain('做了不該做的動作'); expect(c.textContent).toContain('步數太多');
  });
  it('restart puts every control back', () => {
    const c = render(<TrialsExplorerView explorer={way}/>).container, start = c.innerHTML; press('怎麼評分', /結果和軌跡都要對/ as unknown as string); press('連續幾次都成功', '連續 4 次'); expect(c.innerHTML).not.toBe(start); reset(); expect(c.innerHTML).toBe(start);
    const d = render(<TrialsExplorerView explorer={streak}/>).container; expect(d.innerHTML).not.toBe(''); cleanup(); const e = render(<TrialsExplorerView explorer={streak}/>).container, first = e.innerHTML; press('每一題跑幾次', '4 次'); press('連續幾次都成功', '連續 4 次'); reset(); expect(e.innerHTML).toBe(first);
  });
});
describe('BenchmarkExplorerView', () => {
  it('says it is made-up data, and shows the four ways of reading the same 36 tasks', () => {
    const c = render(<BenchmarkExplorerView explorer={seen}/>).container; expect(c.textContent).toContain('示意資料'); expect(live(c)).toContain('52.8%'); expect(live(c)).toContain('38.3%'); expect(c.querySelectorAll('table')[0].querySelectorAll('tbody tr')).toHaveLength(4);
    expect(pressed('可能被看過的題目')).toEqual(['留著']); expect(screen.queryByRole('group', { name: '評分方式' })).toBeNull(); expect(screen.queryByRole('group', { name: '只看哪一組' })).toBeNull();
  });
  it('leaving seen tasks out moves the scores and the verdict', () => {
    const c = render(<BenchmarkExplorerView explorer={seen}/>).container; press('可能被看過的題目', '拿掉'); expect(live(c)).toContain('33.3%'); expect(live(c)).toContain('37.5%'); expect(live(c)).toContain('24 題'); expect(c.textContent).toContain('分不出差距是不是運氣');
  });
  it('lenient grading lifts both scores', () => {
    const c = render(<BenchmarkExplorerView explorer={grading}/>).container; press('評分方式', /寬鬆/ as unknown as string); expect(live(c)).toContain('83.3%'); expect(live(c)).toContain('69.4%');
  });
  it('one group at a time, and the answer can change with it', () => {
    const c = render(<BenchmarkExplorerView explorer={env}/>).container; expect(pressed('可能被看過的題目')).toEqual(['拿掉']); press('只看哪一組', /乾淨/ as unknown as string); expect(live(c)).toContain('9 題'); expect(c.textContent).toContain('差距不太像只是運氣');
    press('只看哪一組', /真實的預約表/ as unknown as string); expect(live(c)).toContain('15 題'); expect(live(c)).toContain('3.9%'); press('評分方式', /寬鬆/ as unknown as string); expect(c.textContent).toContain('分不出差距是不是運氣');
  });
  it('restart puts every control back', () => {
    for (const x of [seen, grading, env]) {
      cleanup(); const c = render(<BenchmarkExplorerView explorer={x}/>).container, start = c.innerHTML;
      for (const [g, n] of [['可能被看過的題目', x.settings.unseen ? '留著' : '拿掉'], ['評分方式', /寬鬆/], ['只看哪一組', /真實的預約表/]] as [string, string | RegExp][]) if (screen.queryByRole('group', { name: g })) press(g, n as string);
      expect(c.innerHTML).not.toBe(start); reset(); expect(c.innerHTML).toBe(start);
    }
  });
});
describe('the two kinds of design in an exercise box', () => {
  const box = (e: AgentExercise) => render(<AgentExerciseBox exercise={e}/>).container;
  it('AG20: every task has its own way of grading, and the answer is checked by the engine', () => {
    const e = AG20.agents!.exercises.find(x => x.id === 'ag20-p-design')!, c = box(e); expect(c.textContent).toContain('90 份工'); expect(c.querySelectorAll('select, [role="radiogroup"], fieldset').length).toBeGreaterThan(0); expect(checkAgentAnswer(e, (e as Extract<AgentExercise, { kind: 'design' }>).answer).ok).toBe(true);
  });
  it('AG21: three choices, and the answer is checked by the engine', () => {
    const e = AG21.agents!.exercises.find(x => x.id === 'ag21-p-design')!, c = box(e); expect(c.textContent).toContain('可能被看過的題目'); expect(c.textContent).toContain('評分方式'); expect(checkAgentAnswer(e, (e as Extract<AgentExercise, { kind: 'design' }>).answer).ok).toBe(true);
  });
});
