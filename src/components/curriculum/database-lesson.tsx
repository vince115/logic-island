import { islands, lessons } from '@/content/curriculum';
import { previewHeights } from '@/content/curriculum/preview-heights';
import { unopenedCount } from '@/content/world/catalog';
import { hasCapability, type DriverExample, type ErDiagramExample, type LessonCode, type ErExercise, type LessonContent, type LessonMeta, type NetworkExercise, type NfExercise, type OpsExercise, type TxExercise } from '@/content/curriculum/schema';
import type { NetworkScene } from '@/lib/network/model';
import type { TerminalExercise, TerminalMachine } from '@/lib/terminal/lesson';
import { mergeFiles, type WebExercise, type WebFilesPart } from '@/lib/webcode/lesson';
import { previewPlace } from '@/lib/webcode/preview-heights';
import { highlightAll } from '@/lib/highlight/server';
import { buildModel } from '@/lib/er/model';
import { analyzeDecomposition, showSet } from '@/lib/normalization/fd';
import { highlight } from '@/lib/highlight/server';
import { BackupPlanner, BPlusExplorer, ErBuilder, NfExerciseBox, NfExplorer, OpsExerciseBox, PlanComparer, ReplicationExplorer, ScheduleExplorer, SequenceExplorer, TimelineExplorer, TxExerciseBox } from './db-lazy';
import { CodeTabs, LessonLanguages } from './code';
import { NetworkExerciseBox, NetworkSceneView } from './network-protocol';
import { TerminalExerciseBox } from './terminal-lazy';
import { TerminalCommands, TerminalExampleView } from './terminal-view';
import { LLM_EXERCISE_NOTICE, LlmExerciseView, llmExamples } from './llm-lesson';
import { AGENT_EXERCISE_NOTICE, AgentExerciseView, agentExamples } from './agent-lesson';
import { ML_EXERCISE_NOTICE, MlExerciseView, mlExamples } from './ml-lesson';
import { devopsExerciseNotice, DevopsExerciseView, devopsExamples } from './devops-lesson';
import { CaseExerciseView, caseExamples, caseExerciseNotice } from './case-lesson';
import { modelExerciseNotice, ModelExerciseView, modelExamples } from './model-lesson';
import { WebExampleView, WebExerciseBox, WebSolution, type WebTokens } from './webcode-lesson';
import { WebDesignSolution } from './webcode-design-solution';
import { ChallengeStages, DsComparison } from './visualizations';
import { ErDiagram, ErLegend } from './er-diagram';
import { DecompositionSummary, NfStepsView, PartAnalysis, RelationHeader } from './normalization-view';
import { LessonCompletion } from './progress';
import { Quiz } from './quiz';
import { Rich } from './rich';
import { SqlPlayground } from './sql-lazy';
import { SqlExampleView, SqlExerciseView } from './sql-lesson';
import styles from './curriculum.module.css';

/*
 * The body of a database-island lesson (Phase F.1a, generalized in F.1b). Same sections, quiz and completion as every
 * lesson; instead of program tabs it has what the lesson's content holds: SQL examples, the SQL playground and SQL
 * exercises; ER diagrams and ER modeling exercises (erd-builder); normalization steps, the normalization workbench and
 * its exercises (normalization-steps). Everything runs in the browser. Sections are drawn by the caller's
 * `renderSection`, which receives this lesson's examples by id.
 */

/** LNX-0: each transcript replayed on its machine (the validator guarantees the machine exists). */
export const terminalExamples = (content: LessonContent): [string, React.ReactNode][] => (content.terminal?.examples ?? []).map(e =>
  [e.id, <TerminalExampleView key={e.id} example={e} machine={content.terminal!.machines.find(m => m.id === e.machine)!}/>]);
export const TERMINAL_EXERCISE_NOTICE = '終端機練習在這個瀏覽器裡的模擬環境執行，不是真實的 Shell：按「檢查」時，重設之後輸入的指令會在練習的機器上重新執行一次，只看結果（檔案、權限、擁有者、內容、目前位置與印出的輸出），不看寫法；有些練習還會換一台檔案內容不同的機器再執行一次，確認輸出不是直接打出來的。';

