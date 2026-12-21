'use client';

import dynamic from 'next/dynamic';
import type { MlDataset } from '@/lib/ml/data';
import type { DeepExplorer } from '@/lib/ml/deep';
import type { GenerateExplorer } from '@/lib/ml/generate';
import type { LearnExplorer } from '@/lib/ml/learn';
import type { MlExercise, MlExplorer } from '@/lib/ml/lesson';
import type { SequentialExplorer } from '@/lib/ml/sequential';
import type { ScalingExplorer } from '@/lib/ml/budget';
import type { ServingExplorer } from '@/lib/ml/deploy';
import type { VisionExplorer } from '@/lib/ml/vision';
import { MlExerciseBox } from './ml-exercise';
import './ml-explorer.module.css';
import './image-tokens-explorer.module.css';

/*
 * ENG-ML4a: what ml-lazy.tsx loads. Only the machine learning lessons get here; each kind of explorer is still a chunk of
 * its own, loaded by the lessons that have one.
 *
 * Next preloads what this file imports, not what its dynamic() calls load: a page's HTML links the style sheet of this
 * file only. So the explorers' styles are imported here, or the server-drawn explorers would stand unstyled until their
 * scripts arrive; and so is the exercise box, which every one of these lessons has.
 */
const DataExplorerView = dynamic(() => import('./data-explorer').then(m => m.DataExplorerView));
/** ENG-ML2a (ME1): regression. */
const RegressionExplorerView = dynamic(() => import('./regression-explorer').then(m => m.RegressionExplorerView));
/** ENG-ML3a (ME2): classification and naive Bayes. */
const ClassificationExplorerView = dynamic(() => import('./classification-explorer').then(m => m.ClassificationExplorerView));
const BayesExplorerView = dynamic(() => import('./bayes-explorer').then(m => m.BayesExplorerView));
/** ENG-ML4a (ME3): decision trees, and the forests and boosting made of them. */
const TreeExplorerView = dynamic(() => import('./tree-explorer').then(m => m.TreeExplorerView));
const EnsembleExplorerView = dynamic(() => import('./ensemble-explorer').then(m => m.EnsembleExplorerView));
/** ENG-ML5a (ME3): the support vector machine. */
const MarginExplorerView = dynamic(() => import('./margin-explorer').then(m => m.MarginExplorerView));
/** ENG-ML6a (ME4): feature engineering. */
const FeatureExplorerView = dynamic(() => import('./feature-explorer').then(m => m.FeatureExplorerView));
/** ENG-ML7a (ME5): k-means. */
const ClusterExplorerView = dynamic(() => import('./cluster-explorer').then(m => m.ClusterExplorerView));
/** ENG-ML7b (ME5): agglomerative clustering and DBSCAN. */
const HierarchyExplorerView = dynamic(() => import('./hierarchy-explorer').then(m => m.HierarchyExplorerView));
const DensityExplorerView = dynamic(() => import('./density-explorer').then(m => m.DensityExplorerView));
/** ENG-ML7c (ME5): principal components. */
const PcaExplorerView = dynamic(() => import('./pca-explorer').then(m => m.PcaExplorerView));
/** ENG-ML8a (ME6): evaluation metrics. */
const MetricExplorerView = dynamic(() => import('./metric-explorer').then(m => m.MetricExplorerView));
const ErrorExplorerView = dynamic(() => import('./metric-explorer').then(m => m.ErrorExplorerView));
/** ENG-ML8b (ME6): cross-validation. */
const CvExplorerView = dynamic(() => import('./cv-explorer').then(m => m.CvExplorerView));
/** ENG-ML8c (ME6): unequal classes. */
const BalanceExplorerView = dynamic(() => import('./balance-explorer').then(m => m.BalanceExplorerView));
/** ENG-ML8d (ME6): the settings search. */
const TuneExplorerView = dynamic(() => import('./tune-explorer').then(m => m.TuneExplorerView));
/** ENG-ML9a (ME7): pipelines. */
const PipelineExplorerView = dynamic(() => import('./pipeline-explorer').then(m => m.PipelineExplorerView));
const ExplainExplorerView = dynamic(() => import('./explain-explorer').then(m => m.ExplainExplorerView));

