import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import type { LessonMeta } from '@/content/curriculum/schema';
import { mergeFiles, type WebExample, type WebExercise, type WebLessonContent, type WebResponse } from '@/lib/webcode/lesson';
import { PREVIEW_WIDTHS, type PreviewHeight } from '@/lib/webcode/preview-heights';

/*
 * CLICK-LOST-B: what the heights in preview-heights.json were measured of, as short marks. A preview's mark is made from
 * what its page is made of, so it says whether the preview changed since, without a browser and the same on every platform.
 */
export const HEIGHTS_FILE = 'src/content/curriculum/preview-heights.json';
const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 12);

const WEBCODE = 'src/lib/webcode/', VIEW = 'src/components/curriculum/';
/** The files a preview is drawn by: its frame's document and what runs in it, and the parts of the lesson page around the frame. */
export const DRAWING_FILES = [
  ...['focus-frame', 'frame-page', 'harness', 'lesson', 'live-css', 'loop-guard', 'module-entries', 'modules-frame', 'next-frame', 'next-model', 'preview-heights', 'react-runtime', 'script-policy', 'states-frame', 'stream-frame',
    'tests-frame', 'typescript', 'typescript-check', 'typescript-libs', 'typescript-modules-check', 'typescript-modules-libs', 'typescript-next-libs', 'typescript-tests-libs', 'widen-frame'].map(f => `${WEBCODE}${f}.ts`),
  ...['webcode-lesson.tsx', 'webcode-lesson.module.css', 'webcode-next.tsx', 'webcode-next.module.css', 'webcode-states.tsx', 'webcode-states.module.css', 'webcode-tests.tsx', 'webcode-tests.module.css'].map(f => VIEW + f),
];
/** The other web-code files, and why a change there leaves the previews as tall as they were. */
export const NOT_DRAWN: Record<string, string> = {
  [`${WEBCODE}controls.ts`]: 'makes the CSS of a design panel; the CSS a preview starts with is one of its files, so it is in its own mark',
  [`${WEBCODE}design.ts`]: 'judges the design checks, in a check’s own frame',
  [`${WEBCODE}design-frame.ts`]: 'measures for the design checks, in a check’s own frame',
  [`${WEBCODE}frame.ts`]: 'the frame of a check, which is never shown',
  [`${WEBCODE}frame-scale.ts`]: 'the zoom of a check’s page, which is never shown',
  [`${WEBCODE}turns.ts`]: 'says which frame runs first, not what is in it',
  [`${WEBCODE}typescript-client.ts`]: 'takes questions to the compiler’s worker and answers back',
  [`${WEBCODE}typescript-lazy.ts`]: 'loads the compiler and the module support',
  [`${WEBCODE}typescript.worker.ts`]: 'loads the compiler; what it says is made in typescript-check.ts',
  [`${VIEW}webcode-controls.tsx`]: 'the design panel beside the preview, not the preview',
  [`${VIEW}webcode-controls.module.css`]: 'the design panel beside the preview, not the preview',
  [`${VIEW}webcode-design-solution.tsx`]: 'the reference solution of a design exercise',
};

/** A file without what draws nothing: comments, types and spacing. */
export function plainCode(name: string, text: string): string {
  if (name.endsWith('.css')) return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/ ?([{};,]) ?/g, '$1').trim();
  return ts.transpileModule(text, { fileName: name, compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX, removeComments: true } }).outputText;
}
export const sharedMark = () => hash(DRAWING_FILES.map(f => `${f}\n${plainCode(f, readFileSync(f, 'utf8'))}`).join('\n'));

/** The compiler's messages and React's pages are part of a preview that uses them. */
function versions(files: { ts?: string; modules?: unknown }): string[] {
  const { dependencies, devDependencies } = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
  return [...(files.ts !== undefined || files.modules ? [`typescript ${devDependencies.typescript}`] : []), ...(files.modules ? [`react ${dependencies.react}`, `react-dom ${dependencies['react-dom']}`] : [])];
}
/** What the preview of an example or an exercise is made of, as it is first shown. The words around it are not part of it. */
export function previewMark(of: WebExample | WebExercise): string {
  const files = 'files' in of ? of.files : mergeFiles(of.fixed, of.starter);
  return hash(JSON.stringify([files, of.setup ?? null, of.height ?? null, of.widths ?? null, of.states ?? null, versions(files)]));
}
export const previewsOf = (content: WebLessonContent) => [...content.examples, ...content.exercises].map(p => ({ id: p.id, widths: p.widths, mark: previewMark(p) }));

/** How long the pretend server of a lesson's pages takes for its slowest answer (ms): until then a page may be waiting for it. */
export function slowestAnswer(content: WebLessonContent): number {
  const after = (a: { delay?: number }) => a.delay ?? 100;
  const takes = (a: WebResponse) => a.stream ? a.stream.reduce((ms, piece) => ms + after(piece), 0) : after(a);
  return Math.max(0, ...[...content.examples, ...content.exercises].flatMap(p => p.setup?.api ?? []).flatMap(route => (route.responses ?? [route]).map(takes)));
}

