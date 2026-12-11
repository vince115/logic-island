import { describe, expect, it } from 'vitest';
import { bayesProblems, fitBayes, priorOf, readText, scoreBayes, wordProbability, wordsOf } from '@/lib/ml/bayes';
import { shownSmall } from '@/lib/ml/chart';
import { accuracyByK, accuracyOf, bestCurve, binaryPoints, classificationProblems, classificationSplit, classify, classifyRow, classOf, confusionAt, crossEntropy, curveLoss, fitClassifier, fitLogistic, neighborsOf, NOISE_COLUMNS, positives, regionsOf, scoreClassifier, scoresOf, sigmoid, softmax, withNoise } from '@/lib/ml/classification';
import { datasetProblems, rowsOf, rowsWhere, type MlDataset } from '@/lib/ml/data';
import { mlContentProblems, mlQueryValue, type BayesExplorer, type ClassificationExplorer, type MlLessonContent, type MlQuery } from '@/lib/ml/lesson';
import { prepProblems } from '@/lib/ml/prep';
import { regressionProblems } from '@/lib/ml/regression';
import { classificationContent, leaf, leaves, members, messages, prep, rent, renewal, spam } from './support/ml-fixture';

/*
 * ENG-ML3a (ME2, docs/curriculum/ML3A_CLASSIFICATION_EXPLORER.md): the classifiers. Distances, votes and word counts
 * checked by hand, and what the lessons teach (k = 1 knows its training rows by heart; noise columns ruin k-NN; an
 * unsmoothed unseen word makes a probability 0). tests/python-science.test.ts compares them with scikit-learn.
 */
/** Four points of each class, far apart, and two rows with a gap. */
const plane = (rows: (number | string | null)[][]): MlDataset => ({ id: 'p', title: 't', note: 'n', columns: [{ id: 'x', label: 'x', type: 'number' }, { id: 'y', label: 'y', type: 'number' }, { id: 'c', label: 'c', type: 'category', values: ['甲', '乙'] }], rows });
const grid = () => plane([[0, 0, '甲'], [1, 0, '甲'], [0, 1, '甲'], [1, 1, '甲'], [8, 8, '乙'], [9, 8, '乙'], [8, 9, '乙'], [9, 9, '乙'], [null, 3, '甲'], [4, 4, null]]);
const near = (k: number, metric: 'euclidean' | 'manhattan' = 'euclidean') => ({ features: ['x', 'y'], target: 'c', split: { test: 0.25, seed: 1 }, scale: 'none' as const, model: { kind: 'knn' as const, k, metric } });

describe('probabilities', () => {
  it('sigmoid and softmax add up, and huge scores do not overflow', () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(2) + sigmoid(-2)).toBeCloseTo(1, 14);
    expect(softmax([0, 2])[1]).toBeCloseTo(sigmoid(2), 14);
    expect(softmax([1, 2, 3]).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 14);
    expect(softmax([5000, 0])).toEqual([1, 0]);
    expect(crossEntropy([0, 0], 1)).toBeCloseTo(Math.LN2, 14);
    expect(crossEntropy([0, 2], 0)).toBeCloseTo(-Math.log(1 - 1 / (1 + Math.exp(-2))), 12);
    expect(crossEntropy([0, 800], 0)).toBeCloseTo(800, 9);
  });
});

