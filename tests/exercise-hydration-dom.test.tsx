// @vitest-environment jsdom
import { act, type ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DevopsExerciseBox } from '@/components/curriculum/devops-exercise';
import { ErBuilder } from '@/components/curriculum/er-builder';
import { EXERCISE_LOADING, LOADING_BAR, QUIZ_LOADING } from '@/components/curriculum/hydration-gate';
import { LlmExerciseBox } from '@/components/curriculum/llm-explorer';
import { MlExerciseBox } from '@/components/curriculum/ml-exercise';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { NetworkExerciseBox } from '@/components/curriculum/network-protocol';
import { NfExerciseBox } from '@/components/curriculum/normalization-workbench';
import { OpsExerciseBox } from '@/components/curriculum/ops-explorer';
import { Quiz } from '@/components/curriculum/quiz';
import { SqlChecker } from '@/components/curriculum/sql-playground';
import { TerminalExerciseBox } from '@/components/curriculum/terminal-lesson';
import { TxExerciseBox } from '@/components/curriculum/txn-explorer';
import { WebDesignView } from '@/components/curriculum/webcode-controls';
import { WEB_DESIGN_SHELL, WebExerciseBox } from '@/components/curriculum/webcode-lesson';
import { curriculum, lessons } from '@/content/curriculum';
import { sqlCheckSpec, type LessonContent } from '@/content/curriculum/schema';
import { isHtmlFragment, isPanel } from '@/lib/webcode/controls';

/*
 * FIX-HYDRATION (2026-12-12): every exercise and the concept quiz are rendered on the server, and until React hydrates
 * them a press or an answer is shown but not React's (KNOWN_ISSUES 「水合之前的操作會遺失」; a quiz, a real form, would
 * even be submitted by the browser, and text typed into an editor is put back to the starter when React attaches). As
 * the case-analysis board does since MIS-3a (case-board-hydration-dom.test.tsx), each exercise's controls are in one
 * disabled fieldset described by a note until then; the quiz keeps its structure (one fieldset per question, which e2e
 * tests count), so each question and its button are disabled and described by the note. Each kind of exercise on the
 * first lesson that has one: the server HTML has every control disabled by something described by the note; hydrating
 * it keeps the server's nodes, raises no recoverable error, and enables everything that is not disabled on its own.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function first<T>(pick: (c: LessonContent) => readonly T[] | undefined, ok: (x: T) => boolean = () => true): T {
  for (const l of lessons) { const found = pick(curriculum.contents[l.lessonId]!)?.find(ok); if (found) return found; }
  throw new Error('no lesson has one');
}
function lessonOf(pick: (c: LessonContent) => unknown): LessonContent {
  const l = lessons.find(x => pick(curriculum.contents[x.lessonId]!));
  if (!l) throw new Error('no lesson has one');
  return curriculum.contents[l.lessonId]!;
}

const sql = first(c => c.sql?.exercises), er = first(c => c.er?.exercises);
const network = lessonOf(c => c.network?.exercises.length).network!, terminal = lessonOf(c => c.terminal?.exercises.length).terminal!;
const devops = lessonOf(c => c.devops?.exercises.length).devops!;
const quizLesson = lessons[0];
const boxes: [string, () => ReactElement, string][] = [
  ['model', () => <ModelEditor exercise={first(c => c.models?.exercises)}/>, EXERCISE_LOADING],
  ['web-code files', () => <WebExerciseBox exercise={first(c => c.webCode?.exercises, x => !x.design)}/>, EXERCISE_LOADING],
  // A design exercise is loaded on demand (webcode-lesson.tsx), so these two are rendered from webcode-controls.tsx.
  ['web-code design panel', () => <WebDesignView exercise={first(c => c.webCode?.exercises, x => isPanel(x.design))} shell={WEB_DESIGN_SHELL}/>, EXERCISE_LOADING],
  ['web-code html fragment', () => <WebDesignView exercise={first(c => c.webCode?.exercises, x => !!x.design && isHtmlFragment(x.design))} shell={WEB_DESIGN_SHELL}/>, EXERCISE_LOADING],
  ['sql', () => <SqlChecker id={sql.id} dataset={sql.dataset} spec={sqlCheckSpec(sql)} starter={sql.starter}/>, EXERCISE_LOADING],
  ['er', () => <ErBuilder exercise={{ id: er.id, terms: er.terms, answer: er.answer, accept: er.accept, termHints: er.termHints }}/>, EXERCISE_LOADING],
  ['normalization', () => <NfExerciseBox exercise={first(c => c.normalization?.exercises)}/>, EXERCISE_LOADING],
  ['transactions', () => <TxExerciseBox exercise={first(c => c.transactions?.exercises)}/>, EXERCISE_LOADING],
  ['ops', () => <OpsExerciseBox exercise={first(c => c.ops?.exercises)}/>, EXERCISE_LOADING],
  ['network', () => <NetworkExerciseBox exercise={network.exercises[0]} scenes={network.scenes}/>, EXERCISE_LOADING],
  ['terminal', () => <TerminalExerciseBox exercise={terminal.exercises[0]} machines={terminal.machines}/>, EXERCISE_LOADING],
  ['llm', () => <LlmExerciseBox exercise={first(c => c.llm?.exercises)}/>, EXERCISE_LOADING],
  ['ml', () => <MlExerciseBox exercise={first(c => c.ml?.exercises)}/>, EXERCISE_LOADING],
  ['devops', () => <DevopsExerciseBox exercise={devops.exercises[0]} content={devops}/>, EXERCISE_LOADING],
  ['quiz', () => <Quiz lessonId={quizLesson.lessonId} questions={curriculum.contents[quizLesson.lessonId]!.quiz}/>, QUIZ_LOADING],
];

const mounted: { root?: Root; container: HTMLElement }[] = [];
afterEach(() => {
  for (const m of mounted.splice(0)) { if (m.root) act(() => m.root!.unmount()); m.container.remove(); }
  vi.restoreAllMocks();
  localStorage.clear();
});
const container = (html: string) => { const c = document.createElement('div'); c.innerHTML = html; document.body.append(c); mounted.push({ container: c }); return c; };
const controlsOf = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('select, input, button, textarea')];
/** What disables a control: the disabled fieldset around it, or the control itself. */
const disabler = (el: HTMLElement) => el.closest<HTMLElement>('fieldset[disabled]') ?? el;
const noteOf = (c: HTMLElement, loading: string) => [...c.querySelectorAll('p')].filter(p => p.textContent === loading);

