// @vitest-environment jsdom
import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActivationExplorerView } from '@/components/curriculum/activation-explorer';
import { BackpropExplorerView } from '@/components/curriculum/backprop-explorer';
import { NormalizeExplorerView } from '@/components/curriculum/normalize-explorer';
import { BayesExplorerView } from '@/components/curriculum/bayes-explorer';
import { ClassificationExplorerView } from '@/components/curriculum/classification-explorer';
import { ClusterExplorerView } from '@/components/curriculum/cluster-explorer';
import { ArchitectureExplorerView } from '@/components/curriculum/architecture-explorer';
import { ConvExplorerView } from '@/components/curriculum/conv-explorer';
import { RecurrentExplorerView } from '@/components/curriculum/recurrent-explorer';
import { SelfAttentionExplorerView } from '@/components/curriculum/self-attention-explorer';
import { TransformerBlockExplorerView } from '@/components/curriculum/transformer-block-explorer';
import { DataExplorerView } from '@/components/curriculum/data-explorer';
import { BalanceExplorerView } from '@/components/curriculum/balance-explorer';
import { CvExplorerView } from '@/components/curriculum/cv-explorer';
import { DensityExplorerView } from '@/components/curriculum/density-explorer';
import { DiffusionExplorerView } from '@/components/curriculum/diffusion-explorer';
import { FlowExplorerView, WarpExplorerView } from '@/components/curriculum/flow-explorer';
import { AttentionExplorerView, ControlExplorerView, StagesExplorerView } from '@/components/curriculum/assemble-explorer';
import { ImageTokensExplorerView } from '@/components/curriculum/image-tokens-explorer';
import { VideoExplorerView } from '@/components/curriculum/video-explorer';
import { MelodyExplorerView } from '@/components/curriculum/melody-explorer';
import { EditExplorerView, GuideExplorerView } from '@/components/curriculum/steer-explorer';
import { DuelExplorerView } from '@/components/curriculum/duel-explorer';
import { EnsembleExplorerView } from '@/components/curriculum/ensemble-explorer';
import { FeatureExplorerView } from '@/components/curriculum/feature-explorer';
import { GraphExplorerView } from '@/components/curriculum/graph-explorer';
import { HierarchyExplorerView } from '@/components/curriculum/hierarchy-explorer';
import { LatentExplorerView } from '@/components/curriculum/latent-explorer';
import { MarginExplorerView } from '@/components/curriculum/margin-explorer';
import { EXPLORER_LOADING } from '@/components/curriculum/ml-parts';
import { LOADING_BAR } from '@/components/curriculum/hydration-gate';
import { ErrorExplorerView, MetricExplorerView } from '@/components/curriculum/metric-explorer';
import { NetworkExplorerView } from '@/components/curriculum/network-explorer';
import { PcaExplorerView } from '@/components/curriculum/pca-explorer';
import { ExplainExplorerView } from '@/components/curriculum/explain-explorer';
import { PipelineExplorerView } from '@/components/curriculum/pipeline-explorer';
import { RegressionExplorerView } from '@/components/curriculum/regression-explorer';
import { SurfaceExplorerView } from '@/components/curriculum/surface-explorer';
import { CheckpointExplorerView } from '@/components/curriculum/checkpoint-explorer';
import { ClinicExplorerView } from '@/components/curriculum/clinic-explorer';
import { TransferExplorerView } from '@/components/curriculum/transfer-explorer';
import { WindowExplorerView } from '@/components/curriculum/window-explorer';
import { TrainingExplorerView } from '@/components/curriculum/training-explorer';
import { TreeExplorerView } from '@/components/curriculum/tree-explorer';
import { TuneExplorerView } from '@/components/curriculum/tune-explorer';
import { curriculum, lessons } from '@/content/curriculum';
import { isDeep } from '@/lib/ml/deep';
import { isGenerate } from '@/lib/ml/generate';
import { isLearn } from '@/lib/ml/learn';
import { isSequential } from '@/lib/ml/sequential';
import { isScaling } from '@/lib/ml/budget';
import { isServing } from '@/lib/ml/deploy';
import { isVision } from '@/lib/ml/vision';
import { HeatmapExplorerView } from '@/components/curriculum/heatmap-explorer';
import { ScalingExplorerView } from '@/components/curriculum/scaling-explorer';
import { ServingExplorerView } from '@/components/curriculum/serving-explorer';
import { datasetOf, type MlExplorer } from '@/lib/ml/lesson';
import type { MlDataset } from '@/lib/ml/data';