describe('k-NN', () => {
  it('measures straight and city-block distances, nearest first, the earlier row on a tie', () => {
    const at = [0, 0], straight = neighborsOf(fitClassifier(grid(), near(6)), at), block = neighborsOf(fitClassifier(grid(), near(6, 'manhattan')), at);
    const rows = rowsOf(grid()), train = classificationSplit(grid(), near(6)).train;
    expect(new Set(straight.map(n => n.row))).toEqual(new Set(train));
    for (const n of straight) expect(n.distance).toBeCloseTo(Math.hypot(rows[n.row][0] as number, rows[n.row][1] as number), 12);
    for (const n of block) expect(n.distance).toBe((rows[n.row][0] as number) + (rows[n.row][1] as number));
    for (let i = 1; i < straight.length; i++) expect(straight[i - 1].distance < straight[i].distance || straight[i - 1].row < straight[i].row).toBe(true);
    expect(train).not.toContain(8);
    expect(train).not.toContain(9);
  });
  it('gives a tied vote to the class of the nearest', () => {
    const clf = fitClassifier(grid(), near(6)), both = clf.train.filter(t => t.y === 0).length;
    const tie = fitClassifier(grid(), near(2 * Math.min(both, 6 - both)));
    expect(classify(tie, [1, 1]).said).toBe(0);
    expect(classify(tie, [8, 8]).said).toBe(1);
    expect(classify(fitClassifier(grid(), near(1)), [4, 4.6]).probabilities!.reduce((a, b) => a + b)).toBe(1);
  });
  it('k = 1 knows the training rows by heart', () => {
    for (const { k, accuracy } of accuracyByK(leaves(), leaf(), 25)) {
      const own = scoreClassifier(leaves(), fitClassifier(leaves(), leaf({ model: { kind: 'knn', k, metric: 'euclidean' } })), 'test');
      expect(accuracy.test).toBe(own.accuracy);
      if (k === 1) expect(accuracy.train).toBe(1);
    }
    expect(accuracyByK(leaves(), leaf(), 999)).toHaveLength(84);
    expect(accuracyByK(leaves(), renewal(), 5)).toEqual([]);
  });
  it('unscaled, the feature with the larger numbers decides who is near', () => {
    const of = (scale: 'none' | 'standard') => neighborsOf(fitClassifier(leaves(), leaf({ scale })), [7, 50]).map(n => rowsOf(leaves())[n.row][2] as number);
    const off = (list: number[]) => Math.max(...list.map(w => Math.abs(w - 50)));
    expect(off(of('none'))).toBeLessThan(off(of('standard')));
  });
  it('columns of noise ruin it: the accuracy falls and everything is about as far', () => {
    const list = withNoise(leaves(), leaf()), first = list[0], last = list[list.length - 1];
    expect(list.map(l => l.extra)).toEqual(NOISE_COLUMNS);
    expect(first.accuracy).toBe(scoreClassifier(leaves(), fitClassifier(leaves(), leaf()), 'test').accuracy);
    expect(last.accuracy).toBeLessThan(first.accuracy - 0.2);
    for (let i = 1; i < list.length; i++) expect(list[i].ratio).toBeGreaterThan(list[i - 1].ratio);
    expect(withNoise(leaves(), leaf())).toEqual(list);
  });
  it('cuts the plane into the same classes as asking point by point', () => {
    for (const spec of [leaf(), leaf({ scale: 'none' }), leaf({ model: { kind: 'logistic', c: 1 } })]) {
      const clf = fitClassifier(leaves(), spec), map = regionsOf(clf, { lo: 2, hi: 12 }, { lo: 10, hi: 90 }, 10);
      expect(map).toHaveLength(10);
      expect(new Set(map.flat()).size).toBe(3);
      map.forEach((row, j) => row.forEach((k, i) => expect(k).toBe(classify(clf, [2.5 + i, 14 + 8 * j]).said)));
    }
  });
});