export function databaseExamples(content: LessonContent): Map<string, React.ReactNode> {
  return new Map<string, React.ReactNode>([
    ...(content.sql?.examples ?? []).map(e => [e.id, <SqlExampleView key={e.id} example={e}/>] as const),
    ...(content.er?.diagrams ?? []).map(d => [d.id, <ErDiagramView key={d.id} diagram={d}/>] as const),
    ...(content.normalization?.examples ?? []).map(e => [e.id, <NfStepsView key={e.id} example={e}/>] as const),
    ...(content.queryPlan?.trees ?? []).map(e => [e.id, <BPlusExplorer key={e.id} example={e}/>] as const),
    ...(content.transactions?.timelines ?? []).map(e => [e.id, <TimelineExplorer key={e.id} example={e}/>] as const),
    ...(content.transactions?.schedules ?? []).map(e => [e.id, <ScheduleExplorer key={e.id} example={e}/>] as const),
    ...(content.driverCode?.examples ?? []).map(e => [e.id, <DriverExampleView key={e.id} example={e}/>] as const),
    ...(content.sequences ?? []).map(e => [e.id, <SequenceExplorer key={e.id} example={e}/>] as const),
    ...(content.ops?.replication ?? []).map(e => [e.id, <ReplicationExplorer key={e.id} example={e}/>] as const),
    ...(content.ops?.backups ?? []).map(e => [e.id, <BackupPlanner key={e.id} example={e}/>] as const),
    ...(content.ops?.plans ?? []).map(e => [e.id, <PlanComparer key={e.id} example={e}/>] as const),
    ...(content.network?.scenes ?? []).map(s => [s.id, <NetworkSceneView key={s.id} scene={s}/>] as const),
    ...terminalExamples(content),
    // LLM-0: the token, sampling and embedding explorers.
    ...llmExamples(content),
    ...mlExamples(content),
    // AG-1: runs, votes and chains of reasoning.
    ...agentExamples(content),
    // WEB-0: a page, its files highlighted here on the server, running in a sandboxed frame in the browser.
    ...(content.webCode?.examples ?? []).map(e => [e.id, <div key={e.id} style={previewPlace(previewHeights[e.id])}><WebExampleView example={e} tokens={webTokens(e.files)}/></div>] as const),
    // CICD-0: deployment histories and rollout simulations.
    ...devopsExamples(content),
    // SA-0a: case-analysis scenarios (tables, cards, decision tables, cash flows), drawn here on the server.
    ...caseExamples(content),
    // MD1: model diagrams (SVG and text version), drawn here on the server.
    ...modelExamples(content),
  ]);
}

/**
 * WEB-0: a page's files highlighted on the server (colours only), for the client components that show them. W12: each
 * module by its extension (TSX has a grammar of its own: the TypeScript one reads JSX tags as types; JavaScript's knows JSX).
 */
function webTokens(files: WebFilesPart): WebTokens {
  return { ...(files.html !== undefined ? { html: highlight(files.html, 'HTML') } : {}), ...(files.css !== undefined ? { css: highlight(files.css, 'CSS') } : {}),
    ...(files.js !== undefined ? { js: highlight(files.js, 'JavaScript') } : {}), ...(files.ts !== undefined ? { ts: highlight(files.ts, 'TypeScript') } : {}), ...(files.sw !== undefined ? { sw: highlight(files.sw, 'JavaScript') } : {}),
    ...(files.modules !== undefined ? { modules: Object.fromEntries(Object.entries(files.modules).map(([name, text]) =>
      [name, highlight(text, name.endsWith('.tsx') ? 'TSX' : name.endsWith('.ts') ? 'TypeScript' : 'JavaScript')])) } : {}) };
}

/**
 * F.1d: application code with a database driver, in the languages it is written in. Python and JavaScript are run by the
 * tests (tests/curriculum-driver.test.ts); Java is only compiled there (it needs a SQLite JDBC driver to run).
 */
function DriverExampleView({ example }: { example: DriverExample }) {
  const languages = (['Python', 'JavaScript', 'Java'] as const).filter(l => example.code[l]);
  return <div className={styles.example}>
    <h3>{example.title}</h3>
    <p className={styles.muted}><Rich text={example.description}/></p>
    <LessonLanguages languages={languages}>
      {/* The printed output is shown for the languages the tests run (Python, JavaScript), not for Java, which is only compiled. */}
      <CodeTabs code={example.code as LessonCode} tokens={highlightAll(example.code as LessonCode)} label={example.title}
        output={Object.fromEntries(languages.filter(l => l !== 'Java').map(l => [l, example.output]))}/>
    </LessonLanguages>
    {example.code.Java && <p className={styles.muted}>Java 版本只在自動檢查中編譯（使用 JDK 內建的 JDBC API）；要執行它，還需要 SQLite 的 JDBC 驅動程式。</p>}
  </div>;
}

