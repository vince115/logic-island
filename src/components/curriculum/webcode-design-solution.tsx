import { formatValue, isPanel } from '@/lib/webcode/controls';
import type { WebExercise } from '@/lib/webcode/lesson';
import { WebSolution, type WebTokens } from './webcode-lesson';
import lesson from './webcode-lesson.module.css';

/*
 * UI-0 (W18): a panel exercise's reference solution, drawn on the server (no script of its own): the value of each
 * control, said as the panel says it (28px, 700（粗）, #1e3a5f with a swatch beside it, a keyword with its name:
 * anywhere（任何位置都可以斷行）, W18b), whether it differs from the
 * exercise's start, and the CSS the controls make from it (style.css, as the other web-code solutions show their files).
 */
export function WebDesignSolution({ exercise, tokens }: { exercise: WebExercise; tokens?: WebTokens }) {
  const d = exercise.design;
  if (!isPanel(d)) return <WebSolution exercise={exercise} tokens={tokens}/>;
  return <>
    <p>參考解答的控制項設定：</p>
    <ul className={lesson.requests} aria-label={`${exercise.title}：參考解答的控制項設定`}>
      {d.controls.map(c => {
        const value = d.solution[c.id], same = value === d.initial[c.id];
        return <li key={c.id}>
          {c.input === 'color' && typeof value === 'string' && <span aria-hidden style={{ display: 'inline-block', width: '1em', height: '1em', marginRight: 6, verticalAlign: '-0.15em', borderRadius: 3, border: '1px solid var(--border-strong)', background: value }}/>}
          {c.label}：<code>{formatValue(c, value)}</code>{same ? '（和一開始相同）' : `（一開始是 ${formatValue(c, d.initial[c.id])}）`}
        </li>;
      })}
    </ul>
    <WebSolution exercise={exercise} tokens={tokens}/>
  </>;
}