describe('logistic regression', () => {
  it('recovers the threshold the recipe used, up to its luck', () => {
    const clf = fitClassifier(members(), renewal({ split: { test: 0.1, seed: 1 }, scale: 'none', model: { kind: 'logistic', c: 1000 } })), [, l] = clf.linear!;
    // Renewing needs visits + 0.004 × spent to reach 16.
    expect(l.weights[1] / l.weights[0]).toBeCloseTo(0.004, 2.5);
    expect(-l.bias / l.weights[0] / 16).toBeGreaterThan(0.8);
    expect(-l.bias / l.weights[0] / 16).toBeLessThan(1.2);
    expect(clf.linear![0]).toEqual({ weights: [0, 0], bias: 0 });
  });
  it('is at the bottom: its slope is 0 in every direction', () => {
    const clf = fitClassifier(leaves(), leaf({ model: { kind: 'logistic', c: 1 } }));
    const loss = (l: { weights: number[]; bias: number }[]) => clf.train.reduce((s, t) => s + crossEntropy(l.map(c => c.weights.reduce((a, w, j) => a + w * t.x[j], c.bias)), t.y), 0) + l.reduce((s, c) => s + c.weights.reduce((a, w) => a + w * w, 0) / 2, 0);
    const least = loss(clf.linear!);
    for (let k = 0; k < 3; k++) for (const e of [1e-3, -1e-3]) {
      expect(loss(clf.linear!.map((c, i) => i === k ? { ...c, bias: c.bias + e } : c))).toBeGreaterThanOrEqual(least - 1e-12);
      for (let j = 0; j < 2; j++) expect(loss(clf.linear!.map((c, i) => i === k ? { ...c, weights: c.weights.map((w, m) => m === j ? w + e : w) } : c))).toBeGreaterThan(least);
    }
    expect(clf.linear!.reduce((s, c) => s + c.bias, 0)).toBeCloseTo(0, 9);
    expect(classify(clf, [5, 50]).probabilities!.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 14);
  });
  it('a weaker penalty fits the training rows more closely, with larger weights', () => {
    const fits = [0.01, 1, 100].map(c => fitClassifier(members(), renewal({ model: { kind: 'logistic', c } })));
    const size = fits.map(f => Math.abs(f.linear![1].weights[0])), loss = fits.map(f => scoreClassifier(members(), f, 'train').loss!);
    expect([...size].sort((a, b) => a - b)).toEqual(size);
    expect([...loss].sort((a, b) => b - a)).toEqual(loss);
  });
  it('has no answer without a penalty when a line separates the classes', () => {
    expect(fitLogistic([[0], [1], [2], [3]], [0, 0, 1, 1], 2, 0)).toBeUndefined();
    expect(fitLogistic([[0], [1], [2], [3]], [0, 0, 1, 1], 2, 1)).toBeDefined();
    expect(bestCurve(binaryPoints(grid(), 'x', 'c'))).toBeUndefined();
  });
  it('the best curve by hand is the one no slider beats', () => {
    const points = binaryPoints(members(), 'visits', 'renew'), best = bestCurve(points)!, least = curveLoss(points, best.weight, best.bias);
    expect(points).toHaveLength(80);
    for (const [w, b] of [[0, 0], [0.4, -4], [best.weight + 0.01, best.bias], [best.weight, best.bias - 0.05]]) expect(curveLoss(points, w, b)).toBeGreaterThan(least);
    expect(curveLoss(points, 0, 0)).toBeCloseTo(Math.LN2, 12);
  });
  it('counts at a threshold: a higher one never finds more, nor raises more false alarms', () => {
    const list = positives(members(), fitClassifier(members(), renewal()), 'train');
    let last = confusionAt(list, 0.01);
    expect(last.tp + last.fp + last.fn + last.tn).toBe(list.length);
    for (const t of [0.2, 0.4, 0.6, 0.8, 0.99]) { const c = confusionAt(list, t); expect(c.tp).toBeLessThanOrEqual(last.tp); expect(c.fp).toBeLessThanOrEqual(last.fp); last = c; }
    expect(confusionAt([{ y: 1, p: 0.5 }, { y: 0, p: 0.5 }, { y: 1, p: 0.4 }, { y: 0, p: 0.1 }], 0.5)).toEqual({ tp: 1, fp: 1, fn: 1, tn: 1 });
    expect(accuracyOf({ tp: 1, fp: 1, fn: 1, tn: 1 })).toBe(0.5);
    const clf = fitClassifier(members(), renewal()), { correct, n } = scoreClassifier(members(), clf, 'test');
    expect(accuracyOf(confusionAt(positives(members(), clf, 'test'), 0.5))).toBe(correct / n);
    expect(clf.split.test.filter(r => classifyRow(members(), clf, r).said === classOf(members(), renewal(), r))).toHaveLength(correct);
  });
});

