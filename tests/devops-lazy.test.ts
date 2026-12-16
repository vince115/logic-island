import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clientParts, read, ROOT } from './support/client-parts';

/*
 * P0 (docs/curriculum/OPS5_ENGINES.md): eleven lessons have a part of the devops-explorer, and every lesson downloaded all
 * of it. Each explorer, and the exercise box, is a file of its own now, loaded by the lessons that show it.
 */
const engine = (file: string) => file.startsWith('src/lib/devops/'), PAGE = 'src/app/curriculum/[slug]/page.tsx', LAZY = 'src/components/curriculum/devops-lazy.tsx';
const EXPLORERS = ['deployment-history', 'rollout-simulator', 'dashboard-view', 'log-viewer', 'trace-view', 'slo-view', 'scaling-simulator', 'pipeline-runs', 'retraining-timeline'].map(f => `src/components/curriculum/${f}.tsx`);

/** Every file a file takes at run time, itself included. */
const reach = (start: string) => { const been = new Set<string>(), walk = (f: string) => { if (been.has(f)) return; been.add(f); read(f).imports.forEach(walk); }; walk(join(ROOT, start)); return [...been].map(f => relative(ROOT, f)); };

describe('P0：devops-explorer 的程式只給用到的課', () => {
  it('課程頁沒有任何共用的部分直接帶進 src/lib/devops', () => {
    const parts = clientParts(PAGE, engine);
    expect([...parts].flatMap(([, path]) => path ? [path.join(' → ')] : [])).toEqual([]);
    expect([...parts.keys()]).toContain(LAZY);
  });

  it('每一種探索器自己一個檔案：一堂課不會下載它沒有的探索器', () => {
    for (const one of [...EXPLORERS, 'src/components/curriculum/devops-exercise.tsx']) expect(reach(one).filter(f => f !== one && EXPLORERS.includes(f)), one).toEqual([]);
  });

  it('探索器不帶進 check.ts：它檢查每一個階段的題目，只有練習框需要，兩邊都有就會下載兩次', () => {
    const check = 'src/lib/devops/check.ts';
    expect(EXPLORERS.filter(one => reach(one).includes(check))).toEqual([]);
    expect(reach('src/components/curriculum/devops-exercise.tsx')).toContain(check);
  });

  it.each([['擴展', 'scaling', ['scaling-simulator'], 'scaling-exercise'], ['管線', 'pipeline', ['pipeline-runs', 'retraining-timeline'], 'pipeline-exercise']])('%s的計算與檢查只給有它的課：共用的練習框與別的探索器不帶進它們，它自己的練習框才有', (_, stage, views, exercise) => {
    const own = [`src/lib/devops/${stage}.ts`, `src/lib/devops/${stage}-check.ts`], box = 'src/components/curriculum/devops-exercise.tsx';
    expect(reach(box).filter(f => own.includes(f))).toEqual([]);
    for (const one of EXPLORERS.filter(f => !views.some(v => f.endsWith(`/${v}.tsx`)))) expect(reach(one).filter(f => own.includes(f)), one).toEqual([]);
    expect(reach(`src/components/curriculum/${exercise}.tsx`)).toEqual(expect.arrayContaining([...own, box]));
  });

  it('再訓練（OPS12）的檢查與欄位只給有它的課：管線的探索器與練習框不會因此變大', () => {
    const own = (f: string) => /\/(retrain|retraining)-/.test(f), files = (f: string) => reach(`src/components/curriculum/${f}.tsx`).filter(own).map(y => y.split('/').at(-1)).sort();
    for (const f of ['pipeline-runs', 'pipeline-exercise', 'scaling-simulator', 'scaling-exercise', 'devops-exercise']) expect(files(f), f).toEqual([]);
    expect(files('retraining-timeline')).toEqual(['retrain-check.ts', 'retrain-form.tsx', 'retraining-timeline.tsx']); expect(files('retrain-exercise')).toEqual(['retrain-check.ts', 'retrain-exercise.tsx', 'retrain-form.tsx']);
  });

  it('一個階段的練習框不帶進另一個階段', () => {
    expect(reach('src/components/curriculum/pipeline-exercise.tsx').filter(f => f.includes('/scaling'))).toEqual([]); expect(reach('src/components/curriculum/scaling-exercise.tsx').filter(f => /\/(pipeline|promotion)/.test(f))).toEqual([]);
  });

  it('探索器的樣式排在 curriculum.module.css 之前，和以前一樣：只由探索器帶進來，會變成全站最後一份，同權重的規則換它勝出', () => {
    const text = readFileSync(join(ROOT, LAZY), 'utf8'), own = text.indexOf("import './devops-explorer.module.css'");
    expect(own).toBeGreaterThan(0); expect(own).toBeLessThan(text.indexOf("from './part-boundary'"));
  });

  it('探索器本身仍然帶著 src/lib/devops（這個檢查看得到它）', () => {
    for (const one of EXPLORERS) expect([...clientParts(one, engine).values()][0], one).toBeDefined();
  });
});
