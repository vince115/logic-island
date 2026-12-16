import { parseNumber } from '@/lib/number-answer';
import { bayesProblems, fitBayes, MAX_TEXT, priorOf, readText, scoreBayes, wordProbability, type Bayes, type BayesSpec, type Reading } from './bayes';
import { accuracyOf, bestCurve, binaryPoints, byPenalty, classesOf, classOf, classificationProblems, classify, confusionAt, CONFUSION, curveLoss, decisionAt, fitClassifier, marginOf, neighborsOf, positives, scoreClassifier, slackAt, streetAt, streetOf, supportRows, supportUnsure, type Classifier, type ClassificationSpec, type Confusion } from './classification';
import { GAMMA_RANGE, penaltiesOf, type Kernel } from './svm';
import { agglomerate, cut, densityDoubt, densityProblems, dbscan, hierarchyDoubt, hierarchyProblems, kDistances, LINKAGES, median, type DensitySpec, type Hierarchy, type HierarchySpec } from './density';
import { aucOf, averagePrecision, cheapest, costOf, fBeta, rankDoubt, rateOf, residualsOf, scoreOfResiduals, thresholdDoubt, THRESHOLDS, withOutlier, worstOf, type Rate, type Scored } from './metrics';
import { componentsFor, kept, pca, pcaDoubt, pcaProblems, rebuildError, shareDoubt, STEP_DEGREES, varianceAlong, type Pca, type PcaSpec } from './pca';
import { clusterProblems, clusteringDoubt, elbow, elbowSpec, finalOf, kMeans, MAX_K as MAX_CLUSTERS, meanOf, silhouettes, spaceOf, toUnits, type ClusterSpec, type Clustering } from './cluster';
import { bestStep, derive, featureProblems, filterRanking, forwardPath, learns, trainCorrelation, type FeatureSet } from './features';
import { BALANCES, classWeights, type Balance } from './balance';
import { classAtOf, crossValidate, cvDoubt, cvProblems, foldAucs, foldProblems, foldsBalanceDoubt, foldsOf, betterBy, learningRows, metricsFor, cvParts, outOfFold, resampledFirst, trainedOn, type CvMetric, type CvModel, type Fold, type FoldSpec, type Scores } from './cv';
import { deepExplorerProblems, deepQueryValue, deepShapeOf, isDeep, isDeepQuery, type DeepExplorer, type DeepQuery } from './deep';
import { isLearn, isLearnQuery, learnExplorerProblems, learnQueryValue, learnShapeOf, isTransfer, type LearnExplorer, type LearnQuery } from './learn';
import { isSequential, isSequentialQuery, sequentialExplorerProblems, sequentialQueryValue, sequentialShapeOf, type SequentialExplorer, type SequentialQuery } from './sequential';
import { budgetQueryValue, isBudgetQuery, isScaling, scalingProblems, type BudgetQuery, type ScalingExplorer } from './budget';
import { deployQueryValue, deployShapeOf, isDeployQuery, isServing, servingProblems, type DeployQuery, type ServingExplorer } from './deploy';
import { isVision, isVisionQuery, visionExplorerProblems, visionQueryValue, visionShapeOf, type VisionExplorer, type VisionQuery } from './vision';
import { generateExplorerProblems, generateQueryValue, generateShapeOf, isGenerate, isGenerateQuery, type GenerateExplorer, type GenerateQuery } from './generate';
import { columnIndex, columnOf, datasetProblems, numberColumn, rowsOf, rowsWhere, type Condition, type MlDataset } from './data';
import { PARTS, prepare, prepProblems, score, splitRows, type Part, type PrepSpec } from './prep';
import { isSeed } from '@/lib/llm/prng';
import { fitPipe, PIPE_MEMBERS, pipeDoubt, pipeFinal, pipeFolds, pipeParts, pipeProblems, pipeScores, learn, saidBy, teamAnswers, teamDoubt, teamScores, type PipeSpec, type TeamWay, type Where } from './pipe';
import { dependenceOf, explainRows, featuresOfPipe, groupsOf as groupReports, MAX_SHAPLEY, permutationImportances, shapleyOf, treeImportances, weightsOf, type ExplainMetric } from './explain';
import { bestOf, drawProblems, fitsOf, gridOf, nested, nestedDoubt, nestedFits, modelWith, randomOf, search, searchRows, tuneDoubt, tuneProblems, type Setting, type Space, type Value } from './tune';
import { ALPHAS, descend, errorsByDegree, fitRegression, isPenalized, lineError, MAX_DEGREE, MAX_STEPS, METRICS, penaltyPath, predictWith, regressionProblems, sampledFrom, scorePart, standardize, type Fit, type Metric, type RegressionSpec } from './regression';
import { boxPlot, correlation, duplicateRows, groupsOf, histogram, MAX_BINS, mostCommon, pairsOf, stat, valuesOf, type Stat } from './stats';
import { accuracyByDepth, accuracyByTrees, boostedAt, cutsOf, depthOf, ensembleProblems, errorsByRound, fitBoosting, fitForest, fitTree, impurityOf, leafOf, leavesOf, MAX_DEPTH, outOfBag, rankedSplits, reportSplit, scoreForest, scoreTree, treeProblems, votesOf,
  type BoostSpec, type Criterion, type EnsembleSpec, type ForestSpec, type TreeSpec } from './tree';

/*
 * ENG-ML1a (2026-12-11, docs/curriculum/ML1A_DATA_EXPLORER.md): the ml-explorer lesson capability, stage ME0; ENG-ML2a
 * added ME1, regression (docs/curriculum/ML2A_REGRESSION_EXPLORER.md); ENG-ML3a added ME2, classification
 * (docs/curriculum/ML3A_CLASSIFICATION_EXPLORER.md); ENG-ML4a added ME3, trees (docs/curriculum/ML4A_TREE_EXPLORER.md). A lesson carries small datasets and data explorers over them (`content.ml`), shown in its sections by id like any example, and
 * exercises. Everything is computed in the browser from the lesson's own data; there is no recorded training result.
 *
 * Every computed exercise writes its answer and the query it comes from; mlContentProblems recomputes each one, and
 * checks that every typical mistake is rejected. A classify exercise (is this regression or clustering?) is a judgement,
 * so its key is authored, with a reason for every item.
 */

// ---- explorers ----------------------------------------------------------------------------------------------------
/** table: the rows; summary: statistics by column; distribution: histogram and box plot; groups: a column by category; relation: scatter plot; prep: split, fill, scale, encode and score. */
export const DATA_VIEWS = ['table', 'summary', 'distribution', 'groups', 'relation', 'prep'] as const;
export type DataView = typeof DATA_VIEWS[number];
export interface DataExplorer {
  id: string; title: string; description: string;
  /** The id of one of the lesson's datasets. */
  dataset: string;
  /** The views offered; the first is open at the start. */
  views: DataView[];
  /** What the views show at first (defaults: the first columns that fit). */
  start?: { column?: string; bins?: number; by?: string; x?: string; y?: string; color?: string };
  /** The preparation the prep view starts from; needed when `views` has prep. */
  prep?: PrepSpec;
}
export const DEFAULT_BINS = 8;
/**
 * ME1 (ENG-ML2a): regression. table: the rows; line: a line set by hand; descent: gradient descent step by step; model:
 * fit and score; degrees: errors by polynomial degree; learning: by the number of training rows; variance: the same model
 * on fresh samples; penalty: ridge, lasso and elastic net by α.
 */
export const REGRESSION_VIEWS = ['table', 'line', 'descent', 'model', 'degrees', 'learning', 'variance', 'penalty'] as const;
export type RegressionView = typeof REGRESSION_VIEWS[number];
export interface SliderRange { min: number; max: number; step: number; start: number }
export interface RegressionExplorer {
  type: 'regression';
  id: string; title: string; description: string; dataset: string;
  views: RegressionView[];
  /** The regression the views start from; line and descent use its only feature and its target, over every row. */
  regression: RegressionSpec;
  /** The sliders of the line view; needed when `views` has line. */
  line?: { slope: SliderRange; intercept: SliderRange };
  /** The descent view's learning rates, and whether it starts with the feature standardized; needed when `views` has descent. */
  descent?: { rates: number[]; standardized: boolean };
  /** The highest degree offered; default 10. */
  maxDegree?: number;
}
export const DEFAULT_MAX_DEGREE = 10;
/**
 * ME2 (ENG-ML3a): classification. table: the rows; point: one point, its neighbours or scores and its class; boundary:
 * the plane cut into classes; neighbors: accuracy by k; dimensions: k-NN with columns of noise; sigmoid: a curve set by
 * hand; threshold: the counts at a threshold; loss: cross-entropy by the probability given to the true class.
 */
export const CLASSIFICATION_VIEWS = ['table', 'point', 'boundary', 'neighbors', 'dimensions', 'sigmoid', 'threshold', 'loss'] as const;
export type ClassificationView = typeof CLASSIFICATION_VIEWS[number];
export interface ClassificationExplorer {
  type: 'classification';
  id: string; title: string; description: string; dataset: string;
  views: ClassificationView[];
  classification: ClassificationSpec;
  /** The sliders of the sigmoid view; needed when `views` has sigmoid. */
  sigmoid?: { weight: SliderRange; bias: SliderRange };
  /** Where the point view's point starts; by default at the middle of each feature. */
  point?: Record<string, number>;
  /** The largest k offered; default 15, or all the training rows when there are fewer. */
  maxK?: number;
}
export const DEFAULT_MAX_K = 15, MAX_K = 50;
/** ME2 (ENG-ML3a): naive Bayes on texts. table: the rows; words: every word's probability in each class; message: one text, step by step; score: every test text. */
export const BAYES_VIEWS = ['table', 'words', 'message', 'score'] as const;
export type BayesView = typeof BAYES_VIEWS[number];
export interface BayesExplorer {
  type: 'bayes';
  id: string; title: string; description: string; dataset: string;
  views: BayesView[];
  bayes: BayesSpec;
  /** The texts offered in the message view, the first one open; needed when `views` has message. */
  messages?: string[];
}
/**
 * ME3 (ENG-ML4a): one decision tree. table: the rows; split: one question on every row, and how much purer it makes them;
 * tree: the tree grown on the training rows, with a point's way down it; boundary: the plane cut into classes; depths:
 * accuracy by the greatest depth.
 */
export const TREE_VIEWS = ['table', 'split', 'tree', 'boundary', 'depths'] as const;
export type TreeView = typeof TREE_VIEWS[number];
export interface TreeExplorer {
  type: 'tree';
  id: string; title: string; description: string; dataset: string;
  views: TreeView[];
  tree: TreeSpec;
  /** Where the tree view's point starts; by default at the middle of each feature. */
  point?: Record<string, number>;
  /** The greatest depth offered; default 8. */
  deepest?: number;
}
export const DEFAULT_DEEPEST = 8;
/**
 * ME3 (ENG-ML4a): many trees. A random forest: bootstrap (which rows each tree drew), votes (one point), trees (accuracy
 * by the number of trees, out-of-bag too), stability (one tree against the forest, split eight ways). Gradient boosting:
 * residuals (what is left after each round; one feature), rounds (error by the number of rounds).
 */
export const FOREST_VIEWS = ['table', 'bootstrap', 'votes', 'trees', 'stability'] as const;
export const BOOSTING_VIEWS = ['table', 'residuals', 'rounds'] as const;
export type EnsembleView = typeof FOREST_VIEWS[number] | typeof BOOSTING_VIEWS[number];
export interface EnsembleExplorer {
  type: 'ensemble';
  id: string; title: string; description: string; dataset: string;
  views: EnsembleView[];
  ensemble: EnsembleSpec;
  /** Where the votes view's point starts; by default at the middle of each feature. */
  point?: Record<string, number>;
}
/**
 * ME3, the other half (ENG-ML5a, docs/curriculum/ML5A_SVM_EXPLORER.md): the support vector machine. table: the rows;
 * street: a line set by hand and the street around it, next to the widest; boundary: the plane, the street |f| ≤ 1 and the
 * support vectors; penalties: accuracy and support vectors by C; kernels: linear, polynomial and RBF side by side.
 */
export const MARGIN_VIEWS = ['table', 'street', 'boundary', 'penalties', 'kernels'] as const;
export type MarginView = typeof MARGIN_VIEWS[number];
export interface MarginExplorer {
  type: 'margin';
  id: string; title: string; description: string; dataset: string;
  views: MarginView[];
  /** Two number features and a support vector machine. */
  classification: ClassificationSpec;
  /** The street view's line at first: its heights (of the second feature) at the least and the greatest value of the first; needed when `views` has street. */
  street?: [number, number];
  /** The kernels view's polynomial degree and RBF γ; needed when `views` has kernels. */
  kernels?: { degree: 2 | 3; gamma: number };
  /** Where the boundary view's point starts; by default at the middle of each feature. */
  point?: Record<string, number>;
}
/** The C values the kernels view offers: every kernel allows them. */
export const KERNEL_PENALTIES = [0.01, 0.1, 1, 10];
/**
 * ME4 (ENG-ML6a, docs/curriculum/ML6A_FEATURE_EXPLORER.md): feature engineering on a table. table: the table with the new
 * columns; compare: a linear regression on the features ticked, next to the last ones; bins: a number column as a line
 * and as groups; encoding: a category's target means, learned from the training rows or (a leak) from every row;
 * selection: the filter (correlation), wrapper (forward selection) and embedded (lasso) methods.
 */
export const FEATURE_VIEWS = ['table', 'compare', 'bins', 'encoding', 'selection'] as const;
export type FeatureView = typeof FEATURE_VIEWS[number];
export interface FeatureExplorer {
  type: 'feature';
  id: string; title: string; description: string;
  /** The source table; the explorer adds `features` to it. */
  dataset: string;
  views: FeatureView[];
  features: FeatureSet;
  /** The columns that can be ticked (the source's and the steps'), and those ticked at first. */
  candidates: string[];
  start: string[];
  /** The bins view's number column at first, how it is cut and into how many groups; needed when `views` has bins. */
  bins?: { column: string; method: 'width' | 'quantile'; bins: number };
  /** The encoding view's category column at first and its smoothing; needed when `views` has encoding. */
  encode?: { column: string; smoothing: number };
  /** The selection view's lasso α at first, one of SELECTION_ALPHAS; needed when `views` has selection. */
  selection?: { alpha: number };
}
export const SMOOTHINGS = [0, 1, 5, 20];
export const SELECTION_ALPHAS = [0.1, 0.3, 1, 3, 10];
/** ME4: a table made from another by a feature set; queries and explorers name it by its id like any dataset. */
export interface DerivedDataset { id: string; title: string; note: string; from: string; features: FeatureSet }
/**
 * ME5 (ENG-ML7a, docs/curriculum/ML7A_CLUSTERING_EXPLORER.md): k-means. steps: assign and update round by round on a
 * scatter plot; elbow: the inertia of k = 1…8; silhouette: every point's silhouette by cluster; table: each row's cluster.
 */
export const CLUSTER_VIEWS = ['steps', 'elbow', 'silhouette', 'table'] as const;
export type ClusterView = typeof CLUSTER_VIEWS[number];
export interface ClusterExplorer {
  type: 'cluster';
  id: string; title: string; description: string; dataset: string;
  views: ClusterView[];
  /** The k-means at first; the learner may change k, the start and (with scaleToggle) the scale. */
  clustering: ClusterSpec;
  /** The two features on the plot's axes; by default the first two. */
  plot?: [string, string];
  scaleToggle?: boolean;
}
/**
 * ME5, second part (ENG-ML7b, docs/curriculum/ML7B_HIERARCHY_DENSITY_EXPLORER.md). Hierarchy: merges, merge by merge on a
 * scatter plot; dendrogram: the tree cut at k; linkages: the four linkages at one k; table: each row's cluster. Density:
 * dbscan: core, border and noise points for an eps and minSamples; kdistance: the sorted k-distances; table.
 */
export const HIERARCHY_VIEWS = ['merges', 'dendrogram', 'linkages', 'table'] as const;
export type HierarchyView = typeof HIERARCHY_VIEWS[number];
export const DENSITY_VIEWS = ['dbscan', 'kdistance', 'table'] as const;
export type DensityView = typeof DENSITY_VIEWS[number];
/** The rows a dendrogram (and the merges view) can label: 8–40. */
export const MIN_TREE_ROWS = 8, MAX_TREE_ROWS = 40;
export interface HierarchyExplorer {
  type: 'hierarchy';
  id: string; title: string; description: string; dataset: string;
  views: HierarchyView[];
  /** The linkage and the cut at first; the learner may change both. */
  hierarchy: HierarchySpec;
  plot?: [string, string];
}
export interface DensityExplorer {
  type: 'density';
  id: string; title: string; description: string; dataset: string;
  views: DensityView[];
  /** eps and minSamples at first; the learner moves eps along the slider and picks minSamples 2–10. */
  density: DensitySpec;
  eps: { min: number; max: number; step: number };
  plot?: [string, string];
}
export const DENSITY_MIN_SAMPLES = [2, 3, 4, 5, 6, 7, 8, 9, 10];
/**
 * ME5, third part (ENG-ML7c, docs/curriculum/ML7C_PCA_EXPLORER.md): principal components, for the data-explorer activity.
 * direction: a line turned through two features and the variance along it; scree: each component's share and the running
 * total; projection: the rows on two components; loadings: a component's weights; rebuild: a row from k components; table.
 */
