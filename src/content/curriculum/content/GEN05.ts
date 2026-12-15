import type { LessonContent } from '../schema';
import type { DiffusionExplorer, Drawn } from '@/lib/ml/generate';
import type { ScheduleName } from '@/lib/ml/diffusion';
import { mulberry32 } from '@/lib/llm/prng';
import { normal, roundTo } from '@/lib/ml/strict';

/**
 * GEN05 擴散模型. A simulation lesson on the diffusion explorer (ENG-GEN2, GE3), without Python. Nothing is trained in it:
 * with four 8×8 pictures, or 24 points, the best guess of what is behind the noise can be worked out on the spot, which a
 * real network has to learn; the lesson says so. Steps are counted on the points: a picture's distance from the nearest
 * example is mostly the examples' own spread. Every number in the prose is src/lib/ml/diffusion.ts's
 * (tests/gen05-facts.test.ts recomputes them).
 */
/** Four pictures of 8×8 lamps; GEN12 edits the same ones. */
export const SIGNS: Drawn[] = [
  { label: '0', art: '00000000/00999900/09000090/09000090/09000090/09000090/00999900/00000000' },
  { label: '1', art: '00099000/00909000/00009000/00009000/00009000/00009000/00999990/00000000' },
  { label: '5', art: '00000000/09999990/09000000/09999900/00000090/00000090/09999900/00000000' },
  { label: '叉', art: '90000009/09000090/00900900/00099000/00099000/00900900/09000090/90000009' },
];
const HOMES = [[1.2, 0.4], [-1, 1.1], [0.1, -1.4]];
const points = (() => { const next = mulberry32(7); return Array.from({ length: 24 }, (_, i) => ({ kind: i % 3, at: HOMES[i % 3].map(v => roundTo(v + 0.16 * normal(next), 2)) as [number, number] })); })();
const pictures = { type: 'diffusion', source: { pictures: SIGNS }, spread: 0.1, levels: 100, stirs: [0], seed: 1 } satisfies Partial<DiffusionExplorer>;
const BOTH: ScheduleName[] = ['linear', 'cosine'];
/** Three islands of points on a plane; GEN06 and GEN07 walk to the same ones. */
export const ISLANDS = { source: { points, kinds: ['甲島', '乙島', '丙島'] }, spread: 0.1 };
const plane = { ...ISLANDS, levels: 100 } satisfies Partial<DiffusionExplorer>;

