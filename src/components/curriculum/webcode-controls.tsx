'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { Check, ClipboardCopy, RotateCcw, Undo2 } from 'lucide-react';
import { cssValue, designCss, formatValue, isHtmlFragment, isPanel, rangeText } from '@/lib/webcode/controls';
import { withLiveCss } from '@/lib/webcode/live-css';
import { isWebCheck, mergeFiles, WEB_VIEWPORT, type DesignCategory, type TsCompiler, type WebCheck, type WebControl, type WebDesignMode, type WebDesignPanel, type WebDesignState, type WebDesignValue,
  type WebExample, type WebExercise, type WebFilesPart, type WebModulesLoader, type WebRunner, type WebStep, type WebVerdict } from '@/lib/webcode/lesson';
import { useCheckInTurn } from '@/lib/webcode/turns';
import { HydrationGate, LoadingGate } from './hydration-gate';
import type { WebDesignShell, WebTokens } from './webcode-lesson';
import { Rich } from './rich';
import base from './curriculum.module.css';
import activities from './db-activities.module.css';
import styles from './webcode-controls.module.css';

/*
 * UI-0 (W18): the design view, a chunk of its own that webcode-lesson.tsx loads (next/dynamic) only for a page or an
 * exercise with a design (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, W18 實作紀錄). Every other page and exercise
 * never loads it.
 *
 * A panel page puts labelled native controls (a color picker with its hex field, a slider with its number field, a
 * select) next to the live preview. Their state is the one source of truth: the CSS is derived from it (controls.ts
 * designCss) and posted to the preview's frame once per change, without reloading it (LivePage `live`). The CSS is shown
 * read-only (collapsible, copyable); in the advanced mode it may be edited instead, and then the controls are disabled
 * and say so: the CSS is never parsed back into them. Reset returns the state, and the page, to the initial one in every
 * mode. Check is any web-code exercise's: the CSS goes into a fresh check frame and the steps run there; each check is
 * tagged with its category (A 標準, B 本課規範, C 設計指引). A challenge is the exercise's own editors, with the tags.
 *
 * What it shares with the lesson page (the preview, the editors, the list of checks, the runners) it is handed as
 * `shell` (webcode-lesson.tsx WEB_DESIGN_SHELL) and does not import: so the page's own chunks stay as they were.
 */

type ViewProps = { example?: WebExample; exercise?: WebExercise; tokens?: WebTokens; run?: WebRunner; compile?: TsCompiler; modules?: WebModulesLoader; shell: WebDesignShell };
type Runners = { run: WebRunner; compile: TsCompiler; modules: WebModulesLoader };
export function WebDesignView({ example, exercise, tokens, shell, ...given }: ViewProps) {
  const runners: Runners = { run: given.run ?? shell.run, compile: given.compile ?? shell.compile, modules: given.modules ?? shell.modules };
  if (exercise) {
    const design = exercise.design;
    if (isPanel(design)) return <DesignExerciseBox exercise={exercise} design={design} tokens={tokens} shell={shell} {...runners}/>;
    // W18c: an advanced exercise on the page's HTML fragment is answered in the same editors as a challenge.
    const html = isHtmlFragment(design);
    return <div className={styles.challenge} data-design-mode={html ? 'advanced' : 'challenge'} data-design-edit={html ? 'html' : undefined}>
      <ModeNote mode={html ? 'advanced' : 'challenge'} html={html} markup={!html && exercise.starter.html !== undefined}/>
      <CategoryLegend steps={exercise.steps} shell={shell}/>
      <shell.WebFilesExerciseBox exercise={exercise} tokens={tokens} {...runners} tag={tagOf}/>
    </div>;
  }
  return example?.design ? <DesignExampleView example={example} design={example.design} tokens={tokens} shell={shell} {...runners}/> : null;
}

