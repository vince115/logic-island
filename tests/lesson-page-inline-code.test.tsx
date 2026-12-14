// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderToReadableStream } from 'react-dom/server.edge';
import { curriculum, lessons } from '@/content/curriculum';
import { LessonPage } from '@/components/curriculum/lesson-page';
import { literalBackticks } from './support/literal-backtick';

// ML01–ML25's acceptance on the public site (2026-12-14): several parts of the lesson page printed a sentence as it is
// written, so inline code showed its backticks. Each lesson here holds one in the part named;
// tests/load-gates.test.tsx, which draws every published lesson, looks for a backtick in all of them.
describe('inline code on the lesson page is drawn as code, not between backticks', () => {
  it.each([
    ['D02', 'a table head, a callout title, an exercise limit', (c: Content) => [...c.sections.flatMap(s => s.blocks.flatMap(b => b.type === 'table' ? b.head : b.type === 'callout' ? [b.title] : [])), ...c.exercises.flatMap(e => e.constraints)]],
    ['A06', 'an example title, a test note', (c: Content) => [...c.examples.map(e => e.title), ...c.exercises.flatMap(e => e.tests.map(t => t.note))]],
    ['ML25', 'an example description', (c: Content) => c.examples.map(e => e.description)],
    ['ML23', 'a sample note', (c: Content) => c.exercises.flatMap(e => e.samples.map(s => s.note))],
    ['ML14', 'the rule for wrong input', (c: Content) => c.exercises.map(e => e.errorPolicy ?? '')],
  ] as const)('%s: %s', async (id, _part, sentences) => {
    const marked = sentences(curriculum.contents[id]!).filter(s => s.includes('`'));
    expect(marked.length).toBeGreaterThan(0);
    const stream = await renderToReadableStream(<LessonPage lesson={lessons.find(l => l.lessonId === id)!}/>, { progressiveChunkSize: Infinity }), page = document.createElement('div');
    await stream.allReady;
    page.innerHTML = await new Response(stream).text();
    expect(literalBackticks(page)).toEqual([]);
    const codes = new Set([...page.querySelectorAll('code')].map(c => c.textContent));
    for (const sentence of marked) for (const code of sentence.split('`').filter((_, i) => i % 2)) expect(codes, sentence).toContain(code);
  });
});
type Content = NonNullable<(typeof curriculum.contents)['ML25']>;
