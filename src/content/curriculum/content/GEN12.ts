import type { LessonContent } from '../schema';
import type { Drawn, EditExplorer } from '@/lib/ml/generate';
import { SIGNS } from './GEN05';

/**
 * GEN12 圖像編輯與修補. A simulation lesson on the edit explorer (ENG-GEN4), without Python, on GEN05's four pictures of
 * 8×8 lamps. The mask view puts the kept lamps back at every level, the simplest way to repaint; that making the outside
 * anew often fails comes from that way, and the lesson says so. What it says holds for five blocks of 60 seeds
 * (GEN2_GENERATIVE_ENGINES.md §7). Every number in the prose is the engine's (tests/gen12-facts.test.ts).
 */
const mask = (label: string, made: (row: number, column: number) => boolean): Drawn => ({ label, art: Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => made(r, c) ? '1' : '0').join('')).join('/') });
const inner = (r: number, c: number) => r > 1 && r < 6 && c > 1 && c < 6;
/** All but a square in the middle, so many lamps from the edge. */
const around = (rim: number) => mask(`每邊 ${rim} 格`, (r, c) => Math.min(r, c, 7 - r, 7 - c) < rim);
export const MASKS = { middle: mask('中間', inner), bottom: mask('下半部', r => r > 3), rim1: around(1), rim2: around(2), rim3: around(3) };
export const EDITING = { source: { pictures: SIGNS }, spread: 0.1, schedule: 'linear', levels: 100, steps: 20 } satisfies Partial<EditExplorer>;
const base = { type: 'edit', ...EDITING, strengths: [50, 20, 40, 60, 80, 100], masks: [MASKS.middle, MASKS.bottom], seed: 1 } satisfies Partial<EditExplorer>;

