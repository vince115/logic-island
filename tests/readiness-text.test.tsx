// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Header } from '../src/components/header';
import { LearningNavigation } from '../src/components/islands/learning-navigation';
import { curriculum, lessons } from '../src/content/curriculum';
import { islands } from '../src/lib/islands/data';

// The release check of 2026-12-21 (docs/handoff/RELEASE_READINESS.md): what the site says about itself.
vi.mock('next/navigation', () => ({ usePathname: () => '/curriculum' }));
afterEach(cleanup);

describe('what the site says about itself', () => {
  it('no island of the home map says it has no lessons while it has', () => {
    const open = new Set(lessons.filter(l => l.lessonStatus === 'complete').map(l => l.islandId as string));
    expect(open.has('foundations')).toBe(true);
    expect(islands.filter(i => open.has(i.id) && /尚無|規劃中|尚未開放/.test(i.description)).map(i => i.id)).toEqual([]);
  });
  it('the panel of an island with lessons does not say it has none', () => {
    const open = new Set(lessons.filter(l => l.lessonStatus === 'complete').map(l => l.islandId as string));
    const wrong = islands.filter(i => open.has(i.id)).filter(i => {
      const { container } = render(<LearningNavigation islands={islands.map(x => ({ ...x, lessons: [] }))} selectedId={i.id} onSelect={() => {}} listMode={false}/>);
      const text = container.textContent!; cleanup();
      return /尚無|規劃中|尚未開放/.test(text);
    });
    expect(wrong.map(i => i.id)).toEqual([]);
  });
  // The previews stop ordinary requests; Safari and Firefox can still reach a host that is written in the code (issue #340).
  it('no lesson says that its preview has no network at all', () => {
    const texts = Object.entries(curriculum.contents);
    expect(texts.length).toBe(520);
    const said = texts.flatMap(([id, content]) => [...JSON.stringify(content).matchAll(/.{0,8}(?:預覽(?:頁面)?|這座島的頁面|這裡)(?:完全)?(?:不能連網|沒有網路|不能連線|無法連線|不連網).{0,12}/g)].map(m => `${id} ${m[0]}`));
    expect(said).toEqual([]);
  });
  // Nobody qualified has read them yet (docs/handoff/GEN19_LEGAL_REVIEW.md, MIS16_OPS17_LEGAL_REVIEW.md); the notes go only after that.
  it('the four lessons that teach laws say that a professional has not reviewed them and that they are no legal advice', () => {
    for (const id of ['AIF19', 'GEN19', 'MIS16', 'OPS17'] as const) {
      const note = curriculum.contents[id]!.sections.flatMap(section => section.blocks).find(b => b.type === 'callout' && /專業人士審閱/.test(b.title));
      expect(note, id).toBeDefined(); expect(JSON.stringify(note), id).toContain('不是法律意見');
    }
  });
  // Someone who speaks to the computer says the words they see: they have to be in the link's name.
  it('the name of the link to the home page has the words that are seen on it', () => {
    render(<Header startHref="/curriculum"/>);
    const brand = screen.getByRole('link', { name: /首頁/ });
    expect(brand.getAttribute('aria-label')).toContain(brand.textContent!.trim());
  });
  // The numbers before the islands' names are 12 px: 4.5 to 1 on the panel and on the chosen island, in both themes.
  it('the islands\' numbers can be read on both themes', () => {
    const css = readFileSync('src/app/globals.css', 'utf8'), source = readFileSync('src/components/islands/learning-navigation.tsx', 'utf8');
    const share = Number(/choiceNumber\} style=\{\{color:`color-mix\(in srgb, \$\{island\.accent\} (\d+)%, var\(--text\)\)`/.exec(source)?.[1] ?? 100) / 100;
    const rgb = (hex: string) => { const h = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
    const light = (c: number[]) => c.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const values = (name: string) => [...css.matchAll(new RegExp(`${name}:\\s*(#[0-9a-f]{3,6})`, 'g'))].map(m => rgb(m[1])); // [light theme, dark theme]
    const text = values('--text'), low: string[] = [];
    expect(text).toHaveLength(2);
    for (const theme of [0, 1]) for (const back of [values('--panel')[theme], values('--soft')[theme]]) for (const island of islands) {
      const [a, b] = [light(rgb(island.accent).map((v, i) => v * share + text[theme][i] * (1 - share))), light(back)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
      if (ratio < 4.5) low.push(`${island.id} ${theme ? 'dark' : 'light'} ${ratio.toFixed(2)}`);
    }
    expect(low).toEqual([]);
  });
});