// ---- modes and categories ------------------------------------------------------------------------------------------
const MODES: Record<WebDesignMode, [name: string, text: string]> = {
  beginner: ['入門', '用控制項調整設計，不需要寫 CSS。控制項產生的 CSS 顯示在旁邊（唯讀），可以收合。'],
  intermediate: ['中階', '用控制項調整設計，再讀讀它產生的 CSS：每一條宣告上面的註解，寫著它來自哪一個控制項。'],
  advanced: ['進階', '可以用控制項，也可以直接修改產生的 CSS。直接修改之後控制項會停用（不會從你寫的 CSS 反推回控制項）；按「回到控制項」或「重設」，CSS 才再由控制項產生。'],
  challenge: ['挑戰', '依設計需求自己寫出頁面的 CSS；檢查和其他練習相同，每一項檢查都標出它的性質。'],
};
/** W18c: the advanced mode on the page's markup (D1): the learner edits an HTML fragment, not the CSS. */
const HTML_FRAGMENT: [name: string, text: string] = ['進階', '修改頁面的 HTML 片段：只改和這個互動有關的標記，例如標籤、名稱、狀態、順序與文字。頁面的樣式與指令稿固定，不需要寫完整的文件；「檢查」只看結果，不看寫法。'];
/** W18c: a challenge whose starter has the page's HTML (D1: an independent implementation against interaction requirements). */
const MARKUP_CHALLENGE: [name: string, text: string] = ['挑戰', '依互動需求自己完成頁面：下面的編輯器是可以修改的檔案（HTML，也可能有 CSS），其餘固定；檢查和其他練習相同，每一項設計檢查都標出它的性質。'];
function ModeNote({ mode, html = false, markup = false }: { mode: WebDesignMode; html?: boolean; markup?: boolean }) {
  const [name, text] = html ? HTML_FRAGMENT : markup ? MARKUP_CHALLENGE : MODES[mode];
  return <p className={styles.mode}><span className={styles.modeName}>{name}</span><span>{text}</span></p>;
}
const CATEGORIES: Record<DesignCategory, [name: string, text: string]> = {
  A: ['標準', '客觀的標準或可量測的要求，例如 WCAG 的對比'],
  B: ['本課規範', '這一課設定的設計限制，不是業界一律的標準'],
  C: ['設計指引', '常見的做法，不代表唯一正確的設計'],
};
const categoryOf = (step: WebStep): DesignCategory | undefined => isWebCheck(step) && 'category' in step ? step.category as DesignCategory : undefined;
/** A design check's category, before its label in the list of checks (its words say what the letter means). */
export function CategoryTag({ step }: { step: WebCheck }) {
  const c = categoryOf(step);
  return c ? <span className={styles.category} data-category={c}>{c} {CATEGORIES[c][0]}</span> : null;
}
const tagOf = (step: WebCheck) => <CategoryTag step={step}/>;
/** What the categories that this exercise's checks have mean. */
function CategoryLegend({ steps, shell }: { steps: WebStep[]; shell: WebDesignShell }) {
  const used = (['A', 'B', 'C'] as const).filter(c => steps.some(s => categoryOf(s) === c));
  if (!used.length) return null;
  return <p className={shell.styles.note}>每一項設計檢查都標出它的性質：{used.map((c, i) => <span key={c}>{i > 0 ? '；' : ''}<strong>{c} {CATEGORIES[c][0]}</strong>：{CATEGORIES[c][1]}</span>)}。通過檢查是好介面的必要條件，不是證明。</p>;
}

// ---- the panel's one source of truth -----------------------------------------------------------------------------
/**
 * The panel's state, and the CSS hand-written instead in the advanced mode (`text`, until the learner goes back to the
 * controls). The page's CSS is derived from it, never stored beside it. `edits` counts the changes, so that a check
 * that finishes after one is not shown as the result of the page as it is now.
 */
function useDesign(design: WebDesignPanel, onChange: () => void) {
  const [source, setSource] = useState<{ state: WebDesignState; text?: string }>(() => ({ state: design.initial }));
  const edits = useRef(0);
  const css = useMemo(() => source.text ?? designCss(design, source.state), [design, source]);
  const edit = (next: (s: { state: WebDesignState; text?: string }) => { state: WebDesignState; text?: string }) => { edits.current += 1; setSource(next); onChange(); };
  return {
    state: source.state, text: source.text, css, edits,
    set: (id: string, value: WebDesignValue) => edit(s => s.text !== undefined ? s : { state: { ...s.state, [id]: value } }),
    write: (text: string) => edit(s => ({ state: s.state, text })),
    back: () => edit(s => ({ state: s.state })),
    reset: () => edit(() => ({ state: design.initial })),
  };
}
type Design = ReturnType<typeof useDesign>;