/** ENG-DL1 (DE1, DE2): networks, activation functions and losses, and gradient descent on a surface. */
const NetworkExplorerView = dynamic(() => import('./network-explorer').then(m => m.NetworkExplorerView));
const ActivationExplorerView = dynamic(() => import('./activation-explorer').then(m => m.ActivationExplorerView));
const SurfaceExplorerView = dynamic(() => import('./surface-explorer').then(m => m.SurfaceExplorerView));
/** ENG-DL2 (DE3, DE4): computational graphs, backpropagation, and small networks trained in the browser. */
const GraphExplorerView = dynamic(() => import('./graph-explorer').then(m => m.GraphExplorerView));
const BackpropExplorerView = dynamic(() => import('./backprop-explorer').then(m => m.BackpropExplorerView));
const TrainingExplorerView = dynamic(() => import('./training-explorer').then(m => m.TrainingExplorerView));
/** ENG-DL7: what is learned on one task used on another, and a series cut into windows. */
const TransferExplorerView = dynamic(() => import('./transfer-explorer').then(m => m.TransferExplorerView));
const WindowExplorerView = dynamic(() => import('./window-explorer').then(m => m.WindowExplorerView));
/** ENG-DL8, ENG-DL9: a training that stops and goes on, and trainings with one thing wrong. */
const CheckpointExplorerView = dynamic(() => import('./checkpoint-explorer').then(m => m.CheckpointExplorerView));
const ClinicExplorerView = dynamic(() => import('./clinic-explorer').then(m => m.ClinicExplorerView));
/** ENG-DL4: batch and layer normalization. */
const NormalizeExplorerView = dynamic(() => import('./normalize-explorer').then(m => m.NormalizeExplorerView));
/** ENG-DL5 (DE5): convolution and pooling, and the architectures made of them. */
const RecurrentExplorerView = dynamic(() => import('./recurrent-explorer').then(m => m.RecurrentExplorerView));
const SelfAttentionExplorerView = dynamic(() => import('./self-attention-explorer').then(m => m.SelfAttentionExplorerView));
const TransformerBlockExplorerView = dynamic(() => import('./transformer-block-explorer').then(m => m.TransformerBlockExplorerView));
const ConvExplorerView = dynamic(() => import('./conv-explorer').then(m => m.ConvExplorerView));
const ArchitectureExplorerView = dynamic(() => import('./architecture-explorer').then(m => m.ArchitectureExplorerView));
/** ENG-DL10: where a network's score comes from, and requests answered in batches. */
const HeatmapExplorerView = dynamic(() => import('./heatmap-explorer').then(m => m.HeatmapExplorerView));
const ServingExplorerView = dynamic(() => import('./serving-explorer').then(m => m.ServingExplorerView));
/** ENG-LLM-A: a scaling law and what a budget buys. */
const ScalingExplorerView = dynamic(() => import('./scaling-explorer').then(m => m.ScalingExplorerView));

/** ENG-GEN2 (GE1–GE3): latent spaces, two networks against each other, and diffusion. */
const LatentExplorerView = dynamic(() => import('./latent-explorer').then(m => m.LatentExplorerView));
const DuelExplorerView = dynamic(() => import('./duel-explorer').then(m => m.DuelExplorerView));
const DiffusionExplorerView = dynamic(() => import('./diffusion-explorer').then(m => m.DiffusionExplorerView));
/** ENG-GEN3 (GE5): an invertible change of one number, and flows. */
const WarpExplorerView = dynamic(() => import('./flow-explorer').then(m => m.WarpExplorerView));
const FlowExplorerView = dynamic(() => import('./flow-explorer').then(m => m.FlowExplorerView));
/** ENG-GEN4: steering to a kind, and editing a picture. */
const GuideExplorerView = dynamic(() => import('./steer-explorer').then(m => m.GuideExplorerView));
const EditExplorerView = dynamic(() => import('./steer-explorer').then(m => m.EditExplorerView));
/** ENG-GEN4: the stages of a system, attention, and several conditions. */
const StagesExplorerView = dynamic(() => import('./assemble-explorer').then(m => m.StagesExplorerView));
const AttentionExplorerView = dynamic(() => import('./assemble-explorer').then(m => m.AttentionExplorerView));
const ControlExplorerView = dynamic(() => import('./assemble-explorer').then(m => m.ControlExplorerView));
/** GE11: how many tokens a picture takes. */
const ImageTokensExplorerView = dynamic(() => import('./image-tokens-explorer').then(m => m.ImageTokensExplorerView));
/** ENG-GEN5: a clip, frame by frame or all at once. */
const VideoExplorerView = dynamic(() => import('./video-explorer').then(m => m.VideoExplorerView));
const MelodyExplorerView = dynamic(() => import('./melody-explorer').then(m => m.MelodyExplorerView));

