'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { jsonText } from '@/lib/llm/json-text';
import type { Json } from '@/lib/llm/schema-check';
import { runCase, TOOL_STEPS, WHO, type StepKind, type ToolExplorer } from '@/lib/llm/tool';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import { Stepper } from './visualizations';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-G (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 G): one tool, asked for once, in six steps. The engine is src/lib/llm/tool.ts. What the
 * model says is the course's own; the check and the look-up are done here. Nothing is sent anywhere.
 */
const WHY = { 'unknown-tool': '沒有這個工具', 'not-json': '參數不是 JSON', schema: '參數不符合規格' } as const;

export function ToolExplorerView({ explorer }: { explorer: ToolExplorer }) {
  const [id, setId] = useState(explorer.case), [at, setAt] = useState(0);
  const c = explorer.cases.find(k => k.id === id)!, r = runCase(explorer, id), json = (v: unknown) => jsonText(v as Json);
  const shown = (kind: StepKind): { text: string; code?: string } => {
    switch (kind) {
      case 'question': return { text: c.question };
      case 'request': return { text: `模型沒有執行任何東西，只寫出要用哪個工具、參數是什麼。這個請求的編號是 ${c.request.id}。`, code: `${c.request.name}\n${c.request.arguments}` };
      case 'check': return { text: r.refused ? `沒有通過：${WHY[r.refused.why]}。${r.refused.why === 'schema' ? r.refused.faults.map(f => `${f.path || '參數'}：${f.message}`).join('；') + '。' : ''}` : '通過：工具存在，參數也符合規格。' };
      case 'run': return r.ran ? { text: '用檢查過的參數查資料。', code: json(r.result.content) } : { text: '沒有執行：檢查沒有通過。' };
      case 'return': return { text: `送回${r.result.ok ? '結果' : '錯誤訊息'}，並附上請求的編號 ${r.result.id}，模型才知道是哪一個請求的。`, code: json(r.result.content) };
      case 'answer': return { text: c.answer };
    }
  };
  const step = TOOL_STEPS[at], now = shown(step.kind);
  return <LoadingGate><div className={base.example} data-llm-explorer="tool">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：模型的請求和回答都由課程撰寫，不是任何模型的輸出。檢查和查詢是在這一頁真的執行的。</p>
    <Choice name="看哪一種情況" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); setAt(0); }}/>
    <Stepper at={at} count={TOOL_STEPS.length} set={setAt} unit="步" label={(i, count) => `第 ${i + 1}／${count} 步`}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.case); setAt(0); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>第 {at + 1} 步，{WHO[step.who]}：{step.label}</p>
      <p>{now.text}</p>
    </div>
    {now.code && <pre className={styles.plain} tabIndex={0} role="region" aria-label={`${step.label}的內容`}>{now.code}</pre>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="六個步驟">
      <table className={`${styles.table} ${styles.words}`}><caption>六個步驟</caption>
        <thead><tr><th scope="col">步驟</th><th scope="col">誰做的</th><th scope="col">這一次</th></tr></thead>
        <tbody>{TOOL_STEPS.map((s, i) => <tr key={s.kind} aria-current={i === at ? 'step' : undefined}><th scope="row">{i + 1}. {s.label}</th><td>{WHO[s.who]}</td><td>{i > at ? '還沒到' : s.kind === 'run' && !r.ran ? '沒有執行' : s.kind === 'check' ? r.refused ? '沒有通過' : '通過' : '完成'}{i === at && '（目前）'}</td></tr>)}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>工具的說明（每一次都和問題一起送給模型）</h4>
    <pre className={styles.plain} tabIndex={0} role="region" aria-label="工具的說明">{json(explorer.tool)}</pre>
  </div></LoadingGate>;
}