describe('naive Bayes', () => {
  const texts = (smoothing: number) => fitBayes(messages(), spam({ smoothing }));
  it('counts words, and smooths their probabilities', () => {
    const b = texts(1), train = b.split.train.map(r => rowsOf(messages())[r]);
    for (const [k, name] of b.classes.entries()) {
      const words = train.filter(r => r[1] === name).flatMap(r => wordsOf(r[0] as string));
      expect(b.totals[k]).toBe(words.length);
      expect(priorOf(b, k)).toBe(train.filter(r => r[1] === name).length / train.length);
      for (const w of b.vocabulary) expect(wordProbability(b, w, k)).toBe((words.filter(x => x === w).length + 1) / (words.length + b.vocabulary.length));
      expect(b.vocabulary.reduce((s, w) => s + wordProbability(b, w, k)!, 0)).toBeCloseTo(1, 12);
    }
    expect(new Set(b.vocabulary)).toEqual(new Set(train.flatMap(r => wordsOf(r[0] as string))));
    expect(wordProbability(b, '外星人', 0)).toBeUndefined();
  });
  it('multiplies the prior and the words, repeats too, and leaves out the words it never saw', () => {
    const b = texts(1), seen = readText(b, '免費 明天 免費 外星人');
    expect(seen.unknown).toEqual(['外星人']);
    expect(seen.words.map(w => [w.word, w.times])).toEqual([['免費', 2], ['明天', 1]]);
    const products = b.classes.map((_, k) => priorOf(b, k) * wordProbability(b, '免費', k)! * wordProbability(b, '免費', k)! * wordProbability(b, '明天', k)!);
    products.forEach((p, k) => { expect(seen.scores[k]).toBeCloseTo(Math.log(p), 10); expect(seen.posterior![k]).toBeCloseTo(p / (products[0] + products[1]), 10); });
    expect(seen.said).toBe(1);
    const nothing = readText(b, '外星人');
    b.classes.forEach((_, k) => expect(nothing.posterior![k]).toBeCloseTo(priorOf(b, k), 12));
  });
  it('unsmoothed, one word a class never had makes its probability 0, and perhaps every class\'s', () => {
    const b = texts(0);
    expect(readText(b, '免費').posterior).toEqual([0, 1]);
    const both = readText(b, '免費 明天');
    expect(both.posterior).toBeUndefined();
    expect(both.said).toBeUndefined();
    expect(readText(texts(1), '免費 明天').posterior).toBeDefined();
  });
  it('scores every text of a part', () => {
    const b = texts(1), s = scoreBayes(messages(), b, 'train');
    expect(s).toMatchObject({ n: 9, correct: 9, accuracy: 1, undecided: 0 });
    expect(wordsOf('  免費　ABC\n免費 ')).toEqual(['免費', 'abc', '免費']);
  });
  it('writes small probabilities short', () => { expect([0, 0.5, 0.0123456, 0.000123, 1e-12].map(shownSmall)).toEqual(['0', '0.5', '0.0123', '1.23 × 10⁻⁴', '1.00 × 10⁻¹²']); });
});

describe('text columns', () => {
  it('hold written text only, and stay out of the other models', () => {
    expect(datasetProblems(messages())).toEqual([]);
    expect(datasetProblems({ ...messages(), rows: [['', '正常']] }).join()).toMatch(/does not belong in column text/);
    expect(datasetProblems({ ...messages(), rows: undefined, recipe: { seed: 1, count: 2, columns: { text: { kind: 'pick', weights: { a: 1 } }, kind: { kind: 'pick', weights: { 正常: 1 } } } } }).join()).toMatch(/text column, which a recipe cannot fill/);
    expect(rowsWhere(messages(), [{ column: 'text', op: '=', value: '週末 一起 吃飯' }])).toEqual([3]);
    expect(prepProblems(messages(), prep({ features: ['text'], target: 'kind' })).join()).toMatch(/text column/);
    expect(regressionProblems(messages(), rent({ features: ['text'], target: 'kind' })).join()).toMatch(/text column/);
  });
});

