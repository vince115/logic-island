import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import type { MlDataset } from '@/lib/ml/data';
import type { MlExercise, MlLessonContent } from '@/lib/ml/lesson';
import type { PrepSpec } from '@/lib/ml/prep';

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
/** An ML04-shaped lesson. The machine-learning island is not a curriculum island yet, hence the casts. */
export const mlMeta = (patch: Partial<LessonMeta> = {}): LessonMeta => ({
  lessonId: 'ML04' as LessonMeta['lessonId'], islandId: 'machine-learning' as LessonMeta['islandId'], slug: 'data-preprocessing', title: '資料前處理與資料切分',
  summary: '把一份有問題的資料整理成可以訓練的樣子（測試用）。', learningObjectives: ['找出資料的問題', '處理缺值與縮放', '切分訓練集與測試集'], difficulty: 'Beginner', estimatedMinutes: 45,
  prerequisites: [], concepts: ['缺失值插補', '資料洩漏'], apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0',
  capabilities: ['ml-explorer'], activity: 'data-explorer', ...patch,
});
export const mlLesson = (): LessonContent => ({
  lessonId: 'ML04' as LessonContent['lessonId'],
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
