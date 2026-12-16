import { describe, expect, it } from 'vitest';
import { BY_TOPIC, OPS14 } from '@/content/curriculum/content/OPS14';
import planning from '@/content/world/planning-data.json';
import { checkDevopsAnswer, devopsContentProblems, referenceAnswer } from '@/lib/devops/check';
import { diagnose, driftById, driftChecks, evaluateDrift, QUALITY, sourcesOf } from '@/lib/devops/drift-check';
import type { AlertCondition } from '@/lib/devops/alerts';
import type { DevopsExercise } from '@/lib/devops/types';

/*
 * OPS14: sixteen weeks, and three services in one table each. What must hold (the coordinator's conditions, 2026-12-16): both falls
 * are far larger than what 200 graded answers differ by chance, and no rule of exercise 4 is set off by that; the score is back
 * between the two, so they have different causes; a week without a score is never judged as good or as 0; the holiday is left alone
 * because the score did not fall, which is known a week later; and where 0.1 and 0.25 come from is said, with the date it was read.
 */
const c = OPS14.devops!, text = JSON.stringify(OPS14), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const CHECKS = driftChecks, weeks = driftById(c, 'ops14-weeks'), right = weeks.labels!.correct.map(x => x / 200), exercise = (id: string) => c.exercises.find(e => e.id === id)!;
const values = (id: string) => sourcesOf(weeks).find(s => s.id === id)!.values, bad = [8, 9, 13, 14], calm = right.filter((_, i) => !bad.includes(i + 1));
const mean = calm.reduce((a, b) => a + b, 0) / calm.length, error = Math.sqrt(mean * (1 - mean) / 200);
/** PSI, worked out here apart from the engine's. */
const psi = (a: number[], b: number[]) => { const s = (x: number[]) => x.reduce((p, q) => p + q, 0); return a.reduce((sum, x, i) => { const p = x / s(a), q = b[i] / s(b); return sum + (q - p) * Math.log(q / p); }, 0); };

