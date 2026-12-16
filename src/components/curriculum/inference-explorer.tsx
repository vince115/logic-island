'use client';

import { useMemo, useState } from 'react';
import { Dices, RotateCcw } from 'lucide-react';
import { bestLength, cacheRun, draftRun, gain, positionBytes, slotsRun, WAYS, wordsARound, type CacheExplorer, type Cell, type DraftExplorer, type InferenceExplorer, type SlotsExplorer, type SpeedExplorer, type Way } from '@/lib/llm/inference';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-L (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 L): the cache, the places of a batch, a draft being checked, and what a draft is worth. The engine is
 * src/lib/llm/inference.ts. Every state is written in words; colour only repeats it.
 */
const percent = (v: number) => `${(v * 100).toFixed(0)}%`, Reset = ({ go }: { go: () => void }) => <button type="button" onClick={go}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>;
const Head = ({ x, note }: { x: InferenceExplorer; note: string }) => <><h3>{x.title}</h3><p className={base.muted}><Rich text={x.description}/></p><p className={styles.illustrative}>{note}</p></>;

const stepName = (i: number) => i ? `第 ${i} 步` : '讀提示';
function CacheView({ explorer }: { explorer: CacheExplorer }) {
  const [cached, setCached] = useState(explorer.cached), [at, setAt] = useState(0), runs = useMemo(() => ({ on: cacheRun(explorer, true), off: cacheRun(explorer, false) }), [explorer]), run = cached ? runs.on : runs.off, now = run.steps[at];
  const read = [...explorer.prompt, ...explorer.answer].slice(0, now.computed + now.reused), bytes = positionBytes(explorer.model), { layers, heads, size } = explorer.model;
  return <div className={base.example} data-llm-explorer="cache">
    <Head x={explorer} note="提示和回答由課程撰寫。旁邊真的算了兩層很小的注意力，權重是固定種子的亂數，沒有訓練過，只用來確認有沒有快取，算出來的數字都一樣。"/>
    <Choice name="快取" all={[{ value: 1, label: '有快取' }, { value: 0, label: '沒有快取' }]} value={cached ? 1 : 0} set={v => setCached(v === 1)}/>
    <Choice name="看哪一步" all={run.steps.map(s => ({ value: s.step, label: stepName(s.step) }))} value={at} set={setAt}/>
    <div className={base.vizControls}><Reset go={() => { setCached(explorer.cached); setAt(0); }}/></div>
    <div className={styles.note} aria-live="polite">
      <p>{stepName(at)}：算 {now.computed} 個位置，從快取拿 {now.reused} 個，寫出「{now.writes}」。</p>
      <p>寫完整個回答，有快取一共算 {runs.on.total} 個位置，沒有快取要算 {runs.off.total} 個。</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="這一步讀了什麼">
      <table className={`${styles.table} ${styles.phrases}`}><caption>{stepName(at)}：這一步讀了什麼</caption>
        <thead><tr><th scope="col">位置</th><th scope="col">文字</th><th scope="col">怎麼來的</th></tr></thead>
        <tbody>{read.map((word, i) => <tr key={i} data-near={i >= now.reused || undefined}><th scope="row">{i + 1}</th><td>{word}</td><td>{i >= now.reused ? '這一步算' : '從快取拿'}</td></tr>)}</tbody>
      </table>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一步">
      <table className={`${styles.table} ${styles.phrases}`}><caption>每一步，{cached ? '有快取' : '沒有快取'}</caption>
        <thead><tr><th scope="col">步驟</th><th scope="col">算幾個</th><th scope="col">從快取拿</th><th scope="col">快取裡有</th><th scope="col">寫出</th></tr></thead>
        <tbody>{run.steps.map(s => <tr key={s.step} data-near={s.step === at || undefined}><th scope="row">{stepName(s.step)}</th><td>{s.computed}</td><td>{s.reused}</td><td>{s.stored}</td><td>{s.writes}</td></tr>)}</tbody>
      </table>
    </div>
    <p className={base.muted}>這一步最後一個位置算出的數字：{now.last.map(v => v.toFixed(3)).join('、')}。切換快取，這些數字不會變。</p>
    <p className={base.muted}>換成 {layers} 層、{heads} 個頭、每個頭 {size} 的模型，用 16 bit 存，一個位置的快取是 {bytes.toLocaleString('en-US')} 位元組。</p>
  </div>;
}