describe('classification in a lesson', () => {
  const ask = (q: MlQuery) => { const v = mlQueryValue(q, classificationContent()); return v.type === 'set' ? v.items : v.value; };
  const at = { length: 7, width: 50 }, d = 'leaves';
  it('answers each kind of query', () => {
    const clf = fitClassifier(leaves(), leaf()), asked = neighborsOf(clf, [7, 50]);
    expect(ask({ of: 'class-score', dataset: d, classification: leaf(), part: 'test', metric: 'accuracy' })).toBe(scoreClassifier(leaves(), clf, 'test').accuracy);
    expect(ask({ of: 'class-score', dataset: 'members', classification: renewal(), part: 'test', metric: 'loss' })).toBeGreaterThan(0);
    expect(ask({ of: 'neighbors', dataset: d, classification: leaf(), at })).toEqual(asked.map(n => String(n.row + 1)));
    expect(ask({ of: 'neighbor-distance', dataset: d, classification: leaf(), at, nth: 2 })).toBe(asked[1].distance);
    expect(ask({ of: 'class', dataset: d, classification: leaf(), at })).toBe('圓葉');
    expect(ask({ of: 'class-probability', dataset: d, classification: leaf(), at, value: '圓葉' })).toBe(0.6);
    const line = fitClassifier(members(), renewal()).linear![1], three = leaf({ model: { kind: 'logistic', c: 1 } });
    expect(ask({ of: 'class-weight', dataset: 'members', classification: renewal(), term: 'visits' })).toBe(line.weights[0]);
    expect(ask({ of: 'class-weight', dataset: 'members', classification: renewal(), term: 'intercept' })).toBe(line.bias);
    expect(ask({ of: 'class-weight', dataset: d, classification: three, term: 'width', value: '羽葉' })).toBeGreaterThan(0);
    expect(ask({ of: 'confusion', dataset: 'members', classification: renewal(), part: 'test', threshold: 0.5, count: 'fp' })).toBe(3);
    expect(ask({ of: 'confusion', dataset: 'members', classification: renewal(), part: 'test', threshold: 0.5, count: 'accuracy' })).toBe(0.875);
    expect(ask({ of: 'curve-loss', dataset: 'members', x: 'visits', target: 'renew', weight: 0, bias: 0 })).toBeCloseTo(Math.LN2, 12);
    const m = 'messages', bayes = spam();
    expect(ask({ of: 'prior', dataset: m, bayes, value: '正常' })).toBeCloseTo(1 / 3, 12);
    expect(ask({ of: 'word-count', dataset: m, bayes, word: '免費', value: '垃圾' })).toBe(5);
    expect(ask({ of: 'word-probability', dataset: m, bayes, word: '免費', value: '垃圾' })).toBeCloseTo(6 / 39, 12);
    expect(ask({ of: 'vocabulary', dataset: m, bayes })).toBe(18);
    expect(ask({ of: 'posterior', dataset: m, bayes, message: '免費 明天', value: '垃圾' })).toBeCloseTo(0.6734, 4);
    expect(ask({ of: 'text-class', dataset: m, bayes, message: '明天 開會' })).toBe('正常');
    expect(ask({ of: 'bayes-score', dataset: m, bayes, part: 'test' })).toBe(1);
  });
  it('refuses what cannot be answered', () => {
    expect(() => ask({ of: 'class-score', dataset: d, classification: leaf(), part: 'test', metric: 'loss' })).toThrow(/only logistic/);
    expect(() => ask({ of: 'class', dataset: d, classification: leaf(), at: { length: 7 } })).toThrow(/a value of width/);
    expect(() => ask({ of: 'neighbors', dataset: 'members', classification: renewal(), at: { visits: 1, spent: 1 } })).toThrow(/only k-NN/);
    expect(() => ask({ of: 'neighbor-distance', dataset: d, classification: leaf(), at, nth: 6 })).toThrow(/no neighbour 6/);
    expect(() => ask({ of: 'class-probability', dataset: d, classification: leaf(), at, value: '方葉' })).toThrow(/no class/);
    expect(() => ask({ of: 'class-weight', dataset: d, classification: leaf(), term: 'length' })).toThrow(/only logistic/);
    expect(() => ask({ of: 'class-weight', dataset: d, classification: leaf({ model: { kind: 'logistic', c: 1 } }), term: 'length' })).toThrow(/no class/);
    expect(() => ask({ of: 'confusion', dataset: 'members', classification: renewal(), part: 'test', threshold: 1, count: 'fp' })).toThrow(/threshold/);
    expect(() => ask({ of: 'confusion', dataset: d, classification: leaf(), part: 'test', threshold: 0.5, count: 'fp' })).toThrow(/two classes/);
    expect(() => ask({ of: 'word-count', dataset: 'messages', bayes: spam(), word: '外星人', value: '正常' })).toThrow(/no training text/);
    expect(() => ask({ of: 'text-class', dataset: 'messages', bayes: spam(), message: '外星人' })).toThrow(/no word seen/);
    expect(() => ask({ of: 'posterior', dataset: 'messages', bayes: spam({ smoothing: 0 }), message: '免費 明天', value: '正常' })).toThrow(/probability 0/);
  });
  it('accepts the fixture, and reports unsound explorers', () => {
    expect(mlContentProblems(classificationContent())).toEqual([]);
    const bad = (i: number, change: (x: Omit<ClassificationExplorer, 'type' | 'views'> & Omit<BayesExplorer, 'type' | 'views'> & { views: string[] }, c: MlLessonContent) => void) => { const c = classificationContent(); change(c.explorers[i] as unknown as Parameters<typeof change>[0], c); return mlContentProblems(c).join('\n'); };
    expect(bad(0, x => { x.views = []; })).toMatch(/distinct views/);
    expect(bad(0, x => { x.classification.features = ['length']; })).toMatch(/point view needs two features/);
    expect(bad(0, x => { x.classification.model = { kind: 'logistic', c: 1 }; })).toMatch(/neighbors view needs k-NN/);
    expect(bad(0, x => { x.maxK = 99; })).toMatch(/largest k/);
    expect(bad(0, x => { x.maxK = 3; })).toMatch(/starts with k = 5/);
    expect(bad(0, x => { x.point = { length: 3 }; })).toMatch(/point needs a value/);
    expect(bad(0, x => { x.classification.target = 'width'; })).toMatch(/category column of 2…3/);
    expect(bad(1, x => { delete x.sigmoid; })).toMatch(/slider ranges exactly when/);
    expect(bad(1, x => { x.sigmoid!.bias.start = 99; })).toMatch(/bias slider/);
    expect(bad(1, x => { x.classification.features = ['visits', 'spent']; })).toMatch(/one feature and two classes/);
    expect(bad(1, (x, c) => { c.datasets[1].recipe!.columns.renew = { kind: 'threshold', intercept: 0, terms: { visits: 1 }, at: 10, above: '續約', below: '不續約' }; })).toMatch(/classes that overlap/);
    expect(bad(2, x => { delete x.messages; })).toMatch(/messages exactly when/);
    expect(bad(2, x => { x.messages = ['a', 'a']; })).toMatch(/distinct/);
    expect(bad(2, x => { x.bayes.smoothing = -1; })).toMatch(/smoothing/);
  });
  it('checks a classifier\'s and a text classifier\'s settings', () => {
    const bad = (patch: Parameters<typeof leaf>[0]) => classificationProblems(leaves(), leaf(patch)).join('\n');
    expect(bad({})).toBe('');
    expect(bad({ features: ['kind'] })).toMatch(/must be a number column/);
    expect(bad({ features: ['nope'] })).toMatch(/no column/);
    expect(bad({ split: { test: 1, seed: 1 } })).toMatch(/below 1/);
    expect(bad({ split: { test: 0.98, seed: 1 } })).toMatch(/k must be|training row/);
    expect(bad({ model: { kind: 'knn', k: 0, metric: 'euclidean' } })).toMatch(/k must be 1…84/);
    expect(bad({ model: { kind: 'logistic', c: 0 } })).toMatch(/c must be above 0/);
    expect(bayesProblems(messages(), spam({ text: 'kind' })).join()).toMatch(/must be a text column/);
    expect(bayesProblems(messages(), spam({ target: 'text' })).join()).toMatch(/category column/);
    expect(bayesProblems(messages(), spam({ split: { test: 0.9, seed: 3 } })).join()).toMatch(/every class needs/);
  });
  it('keeps a score at each class, whose largest is the class said', () => {
    const clf = fitClassifier(leaves(), leaf({ model: { kind: 'logistic', c: 1 } })), z = scoresOf(clf, [5, 50]);
    expect(z.indexOf(Math.max(...z))).toBe(classify(clf, [5, 50]).said);
  });
});
