import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { beforeAll, describe, expect, it } from 'vitest';
import { simulateMissed, simulatePlan } from '../src/lib/devops/check';
import { evaluateOn } from '../src/lib/devops/dashboard';
import { seriesValues } from '../src/lib/devops/series';
import { simulateRollout, type RolloutScenario, type Strategy } from '../src/lib/devops/rollout';
import { checkTerminalExercise, replay } from '../src/lib/terminal/lesson';
import { OPS20 } from '../src/content/curriculum/content/OPS20';
import { lessons } from '../src/content/curriculum';

/*
 * OPS20 AI 工程島綜合專題: tests/curriculum-code.test.ts runs the programs and tests/curriculum.test.ts replays the terminal and
 * grades the explorers; here, that what the text says is what they give, and the five things the review asked for: the sample's
 * range says which side it covers and stands beside "cannot tell yet", evidence of another version does not pass, a learner's
 * output may differ in case, spaces and punctuation while each listed mistake still fails, and the photos' privacy is no legal text.
 */
const text = JSON.stringify(OPS20), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const out = (id: string) => OPS20.examples.find(e => e.id === `ops20-e-${id}`)!.output, section = (id: string) => JSON.stringify(OPS20.sections.find(s => s.id === `ops20-${id}`)!);
const quiz = (id: string) => { const q = OPS20.quiz.find(x => x.id === `ops20-q-${id}`)!; return q.options[q.answer]; };
const pct = (x: number, digits = 1) => (x * 100).toFixed(digits);
/** The 95% Wilson interval, written again here and not read from the lesson. */
const wilson = (part: number, n: number) => { const z = 1.96, p = part / n, d = 1 + z * z / n, middle = (p + z * z / (2 * n)) / d, half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [middle - half, middle + half]; };

