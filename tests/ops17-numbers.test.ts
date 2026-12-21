import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { OPS17 } from '../src/content/curriculum/content/OPS17';
import { lessons } from '../src/content/curriculum';

/*
 * OPS17 AI 系統安全與法規遵循: tests/curriculum-code.test.ts runs the programs; here, that the text says what they print, and the
 * review's conditions: the law only in principles (no article numbers, amounts or dates of the EU's act), its sources, reach and
 * date of reading beside the notice that a professional still has to review it; a model file is listed and never loaded; two
 * customers never share a table of codes; and the chain of marks finds a change but prevents none.
 */
const text = JSON.stringify(OPS17), says = (...words: string[]) => { for (const w of words) expect(text, w).toContain(w); };
const out = (id: string) => OPS17.examples.find(e => e.id === `ops17-e-${id}`)!.output, code = (id: string) => OPS17.examples.find(e => e.id === `ops17-e-${id}`)!.code.Python!;
const section = (id: string) => JSON.stringify(OPS17.sections.find(s => s.id === `ops17-${id}`)!), exercise = (id: string) => OPS17.exercises.find(e => e.id === `ops17-x-${id}`)!;

describe('OPS17：課文說的就是程式印出來的', () => {
  it('金鑰：六個檔案裡有三個，是同一把，印出來的只有前四個字', () => {
    expect(out('scan').split('\n').filter(l => /: \d+ keys?$/.test(l)).map(l => l.split(':')[0])).toEqual(['app.py', 'app.log', 'prompt v6']); expect(out('scan')).toContain('notes.md: no keys'); expect(code('scan')).toContain(String.raw`(?<![0-9a-z])pcl-demo-([0-9a-z]{16})(?![0-9a-z])`); expect(/(?<![0-9a-z])pcl-demo-([0-9a-z]{16})(?![0-9a-z])/.test('金鑰pcl-demo-9f3k2m8q4x7w1z5c是舊的')).toBe(true); says('先讓這把金鑰失效，服務因此暫停也要做', '下面檢查六個檔案', '同一把金鑰出現在三個地方', '`notes.md` 裡的密碼沒有被找到', '只印出金鑰的前四個字');
    const keys = [...new Set(text.match(/pcl-demo-[0-9a-z]{16}/g))]; expect(keys.length).toBeGreaterThan(0); for (const k of keys) { expect(out('scan')).not.toContain(k); for (const c of [...exercise('scan').samples, ...exercise('scan').tests]) expect(c.output).not.toContain(k); }
    expect(text).not.toMatch(/sk-[A-Za-z0-9]{8}|AKIA[0-9A-Z]{12}|gh[pousr]_[A-Za-z0-9]{20}|hf_[A-Za-z0-9]{20}|AIza/);
  });
  it('代號：兩位客人都有 [PARCEL1]，換回來是不同的包裹；沒有的代號就停；姓名沒有遮到', () => {
    const l = out('mask').split('\n'); expect(l[0]).toContain('Ana Lin'); expect(l[0]).not.toMatch(/TW\d|09\d\d/); expect(l[1]).not.toMatch(/TW\d|@/); expect([l[2], l[3]].map(x => /TW\d{8}/.exec(x)![0])).toEqual(['TW12345678', 'TW87654321']); expect(l[4]).toBe('to Ben: stop, ask a person: [PHONE2] is not in this chat');
    says('注意後面三行', '每一段對話要有自己的對照表', '換成代號，不是匿名', '`Ana Lin` 還是送出去了', '`+886 912 345 678`，就沒有被換掉', '它就會換成 Ana 的電話，送給 Ben'); expect('+886 912 345 678').not.toMatch(/09\d{2}[- ]?\d{3}[- ]?\d{3}/); expect(out('mask')).not.toContain('mail.example');
  });
  it('保存：只清資料庫會留下 3 份；c01 有三份、c02 還在處理', () => {
    expect(out('keep')).toContain('c01: delete from database, search cache, test questions'); expect(out('keep')).toContain('c02: keep, the case is still open'); expect(out('keep')).toContain('3 copies stay behind'); says('c01 有三份', 'c01 會留下 2 份，c03 在供應商那裡還有 1 份，一共 3 份', '今天是 12 月 17 日', '30 天是本課設定的期限，不是法規的數字');
    expect(Math.round((Date.UTC(2026, 11, 17) - Date.UTC(2026, 10, 10)) / 864e5)).toBeGreaterThan(30);
  });
  it('模型檔：位元組是固定的，只列出不載入；第一個是核准的那一個，第二個差一個正負號', () => {
    const files = [...code('weights').matchAll(/"(\w+\/[\w.-]+\.pkl)":\s+((?:"[0-9a-f]+"\s*)+)/g)].map(m => [m[1], Buffer.from(m[2].replace(/[^0-9a-f]/g, ''), 'hex')] as const); expect(files.map(f => f[0])).toEqual(['ours/intent-v3.pkl', 'mirror/intent-v3.pkl', 'chat/intent-v3-fast.pkl']);
    const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex').slice(0, 16); expect(code('weights')).toContain(`"intent-v3.pkl": "${sha(files[0][1])}"`); expect(sha(files[1][1])).not.toBe(sha(files[0][1]));
    const a = files[0][1], b = files[1][1], differ = [...a].flatMap((x, i) => x === b[i] ? [] : [x ^ b[i]]); expect(a.length).toBe(b.length); expect(differ).toEqual([0x80]); expect(files[2][1].toString('latin1')).toContain('c__builtin__\nprint\n');
    for (const e of OPS17.examples) expect(e.code.Python, e.id).not.toMatch(/import pickle\b|pickle\.loads?|\beval\(|\bexec\(|os\.system|subprocess/); expect(out('weights').split('\n').map(l => l.split(': ')[1].split(',')[0])).toEqual(['load it', 'refuse', 'refuse']); says('整個過程都沒有載入它', '有一個數字的正負號變了', '只會呼叫 `print`');
  });
  it('稽核：改一筆找得到第 2 筆；整份重寫與少了最後一筆，要靠另外保存的指紋；不說不可竄改', () => {
    expect(out('audit').split('\n').map(l => l.split(': ')[1])).toEqual(['ok', 'ok', 'row 2 does not fit', 'every row fits, but this is not the log we kept', 'rows are missing']); says('檢查時第 2 筆就接不起來', '被改的也可能是前一筆', '抄完之後才寫的紀錄', '後面的指紋全部重算一次', '指紋不能阻止別人修改', '寫紀錄的人改不到的地方'); expect(text).not.toContain('不可竄改');
  });
});

describe('OPS17：法規只談原則，並待專業人士審閱', () => {
  it('醒目的說明：還沒有審閱、不是法律意見、以官方公布為準、檢視日期；開頭與證據那一節都有', () => {
    const notice = OPS17.sections.find(s => s.id === 'ops17-evidence')!.blocks[0]; expect(notice.type === 'callout' && notice.tone).toBe('warning');
    for (const w of ['尚待合格的專業人士審閱', '還沒有經過具備資格的法律專業人士審閱', '不是法律意見', '以官方公布的條文為準', '內容檢視日期：2026-12-17；GDPR 為 2026-12-12（見 MIS16）']) expect(JSON.stringify(notice)).toContain(w); expect(OPS17.motivation).toContain('還沒有經過合格的專業人士審閱，不是法律意見');
    for (const w of ['全國法規資料庫', 'EUR-Lex', '歐盟執委會', '管到誰', '分階段適用，時程也修正過', '都有法定的條件與例外']) expect(section('evidence')).toContain(w); expect(text).not.toMatch(/已(經)?(經過)?審閱|審閱通過/);
  });
  it('用語中性：只說原則，寫明有例外或條件，不寫成確定的義務', () => {
    const [laws, proofs] = OPS17.sections.find(s => s.id === 'ops17-evidence')!.blocks.flatMap(b => b.type === 'table' ? [b] : []);
    expect(laws.head[1]).toBe('大致上管到誰'); expect(laws.rows).toHaveLength(4); for (const [law, , principle] of laws.rows) { expect(principle, law).toMatch(/^原則包括：/); expect(principle, law).not.toMatch(/必須|應該|要(讓|能|刪)/); if (!law.includes('基本法')) expect(principle, law).toMatch(/有(條件與)?例外$/); }
    expect(proofs.head[0]).toBe('客戶或法規常見的期待'); expect(proofs.rows.map(r => r[0]).filter(x => x.includes('通常需要'))).toHaveLength(2); expect(section('evidence')).toMatch(/適不適用，要由專業人士確認。.*大致上管到誰/);
    says('還沒有普遍接受、可靠的辦法');
  });
  it('沒有條號、罰款與歐盟 AI 法的日期；也不說這樣就合規', () => {
    expect(text).not.toMatch(/第\s*[\d一二三四五六七八九十]+\s*條|[Aa]rticle\s*\d|附件[一二三四]|罰款|罰鍰|歐元|萬元|百萬/); const prose = JSON.stringify([OPS17.motivation, OPS17.sections, OPS17.quiz]); expect(prose).not.toMatch(/2024\/1689|2026\/1744/); expect([...new Set(prose.match(/20\d\d[- 年/]*\d*[-月]?\d*/g))]).toEqual(['2026-12-17', '2026-12-12']);
    says('證據齊全，不等於符合規定', '不要寫「完全符合所有規定」', '不判斷合不合法'); for (const e of OPS17.exercises) for (const c of [...e.samples, ...e.tests]) expect(c.output).not.toMatch(/legal|compliant|lawful/i);
  });
  it('提到別課的內容都在已經有的課裡；測驗的答案平均分布，正解不是最長的一個', () => {
    for (const id of new Set(text.match(/\b(?:OPS|CICD|MIS|AIF)\d\d\b/g))) expect(lessons.some(l => l.lessonId === id), id).toBe(true); expect([0, 1, 2, 3].map(i => OPS17.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]);
    for (const q of OPS17.quiz) expect(Math.max(...q.options.filter((_, i) => i !== q.answer).map(o => o.length)), q.id).toBeGreaterThanOrEqual(q.options[q.answer].length); for (const e of OPS17.examples) expect(e.description, e.id).toMatch(/虛構/);
  });
});
