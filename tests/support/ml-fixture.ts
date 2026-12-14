import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import type { ClusterSpec } from '@/lib/ml/cluster';
import { mulberry32 } from '@/lib/llm/prng';
import type { BayesSpec } from '@/lib/ml/bayes';
import type { ClassificationSpec } from '@/lib/ml/classification';
import type { Cell, MlDataset } from '@/lib/ml/data';
import { dayNumber, type FeatureSet } from '@/lib/ml/features';
import type { MlExercise, MlLessonContent } from '@/lib/ml/lesson';
import type { PrepSpec } from '@/lib/ml/prep';
import type { RegressionSpec } from '@/lib/ml/regression';
import type { BoostSpec, ForestSpec, TreeSpec } from '@/lib/ml/tree';
import type { PipeSpec } from '@/lib/ml/pipe';

/*
 * ENG-ML1a: a complete lesson content for the ml-explorer capability, with the problems a lesson wants found in its data
 * (a missing value in two columns, a mistyped amount, a row entered twice). Not a published lesson.
 */
/** 40 days of a made-up bookshop, by a seeded recipe. */
export const shop = (): MlDataset => ({
  id: 'shop', title: '港邊書店的 40 天', note: '每一列是一天；',
  columns: [
    { id: 'weather', label: '天氣', type: 'category', values: ['晴', '雨'] },
    { id: 'temp', label: '氣溫', type: 'number', unit: '°C', decimals: 1 },
    { id: 'visitors', label: '來客數', type: 'number', unit: '人' },
    { id: 'sales', label: '營業額', type: 'number', unit: '元' },
    { id: 'busy', label: '忙不忙', type: 'category', values: ['不忙', '忙'] },
  ],
  recipe: {
    seed: 20261211, count: 40,
    columns: {
      weather: { kind: 'pick', weights: { 晴: 3, 雨: 1 } },
      temp: { kind: 'normal', mean: 24, sd: 4, min: 10, max: 36 },
      visitors: { kind: 'linear', intercept: 10, terms: { weather: { 晴: 20, 雨: 0 }, temp: 1 }, noise: 6, min: 0 },
      sales: { kind: 'linear', intercept: 200, terms: { visitors: 45 }, noise: 250, min: 0 },
      busy: { kind: 'threshold', intercept: 0, terms: { sales: 1 }, at: 2400, above: '忙', below: '不忙' },
    },
    edits: [{ row: 5, column: 'visitors', value: null }, { row: 12, column: 'sales', value: 99999 }, { row: 20, column: 'weather', value: null }],
    copies: [{ row: 31, of: 30 }],
  },
});
/** Eight hand-written rows, whose statistics can be checked by hand. */
export const tiny = (): MlDataset => ({
  id: 'tiny', title: '八杯飲料', note: '每一列是一杯飲料；',
  columns: [
    { id: 'kind', label: '種類', type: 'category', values: ['茶', '咖啡', '果汁'] },
    { id: 'price', label: '價格', type: 'number', unit: '元' },
    { id: 'sold', label: '賣出', type: 'number', unit: '杯' },
  ],
  rows: [['茶', 30, 8], ['茶', 40, 6], ['咖啡', 50, 5], ['咖啡', 60, 4], ['茶', 20, 9], ['咖啡', 70, 2], ['果汁', null, 3], ['果汁', 300, 1]],
});
export const prep = (patch: Partial<PrepSpec> = {}): PrepSpec => ({
  features: ['weather', 'temp', 'visitors'], target: 'busy', split: { test: 0.3, seed: 7 }, missing: 'median', scale: 'standard', encode: 'one-hot', fitOn: 'train',
  dropDuplicates: true, model: { kind: 'knn', k: 3 }, ...patch,
});

