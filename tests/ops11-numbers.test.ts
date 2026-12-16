import { describe, expect, it } from 'vitest';
import { OPS11 } from '@/content/curriculum/content/OPS11';
import { checkDevopsAnswer, devopsContentProblems } from '@/lib/devops/check';
import { pipelineById, pipelineChecks, runsOf } from '@/lib/devops/pipeline-check';
import { checkTerminalExercise, machineProblems, replay } from '@/lib/terminal/lesson';

/*
 * OPS11: the numbers the text states, next to the words that state them, worked out again from the terminal's declared
 * checks (E28) and the same delivery on D7; what each of the two events does; and the other ways the text offers, tried.
 */
const t = OPS11.terminal!, c = OPS11.devops!, text = JSON.stringify(OPS11), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const machine = (id: string) => t.machines.find(m => m.id === id)!, exercise = (id: string) => t.exercises.find(e => e.id === id)!, example = (id: string) => t.examples.find(e => e.id === id)!;
const ok = (id: string, commands: string[]) => checkTerminalExercise(exercise(id), t.machines, commands).ok;
const output = (id: string, command: string) => example(id).steps.find(s => s.command.startsWith(command))!.output;
const CI = '.github/workflows/ci.yml', push = ["git commit -qam 'Change the workflow'", 'git push -q'];
const open = (branch: string) => `gh pr create --head ${branch} --title 'Try' --body 'Try'`;
const x = pipelineById(c, 'ops11-delivery'), p = x.pipeline, at = (change: Record<string, string>) => runsOf(x, 1, change).runs.at(-1)!;
const pass = (prompt: string, model = '2026-08-15') => p.results.find(r => r.when.code === 'c1' && r.when.prompt === prompt && r.when.model === model)!.metrics;

describe('OPS11：課文的數字', () => {
  it('終端機與管線圖是同一份評估：每個比例都是 200 題裡的整數題，90% 是 180 題', () => {
    const tool = machine('ops11-gate').actions!.tools!.find(y => y.command === 'python evaluate.py --min 90')!, said = tool.cases.flatMap(y => [...(y.stdout ?? '').matchAll(/(\d+) of 200 passed \((\d+\.\d)%\)/g)].map(m => [Number(m[1]), m[2], y.exit ?? 0]));
    for (const [n, share, exit] of said) { expect(share).toBe((Number(n) / 2).toFixed(1)); expect(exit, String(n)).toBe(Number(n) < 180 ? 1 : 0); }
    expect(said.map(s => s[0])).toEqual([171, 188, 176, 176, 185]);
    expect([pass('p1').pass, pass('p2').pass, pass('p3').pass, pass('p1', '2026-11-10').pass]).toEqual([185, 171, 188, 176].map(n => n * 5));
    for (const r of p.results) expect((r.metrics.pass / 5) % 1).toBe(0);
    says('這個服務平常是 92.5%（185 題），門檻訂在 90%（180 題）', '到了評估只有 85.5%', '第三次的 p3 是改好的提示，94.0%', '新版本只有 88%');
    expect(p.stages.find(s => s.id === 'evaluate')!.gate).toEqual({ metric: 'pass', min: 900 });
  });
  it('標準誤 2.1 個百分點；三種檢查的題數與時間', () => {
    expect(100 * Math.sqrt(0.9 * 0.1 / 200)).toBeCloseTo(2.12, 2); says('√(0.9 × 0.1 ÷ 200)，也就是 2.1 個百分點');
    const seconds = (cmd: string) => machine('ops11-gate').actions!.tools!.find(y => y.command === cmd)!.cases.at(-1)!;
    expect([seconds('python -m unittest').seconds, seconds('python regress.py').seconds, seconds('python evaluate.py --min 90').seconds]).toEqual([15, 40, 240]);
    expect(seconds('python -m unittest').stderr).toContain('Ran 14 tests'); expect(seconds('python regress.py').stdout).toContain('12 of 12');
    says(JSON.stringify(['單元測試', '程式對不對？不呼叫模型', '14 個全部通過', '15 秒']), JSON.stringify(['評估', '整體來說，回答得夠不夠好？', '200 題至少 90% 通過', '4 分鐘']), '12 題全部答對","40 秒"');
  });
  it('每個變更停在哪裡、花幾分鐘：只有 p3 配新模型走到部署，比門檻多 1 題', () => {
    expect(devopsContentProblems(c, pipelineChecks)).toEqual([]);
    const e = c.exercises[0]; if (e.kind !== 'table') throw new Error('not a table');
    const typed = { code: '單元測試', prompt: '提示回歸測試', model: '評估', both: '部署完成', modelMinutes: '6', bothMinutes: '8' };
    expect(checkDevopsAnswer(e, c, typed, pipelineChecks).ok).toBe(true); expect(checkDevopsAnswer(e, c, { ...typed, both: '評估' }, pipelineChecks).ok).toBe(false);
    expect([at({ code: 'c2' }).minutes, at({ prompt: 'p4' }).minutes]).toEqual([1, 2]);
    expect(pass('p4').pass).toBe(930); expect(pass('p4').known).toBe(Math.round(11 / 12 * 1000)); expect(pass('p3', '2026-11-10').pass - 900).toBe(5);
    expect(p.results.find(r => r.when.code === 'c2')!.metrics.tests).toBe(Math.round(13 / 14 * 1000));
    says('p4 的整體分數有 93.0%，比現在還高，但 12 題裡有 1 題', '1 + 1 + 4 = 6 分鐘', '1 + 1 + 4 + 1 + 1 = 8 分鐘', '90.5% 只比門檻多 1 題');
  });
});

