import type { LessonContent } from '../schema';
import type { ClassificationSpec, ClassifierModel } from '@/lib/ml/classification';
import type { CvModel, FoldSpec } from '@/lib/ml/cv';
import { rowsOf, type MlDataset } from '@/lib/ml/data';
import type { OutOfFoldSetting, TuneSetting } from '@/lib/ml/lesson';
import { pipeParts, type PipeSpec } from '@/lib/ml/pipe';

const code = String.raw;

/**
 * ML25 機器學習島綜合專題 (capstone, challenge-stages; python-code in the science environment + the island's explorers). No
 * new idea: six stages of one project, each naming the lessons it uses. One made-up table of 港邊市's shared bikes: 200
 * bike-nights, 150 to learn from and 50 kept for the end. 車色 goes with nothing, and 隔天維修 is made after a bike broke (a
 * leak). The look at the data uses a table of the 150 learning rows alone, so the test part really is opened once. Every
 * number in the prose is src/lib/ml's (tests/ml25-facts.test.ts recomputes them); the Python project makes 1,200 rows of its own.
 */
const bikes: MlDataset = {
  id: 'ml25-bikes', title: '共享單車的 200 次夜間紀錄', note: '每一列是某一晚的一輛車，以及它隔天有沒有故障。',
  columns: [
    { id: 'trips', label: '當天騎乘', type: 'number', unit: '次' },
    { id: 'days', label: '距上次保養', type: 'number', unit: '天' },
    { id: 'age', label: '車齡', type: 'number', unit: '月' },
    { id: 'sea', label: '停放處離海', type: 'number', unit: '公里', decimals: 1 },
    { id: 'psi', label: '胎壓', type: 'number', unit: 'psi' },
    { id: 'color', label: '車色', type: 'category', values: ['白', '藍', '綠'] },
    { id: 'broke', label: '隔天狀況', type: 'category', values: ['正常', '故障'] },
    { id: 'fix', label: '隔天維修', type: 'number', unit: '分' },
  ],
  recipe: { seed: 136, count: 200, columns: {
    trips: { kind: 'uniform', min: 0, max: 30 }, days: { kind: 'uniform', min: 1, max: 90 }, age: { kind: 'normal', mean: 30, sd: 12, min: 2, max: 60 }, sea: { kind: 'uniform', min: 0.1, max: 8 }, psi: { kind: 'normal', mean: 50, sd: 6, min: 30, max: 65 },
    color: { kind: 'pick', weights: { 白: 5, 藍: 3, 綠: 2 } },
    broke: { kind: 'threshold', at: 0, above: '故障', below: '正常', intercept: 1.2, terms: { trips: 0.07, days: 0.04, age: 0.03, sea: -0.35, psi: -0.1 }, noise: 1.5 },
    fix: { kind: 'linear', intercept: -9, terms: { broke: { 正常: 0, 故障: 42 } }, noise: 7, min: 0 },
  } },
};
const five = ['trips', 'days', 'age', 'sea', 'psi'];
const asks = (features: string[], model: ClassifierModel): ClassificationSpec => ({ features, target: 'broke', split: { test: 0.25, seed: 1 }, scale: 'standard', model });
const line: ClassifierModel = { kind: 'logistic', c: 1 }, near = (k: number): ClassifierModel => ({ kind: 'knn', k, metric: 'euclidean' });
const final = asks(five, line), as = (spec: ClassificationSpec): CvModel => ({ type: 'classification', spec });
/** The same model as a pipeline, for the explanations. */
const flow: PipeSpec = { target: 'broke', split: { test: 0.25, seed: 1 }, numbers: five, fill: 'median', scale: 'standard', categories: [], model: { kind: 'logistic', c: 1 } };
const past: MlDataset = { id: 'ml25-past', title: '其中留給學習的 150 次', note: '測試集的 50 次已經拿走，不在這張表裡。', columns: bikes.columns, rows: pipeParts(bikes, flow).learning.map(r => [...rowsOf(bikes)[r]]) };
const folds: FoldSpec = { kind: 'stratified', k: 5, seed: 1 }, oof: OutOfFoldSetting = { classification: final, k: 5, seed: 1 }, cost = { fp: 1, fn: 5 };
const tuning: TuneSetting = { space: { model: as(asks(five, near(9))), axes: [{ setting: 'k', values: [3, 5, 7, 9, 11, 15, 21] }, { setting: 'distance', values: ['euclidean', 'manhattan'] }] }, k: 5, seed: 1, metric: 'f1' };

