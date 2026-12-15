import type { LessonContent } from '../schema';
import type { ControlExplorer, StagesExplorer } from '@/lib/ml/assemble';

/**
 * GEN11 ControlNet 與結構控制. A simulation lesson on the stages and control explorers (ENG-GEN4, GE6 and GE8). Without
 * Python. The control explorer adds the conditions' pulls up, which a real ControlNet does not do: it adds features inside
 * the network. The lesson says so, and does not claim that real models end in between when two conditions disagree. What
 * it says of the weights holds for five blocks of 60 seeds (GEN2_GENERATIVE_ENGINES.md §7). Every number in the prose is
 * the engine's (tests/gen11-facts.test.ts).
 */
const side = (of: string, by = 1) => ({ of, by });
export const CONTROL_PIPELINE = {
  settings: [
    { id: 'width', label: '寬', unit: '像素', options: [512, 768] },
    { id: 'height', label: '高', unit: '像素', options: [512, 768] },
    { id: 'steps', label: '步數', unit: '步', options: [20, 10, 30] },
    { id: 'maps', label: '控制圖', unit: '張', options: [1, 2, 3] },
  ],
  stages: [
    { label: '前處理器', does: '從參考圖抽出邊緣、深度或姿勢', out: [{ name: '寬', size: side('width') }, { name: '高', size: side('height') }, { name: '顏色', size: 3 }], calls: [side('maps')] },
    { label: '文字編碼器', does: '把提示詞變成一串向量', out: [{ name: '詞元', size: 77 }, { name: '維度', size: 768 }] },
    { label: '控制分支', does: '讀控制圖，交出要加進去的特徵（只列最外層）', out: [{ name: '寬', size: side('width', 8) }, { name: '高', size: side('height', 8) }, { name: '特徵', size: 320 }], calls: [side('steps'), side('maps')] },
    { label: '去雜訊網路', does: '加上控制分支的特徵，猜雜訊', out: [{ name: '寬', size: side('width', 8) }, { name: '高', size: side('height', 8) }, { name: '通道', size: 4 }], calls: [side('steps')] },
    { label: 'VAE 解碼器', does: '把潛在表示還原成圖', out: [{ name: '寬', size: side('width') }, { name: '高', size: side('height') }, { name: '顏色', size: 3 }] },
  ],
} satisfies Pick<StagesExplorer, 'settings' | 'stages'>;
const PLANE = {
  type: 'control', traits: [{ name: '姿勢', values: ['坐', '站', '跑'] }, { name: '風格', values: ['水彩', '素描', '像素'] }], spread: 0.3, schedule: 'cosine', levels: 100, steps: 20, seed: 1,
} satisfies Partial<ControlExplorer>;
export const POSE_STYLE = { ...PLANE, conditions: [{ label: '姿勢圖', trait: 0, value: 2 }, { label: 'LoRA 風格', trait: 1, value: 0 }] } satisfies Partial<ControlExplorer>;
export const CONFLICT = { ...PLANE, conditions: [{ label: '提示詞', trait: 0, value: 0 }, { label: '姿勢圖', trait: 0, value: 2 }] } satisfies Partial<ControlExplorer>;

