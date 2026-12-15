import type { LessonContent } from '../schema';
import type { StagesExplorer } from '@/lib/ml/assemble';
import type { Clip, VideoExplorer } from '@/lib/ml/video';

/**
 * GEN13 影片生成. A simulation lesson on the video explorer (ENG-GEN5) and a stages explorer for the cost, without Python.
 * The clips are a lit lamp moving on 4×4 lamps, and three pictures that do not move. A way of making a clip says how many
 * frames before it each frame is made with; frames made from frames before them use the exact chance of the rest given
 * them. What the prose says holds for five blocks of 60 seeds (GEN2_GENERATIVE_ENGINES.md §8). Every number in the prose
 * is the engine's (tests/gen13-facts.test.ts).
 */
const dot = (r: number, c: number) => Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => i === r && j === c ? '9' : '0').join('')).join('/');
/** Right along row 2, down column 2, left along row 3: down crosses the other two. */
export const MOVES: Clip[] = [
  { label: '往右', frames: [0, 1, 2, 3].map(t => dot(1, t)) },
  { label: '往下', frames: [0, 1, 2, 3].map(t => dot(t, 1)) },
  { label: '往左', frames: [3, 2, 1, 0].map(t => dot(2, t)) },
];
const still = (label: string, art: string): Clip => ({ label, frames: [art, art, art, art] });
export const STILL: Clip[] = [still('方框', '9999/9009/9009/9999'), still('叉', '9009/0990/0990/9009'), still('十字', '0990/9999/9999/0990')];
export const CLIPS = { spread: 0.3, schedule: 'cosine', levels: 100, steps: 20 } as const;
export const WAYS = [{ label: '每一格分開', look: 0 }, { label: '看前一格', look: 1 }, { label: '看前兩格', look: 2 }, { label: '整段一起', look: 3 }];

const tokens = [{ name: '秒', size: { of: 'seconds' } }, { name: '時間', size: { of: 'fps', by: 4 } }, { name: '寬', size: { of: 'width', by: 16 } }, { name: '高', size: { of: 'height', by: 16 } }];
export const VIDEO_PIPELINE = {
  settings: [
    { id: 'seconds', label: '長度', unit: '秒', options: [5, 2, 10] },
    { id: 'fps', label: '每秒格數', unit: '格', options: [16, 8, 24] },
    { id: 'width', label: '寬', unit: '像素', options: [832, 480, 1280] },
    { id: 'height', label: '高', unit: '像素', options: [480, 720] },
  ],
  stages: [
    { label: '文字編碼器', does: '把提示詞變成一串向量', out: [{ name: '詞元', size: 512 }, { name: '維度', size: 4096 }] },
    { label: '去雜訊網路', does: '時間壓 4 倍、畫面每邊壓 16 倍，切成 token，猜雜訊', out: tokens, calls: [50] },
    { label: '注意力', does: '每一步，每個 token 都看一遍全部的 token', out: tokens, calls: [50, ...tokens.map(t => t.size)] },
    { label: 'VAE 解碼器', does: '把潛在表示還原成每一格畫面', out: [{ name: '秒', size: { of: 'seconds' } }, { name: '格', size: { of: 'fps' } }, { name: '寬', size: { of: 'width' } }, { name: '高', size: { of: 'height' } }, { name: '顏色', size: 3 }] },
  ],
} satisfies Pick<StagesExplorer, 'settings' | 'stages'>;
const clips = { type: 'video', ...CLIPS, seed: 1 } satisfies Partial<VideoExplorer>;

