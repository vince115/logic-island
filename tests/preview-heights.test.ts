import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import type { LessonId } from '@/content/curriculum/schema';
import type { WebLessonContent } from '@/lib/webcode/lesson';
import { PREVIEW_WIDTHS, previewPlace, type PreviewHeight } from '@/lib/webcode/preview-heights';
import { combine, engineDifferences, fontDifferences, heightsText } from '../scripts/preview-heights/combine';
import { asOnLinux, LINUX } from '../scripts/preview-heights/linux-fonts';
import { changedLessons, DRAWING_FILES, heightAt, HALF_A_BUTTON, movedBy, NOT_DRAWN, plainCode, previewMark, previewsOf, QUICK_LOOK, sharedMark, slowestAnswer, slowestTimer, staleMessage } from '../scripts/preview-heights/marks';
import type { Engine } from '../scripts/preview-heights/measure';

/*
 * CLICK-LOST-B (2026-12-15): a web-code preview is as tall from the start as it will be once its page has run, so nothing
 * below it moves while the lesson loads. The heights are measured in browsers (pnpm preview-heights) and kept in
 * preview-heights.json. These tests open no browser: they say whether a preview changed since it was measured, the same on
 * every platform. Whether the heights are right is e2e/preview-heights.spec.ts.
 */
const FILE = 'src/content/curriculum/preview-heights.json';
const web = lessons.filter(l => curriculum.contents[l.lessonId]?.webCode);
const previews = web.flatMap(l => previewsOf(curriculum.contents[l.lessonId]!.webCode!).map(p => ({ lesson: l, ...p })));
type Data = { shared: string; widths: number[]; previews: Record<string, PreviewHeight & { mark: string }> };
const data = (): Data => existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) as Data : { shared: '', widths: [], previews: {} };

describe('the heights kept for the web-code previews', () => {
  it('are there for every preview and for nothing else', () => {
    expect(previews.length).toBeGreaterThan(700);
    expect(new Set(previews.map(p => p.id)).size, 'two previews with one id').toBe(previews.length);
    expect(Object.keys(data().previews).sort()).toEqual(previews.map(p => p.id).sort());
  });
  it.each(web.map(l => [l.lessonId, l] as const))('%s: none is of a preview that has changed since', (_, lesson) => {
    const kept = data().previews, changed = previews.filter(p => p.lesson === lesson && kept[p.id]?.mark !== p.mark);
    expect(changed.length, staleMessage(lesson)).toBe(0);
  });
  it('none is from before a change of the code that draws the previews', () => {
    expect(data().shared, staleMessage()).toBe(sharedMark());
  });
  it('were measured at the widths the styles pick from', () => {
    // The heights are by position: with other widths each would be taken for another width's.
    expect(data().widths, staleMessage('widths')).toEqual([...PREVIEW_WIDTHS]);
  });
  it('are whole pixels, one for each width or fewer, and the frame of a preview that is drawn smaller', () => {
    for (const [id, p] of Object.entries(data().previews)) {
      expect(p.heights.length, id).toBeGreaterThan(0);
      expect(p.heights.length, id).toBeLessThanOrEqual(PREVIEW_WIDTHS.length);
      for (const n of [...p.heights, ...(p.drawn ?? [])]) expect(Number.isInteger(n) && n > 0 && n < 8000, `${id}: ${n}`).toBe(true);
    }
    expect(previews.filter(p => p.widths?.length).map(p => p.id).filter(id => !data().previews[id]?.drawn), 'has `widths`, and no frame size').toEqual([]);
  });
});

