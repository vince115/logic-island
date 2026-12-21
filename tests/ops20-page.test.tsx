// @vitest-environment jsdom
import { lazy, type ComponentType } from 'react';
import { renderToReadableStream } from 'react-dom/server.edge';
import { describe, expect, it, vi } from 'vitest';
import { LessonPage } from '@/components/curriculum/lesson-page';
import { curriculum, lessons } from '@/content/curriculum';

/*
 * OPS20 is the one lesson with program code and a terminal (OPS_CAPSTONE in schema.ts), and a page with program code did
 * not draw a terminal. Its exercises stand in the order of the stages: the image, the rollout plan and the alert, the programs.
 */
vi.mock('next/dynamic', () => ({
  default: (load: () => Promise<unknown>) => lazy(async () => {
    const part = await load();
    return { default: (typeof part === 'function' ? part : (part as { default: unknown }).default) as ComponentType };
  }),
}));
async function served(id: string) {
  const stream = await renderToReadableStream(<LessonPage lesson={lessons.find(l => l.lessonId === id)!}/>, { progressiveChunkSize: Infinity, onError: error => { throw error; } });
  await stream.allReady;
  const page = document.createElement('div');
  page.innerHTML = await new Response(stream).text();
  return page;
}
const order = (page: Element) => ['quiz', 'terminal-exercises', 'explorer-exercises', 'exercises'].filter(id => page.querySelector(`section#${id}`)).sort((a, b) =>
  page.querySelector(`#${a}`)!.compareDocumentPosition(page.querySelector(`#${b}`)!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
const contents = (page: Element) => [...page.querySelectorAll('nav[aria-label="本課內容"] a')].map(a => a.getAttribute('href'));

describe('the capstone with program code and a terminal', () => {
  it('OPS20: shows the transcript where the text asks for it, and the terminal exercise with its notice', async () => {
    const page = await served('OPS20'), { terminal, exercises, devops } = curriculum.contents.OPS20!;
    const pack = page.querySelector('#ops20-pack')!;
    expect(pack.textContent).toContain(terminal!.examples[0].title);
    expect(pack.textContent).toContain('uid=0(root) gid=0(root) groups=0(root)');
    const part = page.querySelector('section#terminal-exercises')!;
    expect(part.querySelector('[role="note"]')!.textContent).toMatch(/^終端機練習在這個瀏覽器裡的模擬環境執行.*網站不會上傳或儲存你的答案；練習不計入學習進度。$/);
    expect([...part.querySelectorAll('h3')].map(h => h.textContent)).toContain(terminal!.exercises[0].title);
    expect(order(page)).toEqual(['quiz', 'terminal-exercises', 'explorer-exercises', 'exercises']);
    expect(contents(page).slice(-4)).toEqual(['#quiz', '#terminal-exercises', '#explorer-exercises', '#exercises']);
    for (const e of [...exercises, ...devops!.exercises]) expect(page.textContent).toContain(e.title);
  });
  it.each(['OPS12', 'CN18'])('%s: a lesson without both keeps its order and has no terminal part', async id => {
    const page = await served(id);
    expect(page.querySelector('#terminal-exercises')).toBeNull();
    expect(order(page)).toEqual(id === 'OPS12' ? ['quiz', 'exercises', 'explorer-exercises'] : ['quiz', 'exercises']);
    expect(contents(page).slice(-order(page).length)).toEqual(order(page).map(x => `#${x}`));
  });
});
