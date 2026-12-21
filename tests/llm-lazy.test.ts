import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lessons } from '@/content/curriculum';
import { hasCapability } from '@/content/curriculum/schema';
import { LLM_NOTES } from '@/components/curriculum/llm-lesson';
import { clientParts } from './support/client-parts';

/*
 * LLM-LAZY (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.5): six lessons had a language explorer, and every lesson downloaded them
 * all, with the engine behind them. Only the lessons that show one load them now; since LLM-ENTRY all together, behind one entry.
 */
const PAGE = 'src/app/curriculum/[slug]/page.tsx', DIR = 'src/components/curriculum/', LAZY = `${DIR}llm-lazy.tsx`, EXPLORER = `${DIR}llm-explorer.tsx`, OTHERS = ['decoder', 'chat', 'call', 'evals', 'context', 'structured', 'tool', 'passage', 'nearest', 'chunk', 'hybrid', 'guard', 'preference', 'grade', 'adapter', 'inference', 'quantize', 'golden', 'distance'].map(kind => [kind, `${DIR}${kind}-explorer.tsx`] as const);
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
  it('LLM-ENTRY：llm-lazy.tsx 只有一個 dynamic()，載入 llm-entry；每一堂課都會下載這個檔案，探索器再多也不變大', () => {
    const modules = [...code(LAZY).matchAll(/(?:from|import\(|import)\s*'([^']+)'/g)].map(m => m[1]);
    expect(modules).toEqual(['next/dynamic', './part-boundary', './db-activities.module.css', './llm-explorer.module.css', './llm-entry']);
    expect([...code(LAZY).matchAll(/\bdynamic\(/g)]).toHaveLength(1); expect(code(LAZY)).not.toContain('正在載入');
    // Nobody goes past it, but for the types (import type), which are gone when the page is built.
    for (const name of ['lesson-page.tsx', 'database-lesson.tsx', 'llm-lesson.tsx']) expect(code(`${DIR}${name}`), name).not.toMatch(/import (?!type )[^;]*'\.\/(llm-entry|(llm|decoder|chat|call|evals|context|structured|tool|passage|nearest)-explorer)'/);
  });
  it('入口直接帶著每一種探索器，沒有漏掉的，也沒有第二層 dynamic()：頁面只會先要求入口帶著的檔案，第二層要多等一次來回', () => {
    const entry = code(`${DIR}llm-entry.tsx`), views = (file: string) => [...code(file).matchAll(/export function ([A-Z]\w+)/g)].map(m => m[1]);
    expect(entry).not.toMatch(/\bdynamic\b|\bimport\(/);
    const own = [...entry.matchAll(/import \{ (\w+) \} from '\.\/([\w-]+-explorer)';/g)].map(m => [`${DIR}${m[2]}.tsx`, m[1]]);
    expect(own.sort()).toEqual(OTHERS.flatMap(([, file]) => views(file).map(view => [file, view])).sort());
    const drawn = [...entry.matchAll(/case '(\w+)': return <(\w+) /g)];
    expect(drawn.map(m => m[2]).sort()).toEqual([EXPLORER, ...OTHERS.map(([, file]) => file)].flatMap(views).sort());
    expect(drawn.map(m => m[1])).toEqual(Object.keys(LLM_NOTES));
  });
  it('每一種都有自己的載入提示與高度：從課綱按連結進來時看得到，下面的內容也移動得少', () => {
    for (const [kind, { words, height }] of Object.entries(LLM_NOTES)) { expect(words, kind).toMatch(/正在載入…$/); expect(height, kind).toBeGreaterThan(100); }
    const explorers = Object.entries(LLM_NOTES).filter(([kind]) => kind !== 'exercise').map(([, note]) => note.words); expect(new Set(explorers).size).toBe(explorers.length);
    const used = [...code(`${DIR}llm-lesson.tsx`).matchAll(/kind="(\w+)" note=\{LLM_NOTES\.(\w+)\}/g)].map(m => { expect(m[1]).toBe(m[2]); return m[1]; });
    expect(used.sort()).toEqual(Object.keys(LLM_NOTES).sort());
  });
});
