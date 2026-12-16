'use client';

import { useState } from 'react';
import type { Mask } from '@/lib/ml/attend';
import { blockSteps, NORM_EPS, type BlockStep, type Order, type StepKind } from '@/lib/ml/block';
import type { TransformerBlockExplorer } from '@/lib/ml/sequential';
import { MASK_LABEL, mostOf, options, Shares, vector } from './attention-parts';
import { Choose, ExplorerFrame } from './ml-parts';
import { factor, num, Table } from './net-parts';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.3): a Transformer block over a few tokens, a step a line:
 * what each gives, of which shape, and what it holds to learn. src/lib/ml/block.ts works out every number. The step
 * looked at is told in words, as is a masked place.
 */
const ORDER_LABEL: Record<Order, string> = { pre: '每一部分之前（pre-norm）', post: '加回輸入之後（post-norm）' };
const KIND_LABEL: Record<StepKind, string> = { norm: '正規化', attention: '自注意力', cross: '交叉注意力', feed: '前饋層', add: '加回輸入', logits: '輸出層', shares: 'softmax' };

export function TransformerBlockExplorerView({ explorer: x }: { explorer: TransformerBlockExplorer }) {
  const [sentence, setSentence] = useState(0), [order, setOrder] = useState<Order>(x.orders[0]), [mask, setMask] = useState<Mask>(x.masks[0]), [shortcut, setShortcut] = useState(true), [chosen, setChosen] = useState(''), [row, setRow] = useState(0);
  const { tokens, real } = x.sentences[sentence], names = tokens.map(t => t.label), at = Math.min(row, names.length - 1), steps = blockSteps(tokens.map(t => t.vector), x.block, { order, mask, real, shortcut });
  // A step is remembered as "the second norm", so that another order of the same steps keeps it.
  const key = (i: number) => `${steps[i].kind}-${steps.slice(0, i).filter(s => s.kind === steps[i].kind).length}`, found = steps.findIndex((_, i) => key(i) === chosen), now = found < 0 ? 0 : found;
  const restore = () => { setSentence(0); setOrder(x.orders[0]); setMask(x.masks[0]); setShortcut(true); setChosen(''); setRow(0); }, all = steps.reduce((s, b) => s + b.parameters, 0);
  return <ExplorerFrame kind="transformer-block" {...x} dataset={undefined} labels={{ steps: '逐步看' }} view="steps" setView={() => {}} restore={restore}>
    <div className={styles.controls}>
      {x.sentences.length > 1 && <Choose label="哪一句" value={String(sentence)} options={options(x.sentences.map(s => s.label))} set={v => setSentence(Number(v))}/>}
      {x.orders.length > 1 && <Choose label="正規化放在哪裡" value={order} options={x.orders.map(o => ({ id: o, label: ORDER_LABEL[o] }))} set={v => setOrder(v as Order)}/>}
      {x.masks.length > 1 && <Choose label="遮罩" value={mask} options={x.masks.map(m => ({ id: m, label: MASK_LABEL[m] }))} set={v => setMask(v as Mask)}/>}
      {x.cut && <Choose label="殘差連接" value={shortcut ? 'on' : 'off'} options={[{ id: 'on', label: '加回輸入' }, { id: 'off', label: '關掉' }]} set={v => setShortcut(v === 'on')}/>}
      <Choose label="從哪個位置看" value={String(at)} options={options(names.map((n, i) => `${i + 1}. ${n}`))} set={v => setRow(Number(v))}/></div>
    <ol className={styles.flow} aria-label="區塊的每一步">{steps.map((s, i) => <li key={key(i)}><button type="button" aria-pressed={i === now} onClick={() => setChosen(key(i))}>
      <span>{i + 1}. {KIND_LABEL[s.kind]}{s.kind === 'add' && !s.around && '（已關掉）'}{i === now && '（正在看）'}</span><small>{s.output.length} × {s.output[0].length}{s.parameters > 0 && `，${s.parameters} 個參數`}</small></button></li>)}</ol>
    <Step x={x} step={steps[now]} names={names} at={at} title={`第 ${now + 1} 步：${KIND_LABEL[steps[now].kind]}`}/>
    <p className={styles.note}>全部 {all} 個參數。權重是寫好的示範，沒有訓練過；偏差都設成 0，但照樣算進參數量{x.words && '（輸出層沒有偏差）'}。</p>
  </ExplorerFrame>;
}