describe('which lessons to measure again', () => {
  const kept = { shared: 's', widths: [...PREVIEW_WIDTHS], previews: { a1: { mark: 'm1', heights: [100] }, b1: { mark: 'm2', heights: [100] } } };
  const now = [{ lesson: 'A', id: 'a1', mark: 'm1' }, { lesson: 'B', id: 'b1', mark: 'changed' }, { lesson: 'C', id: 'c1', mark: 'new' }];
  it('those with a preview that changed or is new', () => {
    expect([...changedLessons(kept, now)].sort()).toEqual(['B', 'C']);
  });
  it('all of them when the heights were measured at other widths', () => {
    expect([...changedLessons({ ...kept, widths: [224, 650] }, now)].sort()).toEqual(['A', 'B', 'C']);
    expect([...changedLessons({ shared: 's', previews: kept.previews } as never, now)].sort()).toEqual(['A', 'B', 'C']);
  });
  it('say so in a way that asks for all of them', () => {
    expect(staleMessage('widths')).toContain('pnpm preview-heights --all');
  });
  it('first look at widths that are measured, the narrowest, a phone’s and a computer’s, after a change of the code that draws them', () => {
    // Another width would be compared with the height of the measured one before it, and differ.
    expect(QUICK_LOOK).toHaveLength(3);
    // A change that shows only where the place is narrow (FE-NARROW: 27 previews, at 144 to 181 px) is seen there.
    expect(QUICK_LOOK[0]).toBe(PREVIEW_WIDTHS[0]);
    for (const w of QUICK_LOOK) expect(PREVIEW_WIDTHS).toContain(w);
  });
});

describe('the mark of a preview', () => {
  const example = curriculum.contents.WEB03!.webCode!.examples[0];
  const mark = previewMark(example);
  it('changes with what its page is made of', () => {
    expect(previewMark({ ...example, files: { ...example.files, html: `${example.files.html} ` } })).not.toBe(mark);
    expect(previewMark({ ...example, height: 333 })).not.toBe(mark);
    expect(previewMark({ ...example, widths: [320] })).not.toBe(mark);
    expect(previewMark({ ...example, setup: { storage: { a: '1' } } })).not.toBe(mark);
  });
  it('does not change with the words around it', () => {
    expect(previewMark({ ...example, title: 'x', description: 'x', observe: [] })).toBe(mark);
  });
  it('takes an exercise as it is first shown: its fixed files and the starter, not the solution', () => {
    const exercise = curriculum.contents.WEB03!.webCode!.exercises[0], first = previewMark(exercise);
    expect(previewMark({ ...exercise, solution: { html: 'x' }, steps: [], mistakes: [], hints: [], statement: 'x' })).toBe(first);
    expect(previewMark({ ...exercise, starter: { ...exercise.starter, html: 'x' } })).not.toBe(first);
  });
});

describe('the mark of the code that draws the previews', () => {
  it('is the same when only comments and spacing change', () => {
    expect(plainCode('a.ts', '// one\nexport const a = 1; /* two */\n\n\nexport   const b = `x // y`;')).toBe(plainCode('a.ts', 'export const a = 1;\nexport const b = `x // y`;'));
    expect(plainCode('a.css', '/* one */\n.a {\n  color: red;\n}')).toBe(plainCode('a.css', '.a { color: red; }'));
    expect(plainCode('a.tsx', 'export const a = <p>{/* one */}x</p>;')).toBe(plainCode('a.tsx', 'export const a = <p>x</p>;'));
  });
  it('is another when the code changes', () => {
    expect(plainCode('a.ts', 'export const a = 1;')).not.toBe(plainCode('a.ts', 'export const a = 2;'));
    expect(plainCode('a.ts', 'export const b = `x // y`;')).not.toBe(plainCode('a.ts', 'export const b = `x // z`;'));
    expect(plainCode('a.css', '.a { color: red; }')).not.toBe(plainCode('a.css', '.a { color: blue; }'));
  });
  it('covers every web-code file, or says why one draws nothing in a preview', () => {
    const files = [...readdirSync('src/lib/webcode').map(f => `src/lib/webcode/${f}`), ...readdirSync('src/components/curriculum').filter(f => f.startsWith('webcode-')).map(f => `src/components/curriculum/${f}`)];
    expect([...DRAWING_FILES, ...Object.keys(NOT_DRAWN)].sort()).toEqual(files.sort());
    for (const why of Object.values(NOT_DRAWN)) expect(why.length).toBeGreaterThan(10);
  });
});