export const ML25: LessonContent = {
  lessonId: 'ML25',
  motivation: '港邊市有幾百輛共享單車。車子在路上壞掉，騎的人要走回家，公司還得派車去拖。維修組每天晚上有人力檢查一部分的車，問題是：先檢查哪些？這一課沒有新的觀念，而是把整座島走一遍：從一句「幫我預測哪些車會壞」開始，定義問題、看資料、比較模型、選門檻、打開測試集，最後寫出一份別人能檢查、能重做的報告。每一關都有一個容易踩錯的地方，前面 24 課都教過；專題要練的，是沒有人提醒的時候，自己記得。',
  sections: [
    {
      id: 'ml25-goal', title: '關卡一：先寫清楚要預測什麼',
      blocks: [
        { type: 'p', text: '「預測哪些車會壞」還不能動手做。先回答六個問題，寫下來，給維修組看過：' },
        { type: 'table', head: ['要先決定的事', '這個專題的答案'], rows: [
          ['一列是什麼？', '某一晚的一輛車'],
          ['要猜什麼？', '隔天狀況：正常或故障（正類）'],
          ['什麼時候要答案？', '當晚十點，維修組出發之前'],
          ['答案拿來做什麼？', '說「故障」的車，當晚檢查'],
          ['猜錯要付出什麼？', '白檢查一輛是 1 分（大約 10 分鐘）；漏掉一輛是 5 分（拖車、退費、客人走回家）'],
          ['沒有模型的話怎麼做？', '每輛都檢查，或照老師傅的規矩：「超過 40 天沒保養的先看」'],
        ] },
        { type: 'p', text: '成功指標就是總花費：白檢查的輛數 × 1，加上漏掉的輛數 × 5。為什麼不用準確率？看看學習用的 150 次紀錄，其中 41 次隔天故障：' },
        { type: 'table', head: ['不用模型的做法', '準確率', '白檢查', '漏掉', '總花費'], rows: [
          ['每輛都不檢查', '0.727', '0', '41', '205'],
          ['每輛都檢查', '0.273', '109', '0', '109'],
          ['超過 40 天沒保養就檢查', '0.660', '46', '5', '71'],
        ] },
        { type: 'p', text: '準確率最高的是「每輛都不檢查」，它偏偏是最貴的做法。真正要贏的對手，是只要一張保養紀錄、不用任何模型的老師傅規矩：71 分。模型如果贏不了它，這個專題的結論就是不要用模型，這也是一個好結論。' },
        { type: 'callout', tone: 'warning', title: '用時間檢查每一欄', text: '資料表有八欄，對每一欄問同一句話：「當晚十點，我已經知道它了嗎？」隔天維修（分鐘）要到隔天才有，它是答案的影子，不能當特徵。隔天狀況就是答案本身。其餘六欄都是當晚就知道的。' },
      ],
    },
    {
      id: 'ml25-look', title: '關卡二：先切開，再看資料',
      blocks: [
        { type: 'p', text: '看資料之前，先把測試集拿走。200 次紀錄用固定的種子打散，50 次（13 次故障）鎖起來，直到關卡五才打開。下面的探索器只有另外 150 次，你想偷看也看不到：' },
        { type: 'example', id: 'ml25-x-look' },
        { type: 'p', text: '依「隔天狀況」分組，換「比較哪一欄」，兩組的平均差多少：' },
        { type: 'table', head: ['欄位', '正常（109 次）', '故障（41 次）', '讀起來'], rows: [
          ['距上次保養（天）', '38.4', '61.8', '差最多；30 天以內的 51 次只有 3 次故障，超過 60 天的 44 次有 23 次'],
          ['停放處離海（公里）', '4.5', '3.0', '越靠海越容易壞，鹽分可能是原因'],
          ['當天騎乘（次）', '13.7', '18.0', '騎得多，壞得多'],
          ['車齡（月）', '27.8', '34.9', '老車多一些'],
          ['胎壓（psi）', '50.5', '47.0', '胎壓低的多一些'],
          ['隔天維修（分）', '0.2', '32.8', '幾乎完全分開：太好了，反而要懷疑'],
        ] },
        { type: 'p', text: '再看車色。白色的 71 次有 24 次故障（34%），藍色的 49 次只有 9 次（18%）。白色的車比較容易壞嗎？先別急著下結論：每一色只有幾十次，光靠運氣就會差這麼多。把車色加進模型試試看，5 折的平均準確率是 0.833，不加也是 0.833。沒有幫助，也說不出道理，就不放進來。' },
        { type: 'callout', tone: 'tip', title: '想到什麼就記下來', text: '看過哪些欄、試過什麼、為什麼不用，都寫進實驗紀錄。一個月後別人問「為什麼沒有用車色」，答案要找得到。' },
        { type: 'p', text: '真正的專案，資料不會這麼乾淨。下面用 Python 模擬 1,200 列，有重複的列、有空白、也有類別欄。順序和上面一樣：檢查、去掉重複、切開，之後只看學習的部分。' },
        { type: 'example', id: 'ml25-e-check' },
        { type: 'p', text: '重複的列要在切開之前刪掉，不然同一列可能一份在學習、一份在測試。`repair` 和答案的相關係數是 0.94，其他欄最高只有 0.29，又是一個洩漏。最後三行和關卡一的故事相同：每輛都不檢查的準確率 0.771 最高，花費卻最貴。' },
      ],
    },
    {
      id: 'ml25-compare', title: '關卡三：從基準開始比',
      blocks: [
        { type: 'p', text: '比較模型要用同樣的資料、同樣的折。故障只佔四分之一，所以用分層的 5 折，看 F1。花費要先選門檻才算得出來，留到下一關。按「比較模型」：' },
        { type: 'example', id: 'ml25-x-compare' },
        { type: 'table', head: ['模型', 'F1（平均 ± 標準差）', '怎麼讀'], rows: [
          ['只看保養天數', '0.438 ± 0.148', '單一特徵的基準'],
          ['邏輯迴歸，五個特徵', '0.661 ± 0.075', '多四個特徵，進步很多'],
          ['k-NN，k ＝ 9', '0.629 ± 0.036', '和邏輯迴歸差 0.032，比標準差小'],
          ['多了「隔天維修」', '1.000 ± 0.000', '洩漏。看到滿分，先找錯誤，不要慶祝'],
        ] },
        { type: 'p', text: '邏輯迴歸和 k-NN 分不出高下。這時候比其他的條件：邏輯迴歸說得出每個特徵的方向，存檔只要幾個數字，回答一輛車不必翻出全部的舊紀錄。兩者一樣好，就選簡單、說得清楚的那一個。' },
        { type: 'callout', tone: 'warning', title: '那顆按鈕先不要按', text: '表格下面有一顆「用測試集評一次分」。現在按，等一下的門檻就會不知不覺地照著測試集選。真的專案裡沒有人攔你，要靠自己忍住。' },
      ],
    },
    {
      id: 'ml25-tune', title: '關卡四：調參，再用代價選門檻',
      blocks: [
        { type: 'p', text: 'k-NN 的 k ＝ 9 是怎麼來的？用網格搜尋 7 個 k、2 種距離，同樣的 5 折：' },
        { type: 'example', id: 'ml25-x-tune' },
        { type: 'p', text: '14 組設定要訓練 71 次，最好的是 k ＝ 9 配歐氏距離，0.629。邏輯迴歸也試過 C：0.1 是 0.561，1、10、100 都是 0.661，所以維持 1。比較要公平：兩邊都調過，調完仍然差不多。給新模型調三天、舊模型用預設值，比出來的進步不算數。' },
        { type: 'p', text: '接著選門檻。模型說的是機率，預設超過 0.5 才算故障。可是漏掉一輛比白檢查貴 5 倍，門檻應該低一點。用折外的機率算：150 次紀錄，每一次都由沒看過它的模型回答。移動門檻，看「什麼都不做」那一列：' },
        { type: 'example', id: 'ml25-x-threshold' },
        { type: 'table', head: ['門檻', '白檢查', '漏掉', '總花費'], rows: [
          ['0.10', '52', '2', '52 ＋ 10 ＝ 62'],
          ['0.15', '39', '2', '39 ＋ 10 ＝ 49'],
          ['0.20', '33', '4', '33 ＋ 20 ＝ 53'],
          ['0.30', '16', '7', '16 ＋ 35 ＝ 51'],
          ['0.50', '9', '16', '9 ＋ 80 ＝ 89'],
        ] },
        { type: 'p', text: '0.15 最便宜，49 分，贏過老師傅規矩的 71 分。機率如果可信，理論上的答案是 1 ÷ (1 ＋ 5) ≈ 0.167：檢查的代價是 1，不檢查的代價是機率 × 5，機率超過六分之一就值得檢查。實際選到的 0.15 就在旁邊，讓人放心。0.30 也有 51 分，差距很小，所以「最佳門檻」不必說得太精確。' },
        { type: 'p', text: '表格的另一列是類別權重。門檻 0.30 的時候，它白檢查 39 輛、漏掉 2 輛，和不加權重、門檻 0.15 一模一樣。ML21 說過：權重主要是移動了門檻，沒有讓模型更會分辨。選一種就好，我們選比較好說明的：移動門檻。' },
        { type: 'p', text: '1,200 列的專案也走同樣的路。前處理放在流程裡，兩種模型與基準在同一次搜尋裡比較，門檻用 `cross_val_predict` 的折外機率選：' },
        { type: 'example', id: 'ml25-e-search' },
        { type: 'p', text: '門檻 0.5 的花費是 695，而關卡二的「每輛都檢查」是 694。用對模型、用錯門檻，結果還不如不用模型。' },
      ],
    },
    {
      id: 'ml25-test', title: '關卡五：測試集只開一次',
      blocks: [
        { type: 'p', text: '模型、C、門檻都決定了，也寫進紀錄了：邏輯迴歸、五個特徵、C ＝ 1、門檻 0.15。用全部 150 次重新訓練，打開測試集：' },
        { type: 'example', id: 'ml25-x-test' },
        { type: 'table', head: ['測試集 50 次（13 次故障）', '白檢查', '漏掉', '總花費'], rows: [
          ['模型，門檻 0.15', '17', '2', '27'],
          ['每輛都檢查', '37', '0', '37'],
          ['超過 40 天沒保養就檢查', '23', '3', '38'],
          ['模型，門檻 0.50', '2', '9', '47'],
        ] },
        { type: 'p', text: '27 分，是四種做法裡最便宜的。但也要看另一面：交叉驗證時平均一輛是 49 ÷ 150 ≈ 0.33 分，測試集是 27 ÷ 50 ＝ 0.54 分，差了不少；召回率也從 0.951 降到 0.846。原因有兩個：門檻是挑出來的最好的一個，本來就偏樂觀；測試集只有 13 輛故障車，多漏一輛，召回率就掉 0.077。報告要寫 0.54，不是 0.33。' },
        { type: 'p', text: '把門檻拉到 0.10，測試集的花費只有 20 分，一輛都沒漏。要改成 0.10 嗎？不要。 這是看過答案才知道的；一改，測試集就變成調參的資料，再也沒有一份乾淨的考卷能告訴你新車會怎樣。可以做的是寫進紀錄：「下一批資料來的時候，0.10 到 0.15 值得再比較」。' },
        { type: 'p', text: '再看模型憑什麼這樣答，順便看漏掉的兩輛：' },
        { type: 'example', id: 'ml25-x-why' },
        { type: 'p', text: '第 54 列停在離海 0.3 公里，這一欄把機率推高 0.174；可是它才 6 個月大、26 天前剛保養過，兩欄各拉低大約 0.17，最後機率是 0.117，沒有到門檻。隔天它修了 47 分鐘。模型沒有算錯：照過去的紀錄，這樣的車大多沒事。它不知道的是表格以外的事，例如有人把車摔進溝裡。這就是模型的限制，要寫進報告。' },
      ],
    },
    {
      id: 'ml25-report', title: '關卡六：寫成別人能檢查的報告',
      blocks: [
        { type: 'p', text: '模型報告（也叫模型卡）不是成績單，是使用說明。看的人要能回答三件事：能不能用、什麼時候不能用、出事找誰。這個專題的報告可以寫成一頁：' },
        { type: 'table', head: ['項目', '內容'], rows: [
          ['用途', '每晚十點排出當晚要檢查的車。不用來決定報廢、也不用來評量維修人員'],
          ['資料', '港邊市 200 次夜間紀錄，54 次故障；同一個城市、同一季'],
          ['做法', '五個特徵標準化後做邏輯迴歸，C ＝ 1；門檻 0.15，由 5 折的折外機率與「白檢查 1、漏掉 5」選出'],
          ['比較過', '每輛都檢查、超過 40 天就檢查、k-NN（14 組設定）、類別權重、加入車色'],
          ['結果', '測試集 50 次：花費 27，每輛都檢查是 37；13 輛故障車找到 11 輛；檢查 28 輛，其中 17 輛沒事'],
          ['有多不確定', '測試集很小：多漏一輛，花費就從 27 變成 32。再收集兩個月的紀錄後重評'],
          ['限制', '沒有冬天的資料；沒有摔車、人為破壞的紀錄；新款的車沒見過'],
          ['風險', '漏掉的車可能讓人受傷：煞車的例行檢查照舊，不因為模型說「正常」就跳過'],
          ['上線之後', '每週看花費與召回率；連續兩週比「每輛都檢查」貴，就停用並回到舊規矩；負責人：維修組長'],
        ] },
        { type: 'callout', tone: 'warning', title: '模型會改變它自己的資料', text: '被檢查過的車，當晚就修好了，隔天當然不會壞。幾個月後拿新紀錄重新訓練，模型會「學到」這些車很安全，於是不再檢查它們。解法有兩個：每一次檢查，都記下車子是不是真的有問題；每晚再隨機抽幾輛模型說「正常」的車來檢查，才知道它漏掉了多少。' },
        { type: 'p', text: '最後是可重現：換一個人、換一台電腦，照著做要得到一樣的數字。把整個專題寫成一個函式，種子固定，並記下套件的版本。下面的程式還替花費算了一個範圍：從測試集重複抽樣 2,000 次，看平均會落在哪裡。' },
        { type: 'example', id: 'ml25-e-report' },
        { type: 'p', text: '平均一輛 0.41 分，95% 的範圍是 0.29 到 0.53；每輛都檢查是 0.77，在範圍之外。測試集有 300 列，才敢說得這麼肯定。同樣的話，上面那份 50 列的測試集就說不出來。' },
        { type: 'list', items: [
          '資料：原始檔不修改，所有的清理都寫在程式裡。',
          '種子與版本：切分、折、模型的種子，Python 與套件的版本。',
          '實驗紀錄：每試一次記一行：日期、改了什麼、折內的分數、決定。失敗的也記。',
          '一個指令重做全部：從原始檔到報告上的每一個數字。',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml25-e-check', title: '檢查、切開、算基準', description: '1,200 列模擬的夜間紀錄，故意加上 3 列重複與 100 個空白。`lock` 是新舊兩款車鎖，`repair` 是隔天維修的分鐘數。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split


def nights(n, seed):
    """One row: a bike on one night, and whether it broke the next day."""
    rng = np.random.default_rng(seed)
    t = pd.DataFrame({
        "trips": rng.integers(0, 31, n), "days": rng.integers(1, 91, n),
        "age": rng.normal(30, 12, n).clip(2, 60).round(),
        "sea": rng.uniform(0.1, 8, n).round(1),
        "lock": rng.choice(["old", "new"], n, p=[0.3, 0.7])})
    risk = (-4.4 + 0.07 * t["trips"] + 0.04 * t["days"] + 0.03 * t["age"]
            - 0.35 * t["sea"] + 1.2 * (t["lock"] == "old"))
    t["broke"] = (risk + rng.normal(0, 1.5, n) > 0).astype(int)
    t["repair"] = t["broke"] * rng.integers(15, 50, n)
    t.loc[rng.choice(n, n // 12, replace=False), "sea"] = np.nan
    return t

table = nights(1200, seed=25)
table = pd.concat([table, table.iloc[[3, 90, 400]]], ignore_index=True)
print("rows", len(table), "duplicates", table.duplicated().sum(),
      "missing sea", table["sea"].isna().sum())
table = table.drop_duplicates()

learn, test = train_test_split(table, test_size=0.25, random_state=0,
                               stratify=table["broke"])
print(f"learn {len(learn)}, test {len(test)}, "
      f"broke {learn['broke'].mean():.3f} / {test['broke'].mean():.3f}")

# Only the learning rows from here on.
numbers = learn.select_dtypes("number")
print(numbers.corr()["broke"].drop("broke").round(2).to_string())
print(learn.groupby("lock")["broke"].mean().round(2).to_string())


def cost(truth, check):                 # a needless check 1, a miss 5
    return int((check & (truth == 0)).sum() + 5 * (~check & (truth == 1)).sum())


truth = learn["broke"]
for name, check in {"check none": truth < 0, "check all": truth >= 0,
                    "days > 40": learn["days"] > 40}.items():
    right = (check == (truth == 1)).mean()
    print(f"{name:10}  accuracy {right:.3f}  cost {cost(truth, check)}")` }, output: 'rows 1203 duplicates 3 missing sea 100\nlearn 900, test 300, broke 0.229 / 0.227\ntrips     0.23\ndays      0.29\nage       0.13\nsea      -0.26\nrepair    0.94\nlock\nnew    0.19\nold    0.31\ncheck none  accuracy 0.771  cost 1030\ncheck all   accuracy 0.229  cost 694\ndays > 40   accuracy 0.556  cost 544' },
    { id: 'ml25-e-search', title: '一次搜尋比較兩種模型，再選門檻', description: '同一條流程換三種模型，用 AUC 比較；最好的那一條再用折外的機率比較四個門檻。', code: { Python: code`import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import (GridSearchCV, StratifiedKFold,
                                     cross_val_predict, train_test_split)
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


def nights(n, seed):
    """One row: a bike on one night, and whether it broke the next day."""
    rng = np.random.default_rng(seed)
    t = pd.DataFrame({
        "trips": rng.integers(0, 31, n), "days": rng.integers(1, 91, n),
        "age": rng.normal(30, 12, n).clip(2, 60).round(),
        "sea": rng.uniform(0.1, 8, n).round(1),
        "lock": rng.choice(["old", "new"], n, p=[0.3, 0.7])})
    risk = (-4.4 + 0.07 * t["trips"] + 0.04 * t["days"] + 0.03 * t["age"]
            - 0.35 * t["sea"] + 1.2 * (t["lock"] == "old"))
    t["broke"] = (risk + rng.normal(0, 1.5, n) > 0).astype(int)
    t["repair"] = t["broke"] * rng.integers(15, 50, n)
    t.loc[rng.choice(n, n // 12, replace=False), "sea"] = np.nan
    return t

table = nights(1200, seed=25)
X, y = table.drop(columns=["broke", "repair"]), table["broke"]
X_learn, X_test, y_learn, y_test = train_test_split(
    X, y, test_size=0.25, random_state=0, stratify=y)

prepare = ColumnTransformer([
    ("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()),
     ["trips", "days", "age", "sea"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["lock"])])
flow = Pipeline([("prepare", prepare), ("model", DummyClassifier())])
folds = StratifiedKFold(5, shuffle=True, random_state=0)
grid = [{"model": [DummyClassifier()]},
        {"model": [LogisticRegression()], "model__C": [0.01, 0.1, 1, 10]},
        {"model": [KNeighborsClassifier()], "model__n_neighbors": [5, 15, 45]}]
search = GridSearchCV(flow, grid, scoring="roc_auc", cv=folds)
search.fit(X_learn, y_learn)

log = pd.DataFrame(search.cv_results_)
log["name"] = [type(m).__name__ for m in log["param_model"]]
best = log.sort_values("rank_test_score").groupby("name", sort=False).head(1)
for _, r in best.iterrows():
    print(f"{r['name']:22} AUC {r['mean_test_score']:.3f}"
          f" ± {r['std_test_score']:z.3f}")

# The threshold: every learning row answered by a model that never saw it.
p = cross_val_predict(search.best_estimator_, X_learn, y_learn, cv=folds,
                      method="predict_proba")[:, 1]
for t in [0.1, 0.2, 0.3, 0.5]:
    check = p >= t
    wasted = (check & (y_learn == 0)).sum()
    missed = (~check & (y_learn == 1)).sum()
    print(f"threshold {t}: needless {wasted}, missed {missed},"
          f" cost {wasted + 5 * missed}")` }, output: 'LogisticRegression     AUC 0.842 ± 0.017\nKNeighborsClassifier   AUC 0.826 ± 0.020\nDummyClassifier        AUC 0.500 ± 0.000\nthreshold 0.1: needless 391, missed 10, cost 441\nthreshold 0.2: needless 226, missed 30, cost 376\nthreshold 0.3: needless 122, missed 65, cost 447\nthreshold 0.5: needless 35, missed 132, cost 695' },
    { id: 'ml25-e-report', title: '一個函式，產生整份報告', description: '種子與門檻寫在最上面。跑兩次，兩份報告要完全相同。', code: { Python: code`import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


def nights(n, seed):
    """One row: a bike on one night, and whether it broke the next day."""
    rng = np.random.default_rng(seed)
    t = pd.DataFrame({
        "trips": rng.integers(0, 31, n), "days": rng.integers(1, 91, n),
        "age": rng.normal(30, 12, n).clip(2, 60).round(),
        "sea": rng.uniform(0.1, 8, n).round(1),
        "lock": rng.choice(["old", "new"], n, p=[0.3, 0.7])})
    risk = (-4.4 + 0.07 * t["trips"] + 0.04 * t["days"] + 0.03 * t["age"]
            - 0.35 * t["sea"] + 1.2 * (t["lock"] == "old"))
    t["broke"] = (risk + rng.normal(0, 1.5, n) > 0).astype(int)
    t["repair"] = t["broke"] * rng.integers(15, 50, n)
    t.loc[rng.choice(n, n // 12, replace=False), "sea"] = np.nan
    return t

SEED, THRESHOLD = 25, 0.2


def project():
    table = nights(1200, SEED)
    X, y = table.drop(columns=["broke", "repair"]), table["broke"]
    X_learn, X_test, y_learn, y_test = train_test_split(
        X, y, test_size=0.25, random_state=0, stratify=y)
    numbers = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
    prepare = ColumnTransformer([
        ("num", numbers, ["trips", "days", "age", "sea"]),
        ("cat", OneHotEncoder(handle_unknown="ignore"), ["lock"])])
    flow = make_pipeline(prepare, LogisticRegression()).fit(X_learn, y_learn)

    broke = y_test.to_numpy() == 1
    check = flow.predict_proba(X_test)[:, 1] >= THRESHOLD
    each = np.where(check & ~broke, 1, 0) + np.where(~check & broke, 5, 0)
    # How far could another test set of this size be? Draw 2,000 of them.
    rng = np.random.default_rng(0)
    draws = rng.choice(each, (2000, len(each))).mean(axis=1)
    low, high = np.quantile(draws, [0.025, 0.975])
    return {"learned from": len(X_learn), "tested on": len(X_test),
            "threshold": THRESHOLD,
            "recall": round(float(check[broke].mean()), 3),
            "precision": round(float(broke[check].mean()), 3),
            "cost per bike": round(float(each.mean()), 2),
            "95% range": [round(float(low), 2), round(float(high), 2)],
            "check all": round(float((~broke).mean()), 2),
            "seed": SEED, "scikit-learn": sklearn.__version__}


report = project()
for name, value in report.items():
    print(f"{name}: {value}")
print("the same again:", project() == report)` }, output: 'learned from: 900\ntested on: 300\nthreshold: 0.2\nrecall: 0.809\nprecision: 0.487\ncost per bike: 0.41\n95% range: [0.29, 0.53]\ncheck all: 0.77\nseed: 25\nscikit-learn: 1.9.1\nthe same again: True' },
  ],
  visualization: {
    kind: 'challenge-stages', title: '共享單車的夜間檢查：六個關卡',
    stages: [
      { title: '定義問題', concepts: ['ML01', 'ML19', 'ML21'], goal: '寫下一列是什麼、何時要答案、猜錯的代價，並算出不用模型的三種做法各花多少。', detail: '花費 ＝ 白檢查 × 1 ＋ 漏掉 × 5。每輛都不檢查 205、每輛都檢查 109、超過 40 天就檢查 71。隔天才知道的欄不能用。' },
      { title: '切開並探索', concepts: ['ML02', 'ML03', 'ML15'], goal: '先鎖起 50 次當測試集，只看另外 150 次，決定用哪些特徵。', detail: '距上次保養差最多。車色看起來有差，加進模型卻沒有進步，不用。隔天維修幾乎等於答案，是洩漏。' },
      { title: '比較模型', concepts: ['ML08', 'ML09', 'ML20', 'ML23'], goal: '用同樣的分層 5 折比較基準、邏輯迴歸與 k-NN。', detail: 'F1：只看保養天數 0.438、邏輯迴歸 0.661、k-NN 0.629。差距比標準差小，選說得清楚的邏輯迴歸。' },
      { title: '調參與門檻', concepts: ['ML21', 'ML22'], goal: '兩種模型都調過，再用折外的機率與代價選門檻。', detail: '門檻 0.15 的花費 49 最低，0.50 要 89。理論值 1 ÷ 6 ≈ 0.167。類別權重只是換一種方式移動門檻。' },
      { title: '測試與解釋', concepts: ['ML19', 'ML20', 'ML24'], goal: '決定全部寫下之後，測試集只開一次，並解釋模型說錯的車。', detail: '花費 27，每輛都檢查是 37。比交叉驗證差，照實寫。看過測試集之後不再改門檻。' },
      { title: '報告與重現', concepts: ['ML04', 'ML23', 'ML24'], goal: '寫出用途、結果、不確定、限制、風險與上線後的監控，並讓別人重做得出來。', detail: '固定種子、記下版本、一個指令重做全部。模型上線後會改變自己的資料，要先想好怎麼收集。' },
    ],
  },
  ml: {
    datasets: [bikes, past],
    explorers: [
      { id: 'ml25-x-look', title: '只看學習的 150 次', description: '依隔天狀況分組，換不同的欄比較；也可以看分布與兩欄的關係。', dataset: 'ml25-past', views: ['groups', 'distribution', 'relation', 'summary', 'table'], start: { column: 'days', by: 'broke', x: 'days', y: 'sea', color: 'broke' } },
      { type: 'cv', id: 'ml25-x-compare', title: '四個模型，同樣的 5 折', description: '比較平均與標準差；也可以換成準確率或召回率，看排名會不會變。', dataset: 'ml25-bikes', views: ['compare', 'scores'], models: [{ label: '只看保養天數', model: as(asks(['days'], line)) }, { label: '邏輯迴歸，五個特徵', model: as(final) }, { label: 'k-NN，k ＝ 9', model: as(asks(five, near(9))) }, { label: '多了「隔天維修」', model: as(asks([...five, 'fix'], line)) }], cuts: ['stratified'], k: 5, seed: 1, metric: 'f1' },
      { type: 'tune', id: 'ml25-x-tune', title: 'k-NN 的 14 組設定', description: '每一格是一組設定的平均 F1。測試集的按鈕同樣先不要按。', dataset: 'ml25-bikes', views: ['grid'], space: tuning.space, k: 5, inner: 3, seed: 1, draw: 1, metric: 'f1' },
      { type: 'balance', id: 'ml25-x-threshold', title: '門檻要放在哪裡？', description: '移動決策門檻，讀出誤報（白檢查）與漏掉的輛數，自己算花費。', dataset: 'ml25-bikes', views: ['compare'], models: [{ label: '邏輯迴歸', classification: final }], ways: ['none', 'weight'], k: 5, neighbors: 3, seed: 1, threshold: 0.5 },
      { type: 'metric', id: 'ml25-x-test', title: '打開測試集', description: '門檻已經放在選好的 15%。按「誤判成本」看花費；移動門檻只是為了理解，不是為了重選。', dataset: 'ml25-bikes', views: ['matrix', 'cost'], classification: final, threshold: 0.15, cost },
      { type: 'explain', id: 'ml25-x-why', title: '這輛車為什麼？', description: '選第 54 列與第 176 列，看漏掉的兩輛車；再看整個模型看重哪些特徵。', dataset: 'ml25-bikes', views: ['one', 'global'], models: [{ label: '邏輯迴歸', pipe: flow }], seed: 1 },
    ],
    exercises: [
      {
        id: 'ml25-m-look', kind: 'table', title: '練習一：故障的車，差在哪裡',
        statement: '用「只看學習的 150 次」，依「隔天狀況」分組。讀出兩組「胎壓」的平均，以及正常的車「隔天維修」的最大值、故障的車「隔天維修」的最小值。（胎壓誤差 0.1 以內都算對。）',
        blanks: [
          { id: 'ok', label: '胎壓平均：正常', query: { of: 'stat', dataset: 'ml25-past', column: 'psi', stat: 'mean', where: [{ column: 'broke', op: '=', value: '正常' }] }, answer: 50.5, tolerance: 0.1 },
          { id: 'bad', label: '胎壓平均：故障', query: { of: 'stat', dataset: 'ml25-past', column: 'psi', stat: 'mean', where: [{ column: 'broke', op: '=', value: '故障' }] }, answer: 47, tolerance: 0.1 },
          { id: 'most', label: '隔天維修最大值：正常', query: { of: 'stat', dataset: 'ml25-past', column: 'fix', stat: 'max', where: [{ column: 'broke', op: '=', value: '正常' }] }, answer: 12 },
          { id: 'least', label: '隔天維修最小值：故障', query: { of: 'stat', dataset: 'ml25-past', column: 'fix', stat: 'min', where: [{ column: 'broke', op: '=', value: '故障' }] }, answer: 12 },
        ],
        hints: ['先把「比較哪一欄」換成胎壓，再換成隔天維修。', '最小值和最大值在表格的最右邊兩欄。'],
        explanation: '胎壓的兩組平均只差 3.5，分布大部分重疊，單獨看沒有用，和別的特徵一起才有幫助。隔天維修正好相反：正常的車最多 12 分鐘，故障的車最少 12 分鐘，一刀就幾乎切開。特徵好到這種程度，先問「當晚十點知道嗎？」',
        mistakes: [
          { answer: { ok: '47', bad: '50.5', most: '12', least: '12' }, why: '兩組填反了：故障的車胎壓比較低。' },
          { answer: { ok: '52', bad: '47', most: '12', least: '12' }, why: '第一格讀到中位數了，題目問平均。' },
        ],
      },
      {
        id: 'ml25-m-compare', kind: 'table', title: '練習二：換成召回率再比一次',
        statement: '用「四個模型，同樣的 5 折」，把分數換成「召回率」，折數與種子維持 5 與 1。讀出三個模型的平均，以及 k-NN 的標準差。（誤差 0.003 以內都算對。）',
        blanks: [
          { id: 'one', label: '只看保養天數', query: { of: 'cv-mean', dataset: 'ml25-bikes', cv: { model: as(asks(['days'], line)), folds }, metric: 'recall' }, answer: 0.364, tolerance: 0.003 },
          { id: 'line', label: '邏輯迴歸，五個特徵', query: { of: 'cv-mean', dataset: 'ml25-bikes', cv: { model: as(final), folds }, metric: 'recall' }, answer: 0.606, tolerance: 0.003 },
          { id: 'near', label: 'k-NN，k ＝ 9', query: { of: 'cv-mean', dataset: 'ml25-bikes', cv: { model: as(asks(five, near(9))), folds }, metric: 'recall' }, answer: 0.536, tolerance: 0.003 },
          { id: 'sd', label: 'k-NN 的標準差', query: { of: 'cv-sd', dataset: 'ml25-bikes', cv: { model: as(asks(five, near(9))), folds }, metric: 'recall' }, answer: 0.049, tolerance: 0.003 },
        ],
        hints: ['分數的選單在折數旁邊。', '± 前面是平均，後面是標準差。'],
        explanation: '排名沒有變，但每個模型都漏掉很多：最好的邏輯迴歸也只找到六成。這是因為門檻還停在 0.5。比較模型的時候先不管門檻沒關係，上線之前一定要處理。',
        mistakes: [
          { answer: { one: '0.438', line: '0.661', near: '0.629', sd: '0.036' }, why: '這是 F1，分數還沒有換成召回率。' },
          { answer: { one: '0.364', line: '0.536', near: '0.606', sd: '0.049' }, why: '邏輯迴歸和 k-NN 填反了。' },
        ],
      },
      {
        id: 'ml25-m-tune', kind: 'table', title: '練習三：搜尋的帳',
        statement: '用「k-NN 的 14 組設定」，折數 5、種子 1。先用紙筆算總共要訓練幾次（最後用最好的設定再訓練一次也算），再讀出最好的 k、它的平均 F1，以及 k ＝ 3 配歐氏距離的平均 F1。（F1 誤差 0.003 以內都算對。）',
        blanks: [
          { id: 'fits', label: '訓練次數', query: { of: 'tune-fits', dataset: 'ml25-bikes', tune: tuning }, answer: 71 },
          { id: 'k', label: '最好的 k', query: { of: 'tune-best', dataset: 'ml25-bikes', tune: tuning, what: 'k' }, answer: 9 },
          { id: 'best', label: '最好的平均 F1', query: { of: 'tune-best', dataset: 'ml25-bikes', tune: tuning, what: 'score' }, answer: 0.629, tolerance: 0.003 },
          { id: 'three', label: 'k ＝ 3，歐氏距離', query: { of: 'tune-score', dataset: 'ml25-bikes', tune: tuning, values: [3, 'euclidean'] }, answer: 0.504, tolerance: 0.003 },
        ],
        hints: ['每一組設定、每一折各訓練一次。', '7 × 2 × 5，再加 1。'],
        explanation: '14 × 5 ＋ 1 ＝ 71 次。k ＝ 3 只看三個鄰居，容易被一兩輛奇怪的車帶走，只有 0.504。最好的 0.629 是從 14 個分數裡挑出來的，所以也偏樂觀一點點；它仍然沒有超過邏輯迴歸。',
        mistakes: [
          { answer: { fits: '70', k: '9', best: '0.629', three: '0.504' }, why: '忘了最後用最好的設定再訓練一次。' },
          { answer: { fits: '71', k: '15', best: '0.6', three: '0.504' }, why: '15 是第二好的，再看一次底色最深的那一格。' },
        ],
      },
      {
        id: 'ml25-m-threshold', kind: 'table', title: '練習四：自己算一個門檻',
        statement: '用「門檻要放在哪裡？」，亂數種子 1，看「什麼都不做」那一列。把門檻移到 25%，再移到 30%，各讀出誤報（白檢查）與漏掉的輛數；讀完，用紙筆算兩個門檻的花費。',
        blanks: [
          { id: 'fp25', label: '25%：誤報', query: { of: 'oof-count', dataset: 'ml25-bikes', oof, threshold: 0.25, cell: 'fp' }, answer: 25 },
          { id: 'fn25', label: '25%：漏掉', query: { of: 'oof-count', dataset: 'ml25-bikes', oof, threshold: 0.25, cell: 'fn' }, answer: 6 },
          { id: 'fp30', label: '30%：誤報', query: { of: 'oof-count', dataset: 'ml25-bikes', oof, threshold: 0.3, cell: 'fp' }, answer: 16 },
          { id: 'fn30', label: '30%：漏掉', query: { of: 'oof-count', dataset: 'ml25-bikes', oof, threshold: 0.3, cell: 'fn' }, answer: 7 },
        ],
        hints: ['每一格滑桿是 5%。', '花費 ＝ 誤報 × 1 ＋ 漏掉 × 5。'],
        explanation: '25% 的花費是 25 ＋ 30 ＝ 55，30% 是 16 ＋ 35 ＝ 51，都比 15% 的 49 貴一點。如果漏掉一輛的代價從 5 變成 3，兩個就變成 43 和 37，而 15% 是 45：代價一改，最好的門檻也會跟著改。所以代價要先和維修組談好。',
        mistakes: [
          { answer: { fp25: '48', fn25: '2', fp30: '39', fn30: '2' }, why: '這是「類別權重」那一列。' },
          { answer: { fp25: '6', fn25: '25', fp30: '7', fn30: '16' }, why: '誤報和漏掉填反了：誤報是沒壞卻檢查了。' },
        ],
      },
      {
        id: 'ml25-m-test', kind: 'table', title: '練習五：測試集的成績單',
        statement: '用「打開測試集」，門檻維持 15%，誤報 1 分、漏報 5 分。讀出漏掉的輛數、召回率與總花費；再把門檻移到 50%，讀出總花費。（召回率誤差 0.003 以內都算對。）',
        blanks: [
          { id: 'fn', label: '15%：漏掉幾輛', query: { of: 'confusion', dataset: 'ml25-bikes', classification: final, part: 'test', threshold: 0.15, count: 'fn' }, answer: 2 },
          { id: 'recall', label: '15%：召回率', query: { of: 'rate', dataset: 'ml25-bikes', classification: final, part: 'test', threshold: 0.15, rate: 'recall' }, answer: 0.846, tolerance: 0.003 },
          { id: 'cost', label: '15%：總花費', query: { of: 'mistake-cost', dataset: 'ml25-bikes', classification: final, part: 'test', threshold: 0.15, cost }, answer: 27 },
          { id: 'half', label: '50%：總花費', query: { of: 'mistake-cost', dataset: 'ml25-bikes', classification: final, part: 'test', threshold: 0.5, cost }, answer: 47 },
        ],
        hints: ['召回率在混淆矩陣下面的表格。', '花費在另一個檢視，換檢視時門檻會留著。'],
        explanation: '13 輛故障車漏掉 2 輛，召回率 11 ÷ 13 ＝ 0.846，花費 17 ＋ 10 ＝ 27。門檻 50% 的花費是 2 ＋ 45 ＝ 47，比每輛都檢查的 37 還貴，和折外的結論相同。兩份資料說同一件事，比任何一個數字都有說服力。',
        mistakes: [
          { answer: { fn: '2', recall: '0.951', cost: '27', half: '47' }, why: '0.951 是交叉驗證的召回率，不是測試集的。' },
          { answer: { fn: '17', recall: '0.846', cost: '27', half: '47' }, why: '17 是白檢查的輛數，漏掉的在另一格。' },
        ],
      },
      {
        id: 'ml25-m-report', kind: 'classify', title: '練習六：這句話能寫進報告嗎？',
        statement: '同事替報告擬了六句話。哪些可以照寫，哪些要改掉？',
        categories: ['可以寫', '要改'],
        items: [
          { id: 'ml25-s-cost', text: '測試集 50 次，模型的花費是 27，每輛都檢查是 37。', answer: 0, why: '說了資料多大、和誰比，數字都來自只開一次的測試集。' },
          { id: 'ml25-s-best', text: '門檻改用 0.10 之後，測試集的花費只有 20，所以本模型的花費是 20。', answer: 1, why: '門檻是看過測試集才改的，20 不再是新資料會有的成績。' },
          { id: 'ml25-s-cv', text: '模型能找到 95% 的故障車。', answer: 1, why: '0.951 是選門檻時用的折外成績，偏樂觀；測試集是 13 輛裡的 11 輛。' },
          { id: 'ml25-s-sea', text: '把車移到離海遠的地方停，故障就會減少。', answer: 1, why: '模型只知道兩件事一起發生，不知道移動車子會怎樣；要做實驗才知道。' },
          { id: 'ml25-s-limit', text: '資料只有一季，冬天的表現沒有測過。', answer: 0, why: '直接說出沒有驗證的範圍，讓使用的人知道什麼時候要小心。' },
          { id: 'ml25-s-same', text: 'k-NN 與邏輯迴歸的 F1 差距比折與折之間的標準差小，我們選了比較容易說明的邏輯迴歸。', answer: 0, why: '說清楚選擇的理由，也沒有把小差距說成勝負。' },
        ],
        hints: ['每一句都問：這個數字來自哪一份資料？選東西的時候看過它嗎？', '「會發生什麼」和「改變之後會怎樣」是兩種不同的主張。'],
        explanation: '可以寫的三句，都說得出數字從哪裡來、有多大的把握。要改的三句分別是：看過測試集才改門檻、把偏樂觀的折外成績當成結果，以及把相關說成因果。',
        mistakes: [
          { answer: { 'ml25-s-cost': '0', 'ml25-s-best': '0', 'ml25-s-cv': '1', 'ml25-s-sea': '1', 'ml25-s-limit': '0', 'ml25-s-same': '0' }, why: '花費 20 是把測試集拿來選門檻才得到的。' },
          { answer: { 'ml25-s-cost': '0', 'ml25-s-best': '1', 'ml25-s-cv': '0', 'ml25-s-sea': '0', 'ml25-s-limit': '1', 'ml25-s-same': '0' }, why: '限制要寫出來；95% 與移車那兩句才要改。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml25-p-threshold', title: '用代價選門檻，再開測試集',
      statement: '模型已經替每一列說出故障的機率。用學習的列算出每個候選門檻的花費，選最便宜的，再用它在測試的列算一次花費，並和「每一列都檢查」比較。機率大於或等於門檻就檢查。',
      inputFormat: '第一行是兩個整數：白檢查一次的代價、漏掉一次的代價。第二行是候選的門檻，以空白分隔。之後每行一列：`learn` 或 `test`、實際有沒有故障（1 或 0）、機率。',
      outputFormat: '門檻由小到大，每個印一行：門檻（小數第二位）與學習的列的花費。接著印 `choose 門檻`，花費相同時選最高的門檻（少檢查幾輛）。再印 `test 花費` 與 `check all 花費`，兩個都用測試的列算。沒有任何學習的列時，整個輸出只有 `no learning rows`。',
      constraints: ['1 到 50 個門檻，都大於 0，最多兩位小數，不重複', '最多 2,000 列；可能沒有測試的列，花費就是 0'],
      samples: [
        { kind: 'normal', input: '1 5\n0.15 0.5 0.3\nlearn 1 0.42\nlearn 0 0.22\nlearn 0 0.18\nlearn 1 0.81\nlearn 0 0.07\ntest 1 0.35\ntest 0 0.16\ntest 0 0.52\ntest 0 0.04\n', output: '0.15 2\n0.30 0\n0.50 5\nchoose 0.30\ntest 1\ncheck all 3', note: '門檻 0.15 白檢查 2 輛、沒有漏掉；0.50 漏掉 1 輛' },
      ],
      tests: [
        { kind: 'normal', input: '1 5\n0.1 0.2 0.3 0.4\nlearn 1 0.38\ntest 1 0.12\nlearn 0 0.33\nlearn 0 0.27\ntest 1 0.15\nlearn 0 0.12\nlearn 1 0.71\ntest 0 0.8\nlearn 0 0.05\nlearn 1 0.31\n', output: '0.10 3\n0.20 2\n0.30 1\n0.40 10\nchoose 0.30\ntest 11\ncheck all 1', note: '學習選 0.30；測試的兩輛故障都漏掉了，也不能回頭改門檻' },
        { kind: 'normal', input: '2 3\n0.25 0.6\nlearn 1 0.25\nlearn 0 0.6\nlearn 0 0.25\nlearn 1 0.9\ntest 0 0.25\ntest 1 0.24\n', output: '0.25 4\n0.60 5\nchoose 0.25\ntest 5\ncheck all 2', note: '機率剛好等於門檻，要檢查' },
        { kind: 'edge', input: '1 1\n0.9 0.2 0.5\nlearn 1 0.95\nlearn 0 0.1\ntest 1 0.6\ntest 0 0.3\n', output: '0.20 0\n0.50 0\n0.90 0\nchoose 0.90\ntest 1\ncheck all 1', note: '三個門檻的花費都是 0，選最高的 0.90' },
        { kind: 'edge', input: '4 10\n0.5\nlearn 0 0.7\nlearn 1 0.2\n', output: '0.50 14\nchoose 0.50\ntest 0\ncheck all 0', note: '沒有測試的列，兩個花費都是 0' },
        { kind: 'error', input: '1 5\n0.2 0.4\ntest 1 0.35\ntest 0 0.16\n', output: 'no learning rows', note: '只有測試的列，不能拿來選門檻' },
      ],
      hints: [
        '寫一個函式，輸入「哪一份」與門檻，回傳花費，學習和測試就能共用。',
        '「每一列都檢查」就是門檻 0 的花費。',
        '常見錯誤（測資會抓到）：用測試的列選門檻、把「大於或等於」寫成「大於」、同分時選到最低的門檻。',
      ],
      solution: { Python: code`import sys

lines = [line.split() for line in sys.stdin.read().splitlines() if line.strip()]
needless, miss = map(int, lines[0])
thresholds = sorted(map(float, lines[1]))
rows = [(part, int(truth), float(p)) for part, truth, p in lines[2:]]


def cost(part, t):
    """Checked when p >= t: a needless check, or a miss when it is not."""
    return sum(needless * (truth == 0) if p >= t else miss * (truth == 1)
               for own, truth, p in rows if own == part)


if not any(part == "learn" for part, _, _ in rows):
    print("no learning rows")
else:
    costs = {t: cost("learn", t) for t in thresholds}
    for t, c in costs.items():
        print(f"{t:.2f} {c}")
    best = min(thresholds, key=lambda t: (costs[t], -t))   # 同分時選最高的
    print(f"choose {best:.2f}")
    print("test", cost("test", best))
    print("check all", cost("test", 0))                    # 門檻 0：每一列都檢查` },
      judge: 'none',
    },
    {
      id: 'ml25-p-project', title: '從一張表到一份成績單',
      statement: '把整條路走完：空白補中位數、數字標準化、類別轉成 0 與 1，再接邏輯迴歸。用學習的列做 4 折交叉驗證選 C，以全部學習的列重新訓練，最後在測試的列評一次分，並和基準比較。這份資料兩類差不多多，所以用準確率。',
      inputFormat: '第一行是候選的 C，以空白分隔。接下來是 CSV，欄名是 `set,x1,x2,kind,y`：`set` 是 `learn` 或 `test`，兩種列交錯；`x1`、`x2` 是數字，可能空白；`kind` 是類別；`y` 是答案，共兩類。',
      outputFormat: 'C 由小到大，每個印一行：`C 值 平均準確率`。接著印 `choose 值`，平均相同時選最小的 C。再印 `baseline 準確率`：永遠回答學習的列裡最多的那一類（一樣多時取字母順序在前的），在測試的列答對多少。最後印 `test 準確率`。準確率都到小數第三位，C 用 `f"{c:g}"` 印出。某一類在學習的列不到 4 列時，整個輸出只有 `only n learning rows of 類別`；兩類都不到時，印字母順序在前的。',
      constraints: ['折用 `StratifiedKFold(4)`，不打散', '測試的列可能出現學習時沒看過的 `kind`', '除了 C，模型的其他設定用預設值'],
      samples: [
        { kind: 'normal', input: '100 1 0.01\nset,x1,x2,kind,y\nlearn,8,,lake,yes\ntest,2,43,lake,no\nlearn,1,57,port,no\nlearn,2,31,port,no\nlearn,4,20,port,no\nlearn,8,41,lake,yes\ntest,4,56,lake,no\nlearn,0,58,lake,no\nlearn,3,53,port,no\nlearn,6,44,lake,yes\ntest,8,29,lake,yes\nlearn,7,,port,yes\nlearn,9,11,port,yes\nlearn,1,19,port,no\nlearn,8,26,lake,yes\nlearn,0,,port,no\nlearn,5,38,port,yes\nlearn,2,35,port,no\ntest,2,44,lake,no\ntest,6,54,lake,yes\nlearn,3,53,port,no\nlearn,5,48,port,no\ntest,2,58,port,no\nlearn,1,25,port,no\nlearn,7,55,lake,yes\nlearn,4,56,port,no\n', output: 'C 0.01 0.600\nC 1 0.950\nC 100 0.900\nchoose 1\nbaseline 0.667\ntest 1.000', note: 'C ＝ 100 懲罰太輕，平均反而比 1 低' },
      ],
      tests: [
        { kind: 'normal', input: '0.01 10\nset,x1,x2,kind,y\nlearn,9,26,port,dog\ntest,6,29,lake,dog\nlearn,7,31,lake,dog\nlearn,8,21,lake,dog\ntest,2,,port,dog\ntest,3,36,lake,cat\nlearn,2,43,port,cat\ntest,0,57,lake,cat\nlearn,4,56,lake,cat\nlearn,5,26,lake,dog\nlearn,9,21,lake,dog\nlearn,1,55,lake,cat\nlearn,9,14,port,dog\ntest,7,33,lake,cat\nlearn,4,39,port,cat\ntest,3,58,lake,cat\nlearn,6,31,lake,dog\nlearn,4,,lake,cat\nlearn,2,,lake,cat\nlearn,9,49,lake,dog\ntest,2,49,port,cat\nlearn,7,28,port,dog\nlearn,0,57,lake,cat\nlearn,8,39,lake,dog\nlearn,1,33,port,cat\nlearn,5,22,port,dog\nlearn,5,13,port,dog\ntest,9,50,lake,cat\nlearn,8,,port,dog\nlearn,0,22,lake,cat\nlearn,9,,port,dog\nlearn,8,43,port,dog\n', output: 'C 0.01 0.625\nC 10 0.958\nchoose 10\nbaseline 0.250\ntest 0.625', note: '另一種類別名稱；x2 有很多空白' },
        { kind: 'normal', input: '0.01 0.1 1\nset,x1,x2,kind,y\ntest,8,16,hill,yes\nlearn,4,36,port,no\ntest,3,45,lake,no\ntest,5,31,port,yes\nlearn,8,17,lake,yes\nlearn,9,30,port,yes\nlearn,2,,lake,no\nlearn,2,13,port,no\nlearn,5,42,port,yes\nlearn,5,57,port,no\nlearn,2,41,lake,no\nlearn,3,24,port,no\nlearn,9,21,lake,yes\nlearn,7,56,lake,yes\nlearn,8,43,lake,yes\nlearn,5,30,port,no\nlearn,3,15,port,no\nlearn,2,20,port,no\ntest,6,32,lake,yes\nlearn,5,22,port,yes\nlearn,4,22,lake,yes\ntest,2,22,port,no\nlearn,5,19,lake,yes\nlearn,0,50,port,no\nlearn,0,34,port,no\nlearn,1,51,lake,no\ntest,8,43,lake,yes\nlearn,3,50,lake,no\nlearn,1,,port,no\ntest,0,23,lake,no\ntest,9,24,port,yes\nlearn,7,24,lake,yes\nlearn,1,20,port,no\nlearn,8,36,port,yes\nlearn,5,,lake,no\nlearn,0,45,lake,no\n', output: 'C 0.01 0.607\nC 0.1 0.821\nC 1 0.821\nchoose 0.1\nbaseline 0.375\ntest 0.875', note: '0.1 和 1 的平均相同，選 0.1；測試有一個沒看過的 `hill`' },
        { kind: 'edge', input: '10 0.01\nset,x1,x2,kind,y\nlearn,5,44,port,cat\ntest,3,57,lake,cat\nlearn,5,44,port,dog\nlearn,8,54,lake,cat\nlearn,9,14,lake,dog\ntest,2,32,port,dog\nlearn,6,36,port,dog\ntest,2,,port,dog\nlearn,6,11,lake,dog\nlearn,8,36,port,dog\nlearn,9,23,port,dog\nlearn,1,,lake,dog\nlearn,2,,port,dog\nlearn,3,44,lake,cat\nlearn,3,58,port,cat\nlearn,1,,port,dog\nlearn,7,56,port,cat\ntest,5,18,lake,dog\nlearn,9,31,port,dog\ntest,9,52,port,dog\nlearn,5,49,port,cat\ntest,5,17,lake,dog\nlearn,6,,lake,dog\nlearn,2,33,port,cat\nlearn,9,21,port,dog\nlearn,9,11,lake,dog\ntest,7,58,port,dog\ntest,4,29,port,dog\nlearn,8,49,port,dog\nlearn,2,28,port,cat\nlearn,6,52,port,dog\nlearn,5,16,port,dog\n', output: 'C 0.01 0.667\nC 10 0.583\nchoose 0.01\nbaseline 0.875\ntest 0.875', note: '懲罰重的反而比較好；永遠猜最多的一類就有 0.875' },
        { kind: 'edge', input: '100 1 0.01\nset,x1,x2,kind,y\nlearn,8,42,port,yes\nlearn,8,31,lake,yes\nlearn,8,27,port,yes\nlearn,8,50,port,yes\nlearn,0,44,port,no\nlearn,8,30,port,yes\ntest,9,54,lake,yes\ntest,2,35,lake,no\nlearn,1,52,port,no\ntest,0,15,lake,no\nlearn,7,55,lake,yes\ntest,9,50,port,yes\nlearn,6,36,port,yes\nlearn,6,34,port,yes\nlearn,7,25,port,yes\nlearn,0,22,port,no\ntest,8,23,lake,yes\nlearn,9,48,port,yes\nlearn,1,,lake,no\nlearn,9,58,lake,yes\nlearn,8,29,lake,yes\nlearn,2,36,port,no\nlearn,4,29,port,no\nlearn,8,,lake,yes\ntest,9,27,lake,yes\nlearn,0,,lake,no\n', output: 'C 0.01 0.650\nC 1 0.950\nC 100 0.950\nchoose 1\nbaseline 0.667\ntest 1.000', note: '1 和 100 同分，選 1' },
        { kind: 'edge', input: '0.1 1 10\nset,x1,x2,kind,y\nlearn,2,24,port,no\nlearn,0,37,port,no\ntest,,24,lake,yes\nlearn,,40,port,yes\nlearn,4,35,port,no\nlearn,51,37,port,no\nlearn,7,43,lake,yes\ntest,9,19,port,yes\ntest,,52,port,no\nlearn,2,41,lake,no\nlearn,1,,lake,no\nlearn,3,,lake,no\nlearn,0,43,lake,no\ntest,1,21,port,no\nlearn,8,18,lake,yes\ntest,1,30,lake,no\ntest,4,34,lake,yes\nlearn,4,13,port,yes\nlearn,4,54,port,no\n', output: 'C 0.1 0.604\nC 1 0.625\nC 10 0.708\nchoose 10\nbaseline 0.500\ntest 0.667', note: '`yes` 剛好 4 列，可以做；x1 有一個 51，用平均補空白會選錯 C' },
        { kind: 'error', input: '1 0.1\nset,x1,x2,kind,y\nlearn,1,20,lake,no\nlearn,2,,port,no\nlearn,3,40,lake,no\nlearn,5,30,port,no\nlearn,8,50,lake,yes\nlearn,7,20,port,yes\nlearn,9,30,lake,yes\ntest,9,10,lake,yes\ntest,8,15,port,yes\n', output: 'only 3 learning rows of yes', note: '`yes` 在學習的列只有 3 列；測試的列不算' },
      ],
      hints: [
        '把前處理和模型包成一條流程（ML23），`cross_val_score` 才會在每一折裡面重新學中位數與平均。',
        '沒看過的類別要用 `handle_unknown="ignore"`。',
        '常見錯誤（測資會抓到）：用測試的列選 C、把測試的列也拿去算基準、同分時選到比較大的 C。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

FOLDS = 4
choices = sorted(map(float, sys.stdin.readline().split()))
table = pd.read_csv(sys.stdin, dtype={"set": str, "kind": str, "y": str})
learn, test = table[table["set"] == "learn"], table[table["set"] == "test"]
features = ["x1", "x2", "kind"]
counts = learn["y"].value_counts().sort_index()


def flow(c):
    numbers = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
    prepare = ColumnTransformer([
        ("num", numbers, ["x1", "x2"]),
        ("cat", OneHotEncoder(handle_unknown="ignore"), ["kind"])])
    return make_pipeline(prepare, LogisticRegression(C=c))


if counts.min() < FOLDS:
    few = counts[counts < FOLDS].index[0]
    print(f"only {counts[few]} learning rows of {few}")
else:
    folds = StratifiedKFold(FOLDS)
    means = {c: cross_val_score(flow(c), learn[features], learn["y"],
                                cv=folds).mean() for c in choices}
    for c, mean in means.items():
        print(f"C {c:g} {mean:.3f}")
    top = max(means.values()) - 1e-9       # 留一點空間，同分才算同分
    best = next(c for c in choices if means[c] > top)      # 同分選小的
    print(f"choose {best:g}")
    print(f"baseline {(test['y'] == counts.idxmax()).mean():.3f}")
    final = flow(best).fit(learn[features], learn["y"])
    print(f"test {final.score(test[features], test['y']):.3f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml25-q-metric', prompt: '信用卡公司要抓盜刷：每 1,000 筆有 2 筆是盜刷，漏掉一筆平均損失 8,000 元，誤擋一筆要花 20 元的客服時間。專題的成功指標，哪一個最合適？',
      options: ['準確率', '誤擋與漏掉的總金額，並和「全部放行」比較', '訓練需要的時間', '特徵的數量'],
      answer: 1, explanation: '全部放行的準確率就有 99.8%，分不出好壞。兩種錯的代價差 400 倍，直接用金額算，才和公司的目的一致；也要和現在的做法比，才知道值不值得。',
    },
    {
      id: 'ml25-q-when', prompt: '要在病人掛號時預測他會不會爽約。下面哪一欄不能當特徵？',
      options: ['過去一年爽約的次數', '離看診日還有幾天', '看診當天櫃台的報到時間', '掛號的管道'],
      answer: 2, explanation: '報到時間要到看診當天才有，爽約的人根本沒有這個值，它等於答案。其他三欄在掛號的當下都已經知道了。',
    },
    {
      id: 'ml25-q-order', prompt: '下面哪一個順序，測試集的分數最可信？',
      options: ['看全部資料選特徵 → 切分 → 調參 → 測試', '切分 → 在測試集比較三個模型 → 選最好的 → 報告它的分數', '切分 → 用學習的部分探索、比較、調參、選門檻 → 測試一次', '切分 → 調參 → 測試 → 分數不好，換種子重新切'],
      answer: 2, explanation: '第一個順序選特徵時看過測試集；第二個用測試集挑冠軍，分數偏樂觀；第四個一直換考卷，直到考得好為止。只有第三個，測試集沒有影響任何決定。',
    },
    {
      id: 'ml25-q-perfect', prompt: '第一次訓練，交叉驗證的 AUC 就有 0.998，而同行的報告大約是 0.80。接下來該做什麼？',
      options: ['檢查有沒有洩漏：重要性最高的欄什麼時候才知道、有沒有重複的列', '立刻上線，以免被同行追過', '換一個更複雜的模型，爭取 0.999', '把 AUC 換成準確率再報告'],
      answer: 0, explanation: '好得不合理，最常見的原因是洩漏，或同一列同時出現在學習與評分的部分。先看模型最依賴哪一欄，再問那一欄在預測的當下知不知道。',
    },
    {
      id: 'ml25-q-threshold', prompt: '白檢查的代價是 2，漏掉的代價是 8，而且模型的機率可信。機率至少多少，就值得檢查？',
      options: ['0.5', '0.25', '0.2', '0.8'],
      answer: 2, explanation: '檢查而它沒壞，代價是 2 ×（1 − p）；不檢查而它壞了，代價是 8 × p。兩邊相等時 p ＝ 2 ÷ (2 ＋ 8) ＝ 0.2。0.25 是 2 ÷ 8，忘了故障的車檢查起來不算浪費。',
    },
    {
      id: 'ml25-q-tie', prompt: '同樣的 5 折，線性模型的 F1 是 0.71 ± 0.05，梯度提升是 0.72 ± 0.06。主管要在每一次拒絕申請時說明理由。怎麼選？',
      options: ['梯度提升，因為 0.72 比較高', '線性模型：差距遠小於標準差，而且比較容易說明', '兩個都不能用，標準差太大', '換種子，直到其中一個明顯獲勝'],
      answer: 1, explanation: '0.01 的差距換個種子就可能反過來，不能當作理由。分數分不出高下時，就看其他需求，這裡是要能說明。一直換種子，只是在挑自己想要的結果。',
    },
    {
      id: 'ml25-q-drop', prompt: '交叉驗證的花費是每列 0.30，測試集是每列 0.41，仍然比現在的做法（0.60）便宜。報告該怎麼寫？',
      options: ['寫 0.30，因為它用了比較多資料', '回去調整門檻，直到測試集也是 0.30', '寫 0.41，說明交叉驗證是 0.30，以及測試集有多大', '兩個平均，寫 0.355'],
      answer: 2, explanation: '設定是照著交叉驗證選的，0.30 偏樂觀。新資料的估計是測試集的 0.41，另一個數字和資料大小一起寫，看的人才能判斷差距。再回去調，就用掉了唯一乾淨的考卷。',
    },
    {
      id: 'ml25-q-loop', prompt: '模型上線半年：它說會壞的車，當晚都修好了。現在要用這半年的紀錄重新訓練。最該擔心什麼？',
      options: ['資料變多，訓練太慢', '被檢查過的危險車輛，標籤都變成「正常」，模型會學到它們很安全', '車色的種類變多', '沒有任何問題，資料越多越好'],
      answer: 1, explanation: '模型的行動改變了結果，紀錄裡的「正常」有一部分是因為修過。要記下檢查時有沒有發現問題，或保留一小部分隨機的對照，才知道真正的風險。',
    },
  ],
};
