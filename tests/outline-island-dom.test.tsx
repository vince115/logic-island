// @vitest-environment jsdom
import { cleanup, render, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PlannedIslandsOf } from '@/components/curriculum/region-overview';
import { LearningNavigation } from '@/components/islands/learning-navigation';
import { getIsland, subjectIslands } from '@/content/world';
import { catalogLessons, lessonsOfIsland } from '@/content/world/catalog';
import { regionIslands } from '@/lib/world/learning-islands';
import { OUTLINE_LESSONS, withOutlineIsland } from './support/outline-island';

/*
 * What an island whose lessons are all outlines says. The browser tests checked it on real islands until AG-1 opened the
 * last one (e2e/regional-world.spec.ts, e2e/p9-prototype.spec.ts, e2e/navigation.spec.ts); the words are checked here.
 */
afterEach(cleanup);

describe('an island that is all outlines', () => {
  it('the support adds it and takes it away again, and leaves the real islands alone', () => {
    const before = JSON.stringify([subjectIslands, catalogLessons]);
    expect(withOutlineIsland(island => [getIsland(island.id)?.status, lessonsOfIsland(island.id).length])).toEqual(['planned', OUTLINE_LESSONS]);
    expect(() => withOutlineIsland(() => { throw new Error('stop'); })).toThrow('stop');
    expect(getIsland('outline-island')).toBeUndefined(); expect(JSON.stringify([subjectIslands, catalogLessons])).toBe(before);
  });

  it('the island list of a region map: 規劃中 and its count, one link to its outline, nothing that reads as open', () => {
    const islands = withOutlineIsland(() => regionIslands('ai'));
    const { container, getByRole } = render(<LearningNavigation islands={islands} selectedId="outline-island" onSelect={() => {}} listMode/>);
    expect(container.querySelector('[data-island-choice="outline-island"]')!.textContent).toContain(`規劃中 預計 ${OUTLINE_LESSONS} 堂`);
    const detail = getByRole('region', { name: '大綱測試島教材入口' }), links = within(detail).getAllByRole('link');
    expect(detail.textContent).toContain(`規劃中預計 ${OUTLINE_LESSONS} 堂，尚未開放課程`);
    expect(links.map(a => [a.textContent, a.getAttribute('href')])).toEqual([['查看課程大綱', '/regions/ai#island-outline-island']]);
    expect(detail.textContent).not.toMatch(/已開放|已完成|進行中/);
    expect(container.querySelectorAll('a[href^="/curriculum"], a[href^="/learn"]')).toHaveLength(0);
    // Every real island of the region is open: none of them says 規劃中.
    for (const choice of container.querySelectorAll('[data-island-choice]:not([data-island-choice="outline-island"])')) expect(choice.textContent).not.toContain('規劃中');
  });

  it('the full curriculum lists its outline, every lesson 規劃中 and none a link; with no such island the section is not there', () => {
    const { container } = withOutlineIsland(() => render(<PlannedIslandsOf region="ai"/>));
    expect(container.querySelector('h3')!.textContent).toBe(`規劃中的主題島1 座 · ${OUTLINE_LESSONS} 堂大綱`);
    const rows = [...container.querySelectorAll('details li')]; expect(rows).toHaveLength(OUTLINE_LESSONS);
    for (const row of rows) expect(row.querySelector('[data-status="planned"]')!.textContent).toBe('規劃中');
    expect(container.querySelector('details')!.open).toBe(false); expect(container.querySelectorAll('a')).toHaveLength(0);
    cleanup(); expect(render(<PlannedIslandsOf region="ai"/>).container.innerHTML).toBe('');
  });
});
