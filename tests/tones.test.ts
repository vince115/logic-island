import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getIsland, islandsInRegion } from '@/content/world';
import { contrastRatio, parseHex, type Rgb } from '@/lib/contrast';
import { TONES, toneProps } from '@/lib/world/tones';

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
  it('are the sample only: 人工智慧群島 and its seven subjects', () => {
    expect(Object.keys(TONES).sort()).toEqual(['region-ai', ...islandsInRegion('ai').map(i => i.id)].sort());
  });

  it('read at 4.5:1 or more in both themes, at rest, under the pointer, pressed and on the muted ground', () => {
    for (const [id, tone] of Object.entries(TONES)) for (const theme of ['light', 'dark'] as const) {
      const bg = parseHex(tone[theme].bg)!, fg = parseHex(tone[theme].fg)!, ground = parseHex(panel[theme])!;
      const grounds = { bg, hover: mix(ground, shareOf('hover'), bg), active: mix(ground, shareOf('active'), bg), muted: mix(bg, shareOf('muted'), ground), panel: ground };
      for (const [name, colour] of Object.entries(grounds)) expect(contrastRatio(fg, colour), `${id} ${theme} on ${name}`).toBeGreaterThanOrEqual(4.5);
      // Bars, dots and the line down to a landmark are not text: 3:1 (WCAG 1.4.11) on the panel they are drawn on.
      expect(contrastRatio(mix(fg, shareOf('line'), bg), ground), `${id} ${theme} line`).toBeGreaterThanOrEqual(3);
    }
  });

  it('keep the hue the registry gives the subject, and no two subjects share a colour', () => {
    const subjects = Object.entries(TONES).filter(([id]) => getIsland(id));
    for (const [id, tone] of subjects) for (const theme of ['light', 'dark'] as const) for (const colour of [tone[theme].bg, tone[theme].fg])
      expect(apart(hue(colour), hue(getIsland(id)!.theme.accent)), `${id} ${theme} ${colour}`).toBeLessThanOrEqual(30);
    for (const theme of ['light', 'dark'] as const) expect(new Set(subjects.map(([, t]) => t[theme].bg)).size).toBe(subjects.length);
  });

  it('leave a subject without a tone as it was', () => {
    expect(toneProps('databases', '#2f7d6d')).toEqual({ style: { '--island-accent': '#2f7d6d' } });
    expect(toneProps('databases')).toEqual({});
    expect(toneProps(undefined)).toEqual({});
    expect(toneProps('ai-agents', '#3949ab')).toMatchObject({ 'data-tone': 'ai-agents', style: { '--island-accent': '#3949ab', '--tone-light-bg': '#b7ccff' } });
  });
});