describe('OPS14：十六週的資料', () => {
  it('課文沒有問題；每週 2,000 次、基準 8,000 次；每一個 PSI 都和這裡另外算的相同', () => {
    expect(devopsContentProblems(c, CHECKS)).toEqual([]); for (const f of weeks.features) { expect(f.windows).toHaveLength(16); expect(f.reference.reduce((a, b) => a + b, 0)).toBe(8000); for (const w of f.windows) expect(w.reduce((a, b) => a + b, 0)).toBe(2000);
      expect(values(f.id)).toEqual(f.windows.map(w => Math.round(psi(f.reference, w) * 1000))); }
    says('每週從標籤紀錄裡隨機抽 2,000 次', '四週的 8,000 次', '另外抽 200 次問答給兩位客服評分，晚一週才有結果');
  });
  it('同樣差 15 個百分點，變成幾倍才決定貢獻；0% 當成 0.01%，占 10% 的新種類光一格就有 0.69', () => {
    expect([25 / 10, 40 / 25]).toEqual([2.5, 1.6]); expect((0.25 - 0.1) * Math.log(2.5)).toBeGreaterThan((0.4 - 0.25) * Math.log(1.6)); says('25% 是 10% 的 2.5 倍，40% 只是 25% 的 1.6 倍，所以第 1 格變得比較多');
    expect((0.1 - 0.0001) * Math.log(0.1 / 0.0001)).toBeCloseTo(0.69, 2); says('本課把 0% 當成 0.01%', '占 10% 的新種類，光這一格就有 0.69');
  });
  it('兩次下降都遠大於抽樣誤差；平常的每一週都在門檻以上，還差兩個標準誤以上', () => {
    expect(mean).toBeCloseTo(0.921, 3); expect(error * 100).toBeCloseTo(1.9, 1); says('標準誤大約是 1.9 個百分點', '平常在 90.5% 到 94.0% 之間'); expect([Math.min(...calm), Math.max(...calm)]).toEqual([0.905, 0.94]);
    for (const w of bad) expect((mean - right[w - 1]) / error, `week ${w}`).toBeGreaterThan(6); for (const x of calm) expect(x - 2 * error).toBeGreaterThan(0.85); expect((mean - 0.85) / error).toBeGreaterThan(3); says('平常大約 92%，離 85% 有 7 個百分點，超過 3 個標準誤');
    expect((mean - right[7]) * 100).toBeGreaterThan(13); says('第 8、9 週是 78.5% 與 77.0%，掉了超過 13 個百分點');
  });
  it('兩次下降之間有三週回到平常，課文寫明哪一週改了什麼', () => {
    for (const w of [10, 11, 12, 15, 16]) expect(Math.abs(right[w - 1] - mean), `week ${w}`).toBeLessThan(2 * error); says('第 9 週結束才知道，第 10 週更新文件', '第 14 週結束才知道，第 15 週回滾到第 4 版', '兩次變差之間隔了三週正常的分數', '91.5%、94.0%、93.5%');
    const told = OPS14.sections.flatMap(s => s.blocks).find(b => b.type === 'table' && b.head[0] === '第幾週')!; expect(told.type === 'table' && told.rows.map(r => r[0])).toEqual(['2', '4–5', '8–9', '10–12', '13–14']);
  });
  it('三件事各動一樣東西：年節動主題與長度，規定改變什麼都不動，新提示只動回答的種類', () => {
    const over = (id: string) => values(id).flatMap((v, t) => v! > 50 ? [t + 1] : []); expect(over('topic')).toEqual([2, 4, 5]); expect(over('length')).toEqual([4, 5]); expect(over('answer')).toEqual([13, 14]);
    const usual = (id: string, except: number[]) => Math.max(...values(id).filter((_, i) => !except.includes(i + 1)).map(v => v!)); expect([usual('topic', [2, 4, 5]), usual('length', [4, 5]), usual('answer', [13, 14])].every(v => v <= 6)).toBe(true); says('平常的星期，主題的 PSI 最大只有 0.006');
    says('第 2 週是 0.152，第 4、5 週是 0.189 與 0.375', '主題的 PSI 是 0.002，長度是 0.001，回答的種類是 0.002', 'PSI 一下子到了 0.559');
  });
  it('第 8 週照主題分開的評分，加起來就是那一週的分數，而且只有退貨變差', () => {
    for (const w of [7, 8] as const) { expect(BY_TOPIC[w].reduce((a, [n]) => a + n, 0)).toBe(200); expect(BY_TOPIC[w].reduce((a, [, r]) => a + r, 0)).toBe(weeks.labels!.correct[w - 1]); }
    const share = (w: 7 | 8) => BY_TOPIC[w].map(([n, r]) => r / n), fell = share(7).map((s, i) => s - share(8)[i]); expect(fell.map(x => x > 0.05)).toEqual([false, false, false, true, false]); expect(weeks.features[0].bins[3]).toBe('退貨');
  });
  it('還沒評分的那一週沒有數字：不是正常，也不是 0', () => {
    expect(values(QUALITY)[0]).toBeUndefined(); expect(values(QUALITY)[8]).toBe(785); const always: AlertCondition = { series: QUALITY, op: '>=', threshold: 0, forMinutes: 0 }, never: AlertCondition = { series: QUALITY, op: '<', threshold: 1, forMinutes: 0 };
    expect(evaluateDrift(weeks, always, []).states[0]).toBe('unknown'); expect(evaluateDrift(weeks, never, []).notifications).toBe(0); says('還沒評分，不等於沒問題', '不能畫成 0，也不能接著畫一條平的線', '第 8 週結束時，最新的分數是第 7 週的 92.0%');
  });
  it('年節不處理的根據是品質沒有掉，而且要等到第 6 週結束才知道', () => {
    for (const w of [4, 5]) expect(Math.abs(right[w - 1] - mean)).toBeLessThan(error); says('第 4、5 週是 92.5% 與 91.5%', '「不處理」的根據是品質沒有掉', '還不知道第 4 週答得好不好', '先抽十幾題自己看', '到第 6 週結束');
  });
  it('開頭的規則、手算的例子與經驗值的來源', () => {
    expect(evaluateDrift(weeks, weeks.rules![0], ['holiday', 'rules', 'prompt'])).toMatchObject({ notifications: 2, falseAlerts: 1, missed: 2 }); says('它通知了 2 次，其中 1 次是第 2 週的運費優惠', '四格加起來是 0.228', '最多差幾個百分點。上面的例子是 20 個百分點');
    expect(Math.round(psi([25, 25, 25, 25], [10, 20, 30, 40]) * 1000)).toBe(228); says('這是信用評分這一行留下來的習慣', 'Lewis（1994）', 'Journal of Risk Model Validation 14(4)', 'arXiv 2307.11878', '查閱日期 2026-12-16', '約 24% 的機會超過 0.25');
  });
});

