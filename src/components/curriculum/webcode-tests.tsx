import type { WebReport, WebTestCase, WebTestSupport } from '@/lib/webcode/lesson';
import { HARNESS_TESTS, testsResult, testsSummary } from '@/lib/webcode/tests-frame';
import { shownText } from './pre-text';
import lesson from './webcode-lesson.module.css';
import styles from './webcode-tests.module.css';

/*
 * W13 (FE-3): what a page with test files adds to the lesson page, in a chunk of its own that the module support loads
 * the first time a page has test files (lib/webcode/modules-frame.ts): the frame's test part and the answer to a tests
 * check (lib/webcode/tests-frame.ts), and this panel beside the preview. Every other page, module pages included, never
 * loads it.
 *
 * The panel shows what the preview's frame ran: each test file, each test passed, failed, unfinished or skipped (in words, with ✓ ✗ ○
 * beside them) with its failure message, and a summary line. It is a status region named after the example or exercise,
 * so the new results are announced when the learner presses 執行 or 檢查 (both run the preview again).
 */
const STATE = { pass: '通過', fail: '失敗', skip: '略過', late: '沒有跑完' } as const;
const MARK = { pass: '✓', fail: '✗', skip: '○', late: '○' } as const;
/** `late`: a test whose real time ran out is not called failed. */
const stateOf = (t: WebTestCase) => t.late ? 'late' : t.state;

export function TestResults({ title, report: preview }: { title: string; report?: Pick<WebReport, 'tests'> }) {
  const report = preview?.tests;
  return <figure className={lesson.file}>
    <figcaption>測試結果（Vitest 與 Testing Library 寫法的教學子集，由本站在預覽的框架裡執行）</figcaption>
    <div className={styles.tests} role="status" aria-label={`${title}：測試結果`}>
      {report === undefined ? <p>正在執行測試…</p>
        : report === null ? <p>測試沒有執行。</p>
        : <>
          <p className={styles.summary}>{testsSummary(report)}</p>
          {report.crashed && <p>測試執行器出錯，這次的結果不完整：<code>{report.crashed}</code></p>}
          <ol className={styles.files}>{report.files.map(f => <li key={f.file}>
            <code>{f.file}</code>
            {f.error && <div className={styles.broken}><span className={styles.mark} aria-hidden>✗</span> 無法執行<pre className={styles.message}>{shownText(f.error)}</pre></div>}
            {f.tests.length > 0 && <ol className={styles.cases}>{f.tests.map((t, i) => <li key={i} data-state={stateOf(t)}>
              <span className={styles.mark} aria-hidden>{MARK[stateOf(t)]}</span> {STATE[stateOf(t)]}：{t.name}
              {t.message && <pre className={styles.message}>{shownText(t.message)}</pre>}
            </li>)}</ol>}
          </li>)}</ol>
        </>}
    </div>
  </figure>;
}

/** The test support the module support hands a page with test files (WebModuleSupport.prepare's `tests`). */
export const TEST_SUPPORT: WebTestSupport = { part: HARNESS_TESTS, result: testsResult, Panel: TestResults };
