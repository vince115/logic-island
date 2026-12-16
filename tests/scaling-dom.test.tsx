// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DEVOPS_SCALING_NOTICE, devopsExamples, devopsExerciseNotice, DevopsExerciseView } from '@/components/curriculum/devops-lesson';
import { ScalingExerciseBox } from '@/components/curriculum/scaling-exercise';
import { ScalingSimulatorView } from '@/components/curriculum/scaling-simulator';
import type { LessonContent } from '@/content/curriculum/schema';
import { planExercise, scalingContent, scalingExplorers, tableExercise } from './support/scaling-fixture';

/* OPS08: D8's screen and its exercise box. The numbers are those of devops-scaling.test.ts and devops-scaling-check.test.ts. */
afterEach(cleanup);
const [peak, exam] = scalingExplorers(), set = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const totals = () => within(screen.getByLabelText('整段時間的總計')), total = (name: string) => [...totals().getByText(name).nextElementSibling!.childNodes].filter(x => x.nodeName !== 'SMALL').map(x => x.textContent).join('');

describe('ScalingSimulatorView', () => {
  it('says the numbers are simulated, states the scenario, and totals what the rule does', () => {
    const { container } = render(<ScalingSimulatorView explorer={peak}/>);
    expect(container.textContent).toContain('模擬值'); expect(container.textContent).toContain('每台每分鐘最多處理 100 個請求');
    expect([total('拒絕的請求'), total('最久等'), total('執行個體分鐘'), total('同時執行的尖峰')]).toEqual(['360 個', '3 分鐘', '32', '4 台']);
    // An instance that is starting is paid for too.
    expect(totals().getByText('執行個體分鐘').nextElementSibling!.textContent).toContain('啟動中的也算');
  });
  it('the rule beside it has the same load, queue and cold start, and follows them', () => {
    render(<ScalingSimulatorView explorer={peak}/>);
    const row = (name: string) => [...screen.getByRole('rowheader', { name }).parentElement!.querySelectorAll('td')].map(x => x.textContent);
    expect(row('你的設定')).toEqual(['360', '3 分鐘', '32', '4', '300']); expect(row('看使用率 80%')).toEqual(['480', '3 分鐘', '31', '4', '300']);
    // On a phone only the first columns are in sight without scrolling: what is rejected, the wait and the cost.
    expect(within(screen.getByRole('table', { name: /換一種規則/ })).getAllByRole('columnheader').map(x => x.textContent)).toEqual(['規則', '拒絕', '最久等', '執行個體分鐘', '尖峰台數', '最長佇列']);
    set('佇列上限（個，0 代表沒有佇列）', '0');
    expect(row('你的設定')[4]).toBe('0'); expect(row('看使用率 80%')[4]).toBe('0');
  });
  it('「沒有上限」 is here, and only here: nothing is rejected, and the wait is longer', () => {
    render(<ScalingSimulatorView explorer={exam}/>); set('最多幾台', '2');
    fireEvent.click(screen.getByRole('checkbox', { name: '沒有上限' }));
    expect([total('拒絕的請求'), total('最久等')]).toEqual(['0 個', '15 分鐘']);
    expect((screen.getByLabelText('佇列上限（個，0 代表沒有佇列）') as HTMLInputElement).disabled).toBe(true);
  });
  it('a setting that cannot be simulated is said, the field is marked, and no old result stays', () => {
    render(<ScalingSimulatorView explorer={peak}/>); set('最多幾台', '0');
    expect(screen.getByRole('alert').textContent).toContain('最多幾個執行個體要填 1 到'); expect(screen.queryByLabelText('整段時間的總計')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '恢復課程的設定' })); expect(screen.queryByRole('alert')).toBeNull(); expect(total('拒絕的請求')).toBe('360 個');
  });
  it('a cold start in seconds, and what it does', () => {
    render(<ScalingSimulatorView explorer={peak}/>); set('啟動要幾秒', '0'); expect(Number(total('拒絕的請求')!.replace(/\D/g, ''))).toBeLessThan(360);
    set('啟動要幾秒', '-5'); expect(screen.getByRole('alert').textContent).toContain('啟動時間要填 0 到 3,600 的整數（秒）。');
  });
  it('a minute in words, stepped with the keyboard, and every chart has its table', () => {
    const { container } = render(<ScalingSimulatorView explorer={peak}/>), steps = screen.getByRole('group', { name: /^分鐘控制/ });
    for (let i = 0; i < 4; i++) fireEvent.keyDown(steps, { key: 'ArrowRight' });
    const live = [...container.querySelectorAll('[aria-live="polite"]')].map(x => x.textContent).join('\n');
    expect(live).toContain('第 4 分鐘：就緒 1 台、啟動中 3 台'); expect(live).toContain('拒絕 220 個');
    expect(screen.getAllByRole('img').length).toBe(2);
    expect(within(screen.getByRole('table', { name: /每分鐘/ })).getAllByRole('row')).toHaveLength(13);
  });
});

