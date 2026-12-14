import type { LessonContent } from '../schema';
import type { Drawn, LatentChoices } from '@/lib/ml/generate';

/**
 * GEN03 自編碼器與 VAE. A simulation lesson on the latent explorer (ENG-GEN2, GE1), without Python. The made-up story is a
 * shop's 5×5 lamp sign: 18 patterns, a soft bar that lies down or stands up and moves from one side to the other, so two
 * numbers are enough. Every number in the prose is src/lib/ml/latent.ts's (tests/gen03-facts.test.ts recomputes them).
 * DL08 (PyTorch) is only recommended and not needed: nothing here supposes it.
 */
const bright = (far: number) => Math.round(9 * Math.max(0, 1 - 0.8 * Math.abs(far))), LINES = [0, 1, 2, 3, 4];
const signs: Drawn[] = Array.from({ length: 9 }, (_, k) => 0.5 + k * 3 / 8).flatMap(at => [
  { label: '橫條', art: LINES.map(r => String(bright(r - at)).repeat(5)).join('/') },
  { label: '直條', art: LINES.map(() => LINES.map(c => bright(c - at)).join('')).join('/') },
]);
const choices = (betas: (number | null)[]): LatentChoices => ({ betas, hidden: 12, rate: 0.3, batch: 6, epochs: 1500, seed: 3 });
const from = { pictures: signs, walk: [0, 17] as [number, number] };

