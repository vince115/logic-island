'use client';

import { useId, useMemo, useState } from 'react';
import { bayesProblems, fitBayes, MAX_TEXT, priorOf, readPart, readText, scoreBayes, SMOOTHINGS, wordProbability, type Bayes, type BayesSpec } from '@/lib/ml/bayes';
import { shownNumber, shownSmall } from '@/lib/ml/chart';
import type { MlDataset } from '@/lib/ml/data';
import type { BayesExplorer, BayesView } from '@/lib/ml/lesson';
import { PARTS } from '@/lib/ml/prep';
import { exp } from '@/lib/ml/strict';
import { Choose, ExplorerFrame, PART_LABEL, percent, Seed, shares } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML3a (ME2, docs/curriculum/ML3A_CLASSIFICATION_EXPLORER.md): the naive Bayes explorer. The words of the training
 * texts in each class, one text classified word by word, and the texts of the test set. Everything is computed here
 * from the lesson's texts (src/lib/ml/bayes.ts); what a learner types stays on the page.
 */
const VIEW_LABEL: Record<BayesView, string> = { table: '資料表', words: '每個詞的機率', message: '分類一則訊息', score: '測試分類器' };
const UNFIT = '這組設定訓練不出分類器：訓練集裡少了某一類的訊息。請換一個種子，或切出少一點測試集。';

interface ViewProps { explorer: BayesExplorer; dataset: MlDataset; spec: BayesSpec; change: (patch: Partial<BayesSpec>) => void }
export function BayesExplorerView({ explorer, dataset }: { explorer: BayesExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<BayesView>(explorer.views[0]), [spec, setSpec] = useState(explorer.bayes);
  const props: ViewProps = { explorer, dataset, spec, change: patch => setSpec(old => ({ ...old, ...patch })) };
  const bayes = useMemo(() => bayesProblems(dataset, spec).length ? undefined : fitBayes(dataset, spec), [dataset, spec]);
  return <ExplorerFrame kind="bayes" {...explorer} dataset={dataset} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setSpec(explorer.bayes)}>
    <Settings {...props} split={view !== 'message'}/>
    {!bayes ? <p className={styles.note} role="status">{UNFIT}</p> : view === 'words' ? <WordsView bayes={bayes}/> : view === 'message' ? <MessageView explorer={explorer} bayes={bayes}/> : <ScoreView dataset={dataset} bayes={bayes}/>}
  </ExplorerFrame>;
}
function Settings({ explorer, spec, change, split }: ViewProps & { split: boolean }) {
  return <div className={styles.controls}>
    <Choose label="平滑：每個詞多算幾次" value={String(spec.smoothing)} options={[...new Set([...SMOOTHINGS, spec.smoothing])].sort((a, b) => a - b).map(a => ({ id: String(a), label: a === 0 ? '0（不平滑）' : a === 1 ? '1（拉普拉斯平滑）' : String(a) }))} set={v => change({ smoothing: Number(v) })}/>
    {split && <>
      <Choose label="測試集的比例" value={String(spec.split.test)} options={shares([0.1, 0.2, 0.3, 0.4], explorer.bayes.split.test)} set={v => change({ split: { ...spec.split, test: Number(v) } })}/>
      <Seed seed={spec.split.seed} set={seed => change({ split: { ...spec.split, seed } })}/>
    </>}
  </div>;
}

