import { renderToStaticMarkup } from 'react-dom/server';
import { prerender } from 'react-dom/static';
import { describe, expect, it, vi } from 'vitest';
import { metadata } from '@/app/curriculum/page';
import { CurriculumCatalog } from '@/components/curriculum/catalog';
import { MoreRegions } from '@/components/regions/more-regions';
import { islands, lessons } from '@/content/curriculum';
import { catalogLessons } from '@/content/world/catalog';
import { getIsland, orderedRegions } from '@/content/world';

vi.mock('next/navigation', () => ({ usePathname: () => '/', useRouter: () => ({}) }));

/*
 * What the site says about itself. These sentences were written when three islands were open, and went on saying so
 * with 465 lessons published (found on 2026-12-16): a sentence about numbers takes them from the registry.
 */
const text = (markup: string) => markup.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
// Parts of the page are loaded on their own: the whole page, as the build writes it.
const page = await new Response((await prerender(<CurriculumCatalog/>)).prelude).text();
const intro = text(page.slice(page.indexOf('<h1'), page.indexOf('<h2', page.indexOf('<h1'))));

describe('the curriculum page', () => {
  it('calls no finished island unfinished, and shows no name of a project phase', () => {
    expect(intro).not.toMatch(/規劃中/);
    expect(text(page)).not.toMatch(/PHASE/i);
  });
  it('introduces the whole curriculum, not the first islands alone', () => {
    for (const words of [intro, String(metadata.description)]) expect(words).not.toMatch(/各 \d+ 堂/);
    expect(intro).toContain(`${lessons.filter(l => l.lessonStatus === 'complete').length} 堂課`);
    for (const r of orderedRegions) expect(String(metadata.description), r.id).toContain(r.name);
  });
  it('promises four languages only for the islands that have them', () => {
    expect(intro).toContain('C++、Java、Python、JavaScript 四語對照');
    for (const id of ['foundations', 'structures', 'algorithms']) expect(intro).toContain(getIsland(id)!.name);
    expect(text(page)).not.toContain('四種語言對照，建立自己的理解');
  });
});

describe('the home page', () => {
  it('leads to every region, with the region of the map among them', () => {
    const more = renderToStaticMarkup(<MoreRegions/>);
    expect([...more.matchAll(/href="([^"]*)"/g)].map(m => m[1])).toEqual(orderedRegions.map(r => `/regions/${r.id}`));
    for (const r of orderedRegions) {
      const of = catalogLessons.filter(l => getIsland(l.islandId)?.regionId === r.id);
      expect(text(more)).toContain(`已開放 ${of.filter(l => l.lessonStatus === 'complete').length}／${of.length} 堂`);
    }
    expect(islands.length).toBeGreaterThan(5);
  });
});
