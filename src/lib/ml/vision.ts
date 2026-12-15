import { isSeed } from '@/lib/llm/prng';
import { architectureProblems, convParameters, drawStack, gradientSizes, layerRuns, stackedProblems, totalParameters, type ArchitectureSpec, type DeepStack } from './architecture';
import { featureMap, fitProblems, kernelProblems, outputSide, pictureProblems, pooled, POOLS, slideProblems, stacked, stackProblems, type Grid, type Pool, type Slide } from './conv';
import { heatmapProblems, inspectQueryValue, isHeatmap, isInspectQuery, type HeatmapExplorer, type InspectQuery } from './inspect';
import type { MlValue } from './lesson';

/*
 * ENG-DL5 (docs/curriculum/DL5A_CONVOLUTION_ENGINE.md): what the lessons on pictures put in `content.ml`: an explorer of
 * convolution and pooling, one of architectures, and the queries their exercises are checked by. No dataset: the pictures
 * and the layers are the lesson's own. lesson.ts takes them in beside its own.
 */
export interface NamedGrid { label: string; cells: number[][] }
/** slide: one cell of the output, worked out; pool: the largest and the mean side by side; stack: sides and what is seen, layer by layer. */
export const CONV_VIEWS = ['slide', 'pool', 'stack'] as const;
export type ConvView = typeof CONV_VIEWS[number];
export interface StackLayer extends Slide { kind: 'conv' | 'pool' }
export interface ConvExplorer {
  type: 'conv'; id: string; title: string; description: string; views: ConvView[]; dataset?: undefined;
  /** Exactly with the slide or pool view. */
  pictures: NamedGrid[];
  /** Exactly with the slide view: the kernels to choose from, and where the slide starts. */
  kernels: NamedGrid[]; start?: { stride: number; padding: number };
  /** Exactly with the stack view. */
  stacks: { label: string; side: number; layers: StackLayer[] }[];
}
/** layers: shapes and parameters of whole networks; count: one layer's parameters; residual: the gradient through a deep stack with shortcuts and without. */
export const ARCHITECTURE_VIEWS = ['layers', 'count', 'residual'] as const;
export type ArchitectureView = typeof ARCHITECTURE_VIEWS[number];
export interface ArchitectureExplorer {
  type: 'architecture'; id: string; title: string; description: string; views: ArchitectureView[]; dataset?: undefined;
  /** Exactly with the layers view. */
  architectures: ArchitectureSpec[];
  /** Exactly with the count view: where it starts. */
  count?: { size: number; from: number; to: number };
  /** Exactly with the residual view: the stack, and the depths to choose from. */
  residual?: Omit<DeepStack, 'depth'> & { depths: number[] };
}
export type VisionExplorer = ConvExplorer | ArchitectureExplorer | HeatmapExplorer;
/** All belong to the conv-visualizer activity. */
export const isVision = (x: { type?: string }): x is VisionExplorer => x.type === 'conv' || x.type === 'architecture' || isHeatmap(x);
/** The sizes and channels the count view offers. */
export const COUNT_SIZES = [1, 3, 5, 7], COUNT_CHANNELS = [1, 3, 8, 16, 32, 64, 128, 256, 512];

// ---- queries ------------------------------------------------------------------------------------------------------
/** Rows, columns and layers count from 1, as on the page. */
export type VisionQuery = InspectQuery
  | { of: 'feature'; picture: number[][]; kernel: number[][]; stride: number; padding: number; bias?: number; row: number; column: number; dataset?: undefined }
  | { of: 'output-side'; side: number; slide: Slide; dataset?: undefined }
  | { of: 'pooled'; picture: number[][]; kind: Pool; size: number; stride: number; row: number; column: number; dataset?: undefined }
  /** Of a stack's layer: the side of its output, or how many cells of the picture, along a side, one of its cells sees. */
  | { of: 'stacked'; side: number; layers: StackLayer[]; layer: number; what: 'side' | 'sees'; dataset?: undefined }
  | { of: 'conv-parameters'; size: number; from: number; to: number; norm?: boolean; dataset?: undefined }
  /** Of a layer, by its name, or of the whole network. A share is of all the parameters, 0…1. */
  | { of: 'architecture'; architecture: ArchitectureSpec; layer?: string; what: 'parameters' | 'channels' | 'side' | 'share'; dataset?: undefined }
  /** The length of the gradient of a layer's weights. */
  | { of: 'deep-gradient'; stack: DeepStack; shortcut: boolean; layer: number; dataset?: undefined };
const VISION: Record<Exclude<VisionQuery, InspectQuery>['of'], 'number'> = { feature: 'number', 'output-side': 'number', pooled: 'number', stacked: 'number', 'conv-parameters': 'number', architecture: 'number', 'deep-gradient': 'number' };
export const isVisionQuery = (q: { of: string }): q is VisionQuery => Object.hasOwn(VISION, q.of) || isInspectQuery(q);
/** Every one of them gives a number. */
export const visionShapeOf = (q: VisionQuery) => isInspectQuery(q) ? 'number' as const : VISION[q.of];

const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
const within = (n: number, size: number, what: string) => { if (!Number.isInteger(n) || n < 1 || n > size) throw new Error(`the ${what} is 1…${size}`); return n - 1; };
const cellOf = (g: Grid, row: number, column: number) => g[within(row, g.length, 'row')][within(column, g[0].length, 'column')];
const counts = (...values: number[]) => values.every(v => Number.isInteger(v) && v >= 1) ? [] : ['sizes and channels are 1 or more'];