/*
 * The machine-learning explorers before hydration (docs/curriculum/ML7C_PCA_EXPLORER.md §3). Every explorer of
 * ML01–ML25, DL01–DL09 and DL11–DL25: the server HTML has its charts, tables and text, and every control disabled by one fieldset that a note
 * describes; hydrating keeps the server's nodes, raises no recoverable error, enables the controls, removes the note
 * and leaves the keyboard focus where it was. ml-entry.tsx loads each explorer on demand, so they are rendered directly.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function view(x: MlExplorer, of: (id: string) => MlDataset) {
  // A network or a surface is the lesson's own: its explorer may have no dataset.
  if (isDeep(x)) {
    const dataset = x.dataset === undefined ? undefined : of(x.dataset);
    return x.type === 'network' ? <NetworkExplorerView explorer={x} dataset={dataset}/> : x.type === 'activation' ? <ActivationExplorerView explorer={x}/> : <SurfaceExplorerView explorer={x} dataset={dataset}/>;
  }
  if (isLearn(x)) return x.type === 'checkpoint' ? <CheckpointExplorerView explorer={x} dataset={of(x.dataset)}/> : x.type === 'clinic' ? <ClinicExplorerView explorer={x} dataset={of(x.dataset)}/> : x.type === 'transfer' ? <TransferExplorerView explorer={x} dataset={of(x.dataset)}/> : x.type === 'graph' ? <GraphExplorerView explorer={x}/> : x.type === 'backprop' ? <BackpropExplorerView explorer={x}/> : x.type === 'normalize' ? <NormalizeExplorerView explorer={x}/> : <TrainingExplorerView explorer={x} dataset={of(x.dataset)}/>;
  if (isSequential(x)) return x.type === 'window' ? <WindowExplorerView explorer={x}/> : x.type === 'recurrent' ? <RecurrentExplorerView explorer={x}/> : x.type === 'transformer-block' ? <TransformerBlockExplorerView explorer={x}/> : <SelfAttentionExplorerView explorer={x}/>;
  if (isServing(x)) return <ServingExplorerView explorer={x}/>;
  if (isScaling(x)) return <ScalingExplorerView explorer={x}/>;
  if (isVision(x)) return x.type === 'heatmap' ? <HeatmapExplorerView explorer={x}/> : x.type === 'conv' ? <ConvExplorerView explorer={x}/> : <ArchitectureExplorerView explorer={x}/>;
  if (isGenerate(x)) return x.type === 'latent' ? <LatentExplorerView explorer={x}/> : x.type === 'duel' ? <DuelExplorerView explorer={x} dataset={of(x.dataset)}/> : x.type === 'diffusion' ? <DiffusionExplorerView explorer={x}/> : x.type === 'warp' ? <WarpExplorerView explorer={x}/> : x.type === 'flow' ? <FlowExplorerView explorer={x}/> : x.type === 'guide' ? <GuideExplorerView explorer={x}/> : x.type === 'edit' ? <EditExplorerView explorer={x}/> : x.type === 'stages' ? <StagesExplorerView explorer={x}/> : x.type === 'attention' ? <AttentionExplorerView explorer={x}/> : x.type === 'control' ? <ControlExplorerView explorer={x}/> : x.type === 'image-tokens' ? <ImageTokensExplorerView explorer={x}/> : x.type === 'video' ? <VideoExplorerView explorer={x}/> : <MelodyExplorerView explorer={x}/>;
  const dataset = of(x.dataset);
  switch (x.type) {
    case 'regression': return <RegressionExplorerView explorer={x} dataset={dataset}/>;
    case 'classification': return <ClassificationExplorerView explorer={x} dataset={dataset}/>;
    case 'bayes': return <BayesExplorerView explorer={x} dataset={dataset}/>;
    case 'tree': return <TreeExplorerView explorer={x} dataset={dataset}/>;
    case 'ensemble': return <EnsembleExplorerView explorer={x} dataset={dataset}/>;
    case 'margin': return <MarginExplorerView explorer={x} dataset={dataset}/>;
    case 'feature': return <FeatureExplorerView explorer={x} dataset={dataset}/>;
    case 'cluster': return <ClusterExplorerView explorer={x} dataset={dataset}/>;
    case 'hierarchy': return <HierarchyExplorerView explorer={x} dataset={dataset}/>;
    case 'density': return <DensityExplorerView explorer={x} dataset={dataset}/>;
    case 'pca': return <PcaExplorerView explorer={x} dataset={dataset}/>;
    case 'metric': return <MetricExplorerView explorer={x} dataset={dataset}/>;
    case 'errors': return <ErrorExplorerView explorer={x} dataset={dataset}/>;
    case 'balance': return <BalanceExplorerView explorer={x} dataset={dataset}/>;
    case 'tune': return <TuneExplorerView explorer={x} dataset={dataset}/>;
    case 'pipeline': return <PipelineExplorerView explorer={x} dataset={dataset}/>;
    case 'explain': return <ExplainExplorerView explorer={x} dataset={dataset}/>;
    case 'cv': return <CvExplorerView explorer={x} dataset={dataset}/>;
    default: return <DataExplorerView explorer={x} dataset={dataset}/>;
  }
}
const ML = lessons.filter(l => /^(ML(0[1-9]|1[0-9]|2[0-5])|DL0[1-9]|DL1[1-9]|DL2[0-5]|GEN0[3-7]|GEN09|GEN1[0-5])$/.test(l.lessonId));
const explorers = ML.flatMap(l => { const ml = curriculum.contents[l.lessonId]!.ml!; return ml.explorers.map(x => ({ lesson: l.lessonId, id: x.id, type: x.type ?? 'data', box: () => view(x, id => datasetOf(ml, id)) })); });

const mounted: { root?: Root; container: HTMLElement }[] = [];
afterEach(() => {
  for (const m of mounted.splice(0)) { if (m.root) act(() => m.root!.unmount()); m.container.remove(); }
  vi.restoreAllMocks();
});
const container = (html: string) => { const c = document.createElement('div'); c.innerHTML = html; document.body.append(c); mounted.push({ container: c }); return c; };
const controlsOf = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>('select, input, button, textarea')];
const notesOf = (c: HTMLElement) => [...c.querySelectorAll('p')].filter(p => p.textContent === EXPLORER_LOADING);

it('covers ML01–ML25, DL01–DL09, DL11–DL25, GEN03–GEN07, GEN09–GEN15 and every kind of explorer they use', () => {
  expect(ML).toHaveLength(61);
  expect(new Set(explorers.map(x => x.lesson)).size).toBe(61);
  expect(new Set(explorers.map(x => x.type))).toEqual(new Set(['data', 'regression', 'classification', 'bayes', 'tree', 'ensemble', 'margin', 'feature', 'cluster', 'hierarchy', 'density', 'pca', 'metric', 'errors', 'cv', 'balance', 'tune', 'pipeline', 'explain', 'network', 'activation', 'surface', 'graph', 'backprop', 'training', 'transfer', 'checkpoint', 'clinic', 'normalize', 'conv', 'heatmap', 'serving', 'architecture', 'recurrent', 'window', 'self-attention', 'transformer-block', 'latent', 'duel', 'diffusion', 'warp', 'flow', 'guide', 'edit', 'stages', 'attention', 'control', 'video', 'melody']));
});

it('almost every one has something to operate', () => {
  expect(explorers.filter(x => !controlsOf(container(renderToString(x.box()))).length).map(x => x.id)).toEqual(['ml01-needs']);
});

describe('an explorer before and after hydration', () => {
  it.each(explorers)('$lesson $id ($type)', async ({ box }) => {
    const c = container(renderToString(box())), before = controlsOf(c), notes = notesOf(c), gates = c.querySelectorAll('fieldset[data-hydration-gate]');
    // A short table alone has nothing to operate: no gate, and no note about controls that are not there.
    if (!before.length) { expect([gates.length, notes.length, c.querySelectorAll('table').length]).toEqual([0, 0, 1]); return; }
    // One gate and one note; every control is disabled by the gate, which the note describes.
    expect(gates).toHaveLength(1);
    expect(notes).toHaveLength(1);
    expect(gates[0].getAttribute('aria-describedby')).toBe(notes[0].id);
    // CLICK-LOST-A: what one sees, the same bar for every part; a screen reader has the note.
    expect([...c.querySelectorAll('[data-loading-bar]')].map(b => [b.textContent, b.getAttribute('aria-hidden'), b.previousElementSibling])).toEqual([[LOADING_BAR, 'true', notes[0]]]);
    for (const el of before) expect(el.matches('fieldset[data-hydration-gate][disabled] :disabled'), el.outerHTML.slice(0, 90)).toBe(true);
    // What there is to read is there: the title and the data's note outside the gate, and a chart or a table with numbers.
    expect(c.querySelector('h3')!.closest('fieldset')).toBeNull();
    const shown = c.querySelectorAll('svg[role="img"], table');
    expect(shown.length).toBeGreaterThan(0);
    for (const el of shown) expect(el.closest('[hidden], [aria-hidden="true"], [inert]')).toBeNull();
    const charts = c.querySelectorAll('svg[role="img"]').length, tables = c.querySelectorAll('table').length;

    const link = document.createElement('a'); link.href = '#'; c.before(link); link.focus();
    const errors: unknown[] = [], consoleError = vi.spyOn(console, 'error');
    await act(async () => { mounted.at(-1)!.root = hydrateRoot(c, box(), { onRecoverableError: e => errors.push(e) }); });
    expect(errors).toEqual([]);
    expect(consoleError).not.toHaveBeenCalled();
    expect(controlsOf(c).slice(0, before.length)).toEqual(before);
    expect(notesOf(c)).toHaveLength(0);
    expect(c.querySelector('[aria-describedby$="-loading"]')).toBeNull();
    for (const el of controlsOf(c)) if (el.matches(':disabled')) expect(el.hasAttribute('disabled'), el.outerHTML.slice(0, 90)).toBe(true);
    expect([c.querySelectorAll('svg[role="img"]').length, c.querySelectorAll('table').length]).toEqual([charts, tables]);
    expect(document.activeElement).toBe(link);
    link.remove();
  });
});