// ---- every word -----------------------------------------------------------------------------------------------------
const FIRST_WORDS = 12;
function WordsView({ bayes }: { bayes: Bayes }) {
  const [order, setOrder] = useState(''), [all, setAll] = useState(false), { classes } = bayes, k = classes.indexOf(order);
  // How far a word leans to class k: its probability there next to its largest elsewhere; unsmoothed, a word only k has leans most.
  const words = useMemo(() => {
    const total = (w: string) => bayes.counts.get(w)!.reduce((s, n) => s + n, 0), lean = (w: string) => wordProbability(bayes, w, k)! / classes.reduce((a, _, j) => j === k ? a : Math.max(a, wordProbability(bayes, w, j)!), 0);
    const key = k < 0 ? total : lean;
    return bayes.vocabulary.map(w => ({ w, at: key(w), n: total(w) })).sort((a, b) => a.at === b.at ? b.n - a.n : b.at - a.at).map(x => x.w);
  }, [bayes, classes, k]);
  const shown = all ? words : words.slice(0, FIRST_WORDS);
  return <>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一類的訊息"><table className={styles.table}><caption>訓練集裡的每一類</caption>
      <thead><tr>{['類別', '訊息數', '先驗機率', '總詞數（重複的也算）'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{classes.map((name, j) => <tr key={name}><th scope="row">{name}</th><td data-number>{bayes.texts[j]}</td><td data-number>{percent(priorOf(bayes, j))}</td><td data-number>{bayes.totals[j]}</td></tr>)}</tbody></table></div>
    <div className={styles.controls}><Choose label="排列方式" value={order} options={[{ id: '', label: '出現最多次的在前' }, ...classes.map(name => ({ id: name, label: `最像「${name}」的在前` }))]} set={setOrder}/></div>
    <div aria-live="polite"><div className={styles.tableWrap} data-tall={all || undefined} tabIndex={0} role="region" aria-label="每個詞的機率"><table className={styles.table}><caption>{all ? `全部 ${words.length} 個詞` : `前 ${shown.length} 個詞，共 ${words.length} 個`}</caption>
      <thead><tr><th scope="col">詞</th>{classes.map(name => <th key={name} scope="col">在「{name}」出現</th>)}{classes.map(name => <th key={name} scope="col">在「{name}」的機率</th>)}</tr></thead>
      <tbody>{shown.map(w => <tr key={w}><th scope="row">{w}</th>{bayes.counts.get(w)!.map((n, j) => <td key={j} data-number>{n}</td>)}{classes.map((name, j) => { const p = wordProbability(bayes, w, j)!; return <td key={name} data-number data-missing={p === 0 || undefined}>{shownSmall(p)}</td>; })}</tr>)}</tbody></table></div></div>
    {words.length > FIRST_WORDS && <div className={base.vizControls}><button type="button" onClick={() => setAll(!all)}>{all ? `只看前 ${FIRST_WORDS} 個詞` : `顯示全部 ${words.length} 個詞`}</button></div>}
    <p className={base.muted}>機率 ＝（出現次數 ＋ {shownNumber(bayes.spec.smoothing, 1)}）÷（這一類的總詞數 ＋ {shownNumber(bayes.spec.smoothing, 1)} × {words.length} 個不同的詞）。</p>
  </>;
}

// ---- one text -------------------------------------------------------------------------------------------------------
function MessageView({ explorer, bayes }: { explorer: BayesExplorer; bayes: Bayes }) {
  const id = useId(), list = explorer.messages!, [text, setText] = useState(list[0]), { classes } = bayes, seen = useMemo(() => readText(bayes, text), [bayes, text]);
  return <>
    <div className={styles.controls}>
      <Choose label="訊息的例子" value={list.includes(text) ? text : ''} options={[...list.includes(text) ? [] : [{ id: '', label: '（自己輸入的訊息）' }], ...list.map(m => ({ id: m, label: m }))]} set={m => { if (m) setText(m); }}/>
      <div className={styles.control}><label htmlFor={id}>訊息（詞和詞之間用空格隔開）</label><input id={id} value={text} maxLength={MAX_TEXT} autoComplete="off" onChange={e => setText(e.target.value)}/></div>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="這則訊息的計算"><table className={styles.table}><caption>先驗機率，乘上每一個詞的機率</caption>
      <thead><tr><th scope="col">要乘的項目</th>{classes.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
      <tbody>
        <tr><th scope="row">先驗機率</th>{classes.map((name, k) => <td key={name} data-number>{shownSmall(priorOf(bayes, k))}</td>)}</tr>
        {seen.words.map(w => <tr key={w.word}><th scope="row">{w.word}{w.times > 1 ? `（${w.times} 次）` : ''}</th>{w.probabilities.map((p, k) => <td key={k} data-number data-missing={p === 0 || undefined}>{shownSmall(p)}{w.times > 1 ? `，乘 ${w.times} 次` : ''}</td>)}</tr>)}
        <tr><th scope="row">全部相乘</th>{seen.scores.map((s, k) => <td key={k} data-number>{shownSmall(exp(s))}</td>)}</tr>
        <tr><th scope="row">相乘後取 ln（就是 ln 的總和）</th>{seen.scores.map((s, k) => <td key={k} data-number>{s === -Infinity ? '−∞' : shownNumber(s, 1)}</td>)}</tr>
        <tr><th scope="row">後驗機率</th>{classes.map((name, k) => <td key={name} data-number>{seen.posterior ? <strong>{percent(seen.posterior[k])}</strong> : '—'}</td>)}</tr>
      </tbody></table></div>
    <p className={styles.note} aria-live="polite">{!seen.posterior ? '每一類的乘積都是 0：有詞從來沒在那一類出現過，機率就整個變成 0，分不出來。把平滑調大於 0 再看一次。'
      : seen.said === undefined ? '各類一樣高，分不出來。' : <>分類器說是<strong>{classes[seen.said]}</strong>，機率 {percent(seen.posterior[seen.said])}。</>}
      {!seen.words.length && '訊息裡沒有訓練時看過的詞，所以只剩先驗機率。'}{seen.unknown.length > 0 && `訓練時沒看過的詞不列入計算：${seen.unknown.join('、')}。`}</p>
  </>;
}

// ---- the test set ---------------------------------------------------------------------------------------------------
function ScoreView({ dataset, bayes }: { dataset: MlDataset; bayes: Bayes }) {
  const { classes } = bayes, list = useMemo(() => readPart(dataset, bayes, 'test'), [dataset, bayes]);
  return <>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="分類器的分數"><table className={styles.table}><caption>分類器的分數</caption>
      <thead><tr>{['資料', '答對', '準確率'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{PARTS.filter(p => bayes.split[p].length).map(p => { const s = scoreBayes(dataset, bayes, p); return <tr key={p}><th scope="row">{PART_LABEL[p]}</th><td data-number>{s.correct}／{s.n}</td><td data-number>{percent(s.accuracy)}</td></tr>; })}</tbody></table></div></div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="測試集的訊息"><table className={styles.table}><caption>測試集的 {list.length} 則訊息</caption>
      <thead><tr>{['列', '訊息', '真正的類別', '分類器說', '把握', '結果'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{list.map(r => { const { said, posterior } = r.reading; return <tr key={r.row}><th scope="row">{r.row + 1}</th><td className={styles.wide}>{r.text}</td><td>{classes[r.y]}</td><td>{said === undefined ? '分不出來' : classes[said]}</td><td data-number>{said === undefined || !posterior ? '—' : percent(posterior[said])}</td><td data-missing={said !== r.y || undefined}>{said === r.y ? '✓ 對' : '✗ 錯'}</td></tr>; })}</tbody></table></div>
  </>;
}
