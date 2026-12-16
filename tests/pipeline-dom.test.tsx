// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { DEVOPS_DELIVERY_NOTICE, DEVOPS_PIPELINE_NOTICE, devopsExamples, devopsExerciseNotice, DevopsExerciseView } from '@/components/curriculum/devops-lesson';
import { PipelineExerciseBox } from '@/components/curriculum/pipeline-exercise';
import { PipelineRunsView } from '@/components/curriculum/pipeline-runs';
import type { LessonContent } from '@/content/curriculum/schema';
import { deliveryExplorer, fairExercise, library, pipelineContent, pipelineExplorer, promotionExercise, rerunExercise } from './support/pipeline-fixture';

/* OPS09: D7's screen and its exercise box. The numbers are those of devops-pipeline.test.ts and devops-pipeline-check.test.ts. */
afterEach(cleanup);
const x = pipelineExplorer(), set = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } }), press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const said = () => [...document.querySelectorAll('[aria-live="polite"]')].map(e => e.textContent).join('\n');
const cells = (table: HTMLElement) => within(table).getAllByRole('row').slice(1).map(r => [...r.children].map(e => e.textContent!));

describe('PipelineRunsView: the runs', () => {
  const stages = () => [...screen.getByRole('list', { name: /階段/ }).children].map(li => (li as HTMLElement).dataset.state), show = () => render(<PipelineRunsView explorer={{ ...x, views: ['runs'] }}/>);
  it('says the data is invented, and shows the last run with what ran, why, and the minutes', () => {
    const { container } = show(); expect(container.textContent).toContain('示意資料');
    expect(stages()).toEqual(['cached', 'cached', 'cached', 'ran', 'ran']); expect(said()).toContain('第 6 次「換題目」重跑 2 個階段，共 11 分鐘'); expect(said()).toContain('6 次加起來 387 分鐘');
    const evaluate = screen.getByRole('list', { name: /階段/ }).children[3]; expect(evaluate.textContent).toContain('評估'); expect(evaluate.textContent).toContain('執行 10 分鐘'); expect(evaluate.textContent).toContain('評估題目換成 e2');
    expect(screen.queryByLabelText('挑戰者')).toBeNull(); expect(screen.queryByLabelText('看哪一個模型')).toBeNull();
  });
  it('any other run, and all of them in a table', () => {
    show(); set('看哪一次執行', '1'); expect(stages()).toEqual(['cached', 'cached', 'ran', 'ran', 'ran']); expect(said()).toContain('第 2 次「換程式」重跑 3 個階段，共 71 分鐘');
    set('看哪一次執行', '0'); expect(screen.getByRole('list', { name: /階段/ }).textContent).toContain('第一次執行'); expect(said()).toContain('第 1 次「第一版」執行 5 個階段，共 78 分鐘');
    expect(cells(screen.getByRole('table', { name: /每一次執行/ })).map(r => r.slice(1))).toEqual([['d1', 'c1', 'e1', '78', 'm1'], ['d1', 'c2', 'e1', '71', 'm2'], ['d2', 'c1', 'e1', '78', 'm3'], ['d2', 'c2', 'e1', '71', 'm4'], ['d3', 'c2', 'e1', '78', 'm5'], ['d3', 'c2', 'e2', '11', 'm5']]);
  });
  it('one more run with other versions: what is there already costs nothing; then back to the lesson\'s runs', () => {
    show(); set('訓練資料', 'd1'); set('訓練程式', 'c1'); set('評估題目', 'e1'); press('執行'); expect(said()).toContain('第 7 次「你的執行」重跑 0 個階段，共 0 分鐘'); expect(stages()).toEqual(Array(5).fill('cached'));
    set('訓練資料', 'd3'); press('執行'); expect(said()).toContain('第 8 次「你的執行」重跑 3 個階段，共 71 分鐘'); expect(cells(screen.getByRole('table', { name: /每一次執行/ })).at(-1)!.slice(1)).toEqual(['d3', 'c1', 'e1', '71', 'm6']);
    for (let i = 0; i < 6; i++) press('執行'); expect(cells(screen.getByRole('table', { name: /每一次執行/ }))).toHaveLength(12); expect(said()).toContain('最多 12 次');
    press('恢復課程的紀錄'); expect(cells(screen.getByRole('table', { name: /每一次執行/ }))).toHaveLength(6); expect(said()).toContain('第 6 次「換題目」'); expect((screen.getByLabelText('訓練資料') as HTMLSelectElement).value).toBe('d3');
  });
  it('a run that evaluated the model in production again says whom and how long', () => {
    const p = structuredClone(library); p.stages.push({ id: 'deploy', label: '部署', kind: 'deploy', minutes: 3, needs: ['register'], uses: [] }); p.promotion = { metric: 'accuracy', by: 10, mode: 'auto' };
    render(<PipelineRunsView explorer={{ ...x, pipeline: p, views: ['runs'], runs: [{ label: '第一版', change: {} }, { label: '都換', change: { data: 'd3', code: 'c2', exam: 'e2' } }] }}/>);
    expect(said()).toContain('重跑 6 個階段，共 91 分鐘'); expect(said()).toContain('其中 10 分鐘用來以 e2 重新評估正式環境的 m1');
  });
});