/**
 * How long the timers that a lesson's pages set themselves can take, one after another (ms): what a page prints when the
 * last has run is part of its height. Counted are `setTimeout(…, 600)` and the calls of a page's own
 * `wait = (ms) => new Promise(resolve => setTimeout(resolve, ms))`. `setInterval` goes round and has no last time.
 */
export function slowestTimer(content: WebLessonContent): number {
  const ofCode = (code: string) => {
    const calls: ts.CallExpression[] = [], waits = new Set<string>();
    const walk = (node: ts.Node) => {
      if (ts.isCallExpression(node)) calls.push(node);
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && ts.isArrowFunction(node.initializer)) {
        const [first] = node.initializer.parameters, ms = first && ts.isIdentifier(first.name) ? first.name.text : '';
        if (ms && new RegExp(`setTimeout\\([^;]*,\\s*${ms}\\s*\\)`).test(node.initializer.getText())) waits.add(node.name.text);
      }
      ts.forEachChild(node, walk);
    };
    walk(ts.createSourceFile('page.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
    const ms = (e: ts.Expression | undefined) => e && ts.isNumericLiteral(e) ? Number(e.text) : 0;
    return calls.reduce((sum, c) => {
      const name = ts.isIdentifier(c.expression) ? c.expression.text : ts.isPropertyAccessExpression(c.expression) ? c.expression.name.text : '';
      return sum + (name === 'setTimeout' ? ms(c.arguments[1]) : waits.has(name) ? ms(c.arguments[0]) : 0);
    }, 0);
  };
  return Math.max(0, ...[...content.examples, ...content.exercises].map(p => {
    const files = 'files' in p ? p.files : mergeFiles(p.fixed, p.starter);
    return [files.js, files.ts, ...Object.values(files.modules ?? {})].reduce((sum, code) => sum + (code ? ofCode(code) : 0), 0);
  }));
}

/** What a test says when the heights are older than the preview (no lesson: than the code that draws them all). */
export function staleMessage(lesson?: Pick<LessonMeta, 'lessonId' | 'title'> | 'widths'): string {
  const [what, which] = lesson === 'widths' ? ['量測的寬度改過，預留的高度要全部重新量', '--all']
    : lesson ? [`${lesson.lessonId}「${lesson.title}」的預覽改過，預留的高度是舊的`, lesson.lessonId] : ['畫出預覽的共用程式改過，預留的高度可能是舊的', '--all'];
  return `${what}。請執行 \`pnpm preview-heights ${which}\`，並提交 \`${HEIGHTS_FILE}\`。`;
}

/** After a change of the code that draws the previews, `--all` first measures every lesson at these of the widths, the narrowest, a phone's and a computer's, and measures all again only if a height there changed. */
export const QUICK_LOOK = [144, 279, 408] as const;

/** preview-heights.json: the mark of the code that draws the previews, the widths it was measured at, and each preview's mark and heights, by its id. */
export interface HeightsFile { shared: string; widths: number[]; previews: Record<string, PreviewHeight & { mark: string }> }
/** Whether the file's heights are for the widths the styles pick from: they are by position, so with other widths each would be taken for another width's. */
export const sameWidths = (kept: Pick<HeightsFile, 'widths'>) => JSON.stringify(kept.widths) === JSON.stringify(PREVIEW_WIDTHS);
/** The lessons with a preview that changed or is new since it was measured; all of them when it was measured at other widths. */
export function changedLessons(kept: HeightsFile, now: readonly { lesson: string; id: string; mark: string }[]): Set<string> {
  return new Set(now.filter(p => !sameWidths(kept) || kept.previews[p.id]?.mark !== p.mark).map(p => p.lesson));
}
/** How tall a preview's place is from the start when it is this wide: what the styles make of the kept heights. */
export function heightAt(kept: PreviewHeight, width: number): number {
  const at = Math.max(0, PREVIEW_WIDTHS.findLastIndex(w => w <= width)), own = kept.heights[Math.min(at, kept.heights.length - 1)];
  return own + (kept.drawn ? kept.drawn[0] * Math.min(1, width / (kept.drawn[1] + 2)) : 0);
}

/** Half of a 44 px button: a press in its middle is still on it when the page has moved no more than this. */
export const HALF_A_BUTTON = 22;
/** How far a page's previews push what is below them, from their kept heights to those they have now. A shorter one leaves its room, so it gives nothing back. */
export function movedBy(now: readonly { id: string; width: number; height: number }[], kept: Record<string, PreviewHeight>): { page: number; previews: Record<string, number> } {
  const previews = Object.fromEntries(now.map(p => [p.id, Math.round(p.height - heightAt(kept[p.id], p.width))]));
  return { page: Object.values(previews).reduce((sum, d) => sum + Math.max(0, d), 0), previews };
}
