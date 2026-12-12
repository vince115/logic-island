import type { LessonContent } from '../schema';
import type { ClassificationSpec } from '@/lib/ml/classification';
import type { RegressionSpec } from '@/lib/ml/regression';

/**
 * ML19 模型評估指標. A calculation lesson on the metric explorer (ENG-ML8a), without Python. One made-up story: a company
 * rents out 200 ice machines and wants to know on Monday which of them break down this week. The ten machines of section 3
 * and the four trips of section 5 are for working by hand. Every number in the prose is src/lib/ml/metrics.ts's
 * (tests/ml19-facts.test.ts recomputes them): thresholds are chosen on the validation part and reported on the test part.
 */
const ice: ClassificationSpec = { features: ['shake', 'heat'], target: 'state', split: { test: 0.3, validation: 0.3, seed: 3 }, scale: 'standard', model: { kind: 'logistic', c: 1 } };
const ride: RegressionSpec = { features: ['distance', 'parcels'], target: 'minutes', split: { test: 0.25, seed: 5 }, scale: 'none', model: { kind: 'ols' } };
const dispatch = { fp: 1, fn: 10 }, stop = { fp: 10, fn: 1 };

export const ML19: LessonContent = {
  lessonId: 'ML19',
  motivation: '一家公司把 200 台製冰機租給港邊的店家。機器壞在半夜，整櫃的冰都會化掉，所以維修隊想在星期一就知道：這一週哪幾台會故障？工程師做了一個模型，報告寫著「準確率 88%」。隊長很滿意，直到有人問：九台真的壞掉的機器，它抓到幾台？答案是四台。同一個模型，換一個數字來看，評價就完全不同。本課讓你從混淆矩陣算出準確率、精確率、召回率與 F1，畫出 ROC 與 PR 曲線，為預測數字的模型挑 MAE、RMSE 或 R²，最後回答最重要的問題：在這個情境裡，到底該看哪一個？',
  sections: [
    {
      id: 'ml19-matrix', title: '88% 準，卻漏掉一半以上：從混淆矩陣開始',
      blocks: [
        { type: 'p', text: '每一台機器有兩個讀數：震動和壓縮機溫度。模型是 ML09 的邏輯迴歸，替每一台算出「這一週會故障」的機率，到了決策門檻就判成「故障」。200 台裡有 28 台真的故障（14%），分成訓練 80 台、驗證 60 台、測試 60 台。測試的 60 台裡有 9 台故障，門檻用預設的 50%，結果是這張混淆矩陣（confusion matrix）：' },
        { type: 'table', head: ['真正的類別', '判成「故障」', '判成「正常」'], rows: [
          ['故障（9 台）', '4（TP，抓到了）', '5（FN，漏報）'],
          ['正常（51 台）', '2（FP，誤報）', '49（TN，放對了）'],
        ] },
        { type: 'p', text: '四個縮寫拆成兩個字母來讀。第二個字母是模型說的話：P（positive）是判成「故障」，N（negative）是判成「正常」。第一個字母是它說得對不對：T 對，F 錯。所以 FN 是「它說正常，但說錯了」，也就是漏掉一台會壞的。我們在找的那一類叫正類，這裡是「故障」；正類是看你要找什麼來定的，不是指好的那一類。' },
        { type: 'p', text: '準確率（accuracy）是答對的比例：(4 ＋ 49) ÷ 60 ＝ 88.3%。聽起來不錯，但想像一個什麼都不看的懶惰模型，對每一台都說「正常」：它答對 51 台，準確率是 51 ÷ 60 ＝ 85%。我們的模型只多答對 2 台。故障越少見，懶惰模型的準確率就越高，準確率也就越看不出模型有沒有本事。' },
        { type: 'p', text: '在下面動手看。先留在「混淆矩陣」，把「決策門檻」從 50% 往左拉到 15%，看四個格子怎麼搬家：同一橫列的兩格加起來永遠是 9 和 51，因為機器真正的狀況不會隨門檻改變。' },
        { type: 'example', id: 'ml19-x-matrix' },
        { type: 'callout', tone: 'warning', title: '先問「一律猜最多的那一類」是幾分', text: '看到任何準確率，先算出懶惰模型的分數再比。故障只占 1% 時，一律說「正常」就有 99%，這時候「準確率 98%」的模型其實比什麼都不做還差。' },
      ],
    },
    {
      id: 'ml19-rates', title: '精確率與召回率：兩個方向的問題',
      blocks: [
        { type: 'p', text: '隊長真正想知道的是兩個問題。「你叫我去看的機器，有幾成真的會壞？」這是精確率（precision），分母是模型說「故障」的台數。「真的會壞的機器，你抓到幾成？」這是召回率（recall，也叫敏感度），分母是真正故障的台數。兩個的分子都是 TP，差別只在分母。' },
        { type: 'table', head: ['指標', '算式', '門檻 50%', '門檻 15%'], rows: [
          ['準確率', '(TP ＋ TN) ÷ 全部', '53 ÷ 60 ＝ 0.883', '52 ÷ 60 ＝ 0.867'],
          ['精確率', 'TP ÷ (TP ＋ FP)', '4 ÷ 6 ＝ 0.667', '8 ÷ 15 ＝ 0.533'],
          ['召回率', 'TP ÷ (TP ＋ FN)', '4 ÷ 9 ＝ 0.444', '8 ÷ 9 ＝ 0.889'],
          ['特異度', 'TN ÷ (TN ＋ FP)', '49 ÷ 51 ＝ 0.961', '44 ÷ 51 ＝ 0.863'],
          ['F1', '2TP ÷ (2TP ＋ FP ＋ FN)', '8 ÷ 15 ＝ 0.533', '16 ÷ 24 ＝ 0.667'],
        ] },
        { type: 'p', text: '門檻從 50% 降到 15%，準確率掉了一點，召回率卻從四成多升到將近九成，代價是精確率下降：叫維修隊跑 15 趟，有 7 趟白跑。門檻放低，召回率只會上升或不變，因為原本抓到的不會丟掉；精確率通常會下降，但不保證，多抓進來的剛好都是真的故障時，它反而會上升。' },
        { type: 'p', text: '只看其中一個，都可以作弊。把每一台都判成「故障」，召回率就是 100%，精確率只剩 9 ÷ 60 ＝ 15%。反過來，只判最有把握的一台，精確率很容易是 100%，其他八台全漏掉。所以這兩個數字要一起報。' },
        { type: 'p', text: '想合成一個數字，就用 F1：精確率和召回率的調和平均，2 × 精確率 × 召回率 ÷ (精確率 ＋ 召回率)，整理之後就是表裡的算式。為什麼不用一般的平均？全部判成「故障」時，一般的平均是 (1 ＋ 0.15) ÷ 2 ＝ 0.575，看起來還可以；調和平均是 2 × 0.15 × 1 ÷ 1.15 ＝ 0.261，會被比較差的那一個拉住。兩個都好，F1 才會高。' },
        { type: 'p', text: 'F1 把兩者看得一樣重。比較怕漏報時，可以用 F2，它把召回率看成精確率的兩倍重要：5TP ÷ (5TP ＋ 4FN ＋ FP)。比較怕誤報就用 F0.5。門檻 50% 的 F2 是 20 ÷ 42 ＝ 0.476，門檻 15% 是 40 ÷ 51 ＝ 0.784，差距比 F1 更明顯。' },
        { type: 'callout', tone: 'warning', title: '分母是 0 的時候', text: '門檻拉到 95%，模型一台都沒有判成「故障」，精確率的分母是 TP ＋ FP ＝ 0，這時它沒有值，不是 0，也不是 100%。頁面會寫「沒有（分母是 0）」。有些工具會自動補 0 並跳出警告，看到精確率剛好是 0 時，先確認是不是這個原因。' },
      ],
    },
    {
      id: 'ml19-curves', title: '一次看完所有門檻：ROC 與 PR 曲線',
      blocks: [
        { type: 'p', text: '到目前為止，每個數字都綁著一個門檻。想比較兩個模型本身，就把所有的門檻都走一遍，畫成一條線。用十台機器手算一次，它們照模型給的機率由高到低排好：' },
        { type: 'table', head: ['故障機率', '0.9', '0.8', '0.7', '0.6', '0.5', '0.4', '0.3', '0.2', '0.15', '0.1'], rows: [
          ['真正的狀況', '故障', '故障', '正常', '故障', '正常', '正常', '故障', '正常', '正常', '正常'],
        ] },
        { type: 'p', text: 'ROC 曲線的縱軸是召回率，橫軸是偽陽性率（false positive rate）：正常的機器裡，被誤報的比例，FP ÷ (FP ＋ TN)，也就是 1 減特異度。門檻從最高慢慢往下放，每次多判一台：是故障（共 4 台）就往上走 1/4，是正常（共 6 台）就往右走 1/6。' },
        { type: 'table', head: ['機率到多少就判故障', 'TP', 'FP', '召回率', '偽陽性率', '精確率'], rows: [
          ['（都不判）', '0', '0', '0', '0', '沒有'],
          ['0.9', '1', '0', '0.25', '0', '1'],
          ['0.8', '2', '0', '0.5', '0', '1'],
          ['0.7', '2', '1', '0.5', '0.167', '0.667'],
          ['0.6', '3', '1', '0.75', '0.167', '0.75'],
          ['0.5', '3', '2', '0.75', '0.333', '0.6'],
          ['0.4', '3', '3', '0.75', '0.5', '0.5'],
          ['0.3', '4', '3', '1', '0.5', '0.571'],
          ['0.1（全判）', '4', '6', '1', '1', '0.4'],
        ] },
        { type: 'p', text: '線越快衝到左上角越好：抓到很多故障，卻還沒有誤報。把整條線濃縮成一個數字，就是線下面的面積 AUC（area under the curve）。它還有一個更好記的意思：隨便挑一台故障的、一台正常的，模型給故障那台比較高機率的比例。4 台故障和 6 台正常可以配成 24 對。0.9 和 0.8 各贏 6 台，0.6 輸給 0.7、贏 5 台，0.3 只贏 3 台：6 ＋ 6 ＋ 5 ＋ 3 ＝ 20，AUC ＝ 20 ÷ 24 ＝ 0.833。亂猜是 0.5，完全排對是 1。' },
        { type: 'p', text: 'PR 曲線換成看召回率（橫軸）與精確率（縱軸），越靠右上角越好。它的摘要是平均精確率（average precision，AP）：每多抓到一台故障，就記下當時的精確率，再取平均。上面的四次是 1、1、0.75、0.571，平均是 0.830。PR 曲線亂猜的水準不是 0.5，而是正類所占的比例：十台裡有 4 台故障，就是 0.4。' },
        { type: 'p', text: '現在看製冰機。先在「ROC 曲線」拉動門檻，點會沿著線走，線本身不動；再切到「PR 曲線」。展開「曲線上的每一點」可以對照數字。' },
        { type: 'example', id: 'ml19-x-curves' },
        { type: 'p', text: '測試集的 AUC 是 0.935：9 台故障和 51 台正常的可以配成 459 對，排對 428 對，另外 2 對機率一樣，平手各算半對。線上斜著走的兩小段，就是平手的故障和正常機器一起被判進來。AUC 看起來幾乎滿分，AP 卻只有 0.720。兩個都沒有算錯，它們的分母不同。門檻 15% 時，7 次誤報除以 51 台正常的，偽陽性率只有 0.137，在 ROC 圖上還很靠左；但 7 次誤報放在 15 趟出勤裡，精確率就只剩 0.533。正常的機器越多，ROC 越容易把誤報藏起來。所以故障這種少見的事，PR 曲線比較誠實；記得和亂猜的水準 9 ÷ 60 ＝ 0.15 比，0.720 已經好很多了。' },
        { type: 'callout', tone: 'warning', title: 'AUC 高，不代表可以直接上場', text: 'AUC 只看排隊的先後，不看機率的大小，也不告訴你門檻該放哪裡。把每一台的機率都除以 10，順序沒有變，AUC 一點也不會變，可是用 50% 當門檻就一台都抓不到了。AUC 適合比較模型；真的要派人出去，還是得選一個門檻，看那裡的精確率和召回率。' },
      ],
    },
    {
      id: 'ml19-cost', title: '選門檻：先問兩種錯各要賠多少',
      blocks: [
        { type: 'p', text: 'ML09 用誤報和漏報的代價選過門檻，這裡把它接上今天的指標。隊長估算：白跑一趟賠 1 千元，漏掉一台、冰全化掉要賠 10 千元。總成本 ＝ 1 × FP ＋ 10 × FN。選門檻用驗證集，測試集留到最後報告一次。' },
        { type: 'table', head: ['門檻（驗證集）', 'FP', 'FN', '準確率', 'F1', '派人檢查：1 × FP ＋ 10 × FN', '自動停機：10 × FP ＋ 1 × FN'], rows: [
          ['5%', '18', '1', '0.683', '0.486', '28', '181'],
          ['15%', '5', '1', '0.900', '0.750', '15（最低）', '51'],
          ['35%', '1', '2', '0.950', '0.842', '21', '12'],
          ['50%', '1', '7', '0.867', '0.429', '71', '17'],
          ['70%', '0', '9', '0.850', '0.182', '90', '9（最低）'],
        ] },
        { type: 'p', text: '派人檢查時，19 個門檻裡成本最低的是 15%。到測試集報告一次：8 台抓到、1 台漏掉、7 趟白跑，成本 17 千元；用預設的 50% 是 2 ＋ 50 ＝ 52 千元。' },
        { type: 'p', text: '同一個模型，換一個用法，答案就換了。如果模型說「故障」就自動停機，誤停一台正在賺錢的機器要賠 10 千元，漏掉一台有店員當場處理，只賠 1 千元。這時最低的是 70%，測試集的成本是 7 千元，用 50% 是 25 千元。模型沒有重新訓練，機率一個都沒有改，改的只是「哪一種錯比較貴」。' },
        { type: 'p', text: '表裡還有一件事：準確率和 F1 最高的是 35%，兩個情境的最佳門檻卻都不是它。準確率把兩種錯算得一樣重，F1 把精確率和召回率算得一樣重，兩者都不知道你的帳本。說得出代價時，直接算成本；說不出來時，才用 F1 這種現成的折衷。' },
        { type: 'example', id: 'ml19-x-cost' },
        { type: 'callout', tone: 'warning', title: '在測試集上挑門檻', text: '把「看哪一份資料」換成「測試集」，派人檢查時成本最低的門檻其實是 10%，只要 9 千元。看到以後改用 10%、報告 9 千元，就是拿測試集做決定，這個數字會比以後真正遇到的樂觀。該報告的是 17 千元。' },
        { type: 'callout', tone: 'note', title: '九台故障很少', text: '測試集只有 9 台故障，多抓到或少抓到一台，召回率就差 11 個百分點。所以 0.889 和 0.778 的差別可能只是一台機器的運氣。報告比率時，把台數一起寫出來：「8 ／ 9 台」。怎麼讓分數更穩，是下一課交叉驗證的主題。' },
      ],
    },
    {
      id: 'ml19-errors', title: '預測的是數字：MAE、RMSE 與 R²',
      blocks: [
        { type: 'p', text: '維修隊還有一個模型，用距離和要帶的零件箱數，預測多少分鐘會到。答案是數字，沒有「對」或「錯」，只有差多少，所以混淆矩陣用不上。先用四趟手算：' },
        { type: 'table', head: ['真正的時間', '預測', '誤差', '誤差的絕對值', '誤差的平方'], rows: [
          ['20', '22', '−2', '2', '4'],
          ['30', '27', '3', '3', '9'],
          ['40', '44', '−4', '4', '16'],
          ['50', '47', '3', '3', '9'],
        ] },
        { type: 'list', items: [
          'MAE（平均絕對誤差）：(2 ＋ 3 ＋ 4 ＋ 3) ÷ 4 ＝ 3 分鐘。意思最直接：平均差 3 分鐘。',
          'RMSE（均方根誤差）：先平方再平均，(4 ＋ 9 ＋ 16 ＋ 9) ÷ 4 ＝ 9.5，再開根號，約 3.08 分鐘。單位也是分鐘，但大的誤差平方之後會占比較多。',
          'R²：1 − 模型的誤差平方和 ÷ 一律猜平均的誤差平方和。平均是 35，一律猜 35 的平方和是 225 ＋ 25 ＋ 25 ＋ 225 ＝ 500，所以 R² ＝ 1 − 38 ÷ 500 ＝ 0.924。它沒有單位：1 是完全準，0 是和猜平均一樣，比猜平均還差就會是負的。',
        ] },
        { type: 'p', text: 'MAE 和 RMSE 該選哪一個，看你怕不怕偶爾一次差很多。甲方法五趟各差 4 分鐘，乙方法四趟只差 1 分鐘、一趟差 11 分鐘。甲的 MAE 是 4、RMSE 是 4；乙的 MAE 是 3、RMSE 是 5。看 MAE 選乙，看 RMSE 選甲。同一份預測的 RMSE 一定不會小於 MAE，兩者差得越多，表示誤差越集中在少數幾筆。' },
        { type: 'p', text: '下面是真正訓練出來的模型，測試集有 20 趟。把滑桿往右拉，讓誤差最大的那一趟（第 49 列）晚得更多，例如那天橋封了，看三個指標各自動了多少。' },
        { type: 'example', id: 'ml19-x-ride' },
        { type: 'table', head: ['第 49 列再晚', 'MAE', 'RMSE', 'R²'], rows: [
          ['0 分鐘', '2.756', '3.666', '0.833'],
          ['30 分鐘', '4.256', '9.118', '0.362'],
          ['60 分鐘', '5.756', '15.583', '0.086'],
        ] },
        { type: 'p', text: '20 趟裡只有一趟變了。MAE 每次多 30 ÷ 20 ＝ 1.5 分鐘，穩穩地加；RMSE 變成原來的四倍多；R² 從 0.833 掉到快要和猜平均一樣。其他 19 趟的預測一個字都沒改。所以指標忽然變差時，先去看是整體變差，還是被一兩筆拉走，再決定那一筆是記錯了，還是真的會發生的事。' },
        { type: 'callout', tone: 'warning', title: '拿 R² 比較不同的資料', text: 'R² 的分母是「這份資料本身有多分散」。同樣平均差 3 分鐘，在 10 到 60 分鐘的路線上 R² 很高，在都是 20 分鐘上下的路線上就很低。不同資料的 R² 不能直接比高下，也不要只報 R²，要附上有單位的 MAE 或 RMSE。' },
      ],
    },
    {
      id: 'ml19-choose', title: '這個情境，該看哪一個？',
      blocks: [
        { type: 'p', text: '指標沒有最好，只有合不合用。照順序問四個問題：' },
        { type: 'list', ordered: true, items: [
          '答案是類別還是數字？數字用 MAE、RMSE、R²；類別往下問。',
          '要找的那一類少不少見？少見就別靠準確率，改看精確率、召回率與 PR 曲線。',
          '哪一種錯比較貴？怕漏報看召回率，怕誤報看精確率；說得出金額就直接算成本。',
          '現在是要比較模型，還是要決定怎麼用？比較模型可以用 AUC 或 AP；決定怎麼用，就在驗證集選一個門檻，再報告那個門檻的數字。',
        ] },
        { type: 'table', head: ['情境', '比較貴的錯', '先看什麼'], rows: [
          ['第一輪疾病篩檢，陽性的人會再做精密檢查', '漏掉生病的人', '召回率；同時看精確率，免得精密檢查排不完'],
          ['把信自動丟進垃圾信匣，使用者很少去翻', '把重要的信當成垃圾', '精確率'],
          ['從一萬筆交易裡挑 50 筆給人工查', '名額有限，挑錯就浪費', '前 50 筆的精確率，或 AP'],
          ['兩類一樣多，兩種錯也一樣貴', '沒有差別', '準確率就夠了'],
          ['預測外送時間，偶爾晚一小時會被退單', '少數幾次差很多', 'RMSE，再附上 MAE'],
          ['預測每天要備幾份料，資料裡常有輸入錯誤', '不想被錯的那幾筆帶走', 'MAE'],
        ] },
        { type: 'p', text: '實際上會報告不只一個數字，但要先講好用哪一個做決定，其他的當作底線。例如：「在召回率至少 85% 的門檻裡，選精確率最高的。」先看完所有指標，再挑最好看的那個來說，和在測試集上挑門檻是同一種錯。' },
        { type: 'callout', tone: 'note', title: '這一課沒有講到的', text: '三類以上時，每一類都可以當一次正類，算出各自的精確率與召回率，再平均；各類權重相同的叫 macro，把所有次數加在一起算的叫 micro。另外，「模型說 30%，是不是真的十次發生三次」是機率校準的問題，AUC 和 F1 都回答不了。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ml19-q-lazy', prompt: '1,000 筆刷卡交易裡有 10 筆是盜刷。某個模型的準確率是 98.5%。最合理的反應是？',
      options: ['很好，1,000 筆只錯 15 筆', '盜刷的召回率一定也有 98.5%', '不夠好：一律說「不是盜刷」就有 99%，要再看精確率與召回率', '把門檻調高，準確率就會超過 99%，問題就解決了'],
      answer: 2, explanation: '懶惰模型答對 990 筆，準確率 99%，比 98.5% 還高。只錯 15 筆聽起來少，但盜刷總共才 10 筆，這 15 筆錯誤可能包含全部的盜刷。準確率和召回率的分母不同，不能互相代替。把門檻調到沒有一筆被抓，準確率確實是 99%，卻一筆盜刷都沒有找到。',
    },
    {
      id: 'ml19-q-which', prompt: '模型把 40 封信判成垃圾信，其中 30 封真的是；信箱裡總共有 50 封垃圾信。精確率和召回率各是多少？',
      options: ['精確率 0.75，召回率 0.6', '精確率 0.6，召回率 0.75', '精確率 0.8，召回率 0.6', '精確率 0.75，召回率 0.8'],
      answer: 0, explanation: 'TP ＝ 30。精確率的分母是模型判成垃圾的 40 封：30 ÷ 40 ＝ 0.75。召回率的分母是真正的 50 封：30 ÷ 50 ＝ 0.6。兩個寫反，是把分母弄反了；0.8 是 40 ÷ 50，拿判出來的數量除以真正的數量，裡面還混著 10 封誤報。',
    },
    {
      id: 'ml19-q-threshold', prompt: '其他都不變，只把決策門檻從 50% 降到 30%。下面哪一句一定成立？',
      options: ['精確率一定下降', '召回率不會下降', 'AUC 會上升', '準確率一定下降'],
      answer: 1, explanation: '門檻降低，原本判成正類的全部都還在，TP 只會增加或不變，而真正的正類總數不變，所以召回率不會下降。精確率通常下降，但多抓進來的如果大多是真的，反而會上升；準確率也是兩個方向都有可能；AUC 看的是全部的門檻，和現在選哪一個無關。',
    },
    {
      id: 'ml19-q-f1', prompt: '甲模型的精確率是 0.9、召回率是 0.1；乙模型兩個都是 0.4。比較它們的 F1，哪一句正確？',
      options: ['甲比較高，因為一般的平均是 0.5，比 0.4 高', '一樣高，因為 F1 只看 TP', '無法比較，還要知道 TN 有多少', '乙比較高：甲是 0.18，乙是 0.4'],
      answer: 3, explanation: '甲：2 × 0.9 × 0.1 ÷ (0.9 ＋ 0.1) ＝ 0.18。乙：2 × 0.4 × 0.4 ÷ 0.8 ＝ 0.4。調和平均會被比較差的那一個拉住，所以甲的高精確率救不了它。F1 用到 TP、FP 和 FN，不是只看 TP；它完全不看 TN，所以不需要知道。',
    },
    {
      id: 'ml19-q-auc', prompt: '某個模型在測試集的 AUC 是 0.8。這句話的意思是？',
      options: ['80% 的資料分類正確', '隨便挑一筆正類和一筆負類，大約有八成的機會，模型給正類比較高的機率', '門檻設在 80% 時效果最好', '模型說「是」的時候，有 80% 是對的'],
      answer: 1, explanation: 'AUC 是「一正一負配成一對，排對先後」的比例。分類正確的比例是準確率，要先選定門檻才算得出來；AUC 不會告訴你門檻該放哪裡；說「是」的時候有幾成對，是精確率。',
    },
    {
      id: 'ml19-q-pr', prompt: '10,000 台機器裡只有 20 台會故障。模型的 ROC 曲線很漂亮，AUC 是 0.97。某個門檻的召回率是 0.9、偽陽性率是 0.02。維修隊照這個門檻派工，大約會遇到什麼情況？',
      options: ['幾乎每一趟都有收穫，因為偽陽性率只有 2%', '白跑的大約占 2%', '大約 18 趟有收穫、200 趟白跑，精確率不到一成', '大約漏掉 200 台故障'],
      answer: 2, explanation: '抓到 20 × 0.9 ＝ 18 台。正常的有 9,980 台，2% 就是大約 200 台誤報，精確率大約 18 ÷ 218 ＝ 8%。偽陽性率的分母是正常的台數，不是出勤的次數，所以 2% 不是「白跑的比例」。漏掉的只有 2 台。正類很少時，要看 PR 曲線才看得到這件事。',
    },
    {
      id: 'ml19-q-rmse', prompt: '兩個模型預測同一批外送時間。甲的 MAE 是 5 分鐘、RMSE 是 5.2 分鐘；乙的 MAE 是 4 分鐘、RMSE 是 11 分鐘。最合理的解讀是？',
      options: ['乙平常比較準，但偶爾會差很多；能不能接受，要看晚很多的代價', '乙一定比較好，因為 MAE 比較低', '乙的 RMSE 一定算錯了，不可能比 MAE 大這麼多', '甲的誤差都集中在少數幾筆'],
      answer: 0, explanation: 'RMSE 遠大於 MAE，表示誤差集中在少數幾筆，所以是乙偶爾差很多。哪一個比較好，要看大誤差的代價，不能只看 MAE。RMSE 只要不小於 MAE 就合理，沒有上限是兩倍這種事。甲的兩個數字很接近，表示每一筆差得都差不多。',
    },
    {
      id: 'ml19-q-choose', prompt: '社群網站要做一個模型，一判定違規就立刻刪文，而且作者沒有機會申訴。漏掉的違規貼文，之後還有人工巡查會處理。選門檻時，應該最重視什麼？',
      options: ['召回率，違規的一篇都不能漏', '準確率，因為它把所有情況都算進去了', 'AUC，因為它和門檻無關', '精確率，因為刪錯了救不回來，漏掉的還有人會處理'],
      answer: 3, explanation: '比較貴的錯是誤報（刪掉沒有違規的文章），所以先守住精確率，再看召回率能做到多少。漏掉的有後面的巡查接著，不是最貴的錯。違規的貼文很少，準確率會被大量的正常貼文撐高。AUC 和門檻無關，正好表示它不能幫你選門檻。',
    },
  ],
  ml: {
    datasets: [
      {
        id: 'ml19-ice', title: '200 台製冰機', note: '每一列是一台製冰機星期一的讀數，以及那一週有沒有故障；',
        columns: [
          { id: 'shake', label: '震動', type: 'number', unit: 'mm/s', decimals: 1 },
          { id: 'heat', label: '壓縮機溫度', type: 'number', unit: '°C' },
          { id: 'state', label: '這一週', type: 'category', values: ['正常', '故障'] },
        ],
        recipe: { seed: 20261479, count: 200, columns: {
          shake: { kind: 'normal', mean: 4, sd: 1.2, min: 1 }, heat: { kind: 'normal', mean: 62, sd: 6 },
          state: { kind: 'threshold', intercept: 0, terms: { shake: 1, heat: 0.15 }, noise: 1.1, at: 15.2, above: '故障', below: '正常' },
        } },
      },
      {
        id: 'ml19-ride', title: '80 趟出勤', note: '每一列是維修隊的一趟出勤；',
        columns: [
          { id: 'distance', label: '距離', type: 'number', unit: '公里', decimals: 1 },
          { id: 'parcels', label: '零件箱數', type: 'number', unit: '箱' },
          { id: 'minutes', label: '到達時間', type: 'number', unit: '分鐘' },
        ],
        recipe: { seed: 1217, count: 80, columns: {
          distance: { kind: 'uniform', min: 1, max: 9 }, parcels: { kind: 'uniform', min: 1, max: 12 },
          minutes: { kind: 'linear', intercept: 8, terms: { distance: 4, parcels: 1.5 }, noise: 4, min: 5 },
        } },
      },
    ],
    explorers: [
      {
        type: 'metric', id: 'ml19-x-matrix', title: '四個格子與六個指標', dataset: 'ml19-ice', views: ['matrix', 'table'],
        description: '拉動決策門檻，看混淆矩陣的四個數字怎麼變，六個指標又怎麼跟著變。', classification: ice, threshold: 0.5,
      },
      {
        type: 'metric', id: 'ml19-x-curves', title: '走過每一個門檻', dataset: 'ml19-ice', views: ['roc', 'pr'],
        description: '同一個模型的 ROC 曲線與 PR 曲線；拉動門檻，看目前的點走到哪裡。', classification: ice, threshold: 0.5,
      },
      {
        type: 'metric', id: 'ml19-x-cost', title: '哪一個門檻最省？', dataset: 'ml19-ice', views: ['cost', 'matrix'],
        description: '先把「看哪一份資料」改成「驗證集」，再改兩種錯的代價，看最省的門檻搬到哪裡。', classification: ice, threshold: 0.5, cost: dispatch,
      },
      {
        type: 'errors', id: 'ml19-x-ride', title: '一趟晚到，三個指標', dataset: 'ml19-ride', views: ['errors', 'table'],
        description: '測試集每一趟的預測與真正的到達時間；把差最多的那一趟再加大，比較三個指標的反應。', regression: ride, extra: { max: 60, step: 5 },
      },
    ],
    exercises: [
      {
        id: 'ml19-m-rates', kind: 'table', title: '練習一：從四個數字算四個指標',
        statement: '用「四個格子與六個指標」，看測試集，把決策門檻拉到 15%。先只看混淆矩陣的四個數字，自己算出下面四個指標，再和下方的表格對照。（取到小數第三位，誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'acc', label: '準確率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.15, rate: 'accuracy' }, answer: 0.867, tolerance: 0.002 },
          { id: 'pre', label: '精確率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.15, rate: 'precision' }, answer: 0.533, tolerance: 0.002 },
          { id: 'rec', label: '召回率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.15, rate: 'recall' }, answer: 0.889, tolerance: 0.002 },
          { id: 'f1', label: 'F1', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.15, rate: 'f1' }, answer: 0.667, tolerance: 0.002 },
        ],
        hints: ['四個數字是 TP 8、FN 1、FP 7、TN 44。', '精確率看直的那一欄（判成「故障」），召回率看橫的那一列（真正故障）。'],
        explanation: '準確率 (8 ＋ 44) ÷ 60 ＝ 0.867；精確率 8 ÷ 15 ＝ 0.533；召回率 8 ÷ 9 ＝ 0.889；F1 ＝ 16 ÷ (16 ＋ 7 ＋ 1) ＝ 0.667。和門檻 50% 相比，準確率幾乎一樣，抓到的故障卻多了一倍。',
        mistakes: [
          { answer: { acc: '0.867', pre: '0.889', rec: '0.533', f1: '0.667' }, why: '精確率和召回率的分母弄反了。' },
          { answer: { acc: '0.867', pre: '0.533', rec: '0.889', f1: '0.711' }, why: '0.711 是精確率和召回率的一般平均，F1 要用調和平均。' },
        ],
      },
      {
        id: 'ml19-m-cheat', kind: 'table', title: '練習二：只看一個數字，會被騙',
        statement: '用同一個瀏覽器互動，看測試集。先把門檻拉到 95%，讀準確率與召回率；再拉到 65%，讀精確率與召回率。',
        blanks: [
          { id: 'acc95', label: '門檻 95%：準確率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.95, rate: 'accuracy' }, answer: 0.85, tolerance: 0.002 },
          { id: 'rec95', label: '門檻 95%：召回率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.95, rate: 'recall' }, answer: 0, tolerance: 0.002 },
          { id: 'pre65', label: '門檻 65%：精確率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.65, rate: 'precision' }, answer: 1, tolerance: 0.002 },
          { id: 'rec65', label: '門檻 65%：召回率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.65, rate: 'recall' }, answer: 0.333, tolerance: 0.002 },
        ],
        hints: ['門檻 95% 時，模型一台都沒有判成「故障」。', '門檻 65% 時，判成「故障」的有 3 台，全都是真的。'],
        explanation: '門檻 95% 就是懶惰模型：準確率 0.85，一台故障都沒抓到。門檻 65% 的精確率是滿分，準確率 0.9 也是測試集裡最高的，可是 9 台故障漏掉了 6 台。',
        mistakes: [
          { answer: { acc95: '0.85', rec95: '0.85', pre65: '1', rec65: '0.333' }, why: '召回率的分母只有故障的 9 台；一台都沒抓到，就是 0。' },
          { answer: { acc95: '0.85', rec95: '0', pre65: '0.333', rec65: '1' }, why: '門檻 65% 的兩個數字填反了：說出口的都對，是精確率 1。' },
        ],
      },
      {
        id: 'ml19-m-curves', kind: 'table', title: '練習三：讀兩條曲線',
        statement: '用「走過每一個門檻」，看測試集。讀出 AUC 與平均精確率（AP），再把門檻拉到 15%，讀偽陽性率與精確率。',
        blanks: [
          { id: 'auc', label: 'AUC', query: { of: 'auc', dataset: 'ml19-ice', classification: ice, part: 'test' }, answer: 0.935, tolerance: 0.002 },
          { id: 'ap', label: '平均精確率（AP）', query: { of: 'average-precision', dataset: 'ml19-ice', classification: ice, part: 'test' }, answer: 0.72, tolerance: 0.002 },
          { id: 'fpr', label: '門檻 15%：偽陽性率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.15, rate: 'fpr' }, answer: 0.137, tolerance: 0.002 },
          { id: 'pre', label: '門檻 15%：精確率', query: { of: 'rate', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.15, rate: 'precision' }, answer: 0.533, tolerance: 0.002 },
        ],
        hints: ['AUC 和偽陽性率在「ROC 曲線」，AP 和精確率在「PR 曲線」，都寫在圖上面那一行。', '切換檢視時，門檻會留在原來的位置。'],
        explanation: '同樣是 7 次誤報：除以 51 台正常的機器是 0.137，看起來很少；放在 15 趟出勤裡，白跑的將近一半，精確率只有 0.533。AUC 0.935 與 AP 0.720 的差距，也是這樣來的。',
        mistakes: [
          { answer: { auc: '0.72', ap: '0.935', fpr: '0.137', pre: '0.533' }, why: 'AUC 在 ROC 曲線上，AP 在 PR 曲線上，填反了。' },
          { answer: { auc: '0.935', ap: '0.72', fpr: '0.467', pre: '0.533' }, why: '0.467 是 7 ÷ 15，出勤裡白跑的比例；偽陽性率的分母是正常的 51 台。' },
        ],
      },
      {
        id: 'ml19-m-dispatch', kind: 'table', title: '練習四：派人檢查，門檻放哪裡',
        statement: '用「哪一個門檻最省？」，先按「恢復預設設定」（誤報 1、漏報 10），再把資料換成「驗證集」。找出成本最低的門檻與它的成本；然後換成「測試集」，讀出這個門檻和 50% 的成本。（門檻可以填 25% 或 0.25 這樣的形式。）',
        blanks: [
          { id: 'best', label: '驗證集成本最低的門檻', query: { of: 'cheapest-threshold', dataset: 'ml19-ice', classification: ice, part: 'validation', cost: dispatch }, answer: 0.15, tolerance: 0.001 },
          { id: 'least', label: '驗證集最低的成本', query: { of: 'mistake-cost', dataset: 'ml19-ice', classification: ice, part: 'validation', threshold: 0.15, cost: dispatch }, answer: 15 },
          { id: 'test', label: '測試集，用選出來的門檻', query: { of: 'mistake-cost', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.15, cost: dispatch }, answer: 17 },
          { id: 'half', label: '測試集，用 50%', query: { of: 'mistake-cost', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.5, cost: dispatch }, answer: 52 },
        ],
        hints: ['圖上面那一行會寫出最低的成本與它的門檻。', '換成測試集之後，不要再看「最低的成本」，只看自己選好的門檻。'],
        explanation: '驗證集選出 15%，成本 15 千元。測試集在 15% 是 7 × 1 ＋ 1 × 10 ＝ 17 千元，在 50% 是 2 × 1 ＋ 5 × 10 ＝ 52 千元。漏報比誤報貴十倍，就值得多跑幾趟。',
        mistakes: [
          { answer: { best: '0.1', least: '9', test: '9', half: '52' }, why: '直接在測試集找最低的成本；選門檻要用驗證集。' },
          { answer: { best: '0.15', least: '15', test: '17', half: '7' }, why: '7 只是 50% 時的錯誤次數（2 ＋ 5），沒有乘上各自的代價。' },
        ],
      },
      {
        id: 'ml19-m-stop', kind: 'table', title: '練習五：改成自動停機',
        statement: '用同一個瀏覽器互動，把「一次誤報的代價」改成 10、「一次漏報的代價」改成 1。用驗證集重新選門檻，再到測試集報告。',
        blanks: [
          { id: 'best', label: '驗證集成本最低的門檻', query: { of: 'cheapest-threshold', dataset: 'ml19-ice', classification: ice, part: 'validation', cost: stop }, answer: 0.7, tolerance: 0.001 },
          { id: 'least', label: '驗證集最低的成本', query: { of: 'mistake-cost', dataset: 'ml19-ice', classification: ice, part: 'validation', threshold: 0.7, cost: stop }, answer: 9 },
          { id: 'test', label: '測試集，用選出來的門檻', query: { of: 'mistake-cost', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.7, cost: stop }, answer: 7 },
          { id: 'half', label: '測試集，用 50%', query: { of: 'mistake-cost', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.5, cost: stop }, answer: 25 },
        ],
        hints: ['兩個選單都要改：誤報 10、漏報 1。', '先看驗證集，再換測試集。'],
        explanation: '誤報變貴，門檻就往右移到 70%：寧可少說，說了就要對。測試集在 70% 沒有誤報、漏掉 7 台，成本 7 千元；50% 是 2 × 10 ＋ 5 ＝ 25 千元。模型還是同一個。',
        mistakes: [
          { answer: { best: '0.15', least: '51', test: '71', half: '25' }, why: '沿用派人檢查時的 15%；代價換了，門檻要重新選。' },
          { answer: { best: '0.7', least: '9', test: '7', half: '52' }, why: '50% 那一格還是用誤報 1、漏報 10 算的。' },
        ],
      },
      {
        id: 'ml19-m-f2', kind: 'table', title: '練習六：手算 F2',
        statement: '頁面上沒有 F2，要自己算：F2 ＝ 5TP ÷ (5TP ＋ 4FN ＋ FP)。用「四個格子與六個指標」讀出測試集在門檻 50% 與 10% 的四個數字，算出兩個 F2。（取到小數第三位，誤差 0.002 以內都算對。）',
        blanks: [
          { id: 'half', label: '門檻 50% 的 F2', query: { of: 'f-beta', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.5, beta: 2 }, answer: 0.476, tolerance: 0.002 },
          { id: 'low', label: '門檻 10% 的 F2', query: { of: 'f-beta', dataset: 'ml19-ice', classification: ice, part: 'test', threshold: 0.1, beta: 2 }, answer: 0.833, tolerance: 0.002 },
        ],
        hints: ['門檻 50%：TP 4、FN 5、FP 2。', '門檻 10%：TP 9、FN 0、FP 9。'],
        explanation: '50%：20 ÷ (20 ＋ 20 ＋ 2) ＝ 0.476。10%：45 ÷ (45 ＋ 0 ＋ 9) ＝ 0.833。10% 有 9 次誤報，F1 是 0.667；F2 比較在意召回率，給的分數就更高。',
        mistakes: [
          { answer: { half: '0.533', low: '0.667' }, why: '這是 F1，精確率和召回率一樣重。' },
          { answer: { half: '0.625', low: '0.556' }, why: '4 乘錯了地方：乘到 FP，沒有乘 FN，變成比較怕誤報。' },
        ],
      },
      {
        id: 'ml19-m-errors', kind: 'table', title: '練習七：一趟晚到，影響多大',
        statement: '用「一趟晚到，三個指標」。先讀原本的 MAE 與 RMSE，再把滑桿拉到 40 分鐘，讀加大之後的 MAE 與 RMSE。',
        blanks: [
          { id: 'mae', label: '原本的 MAE（分鐘）', query: { of: 'outlier-error', dataset: 'ml19-ride', regression: ride, extra: 0, metric: 'mae' }, answer: 2.756, tolerance: 0.005 },
          { id: 'rmse', label: '原本的 RMSE（分鐘）', query: { of: 'outlier-error', dataset: 'ml19-ride', regression: ride, extra: 0, metric: 'rmse' }, answer: 3.666, tolerance: 0.005 },
          { id: 'mae40', label: '加大 40 分鐘後的 MAE', query: { of: 'outlier-error', dataset: 'ml19-ride', regression: ride, extra: 40, metric: 'mae' }, answer: 4.756, tolerance: 0.005 },
          { id: 'rmse40', label: '加大 40 分鐘後的 RMSE', query: { of: 'outlier-error', dataset: 'ml19-ride', regression: ride, extra: 40, metric: 'rmse' }, answer: 11.241, tolerance: 0.005 },
        ],
        hints: ['表格的「原本」和「加大之後」兩欄都會用到。', '測試集有 20 趟，一趟多 40 分鐘，MAE 應該多多少？'],
        explanation: 'MAE 多了 40 ÷ 20 ＝ 2 分鐘，從 2.756 到 4.756，心算就能對。RMSE 從 3.666 跳到 11.241，是原來的三倍，因為那一趟的誤差先平方了。',
        mistakes: [
          { answer: { mae: '2.756', rmse: '3.666', mae40: '42.756', rmse40: '11.241' }, why: '40 分鐘要先平均分給 20 趟，MAE 只多 2 分鐘。' },
          { answer: { mae: '2.756', rmse: '3.666', mae40: '4.756', rmse40: '5.666' }, why: 'RMSE 不會像 MAE 那樣加上 2；大的誤差平方後占得更多。' },
        ],
      },
    ],
  },
};