const WAY: Readonly<Record<Way, string>> = { static: '靜態批次', continuous: '連續批次' };
function SlotsView({ explorer }: { explorer: SlotsExplorer }) {
  const [way, setWay] = useState<Way>(explorer.way), runs = useMemo(() => ({ static: slotsRun(explorer, 'static'), continuous: slotsRun(explorer, 'continuous') }), [explorer]), run = runs[way], name = (id?: string) => explorer.requests.find(r => r.id === id)?.label;
  const said = (c: Cell) => c.state === 'empty' ? '空著' : c.state === 'held' ? `${name(c.request)} 占著` : `${name(c.request)} 寫`;
  return <div className={base.example} data-llm-explorer="slots">
    <Head x={explorer} note={`簡化的排程：一步替每個請求寫 1 個 token，同時最多 ${explorer.slots} 個。沒有算讀提示的時間，也沒有算人多時一步會變慢。`}/>
    <Choice name="排程" all={WAYS.map(w => ({ value: w, label: WAY[w] }))} value={way} set={setWay}/>
    <div className={base.vizControls}><Reset go={() => setWay(explorer.way)}/></div>
    <div className={styles.note} aria-live="polite">
      <p>{WAY[way]}：{run.steps} 步全部寫完，有 {run.unused} 格沒有用到。</p>
      <p>{way === 'static' ? '整批都寫完，才讓下一批進來。' : '有人寫完，下一步就讓等待的人進來。'}</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一步誰在寫">
      <table className={`${styles.table} ${styles.phrases}`}><caption>{WAY[way]}：每一步誰在寫</caption>
        <thead><tr><th scope="col">步</th>{run.rows[0].map((_, i) => <th key={i} scope="col">位子 {i + 1}</th>)}</tr></thead>
        <tbody>{run.rows.map((row, i) => <tr key={i}><th scope="row">{i + 1}</th>{row.map((c, j) => <td key={j} data-state={c.state}>{said(c)}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <p className={base.muted}>{way === 'static' ? '「占著」是已經寫完，還要等同一批的人。' : '沒有「占著」的格子：寫完就讓出位子。'}</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每個請求何時寫完">
      <table className={`${styles.table} ${styles.phrases}`}><caption>每個請求何時寫完（第幾步）</caption>
        <thead><tr><th scope="col">請求</th><th scope="col">到達</th><th scope="col">要寫</th>{WAYS.map(w => <th key={w} scope="col">{WAY[w]}</th>)}</tr></thead>
        <tbody>{explorer.requests.map(r => <tr key={r.id}><th scope="row">{r.label}</th><td>{r.arrive}</td><td>{r.length} 個</td>{WAYS.map(w => <td key={w}>{runs[w].finish[r.id]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </div>;
}

function DraftView({ explorer }: { explorer: DraftExplorer }) {
  const [length, setLength] = useState(explorer.length), [seed, setSeed] = useState(explorer.seed), [at, setAt] = useState(0), run = useMemo(() => draftRun(explorer, length, seed), [explorer, length, seed]), round = run.rounds[at], word = (i: number) => explorer.words[i], kept = round.checks.filter(c => c.kept).length;
  return <div className={base.example} data-llm-explorer="draft">
    <Head x={explorer} note="兩個模型的機率都由課程指定，只看前一個詞就決定下一個。抽籤的亂數來自固定的種子。"/>
    <Choice name="小模型先寫幾個" all={explorer.lengths.map(v => ({ value: v, label: `${v} 個` }))} value={length} set={setLength}/>
    <Choice name="看哪一輪" all={run.rounds.map((_, i) => ({ value: i, label: `第 ${i + 1} 輪` }))} value={at} set={setAt}/>
    <div className={base.vizControls}><button type="button" onClick={() => setSeed(s => s + 1)}><Dices size={14} aria-hidden/>換一組亂數</button><Reset go={() => { setLength(explorer.length); setSeed(explorer.seed); setAt(0); }}/></div>
    <div className={styles.note} aria-live="polite">
      <p>第 {at + 1} 輪，接在「{word(round.checks[0].after)}」後面。小模型寫了：{round.drafted.map(word).join('、')}。留下 {kept} 個，大模型{round.refused ? '改寫' : '再加'}「{word(round.extra)}」，所以這一輪得到 {round.written.length} 個。</p>
      <p>{run.rounds.length} 輪一共寫出 {run.written} 個詞，大模型跑了 {run.rounds.length} 次。</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="大模型逐個檢查">
      <table className={`${styles.table} ${styles.phrases}`}><caption>第 {at + 1} 輪：大模型逐個檢查</caption>
        <thead><tr><th scope="col">詞</th><th scope="col">p</th><th scope="col">q</th><th scope="col">留下的機率</th><th scope="col">抽到</th><th scope="col">結果</th></tr></thead>
        <tbody>{round.drafted.map((w, i) => { const c = round.checks[i]; return <tr key={i} data-near={c && !c.kept || undefined}><th scope="row">{word(w)}</th>{c ? <><td>{c.p.toFixed(2)}</td><td>{c.q.toFixed(2)}</td><td>{c.chance.toFixed(2)}</td><td>{c.u.toFixed(2)}</td><td>{c.kept ? '留下' : '拒絕'}</td></> : <><td>—</td><td>—</td><td>—</td><td>—</td><td>不檢查</td></>}</tr>; })}</tbody>
      </table>
    </div>
    <p className={styles.field}>全部寫出來的詞</p>
    <p>{[word(explorer.start), ...run.rounds.flatMap(r => r.written.map(word))].join(' ')}</p>
    <p className={base.muted}>p 是大模型給這個詞的機率，q 是小模型的。留下的機率是 p ÷ q，最多是 1。抽到的數字比它小，就留下；前面有詞被拒絕，後面就不檢查。</p>
  </div>;
}

function SpeedView({ explorer }: { explorer: SpeedExplorer }) {
  const [keep, setKeep] = useState(explorer.keep), [cost, setCost] = useState(explorer.cost), best = bestLength(explorer, keep, cost), two = (v: number) => v.toFixed(2);
  return <div className={base.example} data-llm-explorer="speed">
    <Head x={explorer} note="這是公式算出來的，不是實際測量。假設每個草稿詞留下的機率都相同而且互不影響，也忽略大模型一次檢查好幾個詞多花的時間。"/>
    <Choice name="每個詞留下的機率" all={explorer.keeps.map(v => ({ value: v, label: percent(v) }))} value={keep} set={setKeep}/>
    <Choice name="小模型跑一次的成本（大模型是 1）" all={explorer.costs.map(v => ({ value: v, label: `${v}` }))} value={cost} set={setCost}/>
    <div className={base.vizControls}><Reset go={() => { setKeep(explorer.keep); setCost(explorer.cost); }}/></div>
    <div className={styles.note} aria-live="polite">
      <p>{best ? `先寫 ${best} 個最划算：平均一輪得到 ${two(wordsARound(keep, best))} 個詞，是只用大模型的 ${two(gain(keep, cost, best))} 倍。` : '不用草稿最划算：小模型花的時間比省下的還多。'}</p>
      <p>先寫 {explorer.most} 個，是 {two(gain(keep, cost, explorer.most))} 倍{gain(keep, cost, explorer.most) < 1 ? '，比不用草稿還慢' : ''}。</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="草稿寫幾個">
      <table className={`${styles.table} ${styles.phrases}`}><caption>草稿寫幾個，值不值得</caption>
        <thead><tr><th scope="col">先寫幾個</th><th scope="col">一輪得到</th><th scope="col">一輪的成本</th><th scope="col">是原本的幾倍</th></tr></thead>
        <tbody>{Array.from({ length: explorer.most + 1 }, (_, g) => <tr key={g} data-near={g === best || undefined}><th scope="row">{g || '0（不用草稿）'}</th><td>{two(wordsARound(keep, g))}</td><td>{two(1 + g * cost)}</td><td>{two(gain(keep, cost, g))}{g === best && '（最高）'}</td></tr>)}</tbody>
      </table>
    </div>
  </div>;
}

export function InferenceExplorerView({ explorer }: { explorer: InferenceExplorer }) {
  return <LoadingGate>{explorer.view === 'cache' ? <CacheView explorer={explorer}/> : explorer.view === 'slots' ? <SlotsView explorer={explorer}/> : explorer.view === 'draft' ? <DraftView explorer={explorer}/> : <SpeedView explorer={explorer}/>}</LoadingGate>;
}