function Step({ x, step: s, names, at, title }: { x: TransformerBlockExplorer; step: BlockStep; names: readonly string[]; at: number; title: string }) {
  const label = (i: number) => `${i + 1}. ${names[i]}${i === at ? ' ●' : ''}`, who = names[at], [from, to] = [s.input[at], s.output[at]];
  const say = (children: React.ReactNode) => <p className={styles.note} role="status" aria-live="polite">{children}</p>;
  switch (s.kind) {
    case 'norm': {
      const facts = s.input.map(r => { const mean = r.reduce((a, b) => a + b, 0) / r.length; return { mean, spread: Math.sqrt(r.reduce((a, v) => a + (v - mean) * (v - mean), 0) / r.length + NORM_EPS) }; }), { mean, spread } = facts[at];
      return <><Table name={title} caption={`${title}（每個位置只看自己的幾個數字）`} head={['位置', '輸入', '平均', '離散程度', '輸出']} rows={s.input.map((r, i) => [label(i), vector(r), num(facts[i].mean), num(facts[i].spread), vector(s.output[i])])}/>
        {say(<>「{who}」的第 1 個數：({num(from[0])} − {factor(mean)}) ÷ {num(spread)} = <strong>{num(to[0])}</strong>。其他位置是什麼都不影響它。</>)}</>;
    }
    case 'attention': case 'cross': {
      const heads = s.heads!, seen = s.kind === 'cross' ? x.memory! : names;
      return <><div className={styles.panes}>{heads.map((h, i) => <Shares key={i} name={`第 ${i + 1} 個頭的權重`} caption={`${title}，第 ${i + 1} 個頭${s.kind === 'cross' ? '（看編碼器的輸出）' : ''}`} names={names} seen={seen} looks={h.looks} at={at}/>)}</div>
        <Table name={`${title}的輸出`} head={['位置', ...heads.map((_, i) => `第 ${i + 1} 個頭`), '接起來再乘輸出矩陣']} rows={names.map((_, i) => [label(i), ...heads.map(h => vector(h.looks[i].output)), vector(s.output[i])])}/>
        {say(<>{heads.map((h, i) => { const { top, most } = mostOf(h.looks[at], seen); return `第 ${i + 1} 個頭裡，「${who}」${most}，權重 ${num(top)}。`; }).join('')}這一步的輸出是 <strong>{vector(to)}</strong>。</>)}</>;
    }
    case 'feed': return <><Table name={title} caption={`${title}（每個位置各自算，用同一組權重）`} head={['位置', '輸入', '中間層（relu 之後）', '輸出']} rows={s.input.map((r, i) => [label(i), vector(r), vector(s.hidden![i]), vector(s.output[i])])}/>
      {say(<>「{who}」先變成 {s.hidden![at].length} 個數字 {vector(s.hidden![at])}，再變回 {to.length} 個：<strong>{vector(to)}</strong>。</>)}</>;
    case 'add': return <><Table name={title} head={['位置', '繞過來的輸入', '這一部分算出的', '相加']} rows={s.input.map((r, i) => [label(i), s.around ? vector(s.around[i]) : '沒有加', vector(r), vector(s.output[i])])}/>
      {say(s.around ? <>「{who}」：{vector(s.around[at])} 加上 {vector(from)} 是 <strong>{vector(to)}</strong>。</> : <>殘差連接關掉了，「{who}」只剩這一部分算出的 <strong>{vector(to)}</strong>，原本的輸入沒有留下來。</>)}</>;
    case 'logits': return <><Table name={title} caption={`${title}：每個位置給每個詞一個分數`} head={['位置', ...x.words!]} rows={s.output.map((r, i) => [label(i), ...r.map(num)])}/>
      {say(<>「{who}」給 {to.length} 個詞的分數是 <strong>{vector(to)}</strong>。分數可以是負的，加起來也不是 1。</>)}</>;
    case 'shares': return <><Table name={title} caption={`${title}：每個位置猜${x.covered ? '被蓋住的詞' : '下一個詞'}的機率，每列加起來是 1`} head={['位置', ...x.words!]} rows={s.output.map((r, i) => [label(i), ...r.map(num)])}/>
      {say(<>{x.covered ? <>從「{who}」的位置看，最可能是</> : <>看到「{who}」為止，下一個詞最可能是</>}<strong>「{x.words![to.indexOf(Math.max(...to))]}」</strong>，機率 {num(Math.max(...to))}。</>)}</>;
  }
}
