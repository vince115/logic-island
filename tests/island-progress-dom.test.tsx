// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IslandProgress } from '@/components/curriculum/progress';
import { islands, lessons } from '@/content/curriculum';
import { catalogCounts, lessonsOfIsland, unopenedCount } from '@/content/world/catalog';
import { STORAGE_KEY } from '@/lib/progress';

/*
 * 2026-12-08 (KNOWN_ISSUES P2): an island whose published lessons are all completed while more are planned said
 * 「〇〇島全部完成！」. The banner now keeps learning progress (completed of the open lessons) apart from publication
 * progress (the approved lessons not open yet): 「已完成所有目前開放的課程」 with the planned count, and 「全部完成！」 only
 * once the whole approved curriculum is open and completed. Counts come from the registry, never from this file.
 */
const AT = '2026-12-08T10:00:00.000Z';
const complete = (ids: string[]) => localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1,
  lessons: Object.fromEntries(ids.map(id => [id, { startedAt: AT, readAt: AT, quiz: { correct: 5, total: 5, at: AT }, completedAt: AT }])) }));
const openIds = (islandId: string) => lessons.filter(l => l.islandId === islandId && l.lessonStatus === 'complete').map(l => l.lessonId);
const banner = (el: HTMLElement) => el.querySelector('p')!;
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('IslandProgress: the three counts', () => {
  it('nothing open: says so and how many are planned, with no bar and no completion', () => {
    const { container } = render(<IslandProgress name="機器學習島" lessonIds={[]} unopened={25}/>);
    expect(banner(container).dataset.state).toBe('none');
    expect(container.textContent).toBe('機器學習島：尚未開放課程25 堂規劃中');
    expect(container.querySelector('[aria-hidden]')).toBeNull();
    expect(container.querySelector('strong')).toBeNull();
  });

  it('learning on a partly open island: progress over the open lessons, the planned ones named apart', () => {
    complete(['SA01', 'SA02']);
    const { container } = render(<IslandProgress name="系統分析島" lessonIds={['SA01', 'SA02', 'SA03']} unopened={17}/>);
    expect(banner(container).dataset.state).toBe('learning');
    expect(container.textContent).toContain('系統分析島：已完成 2／3 堂');
    expect(container.textContent).toContain('目前開放 3 堂，另有 17 堂規劃中');
    expect(container.querySelector('strong')).toBeNull();
    expect(banner(container).dataset.complete).toBeUndefined();
  });

  it('every open lesson completed while lessons are planned: 已完成所有目前開放的課程 and the planned count, never 全部完成', () => {
    complete(['SA01', 'SA02', 'SA03']);
    const { container } = render(<IslandProgress name="系統分析島" lessonIds={['SA01', 'SA02', 'SA03']} unopened={17} completeText="不應出現"/>);
    expect(banner(container).dataset.state).toBe('open-complete');
    expect(container.querySelector('strong')!.textContent).toBe('已完成所有目前開放的課程');
    expect(container.textContent).toContain('還有 17 堂規劃中');
    expect(container.textContent).not.toMatch(/全部完成|不應出現/);
    expect(banner(container).dataset.complete).toBeUndefined();
  });

  it('the whole approved curriculum open and completed: 全部完成 (or the caller\'s text), nothing planned named', () => {
    complete(['UI01', 'UI02']);
    const { container, rerender } = render(<IslandProgress name="UI 設計島" lessonIds={['UI01', 'UI02']}/>);
    expect(banner(container).dataset.state).toBe('complete');
    expect(banner(container).dataset.complete).toBe('true');
    expect(container.querySelector('strong')!.textContent).toBe('UI 設計島全部完成！');
    expect(container.textContent).not.toContain('規劃中');
    rerender(<IslandProgress name="全部課程" lessonIds={['UI01', 'UI02']} unopened={0} completeText="2 堂課全部完成！"/>);
    expect(container.querySelector('strong')!.textContent).toBe('2 堂課全部完成！');
  });

  it('counts only the open lessons and leaves the stored record as it was', () => {
    complete(['SA01', 'SA02', 'SA03', 'SA20']);
    const before = localStorage.getItem(STORAGE_KEY);
    const { container } = render(<IslandProgress name="系統分析島" lessonIds={['SA01', 'SA02', 'SA03']} unopened={17}/>);
    expect(container.textContent).toContain('已完成 3／3 堂');
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
  });
});

describe('IslandProgress on the registry\'s islands', () => {
  it('the unopened count is the approved lessons minus the open ones, island by island and in all', () => {
    for (const island of islands) expect(unopenedCount(island.id), island.id).toBe(lessonsOfIsland(island.id).length - openIds(island.id).length);
    const counts = catalogCounts();
    expect(unopenedCount()).toBe(counts.total - counts.complete);
  });

  // The islands the issue named (SA, MIS, LLM, GEN partly open; UI and IXD fully open) and every other open island.
  const named = ['systems-analysis', 'information-systems', 'large-language-models', 'generative-ai', 'ui-design', 'interaction-design'];
  it.each([...named, ...islands.map(i => i.id).filter(id => !named.includes(id))])('%s: finishing every open lesson reads as the registry says', id => {
    const island = islands.find(i => i.id === id)!, open = openIds(id), unopened = unopenedCount(id);
    expect(open.length, id).toBeGreaterThan(0);
    complete(open);
    const { container } = render(<IslandProgress name={island.name} lessonIds={open} unopened={unopened}/>);
    expect(container.textContent).toContain(`${island.name}：已完成 ${open.length}／${open.length} 堂`);
    if (unopened > 0) {
      expect(banner(container).dataset.state).toBe('open-complete');
      expect(container.textContent).toContain(`還有 ${unopened} 堂規劃中`);
      expect(container.textContent).not.toContain('全部完成');
    } else {
      expect(banner(container).dataset.state).toBe('complete');
      expect(container.textContent).toContain(`${island.name}全部完成！`);
    }
  });
});