export const GEN11: LessonContent = {
  lessonId: 'GEN11',
  motivation: '你要替一本繪本畫同一個角色，這一頁必須右手舉高、左腳向前。你把姿勢寫成三行提示詞，試了四十張，沒有一張完全正確。問題不在你寫得不夠好，而是文字本來就不適合描述精確的位置。與其用文字說明姿勢，不如直接給模型一張火柴人。本課說明怎麼用一張圖控制構圖、它和風格模型有什麼不同，以及同時用好幾個條件時該怎麼分配力道。',
  sections: [
    {
      id: 'gen11-why', title: '有些事用圖說比較快',
      blocks: [
        { type: 'p', text: 'GEN10 提過，文字不擅長準確的位置與姿勢。「右手舉高」要多高？手肘彎幾度？一句話對應到很多種畫面，模型只能挑常見的。一張火柴人圖卻把每個關節的位置都定下來了。這種指定形狀和位置的條件叫結構控制，用的圖叫控制圖：' },
        { type: 'table', head: ['控制圖', '記錄什麼', '留給模型決定', '適合'], rows: [
          ['邊緣圖', '輪廓線在哪裡', '顏色、材質、光線', '產品外形、線稿上色'],
          ['深度圖', '每一處離鏡頭多遠', '表面的圖案與細節', '房間、街道等空間配置'],
          ['姿勢圖', '頭、手、腳等關節的位置', '長相、衣服、體型、背景', '人物動作'],
          ['區塊圖', '哪一塊是天空、道路或建築', '每一塊裡面的樣子', '安排畫面分區'],
        ] },
        { type: 'p', text: '選控制圖，就是在選「要固定什麼、放開什麼」。想讓一位高瘦的舞者換成圓滾滾的熊，用姿勢圖就好；用邊緣圖會連舞者的身材輪廓也一起固定，熊就會被擠成奇怪的形狀。' },
        { type: 'p', text: '控制圖通常不必自己畫。前處理器能從一張照片抽出邊緣、深度或姿勢。抽錯的地方會一路錯下去，例如少了一隻手，所以送出之前要先看一眼控制圖。' },
      ],
    },
    {
      id: 'gen11-net', title: 'ControlNet：在旁邊加一條分支',
      blocks: [
        { type: 'p', text: '原本的模型用大量的圖片訓練過，如果直接拿幾萬張姿勢圖重新訓練，很容易把原有的能力弄壞。ControlNet 的做法是不動它：' },
        { type: 'list', items: ['把原本的去雜訊網路鎖住，權重完全不變。', '複製其中負責「讀圖」的那一半，當作控制分支，只訓練這一份。', '控制分支同時讀目前的雜訊圖與控制圖，把算出來的特徵加進原本的網路。', '相加之前先經過一層權重從 0 開始的卷積（zero convolution）。剛開始訓練時加進去的都是 0，所以不會破壞原本的模型，之後才慢慢學會要加什麼。'] },
        { type: 'p', text: '去雜訊的每一步，控制分支都要執行一次。用兩張控制圖，就要執行兩條分支。換設定看看成本怎麼變：' },
        { type: 'example', id: 'gen11-x-stages' },
        { type: 'p', text: '一張 512 × 512 的圖走 20 步：一張控制圖，控制分支執行 20 次；三張就是 60 次，去雜訊網路還是 20 次。所以不要把所有控制圖都疊上去，只用真的需要固定的那幾種。' },
        { type: 'callout', tone: 'note', title: '為什麼控制分支交出這麼多數字', text: '它交出的是網路中間的特徵，每一格有 320 個。去雜訊網路內部也是這麼多，只是最後一層收成 4 個通道。兩站的數字不能直接拿來比較誰比較慢。' },
        { type: 'callout', tone: 'warning', title: '控制模型要配對', text: '控制分支是從某一個基礎模型複製出來的，只能和同一家族的模型一起用，控制圖的種類也要相符。把深度圖送進姿勢用的 ControlNet，不會有錯誤訊息，只會得到奇怪的圖。' },
      ],
    },
    {
      id: 'gen11-adapters', title: '三種外加的小模型，各管什麼',
      blocks: [
        { type: 'table', head: ['', 'ControlNet', 'LoRA', '參考圖適配器'], rows: [
          ['生成時要給什麼', '一張控制圖', '不用給圖，載入小模型即可', '一張參考圖'],
          ['控制什麼', '構圖、姿勢、形狀', '某種畫風、某個角色或物件', '整體的外觀與感覺'],
          ['怎麼作用', '旁邊加一條分支', '在原本的權重上加一點修正', '多一組注意力去看參考圖'],
          ['要不要先訓練', '現成的就能用', '每種風格各訓練一個', '現成的就能用'],
          ['每一步多花的計算', '多，要多跑一條分支', '很少', '少'],
        ] },
        { type: 'p', text: 'LoRA 的想法是：要學一種新畫風，不必改動全部的權重，只要加上一個很小的修正。修正是兩個細長矩陣的乘積，所以檔案只有原本模型的一小部分，可以隨時加上、拿掉或調整強度。' },
        { type: 'p', text: '參考圖適配器（例如 IP-Adapter）和 GEN09 的交叉注意力很像：文字有一組注意力，圖片另外有一組，兩者的結果相加，原本的模型不用重新訓練。它適合「像這張的感覺」，但你很難指定要像哪一部分。' },
        { type: 'callout', tone: 'warning', title: '技術上可以，不代表可以用', text: '用特定畫家的作品訓練 LoRA，或用真人照片當參考圖，會牽涉著作權與肖像權。使用別人分享的小模型之前，先看授權條件，也要確認照片裡的人同意。' },
      ],
    },
    {
      id: 'gen11-weights', title: '兩個條件一起用，各給多少力',
      blocks: [
        { type: 'p', text: '每個條件都有自己的權重：0 等於沒用，1 是原本的力道。下面把每張圖簡化成一個點，橫向是姿勢、縱向是風格。姿勢圖要「跑」，LoRA 風格 要「水彩」。調整兩個權重，看 60 份雜訊走到哪裡：' },
        { type: 'example', id: 'gen11-x-weights' },
        { type: 'table', head: ['姿勢圖的權重（種子 1 起）', '坐', '站', '跑', '水彩'], rows: [['0', '14', '28', '18', '58'], ['0.25', '6', '28', '26', '58'], ['0.5', '0', '14', '46', '58'], ['0.75', '0', '8', '52', '58'], ['1', '0', '0', '60', '58']] },
        { type: 'list', items: ['權重愈高，愈聽姿勢圖的話。0.5 時，60 次裡有 46 次是「跑」。', '姿勢的權重怎麼變，「水彩」都是 58 次。兩個條件管的事情不同，就不會互相干擾。'] },
        { type: 'p', text: '真正的模型分得沒有這麼乾淨。水彩 LoRA 如果是用風景畫訓練的，可能會順便把背景變成風景；姿勢圖也會影響衣服的皺褶。但原則相同：讓每個條件各管一件事，最容易調整。' },
        { type: 'callout', tone: 'tip', title: '調整的順序', text: '先只開結構控制，確認姿勢正確。再加上風格，從低的權重往上調。一次只動一個數字，種子固定。' },
      ],
    },
    {
      id: 'gen11-conflict', title: '兩個條件互相矛盾時',
      blocks: [
        { type: 'p', text: '換一個情況：提示詞寫「坐著」，姿勢圖卻是「跑」。兩個條件管的是同一件事，要求卻相反。先猜猜看結果，再按：' },
        { type: 'example', id: 'gen11-x-conflict' },
        { type: 'table', head: ['提示詞要「坐」', '姿勢圖要「跑」', '坐', '站', '跑'], rows: [['1', '0', '60', '0', '0'], ['0', '1', '0', '0', '60'], ['1', '1', '0', '60', '0'], ['1', '0.5', '2', '58', '0']] },
        { type: 'p', text: '兩個都給 1，60 次全部變成「站」，而誰也沒有要求站。因為這個示意模型把兩邊的拉力相加，一個往左、一個往右，抵銷之後就停在中間。' },
        { type: 'callout', tone: 'warning', title: '真正的模型不一定停在中間', text: 'ControlNet 是把特徵加進網路內部，不是把兩個猜測相加。矛盾的時候，它可能聽其中一邊，也可能畫出多一條腿的人。能確定的只有一點：條件矛盾時，結果不保證符合任何一邊。' },
        { type: 'p', text: '所以看到奇怪的結果，先檢查條件有沒有互相矛盾，不要急著調權重。最常見的原因，是換了姿勢圖，卻忘記改提示詞裡的動作。' },
      ],
    },
    {
      id: 'gen11-strength', title: '控制太強也會出問題',
      blocks: [
        { type: 'p', text: '權重不是愈高愈好。控制圖本身有雜亂的線條時，權重太高會把每一條都照畫；風格也會因此出不來。除了降低權重，很多工具還能設定「控制從第幾步開始、到第幾步結束」。' },
        { type: 'p', text: 'GEN05 看過，雜訊多的前幾步先決定大致的樣子，後面才補細節。所以只在前半段開控制，就能固定構圖，又讓後半段自由畫出材質與筆觸。' },
        { type: 'table', head: ['看到什麼', '先試什麼'], rows: [
          ['姿勢沒有照做', '檢查控制圖有沒有抽對、種類是否相符，再調高權重'],
          ['線條生硬，像描出來的', '降低權重，或讓控制提早結束'],
          ['風格出不來', '降低結構控制，或調高風格的權重'],
          ['臉和顏色都變得像參考圖裡的人', '降低參考圖適配器的權重，改用姿勢圖'],
        ] },
      ],
    },
    {
      id: 'gen11-choose', title: '改提示詞，還是加控制？',
      blocks: [
        { type: 'p', text: '結構控制要準備圖、多花時間，也多一個會出錯的地方。下面的問題可以幫你決定：' },
        { type: 'list', items: ['要求的是「有什麼」：改提示詞。', '要求的是「在哪裡、什麼姿勢、什麼形狀」，而且要準確：用結構控制。', '要求的是「每一張都要同樣的畫風或角色」：用 LoRA。', '手上有一張圖，說不清楚哪裡好，只想要類似的感覺：用參考圖適配器。', '提示詞改了十次，位置還是不對：不要再改第十一次，換方法。'] },
        { type: 'p', text: '以開頭的繪本為例，「固定姿勢、換風格」可以這樣組合：從照片抽出姿勢圖，權重 1；水彩 LoRA，權重從 0.6 開始；提示詞寫角色的特徵與場景，動作也寫成和姿勢圖相同。要換成像素風時，只換 LoRA，其他都不動，姿勢就會保持一致。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen11-q-map', prompt: '要把一張人跳舞的照片換成圓滾滾的熊，保留動作，但不要保留人的身材。該用哪一種控制圖？',
      options: ['邊緣圖', '深度圖', '區塊圖', '姿勢圖'],
      answer: 3, explanation: '姿勢圖只記錄關節的位置。邊緣圖和深度圖都會把人的身材也固定下來。',
    },
    {
      id: 'gen11-q-zero', prompt: 'ControlNet 的控制分支，為什麼要經過一層從 0 開始的卷積？',
      options: ['讓控制圖變小', '剛開始訓練時不影響原本的模型，之後再慢慢學', '讓每次結果都相同', '減少一半的計算量'],
      answer: 1, explanation: '一開始加進去的都是 0，原本的模型照常運作。訓練時再逐漸學會該加什麼。',
    },
    {
      id: 'gen11-q-lora', prompt: '公司要為一個吉祥物做兩百張不同姿勢的圖，長相要一致。最適合負責「長相一致」的是什麼？',
      options: ['為吉祥物訓練一個 LoRA', '深度圖', '把引導強度調到最高', '姿勢圖'],
      answer: 0, explanation: 'LoRA 適合記住某個角色或畫風，可以重複使用。姿勢再另外用姿勢圖控制。',
    },
    {
      id: 'gen11-q-cost', prompt: '走 30 步，同時用一張姿勢圖和一張深度圖。控制分支一共執行幾次？（每一步各執行一次）',
      options: ['2', '30', '60', '900'],
      answer: 2, explanation: '兩條分支，每一步都要執行：2 × 30 ＝ 60。',
    },
    {
      id: 'gen11-q-conflict', prompt: '提示詞寫「躺著睡覺的人」，姿勢圖是站著揮手，結果畫出多一隻手的人。最該先做什麼？',
      options: ['把步數加倍', '讓提示詞的動作和姿勢圖一致', '兩個條件的權重都調到最高', '再加一張邊緣圖'],
      answer: 1, explanation: '兩個條件要求相反的事，結果不保證符合任何一邊。先消除矛盾，再調整權重。',
    },
    {
      id: 'gen11-q-prompt', prompt: '下面哪個要求，改提示詞就夠了，不需要結構控制？',
      options: ['杯子的把手要剛好對齊畫面右邊的標題', '五張海報裡的人要擺同一個姿勢', '把白天改成下雨的夜晚', '房間的家具位置要和平面圖相同'],
      answer: 2, explanation: '天氣和時間是「有什麼」，文字很擅長。其他三項都要求準確的位置或姿勢。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'stages', ...CONTROL_PIPELINE, id: 'gen11-x-stages', title: '多了一條控制分支', views: ['flow', 'cost'], heavy: 2,
        description: '改變控制圖的張數與步數，看哪一站的執行次數跟著變。切到「換設定差多少」，比較每個設定的影響。',
      },
      {
        ...POSE_STYLE, id: 'gen11-x-weights', title: '姿勢圖與風格，各給多少力', views: ['ends', 'weights'], weights: [0, 0.25, 0.5, 0.75, 1, 1.5, 2], start: [1, 1],
        description: '調整兩個權重，看終點移到哪裡。切到「比較權重」，一次看完某個條件的所有權重。',
      },
      {
        ...CONFLICT, id: 'gen11-x-conflict', title: '提示詞說坐，姿勢圖說跑', views: ['ends', 'weights'], weights: [0, 0.5, 1, 2], start: [1, 1],
        description: '兩個條件都管姿勢，要求卻相反。先看兩個都是 1 的結果，再把其中一個改成 0。',
      },
    ],
    exercises: [
      {
        id: 'gen11-m-cost', kind: 'table', title: '練習一：加一張控制圖要多跑幾次',
        statement: '生成 512 × 768 的圖，走 30 步，同時用 2 張控制圖。用課文的管線回答。',
        blanks: [
          { id: 'branch', label: '控制分支一共執行幾次', query: { of: 'stage', explorer: CONTROL_PIPELINE, settings: { width: 512, height: 768, steps: 30, maps: 2 }, stage: 2, what: 'calls' }, answer: 60 },
          { id: 'main', label: '去雜訊網路執行幾次', query: { of: 'stage', explorer: CONTROL_PIPELINE, settings: { width: 512, height: 768, steps: 30, maps: 2 }, stage: 3, what: 'calls' }, answer: 30 },
          { id: 'pre', label: '前處理器執行幾次', query: { of: 'stage', explorer: CONTROL_PIPELINE, settings: { width: 512, height: 768, steps: 30, maps: 2 }, stage: 0, what: 'calls' }, answer: 2 },
        ],
        hints: ['控制分支每一步、每一張控制圖都要執行。', '前處理器只在開始時處理每張控制圖一次。'],
        explanation: '控制分支：30 步 × 2 張 ＝ 60 次。去雜訊網路不管有幾張控制圖，每一步都是一次。前處理器每張圖只做一次，所以是 2 次。圖的大小影響每次處理多少數字，不影響次數。',
        mistakes: [
          { answer: { branch: '30', main: '30', pre: '2' }, why: '兩張控制圖各有一條分支，每一步都要執行兩條。' },
          { answer: { branch: '60', main: '60', pre: '60' }, why: '控制圖的特徵會加進同一個去雜訊網路，不會讓它多跑一次；前處理也不用每一步重做。' },
        ],
      },
      {
        id: 'gen11-m-weights', kind: 'table', title: '練習二：換一批種子，讀出權重的影響',
        statement: '把亂數種子改成 100，讀出 60 次裡的次數。前兩格用「姿勢圖與風格，各給多少力」，LoRA 風格 的權重是 1；第三格用「提示詞說坐，姿勢圖說跑」，兩個權重都是 1。',
        blanks: [
          { id: 'half', label: '姿勢圖的權重 0.5，「跑」', query: { of: 'control-end', explorer: POSE_STYLE, weights: [0.5, 1], seed: 100, trait: 0, value: 2 }, answer: 39 },
          { id: 'style', label: '姿勢圖的權重 0.5，「水彩」', query: { of: 'control-end', explorer: POSE_STYLE, weights: [0.5, 1], seed: 100, trait: 1, value: 0 }, answer: 60 },
          { id: 'middle', label: '互相矛盾時，「站」', query: { of: 'control-end', explorer: CONFLICT, weights: [1, 1], seed: 100, trait: 0, value: 1 }, answer: 60 },
        ],
        hints: ['兩個探索器的種子要分別改成 100。', '表格的列是特徵和值，例如「姿勢：跑」。'],
        explanation: '權重 0.5 時，姿勢圖只有部分作用，39 次是「跑」；風格的條件沒有改，60 次都是「水彩」。兩個條件矛盾時，60 次全部停在沒有人要求的「站」。',
        mistakes: [
          { answer: { half: '46', style: '58', middle: '60' }, why: '前兩格是種子 1 的結果，要把種子改成 100。' },
          { answer: { half: '39', style: '60', middle: '0' }, why: '兩邊的拉力互相抵銷，停在中間的「站」，不是沒有人走到那裡。' },
        ],
      },
      {
        id: 'gen11-m-tools', kind: 'classify', title: '練習三：這個需求該用什麼？',
        statement: '每個需求只能先加一種工具。最適合的是哪一種？',
        categories: ['結構控制（ControlNet）', 'LoRA', '參考圖適配器', '改提示詞就好'],
        items: [
          { id: 'gen11-f-room', text: '房間照片要換成北歐風，但門窗和家具的位置不能動', answer: 0, why: '用深度圖固定空間配置，風格寫在提示詞裡。' },
          { id: 'gen11-f-brand', text: '之後半年的插圖都要用公司自己的畫風，手上有上百張授權過的範例', answer: 1, why: '長期重複使用的畫風，適合訓練一個 LoRA。' },
          { id: 'gen11-f-mood', text: '客戶給了一張照片，說「色調和氣氛像這樣」，只用這一次', answer: 2, why: '只有一張圖，不值得訓練；說不清楚的感覺適合用參考圖。' },
          { id: 'gen11-f-season', text: '同樣的公園，把夏天改成下雪的冬天，構圖可以不同', answer: 3, why: '季節和天氣用文字就說得清楚，而且不要求位置。' },
          { id: 'gen11-f-line', text: '設計師的線稿要上色，線條的位置要保持不變', answer: 0, why: '線稿本身就是邊緣圖。' },
        ],
        hints: ['先分清楚要固定的是位置，還是畫風。', '會重複用很多次，才值得訓練。'],
        explanation: '位置和形狀用結構控制；長期固定的畫風或角色用 LoRA；一次性的「像這張」用參考圖；說得清楚又不要求位置的，改提示詞就好。',
        mistakes: [
          { answer: { 'gen11-f-room': '2', 'gen11-f-brand': '2', 'gen11-f-mood': '2', 'gen11-f-season': '3', 'gen11-f-line': '2' }, why: '參考圖適配器管的是整體感覺，不會固定家具或線條的位置。' },
          { answer: { 'gen11-f-room': '0', 'gen11-f-brand': '1', 'gen11-f-mood': '1', 'gen11-f-season': '0', 'gen11-f-line': '0' }, why: '只用一次、只有一張圖，不必訓練 LoRA；換季節又不要求構圖，也不需要控制圖。' },
        ],
      },
    ],
  },
};