/** ENG-ML2a. 80 made-up rooms to rent: two numbers, a category, and a distance that the rent does not depend on. */
export const rooms = (): MlDataset => ({
  id: 'rooms', title: '出租的 80 間房', note: '每一列是一間房；',
  columns: [
    { id: 'area', label: '坪數', type: 'number', unit: '坪', decimals: 1 },
    { id: 'age', label: '屋齡', type: 'number', unit: '年' },
    { id: 'kind', label: '房型', type: 'category', values: ['套房', '雅房', '整層'] },
    { id: 'lamps', label: '路燈數', type: 'number', unit: '盞' },
    { id: 'rent', label: '月租', type: 'number', unit: '元' },
  ],
  recipe: {
    seed: 20261212, count: 80,
    columns: {
      area: { kind: 'uniform', min: 5, max: 30 }, age: { kind: 'uniform', min: 0, max: 40 }, kind: { kind: 'pick', weights: { 套房: 3, 雅房: 2, 整層: 1 } },
      lamps: { kind: 'uniform', min: 0, max: 20 },
      rent: { kind: 'linear', intercept: 4000, terms: { area: 600, age: -80, kind: { 套房: 0, 雅房: -2500, 整層: 4000 } }, noise: 900 },
    },
    edits: [{ row: 3, column: 'age', value: null }],
  },
});
/** 40 points on a cubic curve, with noise. */
export const curve = (): MlDataset => ({
  id: 'curve', title: '四十個點', note: '每一列是一次量測；',
  columns: [{ id: 'x', label: 'x', type: 'number', decimals: 3 }, { id: 'y', label: 'y', type: 'number', decimals: 3 }],
  recipe: { seed: 7, count: 40, columns: { x: { kind: 'uniform', min: -1, max: 1 }, y: { kind: 'polynomial', of: 'x', coefficients: [0, -2, 0, 4], noise: 0.3 } } },
});
export const rent = (patch: Partial<RegressionSpec> = {}): RegressionSpec => ({ features: ['area', 'age', 'kind'], target: 'rent', split: { test: 0.25, seed: 11 }, scale: 'none', model: { kind: 'ols' }, ...patch });
export const bend = (patch: Partial<RegressionSpec> = {}): RegressionSpec => ({ features: ['x'], target: 'y', split: { test: 0.3, seed: 3 }, degree: 3, scale: 'none', model: { kind: 'ols' }, ...patch });
/** A lesson's content on regression, with every view. */
export const regressionContent = (): MlLessonContent => ({
  datasets: [rooms(), curve()],
  explorers: [
    { type: 'regression', id: 'rent-line', title: '坪數與月租', description: '調一條直線。', dataset: 'rooms', views: ['line', 'descent', 'table'], regression: rent({ features: ['area'] }),
      line: { slope: { min: 0, max: 1200, step: 10, start: 200 }, intercept: { min: -2000, max: 12000, step: 100, start: 3000 } }, descent: { rates: [0.1, 0.01, 1.2], standardized: true } },
    { type: 'regression', id: 'rent-model', title: '月租的模型', description: '訓練並評分。', dataset: 'rooms', views: ['model', 'penalty'], regression: rent({ features: ['area', 'age', 'kind', 'lamps'], scale: 'standard', model: { kind: 'lasso', alpha: 100 } }) },
    { type: 'regression', id: 'bend-fit', title: '彎曲的資料', description: '換不同的次數。', dataset: 'curve', views: ['degrees', 'learning', 'variance'], regression: bend(), maxDegree: 12 },
  ],
  exercises: [{ id: 'x-rmse', kind: 'value', title: '測試集的誤差', statement: '看月租的模型。', hints: ['看分數表。'], explanation: '照題目的設定就能看到。',
    blank: { id: 'm', label: '3 次多項式的測試集 MSE', query: { of: 'regression-score', dataset: 'curve', regression: bend(), part: 'test', metric: 'mse' }, answer: 0.105, tolerance: 0.01 }, mistakes: [{ answer: { value: '9' }, why: '看成別的次數。' }] }],
});

