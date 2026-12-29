import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getIsland, islandsInRegion, regions, worldIslands } from '@/content/world';
import { contrastRatio, parseHex, type Rgb } from '@/lib/contrast';
import { MAP_TAGS, MAP_TONES, TONES, mapTagProps, mapTone, mapToneProps, toneProps } from '@/lib/world/tones';

const css = readFileSync('src/app/globals.css', 'utf8');
/** What color-mix(in srgb, a share%, b) gives. */
const mix = (a: Rgb, share: number, b: Rgb) => a.map((c, i) => c * share + b[i] * (1 - share)) as unknown as Rgb;
const shareOf = (name: string) => Number(new RegExp(`--tone-${name}:color-mix\\(in srgb,var\\(--[\\w-]+\\) (\\d+)%`).exec(css)![1]) / 100;
const panel = { light: /:root\{--bg:[^}]*?--panel:(#[0-9a-f]+)/.exec(css)![1], dark: /\[data-theme=dark\]\{--bg:[^}]*?--panel:(#[0-9a-f]+)/.exec(css)![1] };
const hue = (hex: string) => {
  const [r, g, b] = parseHex(hex)!.map(c => c / 255), max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  return ((max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
};
const apart = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe('subject colour tokens', () => {
  it('are everywhere for the sample only: 人工智慧群島 and its seven subjects', () => {
    expect(Object.keys(TONES).sort()).toEqual(['region-ai', ...islandsInRegion('ai').map(i => i.id)].sort());
  });

  it('are on the home map for every archipelago, subject island and the lab island, and for a near island’s units', () => {
    const all = [...regions.map(r => `region-${r.id}`), ...worldIslands.map(i => i.id)];
    expect(all.filter(id => !mapTone(id))).toEqual([]);
    expect(Object.keys(MAP_TONES).filter(id => !all.includes(id) || TONES[id])).toEqual([]);
    expect(mapTone('foundations-2')).toBe(MAP_TONES.foundations);
    expect(mapToneProps('databases', '#2f7d6d')).toMatchObject({ 'data-tone': 'databases', style: { '--tone-light-bg': MAP_TONES.databases.light.bg } });
    // The registry's colours were found too dark (2026-12-29): every tone is lighter than the colour it stands for.
    const light = (hex: string) => contrastRatio(parseHex(hex)!, [0, 0, 0]);
    for (const { id, theme } of worldIslands) expect(light(mapTone(id)!.light.bg), id).toBeGreaterThan(light(theme.accent));
  });

  it('read at 4.5:1 or more in both themes, at rest, under the pointer or pressed, and on the muted ground', () => {
    for (const [id, tone] of Object.entries({ ...TONES, ...MAP_TONES })) for (const theme of ['light', 'dark'] as const) {
      const bg = parseHex(tone[theme].bg)!, fg = parseHex(tone[theme].fg)!, ground = parseHex(panel[theme])!;
      // Blocks rest on the pastel by day and on the deep ground in the dark theme; lit, white on the brick by day (below) and the bright pair.
      const soft = theme === 'light' ? parseHex(MAP_TAGS[id].soft)! : bg, grounds = { bg, soft, muted: mix(soft, shareOf('muted'), ground), panel: ground };
      for (const [name, colour] of Object.entries(grounds)) expect(contrastRatio(fg, colour), `${id} ${theme} on ${name}`).toBeGreaterThanOrEqual(4.5);
      // Bars, dots and the line down to a landmark are not text: 3:1 (WCAG 1.4.11) on the panel they are drawn on.
      expect(contrastRatio(mix(fg, shareOf('line'), bg), ground), `${id} ${theme} line`).toBeGreaterThanOrEqual(3);
    }
  });

  it('keep the hue the registry gives the subject, and no two subjects of an archipelago share a colour', () => {
    const subjects = Object.entries({ ...TONES, ...MAP_TONES }).filter(([id]) => getIsland(id));
    for (const [id, tone] of subjects) for (const theme of ['light', 'dark'] as const) for (const colour of [tone[theme].bg, tone[theme].fg])
      expect(apart(hue(colour), hue(getIsland(id)!.theme.accent)), `${id} ${theme} ${colour}`).toBeLessThanOrEqual(30);
    for (const { id: region } of regions) { const own = islandsInRegion(region).map(i => mapTone(i.id)!); for (const theme of ['light', 'dark'] as const) expect(new Set(own.map(t => t[theme].bg)).size, region).toBe(own.length); }
  });

  it('give the names on the map dark text on a pastel by day, white on a brick colour when lit, and at dusk a dark ground that lights up', () => {
    expect(Object.keys(MAP_TAGS).sort()).toEqual(Object.keys({ ...TONES, ...MAP_TONES }).sort());
    const white: Rgb = [255, 255, 255], light = (hex: string) => contrastRatio(parseHex(hex)!, [0, 0, 0]);
    for (const [id, { soft, ink, brick }] of Object.entries(MAP_TAGS)) {
      const [s, i, b] = [soft, ink, brick].map(c => parseHex(c)!);
      expect(contrastRatio(i, s), `${id} by day`).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(white, b), `${id} lit by day`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(b, s), `${id} dot`).toBeGreaterThanOrEqual(3);
      // At dusk the lit ground is clearly brighter than the one at rest; the text on both is checked with the tones above.
      const { light: glow, dark: night } = mapTone(id)!;
      expect(contrastRatio(parseHex(glow.bg)!, parseHex(night.bg)!), `${id} lights up`).toBeGreaterThanOrEqual(2);
      expect(light(glow.bg), `${id} lights up`).toBeGreaterThan(light(night.bg));
      expect(light(soft), `${id} is a pastel`).toBeGreaterThan(light(mapTone(id)!.light.bg));
      for (const colour of [soft, ink, brick]) expect(apart(hue(colour), hue(mapTone(id)!.light.bg)), `${id} ${colour}`).toBeLessThanOrEqual(30);
    }
    for (const { id: region } of regions) for (const layer of ['soft', 'brick'] as const) { const own = islandsInRegion(region).map(i => MAP_TAGS[i.id][layer]); expect(new Set(own).size, `${region} ${layer}`).toBe(own.length); }
    // A near island's units have its colours.
    expect(mapTagProps('foundations-2', '#2563c5').style).toEqual({ '--island-accent': '#2563c5', '--tag-soft': MAP_TAGS.foundations.soft, '--tag-ink': MAP_TAGS.foundations.ink, '--tag-brick': MAP_TAGS.foundations.brick,
      '--tag-night': MAP_TONES.foundations.dark.bg, '--tag-night-ink': MAP_TONES.foundations.dark.fg, '--tag-glow': MAP_TONES.foundations.light.bg, '--tag-glow-ink': MAP_TONES.foundations.light.fg });
  });

  it('leave a subject without a tone as it was', () => {
    expect(toneProps('databases', '#2f7d6d')).toEqual({ style: { '--island-accent': '#2f7d6d' } });
    expect(toneProps('databases')).toEqual({});
    expect(toneProps(undefined)).toEqual({});
    expect(toneProps('ai-agents', '#3949ab')).toMatchObject({ 'data-tone': 'ai-agents', style: { '--island-accent': '#3949ab', '--tone-light-bg': TONES['ai-agents'].light.bg, '--tone-light-soft': MAP_TAGS['ai-agents'].soft, '--tone-brick': MAP_TAGS['ai-agents'].brick } });
  });
});
