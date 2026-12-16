import type { LessonContent } from '../schema';
import type { Pipeline } from '@/lib/devops/pipeline';
import type { PipelineExplorer } from '@/lib/devops/types';

/**
 * OPS09 模型註冊與版本管理 (batch 145). A devops-explorer lesson on D7 (docs/curriculum/OPS5_ENGINES.md §5): a pipeline run
 * six times, the models it registered, and which of them may replace the one in production. The library sorts its readers'
 * messages into urgent and ordinary (示意資料); both sets of questions have 4,000, of which 1,000 urgent, so every percentage is
 * a whole number of questions. tests/ops09-numbers.test.ts holds each number next to the words that state it. What the lesson
 * says of MLflow is six sentences of its documentation, read again on 2026-12-16: https://mlflow.org/docs/latest/ml/model-registry/
 * and …/model-registry/workflow/. What OPS05 (one artifact, its checksum), CICD09 (approvals in a workflow) and OPS12 (training
 * again and again) teach is named, not repeated.
 */
const SCORES: [data: string, code: string, accuracy1: number, urgent1: number, accuracy2: number, urgent2: number][] = [
  ['d1', 'c1', 880, 940, 838, 925], ['d1', 'c2', 886, 947, 845, 931], ['d2', 'c1', 904, 905, 860, 880],
  ['d2', 'c2', 912, 895, 866, 870], ['d3', 'c1', 899, 944, 856, 930], ['d3', 'c2', 906, 946, 863, 932],
];
const pipeline: Pipeline = {
  sources: [
    { id: 'data', label: '訓練資料', kind: 'data', versions: ['d1', 'd2', 'd3'] },
    { id: 'code', label: '訓練程式', kind: 'code', versions: ['c1', 'c2'] },
    { id: 'exam', label: '評估題目', kind: 'config', versions: ['e1', 'e2'] },
  ],
  metrics: [{ id: 'accuracy', label: '準確率' }, { id: 'urgent', label: '緊急來訊的召回率' }],
  stages: [
    { id: 'fetch', label: '取資料', kind: 'task', minutes: 5, needs: [], uses: ['data'] },
    { id: 'validate', label: '驗證資料', kind: 'validate', minutes: 2, needs: ['fetch'], uses: [] },
    { id: 'train', label: '訓練', kind: 'train', minutes: 60, needs: ['validate'], uses: ['code'] },
    { id: 'evaluate', label: '評估', kind: 'evaluate', minutes: 10, needs: ['train'], uses: ['exam'] },
    { id: 'register', label: '登錄', kind: 'register', minutes: 1, needs: ['evaluate'], uses: [] },
  ],
  results: SCORES.flatMap(([data, code, a1, u1, a2, u2]) => [
    { when: { data, code, exam: 'e1' }, metrics: { accuracy: a1, urgent: u1 } },
    { when: { data, code, exam: 'e2' }, metrics: { accuracy: a2, urgent: u2 } },
  ]),
  events: [], days: 1,
};
const explorer = (x: Pick<PipelineExplorer, 'id' | 'title' | 'description' | 'views'>): PipelineExplorer => ({
  ...x, pipeline, champion: 'm1',
  runs: [
    { label: '第一版', change: {} }, { label: '改程式', change: { code: 'c2' } }, { label: '換成新資料', change: { data: 'd2', code: 'c1' } },
    { label: '新資料加新程式', change: { code: 'c2' } }, { label: '修正資料', change: { data: 'd3' } }, { label: '換新題目', change: { exam: 'e2' } },
  ],
});
const ask = { task: 'pipeline' as const, pipeline: 'ops09-runs' }, e1 = { exam: 'e1' }, e2 = { exam: 'e2' };

