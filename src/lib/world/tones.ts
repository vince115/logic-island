import type { CSSProperties } from 'react';

/*
 * 2026-12-29 colour tokens of a subject (docs/planning/SUBJECT_COLOUR_TOKENS.md). The registry's `theme.accent` stays the
 * one identity of a subject and is not changed; its tone is the bright pair drawn from the same hue for names, cards and
 * progress. A tone is two colours for each theme; every other colour (border, muted, line, ring) is mixed
 * from them in one place, globals.css `[data-tone]`. 人工智慧群島 has them everywhere (TONES); the other
 * places have them on the home map alone (MAP_TONES) until the palette is chosen for the whole site. What has none keeps
 * its present look, since every use falls back to it (`var(--tone-bg, …)`).
 */
export interface TonePair { bg: string; fg: string }
export interface Tone { light: TonePair; dark: TonePair }

const tone = (bg: string, fg: string, darkBg: string, darkFg: string): Tone => ({ light: { bg, fg }, dark: { bg: darkBg, fg: darkFg } });
export const TONES: Readonly<Record<string, Tone>> = {
  'region-ai': tone('#a77eff', '#241244', '#60439c', '#efebfe'),
  'ai-foundations': tone('#34f290', '#004a26', '#056a3a', '#cdf5e6'),
  'machine-learning': tone('#fec40f', '#4d3a02', '#6e5405', '#faedd1'),
  'deep-learning': tone('#fb5889', '#3c0117', '#942c4d', '#fee8ec'),
  'large-language-models': tone('#b86bff', '#2c0d4a', '#6b3a9a', '#f1e6fe'),
  'generative-ai': tone('#ff7f17', '#471e00', '#8a4001', '#ffeade'),
  'ai-agents': tone('#718afe', '#0e1343', '#3e4ea5', '#e9eefe'),
  'ai-engineering': tone('#11c5fe', '#003e53', '#02617f', '#dcf3fe'),
};

/** The rest of the world's places, in the sample's bright primary colours: vivid grounds, dark text of the same hue. Only `mapToneProps` reads them. */
export const MAP_TONES: Readonly<Record<string, Tone>> = {
  'region-cs': tone('#5292fd', '#011946', '#2454a5', '#e6effe'),
  'region-design': tone('#fc5884', '#3c0115', '#942c49', '#ffe8eb'),
  'region-web': tone('#fc6422', '#370d00', '#953406', '#fee9e2'),
  'region-sys': tone('#16e7ff', '#04464d', '#08646e', '#d1f7fd'),
  'foundations': tone('#5292fd', '#011946', '#2454a5', '#e6effe'),
  'structures': tone('#5bf07f', '#114920', '#026b29', '#ddf6e0'),
  'algorithms': tone('#fd5f4f', '#3d0202', '#972f26', '#fde9e6'),
  'programming-languages': tone('#987afe', '#1a0b3d', '#5a459f', '#eeecff'),
  'databases': tone('#1dedd7', '#024840', '#07665c', '#d2f8f1'),
  'networks': tone('#18cefd', '#024456', '#09627a', '#d9f4fe'),
  'systems-analysis': tone('#fdc50e', '#4d3a02', '#6e5405', '#faeed1'),
  'information-systems': tone('#fe8d0f', '#4a2502', '#834606', '#feeadd'),
  'ui-design': tone('#fc5884', '#3c0115', '#942c49', '#ffe8eb'),
  'ux-research': tone('#e17ffe', '#431f4d', '#77398a', '#f8e8fe'),
  'interaction-design': tone('#0ce8f9', '#03464c', '#05646c', '#d0f7fb'),
  'design-systems': tone('#fd6328', '#370d01', '#95330a', '#fee9e2'),
  'web-foundations': tone('#fc6422', '#370d00', '#953406', '#fee9e2'),
  'frontend': tone('#10a2fe', '#002642', '#025c94', '#e1f1ff'),
  'responsive-design': tone('#92e955', '#274710', '#356705', '#e3f5da'),
  'mobile-apps': tone('#ff6197', '#440920', '#932c51', '#fee8ed'),
  'linux-systems': tone('#6eee73', '#19491b', '#106b1b', '#dff6de'),
  'docker-containers': tone('#4195fe', '#001c40', '#1457a4', '#e5f0fe'),
  'network-servers': tone('#11e8fc', '#04464d', '#06646d', '#d1f7fc'),
  'cloud-infrastructure': tone('#a772fd', '#1d0638', '#64419a', '#f0ebfe'),
  'devops-cicd': tone('#fd7304', '#3e1701', '#8d3d00', '#feeae0'),
  'kubernetes-reliability': tone('#99b0ff', '#273366', '#3d4fa5', '#e9eefe'),
  'labs': tone('#d37bff', '#3b1a4a', '#733b8e', '#f6e9fe'),
};
/** A place's tone on the home map; a unit of a near island (`foundations-2`) has its island's. */
export const mapTone = (id: string): Tone | undefined => TONES[id] ?? MAP_TONES[id] ?? MAP_TONES[id.replace(/-\d+$/, '')];

/**
 * The names on the map itself (2026-12-29, the owner's choice), an island's and a subject's alike. By day dark text (`ink`)
 * on a macaron pastel (`soft`), and under the pointer or chosen white on a toy-brick colour (`brick`), as bright as white
 * text at 4.5:1 lets it be. At dusk the tone's dark pair, which lights up to its bright pair. All keep the hue of the tone.
 */