describe('OPS11: a run makes something else than a model', () => {
  const table = () => screen.getByRole('table', { name: /每一次執行/ });
  it('the table calls it what the lesson calls it; a run that was stopped makes none', () => {
    const { container } = render(<PipelineRunsView explorer={deliveryExplorer()}/>); expect(table().querySelector('caption')!.textContent).toBe('每一次執行用的版本、分鐘與映像');
    expect(within(table()).getAllByRole('columnheader').map(h => h.textContent)).toEqual(['執行', '提示', '模型', '分鐘', '映像']);
    expect(cells(table())).toEqual([['1 現在', 'p1', 'v1', '10', '映像 1'], ['2 換模型', 'p1', 'v2', '5', '—'], ['3 換提示', 'p2', 'v1', '1', '—'], ['4 都換', 'p2', 'v2', '10', '映像 2']]); expect(container.textContent).not.toMatch(/\bm\d/);
    set('看哪一次執行', '1'); expect(screen.getByRole('list', { name: /階段/ }).textContent).toContain('沒有通過，4 分鐘通過 88.0%，門檻 90.0%'); expect(screen.getByRole('list', { name: /階段/ }).textContent).toContain('略過');
  });
  it('without a name it is a model, and nothing else is different', () => {
    const html = (product?: string) => renderToString(<PipelineRunsView explorer={{ ...deliveryExplorer(), product }}/>); expect(html()).toContain('分鐘與模型'); expect(html()).toContain('>m1<');
    expect(html().replace('分鐘與模型', '分鐘與映像').replace(/模型<\/th><\/tr>/, '映像</th></tr>').replace(/<td>m(\d)<\/td>/g, '<td>映像 $1</td>')).toBe(html('映像'));
  });
  it('the notice of its exercises speaks of stages and minutes, not of a rule for challengers', () => {
    const d = { pipelines: [deliveryExplorer()], exercises: [rerunExercise()] }; expect(devopsExerciseNotice(d)).toBe(DEVOPS_DELIVERY_NOTICE); expect(DEVOPS_DELIVERY_NOTICE).not.toContain('挑戰者'); expect(devopsExerciseNotice(pipelineContent())).toBe(DEVOPS_PIPELINE_NOTICE);
  });
});

describe('PipelineRunsView: where a model comes from', () => {
  const show = () => render(<PipelineRunsView explorer={{ ...x, views: ['lineage'] }}/>);
  it('every evaluation in a table: five models, the last of them twice', () => {
    show(); const rows = cells(screen.getByRole('table', { name: /評估紀錄/ })); expect(rows).toHaveLength(6); expect(rows[0]).toEqual(['m1（正式環境）', 'd1', 'c1', 'e1', '88.0%', '94.0%']); expect(rows.slice(4)).toEqual([['m5', 'd3', 'c2', 'e1', '90.6%', '94.6%'], ['m5', 'd3', 'c2', 'e2', '86.3%', '93.2%']]);
  });
  it('a model\'s origin, and the models that a version reached', () => {
    show(); set('看哪一個模型', 'm4'); expect(said()).toContain('m4 來自第 4 次執行「都換」：訓練資料 d2、訓練程式 c2。評估過的題目：e1。');
    set('哪一版有問題', 'data d2'); expect(said()).toContain('訓練資料 d2 影響 2 個模型：m3、m4。'); set('哪一版有問題', 'data d1'); expect(said()).toContain('影響 2 個模型：m1、m2。正式環境的 m1 也在裡面。');
    // The questions are not what a model is made from.
    expect([...(screen.getByLabelText('哪一版有問題') as HTMLSelectElement).options].map(o => o.text)).toEqual(['訓練資料 d1', '訓練資料 d2', '訓練資料 d3', '訓練程式 c1', '訓練程式 c2']);
  });
});

