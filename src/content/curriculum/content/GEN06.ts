import type { LessonContent } from '../schema';
import type { FlowExplorer, WarpExplorer } from '@/lib/ml/generate';
import { ISLANDS } from './GEN05';

/**
 * GEN06 流模型與 Flow Matching. An analysis lesson on the flow explorers (ENG-GEN3, GE5), without Python. Nothing is
 * trained: the first flow's velocity is worked out from 24 points, the rectified one's from 400 pairs the first one made.
 * The lesson does not say that flow matching's ways are straight: each training line is, the way really taken is not
 * until the pairs are made again. Every number in the prose is the engine's (tests/gen06-facts.test.ts recomputes them).
 */
const layers: WarpExplorer['layers'] = [
  { label: '拉寬 3 倍', layer: { scale: 3, shift: 0 } },
  { label: '−1 以下縮成 0.3 倍', layer: { bend: -1, below: 0.3, above: 1 } },
  { label: '1 以上縮成 0.3 倍', layer: { bend: 1, below: 1, above: 0.3 } },
];
const plane = { ...ISLANDS, seed: 1 } satisfies Partial<FlowExplorer>;
const HUNDRED = { ...ISLANDS, seed: 100 };

export const GEN06: LessonContent = {
  lessonId: 'GEN06',
  motivation: '從家裡到學校，可以每到一個路口就重新猜方向，也可以一出門就知道該往哪裡走。擴散模型比較像前者，要走很多小步。如果能把路修直，是不是一步就能到？本課看兩種「流」：一種是每一步都能倒著走回去的轉換，因此能算出精確的機率；另一種是學習「每個位置該往哪裡走、走多快」，也就是 flow matching。你會看到一件常被說錯的事：flow matching 練習用的線是直的，實際走的路卻不一定直，還要多做一件事才會變直。',
  sections: [
    {
      id: 'gen06-invertible', title: '可逆轉換：走得過去，也走得回來',
      blocks: [
        { type: 'p', text: '生成模型都從簡單的亂數 z 出發，把它變成像資料的 x。GAN 的生成器和 VAE 的解碼器，通常沒辦法倒著走：看到一張圖，很難說它是哪個 z 變來的。流模型（flow model）規定每一層都是可逆轉換（invertible transform），也就是不同的 z 一定走到不同的 x，而且知道 x 就能算回 z。' },
        { type: 'p', text: '最簡單的可逆轉換是 x ＝ 2z ＋ 1，倒過來是 z ＝（x − 1）÷ 2。x ＝ z 的平方就不行，因為 1 和 −1 都會走到 1，回不去。把很多簡單的可逆轉換疊起來，還是可逆，卻能做出複雜的形狀。下面把一個數字送過三層，移動起點看它怎麼走：' },
        { type: 'example', id: 'gen06-x-warp' },
        { type: 'table', head: ['起點 z', '拉寬 3 倍之後', '三層之後', '倒著走回來'], rows: [['−1', '−3', '−1.6', '−1'], ['0', '0', '0', '0'], ['0.2', '0.6', '0.6', '0.2'], ['1', '3', '1.6', '1']] },
      ],
    },
    {
      id: 'gen06-change', title: '變數變換：密度要除以拉寬的倍數',
      blocks: [
        { type: 'p', text: '把上面的探索器切到「密度怎麼變」。密度可以想成「這附近有多擠」。原本的 z 是一座鐘形的山，中間最擠。經過三層之後變成兩座山，中間反而低下去了。' },
        { type: 'p', text: '原因很單純：點的數量沒有變，只是位置被拉開或擠近。同一群點被拉寬 3 倍，擁擠程度就剩三分之一。所以 x 的密度 ＝ z 的密度 ÷ 這裡拉寬的倍數。這叫變數變換（change of variables）。疊了很多層時，把每一層的倍數乘起來就好。' },
        { type: 'table', head: ['起點 z', 'z 的密度', '一共拉寬幾倍', 'x', 'x 的密度'], rows: [['0', '0.399', '3', '0', '0.133'], ['0.5', '0.352', '0.9', '1.15', '0.391'], ['1', '0.242', '0.9', '1.6', '0.269'], ['1.5', '0.13', '0.9', '2.05', '0.144']] },
        { type: 'p', text: '這就是流模型最特別的能力：給它任何一筆資料，都能算出精確的密度，不是估計值。訓練時也直接用它：調整每一層，讓訓練資料的密度愈高愈好。VAE 只能算一個下限，GAN 完全不給密度。' },
        { type: 'p', text: '代價也來自可逆。資料有幾個數字，中間每一層就要有幾個數字，不能先壓縮成一小段。每一層還要設計成容易倒著算、拉寬的倍數也容易算，所以能用的網路受到很多限制。資料是很多個數字時，「倍數」改成體積放大的倍數，道理一樣。' },
        { type: 'callout', tone: 'note', title: '密度不是機率', text: '密度可以大於 1，要乘上一段寬度才是機率。比較兩筆資料哪一筆比較常見時，比密度就夠了。這三層用的是會轉折的直線，所以曲線有尖角；真正的流用平滑的轉換。' },
      ],
    },
    {
      id: 'gen06-velocity', title: '速度場：每個位置都有一支箭頭',
      blocks: [
        { type: 'p', text: '換一個想法：不要設計一層一層的轉換，而是在整個平面畫滿箭頭，告訴每個位置「往哪裡走、走多快」。箭頭還會隨時間改變。這叫速度場（velocity field）。生成時把純雜訊放進去，順著箭頭走一段時間，就到了資料那邊。' },
        { type: 'p', text: '本課和 GEN05 一樣，時間 1 是純雜訊，時間 0 是乾淨的資料。電腦沒辦法真的連續地走，只能一小步一小步：新的位置 ＝ 目前位置 − 速度 × 這一步的時間。例如在 0.5，速度是 3，走 0.5 的時間，就到 0.5 − 3 × 0.5 ＝ −1。一步跨多大，由步數決定；路是彎的，步子又大，就會衝出路面。' },
        { type: 'p', text: '只要箭頭畫得夠平滑，兩條路就不會在同一時間走到同一點，所以這樣的流也可逆：把時間倒著走，就回到原來的雜訊。精確的密度也算得出來，只是要沿路累加，比較慢。' },
      ],
    },
    {
      id: 'gen06-matching', title: 'Flow matching：照著直線練習',
      blocks: [
        { type: 'p', text: '箭頭要怎麼學？Flow matching 的做法是自己出題。拿一份雜訊和一筆資料，用直線連起來，這條線上每一點的速度都一樣，就是雜訊 − 資料：' },
        { type: 'list', ordered: true, items: ['隨便拿一筆資料，例如 −1。', '抽一份雜訊，例如 2。', '隨便選一個時間，例如 0.25，位置就是 0.75 × −1 ＋ 0.25 × 2 ＝ −0.25。', '把位置和時間交給網路，請它猜速度。正確答案是 2 −（−1）＝ 3。', '損失是猜的和答案差多少，平方後平均。調整網路，再換下一題。'] },
        { type: 'p', text: '和擴散模型的訓練幾乎一樣，只是答案從「加了什麼雜訊」換成「速度是多少」，混合的比例也換成直線。事實上，雜訊用常態分布時，兩者可以互相換算，是同一家人。Flow matching 的好處是式子簡單，也不必設計雜訊排程。' },
        { type: 'p', text: '每一題的線都是直的，那實際走的路呢？下面把 12 份雜訊隨機配上範例，用直線連起來：' },
        { type: 'example', id: 'gen06-x-lines' },
        { type: 'p', text: '種子 1 的 12 條線，相交了 16 次。在線的交叉口附近，有的題目說往左，有的說往右，網路只能回答平均，這和 GEN05 裡「猜出來的是平均圖」是同一件事。所以照著箭頭走的時候，一開始朝著三座島的中間去，走近了才轉向其中一座。練習用的線是直的，實際走的路是彎的。' },
      ],
    },
    {
      id: 'gen06-rectified', title: 'Rectified flow：重新配對，把路拉直',
      blocks: [
        { type: 'p', text: '問題出在隨機配對。那就換一種配法：用學好的第一個流，把每份雜訊送到它的終點，記下「這份雜訊，到那個終點」。接著用這些新的配對，再做一次 flow matching。這叫 rectified flow，重新配對的動作叫 reflow。' },
        { type: 'p', text: '在上面的探索器選「用第一個流重新配對」：一樣是種子 1，12 條線只相交 1 次。線幾乎不打架，平均就不會糊掉，走的路也就跟著變直。換幾個種子，次數會變，但重新配對後都少得多。' },
        { type: 'p', text: '下面比較四種走法。先看「實際走的路」，再切到「要走幾步」。每一種都從同樣的雜訊出發：' },
        { type: 'example', id: 'gen06-x-ways' },
        { type: 'table', head: ['60 條路，各走 10 步', '走的長度是直線的幾倍'], rows: [['擴散，加新雜訊（DDPM）', '5.41'], ['擴散，不加新雜訊（DDIM）', '1.085'], ['flow matching', '1.458'], ['rectified flow', '1.003']] },
        { type: 'p', text: 'DDPM 每一步都加新的亂數，所以左搖右晃，走了直線的五倍多。另外三種沒有新的亂數，路是固定的。在這份資料上，flow matching 的路甚至比 DDIM 還彎一點，所以「用了 flow matching，路就是直的」並不對。重新配對之後，才幾乎等於直線。' },
      ],
    },
    {
      id: 'gen06-steps', title: '路直了，一步就能到',
      blocks: [
        { type: 'p', text: '路愈直，步子就可以愈大。下面是終點離最近的範例平均多遠，走幾步就要呼叫幾次模型：' },
        { type: 'table', head: ['步數（種子 1 起）', 'flow matching', 'rectified flow', '擴散，不加新雜訊'], rows: [['1', '0.88', '0.185', '0.88'], ['2', '0.497', '0.144', '0.821'], ['3', '0.26', '0.13', '0.58'], ['5', '0.116', '0.126', '0.319'], ['10', '0.096', '0.125', '0.122'], ['50', '0.097', '0.124', '0.089']] },
        { type: 'p', text: '只走 1 步時，flow matching 和擴散一樣，都落在三座島中間的海上；rectified flow 已經上岸了。走 2、3 步時，flow matching 也比線性排程的擴散好。' },
        { type: 'p', text: '再看最後兩列：步數夠多時，rectified flow 反而輸給另外兩個。因為它學的是第一個流的終點，不是原本的資料，第一個流的誤差會留下來，自己再加上一點。所以重新配對是一種交換：用一點品質，換來少很多的步數。通常做一次就夠，做太多次，誤差會愈積愈多。' },
        { type: 'callout', tone: 'note', title: '這裡沒有訓練網路', text: '三座島只有 24 個點，第一個流的速度可以直接算出來；rectified flow 則是拿 400 組配對，用附近幾組的平均當作速度。真正的模型兩次都要訓練網路，資料也複雜得多，數字會不同，但「隨機配對會打架、重新配對會變直」的道理一樣。' },
      ],
    },
    {
      id: 'gen06-choose', title: '什麼時候用哪一種？',
      blocks: [
        { type: 'table', head: ['需求', '適合的做法', '原因'], rows: [
          ['要知道一筆資料有多不尋常', '一層層可逆的流模型', '密度是精確的，而且一次就算得出來'],
          ['從頭訓練一個圖像模型', 'flow matching 或擴散', '網路不受可逆的限制，訓練穩定'],
          ['出圖要很快，只能走幾步', '重新配對過的 rectified flow', '路直，步子可以很大'],
          ['已經有好用的擴散模型，速度也夠', '繼續用', '換方法要重新訓練，先試取樣器和步數'],
        ] },
        { type: 'p', text: '近年有些大型圖像模型，就是用直線配對加上很大的網路訓練的。要注意名稱：有些介紹只要用了直線配對，就叫 rectified flow，不一定真的做過重新配對。看到這個詞時，先確認它說的是哪一種，再判斷能不能只走一、兩步。' },
        { type: 'callout', tone: 'tip', title: '讀比較圖時先問三件事', text: '步數一樣嗎？走同樣多步，比較才公平。模型一樣大嗎？品質變好，可能只是因為網路變大。每一步加不加新的亂數？這會改變同一個種子的結果。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen06-q-invertible', prompt: '下面哪一個轉換，可以當作流模型的一層？',
      options: ['x ＝ z 的平方', 'x ＝ 0', 'x ＝ 3z − 2', 'x ＝ z 的絕對值'],
      answer: 2, explanation: '3z − 2 能倒過來：z ＝（x ＋ 2）÷ 3。平方和絕對值會讓 1 和 −1 走到同一點，0 則是全部擠在一起，都回不去。',
    },
    {
      id: 'gen06-q-density', prompt: '某個位置附近被拉寬成 4 倍，那裡的密度會怎樣？',
      options: ['變成四分之一', '變成 4 倍', '不變，因為點的數量一樣', '變成 0'],
      answer: 0, explanation: '同樣多的點散到 4 倍寬的地方，就沒那麼擠了。密度 ＝ 原本的密度 ÷ 拉寬的倍數。',
    },
    {
      id: 'gen06-q-target', prompt: 'Flow matching 訓練時，給網路的正確答案是什麼？',
      options: ['資料的標籤', '判別器的分數', '下一個步數', '這條直線的速度，也就是雜訊 − 資料'],
      answer: 3, explanation: '雜訊和資料都是我們自己挑的，所以速度是已知的，不需要人工標記，也不需要另一個網路。',
    },
    {
      id: 'gen06-q-bent', prompt: '每一題練習的線都是直的，為什麼第一個流實際走的路會彎？',
      options: ['因為步數太少', '很多條線在同一處相交，網路只能回答平均，走近了才轉向', '因為每一步都加了新的亂數', '因為直線的公式算錯了'],
      answer: 1, explanation: '隨機配對會讓線互相交叉，同一個位置有好幾種答案。平均的箭頭先朝中間，之後才分開。',
    },
    {
      id: 'gen06-q-reflow', prompt: '重新配對（reflow）時，新的配對從哪裡來？',
      options: ['用第一個流，把每份雜訊送到終點', '請人一組一組配', '把雜訊和資料重新隨機洗牌', '挑距離最遠的資料'],
      answer: 0, explanation: '第一個流的路不會打架，所以用它的起點和終點當新的配對，直線就很少相交。',
    },
    {
      id: 'gen06-q-trade', prompt: '在本課的例子，走 50 步時 rectified flow 的誤差比原本的流大。最合理的解釋是？',
      options: ['50 步會讓路變彎', '種子選得不好', '它學的是第一個流的終點，前一次的誤差會留下來', '它每一步都加新的雜訊'],
      answer: 2, explanation: '重新配對用的不是原本的資料。換來的好處是步數少，代價是品質的上限略低。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'warp', id: 'gen06-x-warp', title: '三層可逆的轉換，走過去再走回來', views: ['map', 'density'], layers, start: 0.5,
        description: '移動起點，看它走過每一層。換成「密度怎麼變」，看一座山怎麼變成兩座。',
      },
      {
        type: 'flow', ...plane, id: 'gen06-x-lines', title: '12 條直線，會不會打架？', views: ['lines'], ways: ['flow', 'rectified'], steps: [10],
        description: '三座島是資料。先看隨機配對，再換成用第一個流重新配對，比較相交的次數。',
      },
      {
        type: 'flow', ...plane, id: 'gen06-x-ways', title: '四種走法，誰的路最直？', views: ['paths', 'counts'], ways: ['flow', 'rectified', 'ddim', 'ddpm'], steps: [10, 1, 2, 3, 5, 20, 50],
        description: '換走法與步數，看 6 條路的形狀；「要走幾步」一次比較所有的步數。',
      },
    ],
    exercises: [
      {
        id: 'gen06-m-change', kind: 'table', title: '練習一：換算密度',
        statement: '流模型只有一層：x ＝ 2z ＋ 1。z 是標準常態分布，z ＝ 1 的密度是 0.242。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'x', label: 'z ＝ 1 走到的 x', query: { of: 'warped', layers: [{ scale: 2, shift: 1 }], z: 1, what: 'value' }, answer: 3 },
          { id: 'd', label: '那個 x 的密度', query: { of: 'warped', layers: [{ scale: 2, shift: 1 }], z: 1, what: 'density' }, answer: 0.121, tolerance: 0.001 },
          { id: 'z', label: 'x ＝ −2 是從哪個 z 來的', query: { of: 'unwarped', layers: [{ scale: 2, shift: 1 }], x: -2 }, answer: -1.5, tolerance: 0.001 },
        ],
        hints: ['x ＝ 2z ＋ 1 把每個地方都拉寬 2 倍。', '倒過來要先減 1，再除以 2。'],
        explanation: '2 × 1 ＋ 1 ＝ 3。拉寬 2 倍，密度剩一半：0.242 ÷ 2 ＝ 0.121。（−2 − 1）÷ 2 ＝ −1.5。加 1 只是移動位置，不影響密度。',
        mistakes: [
          { answer: { x: '3', d: '0.484', z: '-1.5' }, why: '密度要除以拉寬的倍數，不是乘。拉開之後應該變疏。' },
          { answer: { x: '3', d: '0.121', z: '-2' }, why: '倒著走時先除以 2 再減 1，順序反了。' },
        ],
      },
      {
        id: 'gen06-m-velocity', kind: 'table', title: '練習二：順著速度走',
        statement: '時間 1 是雜訊，時間 0 是資料。某一題的雜訊是 2，資料是 −1，用直線相連。（誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'at', label: '時間 0.5 時的位置', query: { of: 'between', from: -1, to: 2, share: 0.5 }, answer: 0.5, tolerance: 0.001 },
          { id: 'end', label: '從這裡用速度 3 走 0.5 的時間，到哪裡', query: { of: 'flowed', x: 0.5, velocity: 3, time: 0.5 }, answer: -1, tolerance: 0.001 },
          { id: 'step', label: '另一處：位置 1.4，速度 2.4，一共 4 步走完全程，走一步到哪裡', query: { of: 'flowed', x: 1.4, velocity: 2.4, time: 0.25 }, answer: 0.8, tolerance: 0.001 },
        ],
        hints: ['直線上的位置 ＝（1 − 時間）× 資料 ＋ 時間 × 雜訊。', '新的位置 ＝ 目前位置 − 速度 × 這一步的時間。4 步走完時間 1，每步是 0.25。'],
        explanation: '0.5 × −1 ＋ 0.5 × 2 ＝ 0.5。0.5 − 3 × 0.5 ＝ −1，剛好是資料，因為這條線的速度就是 2 −（−1）＝ 3。1.4 − 2.4 × 0.25 ＝ 0.8。',
        mistakes: [
          { answer: { at: '0.5', end: '2', step: '2' }, why: '方向反了。從雜訊走向資料時，要減掉速度 × 時間。' },
          { answer: { at: '0.5', end: '-1', step: '-1' }, why: '第三格忘了乘上每一步的時間 0.25，一步就把全程走完了。' },
        ],
      },
      {
        id: 'gen06-m-steps', kind: 'table', title: '練習三：少走幾步，誰還能上岸？',
        statement: '在「四種走法，誰的路最直？」切到「要走幾步」，把亂數種子改成 100，讀出表格。（誤差 0.005 以內都算對。）',
        blanks: [
          { id: 'f1', label: '1 步，flow matching', query: { of: 'way', explorer: HUNDRED, way: 'flow', steps: 1, what: 'miss' }, answer: 0.88, tolerance: 0.005 },
          { id: 'r1', label: '1 步，rectified flow', query: { of: 'way', explorer: HUNDRED, way: 'rectified', steps: 1, what: 'miss' }, answer: 0.13, tolerance: 0.005 },
          { id: 'f10', label: '10 步，flow matching', query: { of: 'way', explorer: HUNDRED, way: 'flow', steps: 10, what: 'miss' }, answer: 0.076, tolerance: 0.005 },
        ],
        hints: ['先切到「要走幾步」，再改種子。', '列是步數，欄是走法。'],
        explanation: '1 步時差距很大：0.88 還在海上，0.13 已經靠岸。到了 10 步，flow matching 是 0.076，比 rectified flow 的 0.109 更近。步數少選重新配對過的，步數夠就不一定。',
        mistakes: [
          { answer: { f1: '0.88', r1: '0.185', f10: '0.096' }, why: '這是種子 1 的結果，要把種子改成 100。' },
          { answer: { f1: '0.13', r1: '0.88', f10: '0.109' }, why: '兩欄對調了。一步就靠岸的是 rectified flow。' },
        ],
      },
      {
        id: 'gen06-m-choose', kind: 'classify', title: '練習四：該用哪一種？',
        statement: '依照每個需求，選最適合先試的做法。',
        categories: ['一層層可逆的流模型', '重新配對過的 rectified flow', '沿用現有的擴散模型'],
        items: [
          { id: 'gen06-c-odd', text: '工廠想替每筆感測資料算出精確的密度，密度太低就發出警告', answer: 0, why: '需要精確的密度，而且每筆都要算得快。' },
          { id: 'gen06-c-live', text: '手機上一邊拖拉筆刷一邊出圖，每次只來得及呼叫網路 1 到 2 次', answer: 1, why: '路變直了，一、兩步也能到。' },
          { id: 'gen06-c-night', text: '每晚批次出圖，現有的擴散模型品質夠好，時間也夠', answer: 2, why: '沒有要解決的問題，重新訓練只會增加成本。' },
          { id: 'gen06-c-back', text: '要把一筆資料換成唯一的 z，再換回原來的資料，而且每一層都能直接倒著算', answer: 0, why: '每一層都可逆，所以換得回來，只剩下電腦算小數時很小的誤差。' },
          { id: 'gen06-c-few', text: '已有一個 flow matching 模型，願意再訓練一次，換取少很多的步數', answer: 1, why: '用它產生新的配對，再訓練一次，就是 reflow。' },
        ],
        hints: ['先看需求裡最不能讓步的是什麼：密度、步數，還是成本。', '「願意再訓練一次」是重新配對的前提。'],
        explanation: '可逆的流用網路的自由，換來精確的密度。重新配對用一次額外的訓練和一點品質，換來很少的步數。兩樣都不需要時，現有的模型就是好選擇。',
        mistakes: [
          { answer: { 'gen06-c-odd': '1', 'gen06-c-live': '1', 'gen06-c-night': '2', 'gen06-c-back': '0', 'gen06-c-few': '1' }, why: 'rectified flow 的長處是步數少；要精確又快的密度，用一層層可逆的流模型。' },
          { answer: { 'gen06-c-odd': '0', 'gen06-c-live': '2', 'gen06-c-night': '1', 'gen06-c-back': '0', 'gen06-c-few': '1' }, why: '只能呼叫一、兩次時，一般的擴散模型只會得到一團平均；時間夠的批次工作則不必換。' },
        ],
      },
    ],
  },
};