export interface MapTag { soft: string; ink: string; brick: string }
const tag = (soft: string, ink: string, brick: string): MapTag => ({ soft, ink, brick });
export const MAP_TAGS: Readonly<Record<string, MapTag>> = {
  'region-ai': tag('#e2d9ff', '#352556', '#8853e4'),
  'ai-foundations': tag('#bceecb', '#003c1d', '#07844a'),
  'machine-learning': tag('#f4ddab', '#3e2d00', '#9c6800'),
  'deep-learning': tag('#fed3db', '#521a2a', '#d82a69'),
  'large-language-models': tag('#e8d7fe', '#3b2352', '#994ddb'),
  'generative-ai': tag('#ffd6bf', '#502100', '#b75805'),
  'ai-agents': tag('#d5dfff', '#222b5b', '#5063f0'),
  'ai-engineering': tag('#b8e8ff', '#003649', '#027da3'),
  'region-cs': tag('#cee1ff', '#152f5b', '#1a6cee'),
  'region-design': tag('#ffd3d9', '#521a28', '#d92964'),
  'region-web': tag('#ffd5c6', '#521e08', '#c84807'),
  'region-sys': tag('#a8edf8', '#00383f', '#0b7f8d'),
  'foundations': tag('#cee1ff', '#152f5b', '#1a6cee'),
  'structures': tag('#c1edc6', '#043b15', '#008635'),
  'algorithms': tag('#ffd4cd', '#531b15', '#db2d24'),
  'programming-languages': tag('#dfdbfe', '#312657', '#7e56e9'),
  'databases': tag('#abefe4', '#003933', '#098175'),
  'networks': tag('#b2eaff', '#003646', '#037d9b'),
  'systems-analysis': tag('#f3deab', '#3e2e00', '#946c00'),
  'information-systems': tag('#ffd7b9', '#4c2400', '#af5f08'),
  'ui-design': tag('#ffd3d9', '#521a28', '#d92964'),
  'ux-research': tag('#f4d2fe', '#42204c', '#ab43c8'),
  'interaction-design': tag('#a8eef5', '#00383d', '#07808a'),
  'design-systems': tag('#fed5c8', '#521d0a', '#cc4608'),
  'web-foundations': tag('#ffd5c6', '#521e08', '#c84807'),
  'frontend': tag('#c6e4ff', '#003356', '#0278c0'),
  'responsive-design': tag('#ccebbc', '#1c3904', '#458208'),
  'mobile-apps': tag('#ffd2dd', '#511a2d', '#d62a71'),
  'linux-systems': tag('#c4edc3', '#0d3b11', '#0b861f'),
  'docker-containers': tag('#cce2fe', '#0e305a', '#0771de'),
  'network-servers': tag('#a8eef7', '#00383e', '#047f8a'),
  'cloud-infrastructure': tag('#e4d9ff', '#362455', '#8d52e3'),
  'devops-cicd': tag('#fed6c2', '#511f00', '#be5402'),
  'kubernetes-reliability': tag('#d4dfff', '#212c5b', '#4e65f1'),
  'labs': tag('#efd4fe', '#3f214e', '#a547d0'),
};

const mapTag = (id: string): MapTag | undefined => MAP_TAGS[id] ?? MAP_TAGS[id.replace(/-\d+$/, '')];

/**
 * What an element needs to take a subject's colours: spread it on the element that draws them. `--island-accent` is set as
 * before when `accent` is given. Keep it on what belongs to that subject alone: everything inside inherits it.
 */
export function toneProps(id: string | undefined, accent?: string): { 'data-tone'?: string; style?: CSSProperties } {
  return props(id, id === undefined ? undefined : TONES[id], accent);
}
/** The same on the home map (its names, its panel and the guide beside it), where every place has a tone. */
export const mapToneProps: typeof toneProps = (id, accent) => props(id, id === undefined ? undefined : mapTone(id), accent);
/** The colours of a name on the map, an island's or a subject's: islands.module.css `.placeTone` and `.subjectLabel`. */
export function mapTagProps(id: string, accent: string): { style: CSSProperties } {
  const day = mapTag(id), own = mapTone(id);
  return { style: { '--island-accent': accent,
    ...(day && { '--tag-soft': day.soft, '--tag-ink': day.ink, '--tag-brick': day.brick }),
    ...(own && { '--tag-night': own.dark.bg, '--tag-night-ink': own.dark.fg, '--tag-glow': own.light.bg, '--tag-glow-ink': own.light.fg }) } as CSSProperties };
}
function props(id: string | undefined, own: Tone | undefined, accent: string | undefined): ReturnType<typeof toneProps> {
  const tag = id === undefined ? undefined : mapTag(id), base: Record<string, string> = accent === undefined ? {} : { '--island-accent': accent };
  if (!own || !tag) return accent === undefined ? {} : { style: base as CSSProperties };
  return { 'data-tone': id, style: { ...base, '--tone-light-bg': own.light.bg, '--tone-light-fg': own.light.fg, '--tone-light-soft': tag.soft, '--tone-brick': tag.brick, '--tone-dark-bg': own.dark.bg, '--tone-dark-fg': own.dark.fg } as CSSProperties };
}
