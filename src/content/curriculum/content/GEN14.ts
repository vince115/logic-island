import type { LessonContent } from '../schema';
import type { StagesExplorer } from '@/lib/ml/assemble';

/**
 * GEN14 語音合成 TTS. A simulation lesson on three stages explorers (GE6, ENG-GEN4), without Python: the classic pipeline
 * of text, mel spectrogram and waveform; a neural audio codec and the language model over its tokens; and how much a
 * streaming system works out before it starts to speak. Only multiplication: the numbers are how many numbers each stage
 * hands on and how often it runs, never seconds. The rates are common ones (80 mel frames a second, 75 codec frames a
 * second, codebooks of 1024 entries), not a particular product's. Every number in the prose is the engine's
 * (tests/gen14-facts.test.ts).
 */
type Pipeline = Pick<StagesExplorer, 'settings' | 'stages'>;
export const MEL_PIPELINE = {
  settings: [
    { id: 'seconds', label: '念多久', unit: '秒', options: [5, 2, 10, 30] },
    { id: 'rate', label: '取樣率', unit: 'Hz', options: [24000, 16000, 48000] },
  ],
  stages: [
    { label: '文字前處理', does: '把數字、符號念成字，再轉成音素', out: [{ name: '音素', size: { of: 'seconds', times: 12 } }] },
    { label: '聲學模型', does: '從音素猜每一格的梅爾頻譜', out: [{ name: '格', size: { of: 'seconds', times: 80 } }, { name: '頻帶', size: 80 }] },
    { label: '聲碼器', does: '把梅爾頻譜變成波形', out: [{ name: '秒', size: { of: 'seconds' } }, { name: '每秒取樣', size: { of: 'rate' } }] },
  ],
} satisfies Pipeline;
export const CODEC_PIPELINE = {
  settings: [
    { id: 'seconds', label: '念多久', unit: '秒', options: [10, 5, 30] },
    { id: 'fps', label: '每秒格數', unit: '格', options: [75, 50, 25] },
    { id: 'layers', label: '碼本層數', unit: '層', options: [8, 2, 4, 16] },
  ],
  stages: [
    { label: '編碼器', does: '把波形壓成每秒幾格的向量', out: [{ name: '秒', size: { of: 'seconds' } }, { name: '格', size: { of: 'fps' } }, { name: '維度', size: 128 }] },
    { label: '量化', does: '每一格用幾層碼本，各選一個編號', out: [{ name: '秒', size: { of: 'seconds' } }, { name: '格', size: { of: 'fps' } }, { name: '層', size: { of: 'layers' } }] },
    { label: '語言模型', does: '一次猜一個 token：1024 個編號各有多少機率', out: [{ name: '編號', size: 1024 }], calls: [{ of: 'seconds' }, { of: 'fps' }, { of: 'layers' }] },
    { label: '解碼器', does: '把 token 還原成 24 kHz 的波形', out: [{ name: '秒', size: { of: 'seconds' } }, { name: '每秒取樣', size: 24000 }] },
  ],
} satisfies Pipeline;
export const STREAM_PIPELINE = {
  settings: [
    { id: 'seconds', label: '整句念多久', unit: '秒', options: [10, 3, 30] },
    { id: 'chunk', label: '每段幾格', unit: '格', options: [20, 10, 40, 80] },
  ],
  stages: [
    { label: '文字前處理', does: '整句一次處理完', out: [{ name: '音素', size: { of: 'seconds', times: 12 } }] },
    { label: '第一段的聲學模型', does: '只算第一段的梅爾頻譜', out: [{ name: '格', size: { of: 'chunk' } }, { name: '頻帶', size: 80 }] },
    { label: '第一段的聲碼器', does: '把第一段變成波形，馬上開始播', out: [{ name: '格', size: { of: 'chunk' } }, { name: '每格取樣', size: 300 }] },
  ],
} satisfies Pipeline;