export const PCA_VIEWS = ['direction', 'scree', 'projection', 'loadings', 'rebuild', 'table'] as const;
export type PcaView = typeof PCA_VIEWS[number];
export const SHARES = [0.5, 0.7, 0.8, 0.9, 0.95, 0.99];
export interface PcaExplorer {
  type: 'pca';
  id: string; title: string; description: string; dataset: string;
  views: PcaView[];
  pca: PcaSpec;
  /** The two features of the direction view; needed when `views` has direction. */
  pair?: [string, string];
  /** A category column with at most three values, which colours the projection. */
  color?: string;
}
/**
 * ME6, first part (ENG-ML8a, docs/curriculum/ML8A_METRIC_EXPLORER.md): how good a trained classifier is. matrix: the counts
 * at a threshold and the rates made of them; roc and pr: the two curves, with the threshold's point; cost: what the
 * mistakes cost at each threshold; table. The threshold is shared by the views.
 */
export const METRIC_VIEWS = ['matrix', 'roc', 'pr', 'cost', 'table'] as const;
export type MetricView = typeof METRIC_VIEWS[number];
export interface MistakeCost { fp: number; fn: number }
export const COSTS = [1, 2, 5, 10, 20, 50];
export interface MetricExplorer {
  type: 'metric';
  id: string; title: string; description: string; dataset: string;
  views: MetricView[];
  /** Logistic regression on two classes; the second one is the positive class. */
  classification: ClassificationSpec;
  /** Where the threshold starts, one of THRESHOLDS. */
  threshold: number;
  /** What a false alarm and a miss cost at first, each one of COSTS; needed when `views` has cost. */
  cost?: MistakeCost;
}
/** ME6: a regression's errors on its test rows. errors: each row's miss, MAE, RMSE and R², and what one bad row does to them; table. */
export const ERROR_VIEWS = ['errors', 'table'] as const;
export type ErrorView = typeof ERROR_VIEWS[number];
export interface ErrorExplorer {
  type: 'errors';
  id: string; title: string; description: string; dataset: string;
  views: ErrorView[];
  regression: RegressionSpec;
  /** How far the worst row can be moved further away, in the target's unit. */
  extra: { max: number; step: number };
}
/**
 * ME6, second part (ENG-ML8b, docs/curriculum/ML8B_CROSS_VALIDATION.md): cross-validation. folds: which rows each fold
 * trains on and is scored on; scores: a model's score on every fold, their mean and standard deviation; seeds: one split
 * against the mean of the folds, over many shuffles; compare: the models on the same folds, and the test part once at the
 * end; table. The cut, k, the seed and the score are shared by the views.
 */
export const CV_VIEWS = ['folds', 'scores', 'seeds', 'compare', 'table'] as const;
export type CvView = typeof CV_VIEWS[number];
/** in-order and shuffled: k-fold of the rows as they are, and in a seeded order. */
export const CV_CUTS = ['in-order', 'shuffled', 'stratified', 'loo', 'time'] as const;
export type CvCut = typeof CV_CUTS[number];
export const CV_KS = [2, 3, 4, 5, 6, 8, 10];
export const cutSpec = (cut: CvCut, k: number, seed: number): FoldSpec => cut === 'loo' ? { kind: 'loo' } : cut === 'time' ? { kind: 'time', k } : cut === 'in-order' ? { kind: 'kfold', k } : { kind: cut === 'shuffled' ? 'kfold' : 'stratified', k, seed };
export interface CvExplorer {
  type: 'cv';
  id: string; title: string; description: string; dataset: string;
  views: CvView[];
  /** One to eight, of one target and one split; compare needs two. */
  models: { label: string; model: CvModel }[];
  /** The cuts offered; the first is shown first. */
  cuts: CvCut[];
  /** One of CV_KS, the shuffle's seed and the score, at first. */
  k: number; seed: number; metric: CvMetric;
  /** The number column the rows are in order of: the test part is then the last rows. Needed for the cut by time. */
  time?: string;
}
/**
 * ME6, third part (ENG-ML8c, docs/curriculum/ML8C_IMBALANCE.md): two unequal classes. points: the rows a model trains on
 * after balancing, and where it draws the line; compare: the ways side by side, every learning row answered by a model
 * that did not train on it; leak: resampling inside the folds against resampling before them; table. The seed, the
 * model and the threshold are shared by the views.
 */
export const BALANCE_VIEWS = ['points', 'compare', 'leak', 'table'] as const;
export type BalanceView = typeof BALANCE_VIEWS[number];
export const BALANCE_WAYS = ['none', ...BALANCES] as const;
export type BalanceWay = typeof BALANCE_WAYS[number];
export const balanceOf = (way: BalanceWay, neighbors: number, seed: number): Balance | undefined => way === 'none' ? undefined : way === 'weight' ? { kind: 'weight' } : way === 'smote' ? { kind: 'smote', k: neighbors, seed } : { kind: way, seed };
export interface BalanceExplorer {
  type: 'balance';
  id: string; title: string; description: string; dataset: string;
  views: BalanceView[];
  /** One to four, of one target, split and pair of features; the second class is the positive one. Without a balance of their own. */
  models: { label: string; classification: ClassificationSpec }[];
  /** The ways offered, the first shown first. Weights are offered for logistic regression only. */
  ways: BalanceWay[];
  /** Stratified folds; the neighbours SMOTE looks at. */
  k: number; neighbors: number;
  /** Of the shuffle and of the resampling, at first. */
  seed: number;
  /** Where the threshold starts, one of THRESHOLDS. */
  threshold: number;
}
/**
 * ME6, fourth part (ENG-ML8d, docs/curriculum/ML8D_TUNING.md): choosing hyperparameters. grid: every pairing's mean over
 * the same folds, and the test part once at the end; random: the grid against as many seeded random candidates; progress:
 * the best mean after each random candidate; nested: the best mean, nested cross-validation and the test part side by
 * side; table. k, the folds' seed and the draws' seed are shared by the views.
 */
export const TUNE_VIEWS = ['grid', 'random', 'progress', 'nested', 'table'] as const;
export type TuneView = typeof TUNE_VIEWS[number];
export const TUNE_KS = [3, 4, 5, 6];
/** How many random candidates the progress view offers. */
export const TUNE_TRIES = [5, 10, 20, 40];
export interface TuneExplorer {
  type: 'tune';
  id: string; title: string; description: string; dataset: string;
  views: TuneView[];
  space: Space;
  /** One of TUNE_KS: the folds, stratified for a classification; and those inside each outer fold (nested). */
  k: number; inner: number;
  /** The folds' seed and the random candidates' one, at first. */
  seed: number; draw: number;
  metric: CvMetric;
}
/** The folds a search uses: shuffled, and stratified where there are classes. */
export const tuneFolds = (s: Space, k: number, seed: number): FoldSpec => ({ kind: s.model.type === 'classification' ? 'stratified' : 'kfold', k, seed });
/**
 * ME7, first part (ENG-ML9a, docs/curriculum/ML9A_PIPELINE.md): a pipeline. steps: what each step learned from a fold's
 * training rows, and one row of the fold on its way through; leak: each fold's score with the steps inside the folds and
 * with the steps before the model learned beforehand, and the test part; combine: three pipelines, their votes, the mean
 * of their probabilities and, on request, a stack; table. k and the folds' seed are shared by the views.
 */
export const PIPE_VIEWS = ['steps', 'leak', 'combine', 'table'] as const;
export type PipeView = typeof PIPE_VIEWS[number];
/** How many columns the leak view offers to keep, where the pipeline keeps some. */
export const PIPE_KEEPS = [1, 2, 3, 4];
export interface PipeExplorer {
  type: 'pipeline';
  id: string; title: string; description: string; dataset: string;
  views: PipeView[];
  pipe: PipeSpec;
  /** One of TUNE_KS; and the folds' seed at first. */
  k: number; seed: number;
  /** Exactly with the combine view: PIPE_MEMBERS pipelines with the same target and split, and the folds inside a fold for the stack. */
  team?: { members: { label: string; pipe: PipeSpec }[]; inner: number };
}
/** The folds inside a fold, for a stack. */
export const stackFolds = (inner: number, seed: number): FoldSpec => ({ kind: 'stratified', k: inner, seed });
/**
 * ME7, second part (ENG-ML9b, docs/curriculum/ML9B_EXPLAIN.md): why trained pipelines answer as they do. global: each
 * model's own measure of its features beside what the score loses when a feature is shuffled; one: a test row's answer
 * taken apart into Shapley values; depend: the answer when every row is given a value of a feature; groups: the answers
 * compared between the values of a column; table. The models are trained on every row but the test part.
 */
export const EXPLAIN_VIEWS = ['global', 'one', 'depend', 'groups', 'table'] as const;
export type ExplainView = typeof EXPLAIN_VIEWS[number];
export interface ExplainExplorer {
  type: 'explain';
  id: string; title: string; description: string; dataset: string;
  views: ExplainView[];
  /** One to three trained models to choose from, with the same target and split. */
  models: { label: string; pipe: PipeSpec }[];
  /** Of the shuffles, at first. */
  seed: number;
  /** Exactly with the groups view: the category column whose values are compared. */
  groups?: string;
}
/** How often a feature is shuffled; how many values of a number feature are asked about. */
export const SHUFFLES = 10, DEPEND_STEPS = 14;
/** ENG-DL1 and ENG-DL2: the deep-learning explorers (deep.ts, learn.ts) are among them; most of those show no dataset. */
export type MlExplorer = (DataExplorer & { type?: undefined }) | RegressionExplorer | ClassificationExplorer | BayesExplorer | TreeExplorer | EnsembleExplorer | MarginExplorer | FeatureExplorer | ClusterExplorer | HierarchyExplorer | DensityExplorer | PcaExplorer | MetricExplorer | ErrorExplorer | CvExplorer | BalanceExplorer | TuneExplorer | PipeExplorer | ExplainExplorer | DeepExplorer | LearnExplorer | VisionExplorer | SequentialExplorer | GenerateExplorer | ServingExplorer | ScalingExplorer;
export const isRegression = (x: MlExplorer): x is RegressionExplorer => x.type === 'regression';
/** Whether it belongs to the classification-explorer activity (ME2, and ME7's explanations of a classifier). */
export const isClassification = (x: MlExplorer): x is ClassificationExplorer | BayesExplorer | MarginExplorer | ExplainExplorer => x.type === 'classification' || x.type === 'bayes' || x.type === 'margin' || x.type === 'explain';
/** Whether it belongs to the decision-tree-explorer activity (ME3). */
export const isTree = (x: MlExplorer): x is TreeExplorer | EnsembleExplorer => x.type === 'tree' || x.type === 'ensemble';
/** Whether it belongs to the clustering-explorer activity (ME5). */
/** Whether it belongs to the metric-explorer activity (ME6, and ME7's pipelines, which it scores). */
export const isMetric = (x: MlExplorer): x is MetricExplorer | ErrorExplorer | CvExplorer | BalanceExplorer | TuneExplorer | PipeExplorer => x.type === 'metric' || x.type === 'errors' || x.type === 'cv' || x.type === 'balance' || x.type === 'tune' || x.type === 'pipeline';
export const isClustering = (x: MlExplorer): x is ClusterExplorer | HierarchyExplorer | DensityExplorer => x.type === 'cluster' || x.type === 'hierarchy' || x.type === 'density';

