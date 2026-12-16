import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lessons } from '@/content/curriculum';
import { hasCapability } from '@/content/curriculum/schema';
import { clientParts } from './support/client-parts';

/*
 * LLM-LAZY (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.5): six lessons had a language explorer, and every lesson downloaded them
 * all, with the engine behind them. They are a file of their own now, loaded by the lessons that show one.
 */
const PAGE = 'src/app/curriculum/[slug]/page.tsx', DIR = 'src/components/curriculum/', LAZY = `${DIR}llm-lazy.tsx`, EXPLORER = `${DIR}llm-explorer.tsx`, OTHERS = ['decoder', 'chat', 'call'].map(kind => [kind, `${DIR}${kind}-explorer.tsx`] as const);
const code = (file: string) => readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const sheets = (file: string) => [...code(file).matchAll(/import (?:\w+ from )?'(\.\/[\w-]+\.module\.css)'/g)].map(m => m[1]);

describe('LLM-LAZY：語言模型探索器的程式只給用到的課', () => {
  it('課程頁沒有任何共用的部分直接帶進探索器或 src/lib/llm', () => {
    const parts = clientParts(PAGE, file => file.startsWith('src/lib/llm/') || file === EXPLORER || OTHERS.some(([, other]) => file === other));
    expect([...parts].flatMap(([, path]) => path ? [path.join(' → ')] : [])).toEqual([]);
    expect([...parts.keys()]).toContain(LAZY);
  });
  it('探索器本身帶著 src/lib/llm（上面的檢查看得到它），而且真的有課用到', () => {
    expect([...clientParts(EXPLORER, file => file.startsWith('src/lib/llm/')).values()][0]).toBeDefined();
    for (const [, other] of OTHERS) expect([...clientParts(other, file => file.startsWith('src/lib/llm/')).values()][0], other).toBeDefined();
    const using = lessons.filter(l => l.lessonStatus === 'complete' && hasCapability(l, 'llm-explorer')).length;
    expect(using).toBeGreaterThan(0); expect(using).toBeLessThan(lessons.length / 2);
  });
  it('探索器的樣式由 llm-lazy.tsx 先帶進來，先後和探索器自己的 import 相同：只由探索器帶進來會排到全站最後，同權重的規則換它勝出', () => {
    // The lesson's own sheet comes with part-boundary, and the explorer's after it, as before.
    expect(sheets(EXPLORER)[0]).toBe('./curriculum.module.css');
    // The other files (LLM-2b, LLM-2c) name no sheet that this one does not, in the same order.
    for (const [, other] of OTHERS) expect(sheets(other), other).toEqual(sheets(EXPLORER).filter(s => sheets(other).includes(s)));
    expect(sheets(LAZY)).toEqual(sheets(EXPLORER).slice(1));
    const text = code(LAZY); expect(text.indexOf("from './part-boundary'")).toBeGreaterThan(0); expect(text.indexOf("from './part-boundary'")).toBeLessThan(text.indexOf(".module.css'"));
  });
  it('每一種都有載入提示與高度：從課綱按連結進來時看得到，下面的內容也移動得少', () => {
    const parts = [...code(LAZY).matchAll(/export const (\w+) = alone\(dynamic\(\(\) => import\('\.\/(llm|decoder|chat|call)-explorer'\)\.then\(m => m\.(\w+)\)\), \{ words: '([^']+正在載入…)', height: (\d+) \}\);/g)];
    for (const [kind, file] of [['llm', EXPLORER] as const, ...OTHERS]) expect(parts.filter(p => p[2] === kind).map(p => p[1]), file).toEqual([...code(file).matchAll(/export function ([A-Z]\w+)/g)].map(m => m[1]));
    expect(parts).toHaveLength([...code(LAZY).matchAll(/^export /gm)].length);
    for (const [, name, , from, , height] of parts) { expect(from).toBe(name); expect(Number(height), name).toBeGreaterThan(100); }
  });
});
