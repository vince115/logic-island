import type { LessonContent } from '../schema';
import type { DiffusionExplorer, Drawn } from '@/lib/ml/generate';
import type { MelodyExplorer, Tune } from '@/lib/ml/sequence';

/**
 * GEN15 音樂與音訊生成. A simulation lesson on the melody explorer (ENG-GEN6, GE10) and GEN05's diffusion explorer,
 * without Python. Six short melodies, written for the lesson, under two moods; the model counts what came after the
 * last few notes, and nothing is trained. The spectrograms are 8 × 8 lamps: rows are pitch (high at the top), columns
 * time. A sound plays only when the button is pressed, made in the browser; the notes are always written out. What
 * the prose says holds for five blocks of 60 seeds (GEN2_GENERATIVE_ENGINES.md §9). Every number in the prose is the
 * engine's (tests/gen15-facts.test.ts).
 */
const tune = (label: string, tag: string, notes: string): Tune => ({ label, tag, notes: notes.split(' ') });
export const TUNES: Tune[] = [
  tune('上樓梯', '輕快', 'Do Re Mi Sol Mi Sol La Sol'),
  tune('小跳步', '輕快', 'Sol Mi Sol La Sol Mi Re Do'),
  tune('拍手', '輕快', 'Mi Mi Sol Sol La La Sol Mi'),
  tune('搖籃', '安靜', 'Sol Fa Mi Re Mi Re Do Do'),
  tune('月光', '安靜', 'Mi Re Do Re Mi Mi Re Do'),
  tune('晚風', '安靜', 'La Sol Fa Mi Re Mi Re Do'),
];
export const MELODIES = { tunes: TUNES, longest: 16, opening: 2 } satisfies Partial<MelodyExplorer>;
const row = (lit: (column: number) => boolean) => Array.from({ length: 8 }, (_, c) => lit(c) ? '9' : '0').join('');
const spectrogram = (label: string, lit: (r: number, c: number) => boolean): Drawn => ({ label, art: Array.from({ length: 8 }, (_, r) => row(c => lit(r, c))).join('/') });
/** Rows are pitch, high at the top; columns are time. */
export const SPECTROGRAMS: Drawn[] = [
  spectrogram('往上的音階', (r, c) => r === 7 - c),
  spectrogram('往下的音階', (r, c) => r === c),
  spectrogram('和弦', r => r === 2 || r === 4 || r === 6),
  spectrogram('鼓點', (_, c) => c % 2 === 0),
];

