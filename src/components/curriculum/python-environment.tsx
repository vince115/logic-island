import { Fragment } from 'react';
import { installCommands, PYTHON_ENVIRONMENTS, type PythonEnvironmentId } from '@/content/curriculum/python-environments';
import styles from './curriculum.module.css';

/*
 * PY1 (docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md §4): what a lesson whose Python needs installed packages must say, so
 * that nobody takes the site for a Python runtime: what runs in the browser, which code is only read here, that its
 * output was produced by a real run in CI, and that the exercises run on the learner's own computer.
 */
const versions = (id: PythonEnvironmentId) => PYTHON_ENVIRONMENTS[id].packages.map(p => `${p.name} ${p.version}`).join('、');

export function PythonEnvironmentNotice({ id }: { id: PythonEnvironmentId }) {
  return <aside className={styles.callout} data-tone="note" aria-label="這一課的程式在哪裡執行">
    <strong>這一課的程式在哪裡執行</strong>
    <ul className={styles.list}>
      <li><b>瀏覽器互動</b>：圖表與探索器在這個頁面上直接操作，由網站的 JavaScript 計算。</li>
      <li><b>Python 範例</b>：供閱讀，<b>這個網站不能執行 Python</b>。</li>
      <li><b>CI 驗證</b>：標有這個標籤的 Python 範例都由網站的自動測試實際執行過，輸出和頁面上的相同。</li>
      <li><b>本機練習</b>：程式練習要在自己的電腦上執行，需要安裝 {versions(id)}。</li>
    </ul>
  </aside>;
}

export function PythonExampleLabel({ id }: { id: PythonEnvironmentId }) {
  return <p className={styles.muted}><span className={styles.chip}>Python 範例</span> <span className={styles.chip}>CI 驗證</span> 這裡不能執行；輸出由自動測試以 {versions(id)} 實際執行核對。</p>;
}

export function PythonExerciseNotice({ id }: { id: PythonEnvironmentId }) {
  return <p className={styles.judgeNotice} role="note"><span className={styles.chip}>本機練習</span> 需要 Python {PYTHON_ENVIRONMENTS[id].python} 與這一課的套件。先建立虛擬環境，再安裝：{installCommands(id).map((c, i) => <Fragment key={c}>{i > 0 && '，再執行 '}<code>{c}</code></Fragment>)}</p>;
}
