import { describe, expect } from 'vitest';
import { PYTHON_ENVIRONMENTS } from '@/content/curriculum/python-environments';
import { columnIndex, rowsOf, type MlDataset } from '@/lib/ml/data';
import { fitBayes, readText, wordProbability } from '@/lib/ml/bayes';
import { classifyRow, classOf, confusionAt, decisionAt, fitClassifier, positives, scoreClassifier, type ClassificationSpec } from '@/lib/ml/classification';
import { supportDoubt } from '@/lib/ml/svm';
import { fitRegression, scorePart, targetOf, type RegressionModel, type RegressionSpec } from '@/lib/ml/regression';
import { accuracyByTrees, boostedAt, featuresOf, fitBoosting, fitForest, fitTree, leavesOf, leafOf, scoreTree, votesOf, type BoostSpec, type TreeNode, type TreeSpec } from '@/lib/ml/tree';
import { bestOf, gridOf, nested, search, searchRows, type Space } from '@/lib/ml/tune';
import { bend, boosting, chance, chancePipe, curve, forest, leaf, leaves, lunchShop, members, messages, parcels, rare, rareSpec, renewal, rent, ring, rooms, shopFeatures, shoppers, shopping, shopSplit, signupPipe, signups, spam, svm, tree, walkers, loanPipe, loans } from './support/ml-fixture';
import type { Balance } from '@/lib/ml/balance';
import { crossValidate, foldAucs, foldsOf, learningRows, outOfFold, type CvModel, type FoldSpec } from '@/lib/ml/cv';
import { clusteringDoubt, finalOf, kMeans, silhouettes, spaceOf, type ClusterSpec } from '@/lib/ml/cluster';
import { fitPipe, fitTeam, learn, pipeDoubt, pipeFinal, pipeFolds, pipeParts, pipeScores, teamAnswers, teamDoubt, type PipeSpec } from '@/lib/ml/pipe';
import { dependenceOf, explainRows, permutationImportances, treeImportances, weightsOf } from '@/lib/ml/explain';
import { componentsFor, kept, pca, pcaDoubt, rebuiltUnits, shareDoubt } from '@/lib/ml/pca';
import { aucOf, averagePrecision, curveOf, fBeta, RATES, rankDoubt, rateOf, thresholdDoubt, type Scored } from '@/lib/ml/metrics';
import { agglomerate, cut, dbscan, densityDoubt, hierarchyDoubt, kDistances, LINKAGES, type Linkage } from '@/lib/ml/density';
import { derive, filterRanking, forwardPath, type FeatureStep } from '@/lib/ml/features';
import { activate, forward, scoresLoss, slopeOf, softmax, type NetSpec } from '@/lib/ml/net';
import { batchWalk, walk, type SurfaceSpec } from '@/lib/ml/surface';
import { drawNet, meanGradient, meanLoss, train } from '@/lib/ml/train';
import { interpreter, lockedVersions, OTHER_PROCESSOR, pinnedPython, readLock } from './support/python-environment';
import { runProcess } from './support/run-program';
import { LIBSVM, libsvm, runScience, science } from './support/science-programs';

/*
 * PY1 (docs/curriculum/ML1B_SCIENTIFIC_PYTHON.md): the installed environment is the locked one, and the engines the
 * explorers run agree with scikit-learn. The lessons' programs run in tests/python-programs-N.test.ts. CI's ml-python job
 * installs the environment and names its interpreter. With CI set and no interpreter everything here fails; on a machine
 * without the environment it is skipped (Not Executed).
 */
const python = interpreter('science'), run = runScience;
/** As tests/curriculum-code.test.ts allows its programs: each run starts an interpreter and imports the packages. */
const PROGRAMS_MS = 30_000;

describe('the installed science environment', () => {
  science('is the locked one', () => {
    expect(python, 'LOGIC_ISLAND_SCIENCE_PYTHON').toBeTruthy();
    const said = JSON.parse(runProcess(python!, ['-c', 'import importlib.metadata as m, json, platform; print(json.dumps({"python": platform.python_version(), **{d.metadata["Name"].lower(): d.version for d in m.distributions()}}))']).stdout) as Record<string, string>;
    for (const [name, version] of lockedVersions(readLock('science'))) expect(said[name], name).toBe(version);
    const pinned = pinnedPython('science');
    if (process.env.CI) expect(said.python).toBe(pinned); else expect(said.python.startsWith(`${PYTHON_ENVIRONMENTS.science.python}.`), said.python).toBe(true);
  });
});

// ENG-DL1: the networks, activation functions, losses and descents of the deep-learning explorers against NumPy and SciPy.
describe('the deep-learning engine agrees with NumPy and SciPy', () => {
  const check = (engine: object, lines: string) => expect(run(`import json
import numpy as np
from scipy.special import expit, log_softmax, softmax
from scipy.stats import norm

engine = json.loads('${JSON.stringify(engine)}')
same = lambda ours, theirs: np.testing.assert_allclose(ours, theirs, rtol=1e-12, atol=1e-14)
${lines}
print("agrees")
`)).toBe('agrees\n');
  science('the activation functions and their slopes', () => {
    const z = Array.from({ length: 49 }, (_, i) => -6 + i / 4).filter(v => v !== 0), kinds = ['sigmoid', 'tanh', 'relu', 'gelu'] as const;
    check({ z, ...Object.fromEntries(kinds.map(k => [k, [z.map(v => activate(k, v)), z.map(v => slopeOf(k, v))]])) }, `z = np.array(engine["z"])
p = expit(z)
for name, value, slope in [("sigmoid", p, p * (1 - p)), ("tanh", np.tanh(z), 1 / np.cosh(z) ** 2), ("relu", np.maximum(z, 0), (z > 0) * 1.0), ("gelu", z * norm.cdf(z), norm.cdf(z) + z * norm.pdf(z))]:
    same(engine[name][0], value)
    same(engine[name][1], slope)`);
  }, PROGRAMS_MS);
  science('softmax and cross-entropy, with large scores too', () => {
    const scores = [[2, 1, -1], [0, 0, 0], [-8, 3.5, 9], [700, 710, 690]];
    check({ scores, shares: scores.map(softmax), losses: scores.map(s => s.map((_, k) => scoresLoss(s, k))) }, `for scores, shares, losses in zip(engine["scores"], engine["shares"], engine["losses"]):
    same(shares, softmax(scores))
    same(losses, -log_softmax(scores))`);
  }, PROGRAMS_MS);
  science('a forward pass', () => {
    const net: NetSpec = { inputs: ['x', 'y'], softmax: true, layers: [{ weights: [[0.5, -1], [2, 0.25], [-1, 1]], bias: [0.5, -1, 0], activation: 'tanh' }, { weights: [[1, 0, -2], [0.5, 1.5, 1]], bias: [0.25, -0.5], activation: 'identity' }] };
    const at = [[2, 1], [-1.5, 0.25], [0, 0]];
    check({ layers: net.layers, at, outputs: at.map(x => forward(net, x).output) }, `first, last = engine["layers"]
hidden = np.tanh(np.array(engine["at"]) @ np.array(first["weights"]).T + first["bias"])
same(engine["outputs"], softmax(hidden @ np.array(last["weights"]).T + last["bias"], axis=1))`);
  }, PROGRAMS_MS);
  science('backpropagation through every activation, with both losses', () => {
    const net = (activation: 'sigmoid' | 'tanh' | 'relu', last: 'identity' | 'sigmoid'): NetSpec => ({ inputs: ['x', 'y'], layers: [{ weights: [[0.5, -1], [2, 0.25], [-1, 1]], bias: [0.5, -1, 0.25], activation }, { weights: [[1, 0.5, -2], [0.5, 1.5, 1]], bias: [0.25, -0.5], activation }, { weights: [[1.5, -0.75]], bias: [0.125], activation: last }] });
    const rows = [[2, 1, 1], [-1.5, 0.25, 0], [0.5, -2, 1], [1, 3, 0]].map(([x, y, t]) => ({ x: [x, y], t: [t] }));
    const runs = (['sigmoid', 'tanh', 'relu'] as const).flatMap(a => ([['identity', 'squared'], ['sigmoid', 'entropy']] as const).map(([last, loss]) => ({ a, loss, layers: net(a, last).layers, value: meanLoss(net(a, last), rows, loss), ...meanGradient(net(a, last), rows, loss) })));
    check({ rows, runs }, `X, t = np.array([r["x"] for r in engine["rows"]], float), np.array([r["t"] for r in engine["rows"]], float)
shape = {"sigmoid": (expit, lambda z: expit(z) * expit(-z)), "tanh": (np.tanh, lambda z: 1 / np.cosh(z) ** 2), "relu": (lambda z: np.maximum(z, 0), lambda z: (z > 0) * 1.0)}
for run in engine["runs"]:
    f, slope = shape[run["a"]]
    W, b = [np.array(l["weights"], float).T for l in run["layers"]], [np.array(l["bias"], float) for l in run["layers"]]
    kept, sums = [X], []
    for i in range(3):
        sums.append(kept[-1] @ W[i] + b[i])
        kept.append(f(sums[-1]) if i < 2 else sums[-1])
    z = sums[-1]
    squared = run["loss"] == "squared"
    same(run["value"], ((z - t) ** 2).mean() if squared else (np.logaddexp(0, z) - t * z).mean())
    d = (2 * (z - t) if squared else expit(z) - t) / len(X)
    for i in (2, 1, 0):
        np.testing.assert_allclose(run["weights"][i], (kept[i].T @ d).T, rtol=1e-10, atol=1e-13)
        np.testing.assert_allclose(run["bias"][i], d.sum(axis=0), rtol=1e-10, atol=1e-13)
        if i:
            d = (d @ W[i].T) * slope(sums[i - 1])`);
  }, PROGRAMS_MS);
  science('training on the whole batch, with and without clipping', () => {
    // Every pass sees all the rows, so their order does not matter; the rounding of 60 passes may, a little.
    const xor = [[0, 0], [0, 1], [1, 0], [1, 1]].map(x => ({ x, t: [x[0] ^ x[1]] })), start = drawNet({ inputs: ['a', 'b'], hidden: [4], activation: 'tanh', outputs: 1, loss: 'entropy' }, 'xavier', 3);
    const runs = [undefined, 0.05].map(clip => { const t = train(start, xor, 'entropy', { rate: 0.5, batch: 4, epochs: 60, seed: 3, ...clip ? { clip } : {} }); return { clip: clip ?? null, losses: t.losses, layers: t.net.layers }; });
    expect(runs[0].losses).not.toEqual(runs[1].losses);
    check({ start: start.layers, runs }, `X, t = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], float), np.array([[0], [1], [1], [0]], float)
near = lambda ours, theirs: np.testing.assert_allclose(ours, theirs, rtol=1e-9, atol=1e-11)
for run in engine["runs"]:
    W1, W2 = [np.array(l["weights"], float).T for l in engine["start"]]
    b1, b2 = [np.array(l["bias"], float) for l in engine["start"]]
    for step, loss in enumerate(run["losses"]):
        h = np.tanh(X @ W1 + b1)
        z = h @ W2 + b2
        near(loss, (np.logaddexp(0, z) - t * z).mean())
        if step == len(run["losses"]) - 1:
            break
        d2 = (expit(z) - t) / 4
        d1 = (d2 @ W2.T) * (1 - h ** 2)
        grads = [X.T @ d1, d1.sum(axis=0), h.T @ d2, d2.sum(axis=0)]
        length = np.sqrt(sum((g ** 2).sum() for g in grads))
        shrink = min(1, run["clip"] / length) if run["clip"] else 1
        W1, b1, W2, b2 = [v - 0.5 * shrink * g for v, g in zip([W1, b1, W2, b2], grads)]
    for (W, b), layer in zip([(W1, b1), (W2, b2)], run["layers"]):
        near(layer["weights"], W.T)
        near(layer["bias"], b)
assert len(engine["runs"][0]["losses"]) == 61`);
  }, PROGRAMS_MS);
  science('a descent on a surface, and a line fitted on every row at once', () => {
    const valley: SurfaceSpec = { axes: [{ name: 'a', min: -6, max: 6 }, { name: 'b', min: -3, max: 3 }], terms: [{ c: 0.5, i: 2 }, { c: 5, i: 0, j: 2 }] };
    const xs = Array.from({ length: 20 }, (_, i) => i / 10), ys = xs.map((x, i) => 3 - 2 * x + (i % 3) / 4);
    const path = walk(valley, [5, 2], 0.15, 30), line = batchWalk(xs, ys, { rate: 0.2, batch: 20, epochs: 40, seed: 1 });
    check({ path: path.map(p => [...p.at, p.loss]), xs, ys, line: line.map(p => [p.slope, p.intercept, p.loss]) }, `at = np.array([5.0, 2.0])
for a, b, loss in engine["path"]:
    same([a, b, loss], [*at, at[0] ** 2 / 2 + 5 * at[1] ** 2])
    at = at - 0.15 * at * [1, 10]
X, y, w = np.column_stack([engine["xs"], np.ones(20)]), np.array(engine["ys"]), np.zeros(2)
for slope, intercept, loss in engine["line"]:
    same([slope, intercept, loss], [*w, np.mean((X @ w - y) ** 2)])
    w = w - 0.2 * 2 / 20 * X.T @ (X @ w - y)`);
  }, PROGRAMS_MS);
});