describe('the message when a preview changed', () => {
  it('names the lesson and the command', () => {
    expect(staleMessage(web.find(l => l.lessonId === 'WEB03')!)).toBe('WEB03「文字、連結、圖片與媒體」的預覽改過，預留的高度是舊的。請執行 `pnpm preview-heights WEB03`，並提交 `src/content/curriculum/preview-heights.json`。');
    expect(staleMessage()).toBe('畫出預覽的共用程式改過，預留的高度可能是舊的。請執行 `pnpm preview-heights --all`，並提交 `src/content/curriculum/preview-heights.json`。');
  });
});

describe('the room a preview gets', () => {
  it('is one number per width, and none where it repeats', () => {
    expect(previewPlace({ heights: [812, 640, 640, 600] })).toEqual({ '--ph0': '812px', '--ph1': '640px', '--ph3': '600px' });
  });
  it('adds the frame of a preview that is drawn smaller: its height, and how tall it is for each pixel of width', () => {
    expect(previewPlace({ heights: [200], drawn: [642, 1024] })).toEqual({ '--ph0': '200px', '--pf': '642px', '--pr': '0.6257' });
  });
  it('is nothing for a preview without heights', () => {
    expect(previewPlace(undefined)).toBeUndefined();
  });
  it('is read by the styles at the widths that were measured, a width without its own height taking the one before', () => {
    const css = readFileSync('src/components/curriculum/webcode-lesson.module.css', 'utf8');
    expect([...css.matchAll(/@container web-preview \(min-width: (\d+)px\)/g)].map(m => Number(m[1]))).toEqual(PREVIEW_WIDTHS.slice(1));
    expect(css).toContain('.kept { --q0: var(--ph0, 0px); --ph: var(--q0);');
    for (const [i, w] of PREVIEW_WIDTHS.entries()) if (i)
      expect(css).toContain(`@container web-preview (min-width: ${w}px) { .kept { --q${i}: var(--ph${i}, var(--q${i - 1})); --ph: var(--q${i}); } }`);
  });
  it('is kept beside the preview, not around it: the only size container holds nothing but the height', () => {
    // WebKit at times lays out a frame inside a size container at no width first, and a grid in its page keeps the rows
    // of that layout: RWD06's frame was 108 px too tall in 11 of 160 loads, in none without the container (2026-12-15).
    const css = readFileSync('src/components/curriculum/webcode-lesson.module.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect([...css.matchAll(/([^{}]+)\{[^}]*\bcontainer(?:-type)?\s*:/g)].map(m => m[1].trim())).toEqual(['.ruler']);
  });
});

describe('the heights from what was measured', () => {
  const row = (engine: Engine, width: number, height: number, drawn?: [number, number]) => ({ id: 'a', engine, width, height, ...(drawn ? { drawn } : {}) });
  it('are the tallest of the three at each width: the two browsers, and Chromium with the fonts of Linux', () => {
    const at = (chromium: number, webkit: number, linux: number) => combine([row('chromium', 224, chromium), row('webkit', 224, webkit), row('linux', 224, linux)], [224]).a.heights;
    expect([at(330, 300, 310), at(300, 330, 310), at(300, 310, 330)]).toEqual([[330], [330], [330]]);
  });
  it('are written without repeats at the end', () => {
    expect(combine([row('chromium', 224, 300), row('webkit', 224, 310), row('webkit', 264, 280), row('chromium', 264, 290), row('chromium', 279, 290), row('webkit', 279, 288), row('linux', 224, 300), row('linux', 264, 280), row('linux', 279, 290)], [224, 264, 279])).toEqual({ a: { heights: [310, 290] } });
  });
  it('have the frame of a preview that is drawn smaller once, for every width', () => {
    expect(combine([row('chromium', 224, 60, [402, 800]), row('webkit', 224, 62, [408, 800]), row('linux', 224, 61, [405, 800])], [224])).toEqual({ a: { heights: [62], drawn: [408, 800] } });
  });
  it('refuse a frame drawn smaller that is not as tall at every width in one browser: it is drawn at its own width', () => {
    expect(combine([row('chromium', 224, 60, [402, 800]), row('webkit', 224, 62, [402, 800]), row('chromium', 264, 58, [403, 800]), row('webkit', 264, 60, [404, 800]), row('linux', 224, 60, [402, 800]), row('linux', 264, 58, [402, 800])], [224, 264])).toEqual({ a: { heights: [62, 60], drawn: [404, 800] } });
    expect(() => combine([row('chromium', 224, 60, [402, 800]), row('webkit', 224, 62, [402, 800]), row('chromium', 264, 58, [402, 800]), row('webkit', 264, 60, [474, 800]), row('linux', 224, 60, [402, 800]), row('linux', 264, 58, [402, 800])], [224, 264])).toThrow(/a.*webkit.*402.*474/);
  });
  it('refuse a width that one of the three did not measure', () => {
    expect(() => combine([row('chromium', 224, 300)], [224])).toThrow('a');
    expect(() => combine([row('chromium', 224, 300), row('webkit', 224, 300)], [224])).toThrow(/linux.*224/);
    expect(() => combine([row('chromium', 224, 300), row('webkit', 224, 300), row('linux', 224, 300)], [224, 264])).toThrow('264');
  });
  it('say, one preview at a time, where the two browsers are further apart than half a button, the furthest first', () => {
    const b = (engine: Engine, width: number, height: number) => ({ ...row(engine, width, height), id: 'b' });
    expect(engineDifferences([row('chromium', 224, 300), row('webkit', 224, 330), row('chromium', 264, 400), row('webkit', 264, 300), row('chromium', 279, 300), row('webkit', 279, 310),
      b('chromium', 224, 300), b('webkit', 224, 340), b('chromium', 264, 300), b('webkit', 264, 300)]))
      .toEqual([{ id: 'a', most: 100, widths: [{ width: 224, chromium: 300, webkit: 330 }, { width: 264, chromium: 400, webkit: 300 }] }, { id: 'b', most: 40, widths: [{ width: 224, chromium: 300, webkit: 340 }] }]);
  });
  it('say where the fonts of Linux make a preview taller than both browsers here by more than half a button', () => {
    const of = (id: string, width: number, chromium: number, webkit: number, linux: number) => [row('chromium', width, chromium), row('webkit', width, webkit), row('linux', width, linux)].map(r => ({ ...r, id }));
    expect(fontDifferences([...of('a', 224, 300, 310, 332), ...of('a', 264, 300, 310, 333), ...of('a', 279, 340, 300, 360), ...of('b', 224, 300, 300, 340), ...of('c', 224, 300, 300, 250)]))
      .toEqual([{ id: 'b', most: 40, widths: [{ width: 224, here: 300, linux: 340 }] }, { id: 'a', most: 23, widths: [{ width: 264, here: 310, linux: 333 }] }]);
    const frame = (engine: Engine, height: number) => row(engine, 224, 60, [height, 800]);
    expect(fontDifferences([frame('chromium', 400), frame('webkit', 400), frame('linux', 423)])).toEqual([{ id: 'a', most: 23, widths: [{ width: 224, here: 460, linux: 483 }] }]);
  });
  it('are written with one line for each preview', () => {
    const file = { shared: 'x', widths: [224, 264], previews: { a: { mark: 'm', heights: [310, 290] }, b: { mark: 'n', heights: [62], drawn: [408, 800] as [number, number] } } };
    expect(heightsText(file).split('\n')).toHaveLength(8);
    expect(JSON.parse(heightsText(file))).toEqual(file);
  });
  it('give the height at any width: that of the widest measured one that fits, and the drawn frame in proportion', () => {
    const [first, second] = PREVIEW_WIDTHS;
    expect([first - 40, first, second - 0.1, second, 900].map(w => heightAt({ heights: [310, 290] }, w))).toEqual([310, 310, 310, 290, 290]);
    expect(heightAt({ heights: [60], drawn: [400, 798] }, 400)).toBe(260);
    expect(heightAt({ heights: [60], drawn: [400, 798] }, 1000)).toBe(460);
  });
});

describe('how far a page moves', () => {
  const heights = { a: { heights: [300] }, b: { heights: [200] } }, at = (a: number, b: number) => movedBy([{ id: 'a', width: 300, height: a }, { id: 'b', width: 300, height: b }], heights);
  it('is what all its previews grew together, and half a button at the most: 22 px pass and 23 do not', () => {
    expect(HALF_A_BUTTON).toBe(22);
    expect([at(322, 200), at(323, 200), at(311, 211), at(312, 211)].map(m => [m.page, m.page > HALF_A_BUTTON])).toEqual([[22, false], [23, true], [22, false], [23, true]]);
  });
  it('is not made up for by a preview that is shorter than its room: that one leaves it', () => {
    expect(at(330, 150)).toEqual({ page: 30, previews: { a: 30, b: -50 } });
  });
});

describe('the fonts of Linux, on another computer', () => {
  it('stand in for what a font list means there, with the Chinese font behind every one', () => {
    const han = `, ${LINUX.han}`;
    expect(asOnLinux('system-ui, sans-serif')).toBe(`Verdana${han}`);
    expect(asOnLinux('-apple-system, "Segoe UI", sans-serif')).toBe(`Verdana${han}`);
    expect(asOnLinux('ui-monospace, SFMono-Regular, Menlo, monospace')).toBe(`Menlo${han}`);
    expect(asOnLinux('sans-serif')).toBe(`Arial${han}`);
    expect(asOnLinux('Arial,"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif')).toBe(`Arial${han}`);
    expect(asOnLinux('serif')).toBe(`"Times New Roman"${han}`);
    // Linux has none of these, so its ordinary font is taken.
    expect(asOnLinux('"PingFang TC", "Microsoft JhengHei"')).toBe(`"Times New Roman"${han}`);
  });
  it('leave alone what takes its font from somewhere else, and what is done already', () => {
    for (const list of ['inherit', 'var(--font-family-sans)', '', asOnLinux('serif')!]) expect(asOnLinux(list)).toBeUndefined();
  });
});

describe('when a preview is measured', () => {
  const of = (id: string) => slowestAnswer(curriculum.contents[id as LessonId]!.webCode!);
  it('only after its pretend server has had the time to answer: an answer, or the pieces of a stream, however late', () => {
    // FE11: the page waits for the recommendations before it shows anything (WEBKIT-PREVIEW: it was measured without them).
    expect(of('FE11')).toBe(1500);
    expect(of('FE14')).toBe(3000);
    expect(of('WEB03')).toBe(0);
    const page = (api: unknown[]) => ({ examples: [{ id: 'a', setup: { api } }], exercises: [] }) as unknown as WebLessonContent;
    expect(slowestAnswer(page([{ path: '/a', delay: 40 }, { path: '/b', responses: [{ body: 1 }, { stream: [{ text: 'x', delay: 200 }, { text: 'y' }] }] }]))).toBe(300);
  });
  it('only after its own timers have run: what a page prints after 2.5 s is part of its height', () => {
    // WEB10's first example prints its last line then, and was measured without it: the page moved by 20 px.
    const timer = (id: string) => slowestTimer(curriculum.contents[id as LessonId]!.webCode!);
    expect(timer('WEB10')).toBeGreaterThanOrEqual(2500); expect(timer('WEB03')).toBe(0);
    const page = (js: string, modules?: Record<string, string>) => ({ examples: [{ id: 'a', files: { html: '', js, ...(modules && { modules }) } }], exercises: [] }) as unknown as WebLessonContent;
    expect(slowestTimer(page("setTimeout(() => { console.log('a, 9000)'); }, 600);"))).toBe(600);
    expect(slowestTimer(page('const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)); await wait(300); await wait(400);'))).toBe(700);
    expect(slowestTimer(page('', { 'App.tsx': 'export const App = () => { setTimeout(close, 900); return <p>1</p>; };' }))).toBe(900);
    // One that goes round has no last time: what it adds every ten seconds is no height a page ends with (KNOWN_ISSUES).
    expect(slowestTimer(page('setInterval(ask, 10000);'))).toBe(0);
  });
});
