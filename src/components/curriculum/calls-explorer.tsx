'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { CALLS_END_WORDS, callsRun, GOT_WORDS, MODE_WORDS, type CallsExplorer, type Mode, type Round, type Settings } from '@/lib/agent/calls';
import { changedRows, DONE_WORDS, type Cell, type Row } from '@/lib/agent/run';
import type { JsonType, Schema } from '@/lib/llm/schema-check';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE1 `calls` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): the round trips of a conversation with tools: what the model asks for, what the program
 * checks and runs, and what goes back under which id. The engine is src/lib/agent/calls.ts. Its model is a table of turns written by the course,
 * and the page says so.
 */
const OWN = '示意資料：這裡的「模型」是課程寫好的規則，不是真的模型；秒數也是示意。檢查參數、執行工具和資料表的改變，都是當場算出來的。';
const said = (v: Cell) => typeof v === 'boolean' ? v ? '是' : '否' : String(v);
const fields = (row: Row) => Object.entries(row).map(([k, v]) => `${k}：${said(v)}`).join('，');
const KIND: Partial<Record<JsonType, string>> = { string: '文字', integer: '整數', number: '數字', boolean: '是或否' };
function paramText(name: string, s: Schema, required: boolean): string {
  const range = s.minimum !== undefined && s.maximum !== undefined ? `，${s.minimum} 到 ${s.maximum}` : s.minimum !== undefined ? `，至少 ${s.minimum}` : s.maximum !== undefined ? `，最多 ${s.maximum}` : '';
  return `${name}：${KIND[s.type!] ?? s.type}，${required ? '必填' : '可以不填'}${s.enum ? `，只能是 ${s.enum.map(e => JSON.stringify(e)).join('、')}` : ''}${range}${s.description ? `。${s.description}` : ''}`;
}
type Step = { who: '使用者'; text: string } | { who: '模型'; round: Round } | { who: '你的程式'; round: Round };
function StepText({ step }: { step: Step }) {
  if (step.who === '使用者') return <><strong>使用者</strong>：{step.text}</>;
  const { round } = step;
  if (step.who === '模型') return <><strong>模型</strong>：{round.thought}{round.say !== undefined ? <>回答：「{round.say}」{round.guess && <> <span className={base.muted}>（這句話沒有查過資料）</span></>}</>
    : <ul className={styles.ranking}>{round.requests.map(r => <li key={r.id}><code>{r.id}</code> <code>{`${r.tool}(${Object.entries(r.args).map(([k, v]) => `${k}=${said(v)}`).join(', ')})`}</code></li>)}</ul>}</>;
  return <><strong>你的程式</strong>：把結果依編號送回去。<ul className={styles.ranking}>{round.answers.map(a => <li key={a.id}><code>{a.id}</code>：{GOT_WORDS[a.status]}{a.status === 'refused' ? '' : `，第 ${a.at} 秒`}。{a.error ?? a.rows.map(fields).join('；')}</li>)}</ul></>;
}
const MODE_LABEL = (m: Mode) => `${MODE_WORDS[m]}（${m}）`;

export function CallsExplorerView({ explorer }: { explorer: CallsExplorer }) {
  const [id, setId] = useState(explorer.case), [settings, setSettings] = useState(explorer.settings), [at, setAt] = useState<number>();
  const c = explorer.cases.find(k => k.id === id)!, run = callsRun(explorer, id, settings), changed = changedRows(explorer.world, run.world);
  const steps: Step[] = [{ who: '使用者', text: c.text }, ...run.rounds.flatMap((round): Step[] => [{ who: '模型', round }, ...round.answers.length ? [{ who: '你的程式' as const, round }] : []])], shown = at ?? steps.length;
  // Another case or setting is another conversation: it is shown whole again.
  const set = (patch: Partial<Settings>) => { setSettings(old => ({ ...old, ...patch })); setAt(undefined); }, has = (s: keyof Settings) => explorer.switches.includes(s);
  const onOff = (key: 'together' | 'check' | 'tell', name: string, yes: string, no: string) => has(key) && <Choice name={name} all={[{ value: 'yes', label: yes }, { value: 'no', label: no }]} value={settings[key] ? 'yes' : 'no'} set={v => set({ [key]: v === 'yes' })}/>;
  return <LoadingGate><div className={base.example} data-agent-explorer="calls">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <Choice name="使用者說" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); setAt(undefined); }}/>
    {has('mode') && <Choice name="第一次回答能不能用工具" all={(['auto', 'any', 'none'] as const).map(value => ({ value, label: MODE_LABEL(value) }))} value={settings.mode} set={mode => set({ mode })}/>}
    {onOff('together', '同一輪的請求', '同時執行', '一個接一個')}
    {onOff('check', '執行前檢查參數', '檢查', '不檢查')}
    {onOff('tell', '工具出錯時', '把錯誤交回模型', '程式停止')}
    <p className={base.muted}>要做到：{c.wants}</p>
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從第一步看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一步</button>
      <button type="button" disabled={shown >= steps.length} onClick={() => setAt(shown + 1 >= steps.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一步</button>
      <button type="button" disabled={shown >= steps.length} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(explorer.case); setSettings(explorer.settings); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {shown < steps.length ? <p>第 {shown} 步，共 {steps.length} 步。輪到：{steps[shown - 1].who}。</p>
        : <><p>「{c.label}」：{DONE_WORDS[run.done ? 1 : 0]}。結束的原因：{CALLS_END_WORDS[run.end]}。</p>
          <p>模型回答 {run.models} 次，執行工具 {run.ran} 次，擋下 {run.refused} 個請求，共 {run.seconds} 秒。</p></>}
    </div>
    <h4 className={styles.subhead}>對話</h4>
    <ol className={styles.ranking}>{steps.slice(0, shown).map((s, i) => <li key={i}><StepText step={s}/></li>)}</ol>
    {shown >= steps.length && <><h4 className={styles.subhead}>資料表最後的改變</h4>
      {changed.length ? <ul className={styles.ranking}>{changed.map(r => <li key={`${r.table} ${r.id}`}>「{r.table}」{r.added ? '多了' : '改了'}一列（{r.id}）：{fields(r.row)}</li>)}</ul> : <p className={base.muted}>沒有任何改變。</p>}</>}
    <details className={base.details}><summary>模型拿到的工具（{explorer.tools.length}）</summary>
      <ul className={styles.ranking}>{explorer.tools.map(t => <li key={t.name}><code>{t.name}</code>：{t.description}<ul className={styles.ranking}>{Object.entries(t.parameters.properties ?? {}).map(([name, s]) => <li key={name}>{paramText(name, s, !!t.parameters.required?.includes(name))}</li>)}</ul></li>)}</ul>
    </details>
  </div></LoadingGate>;
}