describe('OPS14：練習', () => {
  const ok = (e: DevopsExercise, a: Record<string, string>) => checkDevopsAnswer(e, c, a, CHECKS).ok, rule = (series: string, op: string, threshold: string, weeksMore: string) => ({ series, op, threshold, for: weeksMore });
  it('參考答案都通過，常見的錯誤都不通過', () => {
    for (const e of c.exercises) { expect(ok(e, referenceAnswer(e, c, CHECKS)), e.id).toBe(true); for (const m of e.mistakes) expect(ok(e, m.answer), `${e.id}: ${m.why}`).toBe(false); }
  });
  it('看主題的規則：0.17 或連續兩週的 0.1 都可以；0.1 太敏感，等三週太遲鈍', () => {
    const e = exercise('ops14-x-drift-rule'), t = (limit: string, more: string) => ok(e, rule('topic', '>', limit, more)); expect([t('0.17', '0'), t('0.1', '1'), t('0.25', '0')]).toEqual([true, true, true]); expect([t('0.1', '0'), t('0.05', '0'), t('0.17', '2')]).toEqual([false, false, false]); expect(checkDevopsAnswer(e, c, rule('topic', '>=', '0', '0'), CHECKS).messages.join()).toContain('沒有要抓的事情的 14 週裡，有 14 週都在觸發');
  });
  it('看正確率的規則：平常的跳動、年節都不觸發；看主題的抓不到任何一次', () => {
    const e = exercise('ops14-x-quality-rule'), q = (limit: string, more: string) => ok(e, rule(QUALITY, '<', limit, more)); for (const limit of ['80', '85', '88', '90']) expect(q(limit, '0'), limit).toBe(true); expect([q('91', '0'), q('92', '0'), q('95', '0'), q('100', '0'), q('85', '1'), q('85', '2'), q('70', '0')]).toEqual(Array(7).fill(false));
    for (const limit of ['0.05', '0.1', '0.17', '0.25']) expect(ok(e, rule('topic', '>', limit, '0')), limit).toBe(false); const r = evaluateDrift(weeks, { series: QUALITY, op: '<', threshold: 850, forMinutes: 0 }, ['rules', 'prompt']); expect(r.intervals.map(iv => iv.start + 1)).toEqual([9, 14]);
  });
  it('通過的規則都說得出道理：方向不能反，門檻不能落在平常的起伏裡碰巧過關', () => {
    const all = (id: string) => { const e = exercise(id), out: string[] = []; for (const s of sourcesOf(weeks)) for (const op of ['<', '>']) for (const v of new Set(s.values.filter(x => x !== undefined))) for (const d of [-1, 0, 1]) for (const f of ['0', '1', '2', '3']) { const limit = Math.max(0, v! + d) / (s.id === QUALITY ? 10 : 1000); if (ok(e, rule(s.id, op, String(limit), f))) out.push(`${s.id} ${op} for ${f}`); } return [...new Set(out)].sort(); };
    expect(all('ops14-x-drift-rule')).toEqual(['length > for 0', 'length > for 1', 'topic > for 0', 'topic > for 1']); expect(all('ops14-x-quality-rule')).toEqual(['quality < for 0']);
    expect(checkDevopsAnswer(exercise('ops14-x-quality-rule'), c, rule(QUALITY, '>', '85', '0'), CHECKS).messages).toContain('正確率越高越好。要在它變差時通知，「比較」要選小於。'); expect(checkDevopsAnswer(exercise('ops14-x-drift-rule'), c, rule('topic', '<=', '0.1', '0'), CHECKS).messages).toContain('PSI 越大，代表和基準差越多。要在它改變時通知，「比較」要選大於。');
  });
  it('讀圖的練習問的是課文沒有寫出來的一週；貢獻最大的種類不是占最多的種類', () => {
    const a = referenceAnswer(exercise('ops14-x-read'), c, CHECKS), prose = JSON.stringify(OPS14.sections); expect(a).toEqual({ psi: '0.670', bin: '轉給真人', before: '7.7', after: '39.5' }); for (const told of [a.psi, a.after]) expect(prose, told).not.toContain(told);
    const week = weeks.features[2].windows[13]; expect(week.indexOf(Math.max(...week))).toBe(0); expect(exercise('ops14-x-read').explanation).toContain('將近 78% 來自「轉給真人」這一格');
  });
  it('一條規則抓不到三件事：分布與正確率各要一條', () => {
    const all = ['holiday', 'rules', 'prompt']; for (const s of sourcesOf(weeks)) for (const threshold of s.id === QUALITY ? [800, 850, 900, 910] : [50, 100, 170, 250]) { const r = evaluateDrift(weeks, { series: s.id, op: s.id === QUALITY ? '<' : '>', threshold, forMinutes: 0 }, all); expect(r.missed + r.falseAlerts, `${s.id} ${threshold}`).toBeGreaterThan(0); }
  });
  it('三個服務用課文的表判斷，答案各不相同', () => {
    const cases = c.drifts!.slice(1).map(x => diagnose(x, 250, 850)); expect(cases).toEqual([{ kind: 'data', worse: false, action: 'watch' }, { kind: 'prediction', worse: true, action: 'rollback' }, { kind: 'data', worse: true, action: 'retrain' }]); expect(diagnose(weeks, 250, 850).worse).toBe(true);
    expect(referenceAnswer(exercise('ops14-x-cases'), c, CHECKS)).toEqual({ kind1: '資料漂移', do1: '調查後不處理', kind2: '預測分布改變', do2: '回滾', kind3: '資料漂移', do3: '再訓練' });
  });
});