// ---- exercises ----------------------------------------------------------------------------------------------------
/** Where an answer comes from: a computation on one of the lesson's datasets. Rows and bins count from 1, as on the page. */
export type MlQuery = DeepQuery | LearnQuery | VisionQuery | SequentialQuery | GenerateQuery | DeployQuery | BudgetQuery | { dataset: string } & (
  | { of: 'rows'; where?: Condition[] }
  | { of: 'stat'; column: string; stat: Stat; where?: Condition[] }
  | { of: 'correlation'; x: string; y: string; where?: Condition[] }
  /** How many values fall in a histogram's bin. */
  | { of: 'bin'; column: string; bins: number; bin: number }
  | { of: 'most-common'; column: string; where?: Condition[] }
  /** The category whose rows have the highest (or lowest) statistic. */
  | { of: 'best-group'; by: string; column: string; stat: Stat; order: 'highest' | 'lowest' }
  /** Row numbers (a set): beyond the box plot's fences; repeating an earlier row; missing this column. */
  | { of: 'outliers'; column: string }
  | { of: 'duplicates' }
  | { of: 'missing-rows'; column: string }
  /** The labels of the columns that have missing values (a set). */
  | { of: 'missing-columns' }
  | { of: 'part-size'; prep: PrepSpec; part: Part }
  /** What a number feature learned: the value that fills a gap, what is subtracted, what it is divided by. */
  | { of: 'fitted'; prep: PrepSpec; column: string; value: 'fill' | 'center' | 'spread' }
  /** A row's value in a prepared column (`sales`, or `weather=晴` after one-hot encoding). */
  | { of: 'prepared'; prep: PrepSpec; row: number; column: string }
  | { of: 'score'; prep: PrepSpec; part: Part }
  /** ME1. The mean squared error of a line over every row that has both columns. */
  | { of: 'line-error'; x: string; y: string; slope: number; intercept: number }
  /** Where gradient descent on that error is after some steps. */
  | { of: 'descent'; x: string; y: string; rate: number; steps: number; standardized: boolean; value: 'slope' | 'intercept' | 'loss' }
  /** A fitted weight by its term (`area`, `area^2`, `kind=咖啡`), as the page shows it; or the intercept. */
  | { of: 'weight'; regression: RegressionSpec; term: string }
  | { of: 'regression-score'; regression: RegressionSpec; part: Part; metric: Metric }
  | { of: 'prediction'; regression: RegressionSpec; at: Record<string, number | string> }
  /** The degree (1…max), or the α of the list on the page, with the least mean squared error on a part. */
  | { of: 'best-degree'; regression: RegressionSpec; max: number; part: Part }
  | { of: 'best-alpha'; regression: RegressionSpec; part: Part }
  /** The labels of the terms whose weight is exactly 0 (a set). */
  | { of: 'zero-weights'; regression: RegressionSpec }
  /** ME2. The accuracy, or a logistic model's mean cross-entropy, on a part. */
  | { of: 'class-score'; classification: ClassificationSpec; part: Part; metric: 'accuracy' | 'loss' }
  /** The row numbers of a point's k nearest training rows (a set); the distance to the nth of them. */
  | { of: 'neighbors'; classification: ClassificationSpec; at: Record<string, number> }
  | { of: 'neighbor-distance'; classification: ClassificationSpec; at: Record<string, number>; nth: number }
  /** The class a point is given, and the probability (or share of the votes) of a class. */
  | { of: 'class'; classification: ClassificationSpec; at: Record<string, number> }
  | { of: 'class-probability'; classification: ClassificationSpec; at: Record<string, number>; value: string }
  /** A logistic model's weight by its feature, or `intercept`; with three classes, of the class `value`. */
  | { of: 'class-weight'; classification: ClassificationSpec; term: string; value?: string }
  /** The rows of a part counted at a threshold on the second class's probability. */
  | { of: 'confusion'; classification: ClassificationSpec; part: Part; threshold: number; count: keyof Confusion | 'accuracy' }
  /** The mean cross-entropy of sigmoid(weight × x + bias) over every row. */
  | { of: 'curve-loss'; x: string; target: string; weight: number; bias: number }
  /** Naive Bayes: a class's share of the training texts; how often a word appears in it, and the word's probability. */
  | { of: 'prior'; bayes: BayesSpec; value: string }
  | { of: 'word-count'; bayes: BayesSpec; word: string; value: string }
  | { of: 'word-probability'; bayes: BayesSpec; word: string; value: string }
  | { of: 'vocabulary'; bayes: BayesSpec }
  | { of: 'posterior'; bayes: BayesSpec; message: string; value: string }
  | { of: 'text-class'; bayes: BayesSpec; message: string }
  | { of: 'bayes-score'; bayes: BayesSpec; part: Part }
  /** ME3. How mixed the rows are; what one question does to them (the rows with the feature). */
  | { of: 'impurity'; target: string; criterion: Criterion; where?: Condition[] }
  | { of: 'split'; target: string; criterion: Criterion; feature: string; threshold: number; where?: Condition[]; value: 'left' | 'right' | 'after' | 'gain' }
  /** The label of the feature, or the threshold, of the purest first question. */
  | { of: 'best-feature'; target: string; criterion: Criterion; features: string[]; where?: Condition[] }
  | { of: 'best-threshold'; target: string; criterion: Criterion; features: string[]; where?: Condition[] }
  | { of: 'tree-size'; tree: TreeSpec; value: 'depth' | 'leaves' }
  | { of: 'tree-class'; tree: TreeSpec; at: Record<string, number> }
  | { of: 'tree-score'; tree: TreeSpec; part: Part }
  /** The least depth (0…max) with the highest accuracy on a part. */
  | { of: 'best-depth'; tree: TreeSpec; max: number; part: Part }
  /** A forest: its accuracy on a part, or on the out-of-bag rows; the trees that say a class; the training rows a tree (from 1) did not draw. */
  | { of: 'forest-score'; forest: ForestSpec; part: Part | 'oob' }
  | { of: 'votes'; forest: ForestSpec; at: Record<string, number>; value: string }
  | { of: 'out-of-bag'; forest: ForestSpec; tree: number }
  /** Boosting: the mean squared error on a part, or the prediction, after some rounds; the round with the least error. */
  | { of: 'boosting-error'; boosting: BoostSpec; rounds: number; part: Part }
  | { of: 'boosting-prediction'; boosting: BoostSpec; rounds: number; at: Record<string, number> }
  | { of: 'best-round'; boosting: BoostSpec; part: Part }
  /** ENG-ML5a. A support vector machine's decision value f at a point; a linear kernel's street width (scaled units). */
  | { of: 'svm-score'; classification: ClassificationSpec; at: Record<string, number> }
  | { of: 'margin-width'; classification: ClassificationSpec }
  /** Every row, scaled by all of them: the street around a line set by its heights at the least and greatest first feature, and the widest street. */
  | { of: 'street-width'; features: string[]; target: string; heights: [number, number] }
  | { of: 'widest-street'; features: string[]; target: string }
  /** The support vectors: how many, and their row numbers (a set). Refused when they are not one set. */
  | { of: 'support-count'; classification: ClassificationSpec }
  | { of: 'support-rows'; classification: ClassificationSpec }
  /** ξ of a training row (from 1): how far it is past its edge of the street. */
  | { of: 'slack'; classification: ClassificationSpec; row: number }
  /** The C (of those the kernel allows) with the highest accuracy on a part; on a tie, the smallest. */
  | { of: 'best-penalty'; classification: ClassificationSpec; part: Part }
  /** ENG-ML6a. A cell (row from 1) of a number column, or of a category or text column. */
  | { of: 'value-at'; row: number; column: string }
  | { of: 'label-at'; row: number; column: string }
  /** An edge (0…k) a bins step of the feature set learned; the dataset is its source. */
  | { of: 'bin-edge'; features: FeatureSet; step: string; edge: number }
  /** The correlation of two columns over the training rows of a split. */
  | { of: 'train-correlation'; x: string; y: string; split: PrepSpec['split'] }
  /** The label of the number candidate ranked `rank` (from 1) by the size of its training correlation with the target. */
  | { of: 'filter-rank'; candidates: string[]; target: string; split: PrepSpec['split']; rank: number }
  /** Forward selection over the regression's features: the label of the one added at a step (from 1), or the validation RMSE after it (0: the mean alone). */
  | { of: 'forward-feature'; regression: RegressionSpec; step: number }
  | { of: 'forward-error'; regression: RegressionSpec; step: number }
  | { of: 'best-forward'; regression: RegressionSpec }
  /** ENG-ML7a. k-means run to the end (k may differ from the explorer's): a row's (from 1) cluster number, a cluster's size and its center on a feature in the column's units. */
  | { of: 'cluster-of'; clustering: ClusterSpec; row: number }
  | { of: 'cluster-size'; clustering: ClusterSpec; cluster: number }
  | { of: 'cluster-center'; clustering: ClusterSpec; cluster: number; column: string }
  /** The inertia after `rounds` updates (0: the start's assignment; none: the end), and how many rounds it ran (scikit-learn's n_iter_). */
  | { of: 'inertia'; clustering: ClusterSpec; rounds?: number }
  | { of: 'rounds'; clustering: ClusterSpec }
  /** The mean silhouette, or a row's. */
  | { of: 'silhouette'; clustering: ClusterSpec; row?: number }
  /** The elbow's inertia at k, and the k (2…8) with the highest mean silhouette. */
  | { of: 'elbow-inertia'; clustering: ClusterSpec; k: number }
  | { of: 'best-silhouette-k'; clustering: ClusterSpec }
  /** ENG-ML7b. A merge's (from 1) height and the merged cluster's size; cut at k: a row's cluster (numbered by least row), a cluster's size, the mean silhouette. */
  | { of: 'merge-height'; hierarchy: HierarchySpec; step: number }
  | { of: 'merge-size'; hierarchy: HierarchySpec; step: number }
  | { of: 'hierarchy-of'; hierarchy: HierarchySpec; row: number }
  | { of: 'hierarchy-size'; hierarchy: HierarchySpec; cluster: number }
  | { of: 'hierarchy-silhouette'; hierarchy: HierarchySpec }
  /** DBSCAN: how many clusters, core, border or noise points; a row's cluster (0: noise); a row's k-distance, or the median. */
  | { of: 'dbscan-count'; density: DensitySpec; what: 'clusters' | 'core' | 'border' | 'noise' }
  | { of: 'dbscan-of'; density: DensitySpec; row: number }
  | { of: 'k-distance'; density: DensitySpec; row?: number }
  /** ENG-ML7c. A component's (from 1) share of the variance, the share the first k keep, the fewest that keep a share, and the mean squared distance to the rows rebuilt from k. */
  | { of: 'pca-ratio'; pca: PcaSpec; component: number }
  | { of: 'pca-kept'; pca: PcaSpec; k: number }
  | { of: 'pca-components-for'; pca: PcaSpec; share: number }
  | { of: 'pca-rebuild-error'; pca: PcaSpec; k: number }
  /** A feature's loading on a component, the label of the feature with the largest loading (in size), and a row's score. */
  | { of: 'pca-loading'; pca: PcaSpec; component: number; column: string }
  | { of: 'pca-top-feature'; pca: PcaSpec; component: number }
  | { of: 'pca-score'; pca: PcaSpec; component: number; row: number }
  /** Two features: the variance along a direction (a multiple of 5°, from 0 to 175). */
  | { of: 'direction-variance'; pca: PcaSpec; degrees: number }
  /** ENG-ML8a. A rate, or Fβ, of a part's counts at a threshold; what the mistakes cost there, and the one of THRESHOLDS that costs least. */
  | { of: 'rate'; classification: ClassificationSpec; part: Part; threshold: number; rate: Rate }
  | { of: 'f-beta'; classification: ClassificationSpec; part: Part; threshold: number; beta: number }
  | { of: 'mistake-cost'; classification: ClassificationSpec; part: Part; threshold: number; cost: MistakeCost }
  | { of: 'cheapest-threshold'; classification: ClassificationSpec; part: Part; cost: MistakeCost }
  /** The area under the ROC curve, and average precision. */
  | { of: 'auc'; classification: ClassificationSpec; part: Part }
  | { of: 'average-precision'; classification: ClassificationSpec; part: Part }
  /** The row (from 1) a regression misses by most on its test rows; a metric when that row's truth is `extra` further away. */
  | { of: 'worst-row'; regression: RegressionSpec }
  | { of: 'outlier-error'; regression: RegressionSpec; extra: number; metric: Metric }
  /** ENG-ML8b. How many rows a fold (from 1) trains on or is scored on, or of those how many have the target's `value`. */
  | { of: 'fold-rows'; cv: CvSetting; fold: number; part: 'train' | 'test'; value?: string }
  /** A fold's score; the folds' mean and standard deviation; the test part's, of the model trained on all other rows. */
  | { of: 'cv-fold'; cv: CvSetting; metric: CvMetric; fold: number }
  | { of: 'cv-mean'; cv: CvSetting; metric: CvMetric }
  | { of: 'cv-sd'; cv: CvSetting; metric: CvMetric }
  | { of: 'cv-test'; cv: CvSetting; metric: CvMetric }
  /** In how many folds the model scores better than `other` (both trained on the same folds). */
  | { of: 'cv-wins'; cv: CvSetting; other: CvModel; metric: CvMetric }
  /** ENG-ML8c. Training on every learning row: how many rows of a class there are after balancing, and what each weighs. */
  | { of: 'balanced-rows'; classification: ClassificationSpec; value: string }
  | { of: 'mistake-weight'; classification: ClassificationSpec; value: string }
  /** Every learning row answered once by a model that did not train on it: a count and a rate at a threshold, and the mean of the folds' AUC. `first`: resampled before the folds were cut. */
  | { of: 'oof-count'; oof: OutOfFoldSetting; threshold: number; cell: keyof Confusion }
  | { of: 'oof-rate'; oof: OutOfFoldSetting; threshold: number; rate: Rate }
  | { of: 'oof-auc'; oof: OutOfFoldSetting }
  /** Resampled before the folds were cut: how many rows are scored, and how many of them the model met in training. */
  | { of: 'leaked-rows'; oof: OutOfFoldSetting; only: 'scored' | 'seen' }
  /** The test part, by the model trained on every other row. */
  | { of: 'held-rate'; classification: ClassificationSpec; threshold: number; rate: Rate }
  /** ENG-ML8d. How many models the grid search trains, the last one on every learning row included; with `inner`, nested. */
  | { of: 'tune-fits'; tune: TuneSetting; inner?: number }
  /** A candidate's mean over the folds; the best candidate's, or the number it gives a setting. */
  | { of: 'tune-score'; tune: TuneSetting; values: Value[] }
  | { of: 'tune-best'; tune: TuneSetting; what: 'score' | Exclude<Setting, 'distance'> }
  /** Nested cross-validation's mean, and what an outer fold (from 1) picked for a setting. */
  | { of: 'nested-mean'; tune: TuneSetting; inner: number }
  | { of: 'nested-pick'; tune: TuneSetting; inner: number; fold: number; what: Exclude<Setting, 'distance'> }
  /** ENG-ML9a. What a pipeline learned from a fold's training rows (from 1; 0: from every row but the test part): a number column's fill, mean or standard deviation, a prepared column's correlation with the target by size; how many columns the preparation makes, or the names of those kept. */
  | { of: 'pipe-learned'; pipeline: PipeSetting; fold: number; column: string; what: 'fill' | 'mean' | 'sd' | 'strength' }
  | { of: 'pipe-columns'; pipeline: PipeSetting; fold: number }
  | { of: 'pipe-kept'; pipeline: PipeSetting; fold: number }
  /** A fold's share of right answers, the folds' mean, and the test part's; the steps inside the folds, or learned before. */
  | { of: 'pipe-fold'; pipeline: PipeSetting; where: Where; fold: number }
  | { of: 'pipe-mean'; pipeline: PipeSetting; where: Where }
  | { of: 'pipe-test'; pipeline: PipeSetting }
  /** A team answers a learning row (from 1) that it did not train on: how many members say the second class, the mean of their probabilities, or the class a way of answering gives; and a way's, or a member's (from 1), mean over the folds. */
  | { of: 'team-votes'; team: TeamSetting; row: number }
  | { of: 'team-soft'; team: TeamSetting; row: number }
  | { of: 'team-says'; team: TeamSetting; row: number; way: TeamWay }
  | { of: 'team-mean'; team: TeamSetting; who: number | TeamWay }
  /** ENG-ML9b, of a pipeline trained on every row but the test part. A logistic regression's weight for a column it gets; a tree's importance of a feature; the mean score a feature's shuffles lose (SHUFFLES of them) on the learning or the test rows. */
  | { of: 'explain-weight'; pipe: PipeSpec; column: string }
  | { of: 'explain-tree'; pipe: PipeSpec; feature: string }
  | { of: 'explain-loss'; pipe: PipeSpec; feature: string; part: 'train' | 'test'; seed: number; metric: ExplainMetric }
  /** A test row (from 1) taken apart against every learning row: a feature's Shapley value, the mean answer it starts from, or its own answer. */
  | { of: 'explain-part'; pipe: PipeSpec; row: number; what: 'base' | 'answer' | { feature: string } }
  /** The mean answer over the test rows, each given this value. */
  | { of: 'explain-mean'; pipe: PipeSpec; feature: string; value: number | string }
  /** On the test rows of a group: the share said to be of the second class, of all, of those that are, of those that are not. */
  | { of: 'explain-group'; pipe: PipeSpec; column: string; group: string; what: 'said' | 'found' | 'wronged' }
);
/** A grid search on tuneFolds(space, k, seed). */
export interface TuneSetting { space: Space; k: number; seed: number; metric: CvMetric }
/** A pipeline on stratified folds of every row but the test part. */
export interface PipeSetting { pipe: PipeSpec; k: number; seed: number }
export interface TeamSetting { members: PipeSpec[]; k: number; seed: number; inner: number }
export interface CvSetting { model: CvModel; folds: FoldSpec; time?: string }
/** Stratified folds of the learning rows. */
export interface OutOfFoldSetting { classification: ClassificationSpec; k: number; seed: number; first?: boolean }
export type MlValue = { type: 'number'; value: number } | { type: 'text'; value: string } | { type: 'set'; items: string[] };

/** A blank to fill: a number compared within `tolerance`, a text, or a set written with 、 or spaces between its items. */
export interface MlBlank { id: string; label: string; query: MlQuery; answer: string | number; tolerance?: number }
export type MlExercise = {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** Typical wrong answers, in the same shape as the learner's (see answerKeys); each must fail the check. */
  mistakes: { answer: Record<string, string>; why: string }[];
} & (
  | { kind: 'value'; blank: MlBlank }
  | { kind: 'table'; blanks: MlBlank[] }
  | { kind: 'choice'; query: MlQuery; options: string[]; answer: number; tolerance?: number }
  /** Each item belongs to one category (by index). The key is authored; `why` says the reason, shown once the item is wrong. */
  | { kind: 'classify'; categories: string[]; items: { id: string; text: string; answer: number; why: string }[] }
);
export interface MlLessonContent { datasets: MlDataset[]; explorers: MlExplorer[]; exercises: MlExercise[]; /** ME4: tables made from the datasets. */ derived?: DerivedDataset[] }

/** The keys of a learner's answer: `value`, `choice` (an option's index), each blank's id, or each item's id (a category's index). */
export const answerKeys = (e: MlExercise): string[] => e.kind === 'table' ? e.blanks.map(b => b.id) : e.kind === 'classify' ? e.items.map(i => i.id) : [e.kind === 'choice' ? 'choice' : 'value'];
export const blanksOf = (e: MlExercise): MlBlank[] => e.kind === 'table' ? e.blanks : e.kind === 'value' ? [e.blank] : [];
const made = new WeakMap<DerivedDataset, MlDataset>();
/** A dataset by its id: one of the lesson's, or a table derived from one (made once per derived dataset object). */
export function datasetOf(c: Pick<MlLessonContent, 'datasets' | 'derived'>, id: string): MlDataset {
  const d = c.datasets.find(x => x.id === id);
  if (d) return d;
  const x = c.derived?.find(k => k.id === id);
  if (!x) throw new Error(`no dataset ${id}`);
  let table = made.get(x);
  if (!table) {
    const base = c.datasets.find(k => k.id === x.from);
    if (!base) throw new Error(`no dataset ${x.from}`);
    table = derive(base, x.features, x.id, x.title, x.note).dataset;
    made.set(x, table);
  }
  return table;
}

const SETS: readonly MlQuery['of'][] = ['outliers', 'duplicates', 'missing-rows', 'missing-columns', 'zero-weights', 'neighbors', 'support-rows'];
const TEXTS: readonly MlQuery['of'][] = ['most-common', 'best-group', 'class', 'text-class', 'best-feature', 'tree-class', 'label-at', 'filter-rank', 'forward-feature', 'pca-top-feature'];
/** Whether the query gives a number, a text or a set: known without the data. */
export const shapeOf = (q: MlQuery): MlValue['type'] => isDeepQuery(q) ? deepShapeOf(q) : isLearnQuery(q) ? learnShapeOf(q) : isVisionQuery(q) ? visionShapeOf(q) : isSequentialQuery(q) ? sequentialShapeOf(q) : isGenerateQuery(q) ? generateShapeOf(q) : isDeployQuery(q) ? deployShapeOf(q) : isBudgetQuery(q) ? 'number' : SETS.includes(q.of) ? 'set' : TEXTS.includes(q.of) ? 'text' : 'number';

