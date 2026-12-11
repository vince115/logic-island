import type { LessonContent } from '../schema';
import type { FeatureSet } from '@/lib/ml/features';
import type { MlDataset } from '@/lib/ml/data';
import type { RegressionSpec } from '@/lib/ml/regression';

const code = String.raw;

/**
 * ML15 特徵工程 (python-code + data-explorer's feature explorer, science environment). Two made-up tables of 港邊便當, the
 * lunch shop next to 港邊書店: 112 days of lunch sales whose date and memo are text, and 90 delivery orders whose
 * neighbourhood code has 31 values. The explorers' numbers come from src/lib/ml/features.ts; the programs make their
 * own rows and are run by tests/python-science.test.ts.
 */
const lunch: MlDataset = {
  id: 'ml15-lunch', title: '港邊便當的 112 天', note: '每一列是一天：日期、店員的備註（詞與詞之間用空白隔開）、中午的氣溫、天氣、有沒有促銷，以及賣出幾個便當；',
  columns: [
    { id: 'date', label: '日期', type: 'text' },
    { id: 'memo', label: '備註', type: 'text' },
    { id: 'temp', label: '氣溫', type: 'number', unit: '°C', decimals: 1 },
    { id: 'weather', label: '天氣', type: 'category', values: ['晴', '陰', '雨'] },
    { id: 'promo', label: '促銷', type: 'category', values: ['無', '有'] },
    { id: 'sold', label: '賣出', type: 'number', unit: '個' },
  ],
  rows: [
    ['2026-03-02', '一般', 17.0, '晴', '無', 102], ['2026-03-03', '附近 有 活動', 23.6, '晴', '無', 153],
    ['2026-03-04', '外送 單 比較 多', 24.3, '晴', '無', 133], ['2026-03-05', '廟口 活動', 26.5, '陰', '無', 154],
    ['2026-03-06', '天氣 不錯', 20.6, '晴', '無', 122], ['2026-03-07', '學校 運動會 活動', 16.0, '陰', '無', 79],
    ['2026-03-08', '隔壁 在 裝修', 31.3, '晴', '無', 75], ['2026-03-09', '外送 單 比較 多', 19.2, '雨', '無', 102],
    ['2026-03-10', '公園 市集 活動 人 很 多', 22.8, '陰', '無', 148], ['2026-03-11', '今天 很 安靜', 23.7, '晴', '無', 133],
    ['2026-03-12', '今天 很 安靜', 20.2, '陰', '無', 121], ['2026-03-13', '天氣 不錯', 28.2, '陰', '無', 104],
    ['2026-03-14', '今天 很 安靜', 30.0, '晴', '無', 65], ['2026-03-15', '附近 停車 不太 方便', 28.9, '陰', '有', 106],
    ['2026-03-16', '附近 有 活動', 18.8, '晴', '無', 127], ['2026-03-17', '天氣 不錯', 29.9, '雨', '無', 100],
    ['2026-03-18', '一般', 27.5, '晴', '無', 120], ['2026-03-19', '公園 市集 活動 人 很 多', 26.9, '陰', '無', 133],
    ['2026-03-20', '隔壁 在 裝修', 17.6, '晴', '無', 109], ['2026-03-21', '隔壁 在 裝修', 24.5, '晴', '無', 97],
    ['2026-03-22', '隔壁 在 裝修', 31.0, '晴', '無', 59], ['2026-03-23', '隔壁 在 裝修', 24.8, '雨', '無', 124],
    ['2026-03-24', '外送 單 比較 多', 29.8, '陰', '無', 111], ['2026-03-25', '天氣 不錯', 21.3, '晴', '無', 137],
    ['2026-03-26', '天氣 不錯', 25.4, '晴', '無', 138], ['2026-03-27', '外送 單 比較 多', 18.4, '陰', '無', 105],
    ['2026-03-28', '附近 有 活動', 18.9, '雨', '有', 118], ['2026-03-29', '學校 運動會 活動', 19.3, '陰', '無', 106],
    ['2026-03-30', '公園 市集 活動 人 很 多', 26.9, '雨', '無', 135], ['2026-03-31', '附近 停車 不太 方便', 16.4, '陰', '有', 107],
    ['2026-04-01', '今天 很 安靜', 24.7, '晴', '有', 125], ['2026-04-02', '今天 很 安靜', 26.9, '晴', '有', 140],
    ['2026-04-03', '天氣 不錯', 21.8, '陰', '無', 128], ['2026-04-04', '附近 停車 不太 方便', 23.0, '雨', '無', 84],
    ['2026-04-05', '隔壁 在 裝修', 21.3, '陰', '無', 90], ['2026-04-06', '附近 停車 不太 方便', 27.1, '陰', '無', 115],
    ['2026-04-07', '一般', 26.9, '陰', '無', 125], ['2026-04-08', '一般', 30.1, '陰', '無', 96],
    ['2026-04-09', '一般', 27.7, '晴', '無', 122], ['2026-04-10', '今天 很 安靜', 17.5, '雨', '無', 94],
    ['2026-04-11', '一般', 26.7, '晴', '無', 93], ['2026-04-12', '外送 單 比較 多', 29.3, '晴', '無', 83],
    ['2026-04-13', '附近 有 活動', 30.6, '晴', '無', 126], ['2026-04-14', '附近 停車 不太 方便', 30.5, '晴', '無', 99],
    ['2026-04-15', '一般', 22.6, '陰', '無', 122], ['2026-04-16', '附近 停車 不太 方便', 21.5, '陰', '無', 122],
    ['2026-04-17', '學校 運動會 活動', 21.2, '晴', '無', 149], ['2026-04-18', '一般', 30.0, '雨', '有', 101],
    ['2026-04-19', '今天 很 安靜', 25.7, '晴', '無', 91], ['2026-04-20', '今天 很 安靜', 29.2, '雨', '無', 99],
    ['2026-04-21', '一般', 25.0, '晴', '無', 129], ['2026-04-22', '廟口 活動', 26.8, '晴', '有', 160],
    ['2026-04-23', '一般', 31.8, '陰', '無', 82], ['2026-04-24', '外送 單 比較 多', 16.6, '晴', '無', 103],
    ['2026-04-25', '外送 單 比較 多', 28.7, '陰', '無', 76], ['2026-04-26', '天氣 不錯', 32.4, '晴', '無', 46],
    ['2026-04-27', '附近 停車 不太 方便', 16.3, '晴', '無', 93], ['2026-04-28', '隔壁 在 裝修', 17.5, '雨', '有', 107],
    ['2026-04-29', '一般', 27.9, '晴', '無', 127], ['2026-04-30', '公園 市集 活動 人 很 多', 18.1, '晴', '無', 130],
    ['2026-05-01', '天氣 不錯', 22.6, '晴', '有', 131], ['2026-05-02', '一般', 20.7, '晴', '無', 88],
    ['2026-05-03', '學校 運動會 活動', 27.4, '晴', '無', 95], ['2026-05-04', '天氣 不錯', 27.9, '晴', '無', 115],
    ['2026-05-05', '一般', 16.9, '晴', '無', 102], ['2026-05-06', '隔壁 在 裝修', 28.4, '晴', '無', 123],
    ['2026-05-07', '天氣 不錯', 23.5, '晴', '無', 132], ['2026-05-08', '附近 停車 不太 方便', 24.1, '雨', '有', 110],
    ['2026-05-09', '廟口 活動', 19.1, '陰', '無', 106], ['2026-05-10', '一般', 15.8, '晴', '無', 66],
    ['2026-05-11', '今天 很 安靜', 18.8, '雨', '無', 101], ['2026-05-12', '公園 市集 活動 人 很 多', 32.1, '陰', '有', 128],
    ['2026-05-13', '附近 停車 不太 方便', 28.0, '陰', '無', 118], ['2026-05-14', '學校 運動會 活動', 21.8, '晴', '無', 144],
    ['2026-05-15', '附近 停車 不太 方便', 27.6, '晴', '無', 132], ['2026-05-16', '今天 很 安靜', 18.1, '晴', '無', 85],
    ['2026-05-17', '外送 單 比較 多', 27.0, '雨', '有', 117], ['2026-05-18', '一般', 16.4, '晴', '無', 86],
    ['2026-05-19', '公園 市集 活動 人 很 多', 23.2, '晴', '有', 163], ['2026-05-20', '今天 很 安靜', 22.6, '晴', '無', 130],
    ['2026-05-21', '外送 單 比較 多', 24.1, '晴', '無', 131], ['2026-05-22', '公園 市集 活動 人 很 多', 31.7, '晴', '無', 113],
    ['2026-05-23', '一般', 25.1, '晴', '無', 101], ['2026-05-24', '學校 運動會 活動', 16.2, '晴', '無', 86],
    ['2026-05-25', '廟口 活動', 24.0, '陰', '無', 155], ['2026-05-26', '天氣 不錯', 21.4, '晴', '有', 139],
    ['2026-05-27', '一般', 16.3, '陰', '無', 93], ['2026-05-28', '天氣 不錯', 17.5, '晴', '有', 101],
    ['2026-05-29', '天氣 不錯', 28.5, '晴', '無', 118], ['2026-05-30', '學校 運動會 活動', 18.3, '晴', '無', 94],
    ['2026-05-31', '天氣 不錯', 17.4, '陰', '無', 69], ['2026-06-01', '學校 運動會 活動', 22.3, '陰', '無', 155],
    ['2026-06-02', '天氣 不錯', 16.4, '晴', '無', 103], ['2026-06-03', '今天 很 安靜', 22.3, '雨', '無', 117],
    ['2026-06-04', '附近 有 活動', 30.2, '晴', '無', 132], ['2026-06-05', '附近 有 活動', 19.8, '雨', '無', 130],
    ['2026-06-06', '廟口 活動', 20.0, '晴', '無', 114], ['2026-06-07', '附近 有 活動', 15.6, '陰', '有', 118],
    ['2026-06-08', '附近 停車 不太 方便', 24.3, '雨', '無', 115], ['2026-06-09', '一般', 16.6, '晴', '無', 110],
    ['2026-06-10', '今天 很 安靜', 24.5, '陰', '無', 136], ['2026-06-11', '隔壁 在 裝修', 29.5, '陰', '無', 109],
    ['2026-06-12', '隔壁 在 裝修', 18.8, '晴', '無', 123], ['2026-06-13', '天氣 不錯', 29.2, '雨', '無', 62],
    ['2026-06-14', '天氣 不錯', 16.5, '雨', '無', 34], ['2026-06-15', '一般', 31.8, '陰', '無', 96],
    ['2026-06-16', '天氣 不錯', 24.0, '晴', '有', 140], ['2026-06-17', '一般', 16.6, '晴', '無', 115],
    ['2026-06-18', '今天 很 安靜', 22.8, '晴', '有', 144], ['2026-06-19', '附近 停車 不太 方便', 23.4, '雨', '無', 110],
    ['2026-06-20', '學校 運動會 活動', 23.4, '晴', '無', 125], ['2026-06-21', '隔壁 在 裝修', 23.6, '晴', '有', 137],
  ],
};
const orders: MlDataset = {
  id: 'ml15-orders', title: '90 張外送單', note: '每一列是一張外送單：店到顧客家幾公里、顧客住的社區（代碼），以及從出餐到送達花了幾分鐘；',
  columns: [
    { id: 'distance', label: '距離', type: 'number', unit: '公里', decimals: 1 },
    { id: 'area', label: '社區', type: 'category', values: ['C01', 'C02', 'C03', 'C05', 'C06', 'C07', 'C08', 'C09', 'C11', 'C13', 'C15', 'C18', 'C19', 'C23', 'C24', 'C26', 'C28', 'C29', 'C30', 'C31', 'C32', 'C33', 'C34', 'C35', 'C36', 'C39', 'C40', 'C41', 'C42', 'C44', 'C45'] },
    { id: 'minutes', label: '送達', type: 'number', unit: '分鐘' },
  ],
  rows: [
    [4.2, 'C24', 27], [5.6, 'C09', 42], [2.0, 'C07', 12], [3.4, 'C11', 29], [2.8, 'C06', 24],
    [6.0, 'C39', 35], [5.3, 'C29', 32], [1.5, 'C31', 15], [3.5, 'C42', 28], [2.8, 'C03', 30],
    [4.2, 'C11', 29], [4.4, 'C13', 33], [4.7, 'C19', 39], [3.3, 'C34', 29], [5.3, 'C26', 39],
    [0.5, 'C44', 10], [4.3, 'C33', 30], [5.3, 'C32', 39], [3.6, 'C29', 25], [4.2, 'C18', 26],
    [3.1, 'C35', 26], [5.2, 'C29', 35], [2.7, 'C32', 18], [0.9, 'C33', 19], [5.8, 'C39', 35],
    [5.4, 'C05', 33], [2.6, 'C13', 22], [3.2, 'C08', 24], [0.6, 'C33', 12], [2.9, 'C26', 19],
    [5.4, 'C15', 30], [1.4, 'C29', 12], [5.4, 'C40', 32], [5.4, 'C32', 31], [4.4, 'C24', 26],
    [4.0, 'C26', 28], [4.1, 'C19', 28], [3.3, 'C32', 32], [5.6, 'C26', 39], [0.6, 'C07', 17],
    [1.8, 'C45', 20], [3.8, 'C09', 32], [1.7, 'C36', 20], [4.9, 'C26', 36], [3.2, 'C41', 25],
    [1.5, 'C30', 20], [5.5, 'C41', 36], [2.3, 'C32', 21], [4.9, 'C07', 35], [2.6, 'C28', 22],
    [4.6, 'C36', 34], [5.3, 'C11', 40], [4.8, 'C32', 33], [3.5, 'C33', 34], [6.0, 'C09', 36],
    [5.3, 'C32', 28], [2.7, 'C03', 21], [2.9, 'C26', 23], [5.7, 'C05', 38], [2.3, 'C42', 27],
    [3.0, 'C01', 25], [4.9, 'C32', 33], [3.9, 'C23', 31], [2.8, 'C36', 21], [4.1, 'C11', 27],
    [2.2, 'C11', 21], [3.8, 'C33', 28], [2.1, 'C32', 18], [1.8, 'C05', 9], [2.1, 'C33', 27],
    [5.8, 'C35', 42], [4.7, 'C03', 37], [4.0, 'C24', 28], [5.8, 'C03', 40], [3.1, 'C24', 23],
    [1.6, 'C31', 15], [3.3, 'C40', 26], [5.4, 'C09', 26], [4.5, 'C11', 30], [1.0, 'C05', 16],
    [0.8, 'C02', 11], [2.5, 'C34', 21], [4.8, 'C39', 30], [3.4, 'C29', 28], [1.0, 'C28', 17],
    [4.5, 'C31', 29], [2.1, 'C33', 25], [2.5, 'C13', 21], [1.3, 'C36', 15], [2.7, 'C32', 21],
  ],
};