describe('PipelineRunsView: two models', () => {
  const show = () => render(<PipelineRunsView explorer={{ ...x, views: ['compare'] }}/>), result = () => screen.queryByRole('table', { name: /比較/ });
  it('on the same questions: both results and the difference', () => {
    show(); set('挑戰者', 'm4'); set('和誰比', 'm1'); set('評估題目', 'e1'); expect(cells(result()!)).toEqual([['正確率', '91.2%', '88.0%', '多 3.2'], ['緊急問題的召回率', '89.5%', '94.0%', '少 4.5']]);
  });
  it('one of them has not had these questions: not comparable, no old number; evaluated, it is, and the minutes are said', () => {
    show(); set('挑戰者', 'm5'); set('評估題目', 'e2'); expect(result()).toBeNull(); expect(said()).toContain('不能比較：m1 沒有用 e2 評估過。'); expect(said()).not.toMatch(/88\.0%/);
    const button = screen.getByRole('button', { name: '用 e2 評估 m1（10 分鐘）' }); button.focus(); fireEvent.click(button);
    expect(cells(result()!)).toEqual([['正確率', '86.3%', '83.8%', '多 2.5'], ['緊急問題的召回率', '93.2%', '92.5%', '多 0.7']]); expect(said()).toContain('為了比較，另外評估 m1（e2），多花 10 分鐘');
    // The button is gone; the keyboard is where the result is.
    expect(document.activeElement).not.toBe(document.body); expect(document.activeElement!.contains(result())).toBe(true);
    press('恢復課程的紀錄'); expect(result()).toBeNull();
  });
  it('both of them', () => { show(); set('挑戰者', 'm2'); set('評估題目', 'e2'); expect(said()).toContain('不能比較：m2、m1 沒有用 e2 評估過。'); press('用 e2 評估 m2（10 分鐘）'); press('用 e2 評估 m1（10 分鐘）'); expect(cells(result()!)[0]).toEqual(['正確率', '84.5%', '83.8%', '多 0.7']); });
  it('a model with itself is no comparison', () => { show(); set('挑戰者', 'm1'); expect(said()).toContain('選兩個不同的模型'); expect(result()).toBeNull(); });
});

it('the same on the server; every control has its name, every table its caption', () => {
  expect(renderToString(<PipelineRunsView explorer={x}/>)).toBe(renderToString(<PipelineRunsView explorer={x}/>)); const { container } = render(<PipelineRunsView explorer={x}/>);
  for (const e of container.querySelectorAll('select')) expect(container.querySelector(`label[for="${e.id}"]`), e.outerHTML).toBeTruthy(); for (const t of container.querySelectorAll('table')) expect(t.caption?.textContent).toBeTruthy();
  for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy(); expect(new Set([...container.querySelectorAll('[id]')].map(e => e.id)).size).toBe(container.querySelectorAll('[id]').length);
});

describe('the exercises of a lesson with a pipeline', () => {
  const c = pipelineContent(), box = (e: Parameters<typeof PipelineExerciseBox>[0]['exercise'] = promotionExercise()) => render(<PipelineExerciseBox exercise={e} content={c}/>);
  const fill = (a: Record<string, string>) => Object.entries(a).forEach(([label, v]) => set(new RegExp(`^${label}`), v)), GOOD = { 主要指標: 'accuracy', 至少多幾個百分點: '1', 另一個指標的下限: '93', 通過之後: 'approval' };
  it('what the rule has to do, and that a person must approve, is there before anything is filled in', () => {
    const { container } = box(); expect(container.textContent).toContain('一定要先由人核准：漏掉緊急問題會影響讀者的安全。');
    expect(cells(screen.getByRole('table', { name: /規則要做到/ }))).toEqual([['m1', '88.0%', '94.0%', '正式環境'], ['m2', '88.6%', '93.5%', '擋下'], ['m4', '91.2%', '89.5%', '擋下'], ['m5', '90.6%', '94.6%', '晉升']]);
  });
  it('a rule that does it passes, with what it says about each model', () => {
    box(); fill(GOOD); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy(); expect(cells(screen.getByRole('table', { name: '你的規則對每個挑戰者的結果' }))).toEqual([['m2', '擋下', '符合'], ['m4', '擋下', '符合'], ['m5', '晉升', '符合']]);
  });
  it('one that does not says which and why; changing a field takes the old result away', () => {
    box(); fill({ ...GOOD, 另一個指標的下限: '80' }); press('檢查答案'); expect(screen.getByText(/^m4 會晉升，但應該擋下：緊急問題漏掉更多。/)).toBeTruthy(); expect(cells(screen.getByRole('table', { name: '你的規則對每個挑戰者的結果' }))[1]).toEqual(['m4', '晉升', '不符']);
    fill({ 另一個指標的下限: '90' }); expect(screen.queryByRole('table', { name: '你的規則對每個挑戰者的結果' })).toBeNull();
  });
  it('the other questions are checked in the same box', () => {
    box(rerunExercise()); set('只換程式：重跑幾個階段', '3'); set('只換程式：幾分鐘', '71'); set('d2 影響幾個模型', '2'); set('m5 的資料', 'd3'); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy(); cleanup();
    box(fairExercise()); fireEvent.click(screen.getByRole('radio', { name: '丙' })); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy();
  });
  it('the lesson shows the explorer by its id, its own notice, and a reference rule with the results', () => {
    expect(devopsExamples({ devops: c } as unknown as LessonContent).map(([id]) => id)).toEqual(['library']); expect(devopsExerciseNotice(c)).toBe(DEVOPS_PIPELINE_NOTICE);
    const { container } = render(<DevopsExerciseView exercise={promotionExercise()} content={c}/>); expect(container.textContent).toContain('其中一種規則：正確率至少多 1 個百分點、緊急問題的召回率至少 93%，通過後由人核准。結果：m2 擋下、m4 擋下、m5 晉升。');
  });
});