// ENG-ML2a: what the regression explorers compute in the browser is what scikit-learn computes from the same rows.
const FOR_PYTHON = (m: RegressionModel) => m.kind === 'ols' ? 'LinearRegression()' : m.kind === 'ridge' ? `Ridge(alpha=${m.alpha})`
  : `${m.kind === 'lasso' ? 'Lasso(' : `ElasticNet(l1_ratio=${m.l1Ratio}, `}alpha=${m.alpha}, max_iter=200000, tol=1e-10)`;
describe('the regression engine agrees with scikit-learn', () => {
  const numeric: Partial<RegressionSpec> = { features: ['area', 'age', 'lamps'] };
  const cases: [string, ReturnType<typeof rooms>, RegressionSpec][] = [
    ['least squares', rooms(), rent(numeric)],
    ['ridge, unscaled', rooms(), rent({ ...numeric, model: { kind: 'ridge', alpha: 100 } })],
    ['ridge, scaled', rooms(), rent({ ...numeric, scale: 'standard', model: { kind: 'ridge', alpha: 10 } })],
    ['lasso', rooms(), rent({ ...numeric, scale: 'standard', model: { kind: 'lasso', alpha: 300 } })],
    ['elastic net', rooms(), rent({ ...numeric, scale: 'standard', model: { kind: 'elastic-net', alpha: 30, l1Ratio: 0.5 } })],
    ['a cubic', curve(), bend()],
    ['a polynomial of degree 9', curve(), bend({ degree: 9 })],
    ['a ridge polynomial', curve(), bend({ degree: 8, scale: 'standard', model: { kind: 'ridge', alpha: 0.1 } })],
  ];
  science.each(cases)('%s', (_, d, spec) => {
    const fit = fitRegression(d, spec), at = spec.features.map(f => d.columns.findIndex(c => c.id === f));
    const part = (p: 'train' | 'test') => [fit.split[p].map(r => at.map(i => rowsOf(d)[r][i])), fit.split[p].map(r => targetOf(d, spec, r))];
    const engine = { train: part('train'), test: part('test'), weights: fit.weights, intercept: fit.intercept, scores: (['train', 'test'] as const).map(p => { const { mse, r2 } = scorePart(d, fit, p); return [mse, r2]; }) };
    expect(run(`import json
import numpy as np
from sklearn.linear_model import ElasticNet, Lasso, LinearRegression, Ridge
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

engine = json.loads('${JSON.stringify(engine)}')
(X, y), (X_test, y_test) = [(np.array(a, dtype=float), np.array(b)) for a, b in (engine["train"], engine["test"])]
model = make_pipeline(PolynomialFeatures(${spec.degree ?? 1}, include_bias=False), ${spec.scale === 'standard' ? 'StandardScaler(), ' : ''}${FOR_PYTHON(spec.model)}).fit(X, y)
last = model[-1]
np.testing.assert_allclose(engine["weights"], last.coef_, rtol=1e-5, atol=1e-6)
np.testing.assert_allclose(engine["intercept"], last.intercept_, rtol=1e-5)
for (mse, r2), A, b in zip(engine["scores"], (X, X_test), (y, y_test)):
    np.testing.assert_allclose([mse, r2], [mean_squared_error(b, model.predict(A)), r2_score(b, model.predict(A))], rtol=1e-6)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML3a: likewise for the classifiers. The k are odd with two classes, and the fixture's votes do not tie with three.
describe('the classifiers agree with scikit-learn', () => {
  const cases: [string, ReturnType<typeof leaves>, ClassificationSpec][] = [
    ['k-NN, three classes', leaves(), leaf({ model: { kind: 'knn', k: 1, metric: 'euclidean' } })],
    ['k-NN, unscaled', members(), renewal({ scale: 'none', model: { kind: 'knn', k: 7, metric: 'euclidean' } })],
    ['k-NN, city-block distance', members(), renewal({ model: { kind: 'knn', k: 5, metric: 'manhattan' } })],
    ['logistic regression', members(), renewal()],
    ['logistic regression, a strong penalty', members(), renewal({ model: { kind: 'logistic', c: 0.01 } })],
    ['logistic regression, a weak penalty', members(), renewal({ model: { kind: 'logistic', c: 1000 } })],
    ['softmax', leaves(), leaf({ model: { kind: 'logistic', c: 1 } })],
    ['softmax, a weak penalty', leaves(), leaf({ model: { kind: 'logistic', c: 100 } })],
  ];
  science.each(cases)('%s', (_, d, spec) => {
    const clf = fitClassifier(d, spec), at = spec.features.map(f => d.columns.findIndex(c => c.id === f)), m = spec.model;
    const part = (p: 'train' | 'test') => [clf.split[p].map(r => at.map(i => rowsOf(d)[r][i])), clf.split[p].map(r => classOf(d, spec, r))];
    const two = clf.classes.length === 2, linear = two ? clf.linear?.slice(1) : clf.linear;
    const engine = { train: part('train'), test: part('test'), chances: clf.split.test.map(r => classifyRow(d, clf, r).probabilities), linear: linear?.map(l => [...l.weights, l.bias]),
      loss: scoreClassifier(d, clf, 'test').loss, accuracy: scoreClassifier(d, clf, 'test').accuracy };
    expect(run(`import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

engine = json.loads('${JSON.stringify(engine)}')
(X, y), (X_test, y_test) = [(np.array(a, dtype=float), np.array(b)) for a, b in (engine["train"], engine["test"])]
model = make_pipeline(${spec.scale === 'standard' ? 'StandardScaler(), ' : ''}${m.kind === 'knn' ? `KNeighborsClassifier(${m.k}, metric="${m.metric}")` : `LogisticRegression(C=${m.c}, tol=1e-10, max_iter=10000)`}).fit(X, y)
np.testing.assert_allclose(engine["chances"], model.predict_proba(X_test), atol=1e-6)
assert engine["accuracy"] == model.score(X_test, y_test)
${m.kind === 'logistic' ? `last = model[-1]
np.testing.assert_allclose(engine["linear"], np.column_stack([last.coef_, last.intercept_]), rtol=1e-4, atol=1e-5)
np.testing.assert_allclose(engine["loss"], log_loss(y_test, model.predict_proba(X_test)), rtol=1e-6)
` : ''}print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science.each([0.1, 1, 2])('naive Bayes, smoothing %s', smoothing => {
    const d = messages(), b = fitBayes(d, spam({ smoothing })), texts = (p: 'train' | 'test') => [...b.split[p]].sort((x, y) => x - y).map(r => rowsOf(d)[r]);
    const said = [...texts('test').map(r => r[0] as string), '免費 明天 免費 外星人'], words = [...b.vocabulary].sort();
    const engine = { train: texts('train'), said, words, shares: b.classes.map((_, k) => words.map(w => wordProbability(b, w, k))), chances: said.map(t => readText(b, t).posterior), classes: b.classes };
    expect(run(`import json
import numpy as np
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB

engine = json.loads('${JSON.stringify(engine)}')
texts, y = zip(*engine["train"])
counter = CountVectorizer(tokenizer=str.split, token_pattern=None)
model = MultinomialNB(alpha=${smoothing}).fit(counter.fit_transform(texts), y)
order = [list(model.classes_).index(c) for c in engine["classes"]]
assert sorted(counter.vocabulary_) == sorted(engine["words"])
columns = [counter.vocabulary_[w] for w in engine["words"]]
np.testing.assert_allclose(engine["shares"], np.exp(model.feature_log_prob_)[order][:, columns], rtol=1e-9)
np.testing.assert_allclose(engine["chances"], model.predict_proba(counter.transform(engine["said"]))[:, order], rtol=1e-9)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML6a: the feature steps and the ways to choose features, against pandas and scikit-learn.
describe('the feature steps agree with pandas and scikit-learn', () => {
  const d = lunchShop(), column = (m: ReturnType<typeof derive>, id: string) => rowsOf(m.dataset).map(r => r[m.dataset.columns.findIndex(c => c.id === id)]);
  science.each([['width', 3], ['width', 7], ['quantile', 4], ['quantile', 6]] as const)('bins: %s, %i groups (KBinsDiscretizer)', (method, bins) => {
    const m = derive(d, shopFeatures({ steps: [{ id: 'b', label: 'b', kind: 'bins', from: 'temp', method, bins }] })), l = m.learned[0];
    const engine = { train: m.split.train.map(r => rowsOf(d)[r][2]), all: rowsOf(d).map(r => r[2]), edges: l.kind === 'bins' ? l.edges : [], groups: column(m, 'b').map(g => Number(/\d+/.exec(g as string)![0]) - 1) };
    expect(run(`import json
import numpy as np
from sklearn.preprocessing import KBinsDiscretizer

engine = json.loads('${JSON.stringify(engine)}')
k = KBinsDiscretizer(n_bins=${bins}, encode="ordinal", strategy="${method === 'width' ? 'uniform' : 'quantile'}"${method === 'quantile' ? ', quantile_method="linear"' : ''}).fit(np.array(engine["train"])[:, None])
np.testing.assert_allclose(engine["edges"], k.bin_edges_[0], rtol=1e-12)
assert engine["groups"] == k.transform(np.array(engine["all"])[:, None]).ravel().astype(int).tolist()
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science.each([0, 1, 5, 20])('target encoding, smoothing %i (TargetEncoder fitted on the training rows)', smoothing => {
    const m = derive(d, shopFeatures({ steps: [{ id: 'e', label: 'e', kind: 'target', from: 'code', smoothing }] }));
    const engine = { codes: m.split.train.map(r => rowsOf(d)[r][4]), y: m.split.train.map(r => rowsOf(d)[r][5]), all: rowsOf(d).map(r => r[4]), encoded: column(m, 'e') };
    expect(run(`import json
import numpy as np
from sklearn.preprocessing import TargetEncoder

engine = json.loads('${JSON.stringify(engine)}')
enc = TargetEncoder(smooth=${smoothing}, target_type="continuous").fit(np.array(engine["codes"])[:, None], np.array(engine["y"], dtype=float))
np.testing.assert_allclose(engine["encoded"], enc.transform(np.array(engine["all"])[:, None]).ravel(), rtol=1e-12)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science('weekdays, weekends, months and words (pandas)', () => {
    const steps: FeatureStep[] = [{ id: 'wd', label: 'wd', kind: 'date', from: 'date', part: 'weekday' }, { id: 'we', label: 'we', kind: 'date', from: 'date', part: 'weekend' },
      { id: 'mo', label: 'mo', kind: 'date', from: 'date', part: 'month' }, { id: 'n', label: 'n', kind: 'words', from: 'memo' }];
    const m = derive(d, shopFeatures({ steps })), names = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
    const engine = { dates: rowsOf(d).map(r => r[0]), memos: rowsOf(d).map(r => r[1]), weekday: column(m, 'wd').map(v => names.indexOf(v as string)), weekend: column(m, 'we').map(v => v === '週末'), month: column(m, 'mo'), words: column(m, 'n') };
    expect(run(`import json
import pandas as pd

engine = json.loads('${JSON.stringify(engine)}')
days = pd.to_datetime(pd.Series(engine["dates"]), format="%Y-%m-%d")
assert days.dt.day_of_week.tolist() == engine["weekday"]
assert (days.dt.day_of_week >= 5).tolist() == engine["weekend"]
assert days.dt.month.tolist() == engine["month"]
assert pd.Series(engine["memos"]).str.split().str.len().tolist() == engine["words"]
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  const candidates = ['temp', 'warm', 'store', 'month', 'words'];
  science('the filter method ranks as f_regression does', () => {
    const m = derive(d, shopFeatures()), at = candidates.map(c => m.dataset.columns.findIndex(k => k.id === c));
    const ranked = filterRanking(m.dataset, candidates, 'sold', m.split);
    const engine = { X: m.split.train.map(r => at.map(i => rowsOf(m.dataset)[r][i])), y: m.split.train.map(r => rowsOf(m.dataset)[r][5]), order: ranked.map(x => candidates.indexOf(x.column)), r: candidates.map(c => ranked.find(x => x.column === c)!.r) };
    expect(run(`import json
import numpy as np
from sklearn.feature_selection import f_regression, r_regression

engine = json.loads('${JSON.stringify(engine)}')
X, y = np.array(engine["X"], dtype=float), np.array(engine["y"], dtype=float)
np.testing.assert_allclose(engine["r"], r_regression(X, y), rtol=1e-10)
F, _ = f_regression(X, y)
assert np.argsort(-F, kind="stable").tolist() == engine["order"], (np.argsort(-F, kind="stable").tolist(), engine["order"])
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science('forward selection and lasso (LinearRegression, Lasso)', () => {
    const m = derive(d, shopFeatures()), at = candidates.map(c => m.dataset.columns.findIndex(k => k.id === c));
    const spec = { features: candidates, target: 'sold', split: shopSplit, scale: 'standard' as const, model: { kind: 'ols' as const } };
    const path = forwardPath(m.dataset, spec), lasso = [0.3, 1, 3].map(alpha => fitRegression(m.dataset, { ...spec, model: { kind: 'lasso', alpha } }).weights);
    const part = (p: 'train' | 'validation') => [m.split[p].map(r => at.map(i => rowsOf(m.dataset)[r][i])), m.split[p].map(r => rowsOf(m.dataset)[r][5])];
    const engine = { train: part('train'), validation: part('validation'), added: path.slice(1).map(s => candidates.indexOf(s.added!)), errors: path.map(s => s.error), lasso };
    expect(run(`import json
import numpy as np
from sklearn.linear_model import Lasso, LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

engine = json.loads('${JSON.stringify(engine)}')
(X, y), (X_val, y_val) = [(np.array(a, dtype=float), np.array(b, dtype=float)) for a, b in (engine["train"], engine["validation"])]
rmse = lambda said: float(np.sqrt(np.mean((y_val - said) ** 2)))
chosen, errors = [], [rmse(np.full(len(y_val), y.mean()))]
while len(chosen) < X.shape[1]:
    tried = [(rmse(make_pipeline(StandardScaler(), LinearRegression()).fit(X[:, chosen + [j]], y).predict(X_val[:, chosen + [j]])), j) for j in range(X.shape[1]) if j not in chosen]
    error, j = min(tried)
    chosen.append(j)
    errors.append(error)
assert chosen == engine["added"], (chosen, engine["added"])
np.testing.assert_allclose(engine["errors"], errors, rtol=1e-9)
for alpha, weights in zip([0.3, 1, 3], engine["lasso"]):
    coef = make_pipeline(StandardScaler(), Lasso(alpha=alpha, max_iter=200000, tol=1e-10)).fit(X, y)[-1].coef_
    np.testing.assert_allclose(weights, coef, rtol=1e-5, atol=1e-6)
    assert [w == 0 for w in weights] == [c == 0 for c in coef], (alpha, weights, coef.tolist())
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML5a: the support vector machine. Every kernel and C range of the spec, and a ring only a curved kernel separates.
describe('the support vector machine agrees with scikit-learn', () => {
  const linear = { type: 'linear' as const };
  const cases: [string, ReturnType<typeof members>, ClassificationSpec][] = [
    ...[0.01, 0.1, 1, 10, 100].map(c => [`linear, C = ${c}`, members(), svm({ model: { kind: 'svm', c, kernel: linear } })] as [string, ReturnType<typeof members>, ClassificationSpec]),
    ['linear, unscaled', members(), svm({ scale: 'none', features: ['visits'], model: { kind: 'svm', c: 1, kernel: linear } })],
    ...([[2, 0.1], [2, 10], [3, 1], [3, 10]] as const).map(([degree, c]) => [`poly ${degree}, C = ${c}`, ring(), svm({ features: ['x', 'y'], target: 'inside', model: { kind: 'svm', c, kernel: { type: 'poly', degree } } })] as [string, ReturnType<typeof members>, ClassificationSpec]),
    ...([[0.1, 1], [1, 0.01], [1, 10], [5, 100], [10, 1]] as const).map(([gamma, c]) => [`rbf γ = ${gamma}, C = ${c}`, ring(), svm({ features: ['x', 'y'], target: 'inside', model: { kind: 'svm', c, kernel: { type: 'rbf', gamma } } })] as [string, ReturnType<typeof members>, ClassificationSpec]),
  ];
  science.each(cases)('%s', (_, d, spec) => {
    const clf = fitClassifier(d, spec), at = spec.features.map(f => d.columns.findIndex(c => c.id === f)), m = spec.model as Extract<ClassificationSpec['model'], { kind: 'svm' }>;
    const part = (p: 'train' | 'test') => [clf.split[p].map(r => at.map(i => rowsOf(d)[r][i])), clf.split[p].map(r => classOf(d, spec, r))];
    const X = clf.train.map(t => t.x), signs = clf.svm!.signs, s = clf.svm!.solution, rows = [...clf.split.train].sort((a, b) => a - b);
    const sure = !supportDoubt(X, signs, s, m.kernel, m.c);
    const engine = { train: [rows.map(r => at.map(i => rowsOf(d)[r][i])), rows.map(r => classOf(d, spec, r))], test: part('test'),
      f: clf.split.test.map(r => decisionAt(clf, at.map(i => rowsOf(d)[r][i] as number))), support: sure ? s.support : null, accuracy: scoreClassifier(d, clf, 'test').accuracy };
    const k = m.kernel, kernel = k.type === 'linear' ? `kernel="linear"` : k.type === 'poly' ? `kernel="poly", degree=${k.degree}, gamma=1, coef0=1` : `kernel="rbf", gamma=${k.gamma}`;
    expect(run(`import json
import numpy as np
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

engine = json.loads('${JSON.stringify(engine)}')
(X, y), (X_test, y_test) = [(np.array(a, dtype=float), np.array(b)) for a, b in (engine["train"], engine["test"])]
model = make_pipeline(${spec.scale === 'standard' ? 'StandardScaler(), ' : ''}SVC(C=${m.c}, ${kernel}, tol=1e-8)).fit(X, y)
np.testing.assert_allclose(engine["f"], model.decision_function(X_test), atol=5e-3)
assert engine["accuracy"] == model.score(X_test, y_test)
if engine["support"] is not None:
    assert engine["support"] == sorted(model[-1].support_.tolist()), (engine["support"], sorted(model[-1].support_.tolist()))
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML4a: likewise for the trees. Where two features split equally well scikit-learn draws lots, so these are shallow.
// ENG-ML7a: k-means round by round from the same start, the inertia, the rounds and every point's silhouette.
describe('k-means agrees with scikit-learn', () => {
  const d = shoppers();
  const cases: [string, ClusterSpec][] = [
    ['rows, standardized', shopping()], ['rows, unscaled', shopping({ scale: 'none' })], ['rows 5, 9, 1, 40', shopping({ k: 4, init: { rows: [5, 9, 1, 40] } })],
    ['k-means++ seed 2, k 2', shopping({ k: 2, init: { plus: 2 } })], ['k-means++ seed 4, k 6, five restarts', shopping({ k: 6, init: { plus: 4 }, restarts: 5 })],
  ];
  science.each(cases)('%s (KMeans with init= the start, silhouette_samples)', (_, spec) => {
    const c = kMeans(d, spec), last = finalOf(c.run);
    // Labels and rounds are compared exactly only because no point is within 1e-9 of two centers in any round.
    expect(clusteringDoubt(c)).toBeUndefined();
    const engine = { points: c.space.points, start: c.run.start, labels: last.assign, centers: last.centers, inertia: last.updated, rounds: c.run.rounds.length, silhouettes: silhouettes(c.space.points, last.assign, c.k) };
    expect(run(`import json
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_samples

engine = json.loads('${JSON.stringify(engine)}')
X = np.array(engine["points"])
km = KMeans(n_clusters=${c.k}, init=np.array(engine["start"]), n_init=1, algorithm="lloyd", tol=0).fit(X)
assert km.labels_.tolist() == engine["labels"] and km.n_iter_ == engine["rounds"]
np.testing.assert_allclose(km.cluster_centers_, engine["centers"], rtol=1e-12, atol=1e-12)
np.testing.assert_allclose(km.inertia_, engine["inertia"], rtol=1e-12)
np.testing.assert_allclose(silhouette_samples(X, km.labels_), engine["silhouettes"], rtol=1e-12, atol=1e-12)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science('standardizing: StandardScaler', () => {
    const c = kMeans(d, shopping());
    expect(run(`import json
import numpy as np
from sklearn.preprocessing import StandardScaler

engine = json.loads('${JSON.stringify({ rows: rowsOf(d).map(r => [r[1], r[2]]), points: c.space.points })}')
np.testing.assert_allclose(StandardScaler().fit_transform(np.array(engine["rows"], dtype=float)), engine["points"], rtol=1e-12, atol=1e-12)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML7b: every merge height and the cut into 2…6 clusters of the four linkages; DBSCAN's labels and core points; the
// k-distances. Partitions are compared exactly only because no merge ties within 1e-9 and no pair of points is within
// 1e-9 of eps (hierarchyDoubt, densityDoubt).
describe('agglomerative clustering and DBSCAN agree with scikit-learn', () => {
  const d = walkers();
  const cases: [string, Linkage, 'none' | 'standard'][] = [...LINKAGES.map(l => [`${l}, standardized`, l, 'standard'] as [string, Linkage, 'standard']), ['single, unscaled', 'single', 'none'], ['average, unscaled', 'average', 'none']];
  science.each(cases)('%s (AgglomerativeClustering)', (_, linkage, scale) => {
    const h = agglomerate(spaceOf(d, { features: ['x', 'y'], scale }), linkage), ks = [2, 3, 4, 5, 6];
    for (const k of ks) expect(hierarchyDoubt(h, k), `k ${k}`).toBeUndefined();
    const engine = { points: h.space.points, heights: h.merges.map(m => m.height), cuts: ks.map(k => cut(h, k)) };
    expect(run(`import json
import numpy as np
from sklearn.cluster import AgglomerativeClustering

engine = json.loads('${JSON.stringify(engine)}')
X = np.array(engine["points"])
tree = AgglomerativeClustering(n_clusters=None, distance_threshold=0, linkage="${linkage}", compute_full_tree=True, compute_distances=True).fit(X)
np.testing.assert_allclose(np.sort(tree.distances_), engine["heights"], rtol=1e-10, atol=1e-12)
for k, labels in zip(range(2, 7), engine["cuts"]):
    theirs = AgglomerativeClustering(n_clusters=k, linkage="${linkage}").fit_predict(X).tolist()
    assert len(set(zip(theirs, labels))) == len(set(theirs)) == len(set(labels)) == k, k
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  const densities: [number, number, 'none' | 'standard'][] = [[0.15, 3, 'standard'], [0.25, 5, 'standard'], [0.6, 4, 'none'], [1.1, 6, 'none']];
  science.each(densities)('DBSCAN eps %s, min_samples %s, %s (labels, core points, k-distances)', (eps, minSamples, scale) => {
    const space = spaceOf(d, { features: ['x', 'y'], scale });
    expect(densityDoubt(space, eps)).toBeUndefined();
    const r = dbscan(space, eps, minSamples);
    expect(r.clusters).toBeGreaterThan(0);
    const engine = { points: space.points, labels: r.labels, core: r.kinds.flatMap((k, i) => k === 'core' ? [i] : []), kd: kDistances(space, minSamples) };
    expect(run(`import json
import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.neighbors import NearestNeighbors

engine = json.loads('${JSON.stringify(engine)}')
X = np.array(engine["points"])
model = DBSCAN(eps=${eps}, min_samples=${minSamples}).fit(X)
assert model.labels_.tolist() == engine["labels"] and model.core_sample_indices_.tolist() == engine["core"]
np.testing.assert_allclose(NearestNeighbors(n_neighbors=${minSamples}).fit(X).kneighbors(X)[0][:, -1], engine["kd"], rtol=1e-12, atol=1e-12)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML8a: the rates, every point of both curves, the two areas and Fβ, for a trained model's probabilities and for tied ones.
describe('the metrics agree with scikit-learn', () => {
  const d = members(), part = (p: 'train' | 'test') => positives(d, fitClassifier(d, renewal()), p);
  const cases: [string, Scored[]][] = [['a trained model, its test rows', part('test')], ['a trained model, its training rows', part('train')],
    ['tied probabilities', part('train').map(x => ({ y: x.y, p: Math.round(x.p * 5) / 5 }))]];
  science.each(cases)('%s', (_, list) => {
    expect(rankDoubt(list)).toBeUndefined();
    const threshold = 0.55, c = confusionAt(list, threshold), points = curveOf(list);
    expect(thresholdDoubt(list, threshold)).toBeUndefined();
    const engine = { y: list.map(x => x.y), p: list.map(x => x.p), c, rates: Object.fromEntries(RATES.map(r => [r, rateOf(c, r)])), f2: fBeta(c, 2), auc: aucOf(list), ap: averagePrecision(list),
      roc: points.map(q => [rateOf(q, 'fpr'), rateOf(q, 'recall')]), pr: points.slice(1).map(q => [rateOf(q, 'precision'), rateOf(q, 'recall')]) };
    expect(run(`import json
import numpy as np
from sklearn import metrics

engine = json.loads('${JSON.stringify(engine)}')
y, p = np.array(engine["y"]), np.array(engine["p"])
said = (p >= ${threshold}).astype(int)
c = engine["c"]
assert metrics.confusion_matrix(y, said).ravel().tolist() == [c["tn"], c["fp"], c["fn"], c["tp"]]
close = lambda a, b: np.testing.assert_allclose(a, b, rtol=1e-12, atol=1e-12)
rates = engine["rates"]
close(metrics.accuracy_score(y, said), rates["accuracy"])
close(metrics.precision_score(y, said), rates["precision"])
close(metrics.recall_score(y, said), rates["recall"])
close(metrics.recall_score(y, said, pos_label=0), rates["specificity"])
close(metrics.f1_score(y, said), rates["f1"])
close(metrics.fbeta_score(y, said, beta=2), engine["f2"])
close(metrics.roc_auc_score(y, p), engine["auc"])
close(metrics.average_precision_score(y, p), engine["ap"])
fpr, tpr, _ = metrics.roc_curve(y, p, drop_intermediate=False)
close(np.column_stack([fpr, tpr]), engine["roc"])
precision, recall, _ = metrics.precision_recall_curve(y, p)      # from everything to nothing, with (1, 0) added at the end
close(np.column_stack([precision, recall])[:-1][::-1], engine["pr"])
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML8b: the four cuts without a shuffle are scikit-learn's, fold by fold; with our own shuffle its cross_val_score gets our
// folds and gives our scores (scaling learned inside each fold, by a pipeline).
describe('cross-validation agrees with scikit-learn', () => {
  const classes = (n: number) => Array.from({ length: n }, (_, i) => i % 7 === 3 || i % 11 === 5 ? 1 : 0);
  const cuts: [string, number, FoldSpec, string][] = [
    ['KFold', 23, { kind: 'kfold', k: 5 }, 'KFold(5)'], ['StratifiedKFold', 43, { kind: 'stratified', k: 4 }, 'StratifiedKFold(4)'],
    ['LeaveOneOut', 9, { kind: 'loo' }, 'LeaveOneOut()'], ['TimeSeriesSplit', 26, { kind: 'time', k: 5 }, 'TimeSeriesSplit(5)'],
  ];
  science.each(cuts)('%s', (_, n, spec, theirs) => {
    const y = classes(n), folds = foldsOf(y.map((_, i) => i), spec, r => y[r]).map(f => [f.train, f.test]);
    expect(run(`import json
import numpy as np
from sklearn.model_selection import KFold, LeaveOneOut, StratifiedKFold, TimeSeriesSplit

y = np.array(${JSON.stringify(y)})
ours = json.loads('${JSON.stringify(folds)}')
assert [[a.tolist(), b.tolist()] for a, b in ${theirs}.split(y.reshape(-1, 1), y)] == ours
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science('the scores of every fold, of a classifier and a regression', () => {
    const d = members(), clf: CvModel = { type: 'classification', spec: renewal() }, h = rooms(), reg: CvModel = { type: 'regression', spec: rent({ features: ['area', 'age', 'lamps'], scale: 'standard', model: { kind: 'ridge', alpha: 10 } }) };
    const rows = learningRows(d, clf), folds = foldsOf(rows, { kind: 'stratified', k: 5, seed: 3 }, r => classOf(d, renewal(), r)), space = learningRows(h, reg), blocks = foldsOf(space, { kind: 'kfold', k: 6, seed: 3 });
    const at = (list: number[], f: { train: number[]; test: number[] }[]) => f.map(x => [x.train.map(r => list.indexOf(r)), x.test.map(r => list.indexOf(r))]);
    const cells = (data: ReturnType<typeof rooms>, columns: string[], list: number[]) => list.map(r => columns.map(c => rowsOf(data)[r][data.columns.findIndex(x => x.id === c)]));
    const sent = { X: cells(d, ['visits', 'spent'], rows), y: rows.map(r => classOf(d, renewal(), r)), folds: at(rows, folds), acc: crossValidate(d, clf, folds, 'accuracy'), f1: crossValidate(d, clf, folds, 'f1'),
      A: cells(h, ['area', 'age', 'lamps'], space), b: space.map(r => targetOf(h, reg.spec as RegressionSpec, r)), blocks: at(space, blocks), rmse: crossValidate(h, reg, blocks, 'rmse'), r2: crossValidate(h, reg, blocks, 'r2') };
    expect(run(`import json
import numpy as np
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

e = json.loads('${JSON.stringify(sent)}')
def check(model, X, y, folds, name, scoring, sign=1):
    got = sign * cross_val_score(model, np.array(X, float), np.array(y), cv=[(np.array(a), np.array(b)) for a, b in folds], scoring=scoring)
    np.testing.assert_allclose(got, e[name]["folds"], rtol=1e-6)
    np.testing.assert_allclose([got.mean(), got.std()], [e[name]["mean"], e[name]["sd"]], rtol=1e-6, atol=1e-9)
clf = make_pipeline(StandardScaler(), LogisticRegression(C=1, tol=1e-10, max_iter=1000))
check(clf, e["X"], e["y"], e["folds"], "acc", "accuracy")
check(clf, e["X"], e["y"], e["folds"], "f1", "f1")
ridge = make_pipeline(StandardScaler(), Ridge(alpha=10))
check(ridge, e["A"], e["b"], e["blocks"], "rmse", "neg_root_mean_squared_error", -1)
check(ridge, e["A"], e["b"], e["blocks"], "r2", "r2")
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML8d: GridSearchCV gets our candidates and our folds and gives our means and standard deviations, in the same order, and the
// same winner; every outer fold's inner search too. Scaling is learned inside each fold, by a pipeline.
describe('the settings search agrees with scikit-learn', () => {
  science('polynomial ridge by RMSE, an RBF machine by accuracy, and nested', () => {
    const c = curve(), poly: Space = { model: { type: 'regression', spec: bend({ scale: 'standard', model: { kind: 'ridge', alpha: 1 } }) }, axes: [{ setting: 'degree', values: [1, 3, 6] }, { setting: 'alpha', values: [0.01, 1, 100] }] };
    const m = members(), svm: Space = { model: { type: 'classification', spec: renewal({ model: { kind: 'svm', c: 1, kernel: { type: 'rbf', gamma: 1 } } }) }, axes: [{ setting: 'c', values: [0.1, 1, 10] }, { setting: 'gamma', values: [0.1, 1, 5] }] };
    const rows = searchRows(c, poly), people = searchRows(m, svm), inner = { kind: 'kfold' as const, k: 3, seed: 5 }, folds = foldsOf(rows, { kind: 'kfold', k: 5, seed: 2 }), votes = foldsOf(people, { kind: 'stratified', k: 4, seed: 2 }, r => classOf(m, renewal(), r));
    const at = (own: number[], list: { train: number[]; test: number[] }[]) => list.map(f => [f.train, f.test].map(part => part.map(r => own.indexOf(r)))), cell = (d: typeof c, id: string, r: number) => rowsOf(d)[r][d.columns.findIndex(x => x.id === id)];
    const trials = search(c, poly, gridOf(poly), folds, 'rmse'), machines = search(m, svm, gridOf(svm), votes, 'accuracy');
    const sent = { x: rows.map(r => [cell(c, 'x', r)]), y: rows.map(r => cell(c, 'y', r)), folds: at(rows, folds), inner: folds.map(f => at(f.train, foldsOf(f.train, inner))), trials: trials.map(t => [t.scores.mean, t.scores.sd]), best: trials[bestOf(trials, 'rmse')!].values,
      nested: nested(c, poly, gridOf(poly), folds, inner, 'rmse').picks, P: people.map(r => ['visits', 'spent'].map(id => cell(m, id, r))), q: people.map(r => classOf(m, renewal(), r)), votes: at(people, votes), machines: machines.map(t => [t.scores.mean, t.scores.sd]) };
    expect(run(`import json
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.model_selection import GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.svm import SVC

e = json.loads('${JSON.stringify(sent)}')
pair = lambda folds: [(np.array(a), np.array(b)) for a, b in folds]
pipe = Pipeline([("a", PolynomialFeatures(include_bias=False)), ("b", StandardScaler()), ("c", Ridge())])
grid = {"a__degree": [1, 3, 6], "c__alpha": [0.01, 1, 100]}
look = lambda X, y, folds: GridSearchCV(pipe, grid, scoring="neg_root_mean_squared_error", cv=pair(folds)).fit(X, y)
X, y = np.array(e["x"], float), np.array(e["y"], float)
g = look(X, y, e["folds"])
np.testing.assert_allclose(np.column_stack([-g.cv_results_["mean_test_score"], g.cv_results_["std_test_score"]]), e["trials"], rtol=1e-6)
assert [g.best_params_["a__degree"], g.best_params_["c__alpha"]] == e["best"]
for (a, b), inner, pick in zip(pair(e["folds"]), e["inner"], e["nested"]):
    own = look(X[a], y[a], inner)
    assert [own.best_params_["a__degree"], own.best_params_["c__alpha"]] == pick["values"]
    np.testing.assert_allclose([-own.best_score_, -own.score(X[b], y[b])], [pick["inner"], pick["score"]], rtol=1e-6)
s = GridSearchCV(Pipeline([("b", StandardScaler()), ("c", SVC(tol=1e-8))]), {"c__C": [0.1, 1, 10], "c__gamma": [0.1, 1, 5]}, cv=pair(e["votes"])).fit(np.array(e["P"], float), np.array(e["q"]))
np.testing.assert_allclose(np.column_stack([s.cv_results_["mean_test_score"], s.cv_results_["std_test_score"]]), e["machines"], rtol=1e-9, atol=1e-12)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// ENG-ML9a: a pipeline's steps learn scikit-learn's numbers in every fold, and give its probabilities and scores; a team's votes,
// mean probabilities and stack are its VotingClassifier's and StackingClassifier's, on our folds. A value never seen is ignored.
describe('pipelines agree with scikit-learn', () => {
  const inner = { kind: 'stratified' as const, k: 5, seed: 1 };
  const parts = (d: MlDataset, s: PipeSpec) => {
    const { learning, held } = pipeParts(d, s), folds = pipeFolds(d, s, 5, 1), all = [...s.numbers, ...s.categories].map(id => columnIndex(d, id));
    return { learning, held, folds, sent: { X: rowsOf(d).map(r => all.map(j => r[j])), names: [...s.numbers, ...s.categories], y: rowsOf(d).map((_, r) => classOf(d, s, r)), n: s.numbers.length, learning, held, folds: folds.map(f => [f.train, f.test]) } };
  };
  const head = (sent: unknown) => `import json
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import StackingClassifier, VotingClassifier
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

e = json.loads('${JSON.stringify(sent)}')
X, y, n = pd.DataFrame(e["X"], columns=e["names"]), np.array(e["y"]), e["n"]
numbers, names = e["names"][:n], e["names"][n:]
X[numbers] = X[numbers].astype(float)
close = lambda a, b: np.testing.assert_allclose(a, b, rtol=1e-6, atol=1e-8)
logistic = lambda: LogisticRegression(C=1, tol=1e-12, max_iter=5000)
def prepare(fill):
    return ColumnTransformer([("num", Pipeline([("fill", SimpleImputer(strategy=fill)), ("scale", StandardScaler())]), numbers),
                              ("cat", OneHotEncoder(handle_unknown="ignore"), names)], sparse_threshold=0, verbose_feature_names_out=False)
`;
  science.each([[undefined, 'median'], [3, 'mean'], [1, 'median']] as [number | undefined, 'mean' | 'median'][])('keep %s, fill with the %s', (keep, fill) => {
    const d = signups(), s = signupPipe({ keep, fill }), { folds, held, learning, sent } = parts(d, s);
    for (const where of ['inside', 'outside'] as const) expect(pipeDoubt(d, s, folds, where)).toBeUndefined();
    const own = [...folds.map(f => f.train), learning].map((on, i) => { const p = fitPipe(d, s, on), l = p.learned; return {
      on, off: folds[i]?.test ?? held, fills: l.fitted.flatMap(f => f.type === 'number' ? [f.fill] : []), centers: l.fitted.flatMap(f => f.type === 'number' ? [f.center] : []), spreads: l.fitted.flatMap(f => f.type === 'number' ? [f.spread] : []),
      width: l.columns.length, kept: l.kept.map(j => l.columns[j].id.replace('=', '_')).sort(), p: (folds[i]?.test ?? held).map(r => p.answer(r).p) }; });
    expect(new Set(own.map(o => o.width)).size).toBe(2); // one fold never sees the rare value
    expect(run(`${head({ ...sent, own, keep: keep ?? 0, inside: pipeScores(d, s, folds, 'inside').folds, outside: pipeScores(d, s, folds, 'outside').folds, final: pipeFinal(d, s) })}
def made():
    return Pipeline([("prepare", prepare("${fill}")), ("keep", SelectKBest(f_classif, k=e["keep"] or "all")), ("model", logistic())])
scores = []
for o in e["own"]:
    p = made().fit(X.loc[o["on"]], y[o["on"]])
    num = p["prepare"].named_transformers_["num"]
    close(num["fill"].statistics_, o["fills"]); close(num["scale"].mean_, o["centers"]); close(num["scale"].scale_, o["spreads"])
    assert sorted(p[:-1].get_feature_names_out()) == o["kept"] and len(p["keep"].scores_) == o["width"]
    close(p.predict_proba(X.loc[o["off"]])[:, 1], o["p"])
    scores.append(p.score(X.loc[o["off"]], y[o["off"]]))
close(scores, e["inside"] + [e["final"]])
before = made()[:-1].fit(X.loc[e["learning"]], y[e["learning"]])
close([logistic().fit(before.transform(X.loc[a]), y[a]).score(before.transform(X.loc[b]), y[b]) for a, b in e["folds"]], e["outside"])
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science('columns of chance, chosen inside the folds and before them', () => {
    const d = chance(), s = chancePipe(), { folds, sent } = parts(d, s), kept = folds.map(f => learn(d, s, f.train).kept);
    expect(run(`${head({ ...sent, kept, inside: pipeScores(d, s, folds, 'inside').folds, outside: pipeScores(d, s, folds, 'outside').folds })}
made = lambda: Pipeline([("scale", StandardScaler()), ("keep", SelectKBest(f_classif, k=2)), ("model", logistic())])
for (a, b), kept, score in zip(e["folds"], e["kept"], e["inside"]):
    p = made().fit(X.loc[a], y[a])
    assert list(p["keep"].get_support(indices=True)) == kept
    close(p.score(X.loc[b], y[b]), score)
before = made()[:-1].fit(X.loc[e["learning"]], y[e["learning"]])
close([logistic().fit(before.transform(X.loc[a]), y[a]).score(before.transform(X.loc[b]), y[b]) for a, b in e["folds"]], e["outside"])
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science('votes, mean probabilities and a stack', () => {
    const d = signups(), s = signupPipe(), team = [s, signupPipe({ model: { kind: 'knn', k: 7, metric: 'euclidean' } }), signupPipe({ model: { kind: 'tree', depth: 2, leaf: 8 } })], { folds, sent } = parts(d, s);
    const answers = teamAnswers(d, team, folds, inner), by = new Map(answers.map(a => [a.row, a])), fitted = folds.map(f => fitTeam(d, team, f.train, inner).meta!);
    expect(teamDoubt(d, team, folds, answers, inner)).toBeUndefined();
    const own = folds.map((f, i) => ({ inner: foldsOf(f.train, inner, r => classOf(d, s, r)).map(g => [g.train, g.test].map(part => part.map(r => f.train.indexOf(r)))), meta: [...fitted[i].weights, fitted[i].bias], rows: f.test.map(r => by.get(r)!) }));
    expect(run(`${head({ ...sent, own })}
members = [(name, Pipeline([("prepare", prepare("median")), ("model", model)])) for name, model in
           [("a", logistic()), ("b", KNeighborsClassifier(7)), ("c", DecisionTreeClassifier(max_depth=2, min_samples_leaf=8, random_state=0))]]
for (a, b), o in zip(e["folds"], e["own"]):
    given, said = X.loc[a], lambda key, part: [r[key][part] for r in o["rows"]]
    hard = VotingClassifier(members).fit(given, y[a]); soft = VotingClassifier(members, voting="soft").fit(given, y[a])
    stack = StackingClassifier(members, final_estimator=logistic(), cv=[(np.array(i), np.array(j)) for i, j in o["inner"]]).fit(given, y[a])
    for j, m in enumerate(soft.estimators_): close(m.predict_proba(X.loc[b])[:, 1], [r["members"][j]["p"] for r in o["rows"]])
    assert list(hard.predict(X.loc[b])) == [r["hard"] for r in o["rows"]]
    close(soft.predict_proba(X.loc[b])[:, 1], said("soft", "p"))
    close([*stack.final_estimator_.coef_[0], stack.final_estimator_.intercept_[0]], o["meta"])
    close(stack.predict_proba(X.loc[b])[:, 1], said("stack", "p"))
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

describe('explanations agree with scikit-learn', () => {
  /* ENG-ML9b. shap is not installed: tests/ml-explain.test.ts works the Shapley values out again as the mean over every order. */
  const d = loans(), table = rowsOf(d), all = (s: PipeSpec) => [...s.numbers, ...s.categories].map(id => columnIndex(d, id));
  const head = (s: PipeSpec, more: object) => { const { learning, held } = pipeParts(d, s); return `import json
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.inspection import partial_dependence, permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

e = json.loads('${JSON.stringify({ X: table.map(r => all(s).map(k => r[k])), names: [...s.numbers, ...s.categories], y: table.map((_, r) => classOf(d, s, r)), n: s.numbers.length, learning, held, ...more })}')
X, y, n = pd.DataFrame(e["X"], columns=e["names"]), np.array(e["y"]), e["n"]
numbers, names = e["names"][:n], e["names"][n:]
X[numbers] = X[numbers].astype(float)
train, test = e["learning"], e["held"]
def made(model):
    prepare = ColumnTransformer([("num", StandardScaler(), numbers), ("cat", OneHotEncoder(handle_unknown="ignore"), names)], sparse_threshold=0, verbose_feature_names_out=False)
    return Pipeline([("prepare", prepare), ("model", model)]).fit(X.loc[train], y[train])
`; };
  science('a logistic regression: its coefficients and partial dependence with every row’s line', () => {
    const s = loanPipe(), pipe = fitPipe(d, s, pipeParts(d, s).learning), held = explainRows(d, pipe, 'test'), w = weightsOf(pipe), at = { past: [0, 1, 2, 3, 4, 5], area: ['港區', '山區'] };
    const dep = Object.fromEntries(Object.entries(at).map(([f, values]) => { const x = dependenceOf(d, pipe, f, values, held); return [f, { at: values, mean: x.mean, lines: x.lines.map(l => l.p) }]; }));
    expect(run(`${head(s, { w: Object.fromEntries(w.columns.map(c => [c.id.replace('=', '_'), c.weight])), bias: w.bias, dep })}
p = made(LogisticRegression(C=1, tol=1e-12, max_iter=5000))
own = dict(zip(p[:-1].get_feature_names_out(), p["model"].coef_[0]))
assert set(own) == set(e["w"])
for k, v in own.items(): np.testing.assert_allclose(v, e["w"][k], rtol=1e-6, atol=1e-8)
np.testing.assert_allclose(p["model"].intercept_[0], e["bias"], rtol=1e-6)
for f, want in e["dep"].items():
    got = partial_dependence(p, X.loc[test], [f], kind="both", method="brute", response_method="predict_proba", custom_values={f: np.array(want["at"], dtype=object if f in names else float)}, categorical_features=names)
    np.testing.assert_allclose(got["average"][0], want["mean"], rtol=1e-6)
    np.testing.assert_allclose(got["individual"][0], want["lines"], rtol=1e-6)
print("agrees")
`)).toBe('agrees\n');
  });
  /* A test for each feature: 100 shuffles of all five passed 5 s together on a slow runner. scikit-learn starts every
   * feature from the same seed, so one column at a time, the others as they are, gives the numbers of all at once. */
  science.each([...loanPipe().numbers, ...loanPipe().categories])('the score a logistic regression loses when %s is shuffled', feature => {
    const s = loanPipe(), pipe = fitPipe(d, s, pipeParts(d, s).learning), { base, list } = permutationImportances(d, pipe, explainRows(d, pipe, 'test'), { repeats: 100, seed: 1, metric: 'auc' }), lost = list.find(x => x.feature === feature)!;
    expect(run(`${head(s, { feature, base, lost: lost.mean, sd: lost.sd })}
from sklearn.metrics import roc_auc_score
p = made(LogisticRegression(C=1, tol=1e-12, max_iter=5000))
def auc(model, one, truth):
    return roc_auc_score(truth, model.predict_proba(X.loc[test].assign(**{e["feature"]: one[e["feature"]].to_numpy()}))[:, 1])
np.testing.assert_allclose(auc(p, X.loc[test], y[test]), e["base"], rtol=1e-9)
# Two programs shuffle differently: the means of 100 shuffles agree within their own errors.
r = permutation_importance(p, X.loc[test, [e["feature"]]], y[test], scoring=auc, n_repeats=100, random_state=0)
mean, sd = r.importances_mean[0], r.importances_std[0]
error = np.sqrt((e["sd"] ** 2 + sd ** 2) / 100)
assert abs(mean - e["lost"]) <= 4 * error + 1e-9, (mean, e["lost"], error)
np.testing.assert_allclose(sd, e["sd"], rtol=0.35)
print("agrees")
`)).toBe('agrees\n');
  });
  science('a tree’s importances, a category’s columns added up', () => {
    const s = loanPipe({ numbers: ['past', 'days'], model: { kind: 'tree', depth: 4, leaf: 4 } }), { learning, held } = pipeParts(d, s), pipe = fitPipe(d, s, learning);
    expect(pipeDoubt(d, s, [{ train: learning, test: held }], 'inside')).toBeUndefined();
    const list = treeImportances(pipe);
    expect(list.every(v => v > 0.05)).toBe(true);
    expect(run(`${head(s, { list })}
p = made(DecisionTreeClassifier(max_depth=4, min_samples_leaf=4, random_state=0))
got = p["model"].feature_importances_
np.testing.assert_allclose([*got[:n], got[n:].sum()], e["list"], rtol=1e-9, atol=1e-12)
print("agrees")
`)).toBe('agrees\n');
  });
});

// ENG-ML7c: the components with their signs, the variances and ratios, the scores, the rows rebuilt from k components and the
// number of components a share needs. Signs are compared only where pcaDoubt settles them.
describe('PCA agrees with scikit-learn', () => {
  const d = parcels(), features = ['length', 'width', 'weight', 'fee', 'days'];
  science.each([['standard', features], ['none', features], ['standard', ['length', 'weight', 'fee']]] as ['standard' | 'none', string[]][])('%s, %j', (scale, names) => {
    const r = pca(d, { features: names, scale }), shares = [0.5, 0.8, 0.9, 0.99];
    for (let c = 0; c < names.length; c++) expect(pcaDoubt(r, c), `PC${c + 1}`).toBeUndefined();
    for (const s of shares) expect(shareDoubt(r, s)).toBeUndefined();
    const at = names.map(n => d.columns.findIndex(c => c.id === n));
    const engine = { X: d.rows!.map(row => at.map(j => row[j])), axes: r.axes, variances: r.variances, ratios: r.ratios, scores: r.scores,
      rebuilt: names.map((_, k) => rebuiltUnits(r, k + 1)), kept: names.map((_, k) => kept(r, k + 1)), needs: shares.map(s => [s, componentsFor(r, s)]) };
    expect(run(`import json
import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

engine = json.loads('${JSON.stringify(engine)}')
X = np.array(engine["X"])
scaler = StandardScaler(with_mean=${scale === 'standard' ? 'True' : 'False'}, with_std=${scale === 'standard' ? 'True' : 'False'}).fit(X)
Z = scaler.transform(X)
model = PCA(svd_solver="full").fit(Z)
close = lambda a, b, tol: np.testing.assert_allclose(a, np.array(b), rtol=tol, atol=tol)
close(model.components_, engine["axes"], 1e-10)
close(model.explained_variance_, engine["variances"], 1e-10)
close(model.explained_variance_ratio_, engine["ratios"], 1e-12)
close(np.cumsum(model.explained_variance_ratio_), engine["kept"], 1e-12)
close(model.transform(Z), engine["scores"], 1e-9)
for k, theirs in enumerate(engine["rebuilt"], start=1):
    part = PCA(n_components=k, svd_solver="full").fit(Z)
    close(scaler.inverse_transform(part.inverse_transform(part.transform(Z))), theirs, 1e-9)
for share, k in engine["needs"]:
    assert PCA(n_components=share, svd_solver="full").fit(Z).n_components_ == k, share
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

describe('the trees agree with scikit-learn', () => {
  /** The thresholds in the order scikit-learn keeps them: a node, then its left side, then its right. */
  const questions = (t: TreeNode): [number, number][] => t.question ? [[t.question.feature, t.question.threshold], ...questions(t.question.left), ...questions(t.question.right)] : [];
  const cases: [string, ReturnType<typeof leaves>, TreeSpec][] = [
    ['Gini, three classes', leaves(), tree()],
    ['entropy', leaves(), tree({ criterion: 'entropy', maxDepth: 2 })],
    ['leaves of at least 8 rows', leaves(), tree({ maxDepth: 4, minLeaf: 8 })],
    ['one feature, two classes, deep', members(), tree({ features: ['spent'], target: 'renew', maxDepth: 12 })],
    ['two classes', members(), tree({ features: ['visits', 'spent'], target: 'renew', maxDepth: 2, criterion: 'entropy' })],
  ];
  science.each(cases)('%s', (_, d, spec) => {
    const f = fitTree(d, spec), kind = d.columns.findIndex(c => c.id === spec.target);
    const part = (p: 'train' | 'test') => [f.split[p].map(r => featuresOf(d, spec, r)), f.split[p].map(r => f.classes.indexOf(rowsOf(d)[r][kind] as string))];
    const engine = { train: part('train'), test: part('test'), questions: questions(f.tree), leaves: leavesOf(f.tree).length, root: f.tree.impurity, said: f.split.test.map(r => leafOf(f.tree, featuresOf(d, spec, r)).value), accuracy: scoreTree(d, f, 'test').accuracy };
    expect(run(`import json
import numpy as np
from sklearn.tree import DecisionTreeClassifier

engine = json.loads('${JSON.stringify(engine)}')
(X, y), (X_test, y_test) = [(np.array(a, dtype=float), np.array(b)) for a, b in (engine["train"], engine["test"])]
model = DecisionTreeClassifier(criterion="${spec.criterion}", max_depth=${spec.maxDepth}, min_samples_leaf=${spec.minLeaf}, random_state=0).fit(X, y)
t = model.tree_
asked = [(int(j), float(v)) for j, v in zip(t.feature, t.threshold) if j >= 0]
assert [q[0] for q in engine["questions"]] == [q[0] for q in asked], (engine["questions"], asked)
np.testing.assert_allclose([q[1] for q in engine["questions"]], [q[1] for q in asked], rtol=1e-5)
assert engine["leaves"] == model.get_n_leaves()
np.testing.assert_allclose(engine["root"], t.impurity[0], rtol=1e-12)
assert engine["said"] == model.predict(X_test).tolist()
assert engine["accuracy"] == model.score(X_test, y_test)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  science('a forest: each tree on its own draw, the vote and the out-of-bag accuracy', () => {
    const d = leaves(), spec = forest({ maxDepth: 2, maxFeatures: 2 }), f = fitForest(d, spec), rows = (p: 'train' | 'test') => f.split[p].map(r => featuresOf(d, spec, r));
    const engine = { X: rows('train'), y: f.split.train.map(r => f.classes.indexOf(rowsOf(d)[r][0] as string)), test: rows('test'), drawn: f.trees.map(t => t.drawn), votes: f.split.test.map(r => votesOf(f, featuresOf(d, spec, r))), oob: accuracyByTrees(d, f)[spec.trees - 1].oob };
    expect(run(`import json
import numpy as np
from sklearn.tree import DecisionTreeClassifier

engine = json.loads('${JSON.stringify(engine)}')
X, y, X_test, drawn = [np.array(engine[k]) for k in ("X", "y", "test", "drawn")]
trees = [DecisionTreeClassifier(max_depth=2, random_state=0).fit(np.repeat(X, d, axis=0), np.repeat(y, d)) for d in drawn]
votes = sum(np.eye(3, dtype=int)[t.predict(X_test)] for t in trees)
np.testing.assert_array_equal(engine["votes"], votes)
bag = sum(np.eye(3, dtype=int)[t.predict(X)] * (d == 0)[:, None] for t, d in zip(trees, drawn))
asked = bag.sum(axis=1) > 0
np.testing.assert_allclose(engine["oob"], (bag.argmax(axis=1) == y)[asked].mean())
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
  const boosts: [string, BoostSpec][] = [['stumps', boosting({ maxDepth: 1, rounds: 30 })], ['depth 3, a fast rate', boosting({ maxDepth: 3, rate: 0.5, rounds: 10 })], ['leaves of at least 4 rows', boosting({ minLeaf: 4 })]];
  science.each(boosts)('gradient boosting, %s', (_, spec) => {
    const d = curve(), b = fitBoosting(d, spec), x = (p: 'train' | 'test') => b.split[p].map(r => featuresOf(d, spec, r));
    const engine = { X: x('train'), y: b.split.train.map(r => rowsOf(d)[r][1]), test: x('test'), said: Array.from({ length: spec.rounds }, (_, t) => x('test').map(v => boostedAt(b, v, t + 1))) };
    expect(run(`import json
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor

engine = json.loads('${JSON.stringify(engine)}')
X, y, X_test = [np.array(engine[k]) for k in ("X", "y", "test")]
model = GradientBoostingRegressor(n_estimators=${spec.rounds}, learning_rate=${spec.rate}, max_depth=${spec.maxDepth}, min_samples_leaf=${spec.minLeaf}, random_state=0).fit(X, y)
for mine, theirs in zip(engine["said"], model.staged_predict(X_test), strict=True):
    np.testing.assert_allclose(mine, theirs, rtol=1e-6, atol=1e-9)
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});

// What the checks rest on, shown on programs whose answers are known without running them.
const LEAST_SQUARES = `import numpy as np
from sklearn.linear_model import LinearRegression

x = np.array([[1.0], [2.0], [3.0], [4.0]])
y = np.array([3.0, 5.0, 7.0, 9.0])
model = LinearRegression().fit(x, y)
print(f"{model.coef_[0]:.4f} {model.intercept_:.4f}")
`;
const GROUPS = `import pandas as pd

table = pd.DataFrame({"kind": ["tea", "coffee", "tea"], "cups": [3, 5, 4]})
print(table.groupby("kind")["cups"].sum().to_dict())
`;
const FOREST = `import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(7)
X = rng.normal(size=(80, 2))
y = (X[:, 0] + X[:, 1] > 0).astype(int)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=7)
model = RandomForestClassifier(n_estimators=20, random_state=7).fit(X_train, y_train)
score = model.score(X_test, y_test)
print(f"{score:.2f}")
`;
describe('what running a program checks', () => {
  science('the numbers, the shapes and how a model behaves', () => {
    expect(run(LEAST_SQUARES, { checks: 'assert model.coef_.shape == (1,)\nassert abs(model.coef_[0] - 2) < 1e-9\nassert np.allclose(model.predict(x), y)' })).toBe('2.0000 1.0000\n');
    expect(run(GROUPS, { checks: 'assert table.shape == (3, 2)' })).toBe("{'coffee': 5, 'tea': 7}\n");
    expect(run('import numpy as np\na = np.arange(6).reshape(2, 3)\nprint(a.sum(axis=0).tolist())', { checks: 'assert a.shape == (2, 3)' })).toBe('[3, 5, 7]\n');
  }, PROGRAMS_MS);
  science('a seeded model gives the same result every time', () => {
    const checks = 'assert X_train.shape == (60, 2)\nassert score > max(y_test.mean(), 1 - y_test.mean())';
    expect(run(FOREST, { checks, seed: '0' })).toBe(run(FOREST, { checks, seed: '1' }));
  }, PROGRAMS_MS);
  science('standard input reaches the program', () => {
    expect(run('import numpy as np\nprint(np.array(input().split(), dtype=float).mean())', { stdin: '1 2 6\n' })).toBe('3.0\n');
  }, PROGRAMS_MS);
  science('and fails on a check that does not hold, an exception, a warning, a package that is not there', () => {
    expect(() => run(LEAST_SQUARES, { checks: 'assert abs(model.coef_[0] - 3) < 1e-9' })).toThrow(/AssertionError/);
    expect(() => run('import numpy as np\nnp.zeros((2, 2)) @ np.zeros((3, 3))')).toThrow(/ValueError/);
    expect(() => run('import warnings\nwarnings.warn("old", DeprecationWarning)')).toThrow(/DeprecationWarning/);
    expect(() => run('import numpy as np\nprint(np.array([1.0]) / 0)')).toThrow(/RuntimeWarning/);
    expect(() => run('import torch')).toThrow(/ModuleNotFoundError/);
  }, PROGRAMS_MS);
});

// ML03 printed a correlation of exactly 0, which CI's processors made 0.000 one day and -0.000 another.
const ZERO_R = (spec: string) => `import pandas as pd

books = pd.Series([3, 2, 4, 5, 1, 3, 4, 4, 2, 1, 5, 4, 1, 3, 5, 2, 3, 1])
coffee = pd.Series([14, 17, 12, 13, 15, 11, 16, 16, 12, 13, 17, 11, 14, 15, 14, 16, 12, 14])
print(f"{books.corr(coffee):${spec}}")
`;
describe('a printed number that a processor could change is refused', () => {
  const FRAGILE = /prints a number that another computer could print differently/;
  science('a 0 that floats were added up to, unless z takes its sign', () => {
    expect(() => run(ZERO_R('.3f'), { zeros: [] })).toThrow(FRAGILE);
    expect(() => run(ZERO_R('.3f'), { zeros: [] })).toThrow(/line 5: books\.corr\(coffee\) is/);
    expect(run(ZERO_R('z.3f'), { zeros: [] })).toBe('0.000\n');
    expect(run(ZERO_R('z.3f'), { env: OTHER_PROCESSOR })).toBe('0.000\n');
  }, PROGRAMS_MS);
  science.each([
    ['0.1 + 0.2 - 0.3', 'x = 0.1 + 0.2 - 0.3\nprint(x)'],
    ['a negative zero', 'x = -0.0\nprint(f"{x:.2f}")'],
    ['a small negative number', 'x = -0.0002\nprint(f"{x:.3f}")'],
    ['a zero percentage', 'x = 0.0\nprint(f"{x:.1%}")'],
    ['a zero in a list, a table', 'import pandas as pd\nprint([1.5, 0.0])\nprint(pd.DataFrame({"x": [1.5, 0.0]}))'],
    ['a zero in an array', 'import numpy as np\nprint(np.array([1.5, 1e-17]))'],
    ['halfway', 'x = 2982.5\nprint(f"{x:.0f}")'],
    ['nearly halfway', 'x = 1.0050000000000001\nprint(round(x, 2))'],
    ['halfway in a table', 'import pandas as pd\nprint(pd.Series([0.25, 1.4]).round(1).tolist())'],
    ['every digit', 'print(2 ** 0.5)'],
    ['a format the probe does not read', 'print("{:.2f}".format(1.234))'],
    ['another', 'print("%.2f" % 1.234)'],
  ])('%s', (_, code) => { expect(() => run(code, { zeros: [] })).toThrow(FRAGILE); }, PROGRAMS_MS);
  science('and nothing else is', () => {
    const fine = 'import numpy as np, pandas as pd\nx, n, name = 1.234, 0, "a"\nw = 8\nprint(f"{x:.2f} {x:{w}.1f} {-x:>8.2f} {x:6.1%} {n} {name!r} {name:>3} {1e-200:.0e} {0.03:.1f} {-0.0:z.2f}", n, [1, 2], None)\nprint(round(1.26, 1), round(7, -1), np.round([1.21, 3.0], 1), pd.Series([1, 0]))';
    expect(run(fine, { zeros: [] })).toBe(run(fine));
  }, PROGRAMS_MS);
  science('an exact 0 is named, and only one that the program has', () => {
    const code = 'right, seen = 0, 2\nprint(f"{right / seen:.2f}")';
    expect(() => run(code, { zeros: [] })).toThrow(FRAGILE);
    expect(run(code, { zeros: ['right / seen'] })).toBe('0.00\n');
    expect(() => run(code, { zeros: ['right / seen', 'left'] })).toThrow(/not in the program: \['left'\]/);
    expect(run(code, { zeros: ['right / seen'], checks: 'assert seen == 2' })).toBe('0.00\n');
    expect(() => run(code, { zeros: ['right / seen'], checks: 'assert seen == 3' })).toThrow(/AssertionError/);
  }, PROGRAMS_MS);
});

// ML14 printed 94 support vectors, which CI's x86 runner counted as 93: a row sat within libsvm's tol of the street's edge.
// Which count a processor lands on is its own; what holds on every one is that the two modes change libsvm's path,
// which n_iter_ (the solver's steps) shows: tol / 1000 takes more steps, and the rows' order picks other working sets.
const STEPS = (tol: string) => `import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

rng = np.random.default_rng(1)
heavy = rng.random(400) < 0.5
X = np.column_stack([rng.normal(900 + 300 * heavy, 250), rng.normal(4 + 2 * heavy, 1.5)])
X_train, X_test, y_train, y_test = train_test_split(X, heavy, test_size=0.5, random_state=0)
raw = SVC(kernel="rbf", gamma=1${tol}).fit(X_train, y_train)
model = make_pipeline(StandardScaler(), SVC(kernel="rbf", gamma=1${tol})).fit(X_train, y_train)
print(model[-1].n_iter_[0])
print(raw.n_support_.sum(), model[-1].n_support_.sum(), model[-1].support_[:4].tolist(), model.score(X_test, y_test))
`;
const steps = (output: string) => Number(output.split('\n')[0]);
describe('libsvm\'s other paths', () => {
  science('exact takes more steps than the default tol', () => {
    expect(steps(run(STEPS(''), libsvm('exact')))).toBeGreaterThan(steps(run(STEPS(''), { zeros: [] })));
  }, PROGRAMS_MS);
  science('shuffle takes other steps: four orders do not all take the same number', () => {
    const taken = [0, 1, 2, 3].map(n => steps(run(STEPS(''), libsvm(`shuffle:${n}`))));
    expect(new Set(taken).size, String(taken)).toBeGreaterThan(1);
  }, PROGRAMS_MS);
  science('and a tight tol settles what is printed, with the support vectors in the program\'s order', () => {
    const settled = run(STEPS(', tol=1e-8'), { zeros: [] }).split('\n')[1];
    for (const mode of [...LIBSVM, 'shuffle:1']) expect(run(STEPS(', tol=1e-8'), libsvm(mode)).split('\n')[1], mode).toBe(settled);
  }, PROGRAMS_MS);
  science('and nothing else', () => {
    for (const mode of ['faster', 'shuffle:x', 'exact:1']) expect(() => run('print(1)', libsvm(mode)), mode).toThrow(/is shuffle, shuffle:N or exact, not/);
  }, PROGRAMS_MS);
});

describe('balanced training agrees with scikit-learn', () => {
  science('class weights, our resampled rows, and the answers outside the folds', () => {
    const d = rare(), m = (balance?: Balance): CvModel => ({ type: 'classification', spec: rareSpec({ balance }) }), rows = learningRows(d, m()), classAt = (r: number) => classOf(d, rareSpec(), r), folds = foldsOf(rows, { kind: 'stratified', k: 5, seed: 1 }, classAt);
    const answers = (balance?: Balance) => outOfFold(d, rareSpec({ balance }), folds), smote: Balance = { kind: 'smote', k: 4, seed: 3 }, over: Balance = { kind: 'over', seed: 3 };
    const sent = { X: rows.map(r => rowsOf(d)[r].slice(0, 2)), y: rows.map(classAt), folds: folds.map(f => [f.train, f.test].map(l => l.map(r => rows.indexOf(r)))),
      none: answers().map(s => s.p), weight: answers({ kind: 'weight' }).map(s => s.p), auc: foldAucs(folds, answers({ kind: 'weight' })).folds, smote: answers(smote).map(s => s.p), over: answers(over).map(s => s.p),
      made: folds.map(f => fitClassifier(d, rareSpec({ balance: smote }), f.train).train.map(t => ({ x: t.x, y: t.y, from: t.from?.map(r => f.train.indexOf(r)) ?? null }))), drawn: folds.map(f => fitClassifier(d, rareSpec({ balance: over }), f.train).train.map(t => f.train.indexOf(t.row))) };
    expect(run(`import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import cross_val_predict
from sklearn.neighbors import NearestNeighbors
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

e = json.loads('${JSON.stringify(sent)}')
X, y = np.array(e["X"], float), np.array(e["y"])
cv = [(np.array(a), np.array(b)) for a, b in e["folds"]]
def logistic(**more):
    return LogisticRegression(C=1, tol=1e-10, max_iter=1000, **more)
close = lambda a, b: np.testing.assert_allclose(a, b, rtol=1e-6, atol=1e-9)
for name, more in (("none", {}), ("weight", {"class_weight": "balanced"})):
    p = cross_val_predict(make_pipeline(StandardScaler(), logistic(**more)), X, y, cv=cv, method="predict_proba")[:, 1]
    close(p, e[name])
close([roc_auc_score(y[b], p[b]) for a, b in cv], e["auc"])
smote, over = np.zeros(len(y)), np.zeros(len(y))
for (train, test), made, drawn in zip(cv, e["made"], e["drawn"]):
    scale = StandardScaler().fit(X[train])
    Z, t = scale.transform(X[train]), y[train]
    points, kinds = np.array([m["x"] for m in made]), np.array([m["y"] for m in made])
    smote[test] = logistic().fit(points, kinds).predict_proba(scale.transform(X[test]))[:, 1]
    rare = np.flatnonzero(t == 1)
    near = NearestNeighbors(n_neighbors=5).fit(Z[rare]).kneighbors(Z[rare])[1][:, 1:]
    for m in made:
        if m["from"]:
            a, b = m["from"]
            assert rare.tolist().index(b) in near[rare.tolist().index(a)]
            way, gone = Z[b] - Z[a], np.array(m["x"]) - Z[a]
            s = gone @ way / max(way @ way, 1e-12)
            assert -1e-9 <= s < 1
            close(gone, s * way)
    again = np.bincount(drawn, minlength=len(t))
    assert (again[t == 0] == 1).all() and again[t == 1].sum() == (t == 0).sum()
    over[test] = logistic().fit(Z, t, sample_weight=again).predict_proba(scale.transform(X[test]))[:, 1]
close(smote, e["smote"])
close(over, e["over"])
print("agrees")
`)).toBe('agrees\n');
  }, PROGRAMS_MS);
});