/** ENG-ML3a. 120 made-up leaves of three kinds, by length and width; the width is in millimetres, so its numbers are ten times larger. */
export const leaves = (): MlDataset => ({
  id: 'leaves', title: '一百二十片葉子', note: '每一列是一片葉子；',
  columns: [
    { id: 'kind', label: '種類', type: 'category', values: ['圓葉', '長葉', '羽葉'] },
    { id: 'length', label: '長度', type: 'number', unit: '公分', decimals: 1 },
    { id: 'width', label: '寬度', type: 'number', unit: '公釐' },
  ],
  recipe: { seed: 20261213, count: 120, columns: {
    kind: { kind: 'pick', weights: { 圓葉: 1, 長葉: 1, 羽葉: 1 } },
    length: { kind: 'linear', intercept: 0, terms: { kind: { 圓葉: 5, 長葉: 9, 羽葉: 8 } }, noise: 1 },
    width: { kind: 'linear', intercept: 0, terms: { kind: { 圓葉: 50, 長葉: 35, 羽葉: 70 } }, noise: 9 },
  } },
});
/** 80 made-up members: two numbers that say, with some luck, who renews. */
export const members = (): MlDataset => ({
  id: 'members', title: '八十位會員', note: '每一列是一位會員；',
  columns: [
    { id: 'visits', label: '來店次數', type: 'number', unit: '次' }, { id: 'spent', label: '消費', type: 'number', unit: '元' },
    { id: 'renew', label: '續約', type: 'category', values: ['不續約', '續約'] },
  ],
  recipe: { seed: 20261214, count: 80, columns: {
    visits: { kind: 'uniform', min: 0, max: 20 }, spent: { kind: 'uniform', min: 100, max: 3000 },
    renew: { kind: 'threshold', intercept: 0, terms: { visits: 1, spent: 0.004 }, noise: 4, at: 16, above: '續約', below: '不續約' },
  } },
});
/** Twelve made-up messages, their words apart by spaces. */
export const messages = (): MlDataset => ({
  id: 'messages', title: '十二則訊息', note: '每一列是一則訊息；',
  columns: [{ id: 'text', label: '訊息', type: 'text' }, { id: 'kind', label: '類別', type: 'category', values: ['正常', '垃圾'] }],
  rows: [['免費 領取 大獎', '垃圾'], ['明天 開會 帶 資料', '正常'], ['恭喜 中獎 免費 旅遊', '垃圾'], ['週末 一起 吃飯', '正常'], ['點 連結 領取 現金', '垃圾'], ['作業 明天 交', '正常'],
    ['免費 現金 大獎 大獎', '垃圾'], ['開會 改 到 週末', '正常'], ['免費 資料 下載', '垃圾'], ['旅遊 資料 明天 給 你', '正常'], ['領取 免費 現金', '垃圾'], ['吃飯 改 明天', '正常']],
});
const knn = { kind: 'knn' as const, k: 5, metric: 'euclidean' as const }, logistic = { kind: 'logistic' as const, c: 1 };
export const leaf = (patch: Partial<ClassificationSpec> = {}): ClassificationSpec => ({ features: ['length', 'width'], target: 'kind', split: { test: 0.3, seed: 5 }, scale: 'standard', model: knn, ...patch });
export const renewal = (patch: Partial<ClassificationSpec> = {}): ClassificationSpec => ({ features: ['visits', 'spent'], target: 'renew', split: { test: 0.3, seed: 4 }, scale: 'standard', model: logistic, ...patch });
/** 200 bookings of which few are cancelled at the last minute (ENG-ML8c). */
export const rare = (): MlDataset => ({
  id: 'rare', title: '二百筆訂位', note: '每一列是一筆訂位；',
  columns: [
    { id: 'lead', label: '提前天數', type: 'number', unit: '天' }, { id: 'people', label: '人數', type: 'number', unit: '人' },
    { id: 'state', label: '結果', type: 'category', values: ['照常', '臨時取消'] },
  ],
  recipe: { seed: 20261215, count: 200, columns: {
    lead: { kind: 'uniform', min: 0, max: 60 }, people: { kind: 'uniform', min: 1, max: 12 },
    state: { kind: 'threshold', intercept: 0, terms: { lead: 1, people: 2 }, noise: 9, at: 66, above: '臨時取消', below: '照常' },
  } },
});
export const rareSpec = (patch: Partial<ClassificationSpec> = {}): ClassificationSpec => ({ features: ['lead', 'people'], target: 'state', split: { test: 0.25, seed: 2 }, scale: 'standard', model: logistic, ...patch });
export const spam = (patch: Partial<BayesSpec> = {}): BayesSpec => ({ text: 'text', target: 'kind', split: { test: 0.25, seed: 3 }, smoothing: 1, ...patch });
/** A lesson's content on classification, with every view. */
export const classificationContent = (): MlLessonContent => ({
  datasets: [leaves(), members(), messages()],
  explorers: [
    { type: 'classification', id: 'leaf-kind', title: '葉子的種類', description: '問最近的鄰居。', dataset: 'leaves', views: ['point', 'boundary', 'neighbors', 'dimensions', 'table'], classification: leaf(), maxK: 25, point: { length: 7, width: 50 } },
    { type: 'classification', id: 'renew-curve', title: '會不會續約', description: '調一條 S 曲線。', dataset: 'members', views: ['sigmoid', 'threshold', 'loss'], classification: renewal({ features: ['visits'], scale: 'none' }),
      sigmoid: { weight: { min: -1, max: 1, step: 0.05, start: 0 }, bias: { min: -10, max: 10, step: 0.1, start: 0 } } },
    { type: 'bayes', id: 'spam', title: '垃圾訊息', description: '數一數每個詞。', dataset: 'messages', views: ['words', 'message', 'score', 'table'], bayes: spam(), messages: ['免費 領取 大獎', '明天 開會', '免費 明天 外星人'] },
  ],
  exercises: [],
});