function ErDiagramView({ diagram }: { diagram: ErDiagramExample }) {
  return <div className={styles.example}>
    <h3>{diagram.title}</h3>
    <p className={styles.muted}><Rich text={diagram.description}/></p>
    <ErDiagram model={diagram.model} title={diagram.title} at={diagram.at}/>
    <ErLegend/>
  </div>;
}

function Hints({ hints }: { hints: string[] }) {
  return <details className={styles.details}><summary>提示（{hints.length}）</summary><ul>{hints.map(h => <li key={h}><Rich text={h}/></li>)}</ul></details>;
}

function ErExerciseView({ exercise }: { exercise: ErExercise }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <p className={styles.muted}>替每個詞語選一個角色：實體、屬性（屬於哪個實體或關係，是否為鍵、是否多值）、關係（連接哪兩個實體、兩端各對應幾個），或不需要建模。下方的 ER 圖會隨你的選擇即時畫出。</p>
    <ErBuilder exercise={{ id: exercise.id, terms: exercise.terms, answer: exercise.answer, accept: exercise.accept, termHints: exercise.termHints }}/>
    <ErLegend/>
    <Hints hints={exercise.hints}/>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考答案</summary>
      <ErDiagram model={buildModel(exercise.terms, exercise.answer)} title={`${exercise.title}：參考 ER 圖`} at={exercise.at}/>
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}

function NfExerciseView({ exercise }: { exercise: NfExercise }) {
  const { relation } = exercise;
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <RelationHeader relation={relation}/>
    <NfExerciseBox exercise={exercise}/>
    <Hints hints={exercise.hints}/>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      {exercise.task === 'keys' ? <p>候選鍵：{exercise.solution.map(showSet).join('、')}</p> : (() => {
        const analysis = analyzeDecomposition(relation.attributes, exercise.solution.map(p => p.attributes), relation.fds);
        return <>
          {exercise.solution.map((p, i) => <PartAnalysis key={p.name} name={p.name} part={analysis.parts[i]}/>)}
          <DecompositionSummary analysis={analysis}/>
          {exercise.alternatives.length > 0 && <p className={styles.muted}>其他同樣正確的分解：{exercise.alternatives.map(alt => alt.map(p => `${p.name}(${p.attributes.join(', ')})`).join('、')).join('；')}</p>}
        </>;
      })()}
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}

function TxExerciseView({ exercise }: { exercise: TxExercise }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <TxExerciseBox exercise={exercise}/>
    <Hints hints={exercise.hints}/>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary><p><Rich text={exercise.explanation}/></p></details>
  </article>;
}

function OpsExerciseView({ exercise }: { exercise: OpsExercise }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <OpsExerciseBox exercise={exercise}/>
    <Hints hints={exercise.hints}/>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary><p><Rich text={exercise.explanation}/></p></details>
  </article>;
}

function NetworkExerciseView({ exercise, scenes }: { exercise: NetworkExercise; scenes: NetworkScene[] }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <NetworkExerciseBox exercise={exercise} scenes={scenes}/>
    <Hints hints={exercise.hints}/>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary><p><Rich text={exercise.explanation}/></p></details>
  </article>;
}

export function TerminalExerciseView({ exercise, machines }: { exercise: TerminalExercise; machines: TerminalMachine[] }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <TerminalExerciseBox exercise={exercise} machines={machines}/>
    <Hints hints={exercise.hints}/>
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/></li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      <TerminalCommands commands={exercise.solution}/>
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}

/**
 * UI-0 (W18): a design lesson (its web-code content states its modes) says how its exercises are answered and checked:
 * with controls that make the page's CSS (or, in the advanced and challenge modes, CSS written by hand), each check tagged
 * with its category.
 */
