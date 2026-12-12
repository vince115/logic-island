'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowDown, ArrowUp, Check, RotateCcw, X } from 'lucide-react';
import { cardName, cardText, checkCaseAnswer, chosenRules, classifyTotals, decisionBlanks, filledTable, matrixKey, parseOrder, ruleLabel, type CaseCheck, type CaseFailure } from '@/lib/case/check';
import { groupedText, portfolioTotals, scoreText } from '@/lib/case/portfolio';
import { qualityRuleById, qualityRuleText } from '@/lib/case/quality';
import { decisionTableById } from '@/lib/case/query';
import type { CaseAnswer, CaseExercise, CaseScenario } from '@/lib/case/types';
import { DecisionTableGrid } from './case-tables';
import { Rich } from './rich';
import base from './curriculum.module.css';
import activities from './db-activities.module.css';
import styles from './case-board.module.css';

/*
 * SA-0a: a case-analysis exercise (loaded lazily through case-lazy.tsx). Every control is a native select, input or
 * button with a name, so the exercise works from the keyboard alone and at phone width: classify picks a category per
 * item (no dragging), order moves an item with 上移／下移 buttons (focus stays on the moved item, its new place is
 * announced), a matrix is one labelled select per cell, row by row. 「檢查」 runs the same check as the validator
 * (src/lib/case/check.ts); the result is announced (role="status") and each failure names its rule. Nothing is saved.
 * MIS-2 (CA9): rules is a fieldset of native checkboxes, each named by its rule's label and described by its check.
 * MIS-4b (CA11): a portfolio lists its conditions, then one select per item (投資／不投資, like a classify row), and the
 * chosen items' cost and value totals beside the budget, updated as the learner chooses. A failure that names an item
 * marks its row; a row is never marked right on its own, since a portfolio passes or fails as a whole.
 */

type Kind<K extends CaseExercise['kind']> = CaseExercise & { kind: K };
const startOf = (e: CaseExercise): CaseAnswer => e.kind === 'order' ? { order: e.items.join(',') } : {};

function Feedback({ failures }: { failures: CaseFailure[] }) {
  return <>{failures.map(f => <p key={f.message} className={activities.feedback}>{f.message}</p>)}</>;
}

/** SA-1: a card's text with its source (the speaker of a transcript line) after it, as the scenario above shows it. */
function CardText({ s, id }: { s: CaseScenario; id: string }) {
  const source = s.cards?.find(c => c.id === id)?.source;
  return <><Rich text={cardText(s, id)}/>{source && <span className={base.muted}>（{source}）</span>}</>;
}