export const OPS09: LessonContent = {
  lessonId: 'OPS09',
  motivation: '圖書館用一個模型把讀者的來訊分成「緊急」與「一般」：有人在書庫跌倒、廁所漏水，要馬上轉給值班人員。星期一早上，館長問：「現在線上用的是哪一個模型？它是用哪一批資料訓練的？」資料夾裡有 model_final.pt、model_final2.pt 和 model_new_ok.pt，沒有人說得準。同一天，工程師說新模型的準確率高了 3 個百分點，想馬上換上去，卻沒有人發現它漏掉了更多緊急的來訊。本課用六次執行的紀錄，學會說清楚每個模型從哪裡來、現在是什麼狀態，以及憑什麼證據讓其中一個進到正式環境。最後由你寫出一條晉升規則。',
  sections: [
    {
      id: 'ops09-s-why', title: '檔名說不清楚的事',
      blocks: [
        { type: 'p', text: '「模型產出物打包」（OPS05）教過怎麼把一個模型包好：權重、輸入輸出規格、校驗碼與模型卡。那是一份模型的事。團隊持續訓練之後，會有幾十份模型，問題就變了：哪一份在線上？它贏過誰？出問題時要換回哪一份？' },
        { type: 'p', text: '要回答這些問題，需要兩種紀錄，加上檔案本身：' },
        { type: 'table', head: ['東西', '記什麼', '什麼時候產生'], rows: [
          ['實驗追蹤（experiment tracking）', '每一次執行用了什麼、得到什麼，包括失敗的執行', '每次執行都有'],
          ['模型註冊（model registry）', '可能會用到的模型：第幾版、從哪一次執行來的、現在的狀態、誰核准', '訓練完成並評估之後'],
          ['模型產出物（artifact）', '權重與規格等檔案', '訓練完成時；註冊通常只記下它的位置，最好連校驗碼一起記'],
        ] },
        { type: 'p', text: '可以把實驗追蹤想成實驗室的筆記本，什麼都記；模型註冊像圖書館的館藏目錄，只收正式入庫的書，每一本都查得到來源與現況。目錄不是書，註冊也不會讓模型變好，它只讓大家說的是同一個模型。把一個模型記進模型註冊，本課叫做登錄。' },
      ],
    },
    {
      id: 'ops09-s-track', title: '每一次執行都留下紀錄',
      blocks: [
        { type: 'p', text: '圖書館的訓練管線（示意資料）有五個階段，依序是取資料、驗證資料、訓練、評估、登錄。評估用的題目 e1 有 4,000 題，每一題是一則由人標好答案的來訊，其中 1,000 題是緊急來訊。評估看兩個數字：準確率，以及緊急來訊的召回率，也就是真正緊急的來訊抓到了幾成。' },
        { type: 'p', text: '團隊換過資料、程式與評估題目，一共執行六次。下面選一次執行，看哪些階段真的執行了，為什麼。' },
        { type: 'example', id: 'ops09-runs' },
        { type: 'p', text: '管線會比較每個階段的輸入。輸入和以前某一次完全相同，就直接用那一次的結果，不再執行。所以只改訓練程式時，取資料與驗證不必重做，只要 71 分鐘；換了資料，後面的每一步都受影響，要 78 分鐘；只換評估題目，模型沒有變，只需要重新評估與登錄，11 分鐘。六次一共 387 分鐘；如果每次都從頭執行，要 468 分鐘。' },
        { type: 'p', text: '這也說明了一次執行至少要記下什麼：' },
        { type: 'list', items: [
          '訓練資料的版本。寫「最新的資料」沒有用，下個月的最新已經是另一份；要指到一份不會再變的內容。',
          '訓練程式的版本，通常是 Git 的 commit。',
          '超參數、隨機種子與套件的版本。「深度學習訓練管線」（DL21）示範過，怎麼讓同一個實驗能重跑。',
          '評估題目的版本，以及每一項指標的分數，不是只有一個總分。',
          '產出物放在哪裡，以及它的校驗碼。',
        ] },
        { type: 'callout', tone: 'warning', title: '沒有記下的輸入，管線看不見', text: '「輸入相同就重用結果」的前提，是所有會影響結果的東西都登記成輸入。如果套件升級了卻沒有登記，管線會以為什麼都沒變，繼續給你舊的結果。本課的例子為了容易看懂，只登記資料、程式與題目三種。' },
        { type: 'p', text: '前五次執行各訓練出一個新模型，登錄成 m1 到 m5。第六次只換了題目，沒有新的模型，所以沒有 m6，只替 m5 多記一筆評估。本課照這個原則登錄：模型變了才有新版本；多做一次評估，是替原本的版本增加證據。不同工具的做法可能不同，有些每登錄一次就多一版。' },
      ],
    },
    {
      id: 'ops09-s-lineage', title: '血緣：從模型找到資料，也能反過來找',
      blocks: [
        { type: 'p', text: '模型的血緣（lineage）是它的來源關係：哪一次執行、哪一版資料、哪一版程式。登錄的版本如果連回產生它的執行，就能往兩個方向查。' },
        { type: 'list', items: [
          '往回查：正式環境的模型答錯了，它是用什麼訓練的？要重現它，該拿哪一版資料與程式？',
          '往前查：某一版資料有問題，哪些模型用過它？要停用哪幾個？',
        ] },
        { type: 'p', text: '第二種常常更急。團隊後來發現，d2 這版資料把一批緊急的來訊標成了一般。請在下面的「哪一版有問題」選擇訓練資料 d2。' },
        { type: 'example', id: 'ops09-lineage' },
        { type: 'p', text: '受影響的是 m3 與 m4，正式環境的 m1 用的是 d1，不受影響。有了這個答案，團隊只需要停用兩個模型，用修正後的 d3 重新訓練，得到 m5。沒有血緣紀錄時，只能一個一個問當時訓練的人，或乾脆全部重做。' },
        { type: 'callout', tone: 'tip', title: '線上的每一筆預測，也記下模型的版本', text: '服務在日誌裡寫下「這一筆是 m1 回答的」，血緣才能一路接到使用者：讀者反映一封緊急來訊沒有人處理時，能查到是哪個模型、哪一版資料，而不是只知道「那天的模型」。' },
      ],
    },
    {
      id: 'ops09-s-stages', title: '版本現在是什麼狀態：階段與別名',
      blocks: [
        { type: 'p', text: '模型登錄之後，大家還要知道它能不能用。常見的做法是替每個版本標一個階段（stage）。這裡的階段是版本的狀態，和前面管線的五個階段是兩回事：' },
        { type: 'table', head: ['階段', '意思', '例子'], rows: [
          ['候選（candidate）', '剛登錄，還沒有比較過', '剛訓練完的 m5'],
          ['預備（staging）', '比較通過，等人核准，或正在測試環境驗證', '核准中的 m5'],
          ['正式（production）', '正在回答真實的來訊', 'm1'],
          ['封存（archived）', '不再使用，但檔案與紀錄都留著', '被取代之後的 m1；停用的 m3、m4'],
        ] },
        { type: 'p', text: '封存不是刪除。新模型上線後出了問題，最快的補救是換回上一個，前提是它的檔案與紀錄都還在。' },
        { type: 'p', text: '階段的概念到處都用得到，但工具的做法會改變。另一種做法是別名（alias）：取一個固定的名字，例如 champion（現任冠軍），讓它指到某一個版本。服務只說「給我 champion」，不寫死版本號；要換模型時，把別名改指到另一版，要退回時再指回來。' },
        { type: 'callout', tone: 'note', title: '以 MLflow 為例', text: 'MLflow 是常用的開放原始碼工具，有實驗追蹤與模型註冊。它的文件說明，版本階段從 2.9.0 起已經棄用，未來的主要版本會移除，改用標籤（tag，一組名稱與值）與別名。別名可以改指到新的版本；`models:/MyModel@champion` 這種寫法，代表 MyModel 裡 champion 指到的那一版。每個登錄的版本會連回產生它的執行，審查的狀態可以用標籤記下，例如 `validation_status` 是 `pending` 或 `passed`。如果看到教學用階段，先確認它說的是哪個版本。（2026 年 12 月 16 日查閱 MLflow 官方文件的 Model Registry 與 Workflow 兩頁）' },
        { type: 'p', text: '要注意的是，改了別名不等於已經上線。很多服務只在啟動時載入一次模型，別名改了，正在執行的服務還是用舊的那一份。要讓流量真的換到新模型，仍然要重新載入或部署，而且最好照「部署模式」（OPS06）教的，先放一小部分流量。' },
      ],
    },
    {
      id: 'ops09-s-fair', title: '公平的比較：同一份題目',
      blocks: [
        { type: 'p', text: '新學期開始，團隊收集了一份新的評估題目 e2，一樣是 4,000 題，比較接近現在的來訊。m5 在 e2 的準確率是 86.3%，而紀錄上 m1 是 88.0%。m5 退步了嗎？' },
        { type: 'p', text: '不能這樣比，因為 m1 的 88.0% 是在舊題目 e1 上考的。下面的「挑戰者」是想取代 m1 的模型。請把評估題目換成 e2，看 m5 和 m1 比會得到什麼。' },
        { type: 'example', id: 'ops09-compare' },
        { type: 'p', text: '換成 e2 之後沒有答案，因為沒有 m1 在 e2 的紀錄。要比較，就得拿 m1 再評估一次：按「用 e2 評估 m1」。這裡只算評估這一步，多花 10 分鐘；如果走整條管線，還要加上登錄的 1 分鐘。結果 m1 只有 83.8%：' },
        { type: 'table', head: ['評估題目', 'm1 的準確率', 'm5 的準確率', 'm5 比 m1'], rows: [
          ['e1（舊題目）', '88.0%', '90.6%', '多 2.6 個百分點'],
          ['e2（新題目）', '83.8%', '86.3%', '多 2.5 個百分點'],
        ] },
        { type: 'p', text: '新題目比較難，兩個模型都下降了 4 個多百分點，m5 的領先幾乎沒有變。所以每次換評估題目，都要把正式環境的模型也重新評估一次，並把這筆時間算進計畫裡。' },
        { type: 'p', text: '沒有共同題目的評估紀錄時，正確的答案是「不能比較」，不是先拿舊分數頂著。' },
      ],
    },
    {
      id: 'ops09-s-enough', title: '多多少才算進步，又有沒有哪裡變差',
      blocks: [
        { type: 'p', text: '用同一份題目 e1，五個模型的成績是：' },
        { type: 'table', head: ['模型', '資料與程式', '準確率', '緊急來訊的召回率', '1,000 題緊急來訊漏掉幾題'], rows: [
          ['m1（正式環境）', 'd1、c1', '88.0%', '94.0%', '60'],
          ['m2', 'd1、c2', '88.6%', '94.7%', '53'],
          ['m3', 'd2、c1', '90.4%', '90.5%', '95'],
          ['m4', 'd2、c2', '91.2%', '89.5%', '105'],
          ['m5', 'd3、c2', '90.6%', '94.6%', '54'],
        ] },
        { type: 'p', text: '先看 m2。它兩項都比 m1 高一點，看起來沒有理由不換。但是準確率多 0.6 個百分點，只是 4,000 題裡多對 24 題。換一批題目，還會多對嗎？可以粗略估計：單一模型的準確率，因為剛好抽到哪些題目而產生的誤差（標準誤）大約是 √(0.88 × 0.12 ÷ 4,000)，也就是 0.5 個百分點。兩個模型相減，誤差又更大，當成互相獨立時大約是 0.7。常見的粗略標準，是差距至少要有這個誤差的兩倍，也就是大約 1.4 個百分點，才開始當成進步。m2 只差 0.6，所以只看這兩個總分，還不能說它比較好；m5 多 2.6 個百分點，是這個誤差的三倍多，比較不像只是運氣。' },
        { type: 'callout', tone: 'note', title: '這是粗略的判斷，不是統計檢定', text: '兩個模型考的是同一份題目，常常一起答對、一起答錯，並不是真的互相獨立，所以這裡估計的誤差通常偏大：被擋下的模型，也可能真的好一點。正式的做法是逐題比較，只看一個答對、另一個答錯的題目各有幾題。這個粗略的算法，用來擋下「多 0.1 也算贏」已經夠用。' },
        { type: 'p', text: '再看 m4。它的準確率最高，卻不該上線。4,000 題裡有 3,000 題是一般來訊，所以準確率主要反映一般來訊答得好不好；真正重要的緊急來訊，m4 漏掉 105 題，比 m1 多 45 題。原因就是前面查到的：d2 把一批緊急來訊標錯了。「模型評估指標」（ML19）說過，先想哪一種錯比較嚴重，再決定看哪個指標。' },
        { type: 'p', text: '最後看 m5。準確率明顯進步，緊急來訊的召回率也沒有變差。它多的 0.6 個百分點同樣不能說是進步，但這一項只要求沒有明顯變差，所以這樣就夠了。' },
        { type: 'callout', tone: 'warning', title: '同一份題目用太多次，分數會越來越樂觀', text: '每次都用同一份題目挑最高分，挑到的模型有一部分只是剛好適合這份題目。「交叉驗證」（ML20）說過，選好之後才打開測試集；所以定期換新題目，並留一份平常不看的題目做最後確認。' },
      ],
    },
    {
      id: 'ops09-s-promote', title: '晉升規則與核准',
      blocks: [
        { type: 'p', text: '讓候選的模型取代正式環境現在的模型，叫做晉升（promotion）；想取代現任的模型，稱為挑戰者。先把規則寫下來，再看分數；先看到分數，很容易替喜歡的模型找理由。一條規則要說清楚四件事：' },
        { type: 'table', head: ['要決定的事', '為什麼需要'], rows: [
          ['主要指標', '只有一個，才不會有輸有贏、各說各話'],
          ['至少多多少', '擋下分不出是不是運氣的小差距'],
          ['其他指標的下限', '擋下整體進步、某一類來訊卻變差的模型'],
          ['通過之後由人核准，還是自動上線', '錯了的後果越嚴重、越難補救，越需要有人看過'],
        ] },
        { type: 'p', text: '下限是跟著評估題目訂的。題目 e2 比較難，現在的 m1 召回率也只有 92.5%；如果沿用 93% 的下限，連它自己都過不了。所以換題目時，要先看正式環境的模型得幾分，再重新訂下限。' },
        { type: 'p', text: '規則通過，代表它有資格，不代表一定要換。核准的人要看的，是規則算不出來的事：' },
        { type: 'list', items: [
          '實際看幾十筆新模型答錯、舊模型答對的來訊，有沒有共同的特徵。',
          '訓練資料的來源有沒有問題，有沒有已知的錯誤還沒修正。',
          '模型卡寫的適用範圍，和現在的用途是不是相同。',
          '出問題時怎麼換回上一個模型，有沒有人練習過。',
        ] },
        { type: 'p', text: '核准是團隊自己的流程，結果要記在模型註冊裡：誰、什麼時候、依據哪一次評估、為什麼同意。核准的人最好不是訓練這個模型的人。怎麼在部署的流程裡設定核准者，「部署管線」（CICD09）教過，這裡不重複。' },
        { type: 'p', text: '把整課連起來，m5 從訓練到上線的路是：' },
        { type: 'list', ordered: true, items: [
          '執行管線，記下資料 d3、程式 c2、評估題目的版本與所有分數。',
          '登錄成 m5，連回那一次執行，狀態是候選。',
          '確認正式環境的 m1 也有同一份題目的評估，沒有就補做。',
          '套用晉升規則。通過後改成預備，等人核准。',
          '核准的人看過答錯的例子與資料來源，寫下理由並同意。',
          '依 OPS06 的方式，先放一小部分流量給 m5，再逐步擴大。全部換過去、確認沒有問題之後，把別名改指到 m5；m5 標成正式，m1 標成封存。',
        ] },
        { type: 'p', text: '模型上線之後，來訊會慢慢改變，同樣的路要一走再走。什麼時候該重新訓練、哪些步驟可以自動，留到「持續訓練與再訓練」（OPS12）。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ops09-q-latest', prompt: '兩個月後要重新訓練出同一個模型，分數卻差很多。當時的紀錄有程式的 commit、超參數與隨機種子，資料那一欄寫的是「讀者來訊（最新）」。最可能缺了什麼？',
      options: ['訓練一共花了幾分鐘', '一份固定不變的資料版本', '模型檔案的大小與格式', '負責訓練的人是哪一位'],
      answer: 1, explanation: '「最新」每天都指到不同的內容，兩個月後的資料已經多了很多來訊，訓練出來的自然是另一個模型。訓練時間、檔案大小與訓練的人都值得記下，但它們不會改變訓練的結果。',
    },
    {
      id: 'ops09-q-register', prompt: '團隊這個月執行了 40 次訓練。哪些執行應該登錄到模型註冊？',
      options: ['全部 40 次，包括中途失敗的', '只有準確率最高的那一次', '只有已經進到正式環境的', '訓練完成、評估過，可能會用的'],
      answer: 3, explanation: '註冊收的是可能會用到的模型，每一個都要有評估的證據。失敗的執行沒有模型可以登錄，留在實驗追蹤裡就好；只留最高分，會漏掉其他指標比較好的模型，也少了可以比較的對象；等到上線才登錄，核准時就沒有一個登錄的版本可以核准。',
    },
    {
      id: 'ops09-q-alias', prompt: '服務啟動時用別名 champion 載入模型。別名從 m1 改指到 m5、服務重新啟動之後，大家發現 m5 有問題。最快、最安全的補救是什麼？',
      options: ['把別名指回 m1，讓服務重新載入', '用當時的資料與程式重新訓練 m1', '把 m5 的檔案內容換成 m1 的檔案', '把 m5 從模型註冊刪除，等服務發現'],
      answer: 0, explanation: 'm1 的檔案還在，把別名指回去再重新載入，比重新訓練快得多。重新訓練要花很久，結果也可能不完全相同；把 m5 的檔案偷換成 m1，紀錄就和實際的內容不符，之後沒有人查得清楚；刪除 m5 不會讓正在執行的服務換模型，下次啟動還會找不到檔案。',
    },
    {
      id: 'ops09-q-archive', prompt: 'm5 取代 m1，成為正式環境的模型。m1 應該怎麼處理？',
      options: ['刪除它的檔案，只留下分數', '繼續標成正式，讓服務自己選', '標成封存，保留檔案與紀錄', '把它的紀錄改寫成 m5 的內容'],
      answer: 2, explanation: '封存代表不再使用，但隨時可以換回來，也能查到過去的預測是哪個模型做的。刪除檔案就沒有退路；兩個都標成正式，沒有人知道線上是哪一個；改寫紀錄會毀掉血緣。',
    },
    {
      id: 'ops09-q-reader', prompt: '一位讀者要求不再使用他的來訊。團隊已經查出，這些來訊收在訓練資料 d2 與 d3 裡。要找出哪些登錄的模型用過它們，最可靠的方法是什麼？',
      options: ['看每個模型檔案的建立日期', '比較每個模型在評估題目上的分數', '請每一位工程師回想用過哪些資料', '查每個版本連到的執行用了哪一版資料'],
      answer: 3, explanation: '登錄的版本連回產生它的執行，執行記著資料的版本，所以查得到用過這兩版資料的每一個登錄的模型。要先查清楚來訊收進了哪幾版：d3 是由 d2 修正來的，只查 d2 會漏掉 m5。檔案日期只說明什麼時候存檔，不知道用了什麼；分數看不出訓練資料；人的記憶會漏，離職之後也問不到。',
    },
    {
      id: 'ops09-q-affected', prompt: '資料 d2 標錯了一批來訊。查血緣得到：m3 與 m4 用過 d2，正式環境的 m1 沒有。接下來怎麼做最合適？',
      options: ['停用全部的模型，等資料檢查完', '停用 m3 與 m4，用修正的資料重新訓練', '只停用分數比較低的 m3，保留 m4', '把 m3 與 m4 的資料版本改寫成 d3'],
      answer: 1, explanation: '血緣的用處，就是只處理真正受影響的模型。m1 沒有用過 d2，停用它會讓服務中斷；m4 的準確率雖然高，用的是同一份有錯的資料；改寫紀錄不會改變已經訓練好的權重，只會讓下一個人查不到問題。',
    },
    {
      id: 'ops09-q-fair', prompt: '一個新模型用新題目考了 86%，正式環境的模型以前用舊題目考了 88%。現在可以下什麼結論？',
      options: ['新模型比較差，不應該晉升', '新模型比較好，因為新題目比較難', '還不能比較，要用同一份題目評估', '差不到 3 個百分點，可以當成一樣'],
      answer: 2, explanation: '題目不同，兩個分數就不能相減：可能是模型變差，也可能只是題目變難。新題目比較難是猜測，要拿舊模型考同一份題目才知道；「差不多」也是先假設兩個分數可以比較。多花一次評估的時間，就能得到真正的答案。',
    },
    {
      id: 'ops09-q-noise', prompt: '評估題目只有 400 題。正式環境的模型答對 360 題（90%），新模型答對 364 題（91%），其他指標都相同。最合適的決定是什麼？',
      options: ['先不晉升，差 4 題可能只是運氣', '晉升，分數比較高就是進步', '晉升，上線之後再看有沒有問題', '不晉升，準確率要先超過 95%'],
      answer: 0, explanation: '400 題、90% 的準確率，標準誤大約是 √(0.9 × 0.1 ÷ 400)，也就是 1.5 個百分點，比兩者的差距還大，換一批題目可能就反過來。可以增加題目再比一次。換模型本身有風險與工作量，沒有證據就不值得換；95% 則是隨便訂的數字，和現在的模型好不好沒有關係。',
    },
  ],
  devops: {
    pipelines: [
      explorer({ id: 'ops09-runs', title: '六次執行：哪些階段重跑了', views: ['runs'], description: '選一次執行，看每個階段是真的執行，還是用之前的結果。也可以換一版資料、程式或題目，自己再執行一次。' }),
      explorer({ id: 'ops09-lineage', title: '登錄的模型，從哪裡來', views: ['lineage'], description: '表格列出每個模型的每一筆評估；m5 用兩份題目評估過，所以有兩列。可以選一個模型看它的來源，或選一版資料、程式，看有哪些模型用過它。' }),
      explorer({ id: 'ops09-compare', title: '兩個模型，同一份題目', views: ['compare'], description: '選兩個模型與一份評估題目。其中一個沒有用這份題目評估過時，不會有比較的結果；可以先替它評估。' }),
    ],
    exercises: [
      {
        id: 'ops09-x-rerun', kind: 'table', title: '哪些階段要重跑',
        statement: '管線已經用資料 d1、程式 c1、題目 e1 執行過一次。接下來只改一樣東西再執行：只把程式換成 c2、只把資料換成 d2、只把題目換成 e2。各要重跑幾個階段、幾分鐘？每個階段的時間是：取資料 5、驗證資料 2、訓練 60、評估 10、登錄 1 分鐘。',
        blanks: [
          { id: 'code', label: '換程式：幾個階段', query: { ...ask, metric: 'stages-run', after: 1, change: { code: 'c2' } } },
          { id: 'codeMinutes', label: '換程式：幾分鐘', query: { ...ask, metric: 'minutes', after: 1, change: { code: 'c2' } } },
          { id: 'data', label: '換資料：幾個階段', query: { ...ask, metric: 'stages-run', after: 1, change: { data: 'd2' } } },
          { id: 'dataMinutes', label: '換資料：幾分鐘', query: { ...ask, metric: 'minutes', after: 1, change: { data: 'd2' } } },
          { id: 'exam', label: '換題目：幾個階段', query: { ...ask, metric: 'stages-run', after: 1, change: { exam: 'e2' } } },
          { id: 'examMinutes', label: '換題目：幾分鐘', query: { ...ask, metric: 'minutes', after: 1, change: { exam: 'e2' } } },
        ],
        hints: [
          '先找出第一個用到它的階段，再想它後面的階段會不會受影響。',
          '程式從「訓練」開始用到，題目從「評估」開始用到，資料從第一個階段就用到。',
          '一個階段重跑了，後面每個階段的輸入就變了，也要跟著重跑。把它們的分鐘數加起來。',
        ],
        explanation: '換程式：訓練、評估、登錄 3 個階段，60 + 10 + 1 = 71 分鐘。換資料：5 個階段全部重跑，78 分鐘。換題目：只有評估與登錄 2 個階段，10 + 1 = 11 分鐘，模型沒有改變。',
        mistakes: [
          { answer: { code: '5', codeMinutes: '78', data: '5', dataMinutes: '78', exam: '5', examMinutes: '78' }, why: '每次都從頭執行；輸入沒有變的階段，可以用之前的結果' },
          { answer: { code: '1', codeMinutes: '60', data: '1', dataMinutes: '5', exam: '1', examMinutes: '10' }, why: '只重跑用到它的那個階段；後面的階段拿到新的結果，也要重跑' },
          { answer: { code: '3', codeMinutes: '71', data: '5', dataMinutes: '78', exam: '3', examMinutes: '71' }, why: '題目只在評估時用到，換題目不需要重新訓練模型' },
        ],
      },
      {
        id: 'ops09-x-lineage', kind: 'table', title: '兩個方向的血緣',
        statement: '看六次執行之後的註冊紀錄。m3 是用哪一版資料與程式訓練的？如果訓練資料 d2 有問題，登錄的模型裡有幾個受影響？如果是訓練程式 c2 有問題，又有幾個？',
        blanks: [
          { id: 'data', label: 'm3 的訓練資料', query: { ...ask, metric: 'model-version', model: 'm3', source: 'data' } },
          { id: 'code', label: 'm3 的訓練程式', query: { ...ask, metric: 'model-version', model: 'm3', source: 'code' } },
          { id: 'd2', label: 'd2 影響幾個模型', query: { ...ask, metric: 'affected', source: 'data', version: 'd2' } },
          { id: 'c2', label: 'c2 影響幾個模型', query: { ...ask, metric: 'affected', source: 'code', version: 'c2' } },
        ],
        hints: [
          '答案都在「登錄的模型，從哪裡來」的表格裡。',
          '資料要填版本的代號，例如 d1。',
          '同一個模型用兩份題目評估過，會有兩列，但只算一個模型。',
        ],
        explanation: 'm3 來自第 3 次執行，用資料 d2 與程式 c1。用過 d2 的是 m3、m4，共 2 個。用過 c2 的是 m2、m4、m5，共 3 個；m5 在表格裡有兩列，因為它用兩份題目評估過，仍然是同一個模型。',
        mistakes: [
          { answer: { data: 'd2', code: 'c1', d2: '2', c2: '4' }, why: '把 m5 算了兩次；多一筆評估，不會多一個模型' },
          { answer: { data: 'd3', code: 'c1', d2: '2', c2: '3' }, why: 'm3 的 3 是登錄的順序，不是資料的版本；要查紀錄，不能從名字猜' },
          { answer: { data: 'd2', code: 'c1', d2: '1', c2: '3' }, why: '只算了 m4；m3 也是用 d2 訓練的' },
        ],
      },
      {
        id: 'ops09-x-fair', kind: 'choice', title: '哪一組可以直接比較',
        statement: '六次執行之後，有四個人各提出一組比較。依照現有的評估紀錄，哪一組是公平的，可以直接相減？',
        query: { ...ask, metric: 'same-questions', pairs: [
          [{ model: 'm5', on: e2 }, { model: 'm1', on: e1 }],
          [{ model: 'm5', on: e2 }, { model: 'm1', on: e2 }],
          [{ model: 'm4', on: e1 }, { model: 'm5', on: e1 }],
          [{ model: 'm4', on: e1 }, { model: 'm5', on: e2 }],
        ] },
        options: [
          { value: '1', label: 'm5 在 e2 的 86.3%，和 m1 在 e1 的 88.0%' },
          { value: '2', label: 'm5 在 e2 的 86.3%，和 m1 在 e2 的分數，m1 沒有紀錄，先用 88.0% 代替' },
          { value: '3', label: 'm4 在 e1 的 91.2%，和 m5 在 e1 的 90.6%' },
          { value: '4', label: 'm4 在 e1 的 91.2%，和 m5 在 e2 的 86.3%' },
        ],
        hints: [
          '先看兩個分數是不是用同一份題目考的。',
          '再確認兩個分數都真的有紀錄，不是借來的。',
        ],
        explanation: 'm4 和 m5 都用 e1 評估過，可以直接比較。第一組與第四組的題目不同。第二組看起來題目相同，但 88.0% 是 m1 在 e1 的分數；要先用 e2 評估 m1（評估這一步要 10 分鐘），得到 83.8%，才能比較。可以比較，也不代表分數高的就該晉升：m4 的準確率比較高，緊急來訊卻漏掉更多。',
        mistakes: [
          { answer: { choice: '0' }, why: '一個用新題目、一個用舊題目，分不出是模型變差還是題目變難' },
          { answer: { choice: '1' }, why: '題目寫的一樣，但 m1 的分數是舊題目的，等於還是在比兩份題目' },
          { answer: { choice: '3' }, why: '題目不同；m5 在 e2 下降，是因為題目比較難' },
        ],
      },
      {
        id: 'ops09-x-rule', kind: 'promotion-rule', title: '寫一條晉升規則',
        statement: '正式環境現在是 m1。請填一條規則，用 e1 的評估結果逐一判斷三個挑戰者，要得到下面表格裡的結果：m2 兩項都只多一點，要擋下；m4 的準確率最高，但漏掉更多緊急來訊，也要擋下；m5 要能晉升。數字是百分比，最多一位小數。',
        promotion: {
          pipeline: 'ops09-runs', champion: 'm1', on: e1, approval: '漏掉緊急的來訊會影響讀者的安全。',
          cases: [
            { model: 'm2', promote: false, because: '兩項都只多一點，分不出是不是進步' },
            { model: 'm4', promote: false, because: '緊急來訊漏掉更多' },
            { model: 'm5', promote: true, because: '準確率明顯進步，緊急來訊沒有變差' },
          ],
          reference: { metric: 'accuracy', by: 15, floors: { urgent: 930 }, mode: 'approval' },
        },
        hints: [
          '先選主要指標。選準確率時，看每個挑戰者比 m1 多幾個百分點：m2 多 0.6，m4 多 3.2，m5 多 2.6。',
          '「至少多幾個百分點」要比 0.6 大、不超過 2.6，才能擋下 m2、讓 m5 通過；可以參考課文說的「誤差的兩倍」。但 m4 多得最多，這一項擋不下它。',
          'm4 要靠另一個指標的下限擋下。它的緊急來訊召回率是 89.5%，m5 是 94.6%，下限要落在中間。',
          '「通過之後」看表格上方「一定要先由人核准」那一行。',
        ],
        explanation: '參考解答：準確率至少多 1.5 個百分點，緊急來訊的召回率至少 93%，通過後由人核准。1.5 是比誤差的兩倍（1.4）多一點；下限訂 93% 而不是現在的 94%，是留一點誤差的空間。m2 只多 0.6，被第一項擋下；它的召回率 94.7% 比 m5 還高，只靠下限擋不住。m4 的召回率 89.5%，被下限擋下；m5 兩項都符合。改用 e2 判斷，這條規則剛好也得到相同的結論，但換題目時仍要重新檢查下限。答案不只一種：以緊急來訊的召回率為主要指標，至少多 0 個百分點，準確率至少 90% 也可以，意思是緊急來訊不能變差，整體也要夠好。兩種寫法的重點不同，選哪一種要看團隊最在意什麼，但都要在看到分數之前就決定。',
        mistakes: [
          { answer: { metric: 'accuracy', by: '1.5', floor: '80', mode: 'approval' }, why: '下限太低，等於只看準確率：m4 會晉升' },
          { answer: { metric: 'accuracy', by: '0', floor: '93', mode: 'approval' }, why: '只要不輸就算贏：m2 只多 0.6 個百分點也會晉升' },
          { answer: { metric: 'accuracy', by: '1.5', floor: '95', mode: 'approval' }, why: '下限比正式環境的 94.0% 還高，連 m5 都過不了，以後很難換任何模型' },
          { answer: { metric: 'accuracy', by: '1.5', floor: '93', mode: 'auto' }, why: '規則本身沒有問題，但這個服務漏掉緊急來訊的後果太嚴重，要先有人看過' },
        ],
      },
    ],
  },
};