export type MlPartProps = { explorer: Exclude<MlExplorer, DeepExplorer | LearnExplorer | VisionExplorer | SequentialExplorer | GenerateExplorer | ServingExplorer | ScalingExplorer>; dataset: MlDataset } | { explorer: DeepExplorer | LearnExplorer | VisionExplorer | SequentialExplorer | GenerateExplorer | ServingExplorer | ScalingExplorer; dataset?: MlDataset } | { exercise: MlExercise };

export function MlPart(props: MlPartProps) {
  if ('exercise' in props) return <MlExerciseBox exercise={props.exercise}/>;
  // A deep-learning explorer may have no dataset; every other one has (the two shapes of MlPartProps).
  const { explorer: x } = props, dataset = props.dataset!;
  switch (x.type) {
    case 'graph': return <GraphExplorerView explorer={x}/>;
    case 'backprop': return <BackpropExplorerView explorer={x}/>;
    case 'training': return <TrainingExplorerView explorer={x} dataset={dataset}/>;
    case 'transfer': return <TransferExplorerView explorer={x} dataset={dataset}/>;
    case 'checkpoint': return <CheckpointExplorerView explorer={x} dataset={dataset}/>;
    case 'clinic': return <ClinicExplorerView explorer={x} dataset={dataset}/>;
    case 'window': return <WindowExplorerView explorer={x}/>;
    case 'normalize': return <NormalizeExplorerView explorer={x}/>;
    case 'recurrent': return <RecurrentExplorerView explorer={x}/>;
    case 'self-attention': return <SelfAttentionExplorerView explorer={x}/>;
    case 'transformer-block': return <TransformerBlockExplorerView explorer={x}/>;
    case 'conv': return <ConvExplorerView explorer={x}/>;
    case 'architecture': return <ArchitectureExplorerView explorer={x}/>;
    case 'heatmap': return <HeatmapExplorerView explorer={x}/>;
    case 'serving': return <ServingExplorerView explorer={x}/>;
    case 'scaling': return <ScalingExplorerView explorer={x}/>;
    case 'latent': return <LatentExplorerView explorer={x}/>;
    case 'duel': return <DuelExplorerView explorer={x} dataset={dataset}/>;
    case 'diffusion': return <DiffusionExplorerView explorer={x}/>;
    case 'warp': return <WarpExplorerView explorer={x}/>;
    case 'flow': return <FlowExplorerView explorer={x}/>;
    case 'guide': return <GuideExplorerView explorer={x}/>;
    case 'edit': return <EditExplorerView explorer={x}/>;
    case 'stages': return <StagesExplorerView explorer={x}/>;
    case 'attention': return <AttentionExplorerView explorer={x}/>;
    case 'control': return <ControlExplorerView explorer={x}/>;
    case 'image-tokens': return <ImageTokensExplorerView explorer={x}/>;
    case 'video': return <VideoExplorerView explorer={x}/>;
    case 'melody': return <MelodyExplorerView explorer={x}/>;
    case 'network': return <NetworkExplorerView explorer={x} dataset={props.dataset}/>;
    case 'activation': return <ActivationExplorerView explorer={x}/>;
    case 'surface': return <SurfaceExplorerView explorer={x} dataset={props.dataset}/>;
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
    case 'metric': return <MetricExplorerView explorer={x} dataset={dataset}/>;
    case 'errors': return <ErrorExplorerView explorer={x} dataset={dataset}/>;
    case 'cv': return <CvExplorerView explorer={x} dataset={dataset}/>;
    case 'balance': return <BalanceExplorerView explorer={x} dataset={dataset}/>;
    case 'tune': return <TuneExplorerView explorer={x} dataset={dataset}/>;
    case 'pipeline': return <PipelineExplorerView explorer={x} dataset={dataset}/>;
    case 'explain': return <ExplainExplorerView explorer={x} dataset={dataset}/>;
    case 'pca': return <PcaExplorerView explorer={x} dataset={dataset}/>;
    default: return <DataExplorerView explorer={x} dataset={dataset}/>;
  }
}