const days = { test: 0.2, validation: 0.2, seed: 3 }, trips = { test: 0.25, validation: 0.25, seed: 3 };
/** The new columns of the lunch table: every one is learned from the training rows. */
const made: FeatureSet = {
  target: 'sold', split: days, fitOn: 'train',
  steps: [
    { id: 'weekday', label: '星期', kind: 'date', from: 'date', part: 'weekday' },
    { id: 'weekend', label: '週末', kind: 'date', from: 'date', part: 'weekend' },
    { id: 'month', label: '月份', kind: 'date', from: 'date', part: 'month' },
    { id: 'words', label: '備註的詞數', kind: 'words', from: 'memo' },
    { id: 'event', label: '有活動', kind: 'contains', from: 'memo', word: '活動' },
    { id: 'band', label: '氣溫組', kind: 'bins', from: 'temp', method: 'quantile', bins: 4 },
    { id: 'treat', label: '週末促銷', kind: 'product', of: ['promo=有', 'weekend=週末'] },
  ],
};
/** The neighbourhood's target encoding, from the training rows or (the leak) from every row. */
const coded = (smoothing: number, fitOn: FeatureSet['fitOn'] = 'train'): FeatureSet => ({
  target: 'minutes', split: trips, fitOn, steps: [{ id: 'coded', label: '社區的編碼', kind: 'target', from: 'area', smoothing }],
});
const sales = (features: string[], model: RegressionSpec['model'] = { kind: 'ols' }): RegressionSpec => ({ features, target: 'sold', split: days, scale: 'standard', model });
const trip = (features: string[]): RegressionSpec => ({ features, target: 'minutes', split: trips, scale: 'standard', model: { kind: 'ols' } });
const raw = ['temp', 'weather', 'promo'], every = ['temp', 'weather', 'promo', 'weekend', 'event', 'band', 'treat', 'words', 'month'];