/** A query's value; throws when it names something the data does not have, or when there is no answer. */
export function mlQueryValue(q: MlQuery, c: Pick<MlLessonContent, 'datasets' | 'derived'>): MlValue {
  if (isDeepQuery(q)) return deepQueryValue(q, id => datasetOf(c, id));
  if (isLearnQuery(q)) return learnQueryValue(q, id => datasetOf(c, id));
  if (isVisionQuery(q)) return visionQueryValue(q);
  if (isDeployQuery(q)) return deployQueryValue(q);
  if (isBudgetQuery(q)) return budgetQueryValue(q);
  if (isSequentialQuery(q)) return sequentialQueryValue(q);
  if (isGenerateQuery(q)) return generateQueryValue(q, id => datasetOf(c, id));
  const d = datasetOf(c, q.dataset), unfit = checkedQuery(q);
  if (unfit.length) throw new Error(unfit.join('; '));
  const number = (value: number): MlValue => { if (!Number.isFinite(value)) throw new Error('the data gives no number'); return { type: 'number', value }; };
  const rowNumbers = (rows: readonly number[]): MlValue => ({ type: 'set', items: rows.map(r => String(r + 1)) });
  const fitted = (spec: RegressionSpec): Fit => { const p = regressionProblems(d, spec); if (p.length) throw new Error(p.join('; ')); return fitRegression(d, spec); };
  const pairs = (x: string, y: string) => { const list = pairsOf(d, x, y); return { xs: list.map(p => p.x), ys: list.map(p => p.y) }; };
  const least = <T extends { errors: Partial<Record<Part, number>> }>(list: readonly T[], part: Part): T => {
    const known = list.filter(x => x.errors[part] !== undefined).sort((a, b) => a.errors[part]! - b.errors[part]!);
    if (!known.length) throw new Error(`there is no error on the ${part} rows to compare`);
    if (known[1] && known[1].errors[part]! - known[0].errors[part]! <= 1e-9 * known[0].errors[part]!) throw new Error('the two best are too close to tell apart');
    return known[0];
  };
  const machine = (spec: ClassificationSpec): Classifier => { if (spec.model.kind !== 'svm') throw new Error('needs a support vector machine'); return trained(spec); };
  const trained = (spec: ClassificationSpec): Classifier => { const p = classificationProblems(d, spec); if (p.length) throw new Error(p.join('; ')); return fitClassifier(d, spec); };
  const point = (spec: { features: string[] }, at: Record<string, number>) => spec.features.map(f => { if (!Number.isFinite(at[f])) throw new Error(`the point needs a value of ${f}`); return at[f]; });
  const read = (spec: BayesSpec): Bayes => { const p = bayesProblems(d, spec); if (p.length) throw new Error(p.join('; ')); return fitBayes(d, spec); };
  const clustered = (spec: ClusterSpec, k = spec.k): Clustering => {
    const p = clusterProblems(d, { ...spec, k }); if (p.length) throw new Error(p.join('; '));
    const c = kMeans(d, spec, k), doubt = clusteringDoubt(c); if (doubt) throw new Error(doubt);
    return c;
  };
  const tree = (spec: HierarchySpec): Hierarchy => {
    const p = hierarchyProblems(d, spec); if (p.length) throw new Error(p.join('; '));
    const h = agglomerate(spaceOf(d, spec), spec.linkage), doubt = hierarchyDoubt(h); if (doubt) throw new Error(doubt);
    return h;
  };
  const cutAt = (spec: HierarchySpec) => { const h = tree(spec), doubt = hierarchyDoubt(h, spec.k); if (doubt) throw new Error(doubt); return { h, labels: cut(h, spec.k) }; };
  /** A part's probabilities of the second class, whose order (and side of the threshold) the data settles. */
  const ranked = (spec: ClassificationSpec, part: Part, threshold?: number): Scored[] => {
    const clf = trained(spec);
    if (clf.classes.length !== 2) throw new Error('these metrics need two classes');
    const list = positives(d, clf, part), doubt = threshold === undefined ? rankDoubt(list) : thresholdDoubt(list, threshold);
    if (doubt) throw new Error(doubt);
    return list;
  };
  const known = (value: number | undefined) => { if (value === undefined) throw new Error('it divides by 0, so it has no value'); return number(value); };
  const folded = (cv: CvSetting) => {
    const p = cvProblems(d, cv.model, cv.folds, cv.time); if (p.length) throw new Error(p.join('; '));
    const { learning: rows, held } = cvParts(d, cv.model, cv.time);
    return { rows, held, folds: foldsOf(rows, cv.folds, classAtOf(d, cv.model)) };
  };
  const inFolds = (folds: readonly Fold[], fold: number) => { if (!Number.isInteger(fold) || fold < 1 || fold > folds.length) throw new Error(`the folds are 1…${folds.length}`); return fold - 1; };
  const validated = (m: CvModel, folds: readonly Fold[], metric: CvMetric): Scores => { const doubt = cvDoubt(d, m, folds); if (doubt) throw new Error(doubt); return crossValidate(d, m, folds, metric); };
  const searched = ({ space, k, seed }: TuneSetting) => {
    const candidates = gridOf(space), spec = tuneFolds(space, k, seed), p = tuneProblems(d, space, candidates, spec); if (p.length) throw new Error(p.join('; '));
    return { candidates, folds: foldsOf(searchRows(d, space), spec, classAtOf(d, space.model)) };
  };
  const axisOf = (space: Space, setting: Setting) => { const i = space.axes.findIndex(a => a.setting === setting); if (i < 0) throw new Error(`the search has no axis ${setting}`); return i; };
  const doubly = (t: TuneSetting, inner: number) => {
    const { candidates, folds } = searched(t), own = tuneFolds(t.space, inner, t.seed), doubt = nestedDoubt(d, t.space, candidates, folds, own, t.metric);
    if (doubt) throw new Error(doubt);
    return nested(d, t.space, candidates, folds, own, t.metric);
  };
  const piped = ({ pipe, k, seed }: PipeSetting, where?: Where) => {
    const p = pipeProblems(d, pipe, { kind: 'stratified', k, seed }); if (p.length) throw new Error(p.join('; '));
    const folds = pipeFolds(d, pipe, k, seed), doubt = where && pipeDoubt(d, pipe, folds, where); if (doubt) throw new Error(doubt);
    return folds;
  };
  const learnedFrom = (s: PipeSetting, fold: number) => { const folds = piped(s, 'inside'); return learn(d, s.pipe, fold === 0 ? pipeParts(d, s.pipe).learning : folds[inFolds(folds, fold)].train); };
  const explained = (pipe: PipeSpec) => {
    const p = pipeProblems(d, pipe, { kind: 'stratified', k: TUNE_KS[0], seed: 0 }); if (p.length) throw new Error(p.join('; '));
    const { learning: rows, held } = pipeParts(d, pipe), doubt = pipeDoubt(d, pipe, [{ train: rows, test: held }], 'inside'); if (doubt) throw new Error(doubt);
    const fitted = fitPipe(d, pipe, rows);
    return { fitted, rows, held, at: (feature: string) => { const j = featuresOfPipe(fitted).indexOf(feature); if (j < 0) throw new Error(`${feature} is not a feature of the pipeline`); return j; } };
  };
  const teamed = ({ members, k, seed, inner }: TeamSetting) => {
    for (const pipe of members) piped({ pipe, k, seed });
    const folds = pipeFolds(d, members[0], k, seed), own = stackFolds(inner, seed), answers = teamAnswers(d, members, folds, own), doubt = teamDoubt(d, members, folds, answers, own); if (doubt) throw new Error(doubt);
    return { folds, answers, at: (row: number) => { const a = answers.find(x => x.row === row - 1); if (!a) throw new Error(`row ${row} is not a learning row`); return a; } };
  };
  const judged = (list: Scored[], threshold?: number) => { const doubt = threshold === undefined ? rankDoubt(list) : thresholdDoubt(list, threshold); if (doubt) throw new Error(doubt); return list; };
  const asked = ({ classification: spec, k, seed, first }: OutOfFoldSetting) => {
    const { rows, folds } = folded({ model: { type: 'classification', spec }, folds: { kind: 'stratified', k, seed } }), doubt = foldsBalanceDoubt(d, spec, first ? [{ train: rows, test: [] }] : folds);
    if (doubt) throw new Error(doubt);
    return { folds, rows, first: () => resampledFirst(d, spec, rows, k, seed), inside: () => outOfFold(d, spec, folds) };
  };
  const answered = (s: OutOfFoldSetting, threshold: number): Confusion => { const a = asked(s); return confusionAt(judged(s.first ? a.first().scored : a.inside(), threshold), threshold); };
  const learning = (spec: ClassificationSpec) => { trained(spec); const { learning: rows, held } = cvParts(d, { type: 'classification', spec }), doubt = foldsBalanceDoubt(d, spec, [{ train: rows, test: [] }]); if (doubt) throw new Error(doubt); return { rows, held }; };
  const components = (spec: PcaSpec): Pca => { const p = pcaProblems(d, spec); if (p.length) throw new Error(p.join('; ')); return pca(d, spec); };
  /** The component (from 1) as an index; its axis must be settled by the data. */
  const settled = (r: Pca, c: number) => {
    if (!Number.isInteger(c) || c < 1 || c > r.axes.length) throw new Error(`the components are 1…${r.axes.length}`);
    const doubt = pcaDoubt(r, c - 1); if (doubt) throw new Error(doubt);
    return c - 1;
  };
  const keeps = (r: Pca, k: number) => { if (!Number.isInteger(k) || k < 1 || k > r.axes.length) throw new Error(`k is 1…${r.axes.length}`); return k; };
  const dense = (spec: DensitySpec) => {
    const p = densityProblems(d, spec); if (p.length) throw new Error(p.join('; '));
    const space = spaceOf(d, spec), doubt = densityDoubt(space, spec.eps); if (doubt) throw new Error(doubt);
    return dbscan(space, spec.eps, spec.minSamples);
  };
  const inRows = (row: number) => { const n = rowsOf(d).length; if (!Number.isInteger(row) || row < 1 || row > n) throw new Error(`there is no row ${row}`); return row - 1; };
  const rowOf = (c: Clustering, row: number) => { if (!Number.isInteger(row) || row < 1 || row > c.space.points.length) throw new Error(`there is no row ${row}`); return row - 1; };
  const clusterOf = (c: Clustering, cluster: number) => { if (!Number.isInteger(cluster) || cluster < 1 || cluster > c.k) throw new Error(`the clusters are 1…${c.k}`); return cluster - 1; };
  const oneOf = (classes: readonly string[], value: string | undefined) => { const k = classes.indexOf(value ?? ''); if (k < 0) throw new Error(`there is no class ${value}`); return k; };
  const reading = (spec: BayesSpec, message: string): { b: Bayes; seen: Reading } => { const b = read(spec), seen = readText(b, message); if (!seen.words.length) throw new Error('the message has no word seen in training'); return { b, seen }; };
  const grown = (spec: TreeSpec) => { const p = treeProblems(d, spec); if (p.length) throw new Error(p.join('; ')); return fitTree(d, spec); };
  const forest = (spec: ForestSpec) => { const p = ensembleProblems(d, spec); if (p.length) throw new Error(p.join('; ')); return fitForest(d, spec); };
  const boosted = (spec: BoostSpec, rounds = spec.rounds) => { const p = ensembleProblems(d, spec); if (p.length) throw new Error(p.join('; ')); if (!Number.isInteger(rounds) || rounds < 0 || rounds > spec.rounds) throw new Error(`the rounds are 0…${spec.rounds}`); return fitBoosting(d, spec); };
  const scored = (split: Record<Part, number[]>, part: Part) => { if (!split[part].length) throw new Error(`there are no ${part} rows`); };
  const bestSplit = (q: { of: MlQuery['of']; target: string; criterion: Criterion; features: string[]; where?: Condition[] }) => {
    for (const f of q.features) numberColumn(d, f);
    const [first, ...others] = rankedSplits(d, q.target, q.criterion, q.features, rowsWhere(d, q.where));
    if (!first) throw new Error('there is nothing to split on');
    // Two cuts of one feature that tie leave no doubt about the feature.
    const second = q.of === 'best-feature' ? others.find(o => o.feature !== first.feature) : others[0];
    if (second && first.gain - second.gain <= 1e-9) throw new Error(`splitting on ${first.feature} at ${first.threshold} and on ${second.feature} at ${second.threshold} tie`);
    return first;
  };
  const sound = (prep: PrepSpec) => { const p = prepProblems(d, prep); if (p.length) throw new Error(p.join('; ')); return prepare(d, prep); };
  /** Every row, split: the columns must have no gap, or the rows a model trains on would not be these. */
  const whole = (split: PrepSpec['split'], columns: string[]) => {
    const at = columns.map(id => columnIndex(d, id));
    if (rowsOf(d).some(r => at.some(j => r[j] === null))) throw new Error('the columns have missing values');
    if (!isSeed(split.seed) || !(split.test > 0) || !((split.validation ?? 0) >= 0) || !(split.test + (split.validation ?? 0) < 1)) throw new Error('the split is not sound');
    return splitRows(rowsOf(d).map((_, i) => i), split);
  };
  const forward = (spec: RegressionSpec) => {
    const p = regressionProblems(d, spec);
    if (p.length) throw new Error(p.join('; '));
    if (!((spec.split.validation ?? 0) > 0)) throw new Error('forward selection needs validation rows');
    return forwardPath(d, spec);
  };
  switch (q.of) {
    case 'rows': return number(rowsWhere(d, q.where).length);
    case 'stat': return number(stat(d, q.column, q.stat, rowsWhere(d, q.where)));
    case 'correlation': return number(correlation(d, q.x, q.y, rowsWhere(d, q.where)));
    case 'bin': {
      const bin = histogram(valuesOf(d, q.column).map(v => v.value), q.bins)[q.bin - 1];
      if (!bin) throw new Error(`there is no bin ${q.bin} of ${q.bins}`);
      return number(bin.count);
    }
    case 'most-common': {
      const value = mostCommon(d, q.column, rowsWhere(d, q.where));
      if (value === undefined) throw new Error('there is no value to count');
      return { type: 'text', value };
    }
    case 'best-group': {
      const groups = groupsOf(d, q.by).map(g => ({ value: g.value, at: stat(d, q.column, q.stat, g.rows) })).filter(g => Number.isFinite(g.at));
      const sign = q.order === 'highest' ? -1 : 1, sorted = groups.sort((a, b) => sign * (a.at - b.at));
      if (!sorted.length) throw new Error('there is no group');
      if (sorted[1]?.at === sorted[0].at) throw new Error(`${sorted[0].value} and ${sorted[1].value} tie`);
      return { type: 'text', value: sorted[0].value };
    }
    case 'outliers': return rowNumbers(boxPlot(valuesOf(d, q.column))?.outliers.map(o => o.row) ?? []);
    case 'duplicates': return rowNumbers(duplicateRows(d));
    case 'missing-rows': { const at = columnIndex(d, q.column); return rowNumbers(rowsOf(d).flatMap((r, i) => r[at] === null ? [i] : [])); }
    case 'missing-columns': return { type: 'set', items: d.columns.filter((_, at) => rowsOf(d).some(r => r[at] === null)).map(x => x.label) };
    case 'part-size': return number(sound(q.prep).split[q.part].length);
    case 'fitted': {
      const f = sound(q.prep).fitted.find(x => x.column === q.column);
      if (f?.type !== 'number') throw new Error(`${q.column} is not a number feature`);
      return number(f[q.value]);
    }
    case 'prepared': {
      const p = sound(q.prep), at = p.columns.findIndex(x => x.id === q.column), x = p.x.get(q.row - 1);
      if (at < 0) throw new Error(`there is no prepared column ${q.column}`);
      if (!x) throw new Error(`row ${q.row} is not among the prepared rows`);
      return number(x[at]);
    }
    case 'score': return number(score(d, q.prep, q.part, sound(q.prep)).value);
    case 'line-error': { const { xs, ys } = pairs(q.x, q.y); return number(lineError(xs, ys, q.slope, q.intercept)); }
    case 'descent': {
      const { xs, ys } = pairs(q.x, q.y), steps = descend(q.standardized ? standardize(xs) : xs, ys, q.rate, q.steps);
      if (steps.length <= q.steps) throw new Error(`gradient descent runs away before step ${q.steps}`);
      return number(steps[q.steps][q.value]);
    }
    case 'weight': {
      const fit = fitted(q.regression), at = fit.terms.findIndex(t => t.id === q.term);
      if (q.term !== 'intercept' && at < 0) throw new Error(`there is no term ${q.term}`);
      return number(q.term === 'intercept' ? fit.intercept : fit.weights[at]);
    }
    case 'regression-score': return number(scorePart(d, fitted(q.regression), q.part)[q.metric]);
    case 'prediction': {
      for (const f of q.regression.features) {
        const c = columnOf(d, f), v = q.at[f];
        if (c.type === 'number' ? typeof v !== 'number' : c.type !== 'category' || !c.values.includes(v as string)) throw new Error(`the prediction needs a value of ${f}`);
      }
      return number(predictWith(fitted(q.regression), id => q.at[id]));
    }
    case 'best-degree': fitted(q.regression); return number(least(errorsByDegree(d, q.regression, q.max), q.part).degree);
    case 'best-alpha': fitted(q.regression); return number(least(penaltyPath(d, q.regression), q.part).alpha);
    case 'zero-weights': { const fit = fitted(q.regression); return { type: 'set', items: fit.terms.filter((_, j) => fit.weights[j] === 0).map(t => t.label) }; }
    case 'class-score': {
      const s = scoreClassifier(d, trained(q.classification), q.part), value = q.metric === 'loss' ? s.loss : s.accuracy;
      if (value === undefined) throw new Error('only logistic regression has a cross-entropy');
      return number(value);
    }
    case 'neighbors': return rowNumbers(neighborsOf(trained(q.classification), point(q.classification, q.at)).map(n => n.row));
    case 'neighbor-distance': {
      const n = neighborsOf(trained(q.classification), point(q.classification, q.at))[q.nth - 1];
      if (!n) throw new Error(`there is no neighbour ${q.nth}`);
      return number(n.distance);
    }
    case 'class': { const clf = trained(q.classification); return { type: 'text', value: clf.classes[classify(clf, point(q.classification, q.at)).said] }; }
    case 'class-probability': {
      const clf = trained(q.classification), p = classify(clf, point(q.classification, q.at)).probabilities;
      if (!p) throw new Error('a support vector machine gives no probabilities');
      return number(p[oneOf(clf.classes, q.value)]);
    }
    case 'class-weight': {
      const clf = trained(q.classification), j = q.classification.features.indexOf(q.term);
      if (!clf.linear) throw new Error('only logistic regression has weights');
      if (q.term !== 'intercept' && j < 0) throw new Error(`there is no feature ${q.term}`);
      const l = clf.linear[clf.classes.length === 2 && q.value === undefined ? 1 : oneOf(clf.classes, q.value)];
      return number(q.term === 'intercept' ? l.bias : l.weights[j]);
    }
    case 'confusion': {
      const clf = trained(q.classification);
      if (clf.classes.length !== 2) throw new Error('the counts at a threshold need two classes');
      const c = confusionAt(positives(d, clf, q.part), q.threshold);
      return number(q.count === 'accuracy' ? accuracyOf(c) : c[q.count]);
    }
    case 'rate': return known(rateOf(confusionAt(ranked(q.classification, q.part, q.threshold), q.threshold), q.rate));
    case 'f-beta': return known(fBeta(confusionAt(ranked(q.classification, q.part, q.threshold), q.threshold), q.beta));
    case 'mistake-cost': return number(costOf(confusionAt(ranked(q.classification, q.part, q.threshold), q.threshold), q.cost));
    case 'cheapest-threshold': {
      const list = ranked(q.classification, q.part);
      for (const t of THRESHOLDS) { const doubt = thresholdDoubt(list, t); if (doubt) throw new Error(doubt); }
      const { thresholds } = cheapest(list, THRESHOLDS, q.cost);
      if (thresholds.length > 1) throw new Error(`the thresholds ${thresholds.join(', ')} cost the same`);
      return number(thresholds[0]);
    }
    case 'auc': return known(aucOf(ranked(q.classification, q.part)));
    case 'average-precision': return known(averagePrecision(ranked(q.classification, q.part)));
    case 'worst-row': {
      const worst = worstOf(residualsOf(d, fitted(q.regression), 'test'));
      if (!worst) throw new Error('two rows are missed by the same amount, so none is the worst');
      return number(worst.row + 1);
    }
    case 'outlier-error': {
      if (!(q.extra >= 0)) throw new Error('the worst row is moved further away, not back');
      const value = scoreOfResiduals(withOutlier(residualsOf(d, fitted(q.regression), 'test'), q.extra))[q.metric];
      return known(Number.isFinite(value) ? value : undefined);
    }
    case 'fold-rows': {
      const { folds } = folded(q.cv), list = folds[inFolds(folds, q.fold)][q.part], m = q.cv.model;
      if (q.value === undefined) return number(list.length);
      if (m.type !== 'classification') throw new Error('only a classification has classes to count');
      const k = oneOf(classesOf(d, m.spec), q.value);
      return number(list.filter(r => classOf(d, m.spec, r) === k).length);
    }
    case 'cv-fold': { const { folds } = folded(q.cv), f = folds[inFolds(folds, q.fold)]; return known(validated(q.cv.model, [f], q.metric).folds[0]); }
    case 'cv-mean': return known(validated(q.cv.model, folded(q.cv).folds, q.metric).mean);
    case 'cv-sd': return known(validated(q.cv.model, folded(q.cv).folds, q.metric).sd);
    case 'cv-test': { const { rows, held } = folded(q.cv); return known(validated(q.cv.model, [{ train: rows, test: held }], q.metric).folds[0]); }
    case 'cv-wins': {
      const { folds } = folded(q.cv), p = cvProblems(d, q.other, q.cv.folds, q.cv.time); if (p.length) throw new Error(p.join('; '));
      const ours = validated(q.cv.model, folds, q.metric).folds, theirs = validated(q.other, folds, q.metric).folds;
      return number(ours.filter((v, i) => { const w = theirs[i]; if (v === undefined || w === undefined) throw new Error(`fold ${i + 1} has no score`); return betterBy(q.metric, v, w) > 1e-9; }).length);
    }
    case 'balanced-rows': { const k = oneOf(classesOf(d, q.classification), q.value); return number(trainedOn(d, q.classification, learning(q.classification).rows).filter(t => t.y === k).length); }
    case 'mistake-weight': {
      if (q.classification.balance?.kind !== 'weight') throw new Error('this model has no class weights');
      return number(classWeights(trainedOn(d, q.classification, learning(q.classification).rows))[oneOf(classesOf(d, q.classification), q.value)]);
    }
    case 'oof-count': return number(answered(q.oof, q.threshold)[q.cell]);
    case 'oof-rate': return known(rateOf(answered(q.oof, q.threshold), q.rate));
    case 'oof-auc': { if (q.oof.first) throw new Error('the AUC is asked inside the folds'); const a = asked(q.oof); return known(foldAucs(a.folds, judged(a.inside()) as (Scored & { row: number })[]).mean); }
    case 'leaked-rows': { const { scored, seen } = asked(q.oof).first(); return number(q.only === 'seen' ? seen : scored.length); }
    case 'held-rate': { const { rows, held } = learning(q.classification); return known(rateOf(confusionAt(judged(outOfFold(d, q.classification, [{ train: rows, test: held }]), q.threshold), q.threshold), q.rate)); }
    case 'tune-fits': { const { candidates, folds } = searched(q.tune); return number(q.inner === undefined ? fitsOf(candidates.length, folds.length) : nestedFits(candidates.length, folds.length, q.inner)); }
    case 'tune-score': {
      const { candidates, folds } = searched(q.tune);
      if (!candidates.some(c => c.every((v, i) => v === q.values[i]) && c.length === q.values.length)) throw new Error('the grid does not try this candidate');
      return known(validated(modelWith(q.tune.space, q.values), folds, q.tune.metric).mean);
    }
    case 'tune-best': {
      const { space, metric } = q.tune, { candidates, folds } = searched(q.tune), trials = search(d, space, candidates, folds, metric), doubt = tuneDoubt(d, space, trials, folds, metric);
      if (doubt) throw new Error(doubt);
      const best = trials[bestOf(trials, metric)!];
      return number(q.what === 'score' ? best.scores.mean! : best.values[axisOf(space, q.what)] as number);
    }
    case 'nested-mean': return known(doubly(q.tune, q.inner).scores.mean);
    case 'nested-pick': { const { picks } = doubly(q.tune, q.inner); if (!picks[q.fold - 1]) throw new Error(`the folds are 1…${picks.length}`); return number(picks[q.fold - 1].values[axisOf(q.tune.space, q.what)] as number); }
    case 'pipe-learned': {
      const l = learnedFrom(q.pipeline, q.fold);
      if (q.what === 'strength') { const i = l.columns.findIndex(c => c.id === q.column); if (i < 0 || !l.strengths) throw new Error(`no strength of ${q.column} was learned`); return number(l.strengths[i]); }
      const f = l.fitted.find(x => x.column === q.column); if (!f || f.type !== 'number') throw new Error(`${q.column} is not a number column of the pipeline`);
      return number(q.what === 'fill' ? f.fill : q.what === 'mean' ? f.center : f.spread);
    }
    case 'pipe-columns': return number(learnedFrom(q.pipeline, q.fold).columns.length);
    case 'pipe-kept': { const l = learnedFrom(q.pipeline, q.fold); return { type: 'set', items: l.kept.map(j => l.columns[j].label) }; }
    case 'pipe-fold': case 'pipe-mean': { const folds = piped(q.pipeline, q.where), s = pipeScores(d, q.pipeline.pipe, folds, q.where); return known(q.of === 'pipe-mean' ? s.mean : s.folds[inFolds(folds, q.fold)]); }
    case 'explain-weight': { const c = weightsOf(explained(q.pipe).fitted).columns.find(x => x.id === q.column); if (!c) throw new Error(`the model does not get ${q.column}`); return number(c.weight); }
    case 'explain-tree': { const e = explained(q.pipe); return number(treeImportances(e.fitted)[e.at(q.feature)]); }
    case 'explain-loss': { const e = explained(q.pipe); return number(permutationImportances(d, e.fitted, explainRows(d, e.fitted, q.part), { repeats: SHUFFLES, seed: q.seed, metric: q.metric }).list[e.at(q.feature)].mean); }
    case 'explain-part': {
      const e = explained(q.pipe); if (!e.held.includes(q.row - 1)) throw new Error(`row ${q.row} is not a test row`);
      const s = shapleyOf(d, e.fitted, rowsOf(d)[q.row - 1], e.rows); return number(typeof q.what === 'string' ? s[q.what] : s.values[e.at(q.what.feature)]);
    }
    case 'explain-mean': { const e = explained(q.pipe); e.at(q.feature); const c = columnOf(d, q.feature); if (c.type === 'category' ? !c.values.includes(String(q.value)) : typeof q.value !== 'number') throw new Error(`${q.value} is not a value of ${q.feature}`); return number(dependenceOf(d, e.fitted, q.feature, [q.value], e.held).mean[0]); }
    case 'explain-group': { const e = explained(q.pipe), g = groupReports(d, e.fitted, q.column, e.held).find(x => x.group === q.group); if (!g) throw new Error(`no test row is of ${q.group}`); return known(g[q.what]); }
    case 'pipe-test': {
      piped(q.pipeline); const { learning: rows, held } = pipeParts(d, q.pipeline.pipe), doubt = pipeDoubt(d, q.pipeline.pipe, [{ train: rows, test: held }], 'inside'); if (doubt) throw new Error(doubt);
      return number(pipeFinal(d, q.pipeline.pipe));
    }
    case 'team-votes': return number(teamed(q.team).at(q.row).members.filter(m => m.said === 1).length);
    case 'team-soft': return number(teamed(q.team).at(q.row).soft.p);
    case 'team-says': return { type: 'text', value: classesOf(d, q.team.members[0])[saidBy(teamed(q.team).at(q.row), q.way)] };
    case 'team-mean': { const { folds, answers } = teamed(q.team); if (typeof q.who === 'number' && !q.team.members[q.who - 1]) throw new Error(`the members are 1…${q.team.members.length}`); return known(teamScores(folds, answers, typeof q.who === 'number' ? q.who - 1 : q.who).mean); }
    case 'curve-loss': {
      if (classesOf(d, q).length !== 2) throw new Error('the curve needs two classes');
      return number(curveLoss(binaryPoints(d, numberColumn(d, q.x).id, q.target), q.weight, q.bias));
    }
    case 'prior': { const b = read(q.bayes); return number(priorOf(b, oneOf(b.classes, q.value))); }
    case 'word-count': case 'word-probability': {
      const b = read(q.bayes), k = oneOf(b.classes, q.value), value = q.of === 'word-count' ? b.counts.get(q.word)?.[k] : wordProbability(b, q.word, k);
      if (value === undefined) throw new Error(`no training text has the word ${q.word}`);
      return number(value);
    }
    case 'vocabulary': return number(read(q.bayes).vocabulary.length);
    case 'posterior': {
      const { b, seen } = reading(q.bayes, q.message);
      if (!seen.posterior) throw new Error('every class is given the probability 0');
      return number(seen.posterior[oneOf(b.classes, q.value)]);
    }
    case 'text-class': {
      const { b, seen } = reading(q.bayes, q.message);
      if (seen.said === undefined) throw new Error('no class is ahead of the others');
      return { type: 'text', value: b.classes[seen.said] };
    }
    case 'bayes-score': return number(scoreBayes(d, read(q.bayes), q.part).accuracy);
    case 'impurity': if (!rowsWhere(d, q.where).length) throw new Error('no row meets the conditions'); return number(impurityOf(d, q.target, q.criterion, q.where));
    case 'split': {
      const s = reportSplit(d, q.target, q.criterion, numberColumn(d, q.feature).id, q.threshold, rowsWhere(d, q.where));
      if (!s) throw new Error('the question leaves one side empty');
      return number(q.value === 'left' || q.value === 'right' ? s[q.value].impurity : s[q.value]);
    }
    case 'best-feature': return { type: 'text', value: columnOf(d, bestSplit(q).feature).label };
    case 'best-threshold': return number(bestSplit(q).threshold);
    case 'tree-size': { const { tree } = grown(q.tree); return number(q.value === 'depth' ? depthOf(tree) : leavesOf(tree).length); }
    case 'tree-class': { const f = grown(q.tree); return { type: 'text', value: f.classes[leafOf(f.tree, point(q.tree, q.at)).value] }; }
    case 'tree-score': { const f = grown(q.tree); scored(f.split, q.part); return number(scoreTree(d, f, q.part).accuracy); }
    case 'best-depth': {
      scored(grown(q.tree).split, q.part);
      if (!Number.isInteger(q.max) || q.max < 1 || q.max > MAX_DEPTH) throw new Error(`the greatest depth is 1…${MAX_DEPTH}`);
      return number(accuracyByDepth(d, q.tree, q.max).reduce((best, x) => x.accuracy[q.part]! > best.accuracy[q.part]! ? x : best).depth);
    }
    case 'forest-score': {
      const f = forest(q.forest);
      if (q.part === 'oob') return number(accuracyByTrees(d, f)[f.trees.length - 1].oob);
      scored(f.split, q.part);
      return number(scoreForest(d, f, q.part).accuracy);
    }
    case 'votes': { const f = forest(q.forest); return number(votesOf(f, point(q.forest, q.at))[oneOf(f.classes, q.value)]); }
    case 'out-of-bag': {
      const f = forest(q.forest);
      if (!f.trees[q.tree - 1]) throw new Error(`there is no tree ${q.tree}`);
      return number(outOfBag(f, q.tree - 1));
    }
    case 'boosting-error': { const b = boosted(q.boosting, q.rounds); scored(b.split, q.part); return number(errorsByRound(d, b)[q.rounds].errors[q.part]!); }
    case 'boosting-prediction': return number(boostedAt(boosted(q.boosting, q.rounds), point(q.boosting, q.at), q.rounds));
    case 'best-round': { const b = boosted(q.boosting); scored(b.split, q.part); return number(least(errorsByRound(d, b), q.part).round); }
    case 'svm-score': return number(decisionAt(machine(q.classification), point(q.classification, q.at)));
    case 'margin-width': return number(marginOf(machine(q.classification)));
    case 'street-width': case 'widest-street': {
      if (q.features.length !== 2) throw new Error('a street needs two features');
      for (const f of q.features) numberColumn(d, f);
      if (classesOf(d, q).length !== 2) throw new Error('a street needs two classes');
      const s = streetOf(d, q.features, q.target);
      if (q.of === 'widest-street') { if (!s.widest) throw new Error('no line separates the two classes'); return number(s.widest.width); }
      const around = streetAt(s, q.heights);
      if (!around) throw new Error('the line does not put the two classes on its two sides');
      return number(around.width);
    }
    case 'support-count': case 'support-rows': {
      const clf = machine(q.classification), doubt = supportUnsure(clf);
      if (doubt) throw new Error(doubt);
      const rows = supportRows(clf).map(s => s.row);
      return q.of === 'support-count' ? number(rows.length) : rowNumbers(rows);
    }
    case 'slack': return number(slackAt(machine(q.classification), q.row - 1));
    case 'best-penalty': {
      const list = byPenalty(d, q.classification);
      if (!list) throw new Error('a C does not settle');
      if (!list[0] || list[0].accuracy[q.part] === undefined) throw new Error(`there are no ${q.part} rows`);
      return number(list.reduce((best, x) => x.accuracy[q.part]! > best.accuracy[q.part]! ? x : best).c);
    }
    case 'value-at': case 'label-at': {
      const cell = rowsOf(d)[q.row - 1]?.[columnIndex(d, q.column)];
      if (cell === undefined) throw new Error(`there is no row ${q.row}`);
      if (q.of === 'value-at') { if (typeof cell !== 'number') throw new Error(`column ${q.column} is not a number column`); return number(cell); }
      if (typeof cell !== 'string') throw new Error(`column ${q.column} is a number column: ask for value-at`);
      return { type: 'text', value: cell };
    }
    case 'bin-edge': {
      const p = featureProblems(d, q.features);
      if (p.length) throw new Error(p.join('; '));
      const l = derive(d, q.features).learned.find(x => x.step === q.step);
      if (l?.kind !== 'bins') throw new Error(`there is no bins step ${q.step}`);
      if (!Number.isInteger(q.edge) || q.edge < 0 || q.edge >= l.edges.length) throw new Error(`the edges are 0…${l.edges.length - 1}`);
      return number(l.edges[q.edge]);
    }
    case 'train-correlation': return number(trainCorrelation(d, q.x, q.y, whole(q.split, [q.x, q.y])));
    case 'filter-rank': {
      for (const id of [...q.candidates, q.target]) columnIndex(d, id);
      const ranked = filterRanking(d, q.candidates, q.target, whole(q.split, [...q.candidates, q.target])), x = ranked[q.rank - 1];
      if (!x) throw new Error(`there is no rank ${q.rank} among ${ranked.length} number candidates`);
      const near = (o?: { r: number }) => o && Math.abs(Math.abs(o.r) - Math.abs(x.r)) <= 1e-9;
      if (near(ranked[q.rank - 2]) || near(ranked[q.rank])) throw new Error(`rank ${q.rank} is tied`);
      return { type: 'text', value: labelOf(d, x.column) };
    }
    case 'forward-feature': case 'forward-error': case 'best-forward': {
      const path = forward(q.regression);
      if (q.of === 'best-forward') {
        const k = bestStep(path), others = path.filter((_, i) => i !== k).map(s => s.error - path[k].error);
        if (others.some(e => e <= 1e-9 * path[k].error)) throw new Error('two steps tie for the least validation error');
        return number(k);
      }
      const s = path[q.step];
      if (!Number.isInteger(q.step) || !s || (q.of === 'forward-feature' && q.step < 1)) throw new Error(`the steps are ${q.of === 'forward-feature' ? 1 : 0}…${path.length - 1}`);
      if (q.of === 'forward-error') return number(s.error);
      if (!(s.lead > 1e-9 * s.error)) throw new Error(`step ${q.step}: two candidates tie`);
      return { type: 'text', value: labelOf(d, s.added!) };
    }
    case 'cluster-of': { const c = clustered(q.clustering); return number(finalOf(c.run).assign[rowOf(c, q.row)] + 1); }
    case 'cluster-size': { const c = clustered(q.clustering), at = clusterOf(c, q.cluster); return number(finalOf(c.run).assign.filter(a => a === at).length); }
    case 'cluster-center': {
      const c = clustered(q.clustering), at = clusterOf(c, q.cluster), j = q.clustering.features.indexOf(q.column);
      if (j < 0) throw new Error(`${q.column} is not one of the clustering's features`);
      return number(toUnits(c.space, finalOf(c.run).centers[at])[j]);
    }
    case 'inertia': {
      const c = clustered(q.clustering), rounds = c.run.rounds;
      if (q.rounds === undefined) return number(finalOf(c.run).updated);
      if (!Number.isInteger(q.rounds) || q.rounds < 0) throw new Error('the rounds are a whole number from 0');
      return number(q.rounds === 0 ? rounds[0].assigned : rounds[Math.min(q.rounds, rounds.length) - 1].updated);
    }
    case 'rounds': return number(clustered(q.clustering).run.rounds.length);
    case 'silhouette': {
      const c = clustered(q.clustering);
      if (c.k < 2) throw new Error('a silhouette needs two clusters');
      const s = silhouettes(c.space.points, finalOf(c.run).assign, c.k);
      return number(q.row === undefined ? meanOf(s) : s[rowOf(c, q.row)]);
    }
    case 'elbow-inertia': case 'best-silhouette-k': {
      const spec = q.clustering, plus = elbowSpec(spec);
      const ks = q.of === 'elbow-inertia' ? [q.k] : elbow(d, spec).filter(e => e.silhouette !== undefined).map(e => e.k);
      if (q.of === 'elbow-inertia' && !(Number.isInteger(q.k) && q.k >= 1 && q.k <= MAX_CLUSTERS)) throw new Error(`the elbow's k is 1…${MAX_CLUSTERS}`);
      const runs = ks.map(k => clustered(plus, k));
      if (q.of === 'elbow-inertia') return number(finalOf(runs[0].run).updated);
      const scored = runs.map(c => ({ k: c.k, s: meanOf(silhouettes(c.space.points, finalOf(c.run).assign, c.k)) })).sort((a, b) => b.s - a.s);
      if (scored[1] && scored[0].s - scored[1].s <= 1e-9) throw new Error('two k tie for the highest silhouette');
      return number(scored[0].k);
    }
    case 'merge-height': case 'merge-size': {
      const h = tree(q.hierarchy), m = h.merges[q.step - 1];
      if (!Number.isInteger(q.step) || !m) throw new Error(`the merges are 1…${h.merges.length}`);
      return number(q.of === 'merge-height' ? m.height : m.size);
    }
    case 'hierarchy-of': { const { labels } = cutAt(q.hierarchy); return number(labels[inRows(q.row)] + 1); }
    case 'hierarchy-size': {
      const { labels } = cutAt(q.hierarchy);
      if (!Number.isInteger(q.cluster) || q.cluster < 1 || q.cluster > q.hierarchy.k) throw new Error(`the clusters are 1…${q.hierarchy.k}`);
      return number(labels.filter(l => l === q.cluster - 1).length);
    }
    case 'hierarchy-silhouette': {
      const { h, labels } = cutAt(q.hierarchy);
      if (q.hierarchy.k < 2) throw new Error('a silhouette needs two clusters');
      return number(meanOf(silhouettes(h.space.points, labels, q.hierarchy.k)));
    }
    case 'dbscan-count': {
      const r = dense(q.density);
      return number(q.what === 'clusters' ? r.clusters : r.kinds.filter(k => k === q.what).length);
    }
    // A share and an error do not depend on how equal axes turn within their plane, so only the axes' own numbers need settled().
    case 'pca-ratio': { const r = components(q.pca); return number(r.ratios[keeps(r, q.component) - 1]); }
    case 'pca-kept': { const r = components(q.pca); return number(kept(r, keeps(r, q.k))); }
    case 'pca-components-for': {
      if (!(q.share > 0 && q.share < 1)) throw new Error('the share is between 0 and 1');
      const r = components(q.pca), doubt = shareDoubt(r, q.share); if (doubt) throw new Error(doubt);
      return number(componentsFor(r, q.share));
    }
    case 'pca-rebuild-error': { const r = components(q.pca); return number(rebuildError(r, keeps(r, q.k))); }
    case 'pca-loading': {
      const r = components(q.pca), c = settled(r, q.component), j = q.pca.features.indexOf(q.column);
      if (j < 0) throw new Error(`${q.column} is not one of the features`);
      return number(r.axes[c][j]);
    }
    case 'pca-top-feature': {
      const r = components(q.pca), axis = r.axes[settled(r, q.component)].map(Math.abs), order = axis.map((_, j) => j).sort((a, b) => axis[b] - axis[a]);
      if (axis[order[0]] - axis[order[1]] <= 1e-9) throw new Error('two features have the largest loading');
      return { type: 'text', value: columnOf(d, q.pca.features[order[0]]).label };
    }
    case 'pca-score': { const r = components(q.pca), c = settled(r, q.component); return number(r.scores[inRows(q.row)][c]); }
    case 'direction-variance': {
      if (q.pca.features.length !== 2) throw new Error('a direction needs two features');
      if (!Number.isInteger(q.degrees / STEP_DEGREES) || q.degrees < 0 || q.degrees >= 180) throw new Error('the direction is a multiple of 5° from 0 to 175');
      return number(varianceAlong(components(q.pca), q.degrees));
    }
    case 'dbscan-of': return number(dense(q.density).labels[inRows(q.row)] + 1);
    case 'k-distance': {
      const p = densityProblems(d, q.density); if (p.length) throw new Error(p.join('; '));
      const ks = kDistances(spaceOf(d, q.density), q.density.minSamples);
      return number(q.row === undefined ? median(ks) : ks[inRows(q.row)]);
    }
  }
}