export const GEN13: LessonContent = {
  lessonId: 'GEN13',
  motivation: '一段五秒的生成影片：第一格很漂亮，一個人走過街角。播放之後問題就出來了：背景的招牌每一格都不太一樣，人物的臉慢慢變成另一個人，走到一半手指多了一根。每一格單獨看都沒問題，放在一起才出錯。影片生成難在時間：每一格不只要像，還要和前後的格子接得起來。',
  sections: [
    {
      id: 'gen13-frames', title: '影片是很多張圖，但不能一張一張畫',
      blocks: [
        { type: 'p', text: '一秒的影片通常有 16 到 30 格畫面。最直接的想法是：用 GEN09 的方法，一格一格各自生成。問題是每一格都從自己的雜訊開始，模型每次都重新決定細節。就算提示詞一樣，相鄰兩格也會有差異，播放起來就是閃爍（flicker）。' },
        { type: 'p', text: '下面的範例是三個不動的鏡頭：方框、叉、十字，每段 4 格都一樣。先試「每一格分開」，再試「看前一格」：' },
        { type: 'example', id: 'gen13-x-still' },
        { type: 'table', head: ['不動的鏡頭（種子 1 起，各 60 段）', '整段都沒有換圖', '平均跳格幾次（最多 3 次）'], rows: [['每一格分開', '1', '2.17'], ['看前一格', '60', '0']] },
        { type: 'p', text: '每一格分開時，60 段裡只有 1 段四格都是同一張圖，其他的平均要換 2 次以上。只要每一格先看前一格，就完全不會換。時間一致性（temporal consistency）不會自己出現，要讓模型在生成每一格時看到其他格。' },
      ],
    },
    {
      id: 'gen13-together', title: '一起生成：時空潛在表示',
      blocks: [
        { type: 'p', text: '現在的影片模型大多把整段影片當成一個東西一起生成。和 GEN09 一樣，先壓進潛在空間，只是這次連時間也壓：常見的做法是每 4 格壓成 1 格，畫面每邊壓 8 倍。壓完之後，再把潛在表示切成小方塊，每個方塊涵蓋幾格時間和一小塊畫面，叫時空 patch，一個 patch 就是一個 token。' },
        { type: 'p', text: '去雜訊網路多半改用 Transformer，叫 Diffusion Transformer（DiT）。所有 token 一起進去，注意力讓每個 token 都能看到同一格的其他位置，也能看到前後格的同一個位置。人物的臉在第 1 格長什麼樣子，第 40 格的 token 看得到，所以能維持同一張臉。' },
        { type: 'p', text: '下面的範例把「影格接成一列數字」做到最簡單：4×4 的燈，一盞亮燈往右、往下或往左走 4 格。「整段一起」把 4 格的 64 個數字當成一列，用 GEN05 的擴散一次生成；其他做法每一格只看前面幾格：' },
        { type: 'example', id: 'gen13-x-moves' },
        { type: 'table', head: ['做法（種子 1 起，各 60 段）', '整段和某段範例一樣', '平均跳格幾次'], rows: [['每一格分開', '0', '2.65'], ['看前一格', '16', '0'], ['看前兩格', '60', '0'], ['整段一起', '60', '0']] },
        { type: 'p', text: '跳格是指從一格到下一格的移動，沒有任何一段範例這樣走過，例如亮燈從左上角瞬間跳到右下角。每一格分開時，3 次移動平均有 2.65 次是跳格。看前面的格子之後就不會跳格了，但「看前一格」只有 16 段是完整的範例。下一節說明原因。' },
      ],
    },
    {
      id: 'gen13-crossing', title: '每一步都合理，整段卻錯了',
      blocks: [
        { type: 'p', text: '切到「做出一段」，選「看前一格」，換幾個種子。常會看到亮燈先往右走，到第 2 列第 2 格時改成往下。這一格同時出現在「往右」和「往下」兩段範例裡。只看前一格，模型不知道它是從哪個方向來的，兩種走法都合理，只能隨機選一個。' },
        { type: 'p', text: '「看前兩格」就知道方向了，60 段全部正確。在這組範例裡，兩格就夠了；真實的影片裡，要記得的事情多得多：一個人轉過身之前的臉、一個杯子被放在哪裡、鏡頭已經往左移了多少。能回頭看的範圍太短，就會出現形變：每一格都像樣，人卻慢慢變成另一個人。' },
        { type: 'p', text: '五組種子（1、100、200、300、400）都一樣：看前一格不會跳格，但只有 16 到 26 段完整；看前兩格每次都是 60 段。' },
        { type: 'callout', tone: 'note', title: '長影片為什麼常分段生成', text: '一次生成的長度受記憶體與計算量限制，所以長影片常先生成一段，再以最後幾格為條件生成下一段。這就是「只看前面幾格」，同樣會忘記更早的事，而且每段的小誤差會一路累積，叫漂移（drift）。分段時保留幾格重疊，並把重要的人物或物件當成條件一直給，可以減輕。' },
      ],
    },
    {
      id: 'gen13-modes', title: '從文字、從圖、從影片',
      blocks: [
        { type: 'p', text: '影片生成依起點分成三種流程：' },
        { type: 'table', head: ['流程', '給模型什麼', '模型負責什麼', '常見的用途'], rows: [
          ['文字生成影片（text-to-video）', '一段描述', '畫面和動作全部自己決定', '概念片、分鏡草稿'],
          ['圖像生成影片（image-to-video）', '第一格的圖，加上描述動作的文字', '第一格之後的動作', '讓一張插畫或產品照動起來'],
          ['影片編輯（video-to-video）', '一段原影片，加上要改什麼', '保留動作，改變風格或內容', '換風格、換背景、換天氣'],
        ] },
        { type: 'p', text: '圖像生成影片在範例裡就是「第一格」的選項：選一個起點給定，其他格由模型生成。給定「往右」的起點之後：' },
        { type: 'table', head: ['做法（第一格給定，種子 1 起）', '整段和某段範例一樣', '平均跳格幾次'], rows: [['每一格分開', '0', '2.67'], ['看前一格', '29', '0'], ['看前兩格', '60', '0'], ['整段一起', '60', '0']] },
        { type: 'p', text: '每一段都從這個起點開始，但「看前一格」還是只有 29 段完整：走到交叉的那一格，一樣會轉彎。給定起點能固定人物、構圖與風格，是實務上最常用的控制方式；但第一格只決定開頭，後面的動作仍然要靠模型能回頭看多遠。' },
        { type: 'p', text: '影片編輯和 GEN12 的 img2img 是同一個想法：把原影片加噪到某一級，再走回來。強度低，動作和構圖留下來；強度高，改得多，原來的動作也可能跟著消失。很多工具也會先從原影片抽出姿勢或深度，用 GEN11 的結構控制固定動作。' },
      ],
    },
    {
      id: 'gen13-cost', title: '長度與解析度的代價',
      blocks: [
        { type: 'p', text: '一起生成的代價是計算量。token 的數量和長度、每秒格數、寬、高都成正比；注意力要讓每個 token 看一遍全部的 token，所以計算量和 token 數的平方成正比。下面的數字用常見的壓縮比例乘出來，不是量到的時間：' },
        { type: 'example', id: 'gen13-x-cost' },
        { type: 'table', head: ['只改一個設定（其他是 5 秒、每秒 16 格、832×480）', 'token 數', '注意力一共處理的數字是原來的幾倍'], rows: [['不改', '31,200', '1'], ['長度 10 秒', '62,400', '4'], ['長度 2 秒', '12,480', '0.16'], ['每秒 24 格', '46,800', '2.25'], ['寬 1280', '48,000', '2.37']] },
        { type: 'p', text: '長度加倍，token 加倍，注意力卻變成 4 倍。這就是影片很難一次生成很長的原因。常見的省法：' },
        { type: 'list', items: ['只讓每個 token 看同一時間的 token，或只看同一個位置的其他時間，兩種輪流做（分解的注意力）。範例在「一站一站看」的最後一句算了前一半：5 秒的影片有 20 個時間位置，每個 token 要看的只剩 1/20。', '先用較低的解析度和較少的格數生成，再放大，並在格子之間補出中間的格子。', '分段生成再接起來，接受上一節說的漂移風險。'] },
      ],
    },
    {
      id: 'gen13-check', title: '檢查一段生成的影片',
      blocks: [
        { type: 'p', text: '單看一格看不出時間的問題。要播放、要倒著播、要一格一格比對。常見的缺陷和可能的原因：' },
        { type: 'table', head: ['看到什麼', '可能的原因', '可以試什麼'], rows: [
          ['背景或細節每格都在跳', '各格之間沒有互相參考，或參考的範圍太小', '用一起生成的模型；降低後處理的銳化'],
          ['人物慢慢變成另一個人', '能回頭看的範圍太短，或分段生成時漂移', '給定第一格或參考圖；縮短每段長度、加重疊'],
          ['手指、四肢在動作中變形', '動作快、遮擋多，模型沒看過足夠的例子', '放慢動作、減少遮擋，或用姿勢控制'],
          ['物體突然出現或消失', '被擋住之後，模型忘了它在那裡', '縮短片段，或在提示詞與參考圖中一直提到它'],
          ['違反物理：水往上流、影子方向亂變', '模型只學會看起來像，沒有學到物理規則', '換鏡頭設計避開，或生成多段挑選'],
          ['畫面幾乎不動，或來回重複', '提示詞沒描述動作，或引導太強', '寫清楚動作與鏡頭運動，降低引導強度'],
        ] },
        { type: 'p', text: '開頭那段影片的三個問題，就是這張表的前三列：招牌閃爍、臉換人、手指變形。處理順序是先確定第一格（用一張滿意的圖做圖像生成影片），再把影片縮短、動作寫清楚，最後才考慮換模型。' },
        { type: 'callout', tone: 'warning', title: '生成的影片要標示', text: '逼真的生成影片可能被當成真實紀錄。發布時清楚標示是生成的，不要用來冒充真人說話或做事，也不要生成別人不同意的影像。許多平台與法規已經要求標示。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen13-q-flicker', prompt: '用文字生成圖片的模型，同一個提示詞一格一格生成 48 格，接成影片。播放時最可能看到什麼？',
      options: ['畫面很穩定', '畫面完全不動', '細節每一格都不同，看起來在閃', '只有顏色會變'],
      answer: 2, explanation: '每一格都從自己的雜訊開始，細節各自決定，相鄰兩格不會一致，所以會閃。',
    },
    {
      id: 'gen13-q-dit', prompt: 'Diffusion Transformer 生成影片時，為什麼能讓第 40 格的臉和第 1 格一樣？',
      options: ['它只生成第 1 格，再複製', '它每一格用同一個種子', '它不使用雜訊', '注意力讓不同時間的 token 互相看得到'],
      answer: 3, explanation: '整段的時空 token 一起進入注意力，第 40 格的 token 看得到第 1 格同一個人的樣子，才能維持一致。',
    },
    {
      id: 'gen13-q-cost', prompt: '其他設定不變，影片長度從 4 秒變成 8 秒，注意力的計算量大約變成幾倍？',
      options: ['2 倍', '4 倍', '8 倍', '不變'],
      answer: 1, explanation: 'token 數和長度成正比，變成 2 倍；注意力和 token 數的平方成正比，2 × 2 ＝ 4 倍。',
    },
    {
      id: 'gen13-q-i2v', prompt: '要讓一張產品照裡的杯子冒出熱氣，杯子的樣子不能變。最適合哪種流程？',
      options: ['圖像生成影片，第一格用產品照', '文字生成影片', '把產品照當成負面提示', '一格一格用 img2img'],
      answer: 0, explanation: '產品照當第一格，杯子的樣子就固定了，模型只需要生成之後的動作。',
    },
    {
      id: 'gen13-q-crossing', prompt: '範例裡「看前一格」不會跳格，卻常常不是完整的範例。原因是什麼？',
      options: ['擴散的步數太少', '種子不夠多', '有些格子同時出現在兩段範例裡，只看一格分不出方向', '注意力壞掉了'],
      answer: 2, explanation: '在交叉的那一格，往右和往下都是合理的下一步。只看一格不知道從哪裡來，只能隨機選，整段就可能轉彎。',
    },
    {
      id: 'gen13-q-label', prompt: '用影片模型生成一段某位政治人物的演講，畫面很逼真。下面哪個做法最負責任？',
      options: ['只要畫質夠好就可以發布', '不發布，或清楚標示是生成的，且不冒充本人', '加上背景音樂就不算冒充', '只分享給朋友就不用標示'],
      answer: 1, explanation: '逼真的生成影片可能被當成真實紀錄。冒充真人說話會誤導別人，也可能違法；至少要清楚標示，最好不要做。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        ...clips, id: 'gen13-x-still', title: '一個不動的鏡頭，也會閃', views: ['frames', 'counts'], clips: STILL, ways: WAYS.slice(0, 2), firsts: [],
        description: '三段不動的畫面。換做法和種子，看四格是不是同一張圖；再切到「比較做法」數 60 段。',
      },
      {
        ...clips, id: 'gen13-x-moves', title: '一盞燈往哪裡走', views: ['frames', 'counts'], clips: MOVES, ways: WAYS, firsts: [0, 4],
        description: '亮燈往右、往下或往左走 4 格。換做法、種子和第一格，看做出來的是不是一段完整的範例。',
      },
      {
        type: 'stages', ...VIDEO_PIPELINE, id: 'gen13-x-cost', title: '影片越長，注意力越貴', views: ['flow', 'cost'], heavy: 2,
        versus: { label: '如果每個 token 只和同一時間的 token 比', out: [{ name: '寬', size: { of: 'width', by: 16 } }, { name: '高', size: { of: 'height', by: 16 } }] },
        description: '換長度、每秒格數與解析度，看每一站處理幾個數字。再切到「換設定差多少」，看哪個設定讓注意力變貴最多。',
      },
    ],
    exercises: [
      {
        id: 'gen13-m-look', kind: 'table', title: '練習一：要看前面幾格',
        statement: '在「一盞燈往哪裡走」切到「比較做法」，第一格選「也由模型生成」，亂數種子改成 100。讀出表裡的數字。',
        blanks: [
          { id: 'apart', label: '每一格分開，平均跳格幾次', query: { of: 'video-end', explorer: { ...CLIPS, clips: MOVES }, look: 0, seed: 100, what: 'jumps' }, answer: 2.6167, tolerance: 0.005 },
          { id: 'one', label: '看前一格，整段和某段範例一樣的段數', query: { of: 'video-end', explorer: { ...CLIPS, clips: MOVES }, look: 1, seed: 100, what: 'whole' }, answer: 24 },
          { id: 'two', label: '看前兩格，整段和某段範例一樣的段數', query: { of: 'video-end', explorer: { ...CLIPS, clips: MOVES }, look: 2, seed: 100, what: 'whole' }, answer: 60 },
        ],
        hints: ['種子要改成 100。', '第一格要選「也由模型生成」。'],
        explanation: '換了種子，形狀不變：分開生成幾乎每一步都跳；看前一格不跳，但常在交叉點轉彎；看前兩格就每段都完整。',
        mistakes: [
          { answer: { apart: '2.65', one: '16', two: '60' }, why: '這是種子 1 的結果，要把種子改成 100。' },
          { answer: { apart: '2.55', one: '22', two: '60' }, why: '這是第一格給定「往右」起點的結果，第一格要選「也由模型生成」。' },
        ],
      },
      {
        id: 'gen13-m-cost', kind: 'table', title: '練習二：token 有多少',
        statement: '在「影片越長，注意力越貴」一次只改一個設定，其他維持 5 秒、每秒 16 格、寬 832、高 480。讀出「去雜訊網路」每次處理幾個數字，也就是 token 數。',
        blanks: [
          { id: 'long', label: '長度改成 10 秒', query: { of: 'stage', explorer: VIDEO_PIPELINE, settings: { seconds: 10, fps: 16, width: 832, height: 480 }, stage: 1, what: 'numbers' }, answer: 62400 },
          { id: 'fps', label: '每秒格數改成 24', query: { of: 'stage', explorer: VIDEO_PIPELINE, settings: { seconds: 5, fps: 24, width: 832, height: 480 }, stage: 1, what: 'numbers' }, answer: 46800 },
          { id: 'tall', label: '高改成 720', query: { of: 'stage', explorer: VIDEO_PIPELINE, settings: { seconds: 5, fps: 16, width: 832, height: 720 }, stage: 1, what: 'numbers' }, answer: 46800 },
        ],
        hints: ['token 數 ＝ 秒 ×（每秒格數 ÷ 4）×（寬 ÷ 16）×（高 ÷ 16）。', '每次只改一個設定。'],
        explanation: '10 秒是 10 × 4 × 52 × 30 ＝ 62,400；每秒 24 格是 5 × 6 × 52 × 30 ＝ 46,800；高 720 是 5 × 4 × 52 × 45 ＝ 46,800。注意力和 token 數的平方成正比，所以這三種改法分別讓注意力變成 4 倍、2.25 倍和 2.25 倍。',
        mistakes: [
          { answer: { long: '31200', fps: '31200', tall: '31200' }, why: '這是沒改設定的 token 數。每一格都要改一個設定。' },
          { answer: { long: '3120000', fps: '2340000', tall: '2340000' }, why: '這是乘上 50 步之後的總數。題目問的是每次處理幾個。' },
        ],
      },
      {
        id: 'gen13-m-defect', kind: 'classify', title: '練習三：先從哪裡修',
        statement: '每個問題最該先試哪一種做法？',
        categories: ['改用一起生成的模型', '給定第一格或參考圖', '縮短片段、分段時保留重疊', '降低解析度或格數，之後再放大'],
        items: [
          { id: 'gen13-f-flicker', text: '把文字生成圖片的結果一格一格接起來，背景一直閃', answer: 0, why: '各格沒有互相參考。一起生成的模型讓每一格都看得到其他格。' },
          { id: 'gen13-f-face', text: '每次生成，主角的長相都不一樣，客戶要求是同一個角色', answer: 1, why: '把角色的定稿圖當第一格或參考圖，長相就固定了。' },
          { id: 'gen13-f-drift', text: '一分鐘的影片分十段生成，最後一段的人物和第一段已經不像', answer: 2, why: '每段只看前一段的結尾，誤差一路累積。段落短一點、保留重疊，並一直給參考。' },
          { id: 'gen13-f-memory', text: '想一次生成 1280×720、每秒 24 格的 10 秒影片，顯示卡記憶體不夠', answer: 3, why: '注意力和 token 數的平方成正比。先用較低的解析度和格數生成，再放大、補格。' },
          { id: 'gen13-f-logo', text: '產品廣告的商標在每一段影片裡都長得不太一樣', answer: 1, why: '商標的樣子要固定，用產品照當第一格或參考圖。' },
        ],
        hints: ['先問：問題是各格之間、段落之間，還是資源不夠？', '要固定的是某個人或物的樣子嗎？'],
        explanation: '各格互不參考就一起生成；要固定樣子就給第一格或參考圖；分段太長就縮短並重疊；資源不夠就先低後高。',
        mistakes: [
          { answer: { 'gen13-f-flicker': '0', 'gen13-f-face': '0', 'gen13-f-drift': '0', 'gen13-f-memory': '3', 'gen13-f-logo': '0' }, why: '一起生成讓片段內一致，但每次生成的角色仍然不同。要固定樣子，得給第一格或參考圖。' },
          { answer: { 'gen13-f-flicker': '0', 'gen13-f-face': '1', 'gen13-f-drift': '3', 'gen13-f-memory': '3', 'gen13-f-logo': '1' }, why: '漂移來自分段時只看前一段的結尾，降低解析度不會改善。' },
        ],
      },
    ],
  },
};