// ---- ENG-ML5a -----------------------------------------------------------------------------------------------------
export const svm = (patch: Partial<ClassificationSpec> = {}): ClassificationSpec => renewal({ model: { kind: 'svm', c: 1, kernel: { type: 'linear' } }, ...patch });
/** 70 made-up points: inside the circle of radius 1.1 or not, which no straight line can tell. */
export const ring = (): MlDataset => {
  const u = mulberry32(20261215), at = () => Math.round((u() * 4 - 2) * 100) / 100;
  return { id: 'ring', title: '七十個點', note: '每一列是一個點；',
    columns: [{ id: 'x', label: 'x', type: 'number', decimals: 2 }, { id: 'y', label: 'y', type: 'number', decimals: 2 }, { id: 'inside', label: '在圈內嗎', type: 'category', values: ['外', '內'] }],
    rows: Array.from({ length: 70 }, () => { const x = at(), y = at(); return [x, y, x * x + y * y < 1.21 ? '內' : '外']; }) };
};
/** 40 made-up parcels on either side of a clear gap: y − x is above 1.5 or below −1.5, so a line separates them. */
export const gap = (): MlDataset => {
  const u = mulberry32(20261216), rows: [number, number, string][] = [];
  while (rows.length < 40) { const x = Math.round(u() * 100) / 10, y = Math.round(u() * 100) / 10; if (Math.abs(y - x) > 1.5) rows.push([x, y, y > x ? '上方' : '下方']); }
  return { id: 'gap', title: '四十個點', note: '每一列是一個點；',
    columns: [{ id: 'x', label: '橫', type: 'number', decimals: 1 }, { id: 'y', label: '縱', type: 'number', decimals: 1 }, { id: 'side', label: '哪一邊', type: 'category', values: ['下方', '上方'] }], rows };
};
export const side = (patch: Partial<ClassificationSpec> = {}): ClassificationSpec => ({ features: ['x', 'y'], target: 'side', split: { test: 0.3, seed: 2 }, scale: 'standard', model: { kind: 'svm', c: 1, kernel: { type: 'linear' } }, ...patch });
export const inside = (patch: Partial<ClassificationSpec> = {}): ClassificationSpec => ({ features: ['x', 'y'], target: 'inside', split: { test: 0.3, seed: 4 }, scale: 'standard', model: { kind: 'svm', c: 1, kernel: { type: 'rbf', gamma: 1 } }, ...patch });
/** A lesson's content on support vector machines, with every view. */
export const marginContent = (): MlLessonContent => ({
  datasets: [gap(), ring()],
  explorers: [
    { type: 'margin', id: 'gap-street', title: '最寬的街', description: '擺一條線。', dataset: 'gap', views: ['street', 'boundary', 'penalties', 'table'], classification: side(), street: [1, 9], point: { x: 5, y: 5 } },
    { type: 'margin', id: 'ring-kernels', title: '圈內圈外', description: '換一種核。', dataset: 'ring', views: ['kernels', 'boundary', 'penalties'], classification: inside(), kernels: { degree: 2, gamma: 1 } },
  ],
  exercises: [],
});

// ---- ENG-ML4a -----------------------------------------------------------------------------------------------------
export const tree = (patch: Partial<TreeSpec> = {}): TreeSpec => ({ features: ['length', 'width'], target: 'kind', split: { test: 0.3, seed: 5 }, criterion: 'gini', maxDepth: 3, minLeaf: 1, ...patch });
export const forest = (patch: Partial<ForestSpec> = {}): ForestSpec => ({ kind: 'forest', features: ['length', 'width'], target: 'kind', split: { test: 0.3, seed: 5 }, trees: 15, maxDepth: 4, minLeaf: 1, maxFeatures: 1, seed: 1, ...patch });
export const boosting = (patch: Partial<BoostSpec> = {}): BoostSpec => ({ kind: 'boosting', features: ['x'], target: 'y', split: { test: 0.25, validation: 0.25, seed: 3 }, rounds: 60, rate: 0.1, maxDepth: 2, minLeaf: 1, ...patch });
/** A lesson's content on trees, with every view. */
export const treeContent = (): MlLessonContent => ({
  datasets: [leaves(), curve()],
  explorers: [
    { type: 'tree', id: 'leaf-tree', title: '葉子的決策樹', description: '一次問一個問題。', dataset: 'leaves', views: ['split', 'tree', 'boundary', 'depths', 'table'], tree: tree(), point: { length: 7, width: 50 } },
    { type: 'ensemble', id: 'leaf-forest', title: '葉子的森林', description: '很多棵樹投票。', dataset: 'leaves', views: ['bootstrap', 'votes', 'trees', 'stability', 'table'], ensemble: forest(), point: { length: 7, width: 50 } },
    { type: 'ensemble', id: 'curve-boosting', title: '一輪一輪補', description: '每一棵樹補前面的殘差。', dataset: 'curve', views: ['residuals', 'rounds', 'table'], ensemble: boosting() },
  ],
  exercises: [],
});

