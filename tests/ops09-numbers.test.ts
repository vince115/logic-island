import { describe, expect, it } from 'vitest';
import { OPS09 } from '@/content/curriculum/content/OPS09';
import { checkDevopsAnswer, devopsContentProblems, devopsQueryValue } from '@/lib/devops/check';
import { affectedModels, evaluateModel, judgePromotion, productionOf } from '@/lib/devops/pipeline';
import { modelById, pipelineById, pipelineChecks, runsOf, tryPromotion } from '@/lib/devops/pipeline-check';

/*
 * OPS09: the numbers the text states, each next to the words that state it, worked out again from the pipeline (D7). Both
 * sets of questions have 4,000, of which 1,000 urgent: every share of the story is a whole number of questions.
 */
const c = OPS09.devops!, text = JSON.stringify(OPS09), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const x = pipelineById(c, 'ops09-runs'), p = x.pipeline, r = runsOf(x), e1 = { exam: 'e1' }, e2 = { exam: 'e2' };
const score = (m: string, on = e1) => [productionOf(p, modelById(r, m), 'accuracy', 0, on), productionOf(p, modelById(r, m), 'urgent', 0, on)], pct = (n: number) => `${(n / 10).toFixed(1)}%`;
const exercise = (id: string) => c.exercises.find(e => e.id === id)!, task = () => { const e = exercise('ops09-x-rule'); if (e.kind !== 'promotion-rule') throw new Error('not a rule'); return e.promotion; };

