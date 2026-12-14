import type { LessonContent } from '../schema';
import type { AttentionExplorer, StagesExplorer } from '@/lib/ml/assemble';

/**
 * GEN09 文字生成圖像：潛在擴散. A simulation lesson on the stages and attention explorers (ENG-GEN4, GE6 and GE7). Without
 * Python. Nothing here draws a picture from a text, and the lesson says so: what a prompt does is shown on attention
 * between hand-written vectors, and its exercises ask what a prompt leaves open. The sizes are those of an early Stable
 * Diffusion model. Every number in the prose is the engine's (tests/gen09-facts.test.ts).
 */
const side = (of: string, by = 1) => ({ of, by });
export const LATENT_PIPELINE = {
  settings: [
    { id: 'width', label: '寬', unit: '像素', options: [512, 768, 1024] },
    { id: 'height', label: '高', unit: '像素', options: [512, 768, 1024] },
    { id: 'steps', label: '步數', unit: '步', options: [20, 10, 30, 50] },
  ],
  stages: [
    { label: '文字編碼器', does: '把提示詞變成一串向量', out: [{ name: '詞元', size: 77 }, { name: '維度', size: 768 }] },
    { label: '去雜訊網路', does: '看著提示詞，在潛在空間猜雜訊', out: [{ name: '寬', size: side('width', 8) }, { name: '高', size: side('height', 8) }, { name: '通道', size: 4 }], calls: [{ of: 'steps' }] },
    { label: 'VAE 解碼器', does: '把潛在表示還原成圖', out: [{ name: '寬', size: side('width') }, { name: '高', size: side('height') }, { name: '顏色', size: 3 }] },
  ],
} satisfies Pick<StagesExplorer, 'settings' | 'stages'>;

const LABELS = ['紅色', '帽子', '貓', '坐著', '草地'];
/** One direction of the vectors for each word. */
const KEYS = LABELS.map((_, i) => LABELS.map((_, k) => k === i ? 4 : 0));
const HAT = [1.6, 2, 0.4, 0, 0], sky = { label: '天空', query: [0, 0, 0, 0, 0] }, hat = { label: '帽子', query: HAT }, head = { label: '貓的頭', query: [0, 0.4, 2, 0.8, 0] }, body = { ...head, label: '貓的身體' }, grass = { label: '草地', query: [0, 0, 0, 0.3, 2] };
/** The same words without 帽子. */
const HATLESS = KEYS.filter((_, i) => i !== 1);

/** Two colours alike but for a little of the thing each belongs to. */
const COLOURS = [{ label: '紅色', key: [3, 1, 0] }, { label: '帽子', key: [0, 4, 0] }, { label: '藍色', key: [3, 0, 1] }, { label: '圍巾', key: [0, 0, 4] }], ground = { label: '背景', query: [0, 0, 0] };