describe('the exercises of a lesson with a scaling', () => {
  const c = scalingContent(), box = (e = planExercise()) => render(<ScalingExerciseBox exercise={e} content={c}/>);
  const fill = (a: Record<string, string>) => Object.entries(a).forEach(([label, v]) => set(label, v));
  const GOOD = { '看什麼': 'backlog', '目標（每台幾個待處理的請求，或使用率幾 %）': '60', '最少幾台': '3', '最多幾台': '8', '連續幾分鐘用不到才減少': '3', '佇列上限（0 到 3,000，0 代表沒有佇列）': '360' };
  it('all three days and their conditions are there before anything is filled in', () => {
    const { container } = box();
    for (const t of ['考試週', '拒絕最多 180 個', '執行個體分鐘最多 170', '平常日', '執行個體分鐘最多 120', '超量日', '最久等 3 分鐘', '尖峰每分鐘 600 個']) expect(container.textContent, t).toContain(t);
    expect(screen.queryByRole('checkbox', { name: '沒有上限' })).toBeNull();
  });
  it('a plan that meets them passes, and each day\'s result is shown', () => {
    box(); fill(GOOD); fireEvent.click(screen.getByRole('button', { name: '檢查答案' }));
    expect(screen.getByText('正確。')).toBeTruthy();
    const rows = within(screen.getByRole('table', { name: '你的設定在每一種日子的結果' })).getAllByRole('row').slice(1).map(r => [...r.children].map(x => x.textContent));
    expect(rows.map(r => r.slice(0, 4))).toEqual([['考試週', '120', '2 分鐘', '168'], ['平常日', '0', '0 分鐘', '120'], ['超量日', '2,040', '2 分鐘', rows[2][3]]]);
  });
  it('one that does not says which day and by how much; changing a field takes the old result away', () => {
    box(); fill({ ...GOOD, '佇列上限（0 到 3,000，0 代表沒有佇列）': '3000' }); fireEvent.click(screen.getByRole('button', { name: '檢查答案' }));
    expect(screen.getByText('超量日：有人等了 5 分鐘才被處理，比上限 3 分鐘多 2 分鐘。')).toBeTruthy();
    expect(within(screen.getByRole('table', { name: '你的設定在每一種日子的結果' })).getAllByRole('row').slice(1).map(r => r.lastElementChild!.textContent)).toEqual(['符合', '符合', '不符']);
    fill({ '最少幾台': '4' }); expect(screen.queryByRole('table', { name: '你的設定在每一種日子的結果' })).toBeNull();
  });
  it('a table of numbers is checked as in the other lessons', () => {
    box(tableExercise() as never); set('看佇列：拒絕', '360'); set('看使用率：拒絕', '480'); fireEvent.click(screen.getByRole('button', { name: '檢查答案' })); expect(screen.getByText('正確。')).toBeTruthy();
  });
  it('the lesson shows the explorer by its id, its own notice, and a reference solution with the results', () => {
    expect(devopsExamples({ devops: c } as unknown as LessonContent).map(([id]) => id)).toEqual(['peak', 'exam']);
    expect(devopsExerciseNotice(c)).toBe(DEVOPS_SCALING_NOTICE);
    const { container } = render(<DevopsExerciseView exercise={planExercise()} content={c}/>);
    expect(container.textContent).toContain('其中一種設定：每台 60 個待處理的請求，3–8 台，連續 3 分鐘用不到才減少；佇列上限 360 個');
    expect(container.textContent).toContain('考試週：拒絕 120 個、最久等 2 分鐘、168 執行個體分鐘');
  });
});