const common = { statement: '用探索器找出答案。', hints: ['先切到摘要統計。'], explanation: '照題目的設定就能看到。' };
export const exercises = (): MlExercise[] => [
  { id: 'x-median', kind: 'value', title: '中位數', ...common, blank: { id: 'm', label: '價格的中位數', query: { of: 'stat', dataset: 'tiny', column: 'price', stat: 'median' }, answer: 50 },
    mistakes: [{ answer: { value: '81.4' }, why: '把平均數當成中位數。' }] },
  { id: 'x-problems', kind: 'table', title: '找出問題列', ...common, blanks: [
    { id: 'gap', label: '缺少來客數的列', query: { of: 'missing-rows', dataset: 'shop', column: 'visitors' }, answer: '5' },
    { id: 'twice', label: '重複的列', query: { of: 'duplicates', dataset: 'shop' }, answer: '31' },
    { id: 'columns', label: '有缺值的欄位', query: { of: 'missing-columns', dataset: 'shop' }, answer: '來客數、天氣' },
    { id: 'r', label: '價格與賣出的相關係數（前七杯）', query: { of: 'correlation', dataset: 'tiny', x: 'price', y: 'sold', where: [{ column: 'price', op: '<', value: 300 }] }, answer: -0.99, tolerance: 0.02 }],
    mistakes: [{ answer: { gap: '5', twice: '30', columns: '來客數 天氣', r: '-0.99' }, why: '把原來那一列當成重複的列。' }] },
  { id: 'x-best', kind: 'choice', title: '哪一種最貴', ...common, query: { of: 'best-group', dataset: 'tiny', by: 'kind', column: 'price', stat: 'mean', order: 'highest' }, options: ['茶', '咖啡', '果汁'], answer: 2,
    mistakes: [{ answer: { choice: '1' }, why: '沒有看到果汁裡有一杯 300 元。' }] },
  { id: 'x-task', kind: 'classify', title: '是哪一種任務', ...common, categories: ['迴歸', '分類', '分群'], items: [
    { id: 'i-sales', text: '預測明天的營業額', answer: 0, why: '答案是一個數值。' },
    { id: 'i-busy', text: '預測明天忙不忙', answer: 1, why: '答案是兩個類別之一。' },
    { id: 'i-group', text: '把客人分成幾種習慣相近的人', answer: 2, why: '沒有標準答案，要從資料找出群組。' }],
    mistakes: [{ answer: { 'i-sales': '0', 'i-busy': '1', 'i-group': '1' }, why: '把沒有標籤的分群當成分類。' }] },
];
export const mlContent = (): MlLessonContent => ({
  datasets: [shop(), tiny()],
  explorers: [
    { id: 'shop-explorer', title: '書店的資料', description: '看看這 40 天。', dataset: 'shop', views: ['table', 'summary', 'distribution', 'groups', 'relation', 'prep'],
      start: { column: 'sales', bins: 6, by: 'weather', x: 'visitors', y: 'sales', color: 'busy' }, prep: prep() },
    { id: 'tiny-explorer', title: '八杯飲料', description: '手算也可以。', dataset: 'tiny', views: ['summary', 'distribution'] },
    { id: 'tiny-relation', title: '價格與銷量', description: '看兩欄的關係。', dataset: 'tiny', views: ['relation'], start: { x: 'price', y: 'sold' } },
  ],
  exercises: exercises(),
});

const p = (text: string) => ({ type: 'p' as const, text });
/** An ML04-shaped lesson (a small one of its own, not the published ML04). */
export const mlMeta = (patch: Partial<LessonMeta> = {}): LessonMeta => ({
  lessonId: 'ML04', islandId: 'machine-learning', slug: 'data-preprocessing', title: '資料前處理與資料切分',
  summary: '把一份有問題的資料整理成可以訓練的樣子（測試用）。', learningObjectives: ['找出資料的問題', '處理缺值與縮放', '切分訓練集與測試集'], difficulty: 'Beginner', estimatedMinutes: 45,
  prerequisites: [], concepts: ['缺失值插補', '資料洩漏'], apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0',
  capabilities: ['ml-explorer'], activity: 'data-explorer', ...patch,
});
export const mlLesson = (): LessonContent => ({
  lessonId: 'ML04',
  motivation: '店長想知道明天會不會忙，但資料裡有缺值、打錯的金額，還有一天記了兩次；不先整理，任何模型都會學到錯的東西。',
  sections: [
    { id: 'look', title: '先看資料', blocks: [p('拿到一份資料，第一步是看它長什麼樣子：幾列、幾欄、哪些格子是空的、哪些數字大得不合理。'), p('書店的這份資料裡藏著三個問題：有兩格是空的，有一天的營業額多打了一位數，還有一天被記了兩次。切到不同的檢視方式，把它們找出來。'), { type: 'example', id: 'shop-explorer' }] },
    { id: 'describe', title: '用數字描述', blocks: [p('平均數會被一個很大的值拉走，中位數不會；兩個數字差很多時，通常代表資料裡有離群值。'), p('下面只有八杯飲料，可以自己手算一次：把價格由小到大排好，正中間的就是中位數；全部加起來除以杯數，就是平均數。'), { type: 'example', id: 'tiny-explorer' }] },
    { id: 'relate', title: '兩欄的關係', blocks: [p('散佈圖讓我們看到兩欄一起變大或變小的樣子，相關係數把它濃縮成一個介於 −1 到 1 的數字。'), p('飲料越貴，賣出的杯數越少，所以相關係數是負的；但那一杯 300 元的果汁離其他點很遠，會讓數字變得不可靠。'), { type: 'example', id: 'tiny-relation' }] },
  ],
  examples: [], exercises: [],
  quiz: [
    { id: 'q1', prompt: '哪一個統計量比較不受離群值影響？', options: ['平均數', '中位數', '總和'], answer: 1, explanation: '中位數只看排在中間的值，一個極端值不會改變它太多。' },
    { id: 'q2', prompt: '為什麼要留一份測試集？', options: ['估計模型對沒看過的資料的表現', '讓訓練更快', '讓資料變多'], answer: 0, explanation: '模型在訓練時看過的資料上表現好，不代表對新資料也好，所以要留一份沒看過的。' },
    { id: 'q3', prompt: '補缺值用的中位數應該從哪裡算？', options: ['全部的資料', '只有訓練集', '只有測試集'], answer: 1, explanation: '用到測試集的資訊就是資料洩漏，測試分數會失去參考價值。' },
    { id: 'q4', prompt: '相關係數接近 0 代表什麼？', options: ['兩欄完全無關', '兩欄沒有明顯的直線關係', '資料有錯'], answer: 1, explanation: '相關係數只量直線關係，曲線關係也可能讓它接近 0。' },
  ],
  ml: mlContent(),
});