function Classify({ e, s, answer, set, failures, id }: { e: Kind<'classify'>; s: CaseScenario; answer: CaseAnswer; set: (k: string, v: string) => void; failures?: CaseFailure[]; id: string }) {
  const totals = e.limits ? classifyTotals(e, s, answer) : undefined;
  return <>
    {e.distinct && <p className={base.muted}>每個類別最多放一個項目。</p>}
    <ul className={activities.terms} aria-label="要分類的項目">{e.items.map(item => {
      const mine = failures?.filter(f => f.key === item) ?? [], name = cardName(s, item);
      return <li key={item}><fieldset className={activities.term} data-ok={failures ? !mine.length : undefined}>
        <legend><CardText s={s} id={item}/></legend>
        <div className={activities.row}>
          <label htmlFor={`${id}-${item}`}>類別</label>
          <select id={`${id}-${item}`} className={styles.select} aria-label={`「${name}」的類別`} value={answer[item] ?? ''} onChange={ev => set(item, ev.target.value)}>
            <option value="">請選擇</option>
            {e.categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
        <Feedback failures={mine}/>
      </fieldset></li>;
    })}</ul>
    {e.limits && totals && <table className={`${base.table} ${styles.totals}`}>
      <caption>各類別的「{e.limits.column}」合計（隨你的選擇更新）</caption>
      <thead><tr><th scope="col">類別</th><th scope="col">合計</th><th scope="col">限制</th></tr></thead>
      <tbody>{e.categories.map(c => <tr key={c.id}><th scope="row">{c.label}</th><td>{totals[c.id]}</td>
        <td>{[e.limits!.min?.[c.id] !== undefined ? `至少 ${e.limits!.min[c.id]}` : '', e.limits!.max?.[c.id] !== undefined ? `至多 ${e.limits!.max[c.id]}` : ''].filter(Boolean).join('、') || '—'}</td></tr>)}</tbody>
    </table>}
  </>;
}

function Portfolio({ e, s, answer, set, failures, id }: { e: Kind<'portfolio'>; s: CaseScenario; answer: CaseAnswer; set: (k: string, v: string) => void; failures?: CaseFailure[]; id: string }) {
  const totals = portfolioTotals(e, s, answer), name = (i: string) => cardName(s, i);
  const conditions = [
    `成本合計（「${e.cost}」）不超過預算 ${groupedText(totals.budget)}`,
    ...(e.mandatory ?? []).map(i => `「${name(i)}」必選`),
    ...(e.requires ?? []).map(([a, b]) => `選了「${name(a)}」就要一起選「${name(b)}」`),
    ...(e.excludes ?? []).map(([a, b]) => `「${name(a)}」和「${name(b)}」最多選一個`),
  ];
  return <>
    <p className={base.muted}>條件（價值是 {scoreText(e.value)}，符合條件的組合中價值合計越高越好）：</p>
    <ul className={activities.results}>{conditions.map(c => <li key={c}>{c}</li>)}</ul>
    <ul className={activities.terms} aria-label="候選項目">{e.items.map(item => {
      const mine = failures?.filter(f => f.key === item) ?? [];
      return <li key={item}><fieldset className={activities.term} data-ok={mine.length ? false : undefined}>
        <legend><CardText s={s} id={item}/></legend>
        <div className={activities.row}>
          <label htmlFor={`${id}-${item}`}>決定</label>
          <select id={`${id}-${item}`} className={styles.select} aria-label={`「${name(item)}」是否投資`} value={answer[item] === 'yes' ? 'yes' : ''} onChange={ev => set(item, ev.target.value)}>
            <option value="">不投資</option>
            <option value="yes">投資</option>
          </select>
        </div>
        <Feedback failures={mine}/>
      </fieldset></li>;
    })}</ul>
    <table className={`${base.table} ${styles.totals}`}>
      <caption>你目前選的組合（隨你的選擇更新）</caption>
      <tbody>
        <tr><th scope="row">成本合計</th><td>{groupedText(totals.cost)}{totals.over ? '（超過預算）' : ''}</td></tr>
        <tr><th scope="row">預算</th><td>{groupedText(totals.budget)}</td></tr>
        <tr><th scope="row">價值合計</th><td>{groupedText(totals.value)}</td></tr>
      </tbody>
    </table>
  </>;
}

function Order({ e, s, answer, setOrder, failures }: { e: Kind<'order'>; s: CaseScenario; answer: CaseAnswer; setOrder: (ids: string[]) => void; failures?: CaseFailure[] }) {
  const order = parseOrder(answer.order), buttons = useRef(new Map<string, HTMLButtonElement | null>()), pending = useRef<string | undefined>(undefined);
  const [said, setSaid] = useState('');
  // After a move (not after 重設), focus goes back to the moved item's button.
  useEffect(() => { if (pending.current) buttons.current.get(pending.current)?.focus(); pending.current = undefined; }, [answer.order]);
  const move = (i: number, d: -1 | 1) => {
    const next = [...order], at = i + d;
    [next[i], next[at]] = [next[at], next[i]];
    setOrder(next);
    // Focus stays on the moved item: on the same button, or the other one when this one is now disabled at an end.
    pending.current = `${order[i]}:${d < 0 ? (at === 0 ? 'down' : 'up') : (at === order.length - 1 ? 'up' : 'down')}`;
    setSaid(`「${cardName(s, order[i])}」現在是第 ${at + 1} 項（共 ${order.length} 項）。`);
  };
  return <>
    <ol className={styles.order} aria-label="目前的順序">{order.map((item, i) => {
      const name = cardName(s, item), mine = failures?.filter(f => f.key === item) ?? [];
      return <li key={item} className={styles.orderItem} data-ok={failures ? !mine.length : undefined}>
        <span className={styles.orderText}><span className={styles.position} aria-hidden>{i + 1}</span><CardText s={s} id={item}/></span>
        <span className={styles.orderButtons}>
          <button type="button" ref={el => { buttons.current.set(`${item}:up`, el); }} aria-label={`上移「${name}」`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} aria-hidden/>上移</button>
          <button type="button" ref={el => { buttons.current.set(`${item}:down`, el); }} aria-label={`下移「${name}」`} disabled={i === order.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} aria-hidden/>下移</button>
        </span>
        <Feedback failures={mine}/>
      </li>;
    })}</ol>
    <p className="visually-hidden" aria-live="polite">{said}</p>
    {e.items.length !== order.length && <p className={activities.feedback}>順序不完整，請按「重設」。</p>}
  </>;
}

function Matrix({ e, answer, set, failures }: { e: Kind<'matrix'>; answer: CaseAnswer; set: (k: string, v: string) => void; failures?: CaseFailure[] }) {
  return <>
    <p className={base.muted}>檢查的規則：</p>
    <ul className={activities.results}>{[...new Set(e.rules.map(r => r.label))].map(label => <li key={label}>{label}</li>)}</ul>
    {e.rows.map(r => {
      const mine = failures?.filter(f => f.key === r.id || f.key?.startsWith(`${r.id}|`)) ?? [];
      // FIX-ORDER: a row left blank is not marked as right while the matrix is not: it would say the row needs nothing.
      const unanswered = !!failures?.length && !mine.length && e.columns.every(c => !answer[matrixKey(r.id, c.id)]);
      return <fieldset key={r.id} className={`${activities.term} ${styles.matrixRow}`} data-ok={failures && !unanswered ? !mine.length : undefined}>
        <legend>{r.label}</legend>
        <div className={styles.cells}>{e.columns.map(c => <label key={c.id} className={styles.cell}><span>{c.label}</span>
          <select aria-label={`${r.label} × ${c.label}`} value={answer[matrixKey(r.id, c.id)] ?? ''} onChange={ev => set(matrixKey(r.id, c.id), ev.target.value)}>
            <option value="">（空白）</option>{e.values.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
          </select></label>)}</div>
        {unanswered && <p className={base.muted}>未作答</p>}
        <Feedback failures={mine}/>
      </fieldset>;
    })}
  </>;
}

function Decision({ e, s, answer, set, failures, id }: { e: Kind<'decision-table'>; s: CaseScenario; answer: CaseAnswer; set: (k: string, v: string) => void; failures?: CaseFailure[]; id: string }) {
  const t = decisionTableById(s, e.table), blanks = decisionBlanks(e, t);
  const open = new Set(blanks.filter(b => !answer[b.key]).map(b => b.key));
  return <>
    <DecisionTableGrid table={{ ...filledTable(e, t, answer), title: `${t.title}（你目前的表）` }} hidden={open}/>
    <ul className={activities.terms} aria-label="要補的格子">{[...new Set(blanks.map(b => b.rule))].map(rule => <li key={rule}><fieldset className={activities.term}>
      <legend>規則 {rule}</legend>
      {blanks.filter(b => b.rule === rule).map(b => <div key={b.key} className={activities.row}>
        <label htmlFor={`${id}-${b.key}`}>{b.condition ? `條件：${b.condition.label}` : `動作：${b.action!.label}`}</label>
        <select id={`${id}-${b.key}`} className={styles.select} aria-label={`規則 ${rule} 的${b.condition ? `條件：${b.condition.label}` : `動作：${b.action!.label}`}`} value={answer[b.key] ?? ''} onChange={ev => set(b.key, ev.target.value)}>
          <option value="">請選擇</option>
          {b.condition ? <>{b.condition.values.map(v => <option key={v} value={v}>{v}</option>)}<option value="-">－（不論是什麼）</option></>
            : <><option value="yes">✓ 執行</option><option value="no">不執行</option></>}
        </select>
        <Feedback failures={failures?.filter(f => f.key === b.key) ?? []}/>
      </div>)}
    </fieldset></li>)}</ul>
  </>;
}

function Rules({ e, s, answer, set, id }: { e: Kind<'rules'>; s: CaseScenario; answer: CaseAnswer; set: (k: string, v: string) => void; id: string }) {
  const chosen = chosenRules(e, answer).length;
  return <>
    <fieldset className={styles.radios}>
      <legend>從規則庫選出規則{e.max !== undefined ? `（最多 ${e.max} 條）` : ''}</legend>
      {e.bank.map(ruleId => {
        const r = qualityRuleById(s, ruleId);
        return <div key={ruleId} className={styles.rule}>
          <label><input type="checkbox" checked={answer[ruleId] === 'yes'} aria-describedby={`${id}-${ruleId}`} onChange={ev => set(ruleId, ev.target.checked ? 'yes' : '')}/>{r.label}</label>
          <span id={`${id}-${ruleId}`} className={base.muted}>{r.dimension}：{qualityRuleText(r, s)}</span>
        </div>;
      })}
    </fieldset>
    <p className={base.muted}>已選 {chosen} 條{e.max !== undefined ? `（最多 ${e.max} 條）` : ''}。檢查會比較你選的規則抓到的資料列，和有問題的資料列是否完全相同。</p>
  </>;
}

function Values({ e, answer, set, id }: { e: Kind<'number' | 'field' | 'table' | 'choice'>; answer: CaseAnswer; set: (k: string, v: string) => void; id: string }) {
  // A plain keyboard: a phone's number pad has no minus sign, and NPV, ROI and cumulative flows can be negative.
  const input = (key: string) => <input id={`${id}-${key}`} className={styles.input} value={answer[key] ?? ''} inputMode="text"
    spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={ev => set(key, ev.target.value)}/>;
  if (e.kind === 'choice') return <fieldset className={styles.radios}><legend>選擇答案</legend>
    {e.options.map((o, i) => <label key={o.value}><input type="radio" name={`${id}-choice`} checked={answer.choice === String(i)} onChange={() => set('choice', String(i))}/><Rich text={o.label}/></label>)}
  </fieldset>;
  if (e.kind === 'table') return <table className={base.table}>
    <thead><tr><th scope="col">要填的值</th><th scope="col">你的答案</th></tr></thead>
    <tbody>{e.blanks.map(b => <tr key={b.id}><th scope="row"><label htmlFor={`${id}-${b.id}`}><Rich text={b.label}/></label></th><td>{input(b.id)}</td></tr>)}</tbody>
  </table>;
  return <div className={activities.row}><label htmlFor={`${id}-value`}><Rich text={e.blank.label}/></label>{input('value')}</div>;
}

// The board is rendered on the server too (case-lazy.tsx). Until React hydrates it, a choice or a typed answer would be
// shown but not be React's state (「檢查」 would grade the starting answer) and 「檢查」 and 「重設」 would do nothing, so every
// control is in one disabled fieldset until then, with a note that says why (useHydrated: false on the server and during
// hydration, true afterwards; a board mounted without hydration, after a client-side navigation, is enabled at once).
const noSubscription = () => () => {};
const useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);

export function CaseExerciseBox({ exercise: e, scenario: s }: { exercise: CaseExercise; scenario: CaseScenario }) {
  const id = useId();
  const hydrated = useHydrated();
  const [answer, setAnswer] = useState<CaseAnswer>(() => startOf(e));
  const [result, setResult] = useState<CaseCheck>();
  const set = (k: string, v: string) => { setAnswer(a => ({ ...a, [k]: v })); setResult(undefined); };
  const failures = result?.failures;
  return <div className={activities.builder}>
    <fieldset className={styles.controls} disabled={!hydrated} aria-describedby={hydrated ? undefined : `${id}-loading`}>
      {e.kind === 'classify' ? <Classify e={e} s={s} answer={answer} set={set} failures={failures} id={id}/>
        : e.kind === 'order' ? <Order e={e} s={s} answer={answer} setOrder={ids => set('order', ids.join(','))} failures={failures}/>
        : e.kind === 'matrix' ? <Matrix e={e} answer={answer} set={set} failures={failures}/>
        : e.kind === 'decision-table' ? <Decision e={e} s={s} answer={answer} set={set} failures={failures} id={id}/>
        : e.kind === 'rules' ? <Rules e={e} s={s} answer={answer} set={set} id={id}/>
        : e.kind === 'portfolio' ? <Portfolio e={e} s={s} answer={answer} set={set} failures={failures} id={id}/>
        : <Values e={e} answer={answer} set={set} id={id}/>}
      {(e.kind === 'number' || e.kind === 'table') && <p className={base.muted}>數字可以加上單位（例如 2.5 年、30%、1,200 元），照題目要的小數位數填。</p>}
      <div className={base.vizControls}>
        <button type="button" className={base.primaryButton} onClick={() => setResult(checkCaseAnswer(e, s, answer))}><Check size={14} aria-hidden/>檢查</button>
        <button type="button" onClick={() => { setAnswer(startOf(e)); setResult(undefined); }}><RotateCcw size={14} aria-hidden/>重設</button>
      </div>
    </fieldset>
    {!hydrated && <p id={`${id}-loading`} className={base.muted}>練習正在載入：載入完成前不能作答，「檢查」與「重設」也還不能使用。如果一直停在這裡，請重新整理頁面。</p>}
    <div role="status">
      {result && <p className={activities.verdict} data-ok={result.ok}>{result.ok
        ? <><Check size={16} aria-hidden/>全部通過：每一條規則都符合。</>
        : <><X size={16} aria-hidden/>還有 {result.failures.length} 個地方不符合規則，第一個是「{ruleLabel(result.failures[0].rule)}」。</>}</p>}
    </div>
    {result && !result.ok && <ul className={activities.results} aria-label="檢查結果">{result.failures.map((f, i) => <li key={i}><strong>{ruleLabel(f.rule)}</strong>：{f.message}</li>)}</ul>}
  </div>;
}