export const GEN14: LessonContent = {
  lessonId: 'GEN14',
  motivation: '你要替一個訂位系統加上語音回覆。第一版念出來的是：「您的訂位是三斜線十五，金額錢字號二十。」第二版念對了，卻要等兩秒才開口，客人以為電話斷了。第三版很快，但老闆想把聲音換成自己的，問你能不能拿他上台演講的錄音來做。這三個問題分別落在 TTS 管線的三個地方：文字怎麼念、聲音怎麼做出來、做出來的聲音是誰的。',
  sections: [
    {
      id: 'gen14-pipeline', title: '一句話怎麼變成聲音',
      blocks: [
        { type: 'p', text: '文字轉語音（text-to-speech，TTS）傳統上分成三站。每一站只做一件事，交給下一站的東西也很清楚：' },
        { type: 'list', items: ['文字前處理：把「3/15」「$20」這類寫法變成念得出來的字，再把字轉成音素（念法的最小單位，例如注音或國際音標）。', '聲學模型：從音素猜出每一小段時間裡，各個頻率有多大聲，也就是梅爾頻譜。它也決定每個音念多長、音調怎麼起伏。', '聲碼器（vocoder）：把梅爾頻譜變成真正的波形，也就是喇叭要播的一串數字。'] },
        { type: 'p', text: '下面是一句 5 秒的話在每一站變成幾個數字。數字依常見的設定乘出來：每秒大約 12 個音素、梅爾頻譜每秒 80 格、每格 80 個頻帶：' },
        { type: 'example', id: 'gen14-x-mel' },
        { type: 'table', head: ['一句 5 秒的話', '交出幾個數字'], rows: [['文字前處理（音素）', '60'], ['聲學模型（梅爾頻譜）', '32,000'], ['聲碼器（24,000 Hz 的波形）', '120,000']] },
        { type: 'p', text: '最後一站的數字最多。如果聲學模型直接輸出 24,000 Hz 的波形，每次要處理的數字是梅爾頻譜的 3.75 倍；取樣率改成 48,000 Hz 就是 7.5 倍。先做梅爾頻譜，讓聲學模型專心決定「念什麼、怎麼念」，再交給聲碼器補上細節，是這種分工的主要原因。' },
      ],
    },
    {
      id: 'gen14-text', title: '先把字念對：文字正規化',
      blocks: [
        { type: 'p', text: '模型只學過念「字」，沒學過念「符號」。文字正規化（text normalization）把數字、日期、金額、縮寫改寫成要念出來的字。難的是同一個寫法有好幾種念法，要看上下文：' },
        { type: 'table', head: ['寫法', '可能的念法', '要看什麼決定'], rows: [
          ['3/15', '三月十五日、十五分之三', '前後是不是日期'],
          ['2026', '二零二六（年份）、兩千零二十六（數量）', '後面有沒有「年」、是不是金額'],
          ['3:2', '三比二（比分）、三點零二分（時間）', '是不是在講比賽'],
          ['$20、NT$20', '二十美元、新台幣二十元', '貨幣符號'],
          ['銀行、行走', '「行」念 háng 或 xíng', '整個詞（多音字）'],
          ['重新、重量', '「重」念 chóng 或 zhòng', '整個詞（多音字）'],
        ] },
        { type: 'p', text: '把字轉成音素叫 G2P（grapheme-to-phoneme）。中文的多音字、英文的不規則拼字，都要在這一步決定。許多新的系統把正規化交給模型自己學，但數字、地址、專有名詞仍然最常念錯。上線前要準備一份「一定要念對」的清單，例如產品名、地名和電話號碼，逐一試聽。' },
        { type: 'callout', tone: 'tip', title: '念錯時，先改文字', text: '發現念錯，最快的修法通常是在送進 TTS 之前把文字改寫好，例如「3/15」改成「3 月 15 日」。很多系統也支援 SSML 這類標記，可以指定一段文字當日期念，或直接指定念法。' },
      ],
    },
    {
      id: 'gen14-mel', title: '梅爾頻譜與聲碼器',
      blocks: [
        { type: 'p', text: '聲音是空氣壓力隨時間的變化。24,000 Hz 的取樣率表示每秒記錄 24,000 個數字。直接看這串數字很難看出念了什麼，所以先把聲音切成很短的格（例如每格 12.5 毫秒，每秒 80 格），算出每一格裡各個頻率有多大聲，就是頻譜。' },
        { type: 'p', text: '梅爾頻譜（mel spectrogram）再依人耳的感覺重新分組：低頻分得細，高頻分得粗，常見的是 80 個頻帶。它保留了「念什麼、音調、音色」，丟掉了人耳不太在意的細節，例如每個頻率的相位。' },
        { type: 'p', text: '聲碼器的工作就是把丟掉的細節補回來。早期用固定的公式，聲音聽起來像機器；現在多用神經網路，例如用 GEN04 的對抗訓練來學的聲碼器。聲碼器做得不好時，常聽到沙沙聲、金屬聲或嗡嗡聲；聲學模型做得不好時，則是念錯、停頓奇怪或音調平板。分清楚是哪一站的問題，才知道要換哪一個模型。' },
      ],
    },
    {
      id: 'gen14-codec', title: '把聲音變成 token',
      blocks: [
        { type: 'p', text: '另一條路是把聲音變成 token，再用 GEN02 的自回歸方法一次生成一個。這要靠神經音訊編解碼器（neural audio codec）：編碼器把波形壓成每秒幾十格的向量，再把每一格量化成幾個編號；解碼器則把編號還原成波形。' },
        { type: 'p', text: '量化通常分好幾層（殘差向量量化，RVQ）。第一層從 1024 個代表向量裡選最接近的一個，第二層再替「還差多少」選一個，依此類推。層數愈多，還原得愈像，token 也愈多：' },
        { type: 'example', id: 'gen14-x-codec' },
        { type: 'table', head: ['每秒 75 格', '每秒幾個 token', '每秒幾個位元'], rows: [['2 層', '150', '1,500'], ['4 層', '300', '3,000'], ['8 層', '600', '6,000'], ['16 層', '1,200', '12,000']] },
        { type: 'p', text: '每個 token 是 1024 選 1，等於 10 個位元。8 層每秒是 6,000 個位元，也就是 6 kbps；同樣 24,000 Hz、每個取樣 16 位元的原始波形，每秒是 384,000 個位元，大了 64 倍。' },
        { type: 'p', text: '代價在語言模型那一站：一次猜一個 token，10 秒、每秒 75 格、8 層就要猜 6,000 次。所以實際的系統會讓同一格的各層一起猜，或把每秒的格數降低，例如每秒 12.5 格。這種做法的好處是能直接沿用語言模型的技術：給幾秒鐘的聲音當開頭，模型就會用同樣的聲音接下去，這也是下一節「語音複製」變得容易的原因。' },
      ],
    },
    {
      id: 'gen14-stream', title: '串流：先開口，再念完',
      blocks: [
        { type: 'p', text: '對話式的語音助理，最在意的是第一個聲音多快出來。如果整句的梅爾頻譜都算完才開始播，句子愈長，等得愈久。串流合成（streaming TTS）把句子切成小段，第一段一算好就開始播，後面邊播邊算：' },
        { type: 'example', id: 'gen14-x-stream' },
        { type: 'table', head: ['開始出聲前，聲學模型要先算多少（10 秒的句子）', '梅爾頻譜的數字', '整句算完才播是它的幾倍'], rows: [['每段 10 格（0.125 秒）', '800', '80'], ['每段 20 格（0.25 秒）', '1,600', '40'], ['每段 40 格（0.5 秒）', '3,200', '20'], ['每段 80 格（1 秒）', '6,400', '10']] },
        { type: 'p', text: '切到「換設定差多少」可以看到：串流時，整句從 10 秒改成 30 秒，開口前要算的量完全不變；只有每段的長度會改變它。這就是串流的好處。' },
        { type: 'p', text: '代價是品質。一段愈短，模型看到的後文愈少：句子最後是問號還是句號、重音落在哪個詞，都會影響前面的音調。段落太短，語調容易平板，段與段的接縫也可能聽得出來。常見的折衷是第一段短一點，讓聲音快點出來，後面的段落再加長；或讓模型先看到整句文字，只把聲音分段輸出。' },
        { type: 'callout', tone: 'note', title: '延遲不只在 TTS', text: '語音助理的等待時間還包括語音辨識、語言模型想答案和網路傳輸。語言模型一邊產生文字，TTS 就一邊念，等待才會真的變短。' },
      ],
    },
    {
      id: 'gen14-clone', title: '語音複製：同意與濫用',
      blocks: [
        { type: 'p', text: '現在只要幾秒到幾分鐘的錄音，就能做出聽起來很像某個人的聲音，叫語音複製（voice cloning）。它可以幫失去說話能力的人保留自己的聲音，也可以讓詐騙電話冒充家人、主管或名人。技術上做得到，不代表可以做。' },
        { type: 'table', head: ['使用前先確認', '為什麼'], rows: [
          ['本人明確同意，且同意的範圍寫清楚（用在哪裡、多久、能不能改內容）', '公開的演講錄音或影片，不等於同意被複製聲音'],
          ['合約談好報酬與撤回的方式', '配音員的聲音是他的工作與收入'],
          ['發布時標示是合成的聲音', '聽的人有權知道不是本人在說話'],
          ['保存同意的紀錄，限制誰能用這個聲音', '聲音模型外流，就可能被拿去冒充'],
          ['確認當地法規與平台規定', '各地對肖像、聲音與深偽的規定不同，而且還在改變'],
        ] },
        { type: 'p', text: '開頭老闆的要求，答案是可以做，但要他本人同意，用他專門錄的、內容固定的錄音，並在客服一開始說明這是合成的聲音。拿演講錄音直接複製，即使是本人的聲音，也會讓授權的範圍說不清楚。' },
        { type: 'callout', tone: 'warning', title: '接到「熟人」的語音要求匯款', text: '聲音已經不能證明對方是誰。家人或主管用電話、語音訊息要求匯款或給密碼時，要用自己原本就知道的號碼回撥確認，或事先約好只有彼此知道的暗號。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen14-q-norm', prompt: 'TTS 把「會議改到 3/15」念成「三斜線十五」。問題出在哪一站？',
      options: ['聲碼器', '文字前處理', '聲學模型的音調', '取樣率太低'],
      answer: 1, explanation: '「3/15」沒有先改寫成要念的字，模型就照符號念。文字正規化要依上下文判斷它是日期。',
    },
    {
      id: 'gen14-q-mel', prompt: '為什麼傳統的 TTS 先做梅爾頻譜，而不是直接做波形？',
      options: ['梅爾頻譜的數字少得多，聲學模型可以專心決定念法與音調', '梅爾頻譜可以直接播放', '波形不能用神經網路產生', '梅爾頻譜保留了所有相位資訊'],
      answer: 0, explanation: '5 秒的話，梅爾頻譜是 32,000 個數字，24,000 Hz 的波形是 120,000 個。細節交給聲碼器補。',
    },
    {
      id: 'gen14-q-buzz', prompt: '合成的聲音念的字和語調都對，但一直有金屬般的嗡嗡聲。最可能要換哪一個？',
      options: ['文字前處理', '聲學模型', '聲碼器', '提示詞'],
      answer: 2, explanation: '念法和語調是聲學模型決定的，都沒問題；把頻譜還原成波形時的雜音，是聲碼器的問題。',
    },
    {
      id: 'gen14-q-bits', prompt: '一個編解碼器每秒 50 格、每格 4 層、每層 1024 個編號。每秒是幾個位元？',
      options: ['200', '2,000', '4,096', '204,800'],
      answer: 1, explanation: '每秒 50 × 4 ＝ 200 個 token，每個 token 是 1024 選 1，等於 10 個位元，200 × 10 ＝ 2,000。',
    },
    {
      id: 'gen14-q-stream', prompt: '串流 TTS 把每段從 20 格改成 10 格。最可能發生什麼？',
      options: ['第一個聲音更慢出來', '整句念得比較快', '聲音的取樣率變低', '第一個聲音更快出來，但語調可能更平板'],
      answer: 3, explanation: '開口前要算的量減半，所以更快；但每段看到的後文更少，句尾的語氣和重音更難照顧到。',
    },
    {
      id: 'gen14-q-consent', prompt: '某位網紅的影片在網路上公開，有人想用影片的聲音做一個會說任何話的聲音模型賣給別人。下面哪個說法正確？',
      options: ['影片是公開的，所以可以', '只要標示是合成的就可以', '要先取得本人明確的同意，公開不等於同意', '只要不賺錢就可以'],
      answer: 2, explanation: '公開的錄音只是讓人看，不包括拿去複製聲音。沒有本人同意，標示或不收錢都不能補救。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'stages', ...MEL_PIPELINE, id: 'gen14-x-mel', title: '一句話走過三站', views: ['flow', 'cost'], heavy: 1,
        versus: { label: '如果聲學模型直接輸出波形', out: [{ name: '秒', size: { of: 'seconds' } }, { name: '每秒取樣', size: { of: 'rate' } }] },
        description: '換念多久與取樣率，看每一站交出幾個數字。比較梅爾頻譜和波形差多少。',
      },
      {
        type: 'stages', ...CODEC_PIPELINE, id: 'gen14-x-codec', title: '聲音變成幾個 token', views: ['flow', 'cost'], heavy: 2,
        description: '換長度、每秒格數與碼本層數，看量化交出幾個 token，語言模型要猜幾次。',
      },
      {
        type: 'stages', ...STREAM_PIPELINE, id: 'gen14-x-stream', title: '開口之前要算多少', views: ['flow', 'cost'], heavy: 1,
        versus: { label: '如果整句的梅爾頻譜都算完才開始播', out: [{ name: '格', size: { of: 'seconds', times: 80 } }, { name: '頻帶', size: 80 }] },
        description: '換整句的長度與每段的格數，看開始出聲前要先算多少。再切到「換設定差多少」，看哪個設定會改變它。',
      },
    ],
    exercises: [
      {
        id: 'gen14-m-mel', kind: 'table', title: '練習一：一句 10 秒的話',
        statement: '在「一句話走過三站」把念多久改成 10 秒，取樣率改成 16,000 Hz。讀出各站交出幾個數字。',
        blanks: [
          { id: 'phones', label: '文字前處理（音素）', query: { of: 'stage', explorer: MEL_PIPELINE, settings: { seconds: 10, rate: 16000 }, stage: 0, what: 'numbers' }, answer: 120 },
          { id: 'mel', label: '聲學模型（梅爾頻譜）', query: { of: 'stage', explorer: MEL_PIPELINE, settings: { seconds: 10, rate: 16000 }, stage: 1, what: 'numbers' }, answer: 64000 },
          { id: 'wave', label: '聲碼器（波形）', query: { of: 'stage', explorer: MEL_PIPELINE, settings: { seconds: 10, rate: 16000 }, stage: 2, what: 'numbers' }, answer: 160000 },
        ],
        hints: ['兩個設定都要改。', '梅爾頻譜是 秒 × 80 格 × 80 個頻帶。'],
        explanation: '10 秒是 120 個音素、800 × 80 ＝ 64,000 個梅爾頻譜的數字、10 × 16,000 ＝ 160,000 個取樣。取樣率只影響最後一站。',
        mistakes: [
          { answer: { phones: '120', mel: '64000', wave: '240000' }, why: '這是 24,000 Hz 的波形。取樣率要改成 16,000 Hz。' },
          { answer: { phones: '60', mel: '32000', wave: '80000' }, why: '這是 5 秒的結果，念多久要改成 10 秒。' },
        ],
      },
      {
        id: 'gen14-m-codec', kind: 'table', title: '練習二：語言模型要猜幾次',
        statement: '在「聲音變成幾個 token」念多久維持 10 秒，一次只改一個設定。讀出「語言模型」執行幾次。',
        blanks: [
          { id: 'two', label: '碼本層數改成 2 層', query: { of: 'stage', explorer: CODEC_PIPELINE, settings: { seconds: 10, fps: 75, layers: 2 }, stage: 2, what: 'calls' }, answer: 1500 },
          { id: 'sixteen', label: '碼本層數改成 16 層', query: { of: 'stage', explorer: CODEC_PIPELINE, settings: { seconds: 10, fps: 75, layers: 16 }, stage: 2, what: 'calls' }, answer: 12000 },
          { id: 'slow', label: '每秒格數改成 25 格（8 層）', query: { of: 'stage', explorer: CODEC_PIPELINE, settings: { seconds: 10, fps: 25, layers: 8 }, stage: 2, what: 'calls' }, answer: 2000 },
        ],
        hints: ['執行次數 ＝ 秒 × 每秒格數 × 層數。', '每次只改一個設定，其他維持 10 秒、每秒 75 格、8 層。'],
        explanation: '10 × 75 × 2 ＝ 1,500；10 × 75 × 16 ＝ 12,000；10 × 25 × 8 ＝ 2,000。層數多，聲音還原得好，但要猜的次數也跟著變多；降低每秒格數是另一個省法。',
        mistakes: [
          { answer: { two: '1536000', sixteen: '12288000', slow: '2048000' }, why: '這是一共處理的數字（再乘上 1024 個編號）。題目問的是執行幾次。' },
          { answer: { two: '150', sixteen: '1200', slow: '200' }, why: '這是每秒的 token 數，還要乘上 10 秒。' },
        ],
      },
      {
        id: 'gen14-m-clone', kind: 'classify', title: '練習三：這個聲音可以用嗎',
        statement: '把每個情境放進最合適的一類。',
        categories: ['不需要別人同意', '要先取得本人同意', '不應該做'],
        items: [
          { id: 'gen14-f-self', text: '用自己錄的聲音，替自己的課程影片做旁白', answer: 0, why: '聲音是自己的，用途也是自己決定的。發布時仍然可以說明是合成的。' },
          { id: 'gen14-f-actor', text: '遊戲公司想用一位配音員以前的錄音，生成新的台詞', answer: 1, why: '新的台詞不在原本的合約裡。要另外取得同意，談好範圍與報酬。' },
          { id: 'gen14-f-scam', text: '複製某人家人的聲音，打電話說急需用錢', answer: 2, why: '這是詐騙，不管技術多簡單都不能做。' },
          { id: 'gen14-f-patient', text: '幫一位即將因病失去說話能力的人，用他的舊錄音做出他的聲音', answer: 1, why: '這是語音複製很好的用途，但要由他本人決定要不要做、用在哪裡。' },
          { id: 'gen14-f-prank', text: '把同學的聲音複製後，做成他罵老師的語音傳到群組', answer: 2, why: '大家會以為他真的說過這些話，傷害他的名譽。' },
        ],
        hints: ['先問：這是誰的聲音？', '再問：說的內容，本人知道並同意嗎？'],
        explanation: '自己的聲音自己決定；別人的聲音要本人同意，並寫清楚範圍；冒充別人或讓人誤以為是本人說的，就不應該做。',
        mistakes: [
          { answer: { 'gen14-f-self': '0', 'gen14-f-actor': '0', 'gen14-f-scam': '2', 'gen14-f-patient': '1', 'gen14-f-prank': '2' }, why: '公司有以前的錄音，不代表可以生成新的台詞。新的用途要另外取得同意。' },
          { answer: { 'gen14-f-self': '0', 'gen14-f-actor': '1', 'gen14-f-scam': '2', 'gen14-f-patient': '1', 'gen14-f-prank': '1' }, why: '這段語音會讓大家以為同學真的罵了老師。它的目的就是誤導別人，不是取得同意就能解決的事。' },
        ],
      },
    ],
  },
};