const WEB_DESIGN_NOTICE = '設計練習的頁面在這個瀏覽器的沙盒框架裡顯示：框架不能讀取這個網站的資料，一般的對外連線也會被擋下；Safari 與 Firefox 仍可能先連到程式裡寫的主機，所以請不要在練習裡放密碼或金鑰。用控制項調整顏色、字級、字重、行高與間距，程式依你的設定產生頁面的 CSS（進階的練習也可以直接修改這份 CSS，挑戰的練習由你自己寫）。按「檢查」時，這份 CSS 會載入一份全新、固定大小的頁面，量測瀏覽器實際畫出的結果，所以不同的正確設計都會通過。每一項檢查都標出它的性質：A 標準（客觀、可量測，例如 WCAG 的對比）、B 本課規範（這一課設定的設計限制）、C 設計指引（常見的做法，不代表唯一正確的設計）；通過檢查是好介面的必要條件，不是證明。';

function WebExerciseView({ exercise }: { exercise: WebExercise }) {
  return <article className={styles.exercise} aria-labelledby={`${exercise.id}-title`} style={previewPlace(previewHeights[exercise.id])}>
    <h3 id={`${exercise.id}-title`}>{exercise.title}</h3>
    <p><Rich text={exercise.statement}/></p>
    <WebExerciseBox exercise={exercise} tokens={webTokens(exercise.fixed ?? {})}/>
    <Hints hints={exercise.hints}/>
    {/* W18: a mistake may name the check it fails. */}
    <details className={styles.details}><summary>常見錯誤（{exercise.mistakes.length}）</summary><ul>{exercise.mistakes.map(m => <li key={m.why}><Rich text={m.why}/>{m.fails !== undefined && <>（這樣做，「<Rich text={m.fails}/>」這一項不會通過。）</>}</li>)}</ul></details>
    <details className={styles.details}><summary>參考解答</summary>
      {/* W18: a panel exercise's reference solution is the values of its controls, and the CSS they make. */}
      {exercise.design && exercise.design.mode !== 'challenge' && !('edit' in exercise.design) ? <WebDesignSolution exercise={exercise} tokens={webTokens(mergeFiles(undefined, exercise.solution))}/>
        : <WebSolution exercise={exercise} tokens={webTokens(mergeFiles(undefined, exercise.solution))}/>}
      <p><Rich text={exercise.explanation}/></p>
    </details>
  </article>;
}