export const GEN09: LessonContent = {
  lessonId: 'GEN09',
  motivation: '你輸入「一隻戴紅色帽子的貓坐在草地上」，幾秒後螢幕上出現一張圖。這幾秒裡發生了什麼？文字不會自己變成顏色，中間有三個網路接力：一個讀文字，一個在很小的空間裡去雜訊，一個把結果放大成圖。知道每一站負責什麼，圖出錯時就知道該改提示詞、改尺寸，還是換模型，不用碰運氣。',
  sections: [
    {
      id: 'gen09-pipeline', title: '三個網路接力',
      blocks: [
        { type: 'p', text: '這條管線有三個零件。前兩個你已經學過：GEN08 的文字編碼器把文字變成向量，GEN05 的擴散模型從雜訊走回一張圖。第三個是 VAE，一對事先訓練好的網路：編碼器把圖壓成很小的表示，解碼器再還原成圖（GEN03 有詳細的說明）。潛在擴散（latent diffusion）把它們接成一條線：' },
        { type: 'list', items: ['文字編碼器：讀一次提示詞，交出一串向量，每個詞元一個。', '去雜訊網路：從純雜訊開始，一步一步去掉雜訊，每一步都會參考那串向量。', 'VAE 解碼器：最後執行一次，把去完雜訊的小圖還原成正常大小的圖。'] },
        { type: 'p', text: '中間那一站處理的不是圖片，而是潛在表示（latent）：一張縮小的、有 4 個通道的「圖」，人眼看不出內容。下面換寬、高與步數，看每一站交出多少數字：' },
        { type: 'example', id: 'gen09-x-stages' },
        { type: 'callout', tone: 'note', title: '這些大小從哪裡來', text: '這裡用的是早期 Stable Diffusion 的大小：文字最多 77 個詞元，每個 768 維；潛在表示的寬和高都是圖的八分之一。較新的模型，文字編碼器更大，通道也更多，但接力的順序相同。' },
      ],
    },
    {
      id: 'gen09-latent', title: '為什麼不直接在像素上去雜訊',
      blocks: [
        { type: 'p', text: '一張 512 × 512 的彩色圖有 786,432 個數字，潛在表示只有 16,384 個，相差 48 倍。去雜訊網路要重複執行幾十次，每次都少處理這麼多，時間和記憶體都省下很多。這就是潛在擴散能在一般顯示卡上執行的主要原因。' },
        { type: 'table', head: ['寬 × 高', '潛在表示', '每一步幾個數字', '走 20 步一共'], rows: [['512 × 512', '64 × 64 × 4', '16,384', '327,680'], ['768 × 512', '96 × 64 × 4', '24,576', '491,520'], ['1,024 × 1,024', '128 × 128 × 4', '65,536', '1,310,720']] },
        { type: 'p', text: '省下來的代價是細節。VAE 要先把圖壓小，再還原回來，太小的東西在壓縮時就不見了。所以遠處的臉、招牌上的小字常常糊成一團，而且加步數也救不回來，因為問題出在最後一站。讓那個部分在畫面裡大一點，通常比較有效。' },
        { type: 'callout', tone: 'warning', title: '48 倍不等於快 48 倍', text: '這裡數的是每一站交出幾個數字，不是量到的時間。網路內部的特徵比 4 個通道多得多，而且還要加上文字編碼器與 VAE 的時間。' },
      ],
    },
    {
      id: 'gen09-attention', title: '文字怎麼影響畫面：交叉注意力',
      blocks: [
        { type: 'p', text: '提示詞是一串向量，潛在表示是一格一格的圖塊。去雜訊網路要決定「這一塊該聽哪個詞」，用的方法叫交叉注意力（cross-attention）：' },
        { type: 'list', items: ['每個圖塊交出一個查詢向量，意思是「我在找什麼」。', '每個詞交出一個鍵向量，意思是「我能提供什麼」。', '兩者做內積，除以維度的平方根，再用 softmax 換成比例。比例加起來是 100%。', '圖塊依照比例，從每個詞取走一些資訊。'] },
        { type: 'p', text: '下面的畫面切成 16 塊。先選一個詞，看哪些圖塊在注意它；再切到「一塊看哪些詞」，看一塊怎麼分配：' },
        { type: 'example', id: 'gen09-x-attention' },
        { type: 'table', head: ['哪一塊', '紅色', '帽子', '貓', '坐著', '草地'], rows: [['帽子', '30.52%', '62.42%', '3.57%', '1.74%', '1.74%'], ['貓的頭', '2.27%', '4.65%', '81.31%', '9.5%', '2.27%'], ['草地', '2.47%', '2.47%', '2.47%', '4.22%', '88.37%']] },
        { type: 'p', text: '帽子那一塊同時聽「紅色」和「帽子」，所以紅色會畫在帽子上。接著從提示詞拿掉「帽子」：同一塊改成有 81.22% 在聽「紅色」。顏色還在，卻沒有東西可以附著，真正的模型這時就可能把紅色畫到貓或背景上。' },
        { type: 'p', text: '提示詞裡有好幾個顏色時，還有另一個問題。文字編碼器讀過整句，所以「紅色」的向量會帶一點「帽子」的資訊，「藍色」會帶一點「圍巾」的資訊。但兩個顏色本來就很像，只靠這一點資訊來分辨：' },
        { type: 'example', id: 'gen09-x-colours' },
        { type: 'p', text: '帽子那一塊分給「紅色」25.82%，卻也分給「藍色」10.86%。真正的模型在這種時候，可能把帽子畫成藍的，或兩個顏色混在一起，這叫屬性錯配。把顏色緊接著寫在物件前面、一次少放幾個物件，可以減少，但不能保證不發生。' },
        { type: 'callout', tone: 'note', title: '真正的模型更複雜', text: '這裡每一塊只看一次，向量也是課程寫的。真正的網路有很多層、很多組注意力，而且每一步都重算。把它們平均起來畫成圖可以當線索，但不能直接當成「模型這樣想」的證明。' },
      ],
    },
    {
      id: 'gen09-prompt', title: '把要求寫清楚',
      blocks: [
        { type: 'p', text: '提示詞沒寫到的地方，模型會用訓練資料裡常見的樣子補上。這不是錯誤，但結果就不由你決定。交出提示前，用這張表檢查一次：' },
        { type: 'table', head: ['項目', '要回答的問題', '例子'], rows: [
          ['主體', '畫的是誰、幾個、有什麼特徵', '一隻橘色短毛貓，戴紅色毛線帽'],
          ['動作', '在做什麼、朝哪個方向', '坐著，臉朝左'],
          ['場景', '在哪裡、什麼時間', '清晨的草地，遠處有霧'],
          ['構圖', '遠近、角度、主體在畫面哪裡', '全身，平視，貓在畫面右側，左邊留白'],
          ['風格', '像照片、水彩還是像素畫', '水彩，線條很淡'],
          ['光線', '光從哪裡來、冷或暖', '暖色的側光'],
        ] },
        { type: 'p', text: '比較這兩句。甲：「可愛的貓，高品質，傑作」。乙：「一隻橘色短毛貓戴紅色毛線帽，坐著，臉朝左，清晨的草地，全身平視，貓在右側，水彩，暖色側光」。甲的每個詞都沒有說要畫什麼，每次構圖都可能不同；乙的每一項都能拿來檢查結果對不對。' },
        { type: 'list', items: ['重要的先寫。文字編碼器有長度上限，超過的部分可能直接被截掉，而且不一定會提醒你。', '寫看得見的東西。「氣氛很孤單」不如「空曠的車站，只有一個人」。', '「不要有車」常常沒有用，GEN08 說過，編碼器分不太出「沒有」。下一課會用負面提示處理。', '要有很準確的位置或姿勢，文字不夠用，GEN11 會用一張圖來指定。'] },
        { type: 'callout', tone: 'warning', title: '提示詞的寫法不是通用的', text: '有的模型用短詞和逗號訓練，有的用完整的句子。先看模型的說明，再決定寫法。' },
      ],
    },
    {
      id: 'gen09-compare', title: '怎麼知道哪一份提示比較好',
      blocks: [
        { type: 'p', text: '本站沒有連到任何生圖服務，所以這裡不放生成的圖，改為說明怎麼自己比較。最常見的錯誤是兩份提示各生一張，挑好看的那份。一張圖受種子的影響很大，可能只是剛好。公平的做法是：' },
        { type: 'list', items: ['先寫下要檢查的項目，例如「貓在右側」「帽子是紅色」「全身入鏡」。', '選一組種子，例如 8 個，兩份提示都用這一組。', '模型、尺寸、步數和其他設定全部固定。', '數每個項目有幾張符合，不要只憑整體印象。', '一次只改提示詞的一個地方，才知道是哪個改動有效。'] },
        { type: 'p', text: '8 張裡 6 張對 5 張，差距太小，換一組種子就可能反過來。差距很小時要多試一些種子，或承認兩份差不多。' },
      ],
    },
    {
      id: 'gen09-size', title: '尺寸、長寬比與步數',
      blocks: [
        { type: 'p', text: '尺寸不只影響清晰度，也影響內容。模型訓練時看過的尺寸有限，離得太遠就容易出錯。用只學過 512 × 512 的模型直接畫很寬的圖，常會出現兩個主角，因為它把左右兩半各當成一張圖。' },
        { type: 'table', head: ['想要什麼', '怎麼設定', '為什麼'], rows: [
          ['一個人站著，全身', '直的，例如 2：3', '橫的畫面放不下全身，頭或腳容易被切掉'],
          ['寬闊的風景', '橫的，例如 3：2', '左右有足夠的空間'],
          ['很大的海報', '先用模型建議的尺寸，再放大', '直接畫大圖容易重複，也慢很多'],
          ['構圖已經滿意，只是有點糊', '加一點步數，種子不變', 'GEN07：不加新雜訊的取樣器會走到差不多的地方'],
        ] },
        { type: 'p', text: '寬和高都加倍，潛在表示的格子變成 4 倍。網路裡有些層還會讓每一格和每一格互相比較，配對數變成 16 倍，所以實際時間常常不只 4 倍。步數的影響單純得多：步數加倍，去雜訊那一站的時間大約也加倍。' },
        { type: 'callout', tone: 'tip', title: '出錯時從哪裡查起', text: '少了東西或顏色配錯，先改提示詞。重複的主角或切掉的身體，先改尺寸。小地方糊掉，讓它在畫面裡大一點。整張都糊，才加步數。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen09-q-order', prompt: '生成一張圖走 30 步。文字編碼器、去雜訊網路、VAE 解碼器各執行幾次？（每一步只呼叫一次網路）',
      options: ['30、30、30', '1、30、1', '1、30、30', '30、1、1'],
      answer: 1, explanation: '提示詞只需要讀一次，最後也只需要還原一次。重複的是中間的去雜訊，所以它決定大部分的時間。',
    },
    {
      id: 'gen09-q-latent', prompt: '在潛在空間擴散，主要的代價是什麼？',
      options: ['每一步都要處理更多數字', '不能再用文字當條件', '壓縮時會失去一些很小的細節', '每一步都要還原成圖再壓縮一次'],
      answer: 2, explanation: 'VAE 把圖壓小再還原，太小的東西會消失。好處是每一步處理的數字少很多。',
    },
    {
      id: 'gen09-q-attention', prompt: '某一塊分給「紅色」的注意力是 30%、「帽子」60%。把「帽子」從提示詞刪掉，其他不變，它分給「紅色」的會怎樣？',
      options: ['變大，因為比例要重新加到 100%', '維持 30%', '變成 0%', '變成 60%'],
      answer: 0, explanation: 'softmax 把留下的詞重新分成 100%。留下的詞彼此的比例不變，但每一個都會變大。',
    },
    {
      id: 'gen09-q-two', prompt: '模型建議的尺寸是 512 × 512。你直接生成 1,536 × 512，畫面裡出現兩個一樣的主角。最該先做什麼？',
      options: ['把步數從 20 加到 100', '在提示詞後面加「傑作」', '換一個種子就一定會好', '改用接近建議的尺寸，再想辦法加寬'],
      answer: 3, explanation: '尺寸離訓練時太遠，模型會把畫面當成好幾張圖。加步數或換種子都沒有處理原因。加寬的方法在 GEN12。',
    },
    {
      id: 'gen09-q-test', prompt: '想知道加上「平視」有沒有用，下面哪個做法最可靠？',
      options: ['兩份提示用同一組種子，各數有幾張是平視', '加上之後生一張，看起來是平視就算有用', '加上「平視」，同時換成更新的模型', '兩份提示各用不同的種子，挑比較好看的'],
      answer: 0, explanation: '同一組種子、只改一個地方、數符合的張數，才分得出是提示的作用還是運氣。',
    },
    {
      id: 'gen09-q-sign', prompt: '生成的街景很好，但遠處招牌上的字糊成一團。下面哪個說法最合理？',
      options: ['步數不夠，加到 200 步就會清楚', '字太小，壓縮成潛在表示時就失去了細節', '文字編碼器沒有讀提示詞', '種子太小'],
      answer: 1, explanation: '潛在表示的寬和高只有圖的八分之一，很小的字存不下來。另外，這類模型本來就不太會寫字。需要準確的文字時，常用的做法是事後用一般軟體加上去。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'stages', ...LATENT_PIPELINE, id: 'gen09-x-stages', title: '一句提示詞走完整條管線', views: ['flow', 'cost'], heavy: 1,
        versus: { label: '如果直接處理像素', out: [{ name: '寬', size: side('width') }, { name: '高', size: side('height') }, { name: '顏色', size: 3 }] },
        description: '換寬、高與步數，看每一站交出幾個數字、執行幾次。再切到「換設定差多少」，比較哪個設定影響最大。',
      },
      {
        type: 'attention', id: 'gen09-x-attention', title: '畫面的每一塊在聽哪個詞', views: ['words', 'patches'], words: LABELS.map((label, i) => ({ label, key: KEYS[i] })),
        patches: [sky, hat, hat, sky, sky, head, head, sky, grass, body, body, grass, grass, grass, grass, grass],
        description: '選一個詞，看畫面的哪裡在注意它。再從提示詞拿掉一個詞，看注意力怎麼重新分配。',
      },
      {
        type: 'attention', id: 'gen09-x-colours', title: '紅帽子、藍圍巾，顏色會不會配錯', views: ['patches', 'words'], words: COLOURS,
        patches: [{ label: '帽子', query: [1, 1.5, 0] }, ground, { label: '圍巾', query: [1, 0, 1.5] }, ground],
        description: '選帽子或圍巾那一塊，比較它分給兩個顏色各多少。再拿掉其中一個顏色，看另一個變成多少。',
      },
    ],
    exercises: [
      {
        id: 'gen09-m-size', kind: 'table', title: '練習一：一張直的圖要處理多少數字',
        statement: '用課文的管線，生成寬 512、高 768 的圖，走 30 步。潛在表示的寬和高是圖的八分之一，有 4 個通道。',
        blanks: [
          { id: 'latent', label: '潛在表示有幾個數字', query: { of: 'stage', explorer: LATENT_PIPELINE, settings: { width: 512, height: 768, steps: 30 }, stage: 1, what: 'numbers' }, answer: 24576 },
          { id: 'work', label: '去雜訊網路 30 步一共處理幾個', query: { of: 'stage', explorer: LATENT_PIPELINE, settings: { width: 512, height: 768, steps: 30 }, stage: 1, what: 'work' }, answer: 737280 },
          { id: 'image', label: '最後的圖有幾個數字', query: { of: 'stage', explorer: LATENT_PIPELINE, settings: { width: 512, height: 768, steps: 30 }, stage: 2, what: 'numbers' }, answer: 1179648 },
        ],
        hints: ['512 ÷ 8 ＝ 64，768 ÷ 8 ＝ 96。', '圖的顏色有紅、綠、藍 3 個數字。', '可以在探索器裡選同樣的設定核對。答案不用加逗號。'],
        explanation: '64 × 96 × 4 ＝ 24,576，乘以 30 步是 737,280。圖是 512 × 768 × 3 ＝ 1,179,648，正好是潛在表示的 48 倍。30 步加起來，比一張圖的數字還少。',
        mistakes: [
          { answer: { latent: '6144', work: '184320', image: '393216' }, why: '忘了乘通道：潛在表示每一格有 4 個數字，圖的每個像素有 3 個。' },
          { answer: { latent: '196608', work: '5898240', image: '1179648' }, why: '寬和高都要縮小成八分之一，這裡只縮了其中一邊。' },
        ],
      },
      {
        id: 'gen09-m-words', kind: 'table', title: '練習二：拿掉一個詞，注意力去了哪裡',
        statement: '在「畫面的每一塊在聽哪個詞」切到「一塊看哪些詞」，選第 1 列第 2 塊（帽子），讀出這些比例。寫成 0 到 1 之間的小數，例如 25% 寫 0.25。（誤差 0.01 以內都算對。）',
        blanks: [
          { id: 'hat', label: '五個詞都在時，「帽子」', query: { of: 'attention', query: HAT, keys: KEYS, word: 1 }, answer: 0.6242, tolerance: 0.01 },
          { id: 'red', label: '拿掉「帽子」之後，「紅色」', query: { of: 'attention', query: HAT, keys: HATLESS, word: 0 }, answer: 0.8122, tolerance: 0.01 },
          { id: 'cat', label: '拿掉「帽子」之後，「貓」', query: { of: 'attention', query: HAT, keys: HATLESS, word: 1 }, answer: 0.0949, tolerance: 0.01 },
        ],
        hints: ['在「從提示詞拿掉」選「帽子」，表格會重算。', '百分比除以 100 就是小數。'],
        explanation: '「帽子」原本拿走 62.42%。拿掉之後，剩下的詞照原本的比例重新分：「紅色」從 30.52% 變成 81.22%，「貓」從 3.57% 變成 9.49%，兩者都變成約 2.66 倍。這一塊還是想找帽子，只是已經沒有詞能回答它。',
        mistakes: [
          { answer: { hat: '0.6242', red: '0.3052', cat: '0.0357' }, why: '這是拿掉之前的比例。少了一個詞，剩下的要重新加到 100%。' },
          { answer: { hat: '0.3052', red: '0.8122', cat: '0.0949' }, why: '第一格讀成「紅色」了。這一塊最注意的是「帽子」。' },
        ],
      },
      {
        id: 'gen09-m-prompt', kind: 'classify', title: '練習三：這份提示缺了什麼？',
        statement: '每個情況的提示詞都少寫了一項，所以結果不穩定。補上哪一類最能解決？',
        categories: ['主體的特徵', '構圖', '風格'],
        items: [
          { id: 'gen09-f-crop', text: '「一位穿綠外套的登山者，站在山頂，水彩」：有時只有臉，有時是很遠的小人', answer: 1, why: '沒有說遠近。加上「全身」或「半身」。' },
          { id: 'gen09-f-look', text: '「一隻狗坐在木地板上，平視，全身，照片」：每次都是不同品種', answer: 0, why: '「狗」太籠統。加上品種、毛色與大小。' },
          { id: 'gen09-f-style', text: '「一棵百年老樹，樹幹很粗，平視，樹在中央」：有時像照片，有時像卡通', answer: 2, why: '沒有說要用什麼方式呈現，模型就自己選。' },
          { id: 'gen09-f-space', text: '「一個白色陶瓷杯，照片，柔和側光」：要在左邊放標題，杯子卻常常在左邊', answer: 1, why: '要寫明杯子在畫面右側、左邊留白。' },
          { id: 'gen09-f-number', text: '「小鳥停在電線上，平視，遠景，鉛筆素描」：需要三隻，結果每次數量都不同', answer: 0, why: '數量屬於主體。寫「三隻」比「一些」好，不過模型數數常出錯，還是要檢查。' },
        ],
        hints: ['先看抱怨的是「畫了什麼」「放在哪裡」還是「用什麼方式畫」。', '提示詞裡已經寫到的項目，就不是缺的那一項。'],
        explanation: '沒寫到的地方，模型會用常見的樣子補上，所以每次不同。要固定哪一項，就把那一項寫出來，再用同一組種子檢查。',
        mistakes: [
          { answer: { 'gen09-f-crop': '0', 'gen09-f-look': '0', 'gen09-f-style': '2', 'gen09-f-space': '0', 'gen09-f-number': '0' }, why: '人物和杯子的特徵都寫了，不穩定的是遠近和位置，這些屬於構圖。' },
          { answer: { 'gen09-f-crop': '1', 'gen09-f-look': '2', 'gen09-f-style': '2', 'gen09-f-space': '1', 'gen09-f-number': '1' }, why: '品種和數量說的是「畫了什麼」，屬於主體。' },
        ],
      },
    ],
  },
};