export const GEN03: LessonContent = {
  lessonId: 'GEN03',
  motivation: '一家小店的招牌是 5 × 5 的燈板，老闆手上有 18 種圖案，都是一條亮帶，有的橫、有的直，位置不同。老闆想要更多圖案：介於兩張之間的、從來沒出現過的，但看起來還是同一家店。GEN01 說過，VAE 會把樣本壓進潛在空間，再從那裡抽一個點，畫出新的樣本。可是為什麼抽得出來？隨便抽一個點，會不會畫出一團亂？本課先把 25 盞燈壓成 2 個數字，看看普通的壓縮為什麼不適合拿來生成，再加上兩個改變，變成 VAE，最後在兩張圖案之間走一趟。',
  sections: [
    {
      id: 'gen03-squeeze', title: '壓成兩個數字，再畫回來',
      blocks: [
        { type: 'p', text: '自編碼器（autoencoder）由兩個網路接在一起。前面的叫編碼器（encoder），把一張圖案的 25 個亮度壓成 2 個數字。後面的叫解碼器（decoder），只看這 2 個數字，把 25 個亮度畫回來。中間的 2 個數字叫潛在向量（latent vector），通常寫成 z；所有可能的 z 合起來，就是潛在空間（latent space）。' },
        { type: 'p', text: '訓練時不需要標籤，因為答案就是輸入自己：畫回來的圖要和原圖一樣。把每盞燈的差平方後加起來，叫重建損失（reconstruction loss）。兩個網路用 DL03 的梯度下降一起調整。編碼器／解碼器的分工沒有人規定，是被「只能傳 2 個數字」逼出來的。' },
        { type: 'p', text: '下面的網路，編碼器和解碼器各有一個 12 個神經元的隱藏層。學習率從 0.3 慢慢縮小到接近 0，訓練到最後才停得穩。先看看 18 張範例，再切到「重建」，按「開始訓練」：' },
        { type: 'example', id: 'gen03-x-squeeze' },
        { type: 'p', text: '看過 1,500 輪之後，平均的重建誤差從 4.146 降到 0.034，下排幾乎和上排一樣。25 個數字只剩 2 個，還能畫回來，是因為這些圖案本來就很有規律：橫或直、在哪個位置。如果範例是 25 盞燈各自亂亮，2 個數字就不可能夠用。' },
      ],
    },
    {
      id: 'gen03-holes', title: '普通的潛在空間，抽不出好圖',
      blocks: [
        { type: 'p', text: '現在來生成。最直接的想法是：隨便抽 2 個數字當 z，交給解碼器。問題是，要從哪裡抽？選「一般自編碼器」，訓練完看「潛在空間」，每個記號是一張範例的位置：' },
        { type: 'example', id: 'gen03-x-space' },
        { type: 'p', text: '重建損失只在乎「那 18 個點畫得對不對」，不在乎點放在哪裡。這次訓練把點散到很遠，離 0 最遠的到了 6.33，中間留下大片沒有範例的地方。解碼器沒有在那些地方練習過，畫出什麼都有可能。用拉桿把十字移到記號之間，就會看到糊掉的、或是兩種疊在一起的圖案。' },
        { type: 'p', text: '切到「抽新圖」，從標準常態分布（平均 0、標準差 1 的鐘形分布）抽 2 個數字。它們大多落在 ±2 以內，可是 18 張範例裡，只有 5 張住在那一塊。抽 60 張，和最像的範例平均相差 0.524；重建誤差明明只有 0.034。會壓縮、會還原，不代表會生成。' },
      ],
    },
    {
      id: 'gen03-cloud', title: 'VAE：每張圖是一小團雲',
      blocks: [
        { type: 'p', text: '變分自編碼器（variational autoencoder，VAE）做了兩個改變。第一個：編碼器不再給一個點，而是給一小團雲。對每個潛在數字，它輸出兩個值，平均 μ（雲的中心）和標準差 σ（雲的寬度）。訓練時從雲裡隨機抽一點，交給解碼器。同一張圖每次抽到的位置都不太一樣，解碼器就得學會：這一整塊地方，都要畫出差不多的圖案。洞就這樣被填起來。' },
        { type: 'p', text: '這裡有個麻煩。「隨機抽一點」沒有斜率可言，梯度傳到這裡就斷了，編碼器學不到東西。重參數化技巧（reparameterization trick）把亂數搬到外面：先從標準常態分布抽一個 ε，再算 z ＝ μ ＋ σ × ε。抽到的 z，分布完全一樣；但現在 z 是 μ 和 σ 用加法和乘法算出來的，ε 只是一個已知的數字，梯度就能穿過去。' },
        { type: 'table', head: ['μ', 'σ', '抽到的 ε', 'z ＝ μ ＋ σ × ε'], rows: [['1', '0.5', '0', '1'], ['1', '0.5', '2', '2'], ['1', '0.5', '−1', '0.5'], ['1', '0', '2', '1（沒有寬度，又變回一個點）']] },
        { type: 'p', text: '最後一列是個提醒：如果只有重建損失，編碼器很快會發現，把 σ 縮成 0 最划算，因為沒有亂數就畫得最準。那樣又回到普通的自編碼器了。所以需要第二個改變。' },
      ],
    },
    {
      id: 'gen03-tug', title: '重建與 KL：兩股力量拉扯',
      blocks: [
        { type: 'p', text: '第二個改變，是要求每一團雲都不要離標準常態分布太遠。衡量「離多遠」的數字叫 KL 散度（Kullback–Leibler divergence，KL divergence）。兩個分布一模一樣時是 0，愈不像就愈大。對一個潛在數字，它可以直接算：KL ＝（μ² ＋ σ² − 1 − ln σ²）÷ 2。兩個數字就各算一次再相加。ln 是自然對數。' },
        { type: 'table', head: ['μ', 'σ', 'KL', '意思'], rows: [['0', '1', '0', '剛好就是標準常態分布'], ['2', '1', '2', '中心跑遠了'], ['0', '0.5', '0.3181', '雲變窄'], ['0', '0.1', '1.8076', '雲快要縮成一個點']] },
        { type: 'p', text: '總損失 ＝ 重建損失 ＋ β × KL。兩項方向相反。重建損失希望每團雲又窄、又離得遠，才不會認錯；KL 希望每團雲都變成同一團，擠在 0 附近。β 決定聽誰的多一點。下面換不同的 β，比較訓練完的數字：' },
        { type: 'example', id: 'gen03-x-tug' },
        { type: 'table', head: ['模型（種子 3，1,500 輪）', '重建誤差', 'KL', '離 0 最遠的中心', '抽 60 張新圖，平均相差'], rows: [
          ['一般自編碼器', '0.034', '不計算', '6.33', '0.524'], ['VAE，β ＝ 0.02', '0.044', '5.321', '2.5', '0.462'], ['VAE，β ＝ 0.1', '0.105', '3.427', '2.02', '0.412'], ['VAE，β ＝ 0.3', '0.351', '2.32', '2.07', '0.451'], ['VAE，β ＝ 1', '2.069', '0.092', '0.65', '1.485'],
        ] },
        { type: 'p', text: 'β 愈大，重建愈差，KL 愈小。β ＝ 1 時已經過頭：KL 幾乎是 0，每張圖案的雲都一樣，z 不再帶有任何資訊，解碼器只好永遠畫同一張糊糊的平均圖。這叫後驗崩潰（posterior collapse）。反過來，β 太小就會慢慢變回普通的自編碼器。' },
        { type: 'callout', tone: 'warning', title: '不要只比一個數字', text: '最後一欄在 β ＝ 0.02 到 0.3 之間差不多，換一個種子，順序就可能對調。可以相信的是每個種子都一樣的差別：一般自編碼器把點散得很開，β ＝ 0.1 抽出來的新圖比它像，β ＝ 1 全部糊成一張。合適的 β 也不能照抄：損失怎麼算、圖有幾個像素，都會改變它。' },
      ],
    },
    {
      id: 'gen03-walk', title: '潛在插值：從一張走到另一張',
      blocks: [
        { type: 'p', text: '潛在插值（latent interpolation）是在潛在空間裡，從一張圖的 z 走直線到另一張圖的 z，每走一小步就畫一次。走到一半時，z ＝ z₁ ＋ 0.5 ×（z₂ − z₁）。下面從最上面的橫條走到最右邊的直條，先訓練，再比較兩排：' },
        { type: 'example', id: 'gen03-x-walk' },
        { type: 'p', text: '直接混合兩張圖的亮度，中間會同時看到橫條和直條，各亮一半，這種圖案店裡從來沒有，和最像的範例相差 0.93。走潛在空間就不同：橫條先往下移動，接著換成直條，再移到右邊。前三步都低於 0.25，像是「這家店會有的圖案」，不是把兩張疊起來。' },
        { type: 'p', text: '但不是每一步都好。從「橫」變成「直」，總要跨過一段說不清楚的地方：這一趟的第 5 步相差 1.37，比混合還糟。只看一條路線不公平，所以把 18 張圖兩兩配對，153 條路線都走一次，算中間五步的平均：' },
        { type: 'table', head: ['怎麼走（種子 3）', '橫到橫、直到直', '橫到直'], rows: [['直接混合亮度', '0.39', '0.52'], ['一般自編碼器', '0.29', '0.53'], ['VAE，β ＝ 0.1', '0.27', '0.39']] },
        { type: 'p', text: '平均來看，VAE 的潛在空間走起來比直接混合好。一般自編碼器就要看運氣：這個種子跨越橫直時沒有比混合好，換成種子 4 卻走得很順。沒有人要求它把中間的地方整理好，有時剛好整齊，有時留下洞。' },
      ],
    },
    {
      id: 'gen03-use', title: 'VAE 用在哪裡',
      blocks: [
        { type: 'p', text: '真正的 VAE 做的是同一件事，只是圖更大，潛在向量有幾百、幾千個數字。重建損失是取平均的：當 z 說不準細節，最安全的答案就是各種可能的平均，所以 VAE 畫的照片常常偏模糊。' },
        { type: 'list', items: ['壓縮：許多圖像模型先用自編碼器把圖片縮成小很多的潛在表示，再在那裡工作，最後才解碼成圖。這時 β 通常很小，因為主要目的是還原得清楚。', '探索：想看兩個設計之間有什麼可能，就在潛在空間裡走一走。', '找異常：只用正常的樣本訓練，重建誤差特別大的，可能就不正常。'] },
        { type: 'callout', tone: 'note', title: '本課算的是小模型', text: '畫面上的結果，是你的瀏覽器用 18 張自製的小圖案當場訓練出來的，不是真正圖像模型的輸出。編碼器、潛在向量、重參數化、KL 和插值的道理相同；圖的品質、需要的資料和時間，則差了好幾個數量級。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen03-q-decoder', prompt: 'VAE 訓練完，要生成一張全新的圖。哪一部分會用到？',
      options: ['編碼器和解碼器都要，先編碼一張舊圖', '只有編碼器', '從標準常態分布抽 z，只用解碼器', '只要 KL 散度'],
      answer: 2, explanation: '訓練時 KL 把所有的雲拉到標準常態分布附近，所以生成時可以直接從那裡抽 z，交給解碼器。編碼器是用來把已有的圖變成 z 的。',
    },
    {
      id: 'gen03-q-hole', prompt: '普通自編碼器的重建誤差很低，隨機抽 z 卻畫出一團糊。最主要的原因是？',
      options: ['抽到的 z 落在沒有範例的地方，解碼器沒練習過', '解碼器的神經元太少', '訓練的輪數不夠', '標準常態分布不能用來抽數字'],
      answer: 0, explanation: '重建損失只要求範例所在的那些點畫得對，沒有管點和點之間。練更久只會讓那些點更準，洞還是在。',
    },
    {
      id: 'gen03-q-trick', prompt: '重參數化技巧 z ＝ μ ＋ σ × ε 解決了什麼問題？',
      options: ['讓 z 不再是隨機的', '讓 KL 散度變成 0', '讓潛在向量變得更短', '把亂數放到 ε，梯度就能傳回 μ 和 σ'],
      answer: 3, explanation: 'z 還是隨機的，分布也沒變。差別在於 z 是由 μ 和 σ 用加法、乘法算出來的，斜率算得出來，編碼器才學得到。',
    },
    {
      id: 'gen03-q-sigma', prompt: '如果拿掉 KL，只留下重建損失，σ 會怎麼變？',
      options: ['變得很大', '一直接近 0', '停在 1', '每一輪隨機改變'],
      answer: 1, explanation: '亂數只會讓畫回來的圖更不準。沒有 KL 阻止，把 σ 縮到接近 0 最划算，VAE 就變回普通的自編碼器。',
    },
    {
      id: 'gen03-q-collapse', prompt: 'VAE 的 KL 幾乎是 0，不管輸入哪張圖，畫出來都是同一張模糊的圖。該怎麼調整？',
      options: ['把 β 調小，讓 z 可以帶更多資訊', '把 β 調大，讓雲更接近標準常態', '拿掉解碼器', '把 ε 固定成 0'],
      answer: 0, explanation: '這是後驗崩潰：KL 贏了，每張圖的雲都一樣，z 沒有資訊。把 β 調小，重建損失才有機會把雲分開。',
    },
    {
      id: 'gen03-q-blur', prompt: '潛在插值和「直接混合兩張圖的像素」有什麼不同？',
      options: ['沒有不同，只是算得比較快', '插值一定會經過訓練資料裡的某一張圖', '插值走的是 z，每一步都由解碼器重新畫；混合像素只會把兩張疊在一起', '混合像素需要先訓練模型'],
      answer: 2, explanation: '解碼器學過這類圖案的樣子，所以中間的 z 畫出來通常還像同一類圖案。混合像素不知道圖案是什麼，只會兩張都留下淡淡的影子。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'latent', id: 'gen03-x-squeeze', title: '25 盞燈，只傳 2 個數字', views: ['pictures', 'train'], ...from, choices: choices([null]),
        description: '先看 18 張範例，再切到「重建」開始訓練。下排的圖只靠 2 個數字畫回來。',
      },
      {
        type: 'latent', id: 'gen03-x-space', title: '範例住在潛在空間的哪裡', views: ['space', 'draws'], ...from, choices: choices([null, 0.1]),
        description: '訓練完，移動十字看每個位置畫出什麼；再切到「抽新圖」。兩種模型都試試。',
      },
      {
        type: 'latent', id: 'gen03-x-tug', title: '重建與 KL 的拉鋸', views: ['train', 'space', 'draws'], ...from, choices: choices([0.1, 0.02, 0.3, 1]),
        description: '換一個 β 就重新訓練。看兩條線停在哪裡，再看雲擠成什麼樣子。',
      },
      {
        type: 'latent', id: 'gen03-x-walk', title: '在兩張圖案之間走七步', views: ['walk'], ...from, choices: choices([0.1, null]),
        description: '先訓練。上排走潛在空間，下排直接混合亮度；也可以換起點和終點。',
      },
    ],
    exercises: [
      {
        id: 'gen03-m-kl', kind: 'table', title: '練習一：算 KL 散度',
        statement: '用 KL ＝（μ² ＋ σ² − 1 − ln σ²）÷ 2，算出下面每一團雲和標準常態分布的 KL。已知 ln 0.25 ≈ −1.3863。（誤差 0.005 以內都算對。）',
        blanks: [
          { id: 'far', label: 'μ ＝ 3，σ ＝ 1', query: { of: 'divergence', mean: [3], spread: [1] }, answer: 4.5, tolerance: 0.005 },
          { id: 'thin', label: 'μ ＝ 1，σ ＝ 0.5', query: { of: 'divergence', mean: [1], spread: [0.5] }, answer: 0.8181, tolerance: 0.005 },
          { id: 'both', label: '兩個數字：μ ＝（1, −2），σ ＝（0.5, 1），相加', query: { of: 'divergence', mean: [1, -2], spread: [0.5, 1] }, answer: 2.8181, tolerance: 0.005 },
        ],
        hints: ['σ ＝ 1 時，σ² − 1 − ln σ² 剛好是 0，只剩 μ² ÷ 2。', 'σ ＝ 0.5 時，σ² ＝ 0.25。', '兩個數字的 KL 各算一次，再相加。'],
        explanation: '第一格是 9 ÷ 2 ＝ 4.5。第二格是（1 ＋ 0.25 − 1 ＋ 1.3863）÷ 2 ＝ 0.8181。第三格再加上 μ ＝ −2 的 4 ÷ 2 ＝ 2，得到 2.8181。中心在左邊或右邊都一樣遠，因為 μ 有平方。',
        mistakes: [
          { answer: { far: '9', thin: '1.6363', both: '5.6363' }, why: '忘了最後要除以 2。' },
          { answer: { far: '4.5', thin: '-0.5681', both: '1.4319' }, why: 'ln 0.25 是負的，減去負數要變成加。KL 也不會是負的。' },
        ],
      },
      {
        id: 'gen03-m-sample', kind: 'table', title: '練習二：抽一點，走一段',
        statement: '前兩格用 z ＝ μ ＋ σ × ε。第三格做潛在插值：從 z₁ ＝ −1 走到 z₂ ＝ 3，走四分之一的路，z 是多少？',
        blanks: [
          { id: 'a', label: 'μ ＝ 1.5，σ ＝ 0.2，ε ＝ −1', query: { of: 'drawn-code', mean: 1.5, spread: 0.2, draw: -1 }, answer: 1.3, tolerance: 0.001 },
          { id: 'b', label: 'μ ＝ −0.4，σ ＝ 0.5，ε ＝ 2', query: { of: 'drawn-code', mean: -0.4, spread: 0.5, draw: 2 }, answer: 0.6, tolerance: 0.001 },
          { id: 'c', label: '從 −1 到 3，四分之一', query: { of: 'between', from: -1, to: 3, share: 0.25 }, answer: 0, tolerance: 0.001 },
        ],
        hints: ['先乘 σ 和 ε，再加 μ。', '插值：起點 ＋ 比例 ×（終點 − 起點）。'],
        explanation: '1.5 − 0.2 ＝ 1.3；−0.4 ＋ 1 ＝ 0.6；−1 ＋ 0.25 × 4 ＝ 0。真正的潛在向量有很多個數字，每一個都照同樣的方法算。',
        mistakes: [
          { answer: { a: '1.7', b: '0.6', c: '0' }, why: '第一格的 ε 是負的，要往小的方向走。' },
          { answer: { a: '1.3', b: '0.6', c: '1' }, why: '第三格走了一半。四分之一只移動 4 × 0.25 ＝ 1，從 −1 走到 0。' },
        ],
      },
      {
        id: 'gen03-m-tug', kind: 'table', title: '練習三：換一個種子，再看一次拉鋸',
        statement: '在「重建與 KL 的拉鋸」把亂數種子改成 2，β 選 0.3，訓練完讀出兩個數字，再算總損失。（誤差 0.005 以內都算對。）',
        blanks: [
          { id: 'redraw', label: '重建誤差', query: { of: 'latent-end', pictures: signs, choices: { ...choices([0.3]), seed: 2 }, beta: 0.3, what: 'redraw' }, answer: 0.181, tolerance: 0.005 },
          { id: 'kl', label: 'KL', query: { of: 'latent-end', pictures: signs, choices: { ...choices([0.3]), seed: 2 }, beta: 0.3, what: 'divergence' }, answer: 2.475, tolerance: 0.005 },
          { id: 'total', label: '總損失（重建 ＋ β × KL）', query: { of: 'latent-end', pictures: signs, choices: { ...choices([0.3]), seed: 2 }, beta: 0.3, what: 'total' }, answer: 0.924, tolerance: 0.005 },
        ],
        hints: ['改了種子或 β，都要再按一次「開始訓練」。', '等按鈕顯示「訓練完了」，再讀上方那一行。', 'KL 要先乘 0.3，再和重建誤差相加。'],
        explanation: '0.181 ＋ 0.3 × 2.475 ＝ 0.924。種子 3 的重建誤差是 0.351，差了快一倍，KL 卻只從 2.32 變成 2.475：起點不同，兩股力量停下來的位置也不同。總損失裡，大部分是 KL 那一項，所以再把 β 調大，模型會先犧牲重建。',
        mistakes: [
          { answer: { redraw: '0.351', kl: '2.32', total: '1.047' }, why: '這是種子 3 的結果，要把種子改成 2。' },
          { answer: { redraw: '0.181', kl: '2.475', total: '2.656' }, why: 'KL 忘了先乘 β。' },
        ],
      },
      {
        id: 'gen03-m-which', kind: 'classify', title: '練習四：是哪一種情況？',
        statement: '幾位同學描述自己的模型，最可能是哪一種情況？',
        categories: ['沒有 KL，潛在空間有洞', 'β 太大，後驗崩潰', '拉扯得剛好'],
        items: [
          { id: 'gen03-c-far', text: '範例的 z 散到 ±50，還原得幾乎一模一樣，但隨機抽的 z 畫出亂七八糟的圖', answer: 0, why: '重建很好、生成很差，而且點散得很開，是沒有人要求它們靠近。' },
          { id: 'gen03-c-same', text: '輸入貓、狗、房子，畫回來都是同一團灰影，KL 是 0.001', answer: 1, why: 'KL 幾乎是 0，表示每張圖的雲都一樣，z 沒有資訊。' },
          { id: 'gen03-c-good', text: '畫回來的圖有一點點模糊，抽出來的新圖也大多認得出是什麼', answer: 2, why: '犧牲一點重建，換來能抽樣的潛在空間，這就是 VAE 要的結果。' },
          { id: 'gen03-c-zero', text: '印出所有的 σ，全部小於 0.0001，β 設成 0', answer: 0, why: '沒有 KL 的力量，雲會縮成一個點，等於普通的自編碼器。' },
          { id: 'gen03-c-noise', text: '所有圖的 μ 都接近 0、σ 都接近 1，重建誤差和「永遠猜平均圖」差不多', answer: 1, why: '每一團雲都變成標準常態分布，編碼器等於什麼都沒說。' },
        ],
        hints: ['先問：重建好不好？再問：抽出來的好不好？', 'KL 接近 0 不是好事，它表示 z 沒有資訊。'],
        explanation: '只有重建好，是壓縮；只有 KL 小，是什麼都沒學到。VAE 要的是中間：重建還可以，雲又擠在標準常態分布附近。',
        mistakes: [
          { answer: { 'gen03-c-far': '2', 'gen03-c-same': '1', 'gen03-c-good': '2', 'gen03-c-zero': '2', 'gen03-c-noise': '1' }, why: '重建得好不代表能生成；z 散到 ±50、σ 縮成 0，都是少了 KL。' },
          { answer: { 'gen03-c-far': '1', 'gen03-c-same': '0', 'gen03-c-good': '2', 'gen03-c-zero': '1', 'gen03-c-noise': '0' }, why: '兩種情況記反了：點散開、雲縮小是少了 KL；每團雲都一樣才是 KL 太強。' },
        ],
      },
    ],
  },
};