// ---- checking -----------------------------------------------------------------------------------------------------
const normText = (s: string) => s.normalize('NFKC').replace(/\s+/g, ' ').trim();
/** A set as typed: items apart by spaces, commas or 、; a set with nothing in it is written 無. */
export function splitSet(text: string): string[] {
  const items = text.normalize('NFKC').split(/[\s,、;]+/).filter(Boolean);
  return items.length === 1 && items[0] === '無' ? [] : [...new Set(items)].sort();
}
/** Whether a typed answer gives the value. */
export function matchesValue(want: MlValue, text: string, tolerance = 0): boolean {
  if (want.type === 'number') { const x = parseNumber(text); return x !== undefined && Math.abs(x - want.value) <= tolerance + 1e-12; }
  if (want.type === 'text') return normText(text) === normText(want.value);
  if (!text.trim()) return false;
  const got = splitSet(text), items = want.items.map(i => i.normalize('NFKC')).sort();
  return got.length === items.length && got.every((g, i) => g === items[i]);
}
const written = (b: MlBlank): MlValue => typeof b.answer === 'number' ? { type: 'number', value: b.answer }
  : shapeOf(b.query) === 'set' ? { type: 'set', items: splitSet(b.answer) } : { type: 'text', value: b.answer };

const checkedQuery = (q: MlQuery): string[] => [
  ...q.of === 'descent' && !(Number.isInteger(q.steps) && q.steps >= 0 && q.steps <= MAX_STEPS) ? [`gradient descent takes 0…${MAX_STEPS} steps`] : [],
  ...q.of === 'regression-score' && !METRICS.includes(q.metric) ? [`there is no metric ${q.metric}`] : [],
  ...(q.of === 'confusion' || q.of === 'rate' || q.of === 'f-beta' || q.of === 'mistake-cost') && !(q.threshold > 0 && q.threshold < 1) ? ['the threshold must be between 0 and 1'] : [],
  ...q.of === 'confusion' && q.count !== 'accuracy' && !CONFUSION.includes(q.count) ? [`there is no count ${q.count}`] : []];