// ---- the controls --------------------------------------------------------------------------------------------------
const hexOf = (input: string) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  return m ? `#${(m[1].length === 3 ? m[1].replace(/./g, x => x + x) : m[1]).toLowerCase()}` : undefined;
};
/** A color: the browser's color picker and its hex field (the reliable input on a phone); a hex that is not one is not applied. */
function ColorField({ id, control: c, value, onChange }: { id: string; control: WebControl; value: WebDesignValue; onChange: (v: WebDesignValue) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const hex = typeof value === 'string' ? value : '#000000', invalid = draft !== null && !hexOf(draft);
  return <div className={styles.field}>
    <label htmlFor={`${id}-hex`}>{c.label}</label>
    <div className={styles.row}>
      <input type="color" aria-label={`${c.label}（色彩選擇器）`} value={hex} onChange={e => { setDraft(null); onChange(e.target.value.toLowerCase()); }}/>
      <input id={`${id}-hex`} type="text" spellCheck={false} autoComplete="off" autoCapitalize="off" value={draft ?? hex} aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={e => { const v = e.target.value, h = hexOf(v); setDraft(v); if (h) onChange(h); }} onBlur={() => setDraft(null)}/>
    </div>
    {invalid && <small id={`${id}-error`} className={styles.error}>請輸入 #rgb 或 #rrggbb，例如 #1e3a5f；這個值還沒有套用。</small>}
  </div>;
}
/** A length or a number: a slider and a number field; a typed value outside the range (or off its step) is not applied. */
function RangeField({ id, control: c, value, onChange }: { id: string; control: Extract<WebControl, { input: 'length' | 'number' }>; value: WebDesignValue; onChange: (v: WebDesignValue) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const v = typeof value === 'number' ? value : c.min, unit = c.input === 'length' ? c.unit : '';
  const invalid = draft !== null && (draft.trim() === '' || cssValue(c, Number(draft)) === undefined);
  return <div className={styles.field}>
    <label htmlFor={`${id}-number`}>{c.label}{unit ? `（${unit}）` : ''}</label>
    <div className={styles.row}>
      <input type="range" min={c.min} max={c.max} step={c.step} value={v} aria-label={`${c.label}（滑桿）`} aria-valuetext={formatValue(c, v)} aria-describedby={`${id}-range`}
        onChange={e => { setDraft(null); onChange(Number(e.target.value)); }}/>
      <input id={`${id}-number`} type="number" inputMode="decimal" min={c.min} max={c.max} step={c.step} value={draft ?? String(v)} aria-invalid={invalid || undefined} aria-describedby={`${id}-range`}
        onChange={e => { const t = e.target.value; setDraft(t); if (t.trim() !== '' && cssValue(c, Number(t)) !== undefined) onChange(Number(t)); }} onBlur={() => setDraft(null)}/>
    </div>
    <small id={`${id}-range`} className={invalid ? styles.error : styles.help}>{invalid ? `不符合範圍：${rangeText(c)}。這個值還沒有套用。` : `範圍：${rangeText(c)}`}</small>
  </div>;
}
/** A step of a scale, a font weight from a list, a CSS keyword (W18b: a font stack, a way to break lines) or a token to follow (W18d), with its name. */
function ChoiceField({ id, control: c, value, onChange }: { id: string; control: Extract<WebControl, { input: 'scale' | 'weight' | 'keyword' | 'token' }>; value: WebDesignValue; onChange: (v: WebDesignValue) => void }) {
  const values: readonly WebDesignValue[] = c.values;
  return <div className={styles.field}>
    <label htmlFor={`${id}-choice`}>{c.label}</label>
    <select id={`${id}-choice`} value={String(value)} onChange={e => onChange(c.input === 'keyword' || c.input === 'token' ? e.target.value : Number(e.target.value))}>
      {values.map(v => <option key={v} value={String(v)}>{formatValue(c, v)}</option>)}
    </select>
  </div>;
}
function ControlField({ id, control, value, onChange }: { id: string; control: WebControl; value: WebDesignValue; onChange: (v: WebDesignValue) => void }) {
  switch (control.input) {
    case 'color': return <ColorField id={id} control={control} value={value} onChange={onChange}/>;
    case 'length': case 'number': return <RangeField id={id} control={control} value={value} onChange={onChange}/>;
    default: return <ChoiceField id={id} control={control} value={value} onChange={onChange}/>;
  }
}

/** Copies a text; says in words whether it was copied (a browser may refuse the clipboard). */
function CopyText({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState<{ text: string; ok: boolean }>();
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied({ text, ok: true }); }
    catch { setCopied({ text, ok: false }); }
  };
  const said = copied?.text !== text ? '' : copied.ok ? '已複製到剪貼簿。' : '瀏覽器沒有允許存取剪貼簿，請直接選取 CSS 複製。';
  return <div className={styles.copy}>
    <button type="button" onClick={copy}><ClipboardCopy size={14} aria-hidden/>{label}</button>
    <span className={styles.copyStatus} role="status">{said}</span>
  </div>;
}

/**
 * The panel next to the live preview, and the CSS (read-only; in the advanced mode an editor). The controls are a
 * fieldset, disabled while the CSS is hand-written, with a note and the way back to the controls beside it.
 */
function Workbench({ id, title, design, d, files, reloads, height, setup, widths, states, shell, compile, modules, onBack }: {
  id: string; title: string; design: WebDesignPanel; d: Design; files: ReturnType<typeof mergeFiles>; reloads: number;
  height?: number; setup?: WebExample['setup']; widths?: number[]; states?: WebExample['states']; shell: WebDesignShell; compile: TsCompiler; modules: WebModulesLoader; onBack: () => void;
}) {
  const hand = d.text !== undefined, { LivePage, Editor, styles: lesson } = shell;
  return <div className={styles.workbench}>
    {/* Not the whole workbench: copying the CSS and the preview's width stay usable while the page loads. */}
    <LoadingGate><div className={styles.panel}>
      <fieldset className={styles.controls} disabled={hand}>
        <legend>設計控制項</legend>
        {/* Keyed by the reloads as well: a reset also drops what was being typed into a field. */}
        {design.controls.map(c => <ControlField key={`${c.id}:${reloads}`} id={`${id}-${c.id}`} control={c} value={d.state[c.id]} onChange={v => d.set(c.id, v)}/>)}
      </fieldset>
      <div aria-live="polite">
        {hand && <div className={styles.hand}>
          <p>你直接修改了 CSS：控制項已停用，顯示的是修改之前的值（不會從你寫的 CSS 反推回控制項）。預覽與檢查用的是你寫的 CSS。</p>
          <div className={base.vizControls}><button type="button" onClick={onBack}><Undo2 size={14} aria-hidden/>回到控制項（放棄手寫的修改）</button></div>
        </div>}
      </div>
    </div></LoadingGate>
    <div className={styles.preview}>
      <LivePage files={files} title={title} height={height} run={reloads} setup={setup} widths={widths} compile={compile} modules={modules} live={{ part: withLiveCss, css: d.css }} states={states}/>
    </div>
    <details className={styles.css} open>
      <summary>{design.mode === 'advanced' ? 'CSS（style.css，可以直接修改）' : '控制項產生的 CSS（style.css，唯讀）'}</summary>
      <div className={styles.cssHead}>
        <p className={lesson.note}>{design.mode === 'advanced' ? '用控制項調整時，這裡跟著更新；直接修改這裡，控制項就停用。' : '調整控制項時，這裡跟著更新；這段 CSS 放在頁面自己的樣式之後套用。'}</p>
        <CopyText text={d.css} label="複製 CSS"/>
      </div>
      {design.mode === 'advanced'
        ? <LoadingGate><Editor id={`${id}-css`} name="style.css" kind="CSS" label={`${title}：CSS`} value={d.css} onChange={d.write}/></LoadingGate>
        // A scrolling region the keyboard can reach (and scroll); never a live region.
        : <pre className={lesson.code} tabIndex={0} aria-label={`${title}：控制項產生的 CSS`}><code>{d.css}</code></pre>}
    </details>
  </div>;
}

/** The page's own files (fixed): HTML (and script.js), collapsed; the lesson is about the design, not the markup. */
function PageFiles({ files, tokens, shell: { FileCode, styles: lesson } }: { files: WebFilesPart; tokens?: WebTokens; shell: WebDesignShell }) {
  return <details className={lesson.dom}>
    <summary>頁面的 HTML（固定，不用修改）</summary>
    <div className={lesson.files}>
      {files.html !== undefined && <FileCode name="index.html" text={files.html} tokens={tokens?.html}/>}
      {files.js !== undefined && <FileCode name="script.js" text={files.js} tokens={tokens?.js}/>}
    </div>
  </details>;
}

// ---- an exercise and an example ------------------------------------------------------------------------------------
function DesignExerciseBox({ exercise, design, tokens, shell, run, compile, modules }: { exercise: WebExercise; design: WebDesignPanel; tokens?: WebTokens; shell: WebDesignShell } & Runners) {
  const { ExerciseSteps, ExerciseVerdict } = shell;
  const id = useId();
  const [verdict, setVerdict] = useState<WebVerdict>();
  const [busy, setBusy] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [reloads, setReloads] = useState(0);
  const checkInTurn = useCheckInTurn();
  const d = useDesign(design, () => { setVerdict(undefined); setAnnounce(''); });
  // The preview's document is the page as it opens; the panel's CSS reaches it live (LivePage `live`).
  const files = useMemo(() => mergeFiles(exercise.fixed, exercise.starter), [exercise]);
  const viewport = exercise.viewport ?? WEB_VIEWPORT;
  async function check() {
    if (busy) return;
    setBusy(true); setAnnounce(''); setVerdict(undefined);
    const at = d.edits.current;
    try {
      const result = await checkInTurn(exercise, { css: d.css }, run);
      // A change made while the check ran makes its result stale.
      if (d.edits.current === at) setVerdict(result);
    } finally { setBusy(false); }
  }
  function reset() {
    d.reset();
    setReloads(n => n + 1);
    setAnnounce('已重設：控制項回到練習開始時的值，頁面重新載入。');
  }
  return <div className={activities.builder} data-web-exercise={exercise.id} data-design-mode={design.mode}>
    <HydrationGate>
    <ModeNote mode={design.mode}/>
    <Workbench id={id} title={exercise.title} design={design} d={d} files={files} reloads={reloads} height={exercise.height} setup={exercise.setup} widths={exercise.widths} states={exercise.states} shell={shell} compile={compile} modules={modules}
      onBack={() => { d.back(); setAnnounce('已回到控制項：CSS 再由控制項產生，手寫的修改已放棄。'); }}/>
    <div className={base.vizControls}>
      {/* aria-disabled, not disabled: a disabled button would drop the keyboard focus to the page while the check runs. */}
      <button type="button" className={base.primaryButton} onClick={check} aria-disabled={busy || undefined}><Check size={14} aria-hidden/>{busy ? '檢查中…' : '檢查'}</button>
      <button type="button" onClick={reset}><RotateCcw size={14} aria-hidden/>重設</button>
    </div>
    <PageFiles files={exercise.fixed ?? {}} tokens={tokens} shell={shell}/>
    <ExerciseSteps id={id} exercise={exercise} verdict={verdict} viewport={viewport} what={d.text !== undefined ? '你寫的 CSS ' : '控制項目前產生的 CSS '} tag={tagOf}>
      <CategoryLegend steps={exercise.steps} shell={shell}/>
    </ExerciseSteps>
    </HydrationGate>
    <ExerciseVerdict announce={announce} verdict={verdict}/>
  </div>;
}

function DesignExampleView({ example, design, tokens, shell, compile, modules }: { example: WebExample; design: WebDesignPanel; tokens?: WebTokens; shell: WebDesignShell } & Runners) {
  const id = useId(), lesson = shell.styles;
  const [announce, setAnnounce] = useState('');
  const [reloads, setReloads] = useState(0);
  const d = useDesign(design, () => setAnnounce(''));
  const facts = example.observe.filter(isWebCheck);
  return <div className={base.example} data-web-example={example.id} data-design-mode={design.mode}>
    <h3>{example.title}</h3>
    <p className={base.muted}><Rich text={example.description}/></p>
    <ModeNote mode={design.mode}/>
    <Workbench id={id} title={example.title} design={design} d={d} files={example.files} reloads={reloads} height={example.height} setup={example.setup} widths={example.widths} states={example.states} shell={shell} compile={compile} modules={modules}
      onBack={() => { d.back(); setAnnounce('已回到控制項：CSS 再由控制項產生，手寫的修改已放棄。'); }}/>
    <LoadingGate><div className={base.vizControls}>
      <button type="button" onClick={() => { d.reset(); setReloads(n => n + 1); setAnnounce('已重設：控制項回到範例一開始的值，頁面重新載入。'); }}><RotateCcw size={14} aria-hidden/>重設</button>
    </div></LoadingGate>
    <div aria-live="polite">{announce && <p className={lesson.note}>{announce}</p>}</div>
    <PageFiles files={example.files} tokens={tokens} shell={shell}/>
    <details className={lesson.facts}>
      <summary>這個頁面在瀏覽器裡的事實（{facts.length}）</summary>
      <ul>{facts.map((f, i) => <li key={i}><CategoryTag step={f}/><Rich text={f.label}/></li>)}</ul>
      <p className={lesson.note}>以上每一項都由自動測試在真實的瀏覽器（Chromium）裡，對範例一開始的設定驗證過；調整控制項之後不一定仍然成立。</p>
    </details>
  </div>;
}