export function DatabaseLessonBody({ lesson, content, renderSection }: {
  lesson: LessonMeta; content: LessonContent; renderSection: (section: LessonContent['sections'][number]) => React.ReactNode;
}) {
  const island = islands.find(i => i.id === lesson.islandId)!;
  // Each part is shown for a declared capability (the validator guarantees its content is there).
  const sql = hasCapability(lesson, 'sql') ? content.sql : undefined;
  const er = hasCapability(lesson, 'er-diagram') ? content.er : undefined;
  const normalization = hasCapability(lesson, 'normalization') ? content.normalization : undefined;
  const transactions = hasCapability(lesson, 'transaction-timeline') ? content.transactions : undefined;
  const ops = hasCapability(lesson, 'architecture-diagram') ? content.ops : undefined;
  const network = hasCapability(lesson, 'network-protocol') ? content.network : undefined;
  const terminal = hasCapability(lesson, 'terminal') ? content.terminal : undefined;
  const llm = hasCapability(lesson, 'llm-explorer') ? content.llm : undefined;
  const ml = hasCapability(lesson, 'ml-explorer') ? content.ml : undefined;
  const agents = hasCapability(lesson, 'agent-explorer') ? content.agents : undefined;
  const webCode = hasCapability(lesson, 'web-code') ? content.webCode : undefined;
  const devops = hasCapability(lesson, 'devops-explorer') ? content.devops : undefined;
  const cases = hasCapability(lesson, 'case-analysis') ? content.cases : undefined;
  const models = hasCapability(lesson, 'model-diagram') ? content.models : undefined;
  const viz = hasCapability(lesson, 'visualization') ? content.visualization : undefined;
  const onlySql = !er?.exercises.length && !normalization?.exercises.length && !transactions?.exercises.length && !ops?.exercises.length && !network?.exercises.length && !terminal?.exercises.length && !llm?.exercises.length && !ml?.exercises.length && !agents?.exercises.length && !webCode?.exercises.length && !devops?.exercises.length && !cases?.exercises.length && !models?.exercises.length;
  // UI-0c: a lesson pairing web-code with case-analysis (the UI island's † exercises, IXD's later) shows its page exercises
  // first and its case exercises after them under their own heading, as a python-code lesson shows its explorer exercises
  // after the program ones (LLM-0, lesson-page.tsx). Every other lesson keeps one exercise section.
  const paired = !!webCode?.exercises.length && !!cases?.exercises.length;
  const exercisesTitle = onlySql ? 'SQL 練習' : paired ? (webCode?.modes ? '設計練習' : '網頁練習') : '練習';
  return <>
    <nav className={styles.toc} aria-label="本課內容">
      <ol>{content.sections.map(s => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
        {viz && <li><a href="#visualization">互動視覺化</a></li>}{sql && <li><a href="#playground">SQL 練習場</a></li>}{normalization && <li><a href="#workbench">正規化工作台</a></li>}
        <li><a href="#quiz">觀念測驗</a></li><li><a href="#exercises">{exercisesTitle}</a></li>{paired && <li><a href="#case-exercises">個案分析練習</a></li>}</ol>
    </nav>
    {content.sections.map(renderSection)}
    {viz && <section id="visualization" className={styles.block} aria-labelledby="visualization-heading">
      <h2 id="visualization-heading">互動視覺化：{viz.title}</h2>
      {viz.kind === 'ds-comparison' ? <DsComparison config={viz}/>
        : viz.kind === 'challenge-stages' ? <ChallengeStages config={viz} titles={Object.fromEntries(lessons.map(l => [l.lessonId, l.title]))}/> : null}
    </section>}
    {sql && <section id="playground" className={styles.block} aria-labelledby="playground-heading">
      <h2 id="playground-heading">SQL 練習場</h2>
      <p className={styles.muted}>在這個瀏覽器裡執行 SQLite（WebAssembly）：資料只存在這個頁面，不連線、不上傳；修改資料後可以隨時「重設資料」。</p>
      <SqlPlayground dataset={sql.dataset} presets={sql.presets} params={sql.params}/>
    </section>}
    {normalization && <section id="workbench" className={styles.block} aria-labelledby="workbench-heading">
      <h2 id="workbench-heading">正規化工作台：{normalization.explorer.title}</h2>
      <RelationHeader relation={normalization.explorer}/>
      <NfExplorer relation={normalization.explorer}/>
    </section>}
    <section id="quiz" className={styles.block} aria-labelledby="quiz-heading">
      <h2 id="quiz-heading">觀念測驗</h2>
      <Quiz lessonId={lesson.lessonId} questions={content.quiz}
        tokens={Object.fromEntries(content.quiz.flatMap(q => q.code ? [[q.id, highlight(q.code.text, q.code.language)]] : []))}/>
    </section>
    <section id="exercises" className={styles.block} aria-labelledby="exercises-heading">
      <h2 id="exercises-heading">{exercisesTitle}</h2>
      <p className={styles.judgeNotice} role="note">{[
        sql?.exercises.length ? '按「檢查答案」後，你的 SQL 和參考解答會在這個瀏覽器裡，各自用一份全新的資料執行，再比對結果（或比對之後每個檢查敘述的結果）：只看結果、不看寫法，所以不同的正確寫法都會通過；另外會用隱藏的資料或檢查敘述再檢查一次，只顯示通過與否。' : '',
        er?.exercises.length ? 'ER 模型依意義比對：關係畫成反方向、兩端數量對調，仍是同一個關係。' : '',
        normalization?.exercises.length ? '正規化練習依條件檢查（鍵的閉包與最小性；分解後每張表的正規形式、是否無損、是否保留相依），任何符合條件的答案都會通過。' : '',
        transactions?.exercises.length ? '交易練習的答案由模擬器算出（日誌復原、鎖或 MVCC 的實際執行），再和你的答案比對。' : '',
        ops?.exercises.length ? '備份與複寫練習的答案由模擬器算出（還原步驟、複本延遲、切換時遺失的寫入），再和你的答案比對。' : '',
        network?.exercises.length ? '網路練習的答案從課內的網路情境讀出（某一步某一層的標頭欄位、協定所在的層）或計算（子網路位址），再和你的答案比對；大小寫與空白不影響結果。課程不連線到任何真實網路。' : '',
        terminal?.exercises.length ? TERMINAL_EXERCISE_NOTICE : '',
        llm?.exercises.length ? LLM_EXERCISE_NOTICE : '',
        ml?.exercises.length ? ML_EXERCISE_NOTICE : '',
        agents?.exercises.length ? AGENT_EXERCISE_NOTICE : '',
        devops?.exercises.length ? devopsExerciseNotice(devops) : '',
        cases?.exercises.length && !paired ? caseExerciseNotice(cases) : '',
        modelExerciseNotice(models),
        webCode?.exercises.length && webCode.modes ? WEB_DESIGN_NOTICE : '',
        webCode?.exercises.length && !webCode.modes ? '網頁練習在這個瀏覽器的沙盒框架裡執行你寫的 HTML、CSS 與 JavaScript：框架不能讀取這個網站的資料，一般的對外連線也會被擋下；Safari 與 Firefox 仍可能先連到程式裡寫的主機，所以請不要在練習裡放密碼或金鑰。按「檢查」時，你目前的檔案會載入一份全新、固定大小的頁面，依序做練習列出的步驟，只看瀏覽器實際建立的結果（元素、文字、屬性、計算後的樣式、盒子大小、主控台輸出），不看寫法，所以不同的正確寫法都會通過；有些練習還會換一份頁面資料再做一次，確認答案不是直接寫死的。不會結束的迴圈會被停止並顯示錯誤。' : '',
        sql?.exercises.some(e => e.plan || e.probes?.some(p => p.plan)) ? '有些 SQL 練習還會檢查查詢計畫（EXPLAIN QUERY PLAN）：只看是否用上索引、是否還要額外排序，不看索引的名稱。' : '',
        '網站不會上傳或儲存你的答案；練習不計入學習進度。',
      ].join('')}</p>
      {sql?.exercises.map(e => <SqlExerciseView key={e.id} exercise={e}/>)}
      {er?.exercises.map(e => <ErExerciseView key={e.id} exercise={e}/>)}
      {normalization?.exercises.map(e => <NfExerciseView key={e.id} exercise={e}/>)}
      {transactions?.exercises.map(e => <TxExerciseView key={e.id} exercise={e}/>)}
      {!terminal && ops?.exercises.map(e => <OpsExerciseView key={e.id} exercise={e}/>)}
      {network?.exercises.map(e => <NetworkExerciseView key={e.id} exercise={e} scenes={network.scenes}/>)}
      {terminal?.exercises.map(e => <TerminalExerciseView key={e.id} exercise={e} machines={terminal.machines}/>)}
      {/* CLD15: the choice of a recovery plan is the second half of the last stage, so it follows the terminal exercises. */}
      {terminal && ops?.exercises.map(e => <OpsExerciseView key={e.id} exercise={e}/>)}
      {llm?.exercises.map(e => <LlmExerciseView key={e.id} exercise={e}/>)}
      {ml?.exercises.map(e => <MlExerciseView key={e.id} exercise={e}/>)}
      {agents?.exercises.map(e => <AgentExerciseView key={e.id} exercise={e}/>)}
      {webCode?.exercises.map(e => <WebExerciseView key={e.id} exercise={e}/>)}
      {devops?.exercises.map(e => <DevopsExerciseView key={e.id} exercise={e} content={devops}/>)}
      {models?.exercises.map(e => <ModelExerciseView key={e.id} exercise={e}/>)}
      {!paired && cases?.exercises.map(e => <CaseExerciseView key={e.id} exercise={e} content={cases}/>)}
    </section>
    {paired && cases && <section id="case-exercises" className={styles.block} aria-labelledby="case-exercises-heading">
      <h2 id="case-exercises-heading">個案分析練習</h2>
      <p className={styles.judgeNotice} role="note">{caseExerciseNotice(cases)}網站不會上傳或儲存你的答案；練習不計入學習進度。</p>
      {cases.exercises.map(e => <CaseExerciseView key={e.id} exercise={e} content={cases}/>)}
    </section>}
    <LessonCompletion lessonId={lesson.lessonId} quizTotal={content.quiz.length}
      island={{ id: lesson.islandId, name: island.name, lessonIds: lessons.filter(l => l.islandId === lesson.islandId && l.lessonStatus === 'complete').map(l => l.lessonId), unopened: unopenedCount(lesson.islandId) }}/>
  </>;
}
