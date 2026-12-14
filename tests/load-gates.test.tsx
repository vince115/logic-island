// @vitest-environment jsdom
import { lazy, type ComponentType } from 'react';
import { renderToReadableStream } from 'react-dom/server.edge';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { PAGE_LOADING } from '@/components/curriculum/hydration-gate';
import { LessonPage } from '@/components/curriculum/lesson-page';
import { lessons } from '@/content/curriculum';
import type { LessonMeta } from '@/content/curriculum/schema';
import { literalBackticks } from './support/literal-backtick';

/*
 * FIX-LOAD-GATES (2026-12-12): what a learner can operate before the page's scripts have run (KNOWN_ISSUES 「水合之前的
 * 操作會遺失」). React keeps none of it: text typed into a field is put back to the start, a menu, slider or box shows
 * the new choice while the page goes on calculating with the old one, and a press is lost. So, in the HTML the server sends
 * of every lesson in the registry:
 * - every field, menu, slider and box is disabled. There is no exception; one would be listed here by its component,
 *   with the reason;
 * - a button that is not disabled is of a kind listed below, with the reason an early press does no harm;
 * - one note a page, not one a component, tells a screen reader why (hydration-gate.tsx).
 * The whole page is rendered as the server does, its on-demand parts (next/dynamic) included.
 */
vi.mock('next/dynamic', () => ({
  default: (load: () => Promise<unknown>) => lazy(async () => {
    const part = await load();
    return { default: (typeof part === 'function' ? part : (part as { default: unknown }).default) as ComponentType };
  }),
}));

/** Buttons that stay usable while the page loads: a press then does nothing, changes nothing on the page, and works when pressed again. */
const USABLE: { kind: string; why: string; is: (b: HTMLButtonElement) => boolean }[] = [
  { kind: 'CodeTabs: the language tabs', why: 'the code shown stays the one whose tab is marked', is: b => b.getAttribute('role') === 'tab' },
  { kind: 'CodeTabs, CopyText: copy', why: 'nothing is copied and nothing says it was', is: b => /^複製/.test(b.getAttribute('aria-label') ?? b.textContent!) },
  { kind: 'LivePage: the preview\'s width', why: 'the preview keeps the width that is marked', is: b => b.matches('[role="group"][aria-label$="：預覽寬度"] > button') },
  { kind: 'Stepper', why: 'the step shown stays the one the counter names', is: b => b.matches('[data-step]') },
  { kind: 'NetworkSceneView: a message', why: 'the message shown stays the one that is marked', is: b => b.matches('[data-network-scene] button') },
  { kind: 'SequenceExplorer: run a strategy', why: 'nothing is run and no result is shown', is: b => b.matches('[role="group"][aria-label="資料存取的做法"] > button') },
  { kind: 'TimelineExplorer: step, crash', why: 'the timeline stays at the step its caption names', is: b => !!b.parentElement!.parentElement!.querySelector('caption')?.textContent!.startsWith('時間軸（目前在第') },
];
const seen = new Set<string>();

async function served(lesson: LessonMeta) {
  // Everything in place in the HTML, instead of some parts after it with a script that moves them.
  const stream = await renderToReadableStream(<LessonPage lesson={lesson}/>, { progressiveChunkSize: Infinity, onError: error => { throw error; } });
  await stream.allReady;
  const page = document.createElement('div');
  page.innerHTML = await new Response(stream).text();
  return page;
}
const named = (el: Element) => `${el.tagName.toLowerCase()} 「${(el.getAttribute('aria-label') ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.textContent!).trim().slice(0, 40)}」`;

describe('a lesson before its scripts have run', () => {
  it.each(lessons.map(l => [l.lessonId, l] as const))('%s: no field can be used, a usable button does no harm, and no inline code shows its backticks', { timeout: 30_000 }, async (_, lesson) => {
    const page = await served(lesson);
    const fields = [...page.querySelectorAll<HTMLElement>('input:not([type="hidden"]), select, textarea')].filter(el => !el.matches(':disabled'));
    expect(fields.map(named)).toEqual([]);
    const buttons = [...page.querySelectorAll('button')].filter(b => !b.matches(':disabled'));
    expect(buttons.filter(b => !USABLE.some(k => k.is(b))).map(named)).toEqual([]);
    for (const k of USABLE) if (buttons.some(k.is)) seen.add(k.kind);
    expect([...page.querySelectorAll('p')].filter(p => p.textContent === PAGE_LOADING)).toHaveLength(1);
    expect(literalBackticks(page)).toEqual([]);
  });
  afterAll(() => { expect([...seen].sort(), 'each kind that stays usable is on some lesson').toEqual(USABLE.map(k => k.kind).sort()); });
});
