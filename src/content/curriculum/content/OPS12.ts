import type { LessonContent } from '../schema';
import type { Pipeline, PipelineTrigger, PromotionRule } from '@/lib/devops/pipeline';
import type { RetrainingExplorer } from '@/lib/devops/types';

const code = String.raw;

/**
 * OPS12 持續訓練與再訓練 (batch 148): the library of OPS09, whose model sorts the readers' messages, over two terms of 80 days
 * (示意資料, D7 over the days: docs/curriculum/OPS5_ENGINES.md §5). Every number of days and trainings in the text is computed
 * by the engine; tests/ops12-numbers.test.ts holds each next to the words that state it. What OPS09 (comparing two models),
 * OPS10 (checking data, the point in time) and OPS11 (gates in CI) teach is named, not repeated; how a change in the messages
 * is measured is OPS14's. The staff corrects a wrong label while answering the message, so here the score of a day is known on
 * that day; what changes when it is not has a section of its own. The Python is the standard library.
 *
 * w6 and its results: 7% of its messages have no label, so no model is ever trained on it; its scores are there because the
 * engine wants one for every version, and no screen shows them.
 */
type Row = [version: string, day: number, rows: number, accuracy: number, urgent: number, ok: number];
const BUSY: Row[] = [
  ['w0', 0, 0, 905, 950, 1000], ['w2', 14, 400, 909, 951, 1000], ['w4', 28, 500, 912, 948, 1000], ['w5', 38, 300, 921, 949, 1000],
  ['w6', 45, 600, 700, 800, 930], ['w7', 52, 700, 934, 953, 1000], ['w9', 66, 500, 941, 902, 1000],
];
const QUIET: Row[] = [['q0', 0, 0, 905, 950, 1000], ['q2', 14, 120, 907, 951, 1000], ['q4', 27, 150, 919, 950, 1000], ['q7', 49, 130, 922, 952, 1000], ['q9', 63, 140, 925, 951, 1000]];
const DAYS = 80, REVIEW = 7;
const everyDays = (n: number): PipelineTrigger => ({ kind: 'schedule', everyDays: n }), rows = (n: number): PipelineTrigger => ({ kind: 'new-rows', rows: n }), below = (min: number): PipelineTrigger => ({ kind: 'metric-below', metric: 'accuracy', min });
const rule: PromotionRule = { metric: 'accuracy', by: 10, floors: { urgent: 940 }, mode: 'approval' };
/** `change`: the day on which the library starts to rent out rooms; what was trained on older messages loses 4.5 points. */
const term = (data: Row[], change: number, trigger: PipelineTrigger): Pipeline => ({
  sources: [{ id: 'data', label: '來訊', kind: 'data', versions: data.map(d => d[0]) }],
  metrics: [{ id: 'accuracy', label: '準確率' }, { id: 'urgent', label: '緊急來訊的召回率' }, { id: 'ok', label: '合格的來訊' }],
  stages: [
    { id: 'check', label: '驗證資料', kind: 'validate', minutes: 2, needs: [], uses: ['data'], gate: { metric: 'ok', min: 990 } },
    { id: 'train', label: '訓練', kind: 'train', minutes: 60, needs: ['check'], uses: [] },
    { id: 'evaluate', label: '評估', kind: 'evaluate', minutes: 10, needs: ['train'], uses: [] },
    { id: 'register', label: '登錄', kind: 'register', minutes: 1, needs: ['evaluate'], uses: [] },
    { id: 'approve', label: '比較與核准', kind: 'approve', minutes: 0, needs: ['register'], uses: [] },
    { id: 'deploy', label: '部署', kind: 'deploy', minutes: 3, needs: ['approve'], uses: [] },
  ],
  results: data.map(([version, , , accuracy, urgent, ok]) => ({ when: { data: version }, metrics: { accuracy, urgent, ok } })),
  events: [
    ...data.slice(1).map(([version, day, n]) => ({ day, kind: 'version' as const, source: 'data', version, rows: n })),
    { day: change, kind: 'drift' as const, source: 'data', metric: 'accuracy', drop: 45 },
    ...Array.from({ length: Math.floor(DAYS / REVIEW) }, (_, i) => ({ day: (i + 1) * REVIEW, kind: 'approve' as const })),
  ].sort((a, b) => a.day - b.day),
  triggers: [trigger], promotion: rule, days: DAYS,
});
const threshold = { metric: 'accuracy', min: 880 };
const busy: RetrainingExplorer = {
  id: 'ops12-busy', title: '忙碌的學期：八十天', pipeline: term(BUSY, 33, everyDays(7)), threshold,
  description: '換觸發條件，或換成通過後自動上線，看哪幾天真的訓練、停在哪一步、低於 88% 幾天。一筆就是一則來訊。',
};
const quiet: RetrainingExplorer = {
  id: 'ops12-quiet', title: '安靜的學期：八十天', pipeline: term(QUIET, 22, rows(1000)), threshold,
  description: '同一條管線、同一條上線的規則，只是來訊少很多，而且第 22 天就開始提供場地租借。一開始設定成累積 1,000 筆。',
};
const ask = { task: 'retrain' as const, retraining: 'ops12-busy' };