export interface MlResult { ok: boolean; messages: string[] }
/** Checks a learner's answer against the exercise's written one (mlContentProblems proves that it follows from the data). */
export function checkMlAnswer(e: MlExercise, answer: Record<string, string>): MlResult {
  const messages: string[] = [];
  if (e.kind === 'choice') {
    const chosen = answer.choice?.trim();
    if (!chosen) messages.push('還沒有選擇答案。');
    else if (Number(chosen) !== e.answer) messages.push(`「${e.options[Number(chosen)] ?? chosen}」不對：回到探索器，用題目的設定再看一次。`);
  } else if (e.kind === 'classify') {
    const open = e.items.filter(i => !answer[i.id]?.trim());
    if (open.length) messages.push(`還有 ${open.length} 項沒有分類。`);
    for (const i of e.items) if (answer[i.id]?.trim() && Number(answer[i.id]) !== i.answer) messages.push(`「${i.text}」不是「${e.categories[Number(answer[i.id])] ?? answer[i.id]}」：${i.why}`);
  } else for (const b of blanksOf(e)) {
    const got = answer[e.kind === 'table' ? b.id : 'value'] ?? '', label = b.label.replace(/`/g, '');
    if (!got.trim()) { messages.push(`還沒有填「${label}」。`); continue; }
    const want = written(b);
    if (want.type === 'number' && parseNumber(got) === undefined) messages.push(`「${label}」要填一個數字（可以用小數，例如 0.25，或百分比 25%）。`);
    else if (!matchesValue(want, got, b.tolerance)) messages.push(`「${label}」不對：回到探索器，照題目的設定再看一次。`);
  }
  return { ok: !messages.length, messages };
}
/** The reference answer as the learner would give it. */
export function referenceAnswer(e: MlExercise): Record<string, string> {
  if (e.kind === 'choice') return { choice: String(e.answer) };
  if (e.kind === 'classify') return Object.fromEntries(e.items.map(i => [i.id, String(i.answer)]));
  return Object.fromEntries(blanksOf(e).map(b => [e.kind === 'table' ? b.id : 'value', String(b.answer)]));
}

// ---- validation ---------------------------------------------------------------------------------------------------
function explorerProblems(x: MlExplorer, c: MlLessonContent): string[] {
  if (isDeep(x)) return deepExplorerProblems(x, id => datasetOf(c, id));
  if (isLearn(x)) return learnExplorerProblems(x, id => datasetOf(c, id));
  if (isVision(x)) return visionExplorerProblems(x);
  if (isServing(x)) return servingProblems(x);
  if (isScaling(x)) return scalingProblems(x);
  if (isSequential(x)) return sequentialExplorerProblems(x);
  if (isGenerate(x)) return generateExplorerProblems(x, id => datasetOf(c, id));
  const problems: string[] = [];
  if (!x.title.trim() || !x.description.trim()) problems.push('needs a title and a description');
  let d: MlDataset;
  try { d = datasetOf(c, x.dataset); } catch { return [...problems, `there is no dataset ${x.dataset}`]; }
  if (x.type === 'feature') return [...problems, ...c.datasets.some(s => s.id === x.dataset) ? featureExplorerProblems(x, d) : ['a feature explorer shows one of the lesson\'s own datasets, not a derived one']];
  if (x.type === 'cluster') return [...problems, ...clusterExplorerProblems(x, d)];
  if (x.type === 'hierarchy') return [...problems, ...hierarchyExplorerProblems(x, d)];
  if (x.type === 'density') return [...problems, ...densityExplorerProblems(x, d)];
  if (x.type === 'pca') return [...problems, ...pcaExplorerProblems(x, d)];
  if (x.type === 'metric') return [...problems, ...metricExplorerProblems(x, d)];
  if (x.type === 'errors') return [...problems, ...errorExplorerProblems(x, d)];
  if (x.type === 'cv') return [...problems, ...cvExplorerProblems(x, d)];
  if (x.type === 'balance') return [...problems, ...balanceExplorerProblems(x, d)];
  if (x.type === 'tune') return [...problems, ...tuneExplorerProblems(x, d)];
  if (x.type === 'pipeline') return [...problems, ...pipeExplorerProblems(x, d)];
  if (x.type === 'explain') return [...problems, ...explainExplorerProblems(x, d)];
  problems.push(...splitProblems(x, x.dataset, c));
  return [...problems, ...x.type === 'regression' ? regressionExplorerProblems(x, d) : x.type === 'classification' ? classificationExplorerProblems(x, d) : x.type === 'bayes' ? bayesExplorerProblems(x, d) : x.type === 'tree' ? treeExplorerProblems(x, d) : x.type === 'ensemble' ? ensembleExplorerProblems(x, d) : x.type === 'margin' ? marginExplorerProblems(x, d) : dataExplorerProblems(x, d)];
}
const sliderProblems = (ranges: Record<string, SliderRange> | undefined) => Object.entries(ranges ?? {}).flatMap(([name, r]) => !(r.max > r.min) || !(r.step > 0) || !(r.start >= r.min && r.start <= r.max) ? [`the ${name} slider needs min < max, a step and a start between them`] : []);
const viewProblems = (views: readonly string[], all: readonly string[]) => !views.length || new Set(views).size !== views.length || views.some(v => !all.includes(v)) ? [`needs distinct views of ${all.join(', ')}`] : [];

function regressionExplorerProblems(x: RegressionExplorer, d: MlDataset): string[] {
  const problems: string[] = [], has = (v: RegressionView) => x.views.includes(v), { regression: spec, maxDegree = DEFAULT_MAX_DEGREE } = x;
  problems.push(...viewProblems(x.views, REGRESSION_VIEWS));
  problems.push(...regressionProblems(d, spec));
  if (problems.length) return problems;
  const single = spec.features.length === 1 && columnOf(d, spec.features[0]).type === 'number';
  for (const v of ['line', 'descent', 'degrees', 'learning', 'variance'] as const) if (has(v) && !single) problems.push(`the ${v} view needs a single number feature`);
  if (has('line') !== !!x.line) problems.push('has slider ranges exactly when it has the line view');
  problems.push(...sliderProblems(x.line));
  if (has('descent') !== !!x.descent) problems.push('has learning rates exactly when it has the descent view');
  if (x.descent && (!x.descent.rates.length || new Set(x.descent.rates).size !== x.descent.rates.length || x.descent.rates.some(r => !(r > 0)))) problems.push('the learning rates must be distinct and above 0');
  if (!Number.isInteger(maxDegree) || maxDegree < 2 || maxDegree > MAX_DEGREE) problems.push(`the highest degree is 2…${MAX_DEGREE}`);
  if (has('variance') && !sampledFrom(d, spec)) problems.push('the variance view needs a recipe: a uniform feature and a polynomial target of it');
  if (has('penalty') && !(isPenalized(spec.model) && ALPHAS.includes(spec.model.alpha))) problems.push(`the penalty view starts from ridge, lasso or elastic net, with α one of ${ALPHAS.join(', ')}`);
  return problems;
}

function classificationExplorerProblems(x: ClassificationExplorer, d: MlDataset): string[] {
  const has = (v: ClassificationView) => x.views.includes(v), { classification: spec, maxK = DEFAULT_MAX_K } = x;
  const problems = [...viewProblems(x.views, CLASSIFICATION_VIEWS), ...classificationProblems(d, spec)];
  if (problems.length) return problems;
  if (spec.model.kind === 'svm') return ['a support vector machine is shown by a margin explorer'];
  const two = classesOf(d, spec).length === 2, knn = spec.model.kind === 'knn';
  for (const v of ['point', 'boundary'] as const) if (has(v) && spec.features.length !== 2) problems.push(`the ${v} view needs two features, one for each axis`);
  for (const v of ['neighbors', 'dimensions'] as const) if (has(v) && !knn) problems.push(`the ${v} view needs k-NN`);
  if (has('threshold') && (!two || knn)) problems.push('the threshold view needs logistic regression and two classes');
  if (has('loss') && knn) problems.push('the loss view needs logistic regression');
  if (has('sigmoid') !== !!x.sigmoid) problems.push('has slider ranges exactly when it has the sigmoid view');
  if (has('sigmoid') && (!two || knn || spec.features.length !== 1)) problems.push('the sigmoid view needs logistic regression, one feature and two classes');
  else if (has('sigmoid') && !bestCurve(binaryPoints(d, spec.features[0], spec.target))) problems.push('the sigmoid view needs classes that overlap: one a threshold separates has no best curve');
  if (x.point && spec.features.some(f => !Number.isFinite(x.point![f]))) problems.push('the point needs a value of both features');
  problems.push(...sliderProblems(x.sigmoid));
  if (!Number.isInteger(maxK) || maxK < 2 || maxK > MAX_K) problems.push(`the largest k is 2…${MAX_K}`);
  else if (spec.model.kind === 'knn' && spec.model.k > maxK) problems.push(`starts with k = ${spec.model.k}, above the largest k ${maxK}`);
  return problems;
}

function bayesExplorerProblems(x: BayesExplorer, d: MlDataset): string[] {
  const problems = [...viewProblems(x.views, BAYES_VIEWS), ...bayesProblems(d, x.bayes)];
  if (x.views.includes('message') !== !!x.messages?.length) problems.push('has messages exactly when it has the message view');
  if (x.messages && (new Set(x.messages).size !== x.messages.length || x.messages.some(m => !m.trim() || m.length > MAX_TEXT))) problems.push(`the messages must be distinct, and 1…${MAX_TEXT} characters`);
  return problems;
}

const pointProblems = (x: { point?: Record<string, number> }, features: string[]) => x.point && features.some(f => !Number.isFinite(x.point![f])) ? ['the point needs a value of every feature'] : [];
function treeExplorerProblems(x: TreeExplorer, d: MlDataset): string[] {
  const { tree: spec, deepest = DEFAULT_DEEPEST } = x, problems = [...viewProblems(x.views, TREE_VIEWS), ...treeProblems(d, spec)];
  if (problems.length) return problems;
  if (x.views.includes('boundary') && spec.features.length !== 2) problems.push('the boundary view needs two features, one for each axis');
  if (x.views.includes('split')) for (const f of spec.features) if (!cutsOf(d, f, rowsWhere(d)).length) problems.push(`the split view needs two values of ${f}`);
  if (!Number.isInteger(deepest) || deepest < 1 || deepest > MAX_DEPTH) problems.push(`the greatest depth offered is 1…${MAX_DEPTH}`);
  else if (spec.maxDepth > deepest) problems.push(`starts with a depth of ${spec.maxDepth}, above the greatest offered ${deepest}`);
  return [...problems, ...pointProblems(x, spec.features)];
}
function ensembleExplorerProblems(x: EnsembleExplorer, d: MlDataset): string[] {
  const { ensemble: spec } = x, problems = [...viewProblems(x.views, spec.kind === 'forest' ? FOREST_VIEWS : BOOSTING_VIEWS), ...ensembleProblems(d, spec)];
  if (problems.length) return problems;
  if (x.views.includes('residuals') && spec.features.length !== 1) problems.push('the residuals view needs a single feature');
  return [...problems, ...pointProblems(x, spec.features)];
}

function marginExplorerProblems(x: MarginExplorer, d: MlDataset): string[] {
  const { classification: spec } = x, m = spec.model, problems = [...viewProblems(x.views, MARGIN_VIEWS), ...classificationProblems(d, spec)];
  if (m.kind !== 'svm') problems.push('a margin explorer shows a support vector machine');
  if (spec.features.length !== 2) problems.push('needs two features, one for each axis');
  if (problems.length || m.kind !== 'svm') return problems;
  const has = (v: MarginView) => x.views.includes(v);
  if (has('street') !== !!x.street) problems.push('has a line exactly when it has the street view');
  if (x.street) {
    const s = streetOf(d, spec.features, spec.target);
    if (!s.widest) problems.push('the street view needs classes that a line separates');
    if (x.street.some(h => !Number.isFinite(h))) problems.push('the line needs two heights');
  }
  if (has('kernels') !== !!x.kernels) problems.push('has a degree and a γ exactly when it has the kernels view');
  if (x.kernels) {
    const { degree, gamma } = x.kernels;
    if (degree !== 2 && degree !== 3) problems.push('the kernels view has degree 2 or 3');
    if (!(gamma >= GAMMA_RANGE.lo && gamma <= GAMMA_RANGE.hi)) problems.push(`the kernels view has γ ${GAMMA_RANGE.lo}…${GAMMA_RANGE.hi}`);
    if (!KERNEL_PENALTIES.includes(m.c)) problems.push(`the kernels view starts from a C of ${KERNEL_PENALTIES.join(', ')}`);
    const kernels: Kernel[] = [{ type: 'linear' }, { type: 'poly', degree }, { type: 'rbf', gamma }];
    for (const kernel of kernels) if (classificationProblems(d, { ...spec, model: { kind: 'svm', c: m.c, kernel } }).length) problems.push(`the ${kernel.type} kernel does not settle at the start`);
  }
  if (has('penalties') && !byPenalty(d, spec)) problems.push(`a C of ${penaltiesOf(m.kernel).join(', ')} does not settle at the start`);
  return [...problems, ...pointProblems(x, spec.features)];
}

function clusterExplorerProblems(x: ClusterExplorer, d: MlDataset): string[] {
  const spec = x.clustering, problems = [...viewProblems(x.views, CLUSTER_VIEWS), ...clusterProblems(d, spec)];
  if (problems.length) return problems;
  if (spec.k < 2) problems.push('starts with k ≥ 2: one cluster has nothing to show');
  if (x.views.includes('steps') && spec.k > 3) problems.push('the steps view plots k ≤ 3: a scatter plot tells three colours apart');
  if (x.plot && (x.plot[0] === x.plot[1] || x.plot.some(f => !spec.features.includes(f)))) problems.push('plots two different features of the clustering');
  if (spaceOf(d, spec).points.length < MAX_CLUSTERS + 1) problems.push(`needs more than ${MAX_CLUSTERS} rows: the elbow goes to k = ${MAX_CLUSTERS}`);
  if (x.scaleToggle && clusterProblems(d, { ...spec, scale: spec.scale === 'none' ? 'standard' : 'none' }).length) problems.push('the other scale cannot be used');
  const doubt = problems.length ? undefined : clusteringDoubt(kMeans(d, spec));
  if (doubt) problems.push(`at the start: ${doubt}`);
  return problems;
}

const plotProblems = (plot: [string, string] | undefined, features: readonly string[]) => plot && (plot[0] === plot[1] || plot.some(f => !features.includes(f))) ? ['plots two different features of the clustering'] : [];
function hierarchyExplorerProblems(x: HierarchyExplorer, d: MlDataset): string[] {
  const spec = x.hierarchy, problems = [...viewProblems(x.views, HIERARCHY_VIEWS), ...hierarchyProblems(d, spec)];
  if (problems.length) return problems;
  const n = rowsOf(d).length;
  if (spec.k < 2) problems.push('starts with k ≥ 2: one cluster has nothing to show');
  if ((x.views.includes('merges') || x.views.includes('dendrogram')) && (n < MIN_TREE_ROWS || n > MAX_TREE_ROWS)) problems.push(`the merges and the dendrogram label ${MIN_TREE_ROWS}–${MAX_TREE_ROWS} rows, not ${n}`);
  if (x.views.includes('linkages') && spec.k > 3) problems.push('the linkages view plots k ≤ 3: a scatter plot tells three colours apart');
  problems.push(...plotProblems(x.plot, spec.features));
  if (problems.length) return problems;
  for (const linkage of x.views.includes('linkages') ? LINKAGES : [spec.linkage]) {
    const doubt = hierarchyDoubt(agglomerate(spaceOf(d, spec), linkage), spec.k);
    if (doubt) problems.push(`at the start (${linkage}): ${doubt}`);
  }
  return problems;
}
function densityExplorerProblems(x: DensityExplorer, d: MlDataset): string[] {
  const spec = x.density, r = x.eps, problems = [...viewProblems(x.views, DENSITY_VIEWS), ...densityProblems(d, spec)];
  if (!(r.min > 0 && r.max > r.min && r.step > 0)) problems.push('the eps slider needs 0 < min < max and a step');
  else if (!(spec.eps >= r.min && spec.eps <= r.max)) problems.push('eps starts on the slider');
  if (!DENSITY_MIN_SAMPLES.includes(spec.minSamples)) problems.push(`minSamples starts at one of ${DENSITY_MIN_SAMPLES.join(', ')}`);
  problems.push(...plotProblems(x.plot, spec.features));
  if (problems.length) return problems;
  const doubt = densityDoubt(spaceOf(d, spec), spec.eps);
  if (doubt) problems.push(`at the start: ${doubt}`);
  return problems;
}

function metricExplorerProblems(x: MetricExplorer, d: MlDataset): string[] {
  const spec = x.classification, problems = [...viewProblems(x.views, METRIC_VIEWS), ...classificationProblems(d, spec)];
  if (!THRESHOLDS.includes(x.threshold)) problems.push('the threshold starts at a multiple of 5% from 5% to 95%');
  if (x.views.includes('cost') !== !!x.cost) problems.push('has costs exactly when it has the cost view');
  if (x.cost && !(COSTS.includes(x.cost.fp) && COSTS.includes(x.cost.fn))) problems.push(`each cost is one of ${COSTS.join(', ')}`);
  if (problems.length) return problems;
  if (spec.model.kind !== 'logistic' || classesOf(d, spec).length !== 2) return ['the metrics need logistic regression and two classes'];
  const list = positives(d, fitClassifier(d, spec), 'test'), doubt = rankDoubt(list);
  if (aucOf(list) === undefined) problems.push('the test rows need both classes');
  if (doubt) problems.push(`at the start: ${doubt}`);
  return problems;
}
function errorExplorerProblems(x: ErrorExplorer, d: MlDataset): string[] {
  const problems = [...viewProblems(x.views, ERROR_VIEWS), ...regressionProblems(d, x.regression)], { max, step } = x.extra;
  if (!(step > 0 && max > 0 && Number.isFinite(max)) || Math.abs(max / step - Math.round(max / step)) > 1e-9 || max / step > 200) problems.push('the extra error goes from 0 to max in at most 200 whole steps');
  if (problems.length) return problems;
  const list = residualsOf(d, fitRegression(d, x.regression), 'test');
  if (list.length < 3) problems.push('needs at least three test rows');
  else if (!worstOf(list)) problems.push('two test rows are missed by the same amount, so none is the worst');
  return problems;
}
function cvExplorerProblems(x: CvExplorer, d: MlDataset): string[] {
  const problems = [...viewProblems(x.views, CV_VIEWS)], [first] = x.models;
  if (!x.models.length || x.models.length > 8 || new Set(x.models.map(m => m.label)).size !== x.models.length || x.models.some(m => !m.label.trim())) return [...problems, 'needs one to eight models with distinct labels'];
  if (x.views.includes('compare') && x.models.length < 2) problems.push('compare needs at least two models');
  if (x.models.some(m => m.model.type !== first.model.type || m.model.spec.target !== first.model.spec.target || JSON.stringify(m.model.spec.split) !== JSON.stringify(first.model.spec.split))) problems.push('the models share their kind, target and split');
  if (!x.cuts.length || new Set(x.cuts).size !== x.cuts.length || x.cuts.some(c => !CV_CUTS.includes(c))) problems.push(`needs distinct cuts of ${CV_CUTS.join(', ')}`);
  if (x.views.includes('seeds') && !x.cuts.some(c => c === 'shuffled' || c === 'stratified')) problems.push('seeds needs a cut that shuffles');
  if (x.cuts.includes('time') !== (x.time !== undefined)) problems.push('has a time column exactly when it offers the cut by time');
  if (!CV_KS.includes(x.k)) problems.push(`k starts at one of ${CV_KS.join(', ')}`);
  if (!isSeed(x.seed)) problems.push(`seed ${x.seed} must be an integer 0…4294967295`);
  if (!metricsFor(first.model).includes(x.metric)) problems.push(`there is no score ${x.metric} of these models`);
  if (problems.length) return problems;
  for (const m of x.models) problems.push(...cvProblems(d, m.model, cutSpec(x.cuts[0], x.k, x.seed), x.time).map(p => `${m.label}: ${p}`));
  if (problems.length) return problems;
  const rows = learningRows(d, first.model, x.time), classAt = classAtOf(d, first.model);
  for (const c of x.cuts) for (const k of CV_KS) problems.push(...foldProblems(rows, cutSpec(c, k, x.seed), classAt).map(p => `${c}, k = ${k}: ${p}`));
  return problems;
}
function balanceExplorerProblems(x: BalanceExplorer, d: MlDataset): string[] {
  const problems = [...viewProblems(x.views, BALANCE_VIEWS)], specs = x.models.map(m => m.classification), [first] = specs, shared = (s: ClassificationSpec) => JSON.stringify([s.target, s.split, s.features]);
  if (!specs.length || specs.length > 4 || new Set(x.models.map(m => m.label)).size !== specs.length || x.models.some(m => !m.label.trim())) return [...problems, 'needs one to four models with distinct labels'];
  if (specs.some(s => shared(s) !== shared(first))) problems.push('the models share their features, target and split');
  if (specs.some(s => s.balance)) problems.push('the models have no balance of their own: the explorer offers the ways');
  if (specs.some(s => s.model.kind === 'svm')) problems.push('the models give probabilities');
  if (x.views.includes('points') && first.features.length !== 2) problems.push('points plots two features');
  if (!x.ways.length || new Set(x.ways).size !== x.ways.length || x.ways.some(w => !BALANCE_WAYS.includes(w))) problems.push(`needs distinct ways of ${BALANCE_WAYS.join(', ')}`);
  if (x.views.includes('leak') && !x.ways.some(w => w !== 'none' && w !== 'weight')) problems.push('leak needs a way that resamples');
  if (x.ways[0] === 'weight' && specs.some(s => s.model.kind !== 'logistic')) problems.push('weights cannot come first: a model here has none');
  if (!CV_KS.includes(x.k)) problems.push(`k is one of ${CV_KS.join(', ')}`);
  if (!THRESHOLDS.includes(x.threshold)) problems.push('the threshold starts at a multiple of 5% from 5% to 95%');
  if (problems.length) return problems;
  for (const m of x.models) for (const way of x.ways) {
    if (way === 'weight' && m.classification.model.kind !== 'logistic') continue;
    problems.push(...cvProblems(d, { type: 'classification', spec: { ...m.classification, balance: balanceOf(way, x.neighbors, x.seed) } }, { kind: 'stratified', k: x.k, seed: x.seed }).map(p => `${m.label}, ${way}: ${p}`));
  }
  return problems;
}
function tuneExplorerProblems(x: TuneExplorer, d: MlDataset): string[] {
  const problems = [...viewProblems(x.views, TUNE_VIEWS)], { space } = x, draws = x.views.includes('random') || x.views.includes('progress');
  if (x.views.includes('grid') && space.axes.length !== 2) problems.push('grid is a table of two axes');
  if (x.views.includes('random') && (space.axes.length !== 2 || space.axes.some(a => !a.range))) problems.push('random plots two axes that both have a range');
  if (draws && space.axes.every(a => !a.range)) problems.push('random candidates need a range to draw from');
  if (!TUNE_KS.includes(x.k) || !TUNE_KS.includes(x.inner)) problems.push(`k and inner are of ${TUNE_KS.join(', ')}`);
  if (!metricsFor(space.model).includes(x.metric)) problems.push(`there is no score ${x.metric} of this model`);
  if (![x.seed, x.draw].every(isSeed)) problems.push('a seed must be an integer 0…4294967295');
  if (problems.length) return problems;
  const grid = gridOf(space), most = TUNE_TRIES[TUNE_TRIES.length - 1];
  for (const k of TUNE_KS) problems.push(...tuneProblems(d, space, grid, tuneFolds(space, k, x.seed)).map(p => `k = ${k}: ${p}`));
  if (problems.length) return problems;
  if (draws) problems.push(...drawProblems(most, x.draw), ...tuneProblems(d, space, randomOf(space, most, x.draw), tuneFolds(space, x.k, x.seed)).map(p => `drawn: ${p}`));
  // A range's ends are tried too: what a reader's seed may draw lies between them.
  if (draws) for (const [i, a] of space.axes.entries()) if (a.range) for (const end of [a.range.lo, a.range.hi]) problems.push(...tuneProblems(d, space, [space.axes.map((b, j) => j === i ? end : b.values[0])], tuneFolds(space, x.k, x.seed)).map(p => `the range of ${a.setting}: ${p}`));
  if (problems.length || !x.views.includes('nested')) return problems;
  try { const classAt = classAtOf(d, space.model); nested(d, space, grid, foldsOf(searchRows(d, space), tuneFolds(space, x.k, x.seed), classAt), tuneFolds(space, x.inner, x.seed), x.metric); } catch (err) { problems.push(`nested: ${(err as Error).message}`); }
  return problems;
}
function explainExplorerProblems(x: ExplainExplorer, d: MlDataset): string[] {
  const problems = [...viewProblems(x.views, EXPLAIN_VIEWS)], [first] = x.models;
  if (!isSeed(x.seed)) problems.push('a seed must be an integer 0…4294967295');
  if (x.models.length < 1 || x.models.length > 3 || new Set(x.models.map(m => m.label)).size < x.models.length || x.models.some(m => !m.label.trim())) return [...problems, 'needs one to three models with names of their own'];
  if (x.models.some(({ pipe: { target, split } }) => target !== first.pipe.target || split.seed !== first.pipe.split.seed || split.test !== first.pipe.split.test || split.validation !== first.pipe.split.validation)) problems.push('the models share the target and the split');
  if (x.views.includes('groups') !== !!x.groups) problems.push('names a column to compare exactly when it has the groups view');
  if (x.groups && (x.groups === first.pipe.target || d.columns.find(c => c.id === x.groups)?.type !== 'category')) problems.push('the groups are the values of a category column other than the target');
  if (x.models.some(m => m.pipe.numbers.length + m.pipe.categories.length > MAX_SHAPLEY)) problems.push(`at most ${MAX_SHAPLEY} features`);
  if (problems.length) return problems;
  for (const { label, pipe } of x.models) problems.push(...pipeProblems(d, pipe, { kind: 'stratified', k: TUNE_KS[0], seed: 0 }).map(p => `${label}: ${p}`));
  // Two classes are never missing from the test part, so every score and share has rows.
  if (!problems.length && new Set(pipeParts(d, first.pipe).held.map(r => rowsOf(d)[r][columnIndex(d, first.pipe.target)])).size < 2) problems.push('the test part needs rows of both classes');
  return problems;
}
function pipeExplorerProblems(x: PipeExplorer, d: MlDataset): string[] {
  const problems = [...viewProblems(x.views, PIPE_VIEWS)], { team } = x;
  if (!TUNE_KS.includes(x.k) || (team && !TUNE_KS.includes(team.inner))) problems.push(`k and inner are of ${TUNE_KS.join(', ')}`);
  if (!isSeed(x.seed)) problems.push('a seed must be an integer 0…4294967295');
  if (x.views.includes('combine') !== !!team) problems.push('has a team exactly when it has the combine view');
  if (team && (team.members.length !== PIPE_MEMBERS || new Set(team.members.map(m => m.label)).size < team.members.length || team.members.some(m => !m.label.trim()))) problems.push(`a team is ${PIPE_MEMBERS} pipelines with names of their own`);
  if (team?.members.some(({ pipe: { target, split } }) => target !== x.pipe.target || split.seed !== x.pipe.split.seed || split.test !== x.pipe.split.test || split.validation !== x.pipe.split.validation)) problems.push('a team shares the target and the split');
  if (x.pipe.keep !== undefined && !PIPE_KEEPS.includes(x.pipe.keep)) problems.push(`keep is of ${PIPE_KEEPS.join(', ')}`);
  if (problems.length) return problems;
  const own = x.pipe.keep === undefined ? [x.pipe] : PIPE_KEEPS.map(keep => ({ ...x.pipe, keep }));
  for (const k of TUNE_KS) for (const pipe of [...own, ...team?.members.map(m => m.pipe) ?? []]) problems.push(...pipeProblems(d, pipe, { kind: 'stratified', k, seed: x.seed }).map(p => `k = ${k}: ${p}`));
  if (problems.length || !team) return problems;
  try { teamAnswers(d, team.members.map(m => m.pipe), pipeFolds(d, x.pipe, x.k, x.seed), stackFolds(team.inner, x.seed)); } catch (err) { problems.push(`the stack: ${(err as Error).message}`); }
  return problems;
}
function pcaExplorerProblems(x: PcaExplorer, d: MlDataset): string[] {
  const spec = x.pca, problems = [...viewProblems(x.views, PCA_VIEWS), ...pcaProblems(d, spec)];
  if (x.views.includes('direction') !== !!x.pair) problems.push('has a pair exactly when it has the direction view');
  if (x.pair && (x.pair[0] === x.pair[1] || x.pair.some(f => !spec.features.includes(f)))) problems.push('the pair is two different features');
  if (x.color !== undefined) {
    const column = d.columns.find(k => k.id === x.color);
    if (column?.type !== 'category' || (column.values?.length ?? 0) > 3) problems.push('colours the projection by a category column with at most three values');
  }
  if (problems.length) return problems;
  const r = pca(d, spec);
  for (const c of [0, 1]) { const doubt = pcaDoubt(r, c); if (doubt && x.views.some(v => v === 'projection' || v === 'loadings' || v === 'table')) problems.push(`at the start: ${doubt}`); }
  return problems;
}

function featureExplorerProblems(x: FeatureExplorer, base: MlDataset): string[] {
  const problems = [...viewProblems(x.views, FEATURE_VIEWS), ...featureProblems(base, x.features)];
  if (problems.length) return problems;
  const d = derive(base, x.features).dataset, has = (v: FeatureView) => x.views.includes(v), type = (id: string) => d.columns.find(k => k.id === id)?.type;
  if (x.candidates.length < 2 || new Set(x.candidates).size !== x.candidates.length) problems.push('needs at least two distinct candidates');
  for (const id of x.candidates) if (!type(id) || type(id) === 'text' || id === x.features.target) problems.push(`candidate ${id} is not a number or category column other than the target`);
  if (!x.start.length || x.start.some(id => !x.candidates.includes(id)) || new Set(x.start).size !== x.start.length) problems.push('starts with distinct candidates, at least one');
  if (problems.length) return problems;
  const spec: RegressionSpec = { features: x.start, target: x.features.target, split: x.features.split, scale: 'standard', model: { kind: 'ols' } };
  problems.push(...regressionProblems(d, spec).map(p => `at the start: ${p}`));
  if (has('bins') !== !!x.bins) problems.push('has a bins setting exactly when it has the bins view');
  if (x.bins) {
    if (base.columns.find(k => k.id === x.bins!.column)?.type !== 'number' || x.bins.column === x.features.target) problems.push(`the bins view starts with ${x.bins.column}, which is not a number column of the source other than the target`);
    else if (featureProblems(base, { ...x.features, steps: [{ id: '__bins', label: '__bins', kind: 'bins', from: x.bins.column, method: x.bins.method, bins: x.bins.bins }] }).length) problems.push(`${x.bins.column} cannot be cut ${x.bins.method === 'width' ? 'evenly' : 'by quantiles'} into ${x.bins.bins} groups`);
  }
  if (has('encoding') !== !!x.encode) problems.push('has an encoding setting exactly when it has the encoding view');
  if (x.encode) {
    if (base.columns.find(k => k.id === x.encode!.column)?.type !== 'category') problems.push(`the encoding view starts with ${x.encode.column}, which is not a category column of the source`);
    if (!SMOOTHINGS.includes(x.encode.smoothing)) problems.push(`the smoothing is one of ${SMOOTHINGS.join(', ')}`);
  }
  if (has('selection') !== !!x.selection) problems.push('has a lasso α exactly when it has the selection view');
  if (x.selection && !SELECTION_ALPHAS.includes(x.selection.alpha)) problems.push(`the lasso α is one of ${SELECTION_ALPHAS.join(', ')}`);
  if (has('selection') && !((x.features.split.validation ?? 0) > 0)) problems.push('the selection view needs validation rows: forward selection compares on them');
  return problems;
}

/** Every split written in a query or an explorer. */
const splitsIn = (x: unknown): PrepSpec['split'][] => !x || typeof x !== 'object' ? [] : Array.isArray(x) ? x.flatMap(splitsIn)
  : Object.entries(x).flatMap(([k, v]) => k === 'split' && v && typeof v === 'object' && 'seed' in v ? [v as PrepSpec['split']] : splitsIn(v));
/** On a derived table whose steps learned from the training rows, a model must split the rows the same way, or its test rows would be some of those. */
function splitProblems(x: unknown, dataset: string | undefined, c: MlLessonContent): string[] {
  const set = c.derived?.find(k => k.id === dataset)?.features;
  if (!set || set.fitOn !== 'train' || !learns(set)) return [];
  const same = (s: PrepSpec['split']) => s.test === set.split.test && (s.validation ?? 0) === (set.split.validation ?? 0) && s.seed === set.split.seed;
  return splitsIn(x).some(s => !same(s)) ? [`${dataset} learned from its own training rows: split the rows as it does (test ${set.split.test}, validation ${set.split.validation ?? 0}, seed ${set.split.seed})`] : [];
}

function dataExplorerProblems(x: DataExplorer, d: MlDataset): string[] {
  const problems: string[] = [];
  problems.push(...viewProblems(x.views, DATA_VIEWS));
  const count = (type: 'number' | 'category') => d.columns.filter(k => k.type === type).length;
  if (x.views.includes('distribution') && count('number') < 1) problems.push('the distribution view needs a number column');
  if (x.views.includes('groups') && (count('number') < 1 || count('category') < 1)) problems.push('the groups view needs a number column and a category column');
  if (x.views.includes('relation') && count('number') < 2) problems.push('the relation view needs two number columns');
  if (x.views.includes('prep') !== !!x.prep) problems.push('has a preparation exactly when it has the prep view');
  if (x.prep) problems.push(...prepProblems(d, x.prep));
  const { column, x: ax, y, by, color, bins } = x.start ?? {};
  for (const [id, type] of [[column, 'number'], [ax, 'number'], [y, 'number'], [by, 'category'], [color, 'category']] as const) {
    if (id === undefined) continue;
    const found = d.columns.find(k => k.id === id);
    if (found?.type !== type) problems.push(`starts with ${id}, which is not a ${type} column`);
  }
  if (ax !== undefined && ax === y) problems.push('starts with the same column on both axes');
  if (bins !== undefined && (!Number.isInteger(bins) || bins < 1 || bins > MAX_BINS)) problems.push(`starts with ${bins} bins, not 1…${MAX_BINS}`);
  return problems;
}

/** Everything the validator checks in `content.ml`. */
export function mlContentProblems(c: MlLessonContent): string[] {
  const problems: string[] = [], ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  if (!c.explorers.length) problems.push('an ml-explorer lesson needs at least one explorer');
  for (const d of c.datasets) {
    unique(d.id);
    problems.push(...datasetProblems(d).map(p => `dataset ${d.id}: ${p}`));
    // A transfer explorer draws the rows of its new tasks too.
    if (!c.explorers.some(x => x.dataset === d.id || (isTransfer(x) && x.tasks.some(t => t.data === d)))) problems.push(`dataset ${d.id}: no explorer shows it`);
  }
  if (problems.length) return problems;
  for (const x of c.derived ?? []) {
    unique(x.id);
    const base = c.datasets.find(d => d.id === x.from);
    if (!x.title.trim() || !x.note.trim()) problems.push(`derived ${x.id}: needs a title and a note`);
    if (!base) { problems.push(`derived ${x.id}: there is no dataset ${x.from}`); continue; }
    problems.push(...featureProblems(base, x.features).map(p => `derived ${x.id}: ${p}`));
    // A feature explorer of the same source shows how it is made.
    if (!c.explorers.some(e => e.dataset === x.id || (e.type === 'feature' && e.dataset === x.from))) problems.push(`derived ${x.id}: no explorer shows it or its source's features`);
  }
  if (problems.length) return problems;
  for (const x of c.explorers) { unique(x.id); problems.push(...explorerProblems(x, c).map(p => `explorer ${x.id}: ${p}`)); }
  for (const e of c.exercises) { unique(e.id); problems.push(...exerciseProblems(e, c).map(p => `exercise ${e.id}: ${p}`)); }
  return problems;
}

function blankProblems(b: MlBlank, c: MlLessonContent): string[] {
  if (!b.label.trim()) return ['needs a label'];
  const split = splitProblems(b.query, b.query.dataset, c);
  if (split.length) return split;
  let derived: MlValue;
  try { derived = mlQueryValue(b.query, c); } catch (err) { return [(err as Error).message]; }
  if ((typeof b.answer === 'number') !== (derived.type === 'number')) return [`the query gives a ${derived.type}, so the answer is ${derived.type === 'number' ? 'a number' : 'text'}`];
  if (derived.type === 'number') {
    const tolerance = b.tolerance ?? 0;
    if (!(tolerance >= 0) || (!Number.isInteger(derived.value) && !(tolerance > 0))) return ['a non-integer answer needs a tolerance > 0'];
    // Half the tolerance, so a learner who rounds the true value once more still passes.
    if (!(Math.abs((b.answer as number) - derived.value) <= tolerance / 2 + 1e-12)) return [`the answer ${b.answer} does not follow from the data (${derived.value}; it must be within half the tolerance ${tolerance})`];
  } else if (!matchesValue(derived, String(b.answer))) return [`the answer "${b.answer}" does not follow from the data (${derived.type === 'set' ? derived.items.join('、') || '無' : derived.value})`];
  return [];
}

function exerciseProblems(e: MlExercise, c: MlLessonContent): string[] {
  const problems: string[] = [];
  if (!e.title.trim() || !e.statement.trim()) problems.push('needs a title and a statement');
  if (!e.hints.length || e.hints.some(h => !h.trim())) problems.push('needs hints');
  if (!e.explanation.trim()) problems.push('needs an explanation');
  if (!e.mistakes.length) problems.push('needs at least one typical mistake (it shows the check rejects it)');
  const keys = answerKeys(e);
  if (!keys.length || new Set(keys).size !== keys.length || ((e.kind === 'table' || e.kind === 'classify') && keys.some(k => k === 'value' || k === 'choice'))) problems.push('needs distinct blanks or items (not called value or choice)');
  const sound: string[] = [];
  for (const b of blanksOf(e)) sound.push(...blankProblems(b, c).map(p => `blank ${b.id}: ${p}`));
  if (e.kind === 'choice') {
    sound.push(...splitProblems(e.query, e.query.dataset, c));
    try {
      const derived = mlQueryValue(e.query, c);
      if (e.options.length < 2 || new Set(e.options.map(normText)).size !== e.options.length) sound.push('needs at least two distinct options');
      const right = e.options.flatMap((o, i) => matchesValue(derived, o, e.tolerance) ? [i] : []);
      if (right.length !== 1 || right[0] !== e.answer) sound.push(`the data makes ${right.length ? right.map(i => `"${e.options[i]}"`).join(', ') : 'no option'} right, not only "${e.options[e.answer]}"`);
    } catch (err) { sound.push((err as Error).message); }
  }
  if (e.kind === 'classify') {
    if (e.categories.length < 2 || new Set(e.categories).size !== e.categories.length) sound.push('needs at least two distinct categories');
    for (const i of e.items) {
      if (!i.text.trim() || !i.why.trim()) sound.push(`item ${i.id} needs its text and its reason`);
      if (!Number.isInteger(i.answer) || i.answer < 0 || i.answer >= e.categories.length) sound.push(`item ${i.id}: the answer is not one of the categories`);
    }
    if (new Set(e.items.map(i => i.answer)).size < 2) sound.push('the items must not all belong to one category');
  }
  problems.push(...sound);
  if (sound.length) return problems;
  if (!checkMlAnswer(e, referenceAnswer(e)).ok) problems.push('the reference answer fails its own check');
  for (const m of e.mistakes) {
    const unknown = Object.keys(m.answer).filter(k => !keys.includes(k)), missing = keys.filter(k => !m.answer[k]?.trim());
    if (!m.why.trim()) problems.push('a typical mistake needs its reason');
    if (unknown.length) problems.push(`the typical mistake "${m.why}" answers ${unknown.join(', ')}, which the exercise does not ask`);
    // A partly empty answer would fail for being unfinished, which proves nothing about the mistake.
    else if (missing.length) problems.push(`the typical mistake "${m.why}" leaves ${missing.join(', ')} empty`);
    else if (checkMlAnswer(e, m.answer).ok) problems.push(`the typical mistake "${m.why}" passes the check`);
  }
  return problems;
}

/** The parts a preparation makes, for the page. */
export const partsOf = (spec: PrepSpec): Part[] => PARTS.filter(p => p !== 'validation' || (spec.split.validation ?? 0) > 0);
export const labelOf = (d: MlDataset, id: string) => columnOf(d, id).label;