describe('OPS20：課文的數字就是模擬與程式算出來的', () => {
  const { terminal, devops } = OPS20, [pack] = terminal!.machines, [fix] = terminal!.exercises, release = devops!.rollouts![0].scenario;
  const run = (change: Partial<RolloutScenario>) => simulateRollout({ ...release, ...change });
  it('打包：模型檔的名稱是內容的指紋，報告裡的兩個版本就是範例與練習建出來的映像', () => {
    for (const f of pack.files.filter(f => /\/models\/damage-/.test(f.path))) expect(f.path).toContain(`damage-${createHash('sha256').update(f.content!).digest('hex').slice(0, 8)}.bin`);
    const id = (commands: string[], tag: string) => (replay(pack, [...commands, `docker image inspect -f '{{.Id}}' photocheck:${tag}`]).steps.at(-1) as { output: string }).output.slice(7, 15);
    const built = fix.solution.slice(0, fix.solution.findIndex(c => c.startsWith('docker run'))), version = `${id(built, '2.0')}+b0c92936`, before = `${id(['docker build -q -t photocheck:1.9 .'], '1.9')}+f26eb325`;
    const code = OPS20.examples.find(e => e.id === 'ops20-e-review')!.code.Python!; expect(code).toContain(`RELEASE = "${version}"`); expect(code).toContain(`BEFORE = "${before}"`); says(`\`${version.slice(0, 8)}\` 是映像的`);
  });
  it('打包：重寫整份 Dockerfile 也會通過，不只認得參考解答的寫法', () => {
    const file = (replay(pack, [...fix.solution.slice(0, 4), 'cat Dockerfile']).steps.at(-1) as { output: string }).output;
    expect(checkTerminalExercise(fix, terminal!.machines, [`cat > Dockerfile <<'EOF'\n${file}\nEOF`, 'docker build -t photocheck:2.0 .', ...fix.solution.slice(5)]).ok).toBe(true);
  });
  it('發布：第 31 分鐘完成；有問題的模型是 216、272、498 次失敗；影子 10% 不夠判斷', () => {
    const bad = { ...release.to, errorPermille: 50 }, swap: Strategy = { kind: 'blue-green', verifyMinutes: 2, keepBlueMinutes: 5 }, errors = (r: ReturnType<typeof run>) => r.totals.errors;
    const plan = run({}); expect([plan.outcome, plan.completedAt, plan.shadow!.requests]).toEqual(['completed', 31, 1200]); expect(1200 * 0.25 * 4).toBe(1200); expect(run({ to: bad }).shadow!.verdict).toBe('fail');
    const none = simulateRollout({ ...release, shadow: undefined, to: bad }); expect([errors(run({ to: bad })), errors(none), none.abortedStep, errors(simulateRollout({ ...release, shadow: undefined, to: bad, strategy: swap }))]).toEqual([216, 272, 1, 498]);
    const small = run({ shadow: { percent: 10, minutes: 4 } }); expect([small.shadow!.requests, small.shadow!.verdict, small.outcome]).toEqual([480, 'insufficient', 'rolled-back']);
    const unread = simulateRollout(devops!.rollouts![1].scenario); expect([unread.abortedStep, unread.totals.errorsBy.to, unread.totals.errors]).toEqual([1, 48, 260]); says('第 31 分鐘完成', '原本就會有 216 次失敗', '多了 56 次', '第一步有 48 次失敗', '5 分鐘後才發現'); expect(5 * 1200 * 0.05 - 5 * 1200 * 0.003).toBe(498 - 216);
    const five = { fleet: { ...release.fleet, instances: 5 } }, seen = (r: ReturnType<typeof run>) => [r.completedAt, r.totals.errors, r.abortedStep]; for (const change of [{}, { to: bad }, { to: bad, shadow: undefined }]) expect(seen(run({ ...change, ...five }))).toEqual(seen(run(change)));
    expect(run(five).totals.extraInstanceMinutes).toBeGreaterThan(plan.totals.extraInstanceMinutes); says('完成的時間和失敗的次數都相同，只是多開的機器會多一些');
  });
  it('發布計畫：參考解答第 24 分鐘完成，影子看不到的問題是 48 與 260 次', () => {
    const task = devops!.exercises.find(e => e.kind === 'rollout-plan')!; if (task.kind !== 'rollout-plan') throw new Error('the plan'); const good = simulatePlan(task.plan, devops!, task.plan.reference, task.plan.shadow), missed = simulateMissed(task.plan, devops!, task.plan.reference)!;
    expect([good.completedAt, good.shadow!.requests, missed.totals.errorsBy.to, missed.totals.errors]).toEqual([24, 1200, 48, 260]); expect(Math.round(missed.totals.errorsBy.from / 10) * 10).toBe(210);
  });
  it('告警：三條課程的規則都沒有響，也沒有變；標成破損的從大約 36 張變成大約 16 張，10 分鐘平均第 7 分鐘通知', () => {
    const { dashboard } = devops!.dashboards![0], s = dashboard.series.find(x => x.id === 'flagged')!; for (const rule of dashboard.rules!) expect(evaluateOn(dashboard, rule).notifications, rule.id).toBe(0);
    const values = seriesValues(s, dashboard.minutes).map(Number), mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length; expect(Math.abs(mean([...values.slice(0, 30), ...values.slice(33, 75), ...values.slice(135)]) - 36)).toBeLessThan(1.5); expect(Math.abs(mean(values.slice(75, 135)) - 16)).toBeLessThan(1.5);
    const task = devops!.exercises.find(e => e.kind === 'alert-rule')!; if (task.kind !== 'alert-rule') throw new Error('the alert'); const ring = evaluateOn(dashboard, { ...task.plan.reference, forMinutes: task.plan.reference.forMinutes }); expect([ring.incidents[0].delay, ring.notifications, ring.falseAlerts]).toEqual([7, 1, 0]);
    for (const id of ['failed', 'p95', 'photos']) { const v = seriesValues(dashboard.series.find(x => x.id === id)!, 180).map(Number), usual = mean([...v.slice(0, 75), ...v.slice(135)]); expect(Math.abs(mean(v.slice(75, 135)) / usual - 1), id).toBeLessThan(id === 'failed' ? 0.15 : 0.02); }
  });
  it('抽樣：87.0%，抽 1,000 張是 69.6% 到 95.2%，抽 8,000 張是 81.8% 到 90.9%；兩邊都取最差還有 80.5%', () => {
    const found = 13500 * 195 / 300, recall = (f: number, p: number) => f / (f + 436500 * p); expect([found, Math.round(436500 * 3 / 1000), 450000 - 13500, 450000 * 0.03, 13500 / 300, Math.round(436500 / 1000), 7000 * 4]).toEqual([8775, 1310, 436500, 13500, 45, 437, 28000]); says('一張代表 45 張', '一張代表大約 437 張', '7,000 張要 28,000 元');
    for (const [part, n, range] of [[3, 1000, ['69.6', '95.2']], [24, 8000, ['81.8', '90.9']]] as const) { const [low, high] = wilson(part, n); expect([pct(recall(found, high)), pct(recall(found, low))]).toEqual(range); expect(pct(recall(found, part / n))).toBe('87.0'); for (const r of range) { expect(out('recall')).toContain(`${r}%`); expect(section('sample')).toContain(`${r}%`); } }
    expect(pct(recall(13500 * wilson(195, 300)[0], wilson(24, 8000)[1]))).toBe('80.5'); expect(pct(195 / 198)).toBe('98.5'); says('195 ÷ 198 = 98.5%', '也還有 80.5%', '8,775 ÷（8,775 + 1,310）= 87.0%');
  });
  it('成本：4 台壞一台是 100%，5 台是 75%；多找的 750 件，每件 96.0 元', () => {
    const cost = (flagged: number) => 5 * 95 * 24 + flagged * 4, more = (a: number[], b: number[]) => (cost(b[0]) - cost(a[0])) / (b[1] - a[1]), [strict, now, loose] = [[8000, 6400], [13500, 8775], [31500, 9525]];
    expect([1200 / 1600, 1200 / 1200, 1200 / 1600]).toEqual([0.75, 1, 0.75]); expect([cost(now[0]), loose[1] - now[1], more(now, loose).toFixed(1), (cost(loose[0]) / loose[1]).toFixed(1), pct(strict[1] / 10085, 0), cost(now[0]) - 60000]).toEqual([65400, 750, '96.0', '14.4', '63', 5400]);
    for (const line of ['5 machines: 60% busy, 75% after losing one, 11,400 yuan a day', 'now: 87% found, 65,400 yuan a day', '750 more than the line above, 96.0 for each of them']) expect(out('cost')).toContain(line);
    says('平均一件 14.4 元', '每一件要 96.0 元', '一天 65,400 元', '比希望的多 5,400 元'); expect(quiz('more')).toBe(`${5000 / 100} 元`); expect([24 / 1200, 36 / 1200]).toEqual([0.02, 0.03]); says('平均低於 2%（平常是 3%）'); const n = (5000 - 100 * 9) / (9 - 8); expect((8 * n + 5000) / (n + 100)).toBe(9);
  });
  it('測驗：四個位置各兩題，正解不是最長的一個；提到別課時，課名是真的', () => {
    expect([0, 1, 2, 3].map(i => OPS20.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); const [low, high] = [76, 91]; expect(low < 80 && high > 80).toBe(true); expect(quiz('range')).toContain('還看不出來');
    for (const q of OPS20.quiz) expect(Math.max(...q.options.filter((_, i) => i !== q.answer).map(o => o.length)), q.id).toBeGreaterThanOrEqual(q.options[q.answer].length);
    const named = [...text.matchAll(/「([^「」]+)」（([A-Z]+\d\d)）/g)]; expect(named.length).toBeGreaterThan(0); for (const [, name, id] of named) expect(lessons.find(l => l.lessonId === id)!.title, id).toBe(name);
  });
});

describe('OPS20：審閱時的條件', () => {
  /** What counts: the words and numbers, in order. Case, spaces, punctuation and the commas in 1,234 do not. */
  const read = (s: string) => s.toLowerCase().replace(/(?<=\d),(?=\d{3})/g, '').match(/[a-z]+|\d+(?:\.\d+)?/g) ?? [];
  const solution = (id: string) => OPS20.exercises.find(e => e.id === `ops20-x-${id}`)!.solution.Python!, cases = (id: string) => { const e = OPS20.exercises.find(x => x.id === `ops20-x-${id}`)!; return [...e.samples, ...e.tests]; };
  const MISTAKES: [exercise: string, named: string, from: string, to: string][] = [
    ['recall', '把兩批合在一起算', 'recall = found / (found + passed * damaged / checked)', 'recall = right / (right + damaged)'],
    ['recall', '忘了標成破損的有些是標錯的', 'found = flagged * right / graded', 'found = flagged'],
    ['recall', '沒有抽就當成 100%', 'nobody checked the passed photos', '100.0%, 100.0% to 100.0%, reached'],
    ['recall', '拿印出來的 80.0% 去比較', 'if worst >= goal', 'if round(worst, 3) >= goal'],
    ['plan2', '忘了備用的那一台', '(speed * busy)) + 1', '(speed * busy))'],
    ['plan2', '沒有檢查目標就選最便宜的', 'found * 100 >= goal * damaged and ', ''],
    ['plan2', '選「每找到一件」最便宜的', 'cost < lowest):\n        chosen, lowest = name, cost', 'cost / found < lowest):\n        chosen, lowest = name, cost / found'],
    ['gate', '只看 pass，沒有看版本', 'if version == release:', 'if True:'],
    ['gate', '曾經通過就算通過', 'results[item] = result', 'results[item] = "pass" if "pass" in (result, results.get(item)) else result'],
    ['gate', '只印出有紀錄的項目，漏掉沒有人查的', 'for item in needed:', 'for item in [i for i in needed if i in results or i in elsewhere]:'],
  ];
  let printed: string[][];
  beforeAll(() => {
    // One Python for all of them: each program is run on each input of its exercise, and prints to a string.
    const jobs = MISTAKES.map(([id, , from, to]) => { const s = solution(id); if (s.split(from).length !== 2) throw new Error(`${id}: ${from}`); return { code: s.replace(from, to), inputs: cases(id).map(c => c.input) }; });
    const r = spawnSync('python3', ['-I', '-c', `import contextlib, io, json, sys
jobs, all_out = json.load(sys.stdin), []
for job in jobs:
    outs = []
    for text in job["inputs"]:
        sys.stdin, printed = io.StringIO(text), io.StringIO()
        with contextlib.redirect_stdout(printed):
            exec(compile(job["code"], "learner", "exec"), {"__name__": "__main__"})
        outs.append(printed.getvalue())
    all_out.append(outs)
print(json.dumps(all_out))`], { input: JSON.stringify(jobs), encoding: 'utf8' });
    if (r.status !== 0) throw new Error(r.stderr); printed = JSON.parse(r.stdout);
  }, 30_000);
  it.each(MISTAKES.map((m, i) => [m[0], m[1], i] as const))('%s：常見錯誤「%s」寫在提示裡，放寬格式之後仍然被擋下', (id, named, i) => {
    expect(OPS20.exercises.find(e => e.id === `ops20-x-${id}`)!.hints.join('')).toContain(named);
    expect(cases(id).filter((c, k) => read(c.output).join(' ') !== read(printed[i][k]).join(' ')).length).toBeGreaterThan(0);
  });
  it('大小寫、空白、標點與千分位不同，都算對；題目也這樣寫', () => {
    for (const e of OPS20.exercises) { expect(e.outputFormat, e.id).toMatch(/大小寫、空白.*標點.*都?算對/);
      for (const c of [...e.samples, ...e.tests]) expect(read(c.output.toUpperCase().replace(/[:,]/g, ' ;').replace(/\n/g, '\r\n\n').replace(/\b(\d{1,3})(\d{3})\b/g, '$1,$2'))).toEqual(read(c.output)); }
  });
  it('第六關：每一項都通過，但其中一項屬於上一版，不能放行', () => {
    const c = cases('gate').find(x => x.note.startsWith('每一項都通過，但其中一項屬於上一版'))!, [release, , ...rows] = c.input.trim().split('\n').map(l => l.split(' ')); expect(rows.every(r => r[1] === 'pass')).toBe(true); expect(rows.filter(r => r[2] !== release[0])).toHaveLength(1);
    expect(c.output).toMatch(/only on v41\nrelease: no, first rollback$/); expect(out('review')).toMatch(/back to the old one \(minutes\)\s+checked on bb31b192\+f26eb325/);
  });
  it('抽樣的範圍寫明只算一邊，69.6% 到 95.2% 與「還看不出來」在同一段', () => {
    expect(section('sample')).toContain('只算「沒有標成破損」那一邊的抽樣誤差'); const block = OPS20.sections.find(s => s.id === 'ops20-sample')!.blocks.find(b => b.type === 'p' && b.text.includes('69.6%'))!; expect(block.type === 'p' && block.text).toMatch(/還看不出來有沒有達到.*69\.6% 到 95\.2%/);
    expect(out('recall')).toContain('likely 69.6% to 95.2%: cannot tell yet');
  });
  it('照片的隱私只寫一般做法，不寫法規；金鑰是假的；不提真實的公司', () => {
    expect(text).not.toMatch(/法規|法律|個資法|GDPR|罰|依法|合規/); says('課程裡的金鑰是假的', 'FAKE_KEY_FOR_LESSON'); expect(text).not.toMatch(/ChatGPT|OpenAI|Gemini|NVIDIA|AWS|Azure/);
    for (const e of OPS20.examples) expect(e.description, e.id).toMatch(/虛構|設定|算出來/); for (const d of [...OPS20.devops!.rollouts!, ...OPS20.devops!.dashboards!]) expect(d.description, d.id).toContain('示意資料');
  });
});