export const OPS12: LessonContent = {
  lessonId: 'OPS12',
  motivation: '圖書館的模型把讀者的來訊分成「緊急」與「一般」，上線時準確率有 90.5%。學期中，圖書館開始提供場地租借，讀者問的事情變了，準確率掉到 86.0%，過了兩個多星期才有人想到要重新訓練。下一次大家學乖了，改成每天自動訓練、自動上線，結果換上一個準確率更高、卻漏掉更多緊急來訊的模型。靠人記得，會太晚；全部交給機器，又可能越換越糟。本課用兩個學期、各八十天的模擬，決定什麼時候該再訓練、哪些步驟可以自動，以及哪裡一定要有人把關。',
  sections: [
    {
      id: 'ops12-s-why', title: '模型停在訓練完的那一天',
      blocks: [
        { type: 'p', text: '模型訓練完就不再學習，外面的世界卻一直在變：新的服務、新的說法、新的讀者。「模型註冊與版本管理」（OPS09）把一個模型從訓練送到上線，這一課要讓同樣的路自己一走再走。把取資料、訓練、評估與登錄做成自動的管線，並且訂好什麼時候要再走一次，叫做持續訓練（continuous training，CT）。' },
        { type: 'p', text: '「持續」不是一直訓練，而是條件成立時就訓練。這個條件叫做觸發條件，常見的有三種：' },
        { type: 'table', head: ['觸發條件', '什麼時候開始', '好處', '看不到什麼'], rows: [
          ['排程', '每隔固定的天數', '簡單，好安排人力與機器', '環境剛變的時候不會提早；沒有新資料時，日子到了也沒有用'],
          ['資料量', '新資料累積到一定的筆數', '有足夠的新東西可以學，才花時間訓練', '來訊很少的時候，可能永遠等不到'],
          ['效能下降', '正式環境的分數低於門檻', '真的變差了就有反應', '要先知道正確答案；分數恢復之後就不再動作'],
        ] },
        { type: 'p', text: '有人也會手動開始一次，或在輸入的內容和以前明顯不同時開始。後一種要先會量「不同」，留到「資料漂移與品質監控」（OPS14）。' },
      ],
    },
    {
      id: 'ops12-s-line', title: '八十天，一條管線',
      blocks: [
        { type: 'p', text: '先看一個忙碌的學期（示意資料）。館員回覆來訊時會順手改正分錯的類別，所以當天就知道模型答對幾成。新的來訊每隔一段時間整理成一版資料，名字裡的數字是第幾週。每一版是以前通過檢查的來訊，再加上這一次的新來訊。' },
        { type: 'p', text: '表裡的兩個分數，是用那一版資料訓練出來的模型得到的。準確率是全部的來訊裡分對幾成；召回率是真正緊急的來訊裡，模型找出幾成：' },
        { type: 'table', head: ['資料', '第幾天', '新來訊', '模型的準確率', '模型對緊急來訊的召回率', '這批資料的情況'], rows: [
          ['w0', '一開始', '—', '90.5%', '95.0%', '正式環境現在的模型'],
          ['w2', '14', '400 筆', '90.9%', '95.1%', '和以前差不多'],
          ['w4', '28', '500 筆', '91.2%', '94.8%', '和以前差不多'],
          ['w5', '38', '300 筆', '92.1%', '94.9%', '第一批有場地租借的來訊'],
          ['w6', '45', '600 筆', '—', '—', '匯入出錯，7% 的來訊沒有類別'],
          ['w7', '52', '700 筆', '93.4%', '95.3%', '場地租借的來訊更多了'],
          ['w9', '66', '500 筆', '94.1%', '90.2%', '準確率更高，緊急的來訊卻漏掉更多'],
        ] },
        { type: 'p', text: '第 33 天圖書館開始提供場地租借。只看過這天以前的來訊的模型，也就是 w0、w2、w4 訓練出來的，準確率都再少 4.5 個百分點，所以正式環境從 90.5% 掉到 86.0%。圖書館自己訂的底線是 88%。' },
        { type: 'p', text: '觸發條件成立之後，管線依序做六件事，任何一步沒過就停下來：' },
        { type: 'list', ordered: true, items: [
          '驗證資料：至少 99% 的新來訊合格，也就是有類別、格式正確。「資料與特徵管線」（OPS10）教過怎麼寫這些規則。',
          '訓練出一個新模型，稱為挑戰者。正式環境現在的模型稱為冠軍。',
          '評估：兩個模型都用最新的題目重新考一次。',
          '登錄到模型註冊，連回這一版資料。',
          '比較與核准：準確率至少多 1 個百分點，緊急來訊的召回率至少 94%。沒過的不用麻煩人；過了才請人看。',
          '部署。',
        ] },
        { type: 'p', text: '一開始設定成每 7 天訓練一次，核准的人也是每 7 天的早上看一次；觸發條件在一天結束時檢查。下面只列出有事情發生的日子：' },
        { type: 'example', id: 'ops12-busy' },
        { type: 'p', text: '第 7 天沒有新資料，再訓練也學不到新東西，所以管線沒有執行。第 14 天和第 28 天都訓練完了，卻只多 0.4 與 0.7 個百分點，停在比較。1 個百分點是本例選的；題目越少，分數越容易因為運氣而不同，這個數字就要訂得越大，OPS09 教過怎麼估計。' },
        { type: 'p', text: '第 33 天分數掉到 86.0%，排程並不知道，照樣等到第 42 天才用 w5 訓練。那天早上的核准已經過了，要再等到第 49 天才上線。一共有 16 天低於 88%。' },
        { type: 'p', text: '第 49 天結束時還有一件事：w6 停在「驗證資料」，沒有訓練，正式環境繼續用原來的模型。自動的管線停下來，是它該做的事，不是故障；但一定要通知人，否則沒有人會去修那批資料。' },
        { type: 'p', text: 'w7 在第 56 天訓練、第 63 天上線。最後是第 70 天的 w9：準確率 94.1% 是整個學期最高的，卻沒有通過。它只比 w7 多 0.7 個百分點，緊急來訊的召回率也只有 90.2%。' },
      ],
    },
    {
      id: 'ops12-s-when', title: '三種觸發條件，各漏掉什麼',
      blocks: [
        { type: 'p', text: '回到上面的模擬，把「每幾天訓練一次」清空，換成別的條件試試看。每次只用一種條件的結果是：' },
        { type: 'table', head: ['觸發條件', '再訓練', '低於 88%：通過就自動上線', '低於 88%：每 7 天有人核准', '最後的模型'], rows: [
          ['每天', '5 次', '6 天', '9 天', 'w7'],
          ['每 7 天', '5 次', '10 天', '16 天', 'w7'],
          ['每 30 天', '2 次', '28 天', '30 天', 'w7'],
          ['累積 1,000 筆', '2 次', '6 天', '9 天', 'w7'],
          ['累積 1,500 筆', '0 次', '48 天', '48 天', 'w0'],
          ['低於 88%', '2 次', '6 天', '9 天', 'w5'],
        ] },
        { type: 'p', text: '從表上看得到三件事。' },
        { type: 'list', items: [
          '訓練得再勤，也不會早於新資料。第 33 到 37 天還沒有任何場地租借的來訊可以學，換什麼條件都救不了。要縮短這段時間，得更快整理出新資料；在那之前，可以請館員先多看幾眼，減少漏掉的來訊。',
          '累積 1,500 筆只成立過一次，就在第 45 天，剛好遇到壞掉的 w6。本課的管線每次執行之後都從 0 開始算，停下來的那一次也一樣，到第 80 天都沒有再湊滿。所以停下來的那一次要有人接手：修好資料，再手動執行一次。',
          '只看「低於 88%」，反應很快，但 w5 上線、分數恢復之後就不再訓練，最後停在 92.1%。w7 可以到 93.4%，卻從來沒有機會被試過。',
        ] },
        { type: 'p', text: '這樣看起來，累積 1,000 筆最好：只訓練 2 次，低分的日子最少，最後也換到 w7。先別急著決定。' },
      ],
    },
    {
      id: 'ops12-s-quiet', title: '換一個學期，還有用嗎',
      blocks: [
        { type: 'p', text: '下面是另一個學期（示意資料）。來訊少很多，整個學期只有 540 筆新的，而且第 22 天就開始提供場地租借。一開始就設定成剛才最好的那一種，累積 1,000 筆：' },
        { type: 'example', id: 'ops12-quiet' },
        { type: 'p', text: '一次都沒有訓練。540 筆永遠湊不滿 1,000 筆，正式環境從第 22 天一直低到最後，一共 59 天。換成「低於 88%」就好很多：訓練 2 次，低於 88% 只有 6 天。' },
        { type: 'p', text: '1,000 筆在忙碌的學期表現好，是因為這個數字剛好對上那個學期的日子。觸發條件也是用過去的資料選出來的數字，和模型一樣會過擬合。所以至少要拿兩段不同的日子來試，一段忙、一段閒；只試一段，分不出是設計得好，還是運氣好。' },
        { type: 'p', text: '實務上通常把條件合起來用，任何一種成立就開始：「效能下降」負責出事時馬上反應，「資料量」或「排程」負責平常慢慢變好。寫成程式，就是把每個條件都檢查一次（下面的六天是示意資料，和上面兩個學期無關）：' },
        { type: 'example', id: 'ops12-e-trigger' },
        { type: 'p', text: '條件彼此獨立，同一天成立好幾種，也只訓練一次。第 24 天的分數還是很低，但前一天才訓練過，之後沒有新的來訊，再訓練一次也不會變好。程式把成立的原因一起印出來，因為核准的人第一個要問的，就是這一次為什麼開始。哪些條件、填多少，留到「設計再訓練計畫」這個練習由你決定。' },
        { type: 'callout', tone: 'tip', title: '用兩種條件，也可能只是剛好', text: '「每 27 天，或累積 600 筆」在這兩個學期都表現得不錯，卻沒有任何一個條件在看分數。它能過關，是因為安靜的學期新資料剛好在第 27 天到，隔天早上又剛好有人核准。改成每 26 天或每 28 天，就又有十幾天甚至更久低於 88%。' },
      ],
    },
    {
      id: 'ops12-s-champion', title: '冠軍與挑戰者：誰說了算',
      blocks: [
        { type: 'p', text: '冠軍的分數不能用舊的紀錄。把條件改成「低於 88%」，第 33 天會用 w4 訓練，挑戰者得 86.7%。和紀錄上的 90.5% 比，看起來差很多；但那是環境改變以前的分數，冠軍現在只有 86.0%。所以每次比較，兩個模型都要用同一份最新的題目重新考。這一次挑戰者多 0.7 個百分點，還是不夠。' },
        { type: 'p', text: '通過比較之後，可以自動上線（也叫自動晉升），也可以等人核准。「三種觸發條件，各漏掉什麼」的表已經算出代價：同樣是「低於 88%」，自動上線有 6 天低分，等人核准有 9 天。怎麼選，看的是錯了會怎樣：' },
        { type: 'table', head: ['', '通過就自動上線', '通過後由人核准'], rows: [
          ['適合', '錯了影響小、很快看得出來、馬上能換回上一版，例如推薦書單的順序', '錯了後果嚴重，或很難補救，例如判斷來訊緊不緊急'],
          ['代價', '題目沒有考到的問題，會直接影響讀者', '多等幾天，也要有人真的去看'],
          ['一定要配合', '先放一小部分流量，分數一掉就自動換回', '說好多久之內要看，以及人不在時由誰代替'],
        ] },
        { type: 'p', text: '圖書館選擇由人核准：漏掉一則「有人在書庫跌倒」，不是換回舊模型就能補救的。多等的天數也不是固定的。這裡多 3 天，是因為每 7 天才看一次；平常照樣一週看一次，分數低於 88% 時改成當天通知，就能把大部分的等待省下來。' },
        { type: 'p', text: '核准的人要看什麼，OPS09 列過。自動再訓練還要多看三件事：' },
        { type: 'list', items: [
          '這一次為什麼開始。因為分數掉了而訓練的，要先確定新資料真的包含改變之後的來訊。',
          '新舊兩個模型答案不同的來訊，抽幾十則出來看，特別是舊的判成緊急、新的判成一般的。',
          '等核准的時候如果又訓練出更新的一版，直接看新的，舊的那一份作廢，不要兩份都批。',
        ] },
        { type: 'p', text: '規則要防的是效能回歸，也就是換了模型反而變差。總分變高、某一類變差也算，w9 就是這樣，所以除了準確率，還要替最重要的那一類訂下限。「AI 系統的 CI／CD」（OPS11）的回歸測試也該放進來：以前答錯、後來修好的來訊，每一版都再考一次。上線之後照「部署模式」（OPS06）先放一小部分流量，舊的冠軍只封存、不刪除。' },
      ],
    },
    {
      id: 'ops12-s-late', title: '標籤晚到：分數不是今天的',
      blocks: [
        { type: 'p', text: '圖書館的館員當天就會改正分類，所以「低於 88%」當天就看得到。很多工作沒有這麼幸運。OPS10 的模型猜一本書會不會逾期，借期是 14 天：今天借出的書，要兩個星期以後才知道答案。正確答案叫做標籤（label），這種情況就是標籤晚到。它會造成兩個問題：' },
        { type: 'list', items: [
          '「效能下降」會晚兩個星期才看得到。今天算出來的準確率，說的是兩個星期以前借出的書。所以還要搭配排程或資料量，也要觀察輸入的內容有沒有變（OPS14），那個不用等答案。',
          '最近借出的書還沒有答案，不能當成「沒有逾期」放進訓練資料。只挑已經還書的也不行：這兩個星期裡借出、又已經還的，全部都是準時的。要整批等到過了期限，再一起放進來。',
        ] },
        { type: 'p', text: '下面有 10 筆借書紀錄（示意資料），今天是 4 月 30 日。三種算法，算出三種逾期的比例：' },
        { type: 'example', id: 'ops12-e-late' },
        { type: 'p', text: '期限已經過了的有 5 本，其中 2 本逾期，也就是 40%。把還沒有還的都當成準時，只剩 10%；只看已經還書的，也只有 17%。拿後面兩種資料去訓練，模型會以為很少有人逾期。' },
        { type: 'callout', tone: 'warning', title: '只改正模型挑出來的，模型會越來越相信自己', text: '如果館員只檢查模型判成「緊急」的來訊，漏掉的緊急來訊就一直標成「一般」，還會進到下一次的訓練資料，教模型繼續漏掉它們。評估的題目也有同樣的錯，分數就看不出來。要定期從判成「一般」的來訊裡隨機抽一些，由人重新看過。' },
      ],
    },
    {
      id: 'ops12-s-leak', title: '再訓練最容易混進去的：答案',
      blocks: [
        { type: 'p', text: '手動訓練時，資料要自己挑；自動的管線常常寫成「拿到今天為止的全部來訊」。評估的題目也是從來訊裡挑出來的，所以沒有特別排除，題目就會連同答案一起進到訓練資料。這是資料洩漏，OPS10 談過另一種：用到當時還不知道的事。' },
        { type: 'p', text: '下面的小程式不是真的模型，只是找出最像的一則舊來訊，照抄它的類別。冠軍沒有看過題目，挑戰者的訓練資料混進了 6 題題目：' },
        { type: 'example', id: 'ops12-e-leak' },
        { type: 'p', text: '挑戰者從答對 4 題變成 6 題全對，看起來大有進步。換成兩個模型都沒看過的新來訊，答對的一樣是 4 則。它沒有變聰明，只是背下了題目。更麻煩的是，規則看到的是「挑戰者多對 2 題」，自動上線就會放行。' },
        { type: 'p', text: '真的模型背得沒有這麼明顯，但方向相同：題目混進去越多，分數越不能相信。要擋下來，有三個做法：' },
        { type: 'table', head: ['做法', '擋下什麼'], rows: [
          ['先挑好題目並固定下來，每次訓練都排除它們', '題目本身混進訓練資料'],
          ['比對內容，不要只比對編號', '同一則來訊重新寄一次、重新匯入，換了編號又混進來'],
          ['訂一個截止日，截止日之後的來訊不拿來訓練', '訓練到一半又有新資料進來，以致同一版資料每次不一樣；也可以把之後的來訊留著當下一份題目'],
        ] },
        { type: 'p', text: '題目更新時，這三個做法要重新做一遍：新題目是從最近的來訊挑的，而最近的來訊正是下一次要訓練的資料。「挑出可以拿來訓練的來訊」這個練習，就是寫出這一步。' },
      ],
    },
    {
      id: 'ops12-s-plan', title: '把管線畫完整，標出要有人的地方',
      blocks: [
        { type: 'p', text: '把整課放在一起，一條持續訓練的管線是這樣。「誰決定」那一欄以「人」開頭的是把關點：要有人同意，才往下走。其他幾步由機器決定，人負責事先訂規則，或在停下來之後接手：' },
        { type: 'table', head: ['步驟', '自動做什麼', '誰決定'], rows: [
          ['觸發', '每天檢查條件，任何一種成立、又有新資料，就開始', '機器。條件與門檻由人訂，每學期檢討一次'],
          ['驗證資料', '不合格太多就停下來，並通知人', '機器停下來；人修好資料，再手動執行'],
          ['挑訓練資料', '排除題目、沒有確認過的來訊，以及截止日之後的', '機器。人定期抽查類別對不對'],
          ['訓練、評估、登錄', '記下資料與程式的版本；兩個模型考同一份題目', '機器。題目由人挑選與更新'],
          ['比較', '沒有贏、或最重要的那一類低於下限，就停下來', '機器，照事先寫好的規則'],
          ['核准', '整理好分數、觸發的原因與答案不同的來訊', '人：後果嚴重的服務，這一關不能拿掉'],
          ['部署', '先放一小部分流量，分數掉了就換回', '機器先換回，人再查原因'],
        ] },
        { type: 'p', text: '先把這條路用手動的方式走順，再一步一步改成自動。管線上線之後要多看兩個數字：距離上一次成功訓練過了幾天，以及有幾次停在哪一步。一條安靜的管線，可能是一切正常，也可能早就停了。' },
      ],
    },
  ],
  examples: [
    { id: 'ops12-e-trigger', title: '今天要不要訓練？', description: '三種條件各檢查一次，任何一種成立就開始，並記下原因。', code: { Python: code`PLAN = {"every": 30, "rows": 500, "below": 85.0}        # 不用的條件填 None

def reasons(day, rows, score):      # 今天有哪些條件成立？
    found = []
    if PLAN["every"] and day % PLAN["every"] == 0:
        found.append("schedule")
    if PLAN["rows"] and rows >= PLAN["rows"]:
        found.append("rows")
    if PLAN["below"] and score < PLAN["below"]:
        found.append("score")
    return found

DAYS = [                            # 第幾天、上次訓練之後的新來訊、正式環境的準確率
    (12, 300, 90.1), (17, 640, 90.0), (23, 80, 83.5),
    (24, 0, 83.5), (30, 90, 89.2), (60, 520, 84.1),
]
for day, rows, score in DAYS:
    found = reasons(day, rows, score)
    if found and rows == 0:         # 沒有新資料，再訓練也學不到新東西
        print(f"day {day}: {', '.join(found)}, but nothing new to learn from")
    elif found:
        print(f"day {day}: train ({', '.join(found)})")
    else:
        print(f"day {day}: wait")` }, output: "day 12: wait\nday 17: train (rows)\nday 23: train (score)\nday 24: score, but nothing new to learn from\nday 30: train (schedule)\nday 60: train (schedule, rows, score)" },
    { id: 'ops12-e-late', title: '還不知道答案的書', description: '同樣的 10 筆借書紀錄，用三種方法挑訓練資料，各算一次逾期的比例。', code: { Python: code`from datetime import date, timedelta

TODAY, PERIOD = date(2026, 4, 30), timedelta(days=14)
LOANS = [                           # (4 月幾日借, 4 月幾日還)，None 是還沒有還
    (1, 10), (3, 21), (6, 18), (8, None), (12, 25),
    (17, 22), (20, None), (22, 26), (25, None), (28, None),
]
LOANS = [(date(2026, 4, b), r and date(2026, 4, r)) for b, r in LOANS]

def late(borrowed, returned):       # 逾期了嗎？還沒有還的，看今天過了期限沒有
    return (returned or TODAY) > borrowed + PERIOD

def show(name, answers):
    print(f"{name:<26}{sum(answers)} of {len(answers)} late, {sum(answers) / len(answers):.0%}")

show("not returned = on time", [r is not None and late(b, r) for b, r in LOANS])
show("returned loans only", [late(b, r) for b, r in LOANS if r])
show("loans past their due day", [late(b, r) for b, r in LOANS if b + PERIOD < TODAY])` }, output: "not returned = on time    1 of 10 late, 10%\nreturned loans only       1 of 6 late, 17%\nloans past their due day  2 of 5 late, 40%" },
    { id: 'ops12-e-leak', title: '背下題目的挑戰者', description: '模型只會找最像的舊來訊。比較訓練資料裡有沒有題目，兩種情況各答對幾題。', code: { Python: code`U, O = "緊急", "一般"
TRAIN = [("廁所漏水了", U), ("有人在樓梯跌倒", U), ("書架快倒了", U),
         ("想續借小說", O), ("請問週日開門嗎", O), ("借書證不見了", O)]
EXAM = [("冷氣在滴水", U), ("有人昏倒了", U), ("小孩走失", U),              # 評估的題目
        ("想借有聲書", O), ("冷氣太冷了", O), ("請問怎麼續借", O)]
NEW = [("天花板漏水", U), ("電梯裡有人", U), ("小說區冒煙了", U),           # 上線之後的來訊
       ("想借電影", O), ("廁所太遠了", O), ("請問幾點關門", O)]

def alike(a, b):                    # 兩則來訊有多像：共同的字 ÷ 全部的字
    a, b = set(a), set(b)
    return len(a & b) / len(a | b)

def predict(memory, text):          # 找出最像的舊來訊，照抄它的類別
    return max(memory, key=lambda old: alike(old[0], text))[1]

def right(memory, letters):         # 答對幾則
    return sum(predict(memory, text) == label for text, label in letters)

for name, memory in (("champion", TRAIN), ("challenger", TRAIN + EXAM)):
    print(f"{name:<11}exam {right(memory, EXAM)} of 6, new letters {right(memory, NEW)} of 6")` }, output: "champion   exam 4 of 6, new letters 4 of 6\nchallenger exam 6 of 6, new letters 4 of 6" },
  ],
  exercises: [
    {
      id: 'ops12-x-letters', title: '挑出可以拿來訓練的來訊',
      statement: '管線每次執行都要先挑訓練資料。每則來訊依序檢查：內容和某一題評估的題目相同（`exam`）、類別還沒有人確認（`unlabelled`）、在截止日之後才收到（`late`）、內容和已經留下的來訊相同（`duplicate`），只記第一個符合的原因。都沒有的就留下。比對內容時，忽略裡面所有的空白，全形空白也算。',
      inputFormat: '第一行是截止日與題目的數量 N。接著 N 行，每行是一題題目的內容。其餘每行一則來訊：`編號|收到的日期|類別|內容`。類別是 `urgent`、`ordinary`，或 `-`（還沒有人確認）。日期的格式是 `YYYY-MM-DD`。',
      outputFormat: '第一行是 `keep` 與留下的編號，照輸入的順序，用空格隔開；一則都沒有留下時印 `keep none`。第二行是 `exam A, unlabelled B, late C, duplicate D`，四個數字是各種原因的則數。',
      constraints: ['截止日當天收到的可以留下', '內容裡沒有 `|`，也不會只有空白', '題目可能是 0 題，來訊可能是 0 則'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: '2026-06-30 2\n廁所漏水了\n想續借小說\nA1|2026-06-01|urgent|有人在樓梯跌倒\nA2|2026-06-03|ordinary|想續借小說\nA3|2026-06-10|-|冷氣太冷了\nA4|2026-06-30|ordinary|請問週日開門嗎\nA5|2026-07-01|urgent|電梯裡有人\n', output: 'keep A1 A4\nexam 1, unlabelled 1, late 1, duplicate 0', note: 'A2 是題目、A3 還沒有人確認、A5 在截止日之後；A4 剛好在截止日當天，可以留下' },
        { kind: 'edge', input: '2026-06-30 1\n廁所 漏水了\nB1|2026-06-02|urgent|廁所漏水 了\nB2|2026-06-05|ordinary|借書證不見了\nB3|2026-06-09|ordinary|借書證 不見了\n', output: 'keep B2\nexam 1, unlabelled 0, late 0, duplicate 1', note: '空白的位置不同，仍然是同一則：B1 是題目，B3 和 B2 重複' },
      ],
      tests: [
        { kind: 'normal', input: '2026-01-31 0\nC1|2026-01-05|ordinary|想借電影\nC2|2026-01-09|urgent|天花板漏水\n', output: 'keep C1 C2\nexam 0, unlabelled 0, late 0, duplicate 0', note: '沒有題目，也沒有要排除的' },
        { kind: 'edge', input: '2026-01-31 1\n想借電影\n', output: 'keep none\nexam 0, unlabelled 0, late 0, duplicate 0', note: '這一次沒有任何來訊' },
        { kind: 'edge', input: '2026-01-31 1\n想借電影\nD1|2026-01-05|ordinary|想借電影\nD2|2026-01-06|-|天花板漏水\nD3|2026-02-01|urgent|電梯裡有人\n', output: 'keep none\nexam 1, unlabelled 1, late 1, duplicate 0', note: '全部被排除' },
        { kind: 'edge', input: '2026-01-31 0\nE1|2026-01-05|-|天花板漏水\nE2|2026-01-08|urgent|天花板漏水\nE3|2026-01-09|urgent|天花板漏水\n', output: 'keep E2\nexam 0, unlabelled 1, late 0, duplicate 1', note: 'E1 沒有留下，所以 E2 不算重複；E3 才是' },
        { kind: 'edge', input: '2026-01-31 1\n想借電影\nF1|2026-02-03|-|想借電影\nF2|2026-02-03|-|請問幾點關門\n', output: 'keep none\nexam 1, unlabelled 1, late 0, duplicate 0', note: '同時符合好幾個原因，只記第一個' },
        { kind: 'edge', input: '2026-01-05 0\nG1|2025-12-31|ordinary|請問幾點關門\nG2|2026-01-05|ordinary|想借有聲書\nG3|2026-01-06|ordinary|借書證不見了\n', output: 'keep G1 G2\nexam 0, unlabelled 0, late 1, duplicate 0', note: '跨年的日期；截止日當天可以，隔天不行' },
        { kind: 'edge', input: '2026-01-31 1\n想借　電影\nH1|2026-01-03|ordinary|想借電影\nH2|2026-01-05|urgent|電梯裡有人\nH3|2026-02-02|urgent|電梯裡　有人\nH4|2026-01-06|-|電梯 裡有人\nH5|2026-02-03|ordinary|請問幾點關門\nH6|2026-01-07|ordinary|請問幾點關門\nH7|2026-01-08|urgent|電梯裡有　人\n', output: 'keep H2 H6\nexam 1, unlabelled 1, late 2, duplicate 1', note: '有全形空白；和 H2 相同的三則，只記第一個符合的原因；H5 沒有留下，所以 H6 不算重複' },
      ],
      hints: [
        '`YYYY-MM-DD` 的日期可以直接當成文字比大小。',
        '`"".join(text.split())` 會拿掉所有的空白，包括全形空白。題目和來訊都要先做這一步。',
        '常見錯誤（測資會抓到）：用編號判斷是不是同一則；把沒有留下的來訊也記成看過，後面確認過的那一則就被當成重複。',
      ],
      solution: { Python: code`import sys

lines = sys.stdin.read().split("\n")
cutoff, count = lines[0].split()
count = int(count)

def same(text):                     # 拿掉所有的空白，才比對內容
    return "".join(text.split())

exam = {same(text) for text in lines[1:1 + count]}
keep, seen = [], set()
left_out = {"exam": 0, "unlabelled": 0, "late": 0, "duplicate": 0}
for line in lines[1 + count:]:
    if not line:
        continue
    number, day, label, text = line.split("|")
    text = same(text)
    if text in exam:
        left_out["exam"] += 1
    elif label == "-":
        left_out["unlabelled"] += 1
    elif day > cutoff:
        left_out["late"] += 1
    elif text in seen:
        left_out["duplicate"] += 1
    else:
        keep.append(number)
        seen.add(text)              # 只有留下的才算看過

print("keep", *(keep or ["none"]))
print(", ".join(f"{reason} {n}" for reason, n in left_out.items()))` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ops12-q-rows', prompt: '一間小圖書館一學期大約收到 500 則新來訊。學期初剛訓練過，新來訊從 0 開始累積。團隊只設了一個觸發條件：累積 1,000 則就再訓練。學期中開了新服務，模型的分數明顯下降。接下來最可能發生什麼事？',
      options: ['當天就開始再訓練，因為分數低於門檻', '每收到一則新來訊就訓練一次', '整個學期都不會再訓練', '管線停在驗證資料，等人修好資料'],
      answer: 2, explanation: '觸發條件只看筆數，500 則湊不滿 1,000 則，所以不會開始，也就沒有哪一步會停下來。它不看分數，分數掉了不會有反應；也不是每來一則就訓練，要湊滿才算。來訊少的時候，要搭配「效能下降」或排程。',
    },
    {
      id: 'ops12-q-daily', prompt: '第 33 天環境變了，第一批包含新服務的來訊在第 38 天才整理好。把「每 7 天訓練一次」改成「每天訓練一次」，最早哪一天可以得到學過新服務的模型？',
      options: ['第 38 天', '第 33 天', '第 34 天', '第 35 天'],
      answer: 0, explanation: '模型只能從資料裡學。第 33 到 37 天手上都是舊的來訊，天天訓練也沒有用。每天檢查的好處是第 38 天資料一到就開始，不必等到第 42 天。要更早恢復，就得更快整理出新資料。',
    },
    {
      id: 'ops12-q-stuck', prompt: '團隊只用「準確率低於 88%」當觸發條件。分數恢復到 92.1% 之後，又來了三批品質很好的新資料，模型卻一直沒有更新。為什麼？',
      options: ['新資料沒有通過驗證，所以停了下來', '挑戰者沒有贏過冠軍，所以一直沒有上線', '核准的人還沒有看過新的模型', '分數沒有再低於門檻，所以沒有開始訓練'],
      answer: 3, explanation: '這種條件只在變差時動作。分數在門檻以上，管線就不會開始，所以既沒有驗證，也沒有挑戰者可以比較或核准。想讓模型平常也慢慢變好，要再加上排程或資料量。',
    },
    {
      id: 'ops12-q-gate', prompt: '自動的管線在半夜執行，發現新資料有 7% 沒有類別，規則要求不合格的最多 1%。這時最合適的做法是什麼？',
      options: ['把沒有類別的來訊都補成「一般」，再繼續訓練', '停下來並通知人，正式環境繼續用原來的模型', '照樣訓練，讓後面的比較去判斷好壞', '停用正式環境的模型，等資料修好再開'],
      answer: 1, explanation: '先停下來，現在的模型還能用，人再去查匯入為什麼出錯。隨手補成「一般」，會教模型把緊急的來訊當成一般；評估的題目可能也來自同一批匯入，不能指望比較一定抓得到；停用模型則讓原本正常的服務也中斷。',
    },
    {
      id: 'ops12-q-champion', prompt: '冠軍上線時的準確率是 90.5%。環境改變之後，挑戰者用最新的題目得到 89.0%。要決定誰比較好，接下來該做什麼？',
      options: ['用同一份最新的題目，再評估一次冠軍', '挑戰者比較低，直接淘汰', '環境變難了，直接讓挑戰者上線', '把門檻降到 89.0%，兩個都算通過'],
      answer: 0, explanation: '90.5% 是用以前的題目、在環境改變以前得到的，冠軍現在可能只剩 86%。兩個模型考同一份題目，相減才有意義。直接淘汰或直接上線，都是拿兩個不能比的數字做決定；改門檻只會讓規則失去作用。',
    },
    {
      id: 'ops12-q-auto', prompt: '下面四個服務都會定期再訓練。哪一個最適合「通過比較就自動上線」？',
      options: ['判斷來訊裡有沒有人受傷', '決定讀者能不能申請急難補助', '決定搜尋框的建議字詞', '判斷藥品說明有沒有寫錯劑量'],
      answer: 2, explanation: '建議的字詞不準，讀者自己把字打完就好；有沒有人點，很快就看得出來，也能馬上換回上一版。其他三個錯了會傷到人或影響權益，事後換回模型也補救不了，通過比較之後還是要由人核准。',
    },
    {
      id: 'ops12-q-leak', prompt: '改成自動再訓練之後，新模型在評估題目上從 91% 跳到 99%，上線後讀者的感受卻沒有變好。最應該先檢查什麼？',
      options: ['訓練的時間是不是太短，應該再多訓練幾次', '評估的題目有沒有混進訓練資料', '核准的人有沒有漏看通知', '正式環境的機器是不是太慢'],
      answer: 1, explanation: '只有評估的分數突然變好、實際使用卻沒有，最該先懷疑的是模型看過題目。自動的管線拿「到今天為止的全部來訊」訓練時，很容易把題目也拿進去。訓練時間與機器快慢不會造成這種落差；核准的人就算看了，看到的也是虛高的分數。',
    },
    {
      id: 'ops12-q-label', prompt: '模型要猜一本書會不會逾期，借期 14 天。工程師把昨天以前借出的書全部放進訓練資料，還沒有還的都標成「沒有逾期」。問題在哪裡？',
      options: ['昨天以前借出的書太多，訓練的時間會太長', '還沒有還的書，應該全部標成「逾期」才對', '沒有問題，還沒有逾期的書就是沒有逾期', '最近借出的書，現在還不知道答案'],
      answer: 3, explanation: '三天前借出的書，現在當然還沒有逾期，過了 14 天的期限就不一定了。把「還不知道」寫成「沒有」，模型會學到最近借出的書都很安全；全部改標成「逾期」是同樣的錯。書多不是問題，標錯才是。要等借出超過 14 天、答案確定了，再整批放進來。',
    },
  ],
  devops: {
    retrainings: [busy, quiet],
    exercises: [
      {
        id: 'ops12-x-count', kind: 'table', title: '三種觸發條件，各得到什麼',
        statement: '用忙碌的學期，通過後由人核准（每 7 天看一次）。每次只用一種觸發條件：每 7 天、累積 1,000 筆、準確率低於 88%。各再訓練幾次、低於 88% 幾天、最後一天的模型是用哪一版資料訓練的？先自己照著日子推一遍，再用課文的模擬核對。',
        blanks: [
          { id: 'weekRuns', label: '每 7 天：再訓練幾次', query: { ...ask, metric: 'retrains', triggers: [everyDays(7)] } },
          { id: 'weekBelow', label: '每 7 天：低於 88% 幾天', query: { ...ask, metric: 'days-below', triggers: [everyDays(7)] } },
          { id: 'weekLive', label: '每 7 天：最後的模型', query: { ...ask, metric: 'live-at-end', triggers: [everyDays(7)] } },
          { id: 'rowsRuns', label: '累積 1,000 筆：再訓練幾次', query: { ...ask, metric: 'retrains', triggers: [rows(1000)] } },
          { id: 'rowsBelow', label: '累積 1,000 筆：低於 88% 幾天', query: { ...ask, metric: 'days-below', triggers: [rows(1000)] } },
          { id: 'rowsLive', label: '累積 1,000 筆：最後的模型', query: { ...ask, metric: 'live-at-end', triggers: [rows(1000)] } },
          { id: 'lowRuns', label: '低於 88%：再訓練幾次', query: { ...ask, metric: 'retrains', triggers: [below(880)] } },
          { id: 'lowBelow', label: '低於 88%：低於 88% 幾天', query: { ...ask, metric: 'days-below', triggers: [below(880)] } },
          { id: 'lowLive', label: '低於 88%：最後的模型', query: { ...ask, metric: 'live-at-end', triggers: [below(880)] } },
        ],
        hints: [
          '沒有新資料的日子不會訓練；資料沒有通過驗證的那一次，也沒有訓練。',
          '低於 88% 從第 33 天開始，到 w5 的模型上線的前一天為止。先找出 w5 在哪一天訓練，再找下一個核准的日子（7 的倍數）。',
          '本課的累積筆數在每次執行之後歸零，停下來的也算：400、900、1,200（第 38 天執行，歸零）、600、1,300（第 52 天執行，歸零）、500。',
        ],
        explanation: '每 7 天：w2、w4、w5、w7、w9 各訓練一次，共 5 次，w6 停在驗證資料；w5 在第 42 天訓練、第 49 天核准，所以第 33 到 48 天低分，16 天；最後是 w7。累積 1,000 筆：第 38 天用 w5、第 52 天用 w7，2 次；w5 在第 42 天核准，低分 9 天；最後是 w7。低於 88%：第 33 天用 w4（沒有贏）、第 38 天用 w5，2 次；同樣在第 42 天核准，低分 9 天；之後分數恢復，就停在 w5。',
        mistakes: [
          { answer: { weekRuns: '11', weekBelow: '16', weekLive: 'w7', rowsRuns: '2', rowsBelow: '9', rowsLive: 'w7', lowRuns: '2', lowBelow: '9', lowLive: 'w5' }, why: '80 天裡有 11 個第 7 天，但沒有新資料的日子不會訓練' },
          { answer: { weekRuns: '6', weekBelow: '16', weekLive: 'w7', rowsRuns: '2', rowsBelow: '9', rowsLive: 'w7', lowRuns: '2', lowBelow: '9', lowLive: 'w5' }, why: '把 w6 也算進去了；它停在驗證資料，沒有訓練' },
          { answer: { weekRuns: '5', weekBelow: '10', weekLive: 'w7', rowsRuns: '2', rowsBelow: '6', rowsLive: 'w7', lowRuns: '2', lowBelow: '6', lowLive: 'w5' }, why: '這是通過就自動上線的天數；這裡要等到下一個核准的日子' },
          { answer: { weekRuns: '5', weekBelow: '16', weekLive: 'w9', rowsRuns: '2', rowsBelow: '9', rowsLive: 'w7', lowRuns: '2', lowBelow: '9', lowLive: 'w7' }, why: 'w9 的緊急來訊低於下限，沒有上線；只看「低於 88%」時，分數恢復之後就不再訓練，等不到 w7' },
        ],
      },
      {
        id: 'ops12-x-plan', kind: 'retrain-plan', title: '設計再訓練計畫',
        statement: '替圖書館訂一個計畫，忙碌與安靜的學期都用同一個。選一到三種觸發條件並填上數字，再訂上線的規則。兩個學期的條件都要符合；能做到的計畫不只一種。',
        retrain: {
          terms: [
            { label: '忙碌的學期', retraining: 'ops12-busy', limits: { maxRetrains: 3, maxDaysBelow: 10, endAtLeast: 930, never: { version: 'w9', because: '它漏掉太多緊急的來訊' } } },
            { label: '安靜的學期', retraining: 'ops12-quiet', limits: { maxRetrains: 3, maxDaysBelow: 10 } },
          ],
          approval: '漏掉一則緊急的來訊，可能有人受傷卻沒有人去處理。',
          reference: { triggers: [rows(1000), below(880)], promotion: rule },
        },
        hints: [
          '先看安靜的學期：整個學期只有 540 筆新來訊，哪一種條件還會動作？',
          '只靠那一種，忙碌的學期最後會停在 w5 的 92.1%，不到 93%。再加一種，讓管線在分數正常時也會試新資料。',
          '訓練超過 3 次，就把筆數或天數放寬。上線的規則可以先用課文的 1 個百分點與 94%，再想想每個數字擋下了什麼。',
        ],
        explanation: '一種做法是「累積 1,000 筆，或低於 88%」。忙碌的學期在第 33 天用 w4 訓練（沒有贏），第 38 天用 w5，第 42 天核准，低分 9 天；第 52 天累積滿了，用 w7 再換一次，最後 93.4%。安靜的學期湊不滿 1,000 筆，靠「低於 88%」在第 22 天與第 27 天訓練，第 28 天核准，低分 6 天。只用一種條件，不管填什麼數字都做不到：看分數的，門檻低就不會試 w7，門檻高就訓練太多次；排程與資料量也一樣，不是太慢，就是訓練太多次。不看分數的組合也有剛好過關的，例如課文裡的「每 27 天，或累積 600 筆」，檢查時照樣算通過，但換一個學期就不可靠。上線的規則也一樣：下限填 90% 也會算通過，因為這個計畫剛好沒有訓練到 w9。訓練到的話，下限擋不住它，只剩「至少多 1 個百分點」在擋；冠軍的分數低一點，它就會上線。',
        mistakes: [
          { answer: { rows: '1000', metric: 'accuracy', by: '1', floor: '94', mode: 'approval' }, why: '安靜的學期一次都不會訓練，59 天低於 88%' },
          { answer: { min: '88', metric: 'accuracy', by: '1', floor: '94', mode: 'approval' }, why: '分數恢復之後就不再訓練，忙碌的學期停在 92.1%' },
          { answer: { everyDays: '7', min: '88', metric: 'accuracy', by: '1', floor: '94', mode: 'approval' }, why: '每 7 天就試一次，訓練的次數超過 3 次' },
          { answer: { everyDays: '35', min: '88', metric: 'accuracy', by: '1', floor: '90', mode: 'approval' }, why: '緊急來訊的下限太低，w9 就上線了' },
          { answer: { rows: '1000', min: '88', metric: 'accuracy', by: '1', floor: '94', mode: 'auto' }, why: '沒有人核准；這個服務錯了很難補救' },
        ],
      },
    ],
  },
};
