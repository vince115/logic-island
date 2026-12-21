'use client';

import { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { bitsEach, FLOATS, FORMATS, gridRun, modelGb, packingOf, storedAs, topOf, weightsOf, WEIGHTS, WHOLE, type Format, type FormatExplorer, type GridExplorer, type QuantizeExplorer } from '@/lib/llm/quantize';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-M (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 M): what a format keeps of a number, and 64 weights on a grid. The engine is src/lib/llm/quantize.ts.
 * The drawing repeats what the note and the tables say.
 */
const Reset = ({ go }: { go: () => void }) => <button type="button" onClick={go}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>;
const Head = ({ x, note }: { x: QuantizeExplorer; note: string }) => <><h3>{x.title}</h3><p className={base.muted}><Rich text={x.description}/></p><p className={styles.illustrative}>{note}</p></>;
/** So many digits that count; whole numbers with a comma in the thousands. */
const show = (v: number, digits = 6) => { const n = Number(v.toPrecision(digits)); return Number.isInteger(n) ? n.toLocaleString('en-US') : `${n}`; };
const NAME: Readonly<Record<Format, string>> = { fp16: 'FP16', bf16: 'BF16', int8: 'INT8', int4: 'INT4' };
const parts = (f: Format) => f === 'fp16' || f === 'bf16' ? `1 個正負號、${FLOATS[f].exponent} 個指數、${FLOATS[f].fraction} 個小數` : `整數 −${topOf(WHOLE[f])} 到 ${topOf(WHOLE[f])}，另外共用一個係數`;
const TOO_LARGE = '存不下';

function FormatView({ explorer }: { explorer: FormatExplorer }) {
  const [number, setNumber] = useState(explorer.number), [format, setFormat] = useState<Format>(explorer.format), now = storedAs(explorer, number, format);
  const told = now.value === undefined ? `${show(number)} 太大，${NAME[format]} 存不下。` : `${show(number)} 用 ${NAME[format]} 存，變成 ${show(now.value)}，${now.off ? `差 ${show(now.off!, 3)}` : '沒有誤差'}。`;
  return <div className={base.example} data-llm-explorer="format">
    <Head x={explorer} note="存成的數字由頁面照各格式的規則算出，取最接近的值，剛好在中間時取偶數。"/>
    <Choice name="看哪個數字" all={explorer.numbers.map(n => ({ value: n, label: show(n) }))} value={number} set={setNumber}/>
    <Choice name="用哪個格式" all={FORMATS.map(f => ({ value: f, label: NAME[f] }))} value={format} set={setFormat}/>
    <div className={base.vizControls}><Reset go={() => { setNumber(explorer.number); setFormat(explorer.format); }}/></div>
    <div className={styles.note} aria-live="polite">
      <p>{told}</p>
      <p>{now.factor === undefined ? `${NAME[format]}：${parts(format)}。每個數字各自存。` : `這組數字裡最大的是 ${show(Math.max(...explorer.numbers.map(Math.abs)))}，除以 ${topOf(WHOLE[format as keyof typeof WHOLE])}，得到係數 ${show(now.factor, 4)}。${show(number)} 最接近 ${now.whole} 個係數。`}</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="四種格式">
      <table className={`${styles.table} ${styles.phrases}`}><caption>{show(number)} 在四種格式裡</caption>
        <thead><tr><th scope="col">格式</th><th scope="col">存成</th><th scope="col">差多少</th></tr></thead>
        <tbody>{FORMATS.map(f => { const s = storedAs(explorer, number, f); return <tr key={f} data-near={f === format || undefined}><th scope="row">{NAME[f]}</th><td>{s.value === undefined ? TOO_LARGE : show(s.value)}</td><td>{s.value === undefined ? '—' : show(s.off!, 3)}</td></tr>; })}</tbody>
      </table>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="這一組數字">
      <table className={`${styles.table} ${styles.phrases}`}><caption>這一組數字都用 {NAME[format]}</caption>
        <thead><tr><th scope="col">原本</th>{now.factor !== undefined && <th scope="col">整數</th>}<th scope="col">存成</th><th scope="col">差多少</th></tr></thead>
        <tbody>{explorer.numbers.map(n => { const s = storedAs(explorer, n, format); return <tr key={n} data-near={n === number || undefined}><th scope="row">{show(n)}</th>{now.factor !== undefined && <td>{s.whole}</td>}<td>{s.value === undefined ? TOO_LARGE : show(s.value)}</td><td>{s.value === undefined ? '—' : show(s.off!, 3)}</td></tr>; })}</tbody>
      </table>
    </div>
  </div>;
}

const ROW = 8, WIDE = 320, TALL = 56;
function GridView({ explorer }: { explorer: GridExplorer }) {
  const part0 = Math.floor(explorer.odd.at / ROW), [bits, setBits] = useState(explorer.bit), [group, setGroup] = useState(explorer.group), [odd, setOdd] = useState(explorer.withOdd), [part, setPart] = useState(part0), id = useId();
  const run = gridRun(explorer, bits, group, odd), all = explorer.bits.flatMap(b => [...explorer.groups].reverse().map(g => ({ bits: b, group: g, run: gridRun(explorer, b, g, odd) })));
  const reach = Math.max(...weightsOf(explorer, false).map(Math.abs)) * 1.05, from = part * ROW, mine = run.groups[Math.floor(from / group)], at = (v: number) => WIDE / 2 + v / reach * (WIDE / 2 - 6);
  const rows = Array.from({ length: ROW }, (_, i) => { const g = run.groups[Math.floor((from + i) / group)], k = from + i - g.from; return { at: from + i, weight: g.weights[k], whole: g.whole[k], stored: g.stored[k] }; });
  const inside = Math.min(topOf(bits), Math.floor(reach / mine.factor)), count = inside * 2 + 1, ticks = count <= 80 ? Array.from({ length: count }, (_, i) => (i - inside) * mine.factor) : [], split = group < ROW, packing = packingOf(bits, group);
  return <div className={base.example} data-llm-explorer="grid">
    <Head x={explorer} note={`${WEIGHTS} 個權重是固定種子的亂數，不是真正模型的權重。誤差真的算過；誤差多大會影響回答，這裡看不出來。`}/>
    <Choice name="幾 bit" all={explorer.bits.map(b => ({ value: b, label: `${b} bit` }))} value={bits} set={setBits}/>
    <Choice name="幾個一組" all={[...explorer.groups].reverse().map(g => ({ value: g, label: g === WEIGHTS ? `全部 ${g} 個` : `每 ${g} 個` }))} value={group} set={setGroup}/>
    <Choice name="特別大的權重" all={[{ value: 0, label: '沒有' }, { value: 1, label: '有一個' }]} value={odd ? 1 : 0} set={v => setOdd(v === 1)}/>
    <Choice name="看哪 8 個" all={Array.from({ length: WEIGHTS / ROW }, (_, i) => ({ value: i, label: `${i * ROW + 1}–${(i + 1) * ROW}` }))} value={part} set={setPart}/>
    <div className={base.vizControls}><Reset go={() => { setBits(explorer.bit); setGroup(explorer.group); setOdd(explorer.withOdd); setPart(part0); }}/></div>
    <div className={styles.note} aria-live="polite">
      <p>{odd ? `第 ${explorer.odd.at + 1} 個權重是 ${explorer.odd.value}。` : '沒有特別大的權重。'}其他 {WEIGHTS - 1} 個的平均誤差是 {run.off.toFixed(5)}，一共用到 {run.used} 種整數，有 {run.zeros} 個變成 0。</p>
      <p>第 {from + 1} 到 {from + ROW} 個{split ? `分在 ${ROW / group} 組，第一組` : '這一組'}的係數是 {show(mine.factor, 3)}，也就是兩格之間的距離。</p>
    </div>
    <svg className={styles.scatter} viewBox={`0 0 ${WIDE} ${TALL}`} role="img" aria-labelledby={`${id}-title`}>
      <title id={`${id}-title`}>{`第 ${from + 1} 到 ${from + ROW} 個權重和格子的位置；數值見下方表格`}</title>
      <line x1={6} y1={38} x2={WIDE - 6} y2={38} className={styles.edge}/>
      {ticks.map(v => <line key={v} x1={at(v)} y1={30} x2={at(v)} y2={46} className={styles.edge} data-walked/>)}
      {rows.filter(r => Math.abs(r.weight) <= reach).map(r => <circle key={r.at} cx={at(r.weight)} cy={18} r={4} className={styles.point}/>)}
    </svg>
    <p className={base.muted}>圓點是權重原本的位置，直線是能存的值，中間是 0。{ticks.length ? `這一段看得到 ${count} 個能存的值。` : '這裡的格子太密，沒有畫出來。'}{rows.some(r => Math.abs(r.weight) > reach) && '特別大的那一個在圖外面。'}{split && '直線是第一組的格子。'}</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="這 8 個權重">
      <table className={`${styles.table} ${styles.phrases}`}><caption>第 {from + 1} 到 {from + ROW} 個權重</caption>
        <thead><tr><th scope="col">第幾個</th><th scope="col">原本</th><th scope="col">整數</th><th scope="col">存成</th><th scope="col">差多少</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.at} data-near={odd && r.at === explorer.odd.at || undefined}><th scope="row">{r.at + 1}</th><td>{r.weight.toFixed(4)}</td><td>{r.whole}</td><td>{r.stored.toFixed(4)}</td><td>{Math.abs(r.stored - r.weight).toFixed(4)}</td></tr>)}</tbody>
      </table>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一種設定">
      <table className={`${styles.table} ${styles.phrases}`}><caption>每一種設定，{odd ? '有一個特別大的權重' : '沒有特別大的權重'}</caption>
        <thead><tr><th scope="col">設定</th><th scope="col">平均誤差</th><th scope="col">每個權重</th><th scope="col">整個模型</th></tr></thead>
        <tbody>{all.map(s => <tr key={`${s.bits} ${s.group}`} data-near={s.bits === bits && s.group === group || undefined}><th scope="row">{s.bits} bit，{s.group} 個一組</th><td>{s.run.off.toFixed(5)}</td><td>{show(bitsEach(packingOf(s.bits, s.group)), 4)} bit</td><td>{modelGb(explorer.params, packingOf(s.bits, s.group)).toFixed(2)} GB</td></tr>)}</tbody>
      </table>
    </div>
    <p className={base.muted}>「整個模型」是 {explorer.params / 1e8} 億個參數都照這個設定存。每一組另外存一個 16 bit 的係數，所以每個權重是 {show(bitsEach(packing), 4)} bit，不是 {bits} bit。1 GB 當作 10 億個位元組。</p>
  </div>;
}

export function QuantizeExplorerView({ explorer }: { explorer: QuantizeExplorer }) {
  return <LoadingGate>{explorer.view === 'format' ? <FormatView explorer={explorer}/> : <GridView explorer={explorer}/>}</LoadingGate>;
}