describe('OPS11：workflow 做的事和課文說的相同', () => {
  it('內容與機器通過檢查；沒有任何 workflow 用 pull_request_target 或 workflow_run', () => {
    for (const m of t.machines) { expect(machineProblems(m)).toEqual([]); for (const k of m.git!.commits!) expect(JSON.stringify(k.files ?? {})).not.toMatch(/pull_request_target|workflow_run/); }
  });
  it('只改提示沒有 run；下一次改程式時，沒有評估過的提示一起上線', () => {
    const steps = example('ops11-prompt-only').steps, list = steps.findIndex(s => s.command === 'gh run list');
    expect(steps[list].output).toBe('no runs found'); expect(steps.slice(list).some(s => s.output.startsWith('support-answers now runs '))).toBe(true);
    expect(output('ops11-prompt-only', 'gh run watch')).not.toContain('evaluate');
  });
  it('pull request：評估沒有達標時，映像與部署都略過；達標時建置並掃描，不推送也不部署', () => {
    const blocked = output('ops11-blocked', 'gh run watch'), good = output('ops11-deploy', 'gh run watch 4100000001'), main = output('ops11-deploy', 'gh run watch 4100000002');
    expect(blocked).toMatch(/X evaluate in[\s\S]*\n- image in[\s\S]*\n- deploy in/);
    expect(good).toMatch(/✓ image in[\s\S]*✓ Run trivy image[\s\S]*\n {2}- Push\n[\s\S]*\n- deploy in/); expect(good).toContain('Triggered via pull_request');
    expect(main).toMatch(/✓ image in[\s\S]*\n {2}✓ Push\n[\s\S]*\n✓ deploy in/); expect(main).toContain('Triggered via push');
  });
  it('部署的摘要就是剛剛推送的那一個', () => {
    const [pushed, now] = example('ops11-deploy').steps.at(-1)!.output.split('\n'), digest = /sha256:[0-9a-f]{64}/;
    expect(now).toContain('support-answers now runs '); expect(now.match(digest)![0]).toBe(pushed.match(digest)![0]);
  });
  it('管線的結束碼：沒有 pipefail 時繼續執行，有的時候停下來', () => {
    expect(example('ops11-pipe').steps.slice(2).map(s => s.output)).toEqual(['next step', '0', '', '1']);
  });
});

describe('OPS11：練習接受課文說的每一種做法', () => {
  const evaluate = `cat >> ${CI} <<'EOF'\n  evaluate:\n    needs: test\n    runs-on: ubuntu-latest\n    env:\n      MODEL_API_KEY: \${{ secrets.MODEL_API_KEY }}\n    steps:\n      - uses: actions/checkout@v4\n      - run: python regress.py\n      - run: python evaluate.py --min 90\nEOF`;
  const gate = (...edits: string[]) => ['cd support-answers', ...edits, "sed -i 's/needs: test/needs: evaluate/' " + CI, evaluate, ...push, 'gh run watch 4100000001', open('shorter-prompt'), 'gh run watch 4100000002', open('name-the-rule'), 'gh run watch 4100000003'];
  it('第一題：job 加在檔案最後；拿掉 paths，或列出每一個資料夾', () => {
    expect(evaluate.length).toBeLessThanOrEqual(500);
    expect(ok('ops11-x-gate', gate(`sed -i '/paths:/d' ${CI}`))).toBe(true);
    expect(ok('ops11-x-gate', gate(`sed -i "s|'src/\\*\\*'|'src/**', 'prompts/**', 'config/**', 'Dockerfile', '.github/workflows/ci.yml'|" ${CI}`))).toBe(true);
    expect(ok('ops11-x-gate', gate(`sed -i '/paths:/d' ${CI}`, `sed -i '/refs.heads.main/d' ${CI}`)), '每個事件都部署').toBe(false);
  });
  const tee = (edit: string, before: string[] = [], id = 4100000002) => ['cd support-answers', ...before, edit, ...push, `gh run watch ${id - 1}`, ...before.length ? ['gh pr close 1'] : [], open('shorter-prompt'), `gh run watch ${id}`];
  it('第二題：三種修法都可以；先開了 pull request，也能照提示重開一個', () => {
    const shell = `sed -i 's/- name: Evaluate/&\\n        shell: bash/' ${CI}`;
    expect(ok('ops11-x-tee', tee(shell))).toBe(true);
    expect(ok('ops11-x-tee', tee(`sed -i 's/run: python evaluate.py --min 90 | tee report.txt/run: |\\n          set -o pipefail\\n          python evaluate.py --min 90 | tee report.txt/' ${CI}`))).toBe(true);
    expect(ok('ops11-x-tee', tee(`sed -i 's/ | tee report.txt/ > report.txt/' ${CI}`))).toBe(true);
    expect(ok('ops11-x-tee', tee(shell, [open('shorter-prompt'), 'gh run watch 4100000001'], 4100000003))).toBe(true);
  });
  it('trivy 在有弱點的基底映像上會讓 job 失敗', () => {
    const run = replay(machine('ops11-gate'), ['cd support-answers', "sed -i 's/python:3.12-slim/python:3.9-slim-buster/' Dockerfile", ...push, 'gh run watch 4100000001', 'gh run view 4100000001 --log-failed']).steps.map(s => s.output);
    expect(run.at(-1)).toContain('Total: 3 (CRITICAL: 3)'); expect(run.at(-2)).toMatch(/X image in[\s\S]*\n- deploy in/);
  });
});