export const GEN12: LessonContent = {
  lessonId: 'GEN12',
  motivation: '一張海報幾乎完成了，只差桌上那杯咖啡要換成茶。你在提示詞裡把「咖啡」改成「茶」再生成一次，杯子換了，但人物的表情、窗外的樹、標題的位置也全都變了。重新生成不是編輯。編輯要先回答兩個問題：哪些地方可以動，以及要動多少。本課用加噪強度回答「多少」，用遮罩回答「哪裡」，再學會檢查接縫。',
  sections: [
    {
      id: 'gen12-start', title: '不從純雜訊開始',
      blocks: [
        { type: 'p', text: '到目前為止，生成都從純雜訊開始，原圖完全沒有參與。image-to-image（img2img，以圖生圖）只改了起點：把原圖加噪到某一級，再從那裡往回走。' },
        { type: 'list', items: ['雜訊加得少，原圖的樣子還看得出來，走回來幾乎是同一張。', '雜訊加得多，原圖只剩模糊的線索，模型會自己補，結果就不同。', '加到最後一級，原圖等於完全不見，和重新生成一樣。'] },
        { type: 'p', text: '「加到哪一級」就是工具裡的強度（strength 或 denoise）。下面用 GEN05 的小圖案，從不同的級數開始，看還剩多少原圖：' },
        { type: 'example', id: 'gen12-x-strength' },
        { type: 'table', head: ['原圖是「0」（種子 1 起）', '60 次裡還是「0」', '平均幾盞燈明暗相反'], rows: [['第 20 級', '60', '0'], ['第 40 級', '55', '0.92'], ['第 50 級', '44', '4.28'], ['第 60 級', '26', '10.53'], ['第 80 級', '17', '15.13'], ['第 100 級', '15', '16.1']] },
        { type: 'p', text: '變化不是平均的。到第 40 級為止幾乎沒有動，第 50 到 60 級之間突然變得很不一樣，80 級以後就和重新生成差不多。四張圖隨便猜，也會有 15 次剛好是「0」。' },
      ],
    },
    {
      id: 'gen12-strength', title: '強度要設多少',
      blocks: [
        { type: 'table', head: ['想做的事', '強度', '會留下什麼'], rows: [
          ['稍微換一下質感、修掉小瑕疵', '低，約 0.2–0.4', '構圖、輪廓和大部分細節'],
          ['照片改成插畫，構圖不變', '中，約 0.4–0.7', '大致的構圖與顏色分布'],
          ['只借用構圖的感覺', '高，約 0.7–0.9', '主要色塊的位置'],
          ['全部重畫', '1', '幾乎沒有'],
        ] },
        { type: 'p', text: '這些只是起點，每個模型和排程都不同，要用自己的圖試。強度會卡在兩難之間：太低，想改的地方改不了；太高，不想改的也變了。如果怎麼調都不對，代表你需要的不是強度，而是遮罩，或用 GEN11 的結構控制固定輪廓。' },
        { type: 'callout', tone: 'note', title: '強度也會改變實際走的步數', text: '許多工具只走「強度 × 步數」步。設 50 步、強度 0.6，實際大約走 30 步。強度很低時，實際的步數可能太少，要把步數設高一點。上面的探索器則固定走 20 步，方便只比較起點。' },
        { type: 'callout', tone: 'warning', title: '就算強度很低，也不是原檔', text: '潛在擴散的圖要先壓進潛在空間，再還原回來，這一來一回就會讓細節有一點改變。需要完全不變的部分，要用原圖蓋回去。' },
      ],
    },
    {
      id: 'gen12-mask', title: '只重畫一部分：遮罩修補',
      blocks: [
        { type: 'p', text: '遮罩（mask）是一張和原圖一樣大的黑白圖，標出哪裡要重畫。多數工具用白色代表重畫、黑色代表保留，也有相反的，用之前要確認。遮罩修補叫 inpainting。' },
        { type: 'p', text: '最簡單的做法是：每走一步，都把保留區換回「原圖加噪到這一級」的樣子，只留下重畫區的結果。重畫區每一步都看得到周圍，所以能接得起來：' },
        { type: 'example', id: 'gen12-x-mask' },
        { type: 'table', head: ['原圖', '重畫中間', '重畫下半部'], rows: [['0', '60', '60'], ['1', '60', '60'], ['5', '60', '59'], ['叉', '60', '53']] },
        { type: 'p', text: '表裡是 60 次中補回原圖的次數。重畫中間時，外面那一圈已經足以認出是哪一張，所以每次都補對。重畫下半部時，「叉」有 7 次補成「5」：有雜訊時，兩張圖的上半部不容易分清楚，線索不夠，答案就不只一個。' },
        { type: 'p', text: '真正的修補也是如此。你蓋住一個人的手，模型會補一隻合理的手，但不會是原來那隻。補上的內容是猜的，不是還原。' },
        { type: 'callout', tone: 'warning', title: '修補不能當證據', text: '用修補「還原」模糊的車牌或被遮住的臉，得到的是看起來合理的答案，不是事實。也不要用它改動別人的照片，讓人以為發生過沒發生的事。' },
      ],
    },
    {
      id: 'gen12-outpaint', title: '往外畫：外擴',
      blocks: [
        { type: 'p', text: '外擴（outpainting）是把畫布加大，原圖放在中間，新的外圍當作重畫區。它和修補是同一個方法，只是遮罩在外面。GEN09 那張太寬的橫圖，就可以先用建議的尺寸畫好，再往左右外擴。' },
        { type: 'p', text: '下面只保留圖案的中間，外圍全部重畫。每邊從 1 格加到 3 格，看補回原圖的次數：' },
        { type: 'example', id: 'gen12-x-outside' },
        { type: 'table', head: ['原圖', '每邊 1 格', '每邊 2 格', '每邊 3 格'], rows: [['0', '60', '22', '15'], ['1', '60', '28', '15'], ['5', '60', '38', '17'], ['叉', '60', '38', '26']] },
        { type: 'p', text: '只補 1 格時每次都對；2 格時只剩 22 到 38 次。2 格時保留的 16 盞燈，其實已經足以分辨四張圖，問題出在這個做法：它只是每一步把保留區貼回去，重畫區走偏了，卻沒有機會回頭和保留區互相配合。3 格時線索也不夠了，多半接近隨便猜的 15 次。' },
        { type: 'list', items: ['一次不要擴太多。例如每次只加原寬的四分之一，分幾次做。', '讓遮罩蓋到原圖邊緣一小條，新舊兩邊才有地方接起來。', '優先用專門為修補訓練的模型。它把遮罩和保留的內容直接當成輸入，接得比較好。', '提示詞要描述整張圖，不是只描述新加的部分。'] },
      ],
    },
    {
      id: 'gen12-seams', title: '檢查接縫與一致性',
      blocks: [
        { type: 'p', text: '修補完，整張看起來常常很自然，問題藏在邊界和關係裡。把圖放大，照順序檢查：' },
        { type: 'table', head: ['檢查什麼', '常見的問題', '怎麼處理'], rows: [
          ['遮罩的邊界', '一條看得出來的線，或顏色突然改變', '讓遮罩邊緣模糊一點，或把遮罩放大一圈'],
          ['光線與影子', '新物件的影子方向相反，或根本沒有影子', '讓遮罩包含影子會落下的地方'],
          ['穿過邊界的線', '桌邊、電線或手臂接不起來', '遮罩往外擴，或用邊緣圖固定線條'],
          ['清晰度與顆粒', '補的部分特別乾淨或特別糊', '降低強度，最後整張加上一致的顆粒'],
          ['保留區', '沒有要改的地方也變了一點', '把原圖的保留區蓋回去，再檢查邊界'],
        ] },
        { type: 'p', text: '最後一項很容易漏掉。比較可靠的方法不是用眼睛看，而是把新圖和原圖相減：保留區的差應該是 0，或只有邊界附近不是 0。' },
        { type: 'callout', tone: 'tip', title: '小地方補不好，先放大再補', text: '臉只佔畫面一小塊時，在潛在表示裡只有幾格，補不出細節。許多工具可以把遮罩附近裁下來，放大之後修補，再縮小貼回去。' },
      ],
    },
    {
      id: 'gen12-instruct', title: '用一句話編輯',
      blocks: [
        { type: 'p', text: '另一種做法是指令式編輯：給一張圖和一句話，例如「把咖啡換成茶」，模型自己判斷要改哪裡。這種模型用大量的「原圖、指令、改好的圖」訓練過。它很方便，但不保證只改你說的地方。' },
        { type: 'table', head: ['', '遮罩修補', '指令式編輯'], rows: [
          ['哪裡可以改', '你畫的遮罩決定', '模型自己判斷'],
          ['保留區不變', '可以蓋回原圖，確保不變', '可能有小改動，要檢查'],
          ['適合', '位置明確、其他地方不能動', '整體的改變，例如換季節、換光線'],
          ['要準備什麼', '仔細畫遮罩，描述補完的畫面', '一句清楚的指令'],
          ['常見的失敗', '接縫、光影不合', '改太多、改錯物件，或沒有改'],
        ] },
        { type: 'p', text: '兩者可以一起用。先用指令改，再把模型多改的地方用原圖蓋回去；或先用遮罩限制範圍，再下指令。重複編輯很多次時，每次都從原檔重新開始，不要拿上一次的結果繼續改，否則小誤差會一直累積。' },
      ],
    },
    {
      id: 'gen12-choose', title: '開頭那張海報，該怎麼做',
      blocks: [
        { type: 'list', items: ['只有杯子要換，其他都不能動，所以用遮罩，不用整張重新生成。', '遮罩蓋住杯子、杯裡的飲料和杯子的影子，邊緣模糊幾個像素。', '提示詞描述補完的樣子：「木桌上一杯冒著熱氣的茶，左側光線」。', '杯子形狀可以留著時，強度用中等；要換成完全不同的茶壺，強度就要接近 1。', '生成 4 到 8 張，挑影子方向正確的。', '把原圖的保留區蓋回去，相減檢查，再放大看邊界。'] },
        { type: 'p', text: '順序很重要：先決定哪裡可以動，再決定動多少，最後才是畫什麼。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen12-q-strength', prompt: '用 img2img 把照片改成水彩，結果幾乎和原照片一樣。應該先怎麼調？',
      options: ['降低強度', '提高強度', '換一個種子', '把圖縮小'],
      answer: 1, explanation: '起點的雜訊太少，原圖保留得太多。提高強度，模型才有空間改變質感。',
    },
    {
      id: 'gen12-q-steps', prompt: '工具會走「強度 × 步數」步。步數設 40、強度 0.25，實際大約走幾步？',
      options: ['40', '25', '160', '10'],
      answer: 3, explanation: '40 × 0.25 ＝ 10。步數這麼少，細節可能不足，可以把步數設高一點。',
    },
    {
      id: 'gen12-q-plate', prompt: '監視器畫面裡的車牌很模糊。有人用修補得到清楚的號碼。這個號碼可以當證據嗎？',
      options: ['不行，那是模型猜出來的合理答案', '可以，只要重複十次', '可以，只要強度很低', '可以，只要遮罩畫得很準'],
      answer: 0, explanation: '原本沒有的資訊，模型只能猜。重複多次也只是在猜同樣常見的樣子。',
    },
    {
      id: 'gen12-q-shadow', prompt: '用遮罩把椅子換成盆栽，盆栽很好看，地上卻留著椅子的影子。最可能的原因是什麼？',
      options: ['步數太少', '引導強度太低', '遮罩只蓋住椅子，沒有蓋住影子', '應該用外擴'],
      answer: 2, explanation: '影子在保留區裡，模型不能改。遮罩要包含會跟著改變的地方。',
    },
    {
      id: 'gen12-q-keep', prompt: '怎麼確認修補沒有動到保留區？',
      options: ['縮小整張圖看一遍', '把新圖和原圖相減，看保留區的差是不是 0', '確認強度小於 1', '再修補一次，看結果是否相同'],
      answer: 1, explanation: '眼睛看不出小改動。相減之後，沒有改的地方剛好是 0，不是 0 的地方就是被動到的地方。',
    },
    {
      id: 'gen12-q-tool', prompt: '下面哪個任務最適合指令式編輯，而不是遮罩？',
      options: ['移除背景裡的一個路人，其他不能動', '更換包裝上的一個圖示', '補好照片角落的破損', '把整張街景從白天改成黃昏'],
      answer: 3, explanation: '黃昏會改變整張圖的光線，沒有明確的範圍。其他三項的位置都很清楚，用遮罩比較安全。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        ...base, id: 'gen12-x-strength', title: '加多少雜訊，就放掉多少原圖', views: ['strength'],
        description: '換「從第幾級開始」，比較原圖、加了雜訊的樣子和結果。下面的表一次試 60 個種子。',
      },
      {
        ...base, id: 'gen12-x-mask', title: '保留一部分，重畫其他部分', views: ['mask'],
        description: '換原圖和重畫的範圍，看補出來的是不是原本那張。特別比較「叉」的兩種結果。',
      },
      {
        ...base, id: 'gen12-x-outside', title: '一次往外擴多少', views: ['mask'], masks: [MASKS.rim2, MASKS.rim1, MASKS.rim3],
        description: '中間保留，外圍重畫。換「重新生成哪裡」，看外擴愈多，還剩幾次補對。',
      },
    ],
    exercises: [
      {
        id: 'gen12-m-strength', kind: 'table', title: '練習一：換一張圖，再看強度',
        statement: '在「加多少雜訊，就放掉多少原圖」把原圖換成「1」、亂數種子改成 100。讀出 60 次裡還是原圖的次數。',
        blanks: [
          { id: 'l40', label: '從第 40 級開始', query: { of: 'edited-end', explorer: EDITING, picture: 1, edit: 40, seed: 100, what: { like: 1 } }, answer: 58 },
          { id: 'l60', label: '從第 60 級開始', query: { of: 'edited-end', explorer: EDITING, picture: 1, edit: 60, seed: 100, what: { like: 1 } }, answer: 32 },
          { id: 'l80', label: '從第 80 級開始', query: { of: 'edited-end', explorer: EDITING, picture: 1, edit: 80, seed: 100, what: { like: 1 } }, answer: 17 },
        ],
        hints: ['原圖和種子都要改。', '讀表格裡「還是原圖」那一欄。'],
        explanation: '換了圖和種子，形狀還是一樣：第 40 級幾乎全部保留，第 60 級剩大約一半，第 80 級的 17 次已經接近隨便猜的 15 次。',
        mistakes: [
          { answer: { l40: '55', l60: '26', l80: '17' }, why: '這是「0」在種子 1 的結果。原圖要選「1」，種子要改成 100。' },
          { answer: { l40: '2', l60: '28', l80: '43' }, why: '讀反了：這是沒有保留原圖的次數。' },
        ],
      },
      {
        id: 'gen12-m-mask', kind: 'table', title: '練習二：哪裡的線索比較有用',
        statement: '原圖都選「叉」，亂數種子都改成 100。前兩格用「保留一部分，重畫其他部分」，第三格用「一次往外擴多少」。讀出 60 次裡補成各圖案的次數。',
        blanks: [
          { id: 'middle', label: '重畫中間，補成「叉」', query: { of: 'edited-end', explorer: EDITING, picture: 3, edit: MASKS.middle, seed: 100, what: { like: 3 } }, answer: 60 },
          { id: 'bottom', label: '重畫下半部，補成「5」', query: { of: 'edited-end', explorer: EDITING, picture: 3, edit: MASKS.bottom, seed: 100, what: { like: 2 } }, answer: 2 },
          { id: 'outside', label: '外圍每邊重畫 2 格，補成「叉」', query: { of: 'edited-end', explorer: EDITING, picture: 3, edit: MASKS.rim2, seed: 100, what: { like: 3 } }, answer: 34 },
        ],
        hints: ['每一格要換「重新生成哪裡」。', '第二格問的是「5」，不是「叉」。'],
        explanation: '重畫中間時，四個角落已經說明是「叉」，每次都對。重畫下半部時，有 2 次補成「5」。外圍重畫 2 格最不可靠，只有 34 次。外擴的時候，每次少擴一點，並多試幾張。',
        mistakes: [
          { answer: { middle: '60', bottom: '58', outside: '34' }, why: '第二格問的是補成「5」的次數，58 是補回「叉」的次數。' },
          { answer: { middle: '60', bottom: '7', outside: '38' }, why: '這是種子 1 的結果，要把種子改成 100。' },
        ],
      },
      {
        id: 'gen12-m-tools', kind: 'classify', title: '練習三：選一種編輯方式',
        statement: '每個任務先從哪一種做法開始最合適？',
        categories: ['遮罩修補', '外擴', '指令式編輯', '整張 img2img'],
        items: [
          { id: 'gen12-f-logo', text: '產品照的背景有一個路標要移除，產品一點都不能變', answer: 0, why: '範圍明確，保留區可以用原圖蓋回去。' },
          { id: 'gen12-f-banner', text: '直的海報要改成橫幅，左右兩邊要多出空間', answer: 1, why: '原圖不動，把畫布往左右加大。' },
          { id: 'gen12-f-sketch', text: '把一張粗略的色塊草稿變成完整插畫，大致的構圖要留著', answer: 3, why: '整張都要重畫，但要借用構圖。用中到高的強度。' },
          { id: 'gen12-f-rain', text: '把晴天的街景改成下雨，路面要有倒影，不想自己圈範圍', answer: 2, why: '改變遍布整張圖，用一句話說明最方便，完成後再檢查多改了什麼。' },
          { id: 'gen12-f-hand', text: '人像很完美，只有左手多了一根手指', answer: 0, why: '只圈住那隻手。手太小時，先裁下來放大再補。' },
        ],
        hints: ['先問：能不能圈出要改的範圍？', '需要更大的畫布嗎？'],
        explanation: '範圍明確用遮罩，畫布要變大用外擴，遍布整張的改變用指令，整張都要重畫但借用構圖就用 img2img。',
        mistakes: [
          { answer: { 'gen12-f-logo': '3', 'gen12-f-banner': '1', 'gen12-f-sketch': '3', 'gen12-f-rain': '2', 'gen12-f-hand': '3' }, why: '整張 img2img 會連產品和臉一起改變。範圍明確時要用遮罩。' },
          { answer: { 'gen12-f-logo': '0', 'gen12-f-banner': '3', 'gen12-f-sketch': '0', 'gen12-f-rain': '2', 'gen12-f-hand': '0' }, why: 'img2img 不會加大畫布；草稿的每個地方都要重畫，沒有可以保留的區域。' },
        ],
      },
    ],
  },
};
