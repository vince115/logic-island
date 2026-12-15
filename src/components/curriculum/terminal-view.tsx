import { machineState, replay, type TerminalExample, type TerminalMachine } from '@/lib/terminal/lesson';
import { machineTree } from '@/lib/terminal/tree';
import { shownText } from './pre-text';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './terminal-lesson.module.css';

/*
 * LNX-0: what a terminal lesson shows without a console, drawn on the server and nowhere else. It is not in
 * terminal-lesson.tsx because that file runs in the browser, and with it comes the whole simulated shell.
 */

export function TerminalExampleView({ example, machine }: { example: TerminalExample; machine: TerminalMachine }) {
  const { steps } = replay(machine, example.steps.map(s => s.command));
  return <div className={base.example} data-terminal-example={example.id}>
    <h3>{example.title}</h3>
    <p className={base.muted}><Rich text={example.description}/></p>
    <div className={styles.split}>
      <figure className={styles.figure}>
        <figcaption>終端機紀錄（{machine.title}）</figcaption>
        <pre className={styles.transcript}>{example.steps.map((s, i) => <span key={i}>
          <span className={styles.prompt}>{shownText(steps[i].prompt)}</span> <span className={styles.command}>{shownText(s.command)}</span>{'\n'}
          {s.output ? <span className={styles.output}>{shownText(s.output)}{'\n'}</span> : null}
        </span>)}</pre>
      </figure>
      <figure className={styles.figure}>
        <figcaption>執行前的檔案（權限、擁有者:群組）</figcaption>
        <pre className={styles.tree}>{shownText(machineTree(machineState(machine)).join('\n'))}</pre>
      </figure>
    </div>
  </div>;
}

/** A reference solution's commands, one per line after a $ (the prompt is left out: it depends on where each runs). */
export function TerminalCommands({ commands }: { commands: string[] }) {
  return <pre className={styles.transcript}>{commands.map((c, i) => <span key={i}>
    <span className={styles.prompt} aria-hidden>$</span> <span className={styles.command}>{shownText(c)}</span>{'\n'}
  </span>)}</pre>;
}
