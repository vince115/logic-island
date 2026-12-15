// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderToReadableStream } from 'react-dom/server.edge';
import { curriculum, lessons } from '@/content/curriculum';
import { LessonPage } from '@/components/curriculum/lesson-page';
import { WEB_FRAMES } from '@/lib/webcode/lesson';

// P1-44: only the lesson page can keep a preview's frame from going to another address. That the rule does so is tested in
// browsers (tests/support/webcode-isolation.ts); here, that the page of every lesson with previews has it.
const policies = async (lesson: (typeof lessons)[number]) => {
  const stream = await renderToReadableStream(<LessonPage lesson={lesson}/>, { progressiveChunkSize: Infinity }), page = document.createElement('div');
  await stream.allReady;
  page.innerHTML = await new Response(stream).text();
  return [...page.querySelectorAll('meta[http-equiv="Content-Security-Policy"]')].map(m => m.getAttribute('content'));
};
const web = lessons.filter(l => curriculum.contents[l.lessonId]?.webCode);

describe('the rule for a lesson\'s frames (P1-44)', () => {
  it('lets a frame be the page it was given and nothing else', () => expect(WEB_FRAMES).toBe('frame-src data:'));
  it.each(web.map(l => [l.lessonId, l] as const))('%s has previews, so its page has the rule once', async (_id, lesson) => expect(await policies(lesson)).toEqual([WEB_FRAMES]));
  it('a lesson without previews has none', async () => expect(await policies(lessons.find(l => !curriculum.contents[l.lessonId]?.webCode && curriculum.contents[l.lessonId])!)).toEqual([]));
});
