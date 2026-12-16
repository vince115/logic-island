/*
 * GE11 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): how many tokens a picture takes when a model cuts it into square patches, one token each.
 * A picture above a limit is first made smaller, so its details are smaller too. The sizes and limits are the lesson's (one
 * service's, with the day they were read); another service counts in another way.
 */
export interface ImageRule { /** Side of a patch, in px. */ patch: number; /** The longest side that is not made smaller. */ edge: number; /** The most patches. */ most: number }
export interface PictureSize { width: number; height: number }
export interface TokenPicture extends PictureSize { id: string; label: string; /** Height of its smallest letters that matter, in px. */ letters: number }
/** cut: one picture and its patches; compare: every picture at every size. */
export const IMAGE_TOKENS_VIEWS = ['cut', 'compare'] as const;
export type ImageTokensView = typeof IMAGE_TOKENS_VIEWS[number];
export interface ImageTokensExplorer {
  type: 'image-tokens'; id: string; title: string; description: string; views: ImageTokensView[]; dataset?: undefined;
  rule: ImageRule; pictures: TokenPicture[]; /** What the learner may shrink a picture to before it is sent; 1, as it is, comes first. */ shrinks: number[];
  /** Tokens of the context that pictures may take. */ window: number;
}
export function patchesOf({ width, height }: PictureSize, patch: number) {
  const across = Math.ceil(width / patch), down = Math.ceil(height / patch);
  return { across, down, tokens: across * down };
}
export const shrunk = ({ width, height }: PictureSize, by: number): PictureSize => ({ width: Math.max(1, Math.round(width * by)), height: Math.max(1, Math.round(height * by)) });
/** As large as the two limits allow, with the same shape. */
export function fit(size: PictureSize, { patch, edge, most }: ImageRule): PictureSize {
  const long = Math.max(size.width, size.height), at = (l: number) => l === long ? { width: size.width, height: size.height } : shrunk(size, l / long);
  // The number of patches only grows with the side, so the largest side that is allowed is found by halving.
  let low = 1, high = Math.min(long, edge);
  while (low < high) { const middle = Math.ceil((low + high) / 2); if (patchesOf(at(middle), patch).tokens <= most) low = middle; else high = middle - 1; }
  return at(low);
}
const pictureOf = (x: ImageTokensExplorer, id: string) => { const p = x.pictures.find(p => p.id === id); if (!p) throw new Error(`no picture ${id}`); return p; };
/** The picture as the model gets it. */
export const sentAs = (x: ImageTokensExplorer, id: string, shrink: number) => fit(shrunk(pictureOf(x, id), shrink), x.rule);
export const lettersAfter = (x: ImageTokensExplorer, id: string, shrink: number) => { const p = pictureOf(x, id); return p.letters * sentAs(x, id, shrink).width / p.width; };
export const fillsAfter = (x: ImageTokensExplorer, id: string, shrink: number) => Math.floor(x.window / patchesOf(sentAs(x, id, shrink), x.rule.patch).tokens);

export interface ImageQuery { of: 'image'; explorer: ImageTokensExplorer; picture: string; shrink: number; /** Of the picture as it is sent: its size, its tokens, the height of its letters, or how many fill the window. */ what: 'width' | 'height' | 'tokens' | 'letters' | 'fills'; dataset?: undefined }
export function imageValue({ explorer: x, picture, shrink, what }: ImageQuery): number {
  const problems = imageTokensProblems(x); if (problems.length) throw new Error(problems.join('; '));
  if (!x.shrinks.includes(shrink)) throw new Error('a picture is shrunk by one of the choices');
  const size = sentAs(x, picture, shrink);
  return what === 'tokens' ? patchesOf(size, x.rule.patch).tokens : what === 'letters' ? lettersAfter(x, picture, shrink) : what === 'fills' ? fillsAfter(x, picture, shrink) : size[what];
}
export function imageTokensProblems(x: ImageTokensExplorer): string[] {
  const { patch, edge, most } = x.rule, whole = (n: number) => Number.isInteger(n) && n > 0, problems: string[] = [];
  if (![patch, edge, most].every(whole)) return ['the rule is whole numbers above 0'];
  if (x.pictures.length < 2 || [x.pictures.map(p => p.id), x.pictures.map(p => p.label)].some(l => new Set(l).size !== l.length)) problems.push('needs distinct pictures');
  if (!x.pictures.every(p => [p.width, p.height].every(n => whole(n) && n <= 10_000))) problems.push('a picture is 1 to 10000 px each way');
  if (!x.pictures.every(p => p.letters > 0 && p.letters <= p.height)) problems.push('letters are above 0 px and within the picture');
  if (x.shrinks[0] !== 1 || !x.shrinks.every((s, i) => s > 0 && (!i || s < x.shrinks[i - 1]))) problems.push('a picture is first shown as it is (1), then smaller');
  if (problems.length) return problems;
  if (!whole(x.window) || x.pictures.some(p => !fillsAfter(x, p.id, 1))) problems.push('every picture fits the window at least once');
  if (x.pictures.every(p => fit(p, x.rule).width === p.width)) problems.push('no picture is too large for the rule');
  return problems;
}
