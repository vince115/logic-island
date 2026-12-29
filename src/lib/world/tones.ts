import type { CSSProperties } from 'react';

/*
 * 2026-12-29 colour tokens of a subject (docs/planning/SUBJECT_COLOUR_TOKENS.md). The registry's `theme.accent` stays the
 * one identity of a subject and is not changed; its tone is the soft pair drawn from the same hue for names, cards and
 * progress. A tone is two colours for each theme; every other colour (border, hover, active, muted, line, ring) is mixed
 * from them in one place, globals.css `[data-tone]`. Only 人工智慧群島 has tones so far (the sample): what has none keeps
 * its present look, since every use falls back to it (`var(--tone-bg, …)`).
 */
export interface TonePair { bg: string; fg: string }
export interface Tone { light: TonePair; dark: TonePair }

const tone = (bg: string, fg: string, darkBg: string, darkFg: string): Tone => ({ light: { bg, fg }, dark: { bg: darkBg, fg: darkFg } });
export const TONES: Readonly<Record<string, Tone>> = {
  'region-ai': tone('#e4dcfb', '#54408f', '#3a3560', '#dcd3fb'),
  'ai-foundations': tone('#a8e6cf', '#205d4d', '#24493f', '#b4ecd7'),
  'machine-learning': tone('#ffe49a', '#79540e', '#4f4220', '#ffe7a6'),
  'deep-learning': tone('#ffb7d1', '#8d3057', '#55303f', '#ffc4d9'),
  'large-language-models': tone('#d8c2fa', '#654397', '#43345f', '#dfcdfb'),
  'generative-ai': tone('#ffc5a1', '#8a431a', '#553825', '#ffd0b3'),
  'ai-agents': tone('#b7ccff', '#354f96', '#2f3d66', '#c6d6ff'),
  'ai-engineering': tone('#b5e5f3', '#285d73', '#29474f', '#c0e9f5'),
};

/**
 * What an element needs to take a subject's colours: spread it on the element that draws them. `--island-accent` is set as
 * before when `accent` is given. Keep it on what belongs to that subject alone: everything inside inherits it.
 */
export function toneProps(id: string | undefined, accent?: string): { 'data-tone'?: string; style?: CSSProperties } {
  const own = id === undefined ? undefined : TONES[id], base: Record<string, string> = accent === undefined ? {} : { '--island-accent': accent };
  if (!own) return accent === undefined ? {} : { style: base as CSSProperties };
  return { 'data-tone': id, style: { ...base, '--tone-light-bg': own.light.bg, '--tone-light-fg': own.light.fg, '--tone-dark-bg': own.dark.bg, '--tone-dark-fg': own.dark.fg } as CSSProperties };
}