describe('the server HTML (before hydration)', () => {
  it.each(boxes)('%s: every control is disabled by something described by the loading note', (_, box, loading) => {
    const c = container(renderToString(box()));
    const controls = controlsOf(c), notes = noteOf(c, loading);
    expect(notes).toHaveLength(1);
    // CLICK-LOST-A: what one sees, the same bar for every part; a screen reader has the note.
    expect([...c.querySelectorAll('[data-loading-bar]')].map(b => [b.textContent, b.getAttribute('aria-hidden'), b.previousElementSibling])).toEqual([[LOADING_BAR, 'true', notes[0]]]);
    expect(controls.length).toBeGreaterThan(0);
    for (const el of controls) {
      expect(el.matches(':disabled'), el.outerHTML.slice(0, 90)).toBe(true);
      expect(disabler(el).hasAttribute('disabled'), el.outerHTML.slice(0, 90)).toBe(true);
      expect(disabler(el).getAttribute('aria-describedby'), el.outerHTML.slice(0, 90)).toBe(notes[0].id);
    }
  });
  it.each(boxes.filter(([name]) => name !== 'quiz'))('%s: one fieldset, which adds nothing to the layout', (_, box) => {
    const c = container(renderToString(box()));
    const gates = new Set(controlsOf(c).map(disabler));
    expect(gates.size).toBe(1);
    const [gate] = gates;
    expect(gate.tagName).toBe('FIELDSET');
    expect(gate.hasAttribute('data-hydration-gate')).toBe(true);
  });
});

describe('hydrating the server HTML', () => {
  it.each(boxes)('%s: no recoverable error, the same nodes, then enabled without the note', async (_, box, loading) => {
    const c = container(renderToString(box()));
    const before = controlsOf(c), errors: unknown[] = [];
    const consoleError = vi.spyOn(console, 'error');
    await act(async () => { mounted.at(-1)!.root = hydrateRoot(c, box(), { onRecoverableError: e => errors.push(e) }); });
    expect(errors).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
    // Hydrated, not rendered again: the server's controls are the ones React kept.
    expect(controlsOf(c).slice(0, before.length)).toEqual(before);
    expect(c.querySelector('[aria-describedby$="-loading"], [aria-describedby="quiz-loading"]')).toBeNull();
    expect(c.textContent).not.toContain(loading);
    expect(c.querySelector('[data-loading-bar]')).toBeNull();
    // Only controls disabled on their own remain so.
    for (const el of controlsOf(c)) if (el.matches(':disabled')) expect(el.hasAttribute('disabled'), el.outerHTML.slice(0, 90)).toBe(true);
  });
});
