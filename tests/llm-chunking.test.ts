import { describe, expect, it } from 'vitest';
import { chunkProblems, chunkRun, chunkSettings, chunksOf, type ChunkExplorer } from '@/lib/llm/chunking';
import type { WordList } from '@/lib/llm/retrieval';

const list: WordList = { dimensions: ['時間', '借書', '錢'], words: { 週日: [3, 0, 0], 閉館: [2, 0, 0], 關門: [2, 0, 0], 平日: [2, 0, 1], 借: [0, 3, 0], 續借: [1, 3, 0], 遺失: [0, 1, 2], 元: [0, 0, 2] } };
const document = '# 時間\n平日開放到九點。週日開放到五點，之後閉館。\n\n# 借書\n每本書可借兩週，可以續借一次。\n\n遺失要付 50 元，照原價另外計算。';
const x: ChunkExplorer = { view: 'chunk', id: 'x', title: 't', description: 'd', list, document, question: 'sun', questions: [{ id: 'sun', label: '週日', text: '週日幾點關門？', evidence: '週日開放到五點' }, { id: 'lost', label: '遺失', text: '遺失要多少元？', evidence: '50 元' }], ways: ['fixed', 'recursive', 'heading'], way: 'fixed', sizes: [8, 24], size: 8, overlaps: [0, 4], overlap: 0, k: 1 };

describe('cutting a document (ENG-LLM-H, LLM16)', () => {
  it('cuts at a fixed length, by hand, and begins again by the overlap', () => {
    expect(chunksOf('一二三四五六七八九十', 'fixed', 4, 0).map(c => c.text)).toEqual(['一二三四', '五六七八', '九十']);
    expect(chunksOf('一二三四五六七八九十', 'fixed', 4, 2).map(c => c.text)).toEqual(['一二三四', '三四五六', '五六七八', '七八九十']);
  });
  it('cuts at the largest joint that fits: paragraph, line, sentence, comma, and only then anywhere', () => {
    expect(chunksOf('甲乙。丙丁。\n\n戊己，庚辛壬癸子丑', 'recursive', 6, 0).map(c => c.text)).toEqual(['甲乙。丙丁。', '戊己，', '庚辛壬癸子丑']);
    expect(chunksOf('甲乙。丙丁。戊己。', 'recursive', 6, 3).map(c => c.text)).toEqual(['甲乙。丙丁。', '丙丁。戊己。']);
    expect(chunksOf('甲乙丙丁戊己庚', 'recursive', 3, 0).map(c => c.text)).toEqual(['甲乙丙', '丁戊己', '庚']);
  });
  it('keeps the heading beside the text, and cuts a long section further', () => {
    const c = chunksOf(document, 'heading', 24, 0); expect(c.map(v => v.heading)).toEqual(['時間', '借書', '借書']); expect(c.every(v => !v.text.includes('#'))).toBe(true);
  });
  it('loses nothing, whatever the settings: every character of the text is in a chunk, none is too long, and each stands where it says', () => {
    for (const s of chunkSettings(x)) {
      const chunks = chunksOf(document, s.way, s.size, s.overlap), covered = new Set(chunks.flatMap(c => Array.from({ length: c.to - c.from }, (_, i) => c.from + i)));
      const text = s.way === 'heading' ? document.replace(/^# .+$/gm, m => ' '.repeat(m.length)) : document;
      expect([...text].flatMap((ch, i) => ch.trim() && !covered.has(i) ? [i] : []), JSON.stringify(s)).toEqual([]);
      for (const c of chunks) { expect(c.text.length).toBeLessThanOrEqual(s.size); expect(document.slice(c.from, c.to)).toBe(c.text); }
      for (let i = 1; i < chunks.length; i++) { expect(chunks[i].from).toBeGreaterThan(chunks[i - 1].from); if (!s.overlap) expect(chunks[i].from).toBeGreaterThanOrEqual(chunks[i - 1].to); }
    }
  });
  it('says when the answer was cut in two: no chunk has it, however well one scores', () => {
    const cut = chunkSettings(x).map(s => chunkRun(x, 'sun', s)).filter(r => r.rank === undefined); expect(cut.length).toBeGreaterThan(0); for (const r of cut) { expect(r.found).toBe(false); expect(r.all[0].score).toBeGreaterThan(0.9); }
    const whole = chunkRun(x, 'sun', { way: 'heading', size: 24, overlap: 0 }); expect(whole).toMatchObject({ rank: 1, found: true }); expect(whole.sent).toBe(whole.all[0].chunk.text.length);
  });
  it('refuses what a lesson may not have', () => {
    expect(chunkProblems(x).filter(p => !/almost the same/.test(p))).toEqual([]);
    const bad = (over: Partial<ChunkExplorer>, re: RegExp) => expect(chunkProblems({ ...x, ...over }).join('\n')).toMatch(re);
    bad({ overlaps: [0, 5] }, /at most half/); bad({ size: 13 }, /sizes go up/); bad({ way: 'fixed', ways: ['heading'] }, /ways are/); bad({ document: '沒有標題' }, /begins with a heading/); bad({ document: '# 甲\n# 乙\n文字' }, /text under it/);
    bad({ questions: [{ ...x.questions[0], evidence: '週日開放到六點' }] }, /word for word/); bad({ questions: [{ ...x.questions[0], text: '你好' }] }, /no word of the list/); bad({ k: 30 }, /all of them are taken/);
  });
});