// ENG-ML6a: a table for the feature steps.
/** 60 days from 2026-03-02 (a Monday): a memo, a temperature, a kind, a store code, and sales that the weekend, the temperature's square and the memo explain. */
export function lunchShop(): MlDataset {
  const u = mulberry32(7), rows: Cell[][] = [];
  for (let i = 0; i < 60; i++) {
    const day = dayNumber(2026, 3, 2) + i, date = civil(day), weekend = i % 7 >= 5;
    const temp = Math.round((14 + 16 * u()) * 10) / 10, event = u() < 0.25, kind = u() < 0.5 ? '甲' : '乙', code = `S${1 + Math.floor(u() * 12)}`;
    const sold = Math.round(90 - 0.4 * (temp - 22) * (temp - 22) - (weekend ? 30 : 0) + (event ? 20 : 0) + (kind === '甲' ? 6 : 0) + 8 * (u() - 0.5));
    rows.push([date, event ? '附近 有 活動' : '一般 日子', temp, kind, code, sold]);
  }
  return { id: 'shop', title: '小店', note: '每一列是一天。', columns: [
    { id: 'date', label: '日期', type: 'text' }, { id: 'memo', label: '備註', type: 'text' }, { id: 'temp', label: '氣溫', type: 'number', decimals: 1 },
    { id: 'kind', label: '便當', type: 'category', values: ['甲', '乙'] }, { id: 'code', label: '分店', type: 'category', values: Array.from({ length: 12 }, (_, i) => `S${i + 1}`) },
    { id: 'sold', label: '銷量', type: 'number' }], rows };
}
/** The date of a day number, for the fixture (the engine never needs this direction). */
export function civil(z: number): string {
  z += 719468;
  const era = Math.floor(z / 146097), doe = z - era * 146097, yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp < 10 ? mp + 3 : mp - 9;
  return `${yoe + era * 400 + (m <= 2 ? 1 : 0)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
export const shopSplit = { test: 0.25, validation: 0.25, seed: 3 };
/** Every kind of step on the shop. */
export const shopFeatures = (patch: Partial<FeatureSet> = {}): FeatureSet => ({ target: 'sold', split: shopSplit, fitOn: 'train', steps: [
  { id: 'weekday', label: '星期', kind: 'date', from: 'date', part: 'weekday' },
  { id: 'weekend', label: '週末', kind: 'date', from: 'date', part: 'weekend' },
  { id: 'month', label: '月份', kind: 'date', from: 'date', part: 'month' },
  { id: 'words', label: '備註詞數', kind: 'words', from: 'memo' },
  { id: 'event', label: '有活動', kind: 'contains', from: 'memo', word: '活動' },
  { id: 'band', label: '氣溫組', kind: 'bins', from: 'temp', method: 'quantile', bins: 4 },
  { id: 'warm', label: '氣溫×甲', kind: 'product', of: ['temp', 'kind=甲'] },
  { id: 'store', label: '分店編碼', kind: 'target', from: 'code', smoothing: 5 },
], ...patch });

// ---- ENG-ML7a -----------------------------------------------------------------------------------------------------
/** 90 made-up shoppers of three kinds, which only the kind column (not clustered) names. */
export const shoppers = (): MlDataset => ({
  id: 'shoppers', title: '九十位顧客', note: '每一列是一位顧客；',
  columns: [
    { id: 'kind', label: '種類', type: 'category', values: ['常客', '逛逛', '收藏'] },
    { id: 'visits', label: '來店', type: 'number', unit: '次', decimals: 1 },
    { id: 'spend', label: '花費', type: 'number', unit: '元' },
  ],
  recipe: { seed: 20261216, count: 90, columns: {
    kind: { kind: 'pick', weights: { 常客: 1, 逛逛: 1, 收藏: 1 } },
    visits: { kind: 'linear', intercept: 0, terms: { kind: { 常客: 9, 逛逛: 3.5, 收藏: 2 } }, noise: 0.8 },
    spend: { kind: 'linear', intercept: 0, terms: { kind: { 常客: 320, 逛逛: 340, 收藏: 1150 } }, noise: 60 },
  } },
});
export const shopping = (patch: Partial<ClusterSpec> = {}): ClusterSpec => ({ features: ['visits', 'spend'], scale: 'standard', k: 3, init: { rows: [1, 2, 3] }, ...patch });
/** ENG-ML7c: 70 made-up parcels, five measures in different units driven by two hidden sizes, so two components keep most. */
export function parcels(seed = 20261218): MlDataset {
  const u = mulberry32(seed), draw = () => u() + u() + u() + u() - 2, at = (v: number, s: number) => Math.round(v * s) / s, rows: Cell[][] = [];
  for (let i = 0; i < 70; i++) {
    const big = draw(), dense = draw();
    rows.push([at(40 + 12 * big + 2 * draw(), 1000), at(25 + 7 * big + 1.5 * draw(), 1000), at(3 + 0.9 * big + 1.1 * dense + 0.2 * draw(), 1000), at(120 + 30 * dense + 9 * draw(), 1000), at(9 - 2 * big + 1.5 * dense + 0.8 * draw(), 1000)]);
  }
  const column = (id: string, label: string, unit: string) => ({ id, label, type: 'number' as const, unit, decimals: 3 });
  return { id: 'parcels', title: '七十件包裹', note: '每一列是一件包裹的量測；', rows,
    columns: [column('length', '長', '公分'), column('width', '寬', '公分'), column('weight', '重量', '公斤'), column('fee', '運費', '元'), column('days', '天數', '天')] };
}
/**
 * ENG-ML7b: 68 made-up walkers on two interleaved paths (an arch and a bowl, only + − ×) and 8 strays, to three decimals.
 * The values are continuous enough that no two merges of any linkage tie and no pair of points is near the eps tried.
 */
export function walkers(seed = 20261217): MlDataset {
  const u = mulberry32(seed), noise = () => (u() + u() + u() - 1.5) * 0.3, at = (v: number) => Math.round(v * 1000) / 1000, rows: Cell[][] = [];
  for (let i = 0; i < 30; i++) { const t = u(), s = 2 * t - 1; rows.push([at(2 + 6 * t + noise()), at(6 - 4 * s * s + noise())]); }
  for (let i = 0; i < 30; i++) { const t = u(), s = 2 * t - 1; rows.push([at(5 + 6 * t + noise()), at(1 + 4 * s * s + noise())]); }
  for (let i = 0; i < 8; i++) rows.push([at(u() * 13), at(u() * 8)]);
  return { id: 'walkers', title: '六十八位散步的人', note: '每一列是一位散步的人在地圖上的位置（公里）；', rows,
    columns: [{ id: 'x', label: '東西向', type: 'number', unit: '公里', decimals: 3 }, { id: 'y', label: '南北向', type: 'number', unit: '公里', decimals: 3 }] };
}

/** ENG-ML9a: 120 sign-ups for a talk, with gaps in two number columns and a way of signing up that some folds never see. */
export const signups = (over: Partial<MlDataset> = {}): MlDataset => ({
  id: 'signups', title: '報名', note: '每一列是一筆報名。',
  columns: [
    { id: 'ahead', label: '提前幾天', type: 'number', unit: '天' }, { id: 'km', label: '距離', type: 'number', unit: '公里', decimals: 1 }, { id: 'age', label: '年齡', type: 'number', unit: '歲' },
    { id: 'way', label: '管道', type: 'category', values: ['網站', '電話', '團體'] }, { id: 'sky', label: '天氣', type: 'category', values: ['晴', '陰', '雨'] }, { id: 'came', label: '到場', type: 'category', values: ['沒來', '有來'] },
  ],
  recipe: {
    seed: 231, count: 120,
    columns: {
      ahead: { kind: 'uniform', min: 0, max: 30 }, km: { kind: 'uniform', min: 0.2, max: 15 }, age: { kind: 'normal', mean: 42, sd: 14, min: 16, max: 80 },
      way: { kind: 'pick', weights: { 網站: 60, 電話: 37, 團體: 3 } }, sky: { kind: 'pick', weights: { 晴: 5, 陰: 3, 雨: 2 } },
      came: { kind: 'threshold', at: 0, above: '有來', below: '沒來', intercept: 3.2, terms: { ahead: -0.07, km: -0.22, way: { 網站: -0.5, 電話: 0.6, 團體: 1 }, sky: { 晴: 0.5, 陰: 0, 雨: -1.3 } }, noise: 1 },
    },
    edits: [...[4, 11, 19, 27, 38, 46, 59, 63, 77, 88, 101, 115].map(row => ({ row, column: 'km', value: null })), ...[7, 23, 41, 52, 70, 84, 96, 109].map(row => ({ row, column: 'age', value: null }))],
  },
  ...over,
});
export const signupPipe = (over: Partial<PipeSpec> = {}): PipeSpec => ({ target: 'came', split: { test: 0.25, seed: 1 }, numbers: ['ahead', 'km', 'age'], fill: 'median', scale: 'standard', categories: ['way', 'sky'], model: { kind: 'logistic', c: 1 }, ...over });
/** 40 rows of nothing but chance: eleven number columns and a coin. */
export const chance = (seed = 5): MlDataset => ({
  id: 'chance', title: '純運氣', note: '每一列是一個人。',
  columns: [...Array.from({ length: 11 }, (_, i) => ({ id: `c${i + 1}`, label: `第${i + 1}欄`, type: 'number' as const, decimals: 1 })), { id: 'won', label: '中獎', type: 'category', values: ['否', '是'] }],
  recipe: { seed, count: 40, columns: { ...Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`c${i + 1}`, { kind: 'normal' as const, mean: 50, sd: 10 }])), won: { kind: 'pick', weights: { 否: 1, 是: 1 } } } },
});
export const chancePipe = (over: Partial<PipeSpec> = {}): PipeSpec => ({ target: 'won', split: { test: 0.2, seed: 1 }, numbers: Array.from({ length: 11 }, (_, i) => `c${i + 1}`), fill: 'mean', scale: 'standard', categories: [], keep: 2, model: { kind: 'logistic', c: 1 }, ...over });
/** ENG-ML9b: 160 loans of a tool library. ticket is a random number that means nothing, call is made after a tool is late (a leak), elder is not a feature but goes with area. */
export const loans = (over: Partial<MlDataset> = {}): MlDataset => ({
  id: 'loans', title: '工具借用', note: '每一列是一次借用。',
  columns: [
    { id: 'past', label: '過去逾期', type: 'number', unit: '次' }, { id: 'days', label: '借用天數', type: 'number', unit: '天' }, { id: 'price', label: '工具價格', type: 'number', unit: '元' }, { id: 'ticket', label: '借用單號', type: 'number' },
    { id: 'area', label: '住處', type: 'category', values: ['港區', '山區'] }, { id: 'elder', label: '年齡層', type: 'category', values: ['未滿 65', '65 以上'] }, { id: 'late', label: '歸還', type: 'category', values: ['準時', '逾期'] }, { id: 'call', label: '催還電話', type: 'category', values: ['沒打', '打過'] },
  ],
  recipe: {
    seed: 6, count: 160,
    columns: {
      past: { kind: 'uniform', min: 0, max: 5 }, days: { kind: 'uniform', min: 1, max: 14 }, price: { kind: 'normal', mean: 1800, sd: 700, min: 200 }, ticket: { kind: 'uniform', min: 1000, max: 9999 }, area: { kind: 'pick', weights: { 港區: 60, 山區: 40 } },
      elder: { kind: 'threshold', at: 0, above: '65 以上', below: '未滿 65', intercept: -0.85, terms: { area: { 港區: 0, 山區: 1.25 } }, noise: 1 },
      late: { kind: 'threshold', at: 0, above: '逾期', below: '準時', intercept: -3.1, terms: { past: 0.5, days: 0.13, area: { 港區: 0, 山區: 1.1 } }, noise: 0.8 },
      call: { kind: 'threshold', at: 0, above: '打過', below: '沒打', intercept: -1.6, terms: { late: { 準時: 0, 逾期: 3.4 } }, noise: 1 },
    },
  },
  ...over,
});
export const loanPipe = (over: Partial<PipeSpec> = {}): PipeSpec => ({ target: 'late', split: { test: 0.3, seed: 1 }, numbers: ['past', 'days', 'price', 'ticket'], fill: 'median', scale: 'standard', categories: ['area'], model: { kind: 'logistic', c: 1 }, ...over });