export const ML15: LessonContent = {
  lessonId: 'ML15',
  motivation: '港邊書店隔壁的「港邊便當」每天早上要決定中午做幾個便當：做太多要丟掉，做太少客人白跑一趟。老闆娘記了 112 天的帳：日期、店員隨手寫的一句備註、中午的氣溫、天氣、有沒有促銷，以及賣出幾個。把這些欄位直接交給線性迴歸，驗證集的誤差比「每天都猜平均」還大。資料一樣，差別在我們怎麼把它變成模型用得上的數字，這叫特徵工程（feature engineering）。這一課從日期與文字取出特徵，用分箱與交互作用描出彎曲的、要一起看的關係，用目標編碼處理有幾十個值的類別，也看它怎麼不小心洩漏答案，最後比較三種挑選特徵的方法。',
  sections: [
    {
      id: 'ml15-raw', title: '模型只看得懂數字',
      blocks: [
        { type: 'p', text: '先看老闆娘的帳本。日期是像「2026-03-02」這樣的文字；備註是店員記下的幾個詞，詞和詞之間用空白隔開，例如「附近 有 活動」；氣溫是數字；天氣分晴、陰、雨；促銷分有、無；最後一欄是那天中午賣出幾個便當，也就是要預測的目標。' },
        { type: 'p', text: 'ML04 學過把類別欄做 one-hot 編碼，天氣和促銷可以直接用。日期和備註是文字，線性迴歸不知道怎麼用，只好先丟掉。剩下氣溫、天氣、促銷三個特徵。頁面用種子 3 把 112 天隨機分成訓練集 68 天、驗證集 22 天、測試集 22 天，特徵都先標準化，再訓練 ML05 的線性迴歸，用 RMSE（預測和實際差多少個便當）評分。結果是：訓練集 RMSE 20.29 個，驗證集 28.78 個，R² 是 −0.03。R² 小於 0 的意思是：還不如每天都猜訓練集的平均。' },
        { type: 'p', text: '問題不在模型，而在特徵。老闆娘心裡其實有數：週末附近的公司放假，便當賣得少；附近有活動，人就多；太冷、太熱都沒有人想吃便當。這些知識藏在日期、備註和氣溫的「形狀」裡，模型自己挖不出來，要我們動手把它們做成新的欄。這一課做的每一個新欄，都要先回答兩個問題：' },
        { type: 'list', ordered: true, items: [
          '預測的當下，這個資訊知道嗎？早上決定要做幾個便當時，「今天是星期幾」知道；「今天中午實際賣了幾杯飲料」不知道。',
          '做這個欄需要從資料學什麼嗎？如果要（例如分組的邊界、每個類別的平均），只能從訓練集學，再套用到驗證集和測試集。',
        ] },
        { type: 'p', text: '在瀏覽器互動「做出新的欄」的「資料表」裡，表格最右邊多了七欄，欄名旁邊標著「新」：星期、週末、月份、備註的詞數、有活動、氣溫組、週末促銷。原本的六欄一個字都沒改，新欄全部是從它們算出來的。接下來幾節會一個一個說明它們怎麼來的。' },
        { type: 'example', id: 'ml15-x-made' },
      ],
    },
    {
      id: 'ml15-dates', title: '從日期與備註取出特徵',
      blocks: [
        { type: 'p', text: '日期本身是一串字，對模型沒有意義；從它算出來的「星期幾」「是不是週末」「幾月」才有意義。pandas 用 `pd.to_datetime` 把字串變成日期，再用 `.dt.day_of_week` 取出星期（星期一是 0，星期日是 6），用 `.dt.month` 取出月份。' },
        { type: 'p', text: '備註最簡單的兩種用法是：數一數有幾個詞，或者檢查有沒有某一個詞。`str.split()` 依空白切開，`.str.len()` 就是詞數；檢查「活動」這個詞在不在切出來的詞裡，就得到 0 或 1。注意是整個詞相同才算，「活動中心」不是「活動」。ML10 的詞袋模型是更完整的做法，每個詞都變成一欄。' },
        { type: 'example', id: 'ml15-e-dates' },
        { type: 'p', text: '3 月 7 日、8 日是星期六、星期日（5、6），週末那一欄是 1。兩天的備註都有「活動」，詞數是 3 和 6。下面在瀏覽器裡一次加一個新欄，看驗證集的 RMSE 怎麼變。打開「做出新的欄」的「比較特徵組合」，照順序做：' },
        { type: 'list', ordered: true, items: [
          '一開始勾的是氣溫、天氣、促銷：驗證集 RMSE 28.78。',
          '勾「週末（新）」：降到 19.91，少了將近 9 個。',
          '取消週末，改勾「星期（新）」：21.04，反而比只用週末差。星期有 7 個值，one-hot 成 6 欄；訓練集每個星期幾只有 7 到 12 天，多出來的欄學到的大多是巧合。',
          '星期和週末一起勾：頁面說模型訓練不起來。星期六、星期日那兩欄加起來就是週末，兩個特徵重複了，線性迴歸分不出該把功勞給誰。',
          '只留週末，再勾「有活動（新）」：17.25。',
          '把「有活動」換成「備註的詞數（新）」：20.27。有活動的那幾天，店員的備註通常寫得比較長，所以詞數和活動有關，但只是一條間接的線索。',
        ] },
        { type: 'table', head: ['分組（訓練集 68 天）', '天數', '平均賣出'], rows: [
          ['平日', '49', '122.8 個'],
          ['週末', '19', '98.7 個'],
          ['備註有「活動」', '20', '129.1 個'],
          ['備註沒有「活動」', '48', '110.7 個'],
        ] },
        { type: 'callout', tone: 'tip', title: '能說清楚的，就不要給一條間接的線索', text: '「週末」比「星期」好，「有活動」比「詞數」好，原因相同：它直接說出了影響銷量的那件事，模型只要學一個權重。特徵不是越多越好，越接近真正的原因越好。' },
      ],
    },
    {
      id: 'ml15-shape', title: '分箱與交互作用',
      blocks: [
        { type: 'p', text: '氣溫和銷量的關係不是一條直線：太冷、太熱都賣得少，二十幾度最好。線性迴歸只能給氣溫一個權重，往上斜或往下斜，兩頭總有一頭描不到。分箱（binning）把氣溫換成「落在第幾組」，再對組別做 one-hot，每一組就有自己的平均，彎曲的形狀也描得出來。' },
        { type: 'p', text: '切法有兩種。等寬（uniform）把最小值到最大值切成一樣寬的幾段；等量（quantile）照分位數切，讓每一組的訓練列一樣多。邊界只從訓練集學；驗證、測試的值落在哪一組，就照這些邊界分。比最小的邊界還小的放第一組，比最大的還大的放最後一組，剛好在邊界上的放上面那一組。scikit-learn 的 `KBinsDiscretizer` 就是這樣做的。' },
        { type: 'example', id: 'ml15-e-bins' },
        { type: 'p', text: '一條直線的測試 RMSE 是 13.98；切 2 組更差（14.15），因為兩組只描得出「左高右低」或「左低右高」，描不出中間高。4 組降到 9.82，8 組 7.69，20 組 6.96。但到了 30 組，訓練集還在變好（4.91），測試集卻變差了（7.22）：60 列訓練資料切成 30 組，每組只剩兩列，平均就是那兩列自己的答案。組數也是一個要用驗證集決定的超參數。' },
        { type: 'p', text: '在瀏覽器互動「氣溫切成幾組」裡看便當店的氣溫：' },
        { type: 'list', ordered: true, items: [
          '一開始是等量 4 組。邊界是 15.6、18.875、23.55、26.925、32.1 度（分位數落在兩天之間時取內插值），每組 17 天，平均賣出 102.6、126.8、130.0、105.0 個：中間兩組高，兩頭低。',
          '看最下面的表格：只用氣溫的直線，驗證集 RMSE 30.14；只用 4 組，26.89。',
          '把「怎麼切」改成「等寬」：邊界變成 15.6、19.725、23.85、27.975、32.1，每段一樣寬，驗證集 26.35。',
          '把組數拉到 10，等量、等寬都試試，比較訓練集和驗證集的差距。',
        ] },
        { type: 'example', id: 'ml15-x-groups' },
        { type: 'p', text: '回到「做出新的欄」，表格裡的「氣溫組」就是等量 4 組。在「比較特徵組合」維持週末、有活動，把氣溫換成氣溫組：驗證集從 17.25 降到 12.73。氣溫和氣溫組都勾是 11.95，留著原本的氣溫還多描到一點組內的差別。' },
        { type: 'p', text: '再看促銷。訓練集裡，平日沒有促銷平均賣 119.6 個，有促銷 135.3 個，多 15.7 個；週末沒有促銷 91.7 個，有促銷 118.2 個，多 26.5 個。週末來的大多是住附近的人，看到特價才出門，所以促銷在週末特別有用。可是線性模型的「促銷」只有一個權重，平日、週末都加一樣多。' },
        { type: 'p', text: '要讓它在週末多加一點，就做一個新欄：促銷 × 週末，兩個都是時為 1，否則為 0。這種把兩個特徵相乘的新欄叫交互作用（interaction）特徵。模型給它的權重，就是「週末促銷比平日促銷多出來的那一份」。下面的範例用一份已知答案的資料檢查：真正的效果是促銷 +8、週末促銷再 +24。' },
        { type: 'example', id: 'ml15-e-cross' },
        { type: 'p', text: '沒有交互作用時，促銷的權重是 21.2，介於 8 和 32 之間，平日、週末都猜錯；加上交互作用，三個權重變成 −30.6、8.6、23.6，非常接近真正的 −30、8、24，RMSE 從 7.60 降到 4.80。回到「做出新的欄」，在氣溫組、天氣、促銷、週末、有活動之外再勾「週末促銷（新）」：驗證集 10.22。從一開始的 28.78 一路降到 10.22，模型始終是同一個線性迴歸，變的只有特徵。' },
        { type: 'callout', tone: 'note', title: '樹不太需要這些', text: 'ML11 到 ML13 的決策樹、森林與梯度提升，自己就會把氣溫切成幾段，也會先問「是不是週末」再問「有沒有促銷」，等於自己做了分箱與交互作用。線性迴歸、邏輯斯迴歸、SVM 這類模型就不會，特徵做得好不好，差別很大。' },
      ],
    },
    {
      id: 'ml15-target', title: '類別太多：目標編碼與洩漏',
      blocks: [
        { type: 'p', text: '便當店也接外送。老闆娘想估計每一張單要送多久，記下了 90 張外送單：店到顧客家幾公里、顧客住的社區（代碼），以及從出餐到送達花了幾分鐘。社區代碼有 31 個值，很多只出現一兩次。用種子 3 切成訓練集 44 張、驗證集 23 張、測試集 23 張之後，one-hot 要 30 欄，比一半的訓練單還多；而且有 4 張測試單的社區，在訓練集裡根本沒出現過。' },
        { type: 'p', text: '目標編碼（target encoding）用一欄就解決：把每一個社區換成「這個社區的訓練單平均送了幾分鐘」。可是只有一張單的社區，平均就是那一張單自己的答案，太相信它會過擬合。所以要加平滑（smoothing）：' },
        { type: 'list', items: [
          '編碼 ＝（這個社區的分鐘總和 ＋ m × 整體平均）÷（這個社區的張數 ＋ m）。',
          '可以想成先放 m 張「送了整體平均分鐘」的假單進去：張數少時，編碼被拉向整體平均；張數多時，幾乎就是自己的平均。m ＝ 0 就是不平滑。',
          '訓練集沒出現過的社區，直接用整體平均。',
        ] },
        { type: 'example', id: 'ml15-e-target' },
        { type: 'p', text: 'm ＝ 0 時，A 的編碼就是 A 的平均 22；C 只有一張 50 分鐘的單，編碼 50；沒見過的 D 用整體平均 30.33。m ＝ 2 時，A 被拉到 25.33，C 從 50 拉到 36.89。兩種算法和 scikit-learn 的 `TargetEncoder` 完全一樣。' },
        { type: 'callout', tone: 'warning', title: 'fit_transform 不是 fit 再 transform', text: '`TargetEncoder` 的 `fit_transform(X, y)` 對訓練集用「交叉擬合」：把訓練集分成幾折，每一列的編碼都用其他折算，不看它自己的答案，這是為了避免下面說的洩漏。`fit(X, y).transform(X)` 則會用到每一列自己的答案。這一課頁面上的編碼是後者，所以只拿它來編碼驗證集與測試集時才完全公平。' },
        { type: 'p', text: '在瀏覽器互動「外送要多久」的「目標編碼」裡，照順序做：' },
        { type: 'list', ordered: true, items: [
          'm ＝ 0。表格列出每個社區的訓練單張數、平均與編碼，整體平均是 25.55 分鐘。只用這一欄預測送達時間：訓練集 RMSE 5.36，驗證集 10.53，R² 是負的。訓練集看起來不錯，因為很多社區只有一兩張單，編碼幾乎就是它自己的答案。',
          '把 m 改成 20：只有 4 張單的 C32，從 30.25 被拉到 26.33，驗證集降到 9.41。',
          '改回 m ＝ 0，勾選「用全部的列（含測試集）來算平均」：頁面跳出警告，測試集 RMSE 從 10.82 變成 6.43。',
        ] },
        { type: 'example', id: 'ml15-x-orders' },
        { type: 'p', text: '測試集突然變準，不是模型變好了，而是每一張測試單的答案被算進了它自己社區的平均，等於把答案藏在特徵裡。真的上線時，新來的單還沒送到，不會有這個答案。這就是 ML04 說的資料洩漏；目標編碼特別容易犯，因為它本來就是「拿答案來做特徵」。' },
        { type: 'p', text: '再切到「比較特徵組合」：只用距離，驗證集 RMSE 3.22；加上社區的編碼（m ＝ 0），反而變成 3.76。送達時間大部分由距離決定，社區的影響很小，編碼帶進來的多半是雜訊。下面的範例更極端：社區完全沒有影響，誠實的編碼比「猜平均」還差，洩漏的編碼卻看起來好很多。' },
        { type: 'example', id: 'ml15-e-leak' },
        { type: 'p', text: '猜平均的測試 RMSE 是 5.44。只用訓練列做的編碼（m ＝ 0）是 6.10，比猜平均差，這才是真相；用全部的列做，變成 3.79，好得不像真的。平滑（m ＝ 5）讓誠實的分數好一點（5.71），但擋不住洩漏（3.96）。好得不像真的分數，先找洩漏。' },
      ],
    },
    {
      id: 'ml15-select', title: '特徵選擇：過濾、包裝與嵌入',
      blocks: [
        { type: 'p', text: '回到便當店。現在有 9 個候選特徵：氣溫、天氣、促銷、週末、有活動、氣溫組、週末促銷、備註的詞數、月份（星期和週末重複，不放）。9 個全放進去，驗證集 RMSE 是 10.99，比只放其中 5 個的 10.03 還差：多出來的特徵讓模型去背訓練資料。挑特徵有三類做法：' },
        { type: 'table', head: ['做法', '怎麼挑', '好處', '代價'], rows: [
          ['過濾法（filter）', '每個特徵各自和目標算相關係數或 F 統計量，留前幾名', '很快，不必訓練模型', '看不到兩個特徵重複，也看不到要一起才有用的特徵'],
          ['包裝法（wrapper）', '真的訓練模型，例如前向選擇：每一步加入讓驗證分數最好的一個', '看得到特徵之間的搭配', '要訓練很多次；挑太多步，驗證集也會被挑到過擬合'],
          ['嵌入法（embedded）', '訓練時順便挑，例如 ML07 的 Lasso 把用不到的權重壓成 0', '一次訓練就有答案', '要調 α；幾個特徵很像時，常常只任意留下一個'],
        ] },
        { type: 'p', text: '下面的範例用一份已知答案的資料比較三種做法：y 由 x0、x3 與 x1 · x2 這個乘積決定，另外放了一個幾乎就是 x0 的副本，和一個純雜訊。' },
        { type: 'example', id: 'ml15-e-select' },
        { type: 'p', text: '過濾法把「x0 副本」排在第二，因為它單獨看和 y 很相關，卻看不出它和 x0 是同一件事；x1、x2 單獨看都沒什麼用，只有乘起來的 x1·x2 才有用。前向選擇依序加入 x0、x1·x2、x3，驗證 RMSE 從 3.64 降到 1.00；之後再加只差在小數第三、四位：加入雜訊時少了 0.0004，這種差距是運氣，不是真的有用。Lasso 在 α ＝ 0.3 時拿掉了 x1、x2、副本和雜訊，留下的正好是真正的三個；α ＝ 3 太大，全部變成 0。' },
        { type: 'p', text: '在瀏覽器互動「挑特徵」的「特徵選擇」裡看便當店：' },
        { type: 'list', ordered: true, items: [
          '過濾法只比數值特徵。排第一的是「備註的詞數」，相關係數 0.240；氣溫只有 0.090，因為氣溫和銷量是彎的，相關係數只量得到直線的部分。',
          '前向選擇從「猜訓練集的平均」開始（驗證集 30.05），第 1 步加入週末（21.68），第 2 步氣溫組（17.82），第 3 步週末促銷（14.25），第 4 步天氣（12.31），第 5 步有活動（10.03）。之後每多加一個都變差，最好的是第 5 步；詞數最後才被加入。',
          'Lasso 的 α 選 1：天氣的「陰」和氣溫組的「第 4 組」權重變成 0。最熱的第 4 組和最冷的第 1 組平均差不多（105.0 和 102.6 個），第 1 組是參照的那一組，所以第 4 組的權重本來就接近 0。',
          'α 改成 3：12 個權重有 8 個變成 0，模型幾乎什麼都不學了。',
        ] },
        { type: 'example', id: 'ml15-x-select' },
        { type: 'p', text: '三種方法的答案不一樣，也不必一樣。過濾法挑中的詞數，在前向選擇裡因為「有活動」已經在了，加進來反而變差。挑出來的組合要用驗證集（或 ML20 的交叉驗證）比，最後才用測試集看一次：前向選擇挑出的週末、氣溫組、週末促銷、天氣、有活動，測試集 RMSE 是 9.67。' },
        { type: 'callout', tone: 'warning', title: '挑特徵也是在學', text: '挑特徵和分箱、目標編碼一樣，是從資料學東西的一步，只能看訓練集與驗證集。先用全部的資料（含測試集）挑出最相關的幾欄、再切分，就是 ML04 說過的洩漏：純雜訊也能挑出看起來很準的特徵。' },
      ],
    },
    {
      id: 'ml15-practice', title: '做特徵的檢查清單',
      blocks: [
        { type: 'p', text: '把這一課的做法整理成每次做新特徵都要問的五個問題：' },
        { type: 'table', head: ['問題', '便當店的例子'], rows: [
          ['預測的當下知道嗎？', '「明天的天氣預報」可以用；「明天實際的天氣」、「明天中午的外送單數」要等到中午以後才知道，不能用'],
          ['要從資料學嗎？從哪些列學？', '分箱的邊界、目標編碼、標準化的平均與標準差，都只從訓練集學'],
          ['遇到新的值怎麼辦？', '沒見過的社區用整體平均；比訓練集更冷、更熱的氣溫放到最外面那一組'],
          ['真的有幫助嗎？', '看驗證集，不看訓練集；和簡單的做法（只用距離、只用週末）比'],
          ['模型需要嗎？', '樹自己會切、會問交互作用；線性模型需要你把它做出來'],
        ] },
        { type: 'p', text: 'scikit-learn 對應的工具：`KBinsDiscretizer` 分箱，`PolynomialFeatures(interaction_only=True)` 做交互作用，`TargetEncoder` 做目標編碼，`SelectKBest(f_regression)` 是過濾法，`SequentialFeatureSelector` 是包裝法，`SelectFromModel(Lasso(...))` 是嵌入法。它們都有 `fit` 與 `transform`，可以和模型一起放進 ML23 的 Pipeline，保證只從訓練資料學。' },
        { type: 'callout', tone: 'tip', title: '先想，再算', text: '這一課最有效的三個特徵（週末、氣溫組、週末促銷）都不是演算法找到的，而是從「便當店怎麼做生意」想出來的。特徵選擇的方法幫你檢查與刪減；要做出哪些候選特徵，靠的是對問題的理解。' },
      ],
    },
  ],
  examples: [
    { id: 'ml15-e-dates', title: '星期、月份、詞數與關鍵詞', description: '用 pandas 從日期與備註做出五個新欄。', code: { Python: code`import pandas as pd

days = pd.DataFrame({
    "date": ["2026-03-02", "2026-03-06", "2026-03-07", "2026-03-08", "2026-04-01"],
    "memo": ["一般", "天氣 不錯", "學校 運動會 活動", "公園 市集 活動 人 很 多", "隔壁 在 裝修"],
})
when = pd.to_datetime(days["date"])
days["weekday"] = when.dt.day_of_week          # 0 is Monday, 6 is Sunday
days["weekend"] = (days["weekday"] >= 5).astype(int)
days["month"] = when.dt.month
days["words"] = days["memo"].str.split().str.len()
days["event"] = days["memo"].str.split().apply(lambda w: int("活動" in w))
print(days.drop(columns="memo").to_string(index=False))` }, output: '      date  weekday  weekend  month  words  event\n2026-03-02        0        0      3      1      0\n2026-03-06        4        0      3      2      0\n2026-03-07        5        1      3      3      1\n2026-03-08        6        1      3      6      1\n2026-04-01        2        0      4      3      0' },
    { id: 'ml15-e-bins', title: '一條直線，還是切成幾組？', description: '彎曲的氣溫與銷量：比較直線與 2 到 30 組的測試 RMSE。', code: { Python: code`import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import KBinsDiscretizer

rng = np.random.default_rng(15)
temp = rng.uniform(15, 33, size=200)
sold = 130 - 0.55 * (temp - 24) ** 2 + rng.normal(0, 6, size=200)
X_train, X_test = temp[:60, None], temp[60:, None]
y_train, y_test = sold[:60], sold[60:]

def rmse(model, X, y):
    return np.sqrt(np.mean((model.predict(X) - y) ** 2))

line = LinearRegression().fit(X_train, y_train)
print(f"a line:      test RMSE {rmse(line, X_test, y_test):6.2f}")
for k in [2, 4, 8, 20, 30]:
    bins = KBinsDiscretizer(n_bins=k, encode="onehot-dense", strategy="quantile",
                            quantile_method="linear").fit(X_train)
    model = LinearRegression().fit(bins.transform(X_train), y_train)
    print(f"{k:2d} groups:   test RMSE {rmse(model, bins.transform(X_test), y_test):6.2f}"
          f"  train {rmse(model, bins.transform(X_train), y_train):6.2f}")
print("edges of 4 groups:", np.round(KBinsDiscretizer(n_bins=4, encode="ordinal", strategy="quantile",
      quantile_method="linear").fit(X_train).bin_edges_[0], 2))` }, output: 'a line:      test RMSE  13.98\n 2 groups:   test RMSE  14.15  train  13.21\n 4 groups:   test RMSE   9.82  train   9.40\n 8 groups:   test RMSE   7.69  train   7.63\n20 groups:   test RMSE   6.96  train   5.52\n30 groups:   test RMSE   7.22  train   4.91\nedges of 4 groups: [15.33 21.07 24.02 29.18 32.57]' },
    { id: 'ml15-e-cross', title: '週末促銷：交互作用', description: '同一份資料，加不加「促銷 × 週末」這一欄。', code: { Python: code`import numpy as np
from sklearn.linear_model import LinearRegression

rng = np.random.default_rng(7)
n = 400
weekend = rng.integers(0, 2, size=n)
promo = rng.integers(0, 2, size=n)
sold = 120 - 30 * weekend + 8 * promo + 24 * promo * weekend + rng.normal(0, 5, size=n)

for name, X in [("weekend, promo", np.column_stack([weekend, promo])),
                ("+ promo × weekend", np.column_stack([weekend, promo, promo * weekend]))]:
    model = LinearRegression().fit(X, sold)
    rmse = np.sqrt(np.mean((model.predict(X) - sold) ** 2))
    print(f"{name:18s} weights {np.round(model.coef_, 1)}  RMSE {rmse:5.2f}")

for w in [0, 1]:
    for p in [0, 1]:
        mean = sold[(weekend == w) & (promo == p)].mean()
        print(f"weekend={w} promo={p}: {mean:6.1f}")` }, output: 'weekend, promo     weights [-18.5  21.2]  RMSE  7.60\n+ promo × weekend  weights [-30.6   8.6  23.6]  RMSE  4.80\nweekend=0 promo=0:  119.7\nweekend=0 promo=1:  128.2\nweekend=1 promo=0:   89.1\nweekend=1 promo=1:  121.2' },
    { id: 'ml15-e-target', title: '自己算目標編碼', description: '照公式算出每個社區的編碼，和 TargetEncoder 對照。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.preprocessing import TargetEncoder

train = pd.DataFrame({"area": ["A", "A", "A", "B", "B", "C"],
                      "minutes": [20, 24, 22, 35, 31, 50]})
test = pd.DataFrame({"area": ["A", "C", "D"]})
overall = train["minutes"].mean()

for m in [0, 2]:
    by = train.groupby("area")["minutes"].agg(["sum", "count"])
    table = (by["sum"] + m * overall) / (by["count"] + m)
    mine = test["area"].map(table).fillna(overall).to_numpy()
    enc = TargetEncoder(smooth=m, target_type="continuous")
    theirs = enc.fit(train[["area"]], train["minutes"]).transform(test[["area"]])[:, 0]
    print(f"m={m}: by hand {np.round(mine, 2)}  TargetEncoder {np.round(theirs, 2)}")
print(f"overall mean {overall:.2f}")` }, output: 'm=0: by hand [22.   50.   30.33]  TargetEncoder [22.   50.   30.33]\nm=2: by hand [25.33 36.89 30.33]  TargetEncoder [25.33 36.89 30.33]\noverall mean 30.33' },
    { id: 'ml15-e-leak', title: '沒有用的社區，看起來很有用', description: '社區完全不影響送達時間；比較只用訓練列與用全部的列做的編碼。', code: { Python: code`import numpy as np

rng = np.random.default_rng(4)
areas = np.array([f"C{k:02d}" for k in range(40)])
n = 120
area = rng.choice(areas, size=n)
minutes = 30 + rng.normal(0, 6, size=n)          # the area has no effect at all
train, test = np.arange(80), np.arange(80, n)

def encode(rows, m):
    overall = minutes[rows].mean()
    table = {}
    for a in areas:
        y = minutes[rows][area[rows] == a]
        table[a] = (y.sum() + m * overall) / (len(y) + m) if len(y) + m else overall
    return np.array([table[a] for a in area]), overall

def test_rmse(rows, m):
    x, _ = encode(rows, m)
    slope, intercept = np.polyfit(x[train], minutes[train], 1)
    return np.sqrt(np.mean((slope * x[test] + intercept - minutes[test]) ** 2))

print(f"guess the mean:          {np.sqrt(np.mean((minutes[train].mean() - minutes[test]) ** 2)):.2f}")
for m in [0, 5]:
    print(f"m={m}, training rows:     {test_rmse(train, m):.2f}")
    print(f"m={m}, every row (leak):  {test_rmse(np.arange(n), m):.2f}")` }, output: 'guess the mean:          5.44\nm=0, training rows:     6.10\nm=0, every row (leak):  3.79\nm=5, training rows:     5.71\nm=5, every row (leak):  3.96' },
    { id: 'ml15-e-select', title: '過濾、前向選擇與 Lasso', description: '已知答案的資料：誰是重複的、誰是雜訊、誰要乘起來才有用。', code: { Python: code`import numpy as np
from sklearn.feature_selection import f_regression
from sklearn.linear_model import Lasso, LinearRegression
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(21)
n = 300
X = rng.normal(size=(n, 7))
X[:, 4] = X[:, 0] + rng.normal(0, 0.3, size=n)      # a near copy of x0
X[:, 6] = X[:, 1] * X[:, 2]                          # the product of x1 and x2
y = 3 * X[:, 0] + 2 * X[:, 1] * X[:, 2] + X[:, 3] + rng.normal(0, 1, size=n)
names = ["x0", "x1", "x2", "x3", "x0 copy", "noise", "x1·x2"]
tr, va = np.arange(200), np.arange(200, n)

F, p = f_regression(X[tr], y[tr])
print("filter:", [names[j] for j in np.argsort(-F)])

def error(cols):
    if not cols:
        return np.sqrt(np.mean((y[tr].mean() - y[va]) ** 2))
    model = LinearRegression().fit(X[tr][:, cols], y[tr])
    return np.sqrt(np.mean((model.predict(X[va][:, cols]) - y[va]) ** 2))

chosen, left = [], list(range(7))
print(f"forward: start {error([]):.4f}")
while left:
    best = min(left, key=lambda j: error(chosen + [j]))
    chosen.append(best)
    left.remove(best)
    print(f"  + {names[best]:8s} {error(chosen):.4f}")

Z = StandardScaler().fit(X[tr]).transform(X[tr])
for alpha in [0.01, 0.3, 3]:
    w = Lasso(alpha=alpha).fit(Z, y[tr]).coef_
    print(f"lasso α={alpha}:", [names[j] for j in range(7) if w[j] == 0])` }, output: 'filter: [\'x0\', \'x0 copy\', \'x1·x2\', \'x3\', \'x2\', \'x1\', \'noise\']\nforward: start 3.6438\n  + x0       2.6290\n  + x1·x2    1.4344\n  + x3       0.9992\n  + noise    0.9988\n  + x2       1.0005\n  + x0 copy  1.0073\n  + x1       1.0163\nlasso α=0.01: []\nlasso α=0.3: [\'x1\', \'x2\', \'x0 copy\', \'noise\']\nlasso α=3: [\'x0\', \'x1\', \'x2\', \'x3\', \'x0 copy\', \'noise\', \'x1·x2\']' },
  ],
  ml: {
    datasets: [lunch, orders],
    derived: [
      { id: 'ml15-lunch-made', title: '加上七個新欄的 112 天', note: '原本的六欄，加上從日期、備註、氣溫與促銷做出來的七欄（氣溫組的邊界只從訓練集學）；', from: 'ml15-lunch', features: made },
      { id: 'ml15-orders-m0', title: '外送單與社區的編碼（m ＝ 0）', note: '社區換成它的訓練單平均送達時間，不平滑；', from: 'ml15-orders', features: coded(0) },
      { id: 'ml15-orders-m20', title: '外送單與社區的編碼（m ＝ 20）', note: '社區換成平滑過的訓練單平均送達時間；', from: 'ml15-orders', features: coded(20) },
      { id: 'ml15-orders-leak', title: '外送單與洩漏的社區編碼', note: '社區的平均用了每一張單，含測試單（資料洩漏的示範）；', from: 'ml15-orders', features: coded(0, 'all') },
    ],
    explorers: [
      {
        type: 'feature', id: 'ml15-x-made', title: '做出新的欄', dataset: 'ml15-lunch', views: ['table', 'compare'],
        description: '先在資料表看七個新欄，再勾選不同的特徵組合，比較驗證集的 RMSE。',
        features: made, candidates: ['temp', 'weather', 'promo', 'weekday', 'weekend', 'month', 'words', 'event', 'band', 'treat'], start: raw,
      },
      {
        type: 'feature', id: 'ml15-x-groups', title: '氣溫切成幾組', dataset: 'ml15-lunch', views: ['bins', 'table'],
        description: '換切法與組數，看邊界、每組的平均，以及直線與分箱的 RMSE。',
        features: made, candidates: ['temp', 'weather', 'promo', 'weekend', 'event', 'band', 'treat'], start: raw, bins: { column: 'temp', method: 'quantile', bins: 4 },
      },
      {
        type: 'feature', id: 'ml15-x-orders', title: '外送要多久', dataset: 'ml15-orders', views: ['encoding', 'compare', 'table'],
        description: '把社區換成平均送達時間。改平滑 m，再試試用全部的列來算會發生什麼事。',
        features: coded(0), candidates: ['distance', 'coded'], start: ['distance'], encode: { column: 'area', smoothing: 0 },
      },
      {
        type: 'feature', id: 'ml15-x-select', title: '挑特徵', dataset: 'ml15-lunch', views: ['selection', 'compare'],
        description: '同樣九個候選特徵，比較過濾法、前向選擇與 Lasso 各自挑了什麼。',
        features: made, candidates: every, start: raw, selection: { alpha: 1 },
      },
    ],
    exercises: [
      {
        id: 'ml15-m-made', kind: 'table', title: '讀出新的欄',
        statement: '用「做出新的欄」的「資料表」。讀出第 2 列的星期、第 6 列是平日還是週末、第 4 列備註的詞數、第 2 列有沒有活動，以及第 100 列的月份。',
        blanks: [
          { id: 'weekday', label: '第 2 列的星期（照表格填，例如「週三」）', query: { of: 'label-at', dataset: 'ml15-lunch-made', row: 2, column: 'weekday' }, answer: '週二' },
          { id: 'weekend', label: '第 6 列：平日或週末', query: { of: 'label-at', dataset: 'ml15-lunch-made', row: 6, column: 'weekend' }, answer: '週末' },
          { id: 'words', label: '第 4 列備註的詞數', query: { of: 'value-at', dataset: 'ml15-lunch-made', row: 4, column: 'words' }, answer: 2 },
          { id: 'event', label: '第 2 列有沒有活動（有或沒有）', query: { of: 'label-at', dataset: 'ml15-lunch-made', row: 2, column: 'event' }, answer: '有' },
          { id: 'month', label: '第 100 列的月份', query: { of: 'value-at', dataset: 'ml15-lunch-made', row: 100, column: 'month' }, answer: 6 },
        ],
        hints: ['新欄在表格的最右邊，欄名旁標著「新」。', '第 1 列是 2026-03-02，星期一；往下一列就是下一天。'],
        explanation: '第 1 列是 3 月 2 日星期一，第 2 列 3 月 3 日是週二，第 6 列 3 月 7 日是星期六，所以是週末。第 4 列的備註是「廟口 活動」，兩個詞。第 2 列的備註「附近 有 活動」有「活動」這個詞。第 100 列是第一天之後的第 99 天，6 月 9 日。',
        mistakes: [
          { answer: { weekday: '週一', weekend: '平日', words: '4', event: '沒有', month: '6' }, why: '把列號當成從 0 開始數，第 2 列讀成了第 1 列，第 6 列讀成了第 5 列。' },
          { answer: { weekday: '週二', weekend: '週末', words: '4', event: '有', month: '6' }, why: '數的是字數，不是詞數：詞是用空白隔開的。' },
        ],
      },
      {
        id: 'ml15-m-ladder', kind: 'table', title: '一次加一個特徵',
        statement: '用「做出新的欄」的「比較特徵組合」，依序勾選下面五組特徵，讀出每一組的驗證集 RMSE。',
        blanks: [
          { id: 'raw', label: '氣溫、天氣、促銷', query: { of: 'regression-score', dataset: 'ml15-lunch-made', regression: sales(raw), part: 'validation', metric: 'rmse' }, answer: 28.78, tolerance: 0.05 },
          { id: 'weekend', label: '再加週末', query: { of: 'regression-score', dataset: 'ml15-lunch-made', regression: sales([...raw, 'weekend']), part: 'validation', metric: 'rmse' }, answer: 19.91, tolerance: 0.05 },
          { id: 'event', label: '再加有活動', query: { of: 'regression-score', dataset: 'ml15-lunch-made', regression: sales([...raw, 'weekend', 'event']), part: 'validation', metric: 'rmse' }, answer: 17.25, tolerance: 0.05 },
          { id: 'band', label: '把氣溫換成氣溫組', query: { of: 'regression-score', dataset: 'ml15-lunch-made', regression: sales(['band', 'weather', 'promo', 'weekend', 'event']), part: 'validation', metric: 'rmse' }, answer: 12.73, tolerance: 0.05 },
          { id: 'treat', label: '再加週末促銷', query: { of: 'regression-score', dataset: 'ml15-lunch-made', regression: sales(['band', 'weather', 'promo', 'weekend', 'event', 'treat']), part: 'validation', metric: 'rmse' }, answer: 10.22, tolerance: 0.05 },
        ],
        hints: ['分數表的第二列是驗證集，要看的是那一列的 RMSE。', '第四組要取消「氣溫」、勾「氣溫組（新）」，其他維持。'],
        explanation: '28.78、19.91、17.25、12.73、10.22：每加一個新欄，驗證集的 RMSE 都明顯變小，模型始終是同一個線性迴歸。最大的兩步是週末（少將近 9 個）與氣溫組（少 4.5 個），正好是原始資料裡藏得最深的兩件事：日期裡的星期，與氣溫的彎曲。',
        mistakes: [
          { answer: { raw: '20.29', weekend: '17.03', event: '13.75', band: '9.61', treat: '8.10' }, why: '讀成了訓練集的 RMSE。' },
          { answer: { raw: '28.78', weekend: '19.91', event: '17.25', band: '11.95', treat: '10.22' }, why: '第四組忘了取消氣溫：氣溫與氣溫組都勾是 11.95。' },
        ],
      },
      {
        id: 'ml15-m-bins', kind: 'table', title: '分箱的邊界與分數',
        statement: '用「氣溫切成幾組」，維持等量 4 組。讀出第二個與第四個邊界（由小到大，第一個是最低溫 15.6），以及只用氣溫的直線、只用 4 組時，驗證集的 RMSE。',
        blanks: [
          { id: 'low', label: '第二個邊界（°C）', query: { of: 'bin-edge', dataset: 'ml15-lunch', features: made, step: 'band', edge: 1 }, answer: 18.875, tolerance: 0.06 },
          { id: 'high', label: '第四個邊界（°C）', query: { of: 'bin-edge', dataset: 'ml15-lunch', features: made, step: 'band', edge: 3 }, answer: 26.925, tolerance: 0.06 },
          { id: 'line', label: '一條直線：驗證集 RMSE', query: { of: 'regression-score', dataset: 'ml15-lunch-made', regression: sales(['temp']), part: 'validation', metric: 'rmse' }, answer: 30.14, tolerance: 0.05 },
          { id: 'groups', label: '4 組：驗證集 RMSE', query: { of: 'regression-score', dataset: 'ml15-lunch-made', regression: sales(['band']), part: 'validation', metric: 'rmse' }, answer: 26.89, tolerance: 0.05 },
        ],
        hints: ['邊界寫在「每一組」表格的「範圍」欄，也畫在圖上的直線。', 'RMSE 在最下面的表格，第二列是驗證集。'],
        explanation: '等量切法讓 68 天訓練資料每組 17 天，邊界是 15.6、18.875、23.55、26.925、32.1。只用氣溫時，直線的驗證 RMSE 是 30.14，4 組是 26.89：分組描出了中間高、兩頭低的形狀。',
        mistakes: [
          { answer: { low: '19.725', high: '27.975', line: '30.14', groups: '26.35' }, why: '切法改成了等寬：等寬的邊界是 19.725、23.85、27.975。' },
          { answer: { low: '18.875', high: '26.925', line: '22.08', groups: '18.39' }, why: '後兩格讀成了訓練集的 RMSE。' },
        ],
      },
      {
        id: 'ml15-m-encode', kind: 'table', title: '平滑與洩漏',
        statement: '用「外送要多久」的「目標編碼」。讀出 m ＝ 0 與 m ＝ 20 時，只用訓練列學的編碼在驗證集的 RMSE；再讀出 m ＝ 0 時，兩種算法在測試集的 RMSE。',
        blanks: [
          { id: 'm0', label: 'm ＝ 0：驗證集', query: { of: 'regression-score', dataset: 'ml15-orders-m0', regression: trip(['coded']), part: 'validation', metric: 'rmse' }, answer: 10.53, tolerance: 0.05 },
          { id: 'm20', label: 'm ＝ 20：驗證集', query: { of: 'regression-score', dataset: 'ml15-orders-m20', regression: trip(['coded']), part: 'validation', metric: 'rmse' }, answer: 9.41, tolerance: 0.05 },
          { id: 'honest', label: 'm ＝ 0，只用訓練列：測試集', query: { of: 'regression-score', dataset: 'ml15-orders-m0', regression: trip(['coded']), part: 'test', metric: 'rmse' }, answer: 10.82, tolerance: 0.05 },
          { id: 'leak', label: 'm ＝ 0，用全部的列：測試集', query: { of: 'regression-score', dataset: 'ml15-orders-leak', regression: trip(['coded']), part: 'test', metric: 'rmse' }, answer: 6.43, tolerance: 0.05 },
        ],
        hints: ['兩種算法並排在同一個表格裡，不必勾選洩漏的方塊也讀得到。', '平滑 m 的選單在表格上方。'],
        explanation: '不平滑時驗證集 10.53，m ＝ 20 降到 9.41：張數少的社區被拉向整體平均，比較不會背答案。用全部的列算平均，測試集從 10.82 變成 6.43，看起來好很多，其實是每一張測試單的答案混進了它自己的特徵。這個 6.43 不能拿來報告。',
        mistakes: [
          { answer: { m0: '10.53', m20: '9.41', honest: '6.43', leak: '10.82' }, why: '兩欄讀反了：洩漏的那一欄比較準，這正是它危險的地方。' },
          { answer: { m0: '5.36', m20: '5.98', honest: '10.82', leak: '6.43' }, why: '前兩格讀成了訓練集。' },
        ],
      },
      {
        id: 'ml15-m-select', kind: 'table', title: '三種方法挑了什麼',
        statement: '用「挑特徵」的「特徵選擇」。讀出過濾法排第一的特徵、前向選擇第 1 步與第 2 步加入的特徵、最好的是第幾步，以及 Lasso 在 α ＝ 1 時權重變成 0 的項目。',
        blanks: [
          { id: 'filter', label: '過濾法排第一（照頁面上的名稱填）', query: { of: 'filter-rank', dataset: 'ml15-lunch-made', candidates: every, target: 'sold', split: days, rank: 1 }, answer: '備註的詞數' },
          { id: 'first', label: '前向選擇第 1 步加入', query: { of: 'forward-feature', dataset: 'ml15-lunch-made', regression: sales(every), step: 1 }, answer: '週末' },
          { id: 'second', label: '前向選擇第 2 步加入', query: { of: 'forward-feature', dataset: 'ml15-lunch-made', regression: sales(every), step: 2 }, answer: '氣溫組' },
          { id: 'best', label: '最好的是第幾步', query: { of: 'best-forward', dataset: 'ml15-lunch-made', regression: sales(every) }, answer: 5 },
          { id: 'zeros', label: 'Lasso、α ＝ 1：權重變成 0 的項目', query: { of: 'zero-weights', dataset: 'ml15-lunch-made', regression: sales(every, { kind: 'lasso', alpha: 1 }) }, answer: '天氣＝陰、氣溫組＝第4組' },
        ],
        hints: ['前向選擇的表格標出了「最好的一步」。', 'Lasso 的表格中，「變成 0：被拿掉」的那幾列就是答案；類別特徵的每一個值各是一項。'],
        explanation: '過濾法只看單一特徵和銷量的相關，把詞數排第一；前向選擇真的訓練模型比較，先選週末、再選氣溫組，到第 5 步加入有活動時驗證集最小（10.03），之後都變差。Lasso 在 α ＝ 1 時拿掉的是天氣的「陰」與氣溫組的「第 4 組」：陰天和晴天、最熱和最冷，賣得都差不多。',
        mistakes: [
          { answer: { filter: '氣溫', first: '週末', second: '氣溫組', best: '5', zeros: '天氣＝陰、氣溫組＝第4組' }, why: '以為影響最大的氣溫相關係數也最大；它和銷量是彎的，相關係數只有 0.09。' },
          { answer: { filter: '備註的詞數', first: '週末', second: '氣溫組', best: '9', zeros: '天氣＝陰、氣溫組＝第4組' }, why: '把最後一步當成最好的一步；要看驗證集 RMSE 最小的那一步。' },
        ],
      },
      {
        id: 'ml15-m-classify', kind: 'classify', title: '這個特徵能用嗎？',
        statement: '老闆娘每天早上九點要預測「今天中午會賣出幾個便當」。判斷下面每一個特徵能不能用。',
        categories: ['可以用', '資料洩漏'],
        items: [
          { id: 'ml15-c-weekday', text: '今天是星期幾', answer: 0, why: '早上就知道。' },
          { id: 'ml15-c-forecast', text: '今天早上的天氣預報', answer: 0, why: '預報在九點以前就發布了。' },
          { id: 'ml15-c-actual', text: '中午實際下了多少雨', answer: 1, why: '中午才知道；訓練時用它會很準，上線時卻拿不到。' },
          { id: 'ml15-c-yesterday', text: '昨天賣出幾個', answer: 0, why: '昨天的紀錄，今天早上查得到。' },
          { id: 'ml15-c-drinks', text: '今天中午賣出幾杯飲料', answer: 1, why: '和便當同時賣出，是答案的一部分，預測的當下還沒發生。' },
          { id: 'ml15-c-binsall', text: '用全部 112 天（含測試集）的分位數切出的氣溫組', answer: 1, why: '邊界看過了測試集的氣溫；影響也許很小，但仍然是洩漏。' },
          { id: 'ml15-c-promo', text: '今天有沒有促銷（前一天就決定了）', answer: 0, why: '事先決定的事，早上就知道。' },
        ],
        hints: ['問自己：早上九點，這個資訊知道嗎？', '再問：做這個特徵時，有沒有用到測試集的列？'],
        explanation: '兩種洩漏：一種是要等到預測之後才知道的資訊（實際雨量、飲料杯數），另一種是做特徵時看了測試集（用全部的天數切分位數）。其他四個在早上九點都知道，也不必從測試集學任何東西。',
        mistakes: [
          { answer: { 'ml15-c-weekday': '0', 'ml15-c-forecast': '0', 'ml15-c-actual': '0', 'ml15-c-yesterday': '0', 'ml15-c-drinks': '1', 'ml15-c-binsall': '1', 'ml15-c-promo': '0' }, why: '把「實際的雨量」和「天氣預報」當成同一件事；實際雨量要到中午才知道。' },
          { answer: { 'ml15-c-weekday': '0', 'ml15-c-forecast': '0', 'ml15-c-actual': '1', 'ml15-c-yesterday': '0', 'ml15-c-drinks': '1', 'ml15-c-binsall': '0', 'ml15-c-promo': '0' }, why: '沒想到分組的邊界也是從資料學的；用了測試集的氣溫，就是洩漏。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml15-x-dates', title: '從日期與備註做特徵',
      statement: '讀入一個關鍵詞，以及一些日期與備註，為每一天做出五個特徵：星期（星期一是 0、星期日是 6）、是不是週末（星期六、日是 1）、月份、備註的詞數（以空白分隔），以及備註裡有沒有這個關鍵詞（整個詞相同才算）。',
      inputFormat: '第一行是關鍵詞。接下來是 CSV，欄名是 `date,memo`；`date` 是 `YYYY-MM-DD`，`memo` 的詞以空白分隔，可以是空的。',
      outputFormat: '每一天印一行：列號（從 1 開始）、`weekday=`、`weekend=`、`month=`、`words=` 與 `關鍵詞=`，以空白分隔，最後兩個是整數。最後一行印 `weekend 週末的天數 of 總天數`。只要有一個日期不存在（例如 2 月 30 日），就只印 `bad date on row 列號`（第一個錯的那一列）。',
      constraints: ['1 到 1000 天', '年份在 1 到 9999 之間', '關鍵詞與備註都不含逗號'],
      samples: [{ kind: 'normal', input: '活動\ndate,memo\n2026-03-02,一般\n2026-03-07,學校 運動會 活動\n2026-03-08,公園 市集 活動 人 很 多\n2026-04-01,隔壁 在 裝修\n', output: '1 weekday=0 weekend=0 month=3 words=1 活動=0\n2 weekday=5 weekend=1 month=3 words=3 活動=1\n3 weekday=6 weekend=1 month=3 words=6 活動=1\n4 weekday=2 weekend=0 month=4 words=3 活動=0\nweekend 2 of 4', note: '3 月 7 日是星期六（5）；只有第 2、3 天的備註有「活動」這個詞' }],
      tests: [
        { kind: 'normal', input: 'event\ndate,memo\n2026-03-02,quiet\n2026-03-07,school sports event\n2026-03-08,park market event many people\n2026-04-01,\n', output: '1 weekday=0 weekend=0 month=3 words=1 event=0\n2 weekday=5 weekend=1 month=3 words=3 event=1\n3 weekday=6 weekend=1 month=3 words=5 event=1\n4 weekday=2 weekend=0 month=4 words=0 event=0\nweekend 2 of 4', note: '英文的備註也一樣；第 4 天沒有備註，0 個詞' },
        { kind: 'normal', input: '活動\ndate,memo\n2026-06-20,公園 市集 活動\n2024-02-29,活動 延期\n2026-12-31,年終 活動 活動\n', output: '1 weekday=5 weekend=1 month=6 words=3 活動=1\n2 weekday=3 weekend=0 month=2 words=2 活動=1\n3 weekday=3 weekend=0 month=12 words=3 活動=1\nweekend 1 of 3', note: '2024 年是閏年，有 2 月 29 日；同一個詞出現兩次，仍然只是「有」' },
        { kind: 'edge', input: '活動\ndate,memo\n2026-05-01,活動中心 開會\n1970-01-01,\n', output: '1 weekday=4 weekend=0 month=5 words=2 活動=0\n2 weekday=3 weekend=0 month=1 words=0 活動=0\nweekend 0 of 2', note: '「活動中心」是另一個詞，不算有「活動」；1970 年 1 月 1 日是星期四' },
        { kind: 'error', input: '活動\ndate,memo\n2026-02-29,一般\n', output: 'bad date on row 1', note: '2026 年不是閏年' },
        { kind: 'error', input: '活動\ndate,memo\n2026-03-02,一般\n2026-13-01,一般\n', output: 'bad date on row 2', note: '沒有 13 月；第 1 列是好的，也不印' },
      ],
      errorPolicy: '題目保證每一列都有 `date` 與 `memo` 兩欄、日期都是三段以 `-` 分隔的整數；只需要處理不存在的日期。',
      hints: [
        '`datetime.date(年, 月, 日)` 遇到不存在的日期會丟出 `ValueError`。',
        '`date.weekday()` 就是星期一為 0 的星期。',
        '`"活動" in memo.split()` 檢查的是整個詞；`"活動" in memo` 會把「活動中心」也算進去。',
      ],
      solution: { Python: code`import csv
import sys
from datetime import date

keyword = sys.stdin.readline().strip()
rows = list(csv.DictReader(sys.stdin))

days = []
for row_no, row in enumerate(rows, start=1):
    try:
        y, m, d = (int(x) for x in row["date"].split("-"))
        days.append(date(y, m, d))
    except ValueError:
        print(f"bad date on row {row_no}")
        sys.exit()

weekends = 0
for row_no, (day, row) in enumerate(zip(days, rows), start=1):
    weekday = day.weekday()                  # 0 is Monday, 6 is Sunday
    weekend = int(weekday >= 5)
    words = row["memo"].split()
    weekends += weekend
    print(f"{row_no} weekday={weekday} weekend={weekend} month={day.month} "
          f"words={len(words)} {keyword}={int(keyword in words)}")
print(f"weekend {weekends} of {len(rows)}")` },
      judge: 'none',
    },
    {
      id: 'ml15-x-bins', title: '等量分箱',
      statement: '讀入組數 k、一些訓練用的數值，以及一些要分組的數值。用訓練數值的分位數算出 k ＋ 1 個邊界（第 0、1/k、2/k……1 個分位數，用線性內插，也就是 NumPy `np.quantile` 的預設算法），再把要分組的數值放進第幾組。',
      inputFormat: '第一行是 k。第二行是訓練用的數值，第三行是要分組的數值，都以空白分隔。',
      outputFormat: '第一行印 `edges` 與 k ＋ 1 個邊界，印到小數第二位，以空白分隔。接著每一個要分組的數值印一行：`數值 -> group 組別`（組別從 1 開始，數值照 Python 的 `:g` 格式）。剛好在中間某個邊界上的值放到上面那一組；比第一個邊界小的放第 1 組，比最後一個邊界大的放第 k 組。k 小於 2 時只印 `k must be at least 2`；有兩個相鄰的邊界相等時只印 `edges coincide`。',
      constraints: ['2 到 1000 個訓練數值', 'k 是不超過 20 的整數'],
      samples: [{ kind: 'normal', input: '4\n17 18.4 20.2 22 23.6 24.3 26.5 28.1 30.2 31.5\n16 18.4 22.5 26 33\n', output: 'edges 17.00 20.65 23.95 27.70 31.50\n16 -> group 1\n18.4 -> group 1\n22.5 -> group 2\n26 -> group 3\n33 -> group 4', note: '比最小的邊界還小放第 1 組，比最大的還大放最後一組' }],
      tests: [
        { kind: 'normal', input: '2\n1 2 3 4\n2.5 0 9\n', output: 'edges 1.00 2.50 4.00\n2.5 -> group 2\n0 -> group 1\n9 -> group 2', note: '2.5 剛好在中間的邊界上，放到上面那一組' },
        { kind: 'normal', input: '3\n12 15 15 18 20 21 25 30 31\n15 20 31 14.9\n', output: 'edges 12.00 17.00 22.33 31.00\n15 -> group 1\n20 -> group 2\n31 -> group 3\n14.9 -> group 1', note: '邊界是 12、17、22.33、31；31 是最大的邊界，屬於最後一組' },
        { kind: 'edge', input: '5\n1 2 3 4 5 6\n1 6\n', output: 'edges 1.00 2.00 3.00 4.00 5.00 6.00\n1 -> group 1\n6 -> group 5', note: '六個值切五組，每組不到兩個值' },
        { kind: 'error', input: '3\n5 5 5 5 7\n5\n', output: 'edges coincide', note: '一半以上的值都是 5，前兩個邊界重疊' },
        { kind: 'error', input: '1\n1 2\n1\n', output: 'k must be at least 2', note: '只有一組就不是分箱了' },
      ],
      errorPolicy: '題目保證三行都存在、數值都是有限的小數；只需要處理 k 太小與邊界重疊。',
      hints: [
        '`np.quantile(train, np.linspace(0, 1, k + 1))` 一次算出所有邊界。',
        '`np.diff(edges) <= 0` 找出重疊的邊界。',
        '`np.searchsorted(edges[1:-1], values, side="right")` 數出每個值大於或等於幾個中間的邊界，加 1 就是組別。',
      ],
      solution: { Python: code`import sys
import numpy as np

k = int(sys.stdin.readline())
train = np.array(sys.stdin.readline().split(), dtype=float)
values = np.array(sys.stdin.readline().split(), dtype=float)

if k < 2:
    print("k must be at least 2")
else:
    edges = np.quantile(train, np.linspace(0, 1, k + 1))   # the "linear" quantiles
    if np.any(np.diff(edges) <= 0):
        print("edges coincide")
    else:
        print("edges", " ".join(f"{e:.2f}" for e in edges))
        # a value on an edge goes to the group above it; outside the edges, to the first or last group
        groups = np.searchsorted(edges[1:-1], values, side="right") + 1
        for v, g in zip(values, groups):
            print(f"{v:g} -> group {g}")` },
      judge: 'none',
    },
    {
      id: 'ml15-x-target', title: '只從訓練列學的目標編碼',
      statement: '讀入平滑 m 與一些外送單，每一張單屬於訓練集或測試集。只用訓練單，算出每個社區的張數、平均送達分鐘與編碼（總和 ＋ m × 整體平均）÷（張數 ＋ m），再把每一張測試單編碼；訓練集沒出現過的社區用整體平均。',
      inputFormat: '第一行是 m。接下來是 CSV，欄名是 `part,area,minutes`；`part` 是 `train` 或 `test`，`area` 是社區代碼。',
      outputFormat: '依社區代碼的字典順序，每個訓練集有的社區印一行：`代碼 n=張數 mean=平均 code=編碼`。接著印 `overall 整體平均`。最後依列號順序，每一張測試單印 `test row 列號: 代碼 -> 編碼`（列號是它在 CSV 的第幾列，從 1 開始）。數值都印到小數第二位。m 是負數時只印 `m must not be negative`；沒有訓練單時只印 `no training rows`。',
      constraints: ['1 到 1000 張單', 'm 是不超過 100 的小數'],
      samples: [{ kind: 'normal', input: '0\npart,area,minutes\ntrain,A,20\ntrain,A,24\ntrain,B,35\ntrain,B,31\ntrain,C,50\ntest,A,23\ntest,D,28\n', output: 'A n=2 mean=22.00 code=22.00\nB n=2 mean=33.00 code=33.00\nC n=1 mean=50.00 code=50.00\noverall 32.00\ntest row 6: A -> 22.00\ntest row 7: D -> 32.00', note: 'm ＝ 0 時，編碼就是每個社區自己的平均；D 沒出現過，用整體平均' }],
      tests: [
        { kind: 'normal', input: '2\npart,area,minutes\ntrain,A,20\ntrain,A,24\ntrain,B,35\ntrain,B,31\ntrain,C,50\ntest,A,23\ntest,D,28\n', output: 'A n=2 mean=22.00 code=27.00\nB n=2 mean=33.00 code=32.50\nC n=1 mean=50.00 code=38.00\noverall 32.00\ntest row 6: A -> 27.00\ntest row 7: D -> 32.00', note: 'C 只有一張單：(50 ＋ 2 × 32) ÷ 3 ＝ 38，被拉向整體平均' },
        { kind: 'normal', input: '5\npart,area,minutes\ntest,C11,30\ntrain,C32,31\ntrain,C11,26\ntrain,C32,29\ntrain,C07,18\ntest,C32,33\ntrain,C11,27\ntrain,C07,16\n', output: 'C07 n=2 mean=17.00 code=22.36\nC11 n=2 mean=26.50 code=25.07\nC32 n=2 mean=30.00 code=26.07\noverall 24.50\ntest row 1: C11 -> 25.07\ntest row 6: C32 -> 26.07', note: '測試列可以排在任何地方，列號照原本的順序數' },
        { kind: 'edge', input: '0\npart,area,minutes\ntrain,A,10\ntest,A,99\ntest,B,1\n', output: 'A n=1 mean=10.00 code=10.00\noverall 10.00\ntest row 2: A -> 10.00\ntest row 3: B -> 10.00', note: '測試列的答案完全不影響編碼' },
        { kind: 'error', input: '-1\npart,area,minutes\ntrain,A,20\n', output: 'm must not be negative', note: 'm 不能是負的' },
        { kind: 'error', input: '1\npart,area,minutes\ntest,A,20\n', output: 'no training rows', note: '沒有訓練列，學不到任何平均' },
      ],
      errorPolicy: '題目保證 CSV 沒有缺值、`part` 只有 `train` 與 `test`；只需要處理負的 m 與沒有訓練單。',
      hints: [
        '`train.groupby("area")["minutes"].agg(["count", "mean", "sum"])` 一次算出每個社區的張數、平均與總和。',
        '測試單的答案不能用；整體平均也只用訓練單算。',
        '`by["code"].get(area, overall)` 在社區沒出現過時給整體平均。',
      ],
      solution: { Python: code`import sys
import pandas as pd

m = float(sys.stdin.readline())
table = pd.read_csv(sys.stdin, dtype={"area": str})
train = table[table["part"] == "train"]

if m < 0:
    print("m must not be negative")
elif train.empty:
    print("no training rows")
else:
    overall = train["minutes"].mean()
    by = train.groupby("area")["minutes"].agg(["count", "mean", "sum"])
    by["code"] = (by["sum"] + m * overall) / (by["count"] + m)
    for area, row in by.iterrows():
        print(f"{area} n={row['count']:.0f} mean={row['mean']:.2f} code={row['code']:.2f}")
    print(f"overall {overall:.2f}")
    for row_no, (part, area) in enumerate(zip(table["part"], table["area"]), start=1):
        if part == "test":
            code = by["code"].get(area, overall)    # a value never seen in training: the overall mean
            print(f"test row {row_no}: {area} -> {code:.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml15-q-repeat', prompt: '把「星期」做 one-hot，再和「週末」一起放進線性迴歸，頁面說模型訓練不起來。為什麼？',
      options: ['星期的值太多', '週末可以由星期的欄位加出來，兩個特徵重複了', '週末是類別，不能和數值特徵一起用', '訓練資料太少'],
      answer: 1, explanation: '星期六與星期日那兩個 one-hot 欄加起來就是週末。特徵之間有一個可以由其他算出來時，線性迴歸有無數組權重一樣好，解不出唯一的答案。兩個留一個就好；這份資料留週末比較好。',
    },
    {
      id: 'ml15-q-edges', prompt: '用等量分箱把氣溫切成 4 組。邊界應該從哪裡學？',
      options: ['全部 112 天的氣溫', '只從訓練集的氣溫', '分別從訓練、驗證、測試集各算一次', '固定用 0、10、20、30、40 度'],
      answer: 1, explanation: '邊界是從資料學出來的，和標準化的平均一樣，只能看訓練集；驗證與測試集照這些邊界分組。各自算一次的話，同一個氣溫在不同的集合裡會落在不同的組。固定的邊界不是從資料學的，不會洩漏，但不一定切在好的地方。',
    },
    {
      id: 'ml15-q-interaction', prompt: '促銷在週末多賣 26 個，在平日只多賣 16 個。要讓線性迴歸學到這件事，最直接的做法是？',
      options: ['把促銷標準化', '加一個「促銷 × 週末」的新特徵', '把週末刪掉', '改用更大的學習率'],
      answer: 1, explanation: '線性迴歸給每個特徵一個固定的權重，促銷在平日、週末都加一樣多。加入兩者的乘積後，這一欄的權重就是「週末促銷比平日多出來的部分」。樹的模型自己會先問週末再問促銷，比較不需要這一步。',
    },
    {
      id: 'ml15-q-smooth', prompt: '一個社區在訓練集只有 1 張單，送了 50 分鐘；訓練集的整體平均是 26 分鐘。平滑 m ＝ 4 時，這個社區的目標編碼是多少？',
      options: ['50', '26', '30.8', '38'],
      answer: 2, explanation: '（50 ＋ 4 × 26）÷（1 ＋ 4）＝ 154 ÷ 5 ＝ 30.8。只有一張單，不太能相信它，所以編碼被拉向整體平均；張數越多，越接近自己的平均。38 是兩者的直接平均，忘了 m 的分量是 4 張。',
    },
    {
      id: 'ml15-q-leak', prompt: '同事把目標編碼改成「用全部的單（含測試集）來算每個社區的平均」，測試 RMSE 從 10.8 降到 6.4。應該怎麼看？',
      options: ['特徵變好了，採用新的做法', '這是資料洩漏：測試單的答案進了它自己的特徵，6.4 不能相信', '測試集太小，分數本來就會跳動', '應該把平滑 m 調大，就能保留 6.4'],
      answer: 1, explanation: '目標編碼是拿答案做特徵；用了測試單的答案，測試單就「看過答案」了。上線時新的單還沒送到，不會有這個答案，所以 6.4 只是假象。正確的做法是只用訓練集算，或用交叉擬合。',
    },
    {
      id: 'ml15-q-filter', prompt: '氣溫和銷量的相關係數只有 0.09，但分成 4 組後驗證誤差明顯下降。這說明什麼？',
      options: ['氣溫對銷量幾乎沒有影響', '關係是彎的，相關係數只量得到直線的部分', '應該把氣溫刪掉', '資料裡有錯誤'],
      answer: 1, explanation: '相關係數量的是「一起往上或往下」的程度。銷量在中間的氣溫最高、兩頭低，往上與往下互相抵消，相關係數接近 0。這正是過濾法的弱點：只看相關係數，會把這種特徵丟掉。',
    },
    {
      id: 'ml15-q-forward', prompt: '前向選擇到第 5 步時驗證 RMSE 最小（10.03），第 9 步把全部 9 個特徵都加入，變成 10.99。該用哪一組？',
      options: ['第 9 步，特徵越多資訊越多', '第 5 步的 5 個特徵，再用測試集看一次', '第 1 步，越簡單越好', '用測試集重新比較每一步，選測試最好的'],
      answer: 1, explanation: '用驗證集決定要停在哪一步，第 5 步最好；後面加的特徵讓模型背訓練資料。測試集只在最後看一次，用它來挑步數，等於把測試集也拿去學了。',
    },
    {
      id: 'ml15-q-tree', prompt: '換成 ML13 的梯度提升樹來預測便當銷量，還需要自己把氣溫分箱、做「促銷 × 週末」嗎？',
      options: ['一定要，否則樹學不到', '通常不用：樹會自己切氣溫，也會先問週末再問促銷', '要，而且要做得比線性模型更多', '樹不能用數值特徵，一定要分箱'],
      answer: 1, explanation: '決策樹每一次分裂就是在某個門檻切一刀，等於自己分箱；先問週末、再問促銷，就是交互作用。所以這兩種特徵對樹的幫助小得多。從日期取出星期、從備註取出關鍵詞仍然有用，因為樹也看不懂文字。',
    },
  ],
};