export const GEN05: LessonContent = {
  lessonId: 'GEN05',
  motivation: '電視收訊不好時，畫面會蓋滿雪花。如果只有一點雪花，你還看得出主角是誰；雪花愈多，愈只能猜；到最後整個螢幕都是雜訊，什麼也看不出來。擴散模型把這件事倒過來做：它先學會「看著有雪花的畫面，猜雪花是哪些」，再從一個完全是雜訊的畫面開始，猜一點、去掉一點、再猜、再去掉，最後出現一張從來沒有過的圖。許多圖像生成工具都用這個方法。本課用四張小圖案和平面上的點，一步一步看雜訊怎麼加上去、模型在猜什麼，以及為什麼要走那麼多步。',
  sections: [
    {
      id: 'gen05-forward', title: '前向加噪：一步步變成雪花',
      blocks: [
        { type: 'p', text: '前向加噪（forward process）把一張乾淨的圖，分成很多級，逐級加上雜訊。本課用 100 級，第 0 級是原圖，第 100 級幾乎是純雜訊。每個像素都照同一個式子：有雜訊的值 ＝ 訊號 × 原本的值 ＋ 雜訊量 × ε，ε 是從標準常態分布抽的亂數。' },
        { type: 'p', text: '每升一級，訊號變小一點，雜訊量變大一點。圖案的亮度用 −1（暗）到 1（亮）表示，這樣訊號乘成 0 的時候，會回到正中間，不會偏暗或偏亮。移動拉桿，看到第幾級就認不出來了：' },
        { type: 'example', id: 'gen05-x-noise' },
        { type: 'table', head: ['第幾級（線性排程）', '訊號', '雜訊量', '一個原本是 1 的像素，ε ＝ −0.5'], rows: [['0', '1', '0', '1'], ['10', '0.951', '0.31', '0.8'], ['30', '0.63', '0.776', '0.24'], ['50', '0.272', '0.962', '−0.21'], ['100', '0.005', '1', '−0.5']] },
        { type: 'p', text: '這個方向完全不用學，只是照公式加亂數。而且不必真的一級一級走：有了某一級的訊號和雜訊量，一次就能算出那一級的樣子。訓練時就靠這個捷徑。' },
      ],
    },
    {
      id: 'gen05-predict', title: '網路在猜什麼：雜訊預測',
      blocks: [
        { type: 'p', text: '反向的路就難了：只看到有雪花的圖，要怎麼知道原圖？擴散模型訓練一個網路，給它有雜訊的圖和「這是第幾級」，要它說出剛才加進去的 ε，這叫雜訊預測（noise prediction）。猜出 ε，就等於猜出原圖，因為把式子倒過來就好：原本的值 ＝（有雜訊的值 − 雜訊量 × ε）÷ 訊號。' },
        { type: 'p', text: '例如訊號 0.8、雜訊量 0.6，看到的值是 0.5，網路猜 ε ＝ −0.5，原本的值就是（0.5 ＋ 0.3）÷ 0.8 ＝ 1。' },
        { type: 'p', text: '雜訊太多時，背後可能是好幾張不同的圖，網路不可能猜中。這時誤差最小的答案，是把每一種可能，依機率加權平均。下面換不同的級數，看「猜測的乾淨圖」什麼時候清楚、什麼時候糊成一團：' },
        { type: 'example', id: 'gen05-x-guess' },
        { type: 'table', head: ['範例「0」，種子 1', '是 0 的可能性', '是 1', '是 5', '是叉', '猜測離原圖多遠'], rows: [['第 30 級', '100%', '0%', '0%', '0%', '0.063'], ['第 50 級', '89.74%', '0.38%', '9.86%', '0.01%', '0.666'], ['第 60 級', '62.61%', '6.39%', '29.3%', '1.7%', '2.303'], ['第 80 級', '31.11%', '21.72%', '28.81%', '18.37%', '4.652'], ['第 100 級', '25.72%', '24.61%', '25.53%', '24.15%', '5.251']] },
        { type: 'p', text: '第 30 級看起來已經很花，答案仍然很確定。到了第 60 級，開始分不清是 0 還是 5，因為它們有很多地方一樣。第 100 級，四張各佔四分之一，猜出來的是四張疊在一起的平均圖。這就是為什麼不能從純雜訊一步跳到乾淨的圖：一步得到的只會是平均。' },
        { type: 'callout', tone: 'note', title: '這裡沒有訓練網路', text: '本課的範例只有四張，所以「最好的猜測」可以直接算出來，畫面上的就是它。真正的擴散模型有幾百萬張圖，算不完，只能訓練一個很大的網路去接近這個答案。也因為網路只是接近，它才會畫出訓練資料裡沒有的新圖；本課的小模型只會走回那四張附近。' },
      ],
    },
    {
      id: 'gen05-train', title: '怎麼訓練：隨機一級，猜雜訊',
      blocks: [
        { type: 'list', ordered: true, items: ['隨便拿一張訓練圖。', '隨便選一級，例如第 37 級。', '抽一張雜訊 ε，用公式一次算出第 37 級的樣子。', '把它和「37」交給網路，請它猜 ε。', '損失就是猜的和真的 ε 相差多少，平方後平均。依梯度調整網路，再換下一張。'] },
        { type: 'p', text: '所有的級數共用同一個網路，所以一定要告訴它現在是第幾級：第 5 級只要修掉一點小顆粒，第 95 級則要從幾乎全是雜訊的畫面裡，猜出大致的構圖。' },
        { type: 'p', text: '和 GAN 不同，這裡只有一個網路、一個固定的目標，沒有對手，所以訓練穩定得多。目標又要求每一張訓練圖都要猜得好，少掉某一種圖，損失就會變高，種類因此比較不會遺漏。' },
      ],
    },
    {
      id: 'gen05-reverse', title: '反向去噪：從純雜訊走回一張圖',
      blocks: [
        { type: 'p', text: '生成時從一張純雜訊開始，重複同樣的一步。這叫反向去噪（reverse process），也叫取樣：' },
        { type: 'list', ordered: true, items: ['請網路猜目前畫面裡的 ε。', '倒推出「猜測的乾淨圖」。', '不要直接用它，只往前走一小步：用下一級的訊號和雜訊量，把猜測的乾淨圖和剛才的 ε 重新混合。', '到了比較乾淨的一級，再猜一次。重複到第 0 級。'] },
        { type: 'p', text: '每走一步，畫面就清楚一點，下一次的猜測也更有把握。先看 20 步的版本，一步一步按，注意「猜測的乾淨圖」和下方的可能性怎麼變：' },
        { type: 'example', id: 'gen05-x-steps' },
        { type: 'table', head: ['種子 1，一共 20 步', '第幾級', '是 0', '是 1', '是 5', '是叉'], rows: [['第 0 步', '100', '25.71%', '24.61%', '25.52%', '24.16%'], ['第 5 步', '75', '33.14%', '20.18%', '30.75%', '15.94%'], ['第 8 步', '60', '48.52%', '9.26%', '38.85%', '3.38%'], ['第 10 步', '50', '61.54%', '1.36%', '37.02%', '0.09%'], ['第 12 步', '40', '83.13%', '0.01%', '16.86%', '0%'], ['第 15 步', '25', '100%', '0%', '0%', '0%']] },
        { type: 'p', text: '一開始四張都有可能，走到一半只剩 0 和 5 在競爭，第 15 步已經確定是 0。前段決定大致是什麼，後段只是修細節。最後是哪一張，由一開始的雜訊決定：種子 2 走到叉，種子 4 走到 1，種子 3 走到 5。' },
        { type: 'p', text: '有的取樣方法每走一步，會再補一點新的雜訊，叫 DDPM；另一種不補，同一個起點永遠走到同一張圖，叫 DDIM。下一個探索器可以切換兩種。' },
      ],
    },
    {
      id: 'gen05-schedule', title: '雜訊排程：每一級要加多少',
      blocks: [
        { type: 'p', text: '雜訊排程（noise schedule）決定每一級的訊號和雜訊量。上面用的是線性排程，每一級新加的雜訊量，平穩地增加。它有一個缺點：到了第 60 級，訊號只剩 0.152，後面四成的級數幾乎都是雜訊，走那些步沒有什麼收穫。' },
        { type: 'p', text: '餘弦排程讓訊號慢慢消失，中間那幾級還看得出東西，每一步的工作比較平均：' },
        { type: 'table', head: ['第幾級', '線性：訊號', '餘弦：訊號'], rows: [['25', '0.727', '0.92'], ['50', '0.272', '0.703'], ['60', '0.152', '0.584'], ['75', '0.051', '0.38'], ['90', '0.013', '0.155']] },
        { type: 'p', text: '哪一種比較好，和資料有關。大圖的相鄰像素很像，同樣的雜訊蓋不住構圖，所以常常需要更強的雜訊。訓練和取樣要用同一套訊號與雜訊量，不能訓練用一種、取樣時換另一種，否則網路看到的「第 60 級」，就不是它學過的樣子。' },
      ],
    },
    {
      id: 'gen05-steps', title: '取樣步數：要走幾步才夠',
      blocks: [
        { type: 'p', text: '取樣步數是從純雜訊到成品，一共呼叫幾次網路。訓練分 100 級，取樣時可以只挑其中幾級，例如 10 步就是走第 100、90、80……0 級。步數少，每一步跨得大，就得太早相信還很模糊的猜測。' },
        { type: 'p', text: '下面的資料換成平面上的 24 個點，分成三座島，這樣看得到整條路。先走 10 步看路徑，再切到「要走幾步」：每一格從 60 份純雜訊開始，算終點離最近的範例平均多遠。' },
        { type: 'example', id: 'gen05-x-plane' },
        { type: 'table', head: ['步數（不加新雜訊，種子 1 起）', '線性排程', '餘弦排程'], rows: [['1', '0.88', '0.88'], ['2', '0.821', '0.497'], ['3', '0.58', '0.284'], ['5', '0.319', '0.134'], ['10', '0.122', '0.086'], ['20', '0.081', '0.086'], ['50', '0.089', '0.094']] },
        { type: 'p', text: '只走 1 步，答案是三座島的平均，落在海中間，哪一座島都不是。步數增加，很快就靠近島上；到了 10 或 20 步之後，再多也沒有明顯的差別，因為範例本身就有一點寬度，結果本來就會散在點的旁邊。步數少的時候，餘弦排程比線性好很多。' },
        { type: 'p', text: '速度則和步數成正比：50 步就要跑 50 次網路，是 5 步的十倍時間。所以實際使用時，會找一個「再多也看不出差別」的步數，而不是愈多愈好。也有專門的方法，訓練模型用 1 到 4 步，就做到原本幾十步的效果。' },
        { type: 'callout', tone: 'tip', title: '三個旋鈕', text: '起點的種子，決定最後是哪一張。步數，決定要花多少時間、猜測準不準。排程，決定這些步數花在哪裡。結果不滿意時，先換種子，再加步數；步數已經很多還是不好，問題就在模型，不在取樣。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen05-q-forward', prompt: '前向加噪的過程，需要訓練什麼？',
      options: ['一個負責加雜訊的網路', '每一級各一個網路', '什麼都不用，照公式加亂數就好', '一個判別器'],
      answer: 2, explanation: '前向只是把原圖和亂數依訊號、雜訊量混合。要學的是反方向：看著有雜訊的圖，猜加了什麼雜訊。',
    },
    {
      id: 'gen05-q-output', prompt: '訓練雜訊預測的網路時，輸入和正確答案分別是什麼？',
      options: ['輸入有雜訊的圖和級數，答案是加進去的雜訊', '輸入純雜訊，答案是乾淨的圖', '輸入乾淨的圖，答案是它的標籤', '輸入兩張圖，答案是哪一張是真的'],
      answer: 0, explanation: '雜訊是我們自己加的，所以答案是已知的，不需要人工標記。級數也要給，因為每一級的雜訊量不同。',
    },
    {
      id: 'gen05-q-one', prompt: '從純雜訊只走一步就直接輸出，最可能得到什麼？',
      options: ['一張清楚但隨機的圖', '完全的黑色', '和起點一樣的雜訊', '所有可能的圖平均起來，一團模糊'],
      answer: 3, explanation: '純雜訊背後什麼都有可能，誤差最小的猜測就是平均。要先走一小步，讓可能性變少，下一次的猜測才會更清楚。',
    },
    {
      id: 'gen05-q-early', prompt: '取樣的前段（雜訊很多）和後段（雜訊很少），各自決定什麼？',
      options: ['前段決定細節，後段決定構圖', '前段決定大致的內容和構圖，後段修細節', '兩段做的事完全一樣', '前段不重要，可以省略'],
      answer: 1, explanation: '雜訊多時只看得出大概，可能性就在這時收斂；雜訊少時內容已經確定，只剩小地方要修。',
    },
    {
      id: 'gen05-q-steps', prompt: '同一個模型，10 步要 2 秒。改成 50 步，時間和結果大約會怎樣？',
      options: ['約 10 秒；結果可能好一點，也可能看不出差別', '還是 2 秒，因為網路一樣大', '約 10 秒；品質一定是五倍', '約 0.4 秒；結果變差'],
      answer: 0, explanation: '每一步都要跑一次網路，時間和步數成正比。品質則會飽和，超過某個步數就看不出差別。',
    },
    {
      id: 'gen05-q-seed', prompt: '用不補新雜訊的 DDIM，同一個種子、同樣的步數跑兩次。結果會怎樣？',
      options: ['兩張完全無關', '第二次比較清楚', '兩張相同，因為起點相同，中間也沒有新的亂數', '只有顏色不同'],
      answer: 2, explanation: '亂數只用在起點。想重做同一張圖，就記下種子和其他設定；想要不同的圖，就換種子。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        ...pictures, id: 'gen05-x-noise', title: '加到第幾級就認不出來？', views: ['noise'], schedules: BOTH, steps: [20],
        description: '選一張範例，移動級數。也可以換排程，看同一級的雪花差多少。',
      },
      {
        ...pictures, id: 'gen05-x-guess', title: '看著雪花，猜原圖', views: ['guess', 'noise'], schedules: ['linear'] as ScheduleName[], steps: [20],
        description: '左邊是有雜訊的圖，右邊是最好的猜測。級數愈高，表格裡的可能性愈分散。',
      },
      {
        ...pictures, id: 'gen05-x-steps', title: '從雪花走回一張圖', views: ['steps'], schedules: ['linear'] as ScheduleName[], steps: [20, 5, 50],
        description: '按「下一步」，或拖動拉桿來回看。換種子，就會走到不同的圖案。',
      },
      {
        type: 'diffusion', id: 'gen05-x-plane', title: '三座島，要走幾步才上岸', views: ['steps', 'counts', 'schedules'], ...plane, schedules: ['linear', 'cosine'], steps: [10, 1, 2, 3, 5, 20, 50], stirs: [0, 1], seed: 1,
        description: '圓圈是目前的位置，叉是猜測的終點。比較不同的步數、排程，以及每一步要不要補新的雜訊。',
      },
    ],
    exercises: [
      {
        id: 'gen05-m-mix', kind: 'table', title: '練習一：加上雜訊，再倒推回來',
        statement: '某一級的訊號是 0.8，雜訊量是 0.6。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'a', label: '原本是 −1，ε ＝ 1，加噪之後', query: { of: 'noised', clean: -1, level: { signal: 0.8, noise: 0.6 }, draw: 1 }, answer: -0.2, tolerance: 0.001 },
          { id: 'b', label: '原本是 1，ε ＝ 0.5，加噪之後', query: { of: 'noised', clean: 1, level: { signal: 0.8, noise: 0.6 }, draw: 0.5 }, answer: 1.1, tolerance: 0.001 },
          { id: 'c', label: '看到 0.2，網路猜 ε ＝ 1，原本的值是', query: { of: 'cleaned', x: 0.2, level: { signal: 0.8, noise: 0.6 }, noise: 1 }, answer: -0.5, tolerance: 0.001 },
        ],
        hints: ['加噪：訊號 × 原本的值 ＋ 雜訊量 × ε。', '倒推：先減掉雜訊量 × ε，再除以訊號。'],
        explanation: '−0.8 ＋ 0.6 ＝ −0.2；0.8 ＋ 0.3 ＝ 1.1；（0.2 − 0.6）÷ 0.8 ＝ −0.5。加噪後的值可以超過 1，這很正常。第三格得到 −0.5，不是 −1 也不是 1，表示網路還沒有把握。',
        mistakes: [
          { answer: { a: '-0.2', b: '1.1', c: '-0.32' }, why: '第三格把除以訊號做成乘以訊號了。' },
          { answer: { a: '0', b: '1.5', c: '-0.8' }, why: '忘了乘上訊號和雜訊量，直接把數字相加減。' },
        ],
      },
      {
        id: 'gen05-m-step', kind: 'table', title: '練習二：走一步',
        statement: '目前這一級的訊號是 0.6、雜訊量是 0.8，某個像素是 1。網路猜 ε ＝ 0.5。下一級的訊號是 0.8、雜訊量是 0.6，不補新的雜訊。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'clean', label: '猜測的乾淨值', query: { of: 'cleaned', x: 1, level: { signal: 0.6, noise: 0.8 }, noise: 0.5 }, answer: 1, tolerance: 0.001 },
          { id: 'next', label: '走到下一級之後，這個像素的值', query: { of: 'stepped', x: 1, from: { signal: 0.6, noise: 0.8 }, to: { signal: 0.8, noise: 0.6 }, noise: 0.5 }, answer: 1.1, tolerance: 0.001 },
          { id: 'stop', label: '一共 100 級，分 5 步走完，走了 2 步之後在第幾級', query: { of: 'visited', steps: 5, levels: 100, stop: 2 }, answer: 60 },
        ],
        hints: ['先倒推乾淨值，再用下一級的訊號和雜訊量重新混合，ε 用同一個。', '5 步走完 100 級，每一步走 20 級，從 100 往下。'],
        explanation: '（1 − 0.4）÷ 0.6 ＝ 1。再混合：0.8 × 1 ＋ 0.6 × 0.5 ＝ 1.1。級數是 100、80、60，走兩步在第 60 級。',
        mistakes: [
          { answer: { clean: '1', next: '1', stop: '60' }, why: '第二格直接用了乾淨值。一步只走到下一級，那裡還有雜訊。' },
          { answer: { clean: '1', next: '1.1', stop: '40' }, why: '級數從 100 往下數，不是從 0 往上數。' },
        ],
      },
      {
        id: 'gen05-m-count', kind: 'table', title: '練習三：步數與排程',
        statement: '在「三座島，要走幾步才上岸」切到「要走幾步」，選「不加（DDIM）」，把亂數種子改成 100，讀出表格。（誤差 0.005 以內都算對。）',
        blanks: [
          { id: 'l3', label: '3 步，線性', query: { of: 'miss', explorer: { ...plane, seed: 100 }, schedule: 'linear', steps: 3, stir: 0 }, answer: 0.487, tolerance: 0.005 },
          { id: 'c3', label: '3 步，餘弦', query: { of: 'miss', explorer: { ...plane, seed: 100 }, schedule: 'cosine', steps: 3, stir: 0 }, answer: 0.184, tolerance: 0.005 },
          { id: 'l20', label: '20 步，線性', query: { of: 'miss', explorer: { ...plane, seed: 100 }, schedule: 'linear', steps: 20, stir: 0 }, answer: 0.073, tolerance: 0.005 },
        ],
        hints: ['先切到「要走幾步」，才看得到整張表。', '列是步數，欄是排程。'],
        explanation: '換了 60 份起點，每個數字都變了一點，結論沒有變：步數少的時候，餘弦排程離島近得多；到了 20 步，線性也追上來了。',
        mistakes: [
          { answer: { l3: '0.58', c3: '0.284', l20: '0.081' }, why: '這是種子 1 的結果，要把種子改成 100。' },
          { answer: { l3: '0.184', c3: '0.487', l20: '0.073' }, why: '兩種排程的欄位對調了。' },
        ],
      },
      {
        id: 'gen05-m-when', kind: 'classify', title: '練習四：這是哪一個階段做的事？',
        statement: '下面每件事，發生在前向加噪、訓練，還是取樣？',
        categories: ['前向加噪', '訓練網路', '取樣（生成）'],
        items: [
          { id: 'gen05-w-formula', text: '照公式把原圖和亂數混合，得到第 40 級的樣子', answer: 0, why: '只是公式，沒有網路參與。' },
          { id: 'gen05-w-loss', text: '比較網路猜的雜訊和真正加進去的雜訊，調整權重', answer: 1, why: '有損失、有調整權重，就是訓練。' },
          { id: 'gen05-w-pure', text: '從一張純雜訊開始，連續呼叫網路 30 次', answer: 2, why: '沒有原圖，也不改權重，只用網路一步步去雜訊。' },
          { id: 'gen05-w-random', text: '隨機選一級，讓網路練習那一級的題目', answer: 1, why: '每次練習選不同的級數，同一個網路才會處理所有的級數。' },
          { id: 'gen05-w-count', text: '把步數從 50 改成 10，出圖變快', answer: 2, why: '步數是取樣時的選擇，不用重新訓練。' },
        ],
        hints: ['有沒有改權重？有，就是訓練。', '有沒有原圖？生成時沒有。'],
        explanation: '前向只有公式；訓練會用到前向的結果，再調整權重；取樣從純雜訊開始，權重不變。步數和種子都是取樣時才決定的。',
        mistakes: [
          { answer: { 'gen05-w-formula': '1', 'gen05-w-loss': '1', 'gen05-w-pure': '2', 'gen05-w-random': '1', 'gen05-w-count': '1' }, why: '混合亂數只是公式；改步數也不用重新訓練。' },
          { answer: { 'gen05-w-formula': '2', 'gen05-w-loss': '1', 'gen05-w-pure': '0', 'gen05-w-random': '0', 'gen05-w-count': '2' }, why: '加雜訊是前向，從純雜訊走回來是取樣，兩個方向記反了。' },
        ],
      },
    ],
  },
};