/** A query's value; throws when it names something that is not there. */
export function visionQueryValue(q: VisionQuery): MlValue {
  if (isInspectQuery(q)) return inspectQueryValue(q);
  const number = (value: number): MlValue => { if (!Number.isFinite(value)) throw new Error('it gives no number'); return { type: 'number', value }; };
  switch (q.of) {
    case 'feature': {
      const slide = { size: q.kernel.length, stride: q.stride, padding: q.padding };
      sound([...pictureProblems(q.picture), ...kernelProblems(q.kernel), ...slideProblems(slide)]); sound(fitProblems(q.picture, slide));
      return number(cellOf(featureMap(q.picture, q.kernel, slide, q.bias), q.row, q.column));
    }
    case 'output-side': { sound([...counts(q.side, q.slide.size, q.slide.stride), ...Number.isInteger(q.slide.padding) && q.slide.padding >= 0 ? [] : ['the padding is 0 or more']]); const side = outputSide(q.side, q.slide); if (side < 1) throw new Error('the kernel does not fit'); return number(side); }
    case 'pooled': {
      const slide = { size: q.size, stride: q.stride, padding: 0 };
      sound([...pictureProblems(q.picture), ...slideProblems(slide), ...POOLS.includes(q.kind) ? [] : [`unknown pooling ${q.kind}`]]); sound(fitProblems(q.picture, slide));
      return number(cellOf(pooled(q.picture, q.kind, slide), q.row, q.column));
    }
    case 'stacked': sound(stackProblems(q.side, q.layers)); return number(stacked(q.side, q.layers)[within(q.layer, q.layers.length, 'layer')][q.what]);
    case 'conv-parameters': sound(counts(q.size, q.from, q.to)); return number(convParameters(q.size, q.from, q.to, q.norm));
    case 'architecture': {
      sound(architectureProblems(q.architecture)); const runs = layerRuns(q.architecture), all = totalParameters(q.architecture);
      const run = q.layer === undefined ? undefined : runs.find(r => r.name === q.layer); if (q.layer !== undefined && !run) throw new Error(`there is no layer ${q.layer}`);
      if (q.what === 'share') { if (!run) throw new Error('a share is of one layer'); return number(run.parameters / all); }
      return number(q.what === 'parameters' ? run?.parameters ?? all : (run ?? runs[runs.length - 1]).to[q.what]);
    }
    case 'deep-gradient': sound([...stackedProblems(q.stack), ...isSeed(q.stack.seed) ? [] : ['a seed must be an integer 0…4294967295']]); return number(gradientSizes(drawStack(q.stack), q.shortcut)[within(q.layer, q.stack.depth, 'layer')]);
  }
}

// ---- validation ---------------------------------------------------------------------------------------------------
const viewsOk = (views: readonly string[], all: readonly string[]) => !views.length || new Set(views).size !== views.length || views.some(v => !all.includes(v)) ? [`needs distinct views of ${all.join(', ')}`] : [];
const named = (labels: string[], what: string) => new Set(labels).size !== labels.length || labels.some(l => !l.trim()) ? [`needs ${what} with names of their own`] : [];
export function visionExplorerProblems(x: VisionExplorer): string[] {
  if (isHeatmap(x)) return heatmapProblems(x);
  const problems = !x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [], only = (needed: boolean, has: boolean, what: string) => { if (needed !== has) problems.push(`has ${what} exactly when a view needs it`); };
  if (x.type === 'conv') {
    const has = (v: ConvView) => x.views.includes(v);
    problems.push(...viewsOk(x.views, CONV_VIEWS), ...named(x.pictures.map(p => p.label), 'pictures'), ...named(x.kernels.map(k => k.label), 'kernels'), ...named(x.stacks.map(s => s.label), 'stacks'));
    only(has('slide') || has('pool'), x.pictures.length > 0, 'a picture'); only(has('slide'), x.kernels.length > 0, 'a kernel'); only(has('slide'), !!x.start, 'a start'); only(has('stack'), x.stacks.length > 0, 'a stack');
    problems.push(...x.pictures.flatMap(p => pictureProblems(p.cells)), ...x.kernels.flatMap(k => kernelProblems(k.cells)), ...x.stacks.flatMap(s => stackProblems(s.side, s.layers).map(p => `${s.label}: ${p}`)));
    if (x.start) problems.push(...slideProblems({ size: 1, ...x.start }));
  } else {
    const has = (v: ArchitectureView) => x.views.includes(v);
    problems.push(...viewsOk(x.views, ARCHITECTURE_VIEWS), ...named(x.architectures.map(a => a.label), 'architectures'), ...x.architectures.flatMap(a => architectureProblems(a).map(p => `${a.label}: ${p}`)));
    only(has('layers'), x.architectures.length > 0, 'an architecture'); only(has('count'), !!x.count, 'a layer to count'); only(has('residual'), !!x.residual, 'a deep stack');
    if (x.count && !(COUNT_SIZES.includes(x.count.size) && [x.count.from, x.count.to].every(c => COUNT_CHANNELS.includes(c)))) problems.push('starts at a size and channels the view offers');
    if (x.residual) {
      const { depths, ...stack } = x.residual;
      if (depths.length < 2 || new Set(depths).size !== depths.length) problems.push('offers two depths or more');
      problems.push(...new Set(depths.flatMap(depth => stackedProblems({ ...stack, depth }))), ...isSeed(stack.seed) ? [] : ['a seed must be an integer 0…4294967295']);
    }
  }
  return problems;
}