describe('OPS09：課文的數字', () => {
  it('三個探索器是同一條管線、同樣六次執行，內容通過檢查', () => {
    for (const one of c.pipelines!) expect([one.pipeline, one.runs, one.champion]).toEqual([x.pipeline, x.runs, 'm1']);
    expect(devopsContentProblems(c, pipelineChecks)).toEqual([]); expect(r.models.map(m => m.id)).toEqual(['m1', 'm2', 'm3', 'm4', 'm5']);
  });
  it('六次執行的分鐘數，以及每次都從頭執行', () => {
    expect(r.runs.map(y => y.minutes)).toEqual([78, 71, 78, 71, 78, 11]); expect(r.runs.reduce((n, y) => n + y.minutes, 0)).toBe(387); expect(6 * p.stages.reduce((n, s) => n + s.minutes, 0)).toBe(468);
    says('只要 71 分鐘；換了資料，後面的每一步都受影響，要 78 分鐘', '只需要重新評估與登錄，11 分鐘', '六次一共 387 分鐘；如果每次都從頭執行，要 468 分鐘');
    expect(r.runs.map(y => y.stages.filter(s => s.state === 'ran').length)).toEqual([5, 3, 5, 3, 5, 2]);
  });
  it('五個模型在 e1 的成績，與漏掉幾題', () => {
    const rows: [string, string, string][] = [['m1', 'm1（正式環境）', 'd1、c1'], ['m2', 'm2', 'd1、c2'], ['m3', 'm3', 'd2、c1'], ['m4', 'm4', 'd2、c2'], ['m5', 'm5', 'd3、c2']];
    for (const [m, name, from] of rows) { const [a, u] = score(m), v = modelById(r, m).versions; expect(`${v.data}、${v.code}`).toBe(from); says(JSON.stringify([name, from, pct(a), pct(u), String(1000 - u)])); }
  });
  it('每個百分比都是整數題，一般來訊答對的不超過 3,000 題', () => {
    for (const { metrics: { accuracy, urgent } } of p.results) { expect(accuracy * 4).toBe(Math.round(accuracy * 4)); const ordinary = accuracy * 4 - urgent; expect(ordinary).toBeGreaterThan(0); expect(ordinary).toBeLessThanOrEqual(3000); }
    expect((score('m2')[0] - score('m1')[0]) * 4).toBe(24); says('只是 4,000 題裡多對 24 題'); expect(score('m1')[1] - score('m4')[1]).toBe(45); says('m4 漏掉 105 題，比 m1 多 45 題');
  });
  it('粗略的標準誤：0.5、0.7，m5 的差距是它的三倍多；測驗的 1.5', () => {
    const v = (q: number, n = 4000) => q * (1 - q) / n, at = (m: string) => score(m)[0] / 1000;
    expect(100 * Math.sqrt(v(at('m1')))).toBeCloseTo(0.51, 2); expect(100 * Math.sqrt(v(at('m1')) + v(at('m2')))).toBeCloseTo(0.72, 2);
    const times = (at('m5') - at('m1')) / Math.sqrt(v(at('m1')) + v(at('m5'))); expect(times).toBeGreaterThan(3); expect(times).toBeLessThan(4);
    expect(100 * Math.sqrt(v(0.9, 400))).toBeCloseTo(1.5, 10); expect((364 - 360) / 400 * 100).toBe(1);
    expect(200 * Math.sqrt(v(at('m1')) + v(at('m2')))).toBeCloseTo(1.44, 2);
    says('也就是 0.5 個百分點', '當成互相獨立時大約是 0.7', '也就是大約 1.4 個百分點', '是這個誤差的三倍多', '不是統計檢定', '也就是 1.5 個百分點');
  });
  it('新題目：先沒有紀錄，多花 10 分鐘之後是 83.8% 對 86.3%', () => {
    expect(r.evaluations.filter(e => e.on.exam === 'e2').map(e => e.model)).toEqual(['m5']); expect(evaluateModel(p, r, 'm1', e2).minutes).toBe(10);
    expect([score('m1')[0], score('m5')[0], score('m1', e2)[0], score('m5', e2)[0]]).toEqual([880, 906, 838, 863]);
    says('["e1（舊題目）","88.0%","90.6%","多 2.6 個百分點"]', '["e2（新題目）","83.8%","86.3%","多 2.5 個百分點"]', '這裡只算評估這一步，多花 10 分鐘；如果走整條管線，還要加上登錄的 1 分鐘。結果 m1 只有 83.8%', '現在的 m1 召回率也只有 92.5%；如果沿用 93% 的下限，連它自己都過不了', '兩個模型都下降了 4 個多百分點');
    for (const m of ['m1', 'm5']) { const down = score(m)[0] - score(m, e2)[0]; expect(down).toBeGreaterThan(40); expect(down).toBeLessThan(45); }
  });
  it('血緣：d2 影響 m3、m4，正式環境的 m1 不在裡面', () => { expect(affectedModels(r.models, 'data', 'd2')).toEqual(['m3', 'm4']); expect(affectedModels(r.models, 'code', 'c2')).toEqual(['m2', 'm4', 'm5']); says('受影響的是 m3 與 m4，正式環境的 m1 用的是 d1'); });
  it('晉升規則：參考解答、課文說也可以的另一種寫法，與每一種常見的錯誤', () => {
    const t = task(), check = (a: Record<string, string>) => checkDevopsAnswer(exercise('ops09-x-rule'), c, a, pipelineChecks);
    expect(tryPromotion(t, c, t.reference).map(y => [y.model, y.verdict.pass])).toEqual([['m2', false], ['m4', false], ['m5', true]]);
    expect(check({ metric: 'accuracy', by: '1.5', floor: '93', mode: 'approval' }).ok).toBe(true); expect(check({ metric: 'urgent', by: '0', floor: '90', mode: 'approval' }).ok).toBe(true); says('至少多 0 個百分點，準確率至少 90% 也可以');
    expect(exercise('ops09-x-rule').mistakes.map(m => check(m.answer as Record<string, string>).messages)).toEqual([
      ['m4 會晉升，但應該擋下：緊急來訊漏掉更多。準確率 91.2%（現在 88.0%），緊急來訊的召回率 89.5%（現在 94.0%）。'],
      ['m2 會晉升，但應該擋下：兩項都只多一點，分不出是不是進步。準確率 88.6%（現在 88.0%），緊急來訊的召回率 94.7%（現在 94.0%）。'],
      ['m5 不會晉升，但應該通過：緊急來訊的召回率 94.6%，低於你的下限 95%。'],
      ['這個服務要先由人核准：漏掉緊急的來訊會影響讀者的安全。'],
    ]);
  });
  it('改用 e2 判斷，參考解答的結論相同', () => {
    const t = task(); let known = r.evaluations; for (const m of ['m1', 'm2', 'm4']) known = evaluateModel(p, { evaluations: known }, m, e2).evaluations;
    expect(['m2', 'm4', 'm5'].map(m => judgePromotion(p, t.reference, modelById(r, m), modelById(r, 'm1'), e2, known).pass)).toEqual([false, false, true]); says('改用 e2 判斷，這條規則剛好也得到相同的結論');
  });
  it('只靠下限擋不下 m2：差距填 0 到 0.6，沒有一種下限通得過（以準確率為主時）', () => {
    const t = task(); for (let by = 0; by <= 6; by++) for (let floor = 0; floor <= 1000; floor++) expect(tryPromotion(t, c, { metric: 'accuracy', by, floors: { urgent: floor }, mode: 'approval' }).every(y => y.ok), `${by} ${floor}`).toBe(false);
  });
  it('規則有很多種寫法，但隨便填通不過：4,182 種裡有 228 種，兩種主要指標都可以', () => {
    const t = task(); let all = 0; const good = { accuracy: 0, urgent: 0 } as Record<string, number>;
    for (const [metric, other] of [['accuracy', 'urgent'], ['urgent', 'accuracy']]) for (let by = 0; by <= 50; by++) for (let floor = 800; floor <= 1000; floor += 5) { all++; if (tryPromotion(t, c, { metric, by, floors: { [other]: floor }, mode: 'approval' }).every(y => y.ok)) good[metric]++; }
    expect([all, good]).toEqual([4182, { accuracy: 200, urgent: 28 }]);
  });
  it('選擇題的選項和比較的內容一致，正解是第三組', () => {
    const e = exercise('ops09-x-fair'); if (e.kind !== 'choice' || e.query.task !== 'pipeline') throw new Error('not a choice');
    expect(devopsQueryValue(e.query, c, pipelineChecks)).toMatchObject({ value: 3 });
    e.query.pairs!.forEach((pair, i) => pair.forEach(q => { expect(e.options[i].label).toContain(`${q.model} 在 ${q.on.exam}`); if (!(q.model === 'm1' && q.on.exam === 'e2')) expect(e.options[i].label).toContain(pct(score(q.model, q.on as typeof e1)[0])); }));
  });
  it('測驗的正解位置各兩題', () => { expect([0, 1, 2, 3].map(a => OPS09.quiz.filter(q => q.answer === a).length)).toEqual([2, 2, 2, 2]); });
  it('MLflow 只寫核對過的事：棄用的版本、別名的寫法、標籤', () => {
    says('從 2.9.0 起已經棄用，未來的主要版本會移除，改用標籤（tag，一組名稱與值）與別名', '`models:/MyModel@champion`', '`validation_status` 是 `pending` 或 `passed`', '2026 年 12 月 16 日查閱'); expect(text).not.toMatch(/MLflow 沒有內建/);
  });
});