export const GEN15: LessonContent = {
  lessonId: 'GEN15',
  motivation: '你替一支 30 秒的產品影片找配樂。生成工具給了三首：第一首開頭很好聽，十秒後卻像換了一首歌；第二首結構完整，聽起來卻和某首流行歌幾乎一樣；第三首一直重複同一小段，最後突然停掉。三首的問題都不在音色，而在模型怎麼一個音接一個音往下做、能記得多遠，以及它學過什麼。',
  sections: [
    {
      id: 'gen15-tokens', title: '一次接一個音',
      blocks: [
        { type: 'p', text: 'GEN14 的音訊編解碼器能把聲音變成 token。有了 token，就能用 GEN02 的自回歸方法生成音樂：看前面的 token，猜下一個是什麼，選一個，接上去，再猜下一個。真正的音樂模型一秒要接上百個音訊 token；下面的範例把它簡化成一次接一個音名。' },
        { type: 'p', text: '這個示意模型完全不用訓練，只是數次數：六段課程自己寫的短旋律裡，某幾個音之後出現過哪些音、各幾次，就照這個比例抽。旋律的開頭與「結束」也當成 token，所以模型會自己決定什麼時候停。' },
        { type: 'example', id: 'gen15-x-melody' },
        { type: 'table', head: ['只看前 1 個音：Sol 之後', '出現幾次', '機率'], rows: [['Mi', '4', '0.36'], ['La', '3', '0.27'], ['Fa', '2', '0.18'], ['Sol', '1', '0.09'], ['結束', '1', '0.09']] },
        { type: 'p', text: '按「播放這段」可以聽到做出來的旋律。聲音是瀏覽器用簡單的波形當場產生的，按了才會出聲；聽不到也沒關係，每一個音都寫在表裡。' },
      ],
    },
    {
      id: 'gen15-context', title: '看多遠：上下文與長程結構',
      blocks: [
        { type: 'p', text: '切到「比較上下文」，一次比較看前 1 到 4 個音，各做 60 段。六段範例都是 8 個音，所以「長度合乎範例」可以看出結構對不對：' },
        { type: 'table', head: ['上下文（種子 1 起，各 60 段）', '照抄某段範例', '新的一段', '停不下來', '長度合乎範例'], rows: [['看前 1 個音', '0', '54', '6', '3'], ['看前 2 個音', '0', '53', '7', '1'], ['看前 3 個音', '22', '37', '1', '22'], ['看前 4 個音', '43', '17', '0', '43']] },
        { type: 'p', text: '只看 1 到 2 個音時，幾乎每段都是新的，但只有 1 到 3 段剛好 8 個音：有的兩三個音就結束，有的到 16 個音還停不下來。模型只知道「這個音之後常接什麼」，不知道自己已經走到第幾個音。' },
        { type: 'p', text: '看 3 到 4 個音時，長度對的那幾段，全部都是照抄範例：上下文長到幾乎只對應一段範例，模型就只能照著它走。在這組範例裡，長度對又是新的旋律，一段也沒有。五組種子都一樣。' },
        { type: 'p', text: '真正的音樂也是如此，只是規模大得多：一首歌的主歌、副歌、再回到副歌，相隔幾十秒，換成音訊 token 是幾千個。模型記不住那麼遠，就會出現開頭那種「十秒後像換了一首歌」的問題。常見的改善是加長上下文、加入小節與拍子位置的 token，或先生成整首的段落安排，再逐段填入細節。' },
      ],
    },
    {
      id: 'gen15-condition', title: '文字、旋律與節奏當作條件',
      blocks: [
        { type: 'p', text: '條件讓使用者告訴模型要什麼。範例把六段旋律分成「輕快」與「安靜」兩類；選了條件，模型就只數那一類的範例。給定開頭，則是讓模型從指定的前兩個音接下去：' },
        { type: 'example', id: 'gen15-x-condition' },
        { type: 'table', head: ['只看前 1 個音：Sol 之後選 Mi 的機率', '機率'], rows: [['不指定條件', '0.36'], ['條件「輕快」', '0.44'], ['條件「安靜」', '0（只會接 Fa）']] },
        { type: 'p', text: '「安靜」的三段範例裡，Sol 之後都接 Fa，所以選了這個條件，Sol 之後一定是 Fa。條件把可能性縮小到符合要求的那一部分，和 GEN10 的條件生成是同一個想法。溫度也和 GEN01 一樣：溫度 0.5 時，不指定條件下 Sol 之後選 Mi 的機率從 0.36 升到 0.52；溫度 2 時降到 0.28。' },
        { type: 'table', head: ['條件', '怎麼給模型', '常見的用途'], rows: [
          ['文字', '用文字編碼器把「輕快的木吉他，適合早晨」變成向量', '描述風格、樂器、情緒'],
          ['旋律', '哼一段或給一段音檔，抽出每個時間點的音高，當作要跟著走的路線', '保留主旋律，換編曲'],
          ['節奏', '給速度（每分鐘幾拍）與拍子的位置，或一段鼓聲', '配合影片剪輯點、舞蹈'],
          ['開頭', '給一段既有的音訊，讓模型接下去', '延長一首曲子、做變奏'],
        ] },
      ],
    },
    {
      id: 'gen15-diffusion', title: '另一條路：一次畫出整張頻譜',
      blocks: [
        { type: 'p', text: '音樂也可以不一個接一個做，而是像 GEN05 的圖一樣，一次生成整張頻譜：橫軸是時間，縱軸是音高，亮的地方是有聲音的頻率。下面用 8×8 的燈當成很小的頻譜，從雜訊一步一步走回四種樣子：往上的音階、往下的音階、和弦和鼓點。' },
        { type: 'example', id: 'gen15-x-spectrogram' },
        { type: 'p', text: '和弦是幾條同時亮著的橫線，鼓點是一下子所有頻率都亮的直線，音階則是斜線。畫完的頻譜再交給 GEN14 的聲碼器變成聲音。兩種做法各有長處：' },
        { type: 'table', head: ['', '音訊 token 自回歸', '頻譜擴散'], rows: [
          ['怎麼生成', '一個 token 接一個 token', '整段一起，從雜訊一步步變清楚'],
          ['長度', '可以一直接下去，也可以邊做邊播', '通常固定長度，要更長就分段再接'],
          ['整段的結構', '要靠夠長的上下文才記得住', '同一段裡前後一起決定，比較一致'],
          ['局部修改', '比較難，只能從某處重新往下接', '可以像 GEN12 用遮罩只重畫一段'],
          ['常見的問題', '越來越偏、重複同一小段', '分段接起來的地方不連貫、細節模糊'],
        ] },
        { type: 'callout', tone: 'note', title: '兩者常常一起用', text: '有些系統先用自回歸模型決定整體的段落與旋律，再用擴散補上音色細節；也有系統在音訊 token 的潛在空間裡做擴散。名稱不重要，重要的是知道每一步在決定什麼。' },
      ],
    },
    {
      id: 'gen15-defects', title: '聽出常見的問題',
      blocks: [
        { type: 'p', text: '生成的音樂常常前五秒很好，整首聽完才發現問題。檢查時要完整聽完，並注意下面幾類：' },
        { type: 'table', head: ['聽到什麼', '可能的原因', '可以試什麼'], rows: [
          ['中途像換了一首歌，副歌沒有回來', '上下文不夠長，記不得前面的段落', '縮短長度；給段落安排或旋律條件'],
          ['同一小段一直重複', '取樣太保守，或模型卡在某個常見的模式', '提高溫度；換種子'],
          ['速度或調性慢慢偏掉', '分段生成時誤差累積', '給節奏條件；每段都給同樣的調與速度'],
          ['高音悶悶的、像隔著一層布', '編解碼器的位元率太低，細節被丟掉', '換用碼本層數較多的設定'],
          ['金屬聲、沙沙聲', '聲碼器或解碼器的雜音', '換解碼器，或降低後處理的音量'],
          ['最後突然停掉', '模型在固定長度到了就停，沒有收尾', '要求有結尾的段落，或自己淡出'],
        ] },
        { type: 'p', text: '開頭那三首，第一首是長程結構的問題，第三首是重複與沒有收尾的問題。第二首的問題不一樣，在下一節。' },
      ],
    },
    {
      id: 'gen15-license', title: '訓練資料與授權',
      blocks: [
        { type: 'p', text: '回到「比較上下文」：看前 4 個音時，60 段裡有 43 段和某段範例一模一樣。模型看得越細、範例越少，就越容易直接把學過的東西吐出來。真實的模型範例多得多，但對很常見或重複出現的曲子，仍然可能做出幾乎一樣的段落。開頭第二首「和某首流行歌幾乎一樣」，就是這種情況。' },
        { type: 'list', items: ['訓練資料：模型用了哪些音樂來訓練，有沒有取得授權，各地法規與訴訟還在發展中。', '輸出的相似度：就算工具允許商用，生成的段落若和既有作品太像，仍可能侵權。', '藝人的聲音與風格：模仿特定歌手的聲音，牽涉 GEN14 談過的同意問題。', '平台條款：工具對生成內容的權利、能不能商用、要不要標示，各家規定不同。'] },
        { type: 'callout', tone: 'warning', title: '商用前先確認', text: '把生成的音樂放進產品或廣告之前，讀清楚工具的授權條款，保存提示詞與生成紀錄，並用辨識工具或人耳檢查是否和知名作品太像。不確定時，請有經驗的人或法律專業人士確認。' },
        { type: 'p', text: '回到開頭的配樂：30 秒很短，可以選一次生成整段的工具，給「輕快、木吉他、每分鐘 110 拍」這類條件，並要求有結尾；挑選時完整聽完，檢查重複與收尾，再確認授權條款與相似度。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen15-q-ar', prompt: '以音訊 token 自回歸生成音樂，每一步在做什麼？',
      options: ['一次畫出整張頻譜', '把整首歌從雜訊一步步變清楚', '看前面的 token，猜下一個 token 的機率，再抽一個', '從資料庫找一首最像的歌'],
      answer: 2, explanation: '自回歸就是一次一個：看已經有的部分，算出下一個的機率，抽一個接上，重複下去。',
    },
    {
      id: 'gen15-q-structure', prompt: '範例裡只看前 1 個音時，做出的旋律長度忽長忽短。最主要的原因是什麼？',
      options: ['模型不知道自己已經走到第幾個音', '溫度太高', '範例太多', '聲碼器太差'],
      answer: 0, explanation: '只看前一個音，模型只知道「這個音之後常接什麼」，看不到整段走到哪裡，所以不知道該在第 8 個音結束。',
    },
    {
      id: 'gen15-q-copy', prompt: '把上下文從 1 個音加到 4 個音，「照抄某段範例」的次數大增。這提醒我們什麼？',
      options: ['上下文越長一定越好', '照抄是因為溫度太低', '照抄只會發生在示意模型', '模型看得越細、資料越少，越容易直接重現學過的作品'],
      answer: 3, explanation: '上下文長到幾乎只對應一段範例時，模型只能照著它走。真實模型也可能重現常見的作品，所以要檢查相似度與授權。',
    },
    {
      id: 'gen15-q-condition', prompt: '你想保留自己哼的主旋律，只把編曲換成弦樂。最適合哪一種條件？',
      options: ['只用文字條件', '旋律條件', '提高溫度', '只給速度'],
      answer: 1, explanation: '旋律條件會抽出你哼的音高路線，要模型跟著走；文字再描述弦樂的編制。',
    },
    {
      id: 'gen15-q-diffusion', prompt: '要做一段固定 10 秒、而且之後只想重做中間 2 秒的音效。哪種做法比較方便？',
      options: ['頻譜擴散', '音訊 token 自回歸', '兩者一樣', '都做不到'],
      answer: 0, explanation: '頻譜擴散整段一起做，長度固定；也能像圖像修補一樣，用遮罩只重畫中間那一段。',
    },
    {
      id: 'gen15-q-license', prompt: '生成工具標示「可商用」，你做出的配樂卻和一首知名歌曲幾乎一樣。下面哪個做法最恰當？',
      options: ['既然可以商用，就直接用', '把速度調快一點就可以用', '不要使用，換一段並檢查相似度', '加上「AI 生成」標示就可以用'],
      answer: 2, explanation: '工具的商用許可不等於不會侵犯別人的作品。和既有作品太像時，換掉並重新檢查是最安全的做法。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'melody', ...MELODIES, id: 'gen15-x-melody', title: '一次接一個音', views: ['make', 'counts'], orders: [1, 2, 3, 4], temperatures: [1], tagged: false, openings: [], seed: 1,
        description: '換「看前面幾個音」和種子，看每一步的候選與機率。再切到「比較上下文」，看照抄、停不下來與長度。',
      },
      {
        type: 'melody', ...MELODIES, id: 'gen15-x-condition', title: '給一個條件，或給開頭', views: ['make'], orders: [1], temperatures: [1, 0.5, 2], tagged: true, openings: [0, 3], seed: 1,
        description: '選一個條件，看 Sol 之後的候選怎麼變；再給定開頭或換溫度，比較做出來的旋律。',
      },
      {
        type: 'diffusion', id: 'gen15-x-spectrogram', title: '一次畫出整張頻譜', views: ['steps', 'noise'], source: { pictures: SPECTROGRAMS }, spread: 0.1, schedules: ['linear'], levels: 100, steps: [20, 5, 50], stirs: [0], seed: 1,
        description: '從雜訊一步一步走回一張小頻譜。換步數與種子，看走回來的是音階、和弦還是鼓點。',
      } satisfies DiffusionExplorer,
    ],
    exercises: [
      {
        id: 'gen15-m-context', kind: 'table', title: '練習一：看多遠，就抄多少',
        statement: '在「一次接一個音」切到「比較上下文」，亂數種子改成 100。讀出 60 段裡的次數。',
        blanks: [
          { id: 'fits', label: '看前 1 個音：長度合乎範例', query: { of: 'sequence-end', explorer: MELODIES, way: { order: 1, temperature: 1 }, seed: 100, what: 'fits' }, answer: 3 },
          { id: 'three', label: '看前 3 個音：照抄某段範例', query: { of: 'sequence-end', explorer: MELODIES, way: { order: 3, temperature: 1 }, seed: 100, what: 'copies' }, answer: 15 },
          { id: 'four', label: '看前 4 個音：照抄某段範例', query: { of: 'sequence-end', explorer: MELODIES, way: { order: 4, temperature: 1 }, seed: 100, what: 'copies' }, answer: 47 },
        ],
        hints: ['種子要改成 100。', '照抄和長度合乎範例是不同的兩欄。'],
        explanation: '換了種子，形狀一樣：看得短，長度幾乎都不對；看得長，長度對了，卻多半是照抄。',
        mistakes: [
          { answer: { fits: '3', three: '22', four: '43' }, why: '這是種子 1 的結果，要把種子改成 100。' },
          { answer: { fits: '55', three: '39', four: '13' }, why: '這是「新的一段」那一欄，題目問的是長度合乎範例與照抄。' },
        ],
      },
      {
        id: 'gen15-m-condition', kind: 'table', title: '練習二：條件與溫度怎麼改變機率',
        statement: '在「給一個條件，或給開頭」的表裡，找出 Sol 之後的機率。表上是百分比，請寫成 0 到 1 的小數，到小數第二位即可。',
        blanks: [
          { id: 'light', label: '條件「輕快」，溫度 1：Sol 之後選 La', query: { of: 'next-chance', tunes: TUNES, context: ['Sol'], token: 'La', temperature: 1, tag: '輕快' }, answer: 0.3333, tolerance: 0.01 },
          { id: 'quiet', label: '條件「安靜」，溫度 1：Sol 之後選 Fa', query: { of: 'next-chance', tunes: TUNES, context: ['Sol'], token: 'Fa', temperature: 1, tag: '安靜' }, answer: 1, tolerance: 0.01 },
          { id: 'hot', label: '不指定條件，溫度 2：Sol 之後選 Mi', query: { of: 'next-chance', tunes: TUNES, context: ['Sol'], token: 'Mi', temperature: 2 }, answer: 0.2799, tolerance: 0.01 },
        ],
        hints: ['表格「每一步怎麼選」的第三欄是候選與機率。', '換了條件或溫度，要找到「前面看到」是 Sol 的那一列；找不到就換種子。'],
        explanation: '「輕快」的範例裡 Sol 之後有 4 次 Mi、3 次 La、1 次 Sol、1 次結束，La 是 3/9。「安靜」的範例裡 Sol 之後只有 Fa。溫度 2 把每個次數開根號再算比例，Mi 從 0.36 降到 0.28。',
        mistakes: [
          { answer: { light: '0.27', quiet: '0.18', hot: '0.36' }, why: '這是不指定條件、溫度 1 的機率。前兩格要選條件，第三格要把溫度改成 2。' },
          { answer: { light: '33.33', quiet: '100', hot: '27.99' }, why: '這些是百分比，要寫成 0 到 1 的小數。' },
        ],
      },
      {
        id: 'gen15-m-choose', kind: 'classify', title: '練習三：選一種做法',
        statement: '每個需求最先考慮哪一種做法？',
        categories: ['音訊 token 自回歸', '頻譜擴散', '加上旋律或節奏條件', '先確認授權再決定'],
        items: [
          { id: 'gen15-f-live', text: '直播時要一直有背景音樂，播多久不知道', answer: 0, why: '自回歸可以一直接下去，也能邊做邊播。' },
          { id: 'gen15-f-fix', text: '一段 8 秒的音效，只有中間的爆炸聲要重做', answer: 1, why: '頻譜擴散長度固定，可以用遮罩只重畫一段。' },
          { id: 'gen15-f-cut', text: '配樂的重拍要對準影片的每個剪接點', answer: 2, why: '節奏條件可以指定速度與拍子的位置。' },
          { id: 'gen15-f-hum', text: '客戶哼了一段主旋律，要做成完整的編曲', answer: 2, why: '旋律條件讓模型跟著哼的音高走。' },
          { id: 'gen15-f-ad', text: '要用「像某位知名歌手」的聲音做全國電視廣告', answer: 3, why: '牽涉藝人的聲音與作品，必須先確認同意與授權，才談技術。' },
        ],
        hints: ['先問：長度固定嗎？要不要邊做邊播？', '牽涉特定的人或作品嗎？'],
        explanation: '長度不定、要邊播用自回歸；固定長度、要局部重做用頻譜擴散；要跟著指定的旋律或拍子就加條件；牽涉特定的人或作品，先處理授權。',
        mistakes: [
          { answer: { 'gen15-f-live': '1', 'gen15-f-fix': '1', 'gen15-f-cut': '2', 'gen15-f-hum': '2', 'gen15-f-ad': '3' }, why: '頻譜擴散通常一次做固定長度，不適合長度不定、要一直播下去的直播。' },
          { answer: { 'gen15-f-live': '0', 'gen15-f-fix': '1', 'gen15-f-cut': '2', 'gen15-f-hum': '2', 'gen15-f-ad': '2' }, why: '模仿特定歌手的聲音，技術上做得到，但要先取得同意與授權。' },
        ],
      },
    ],
  },
};