describe('OPS14：文字', () => {
  it('三個服務平常的 PSI 都不到 0.05；欄位的例子不是任何一題的答案', () => {
    for (const s of c.drifts!.slice(1)) { const all = s.features.flatMap(f => f.windows.map(w => psi(f.reference, w))); expect(all.filter(x => x >= 0.05 && x <= 0.25)).toEqual([]); } says('這三個服務平常的 PSI 都不到 0.05');
    for (const [id, series, op, example] of [['ops14-x-drift-rule', 'topic', '>', '0.05'], ['ops14-x-quality-rule', QUALITY, '<', '70']] as const) expect(checkDevopsAnswer(exercise(id), c, { series, op, threshold: example, for: '0' }, CHECKS).ok, id).toBe(false);
    expect(Object.values(referenceAnswer(exercise('ops14-x-when'), c, CHECKS))).not.toContain('12');
  });
  it('引用的課名和目錄相同', () => {
    const quoted = [...text.matchAll(/「([^「」]+)」\s?（?(OPS\d\d)/g)]; expect(quoted.map(q => q[2])).toEqual(expect.arrayContaining(['OPS11', 'OPS12'])); for (const [, name, id] of quoted) expect(planning.plannedLessons.find(l => l.lessonId === id)?.title, id).toBe(name);
  });
  it('每個位置各兩個正確答案，正確的選項不是最長的', () => {
    const at = [0, 0, 0, 0], width = (s: string) => [...s].reduce((w, ch) => w + (ch > '⺀' ? 2 : 1), 0); for (const q of OPS14.quiz) { at[q.answer]++; const w = q.options.map(width); expect(w[q.answer], q.id).toBeLessThanOrEqual(Math.max(...w.filter((_, i) => i !== q.answer))); } expect(at).toEqual([2, 2, 2, 2]);
  });
});
