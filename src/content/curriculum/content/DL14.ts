import type { LessonContent } from '../schema';
import type { ArchitectureSpec, LayerSpec } from '@/lib/ml/architecture';

/**
 * DL14 CNN 經典架構與殘差網路 (ml-explorer: the architecture explorer; DE5, docs/curriculum/DL5A_CONVOLUTION_ENGINE.md
 * §2.2). Every shape and parameter count is worked out by the engine from the layers below. The totals were compared on
 * 2026-12-15 with torchvision's pages on alexnet, vgg16 and resnet18 and with d2l.ai's table for LeNet-5; accuracy and file
 * sizes are torchvision's (IMAGENET1K_V1). What the ResNet authors say of vanishing gradients is arXiv 1512.03385 §4.1.
 * tests/dl14-facts.test.ts holds the prose to the engine.
 */
const conv = (name: string, out: number, size: number, stride: number, padding: number, norm?: boolean): LayerSpec => ({ kind: 'conv', name, out, slide: { size, stride, padding }, ...(norm ? { norm } : {}) });
const pool = (name: string, size = 2, stride = 2, padding = 0): LayerSpec => ({ kind: 'pool', name, slide: { size, stride, padding } });
const dense = (name: string, out: number): LayerSpec => ({ kind: 'dense', name, out });
const block = (name: string, out: number, stride: 1 | 2 = 1): LayerSpec => ({ kind: 'residual', name, out, stride });
const LENET: ArchitectureSpec = { label: 'LeNet-5（教學常用版）', input: { channels: 1, side: 28 }, layers: [conv('卷積 1', 6, 5, 1, 2), pool('池化 1'), conv('卷積 2', 16, 5, 1, 0), pool('池化 2'), dense('全連接 1', 120), dense('全連接 2', 84), dense('輸出', 10)] };
const ALEXNET: ArchitectureSpec = { label: 'AlexNet', input: { channels: 3, side: 224 }, layers: [conv('卷積 1', 64, 11, 4, 2), pool('池化 1', 3), conv('卷積 2', 192, 5, 1, 2), pool('池化 2', 3), conv('卷積 3', 384, 3, 1, 1), conv('卷積 4', 256, 3, 1, 1), conv('卷積 5', 256, 3, 1, 1), pool('池化 3', 3), dense('全連接 1', 4096), dense('全連接 2', 4096), dense('輸出', 1000)] };
const VGG: ArchitectureSpec = { label: 'VGG-16', input: { channels: 3, side: 224 }, layers: [
  ...([[64, 2], [128, 2], [256, 3], [512, 3], [512, 3]] as const).flatMap(([out, times], g) => [...Array.from({ length: times }, (_, i) => conv(`卷積 ${g + 1}-${i + 1}`, out, 3, 1, 1)), pool(`池化 ${g + 1}`)]),
  dense('全連接 1', 4096), dense('全連接 2', 4096), dense('輸出', 1000)] };
const RESNET: ArchitectureSpec = { label: 'ResNet-18', input: { channels: 3, side: 224 }, layers: [conv('卷積 1', 64, 7, 2, 3, true), pool('池化 1', 3, 2, 1),
  ...([64, 128, 256, 512] as const).flatMap((out, g) => [block(`區塊 ${g + 1}-1`, out, g ? 2 : 1), block(`區塊 ${g + 1}-2`, out)]), { kind: 'global-pool', name: '全域平均' }, dense('輸出', 1000)] };
const count = (size: number, from: number, to: number, norm?: boolean) => ({ of: 'conv-parameters' as const, size, from, to, ...(norm ? { norm } : {}) });
const of = (architecture: ArchitectureSpec, what: 'parameters' | 'channels' | 'side' | 'share', layer?: string) => ({ of: 'architecture' as const, architecture, what, ...(layer ? { layer } : {}) });

export const DL14: LessonContent = {
  lessonId: 'DL14',
  motivation: '植物園想讓遊客用園區的平板拍一片葉子，就知道是哪一種樹。園裡有 40 種樹，志工拍了兩千張照片。DL13 的小網路看得懂 12 × 12 的數字，看照片就太小了。大家都說「拿現成的架構來用」，可是一查有幾十種，名字後面還跟著 16、18、50。這一課讀懂四個有名的架構：每一層在做什麼、參數花在哪裡、為什麼疊到幾十層時需要一條捷徑。最後替植物園選一個。',
  sections: [
    {
      id: 'dl14-read', title: '怎麼讀一張架構表',
      blocks: [
        { type: 'p', text: '架構表從上往下，一列是一層。看兩件事就能讀懂大部分的表：輸出的形狀（通道 × 高 × 寬），和參數量。LeNet-5 在 1998 年用來讀手寫數字，只有兩層卷積和三層全連接，正好拿來練習：' },
        { type: 'example', id: 'dl14-x-classic' },
        { type: 'p', text: '形狀的走法幾乎每個網路都一樣：長寬愈來愈小，通道愈來愈多。28 × 28 的圖走到最後一次池化，剩 5 × 5，通道從 1 變成 16。前面的層回答「哪裡有線條」，後面的層回答「有沒有某種形狀」，位置不再需要那麼細。' },
        { type: 'p', text: '61,706 個參數裡，兩層卷積只占 4% 多一點，其餘都在全連接層。計算量剛好相反，卷積核要在每個位置算一次，所以時間大多花在卷積。讀架構表的時候，不要把「參數多」和「算得慢」當成同一件事。' },
        { type: 'callout', tone: 'note', title: '同一個名字，有不同的版本', text: '這裡的 LeNet-5 是現在教學常用的簡化版：第二層卷積看第一層的全部通道，1998 年的原作只接其中一部分。AlexNet、VGG-16、ResNet-18 用的是 PyTorch 官方套件 torchvision 的版本。其中 AlexNet 是單一分支，通道數也和 2012 年分在兩張顯示卡上訓練的原作不同。比較參數量之前，先確認是哪一版。' },
      ],
    },
    {
      id: 'dl14-count', title: '算一個卷積層的參數量',
      blocks: [
        { type: 'p', text: '一個卷積核的大小是 k × k，厚度等於輸入的通道數，再加一個偏差。有幾個輸出通道，就有幾個卷積核：（k × k × 輸入通道 ＋ 1）× 輸出通道。圖的大小、stride 和 padding 都不在公式裡。' },
        { type: 'example', id: 'dl14-x-count' },
        { type: 'p', text: '3 × 3、64 個通道變 64 個通道：(9 × 64 ＋ 1) × 64 ＝ 36,928。把兩邊的通道都加倍成 128，權重變成 4 倍，所以 147,584。通道數是影響參數量最大的旋鈕。' },
        { type: 'p', text: '後面接 batch norm 的時候，偏差會被「減掉平均」抵消，所以通常不用偏差。batch norm 自己每個通道要學兩個數字，一層就是 k × k × 輸入通道 × 輸出通道 ＋ 2 × 輸出通道。' },
      ],
    },
    {
      id: 'dl14-vgg', title: '從 AlexNet 到 VGG：把大卷積核拆小',
      blocks: [
        { type: 'p', text: 'AlexNet 在 2012 年的 ImageNet 比賽大勝，讓大家開始認真看待深度學習。它有 5 層卷積、3 層全連接，第一層用 11 × 11、一次走 4 格的大卷積核。兩年後的 VGG 換了一個很整齊的想法：整個網路只用 3 × 3、補一圈的卷積，疊 2 到 3 層就池化一次，每次池化後通道加倍，直到 512。VGG-16 有 13 層卷積、3 層全連接，16 指的是有權重的層數。' },
        { type: 'p', text: '為什麼拆小比較好？DL13 看過，三層 3 × 3 的感受野和一層 7 × 7 一樣大。以 64 個通道來算：' },
        { type: 'table', head: ['做法', '感受野', '參數量', '中間的 ReLU'], rows: [
          ['一層 7 × 7', '7 × 7', '200,768', '1 次'], ['三層 3 × 3', '7 × 7', '110,784', '3 次'],
        ] },
        { type: 'p', text: '看得一樣廣，參數少了四成多，還多了兩次非線性。從此 3 × 3 成為最常見的選擇。' },
        { type: 'p', text: '回到探索器看 AlexNet 和 VGG-16。兩個都有六千萬到一億多個參數，AlexNet 有 96% 在三層全連接，VGG-16 有 89%。VGG-16 光是「全連接 1」，512 × 7 × 7 個數字接到 4,096 個神經元，就有 102,764,544 個，占全部的四分之三。卷積層再怎麼省，也補不回這一層。' },
      ],
    },
    {
      id: 'dl14-one', title: '1 × 1 卷積：只混合通道',
      blocks: [
        { type: 'p', text: '1 × 1 的卷積核不看旁邊的格子，聽起來沒有用。可是它有厚度：在每個位置，把所有通道的數字加權相加，得到新的通道。等於在每個位置各放一個小小的全連接層，而且共用權重。它最常用來改變通道數。' },
        { type: 'p', text: '假設一層的輸入和輸出都是 256 個通道。直接用 3 × 3，要 590,080 個參數。換成三步：先用 1 × 1 降到 64 個通道，在 64 個通道上做 3 × 3，再用 1 × 1 升回 256：' },
        { type: 'table', head: ['步驟', '參數量'], rows: [
          ['1 × 1，256 變 64', '16,448'], ['3 × 3，64 變 64', '36,928'], ['1 × 1，64 變 256', '16,640'], ['合計', '70,016'],
        ] },
        { type: 'p', text: '大約是原來的八分之一。這種中間細、兩頭粗的做法叫瓶頸（bottleneck），50 層以上的 ResNet 就是這樣省下來的。可以用上面的「算一層的參數」逐步核對。' },
      ],
    },
    {
      id: 'dl14-residual', title: '殘差連接：給訊號一條捷徑',
      blocks: [
        { type: 'p', text: '既然深一點比較好，疊到 50 層呢？ResNet 的作者在 2015 年的論文裡做了這個實驗：同樣的疊法，56 層的網路，連訓練資料的錯誤率都比 20 層的高。這不是過擬合，過擬合是訓練得好、驗證得差。照理說深的網路至少能和淺的一樣好：多出來的層什麼都不做，原樣輸出就行了。可是訓練找不到這個答案。' },
        { type: 'p', text: '「什麼都不做」對一般的層其實很難，要把權重調到剛剛好，輸出才等於輸入。殘差連接改變了問題：把輸入 x 直接加到這幾層的輸出上，y ＝ f(x) ＋ x。現在什麼都不做，只要讓 f(x) 等於 0。這幾層只需要學「要在 x 上面修改多少」，也就是殘差。' },
        { type: 'p', text: '捷徑對反向傳播也有幫助。加法把梯度原封不動傳給兩邊，所以就算 f 那一邊的梯度很小，還有一份直接從捷徑回去。下面是一個小示範，每層 8 個 tanh 神經元，兩邊的權重完全相同，只差有沒有把輸入加回去：' },
        { type: 'example', id: 'dl14-x-residual' },
        { type: 'p', text: '5 層時，沒有捷徑的第 1 層收到 0.115，有捷徑的是 7.1。疊到 30 層，沒有捷徑的只剩 8.92 × 10⁻⁹，有捷徑的仍有 20 左右。縱軸每一格差很多倍，別把它當成普通的座標。' },
        { type: 'p', text: '再看表格的最後一列：30 層、沒有捷徑時，第 30 層的梯度也很小。往前傳的時候，數字每過一層就縮小一點，到最後一層幾乎是 0，那一層也學不到東西。所以是整疊都學不動，不只是前面的層。' },
        { type: 'p', text: '有捷徑也不代表梯度剛剛好。從 5 層到 30 層，它從 7.1 變成 20，是變大的，再深下去也可能變得太大。這不是剛好挑到的例子：換 200 組權重重算，沒有捷徑的每一組在 30 層時都小於 10⁻⁷，有捷徑的大多變大，最大的超過 100。真正的 ResNet 在每一層卷積後面還有 batch norm，把數字的大小拉回來。' },
        { type: 'callout', tone: 'warning', title: '這個示範不是論文的結論', text: '我們的小網路沒有標準化，梯度真的會消失。論文裡的一般深網路每一層都有 batch norm，作者認為它們難訓練「不太可能」是梯度消失造成的，真正的原因當時還沒有定論。可以放心說的是：在很多實驗裡，加上捷徑之後，很深的網路確實訓練得起來。' },
      ],
    },
    {
      id: 'dl14-resnet', title: 'ResNet-18：把兩件事放在一起',
      blocks: [
        { type: 'p', text: 'ResNet-18 的主體是 8 個殘差區塊，每個區塊是兩層 3 × 3 卷積，外面繞一條捷徑。8 × 2 層卷積，加上開頭一層和最後的全連接，有權重的剛好 18 層：' },
        { type: 'example', id: 'dl14-x-resnet' },
        { type: 'list', items: [
          '「區塊 2-1」把長寬減半、通道加倍，x 和 f(x) 的形狀不同，不能相加。這時捷徑上放一層 1 × 1、stride 2 的卷積，把形狀改成一樣。',
          '最後沒有攤平，而是全域平均池化：每個通道 7 × 7 格取一個平均，變成 512 個數字。',
          '所以全連接只有 (512 ＋ 1) × 1000 ＝ 513,000 個參數，只占 4% 多。',
        ] },
        { type: 'p', text: 'ResNet-18 比 VGG-16 還多兩層，總共 11,689,512 個參數，不到 VGG-16 的十分之一。省下來的主要是那幾層巨大的全連接。全域平均池化還有一個好處：圖的大小改變，最後仍然是 512 個數字，不會像 DL13 那樣報形狀不合。' },
      ],
    },
    {
      id: 'dl14-choose', title: '替任務選一個骨幹網路',
      blocks: [
        { type: 'p', text: '拿掉最後的輸出層，剩下負責「看圖」的部分，叫做骨幹網路（backbone）。分類、找出物體在哪裡、比對相似的圖，常常共用同一種骨幹，只換後面的部分。下面的數字來自 PyTorch 官方文件（2026 年 12 月查閱），準確率是在 ImageNet 的 1,000 類上，第一個答案就對的比例：' },
        { type: 'table', head: ['骨幹', '參數量', '權重檔', 'ImageNet 準確率'], rows: [
          ['AlexNet', '61,100,840', '233.1 MB', '56.5%'], ['VGG-16', '138,357,544', '527.8 MB', '71.6%'], ['ResNet-18', '11,689,512', '44.7 MB', '69.8%'], ['ResNet-50', '25,557,032', '97.8 MB', '76.1%'],
        ] },
        { type: 'p', text: '參數最多的不是最準的。植物園的情況是：40 種樹、兩千張照片、平板不快、記憶體也不多。VGG-16 光是權重就超過 500 MB，先排除。從 ResNet-18 開始比較合理，如果驗證的結果不夠好，再試 ResNet-50。' },
        { type: 'list', ordered: true, items: [
          '資料少，就用已經在大量圖片上訓練過的權重，不要從亂數開始。換掉最後一層，先只訓練它：ResNet-18 換成 40 類，是 (512 ＋ 1) × 40 ＝ 20,520 個參數，兩千張照片比較應付得來。',
          '先選小的做完一遍，看到驗證結果，再決定要不要換大的。',
          '圖很小、種類很少，例如 DL13 的點單，幾層卷積就夠了，用不到 18 層。',
          '要在裝置上跑，就在那台裝置上量時間和記憶體。參數量只告訴你檔案多大，不會告訴你多快。',
        ] },
        { type: 'callout', tone: 'note', title: 'ImageNet 的名次不是你的名次', text: 'ImageNet 的照片多半是日常物品和動物。在上面差 1%，換成樹葉、X 光片或衛星照片，不一定還有差別。最後要看的是自己的驗證資料。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dl14-q-double', prompt: '一層 3 × 3 的卷積，輸入和輸出都是 64 個通道。把兩邊都改成 128，參數大約變成幾倍？',
      options: ['2 倍', '4 倍', '8 倍', '不變，卷積核一樣大'],
      answer: 1, explanation: '權重是 3 × 3 × 輸入通道 × 輸出通道，兩個都加倍就是 4 倍：從 36,928 變成 147,584。',
    },
    {
      id: 'dl14-q-where', prompt: '想讓 VGG-16 的權重檔小很多，又盡量不動看圖的部分。先改哪裡最有效？',
      options: ['把 3 × 3 的卷積核改成 5 × 5', '拿掉第一層卷積', '把池化改成平均池化', '用全域平均池化取代攤平，讓全連接層變小'],
      answer: 3, explanation: '將近九成的參數在三層全連接，第一層全連接就占四分之三。先把 512 × 7 × 7 個數字平均成 512 個，後面的全連接就小得多。池化沒有參數，改哪一種都省不到。',
    },
    {
      id: 'dl14-q-degrade', prompt: '同樣的疊法，20 層的訓練錯誤率 8%，56 層的訓練錯誤率 12%，驗證錯誤率也是 56 層比較高。這是什麼問題？',
      options: ['深的網路沒有訓練好，不是過擬合', '過擬合，要加 dropout', '驗證資料太少', '參數不夠，要再加深'],
      answer: 0, explanation: '過擬合的訓練錯誤率應該很低。這裡連訓練資料都比較差，表示深的網路沒有找到好的權重。殘差連接就是為了這種情形提出的。',
    },
    {
      id: 'dl14-q-add', prompt: '殘差區塊的 f(x) 輸出 128 × 28 × 28，輸入 x 是 64 × 56 × 56。捷徑該怎麼做？',
      options: ['直接相加，PyTorch 會自動補 0', '把 x 攤平再相加', '在捷徑上放 1 × 1、stride 2、輸出 128 個通道的卷積', '拿掉捷徑，這一個區塊不需要'],
      answer: 2, explanation: '相加的兩邊形狀要一樣。1 × 1 的卷積把通道從 64 變成 128，stride 2 把 56 變成 28。ResNet-18 的第 2、3、4 組，第一個區塊都是這樣。',
    },
    {
      id: 'dl14-q-one', prompt: '關於 1 × 1 卷積，哪一個說法正確？',
      options: ['它把每個位置的所有通道加權相加，可以改變通道數', '它只是把每個數字乘上同一個數，沒有用', '它會讓感受野變大', '它沒有參數'],
      answer: 0, explanation: '卷積核的厚度等於輸入通道數，所以能混合通道。因為只看一個位置，感受野不變。256 變 64 的 1 × 1 卷積有 16,448 個參數。',
    },
    {
      id: 'dl14-q-small', prompt: '手上有 600 張照片，要分成 5 種零件瑕疵，最後要在產線的小電腦上執行。哪一個開始的方式比較好？',
      options: ['從亂數開始訓練 VGG-16，參數多比較準', '自己設計一個 100 層、沒有捷徑的網路', '先選 ImageNet 準確率最高的模型，再想辦法放進小電腦', '用預先訓練好的 ResNet-18，換掉最後一層，再到小電腦上量速度'],
      answer: 3, explanation: '照片少，從亂數訓練一億多個參數很容易過擬合。先用小的、訓練過的骨幹，得到可以比較的結果，再在真正要用的裝置上量時間。',
    },
    {
      id: 'dl14-q-three', prompt: '三層 3 × 3 卷積（中間都有 ReLU）取代一層 7 × 7，通道數不變。哪一個說法錯誤？',
      options: ['感受野一樣是 7 × 7', '三層 3 × 3 的參數比較多，因為層數多', '多了兩次非線性', '三層 3 × 3 的權重是 27 × 通道的平方'],
      answer: 1, explanation: '三層是 3 × 9 ＝ 27 倍通道平方，一層 7 × 7 是 49 倍，所以三層的參數比較少。',
    },
  ],
  ml: {
    datasets: [],
    explorers: [
      {
        type: 'architecture', id: 'dl14-x-classic', title: '三個經典架構，逐層看', views: ['layers'],
        description: '換架構，看每一層的輸出形狀、參數量，以及占全部的多少。',
        architectures: [LENET, ALEXNET, VGG],
      },
      {
        type: 'architecture', id: 'dl14-x-count', title: '算一層的參數', views: ['count'],
        description: '換卷積核大小、通道數，以及後面用偏差還是 batch norm，看算式怎麼變。',
        architectures: [], count: { size: 3, from: 64, to: 64 },
      },
      {
        type: 'architecture', id: 'dl14-x-residual', title: '有捷徑和沒有捷徑', views: ['residual'],
        description: '換層數，比較每一層的權重收到多大的梯度。',
        architectures: [], residual: { width: 8, spread: 0.3, seed: 7, depths: [5, 10, 20, 30] },
      },
      {
        type: 'architecture', id: 'dl14-x-resnet', title: 'ResNet-18，逐層看', views: ['layers'],
        description: '一列是一個殘差區塊，兩層卷積和捷徑的參數都算在裡面。',
        architectures: [RESNET],
      },
    ],
    exercises: [
      {
        id: 'dl14-m-count', kind: 'table', title: '練習一：參數量',
        statement: '先自己算，再用「算一層的參數」核對。沒有特別說明時，每個輸出通道都有一個偏差。',
        blanks: [
          { id: 'first', label: '5 × 5，1 個通道變 6 個', query: count(5, 1, 6), answer: 156 },
          { id: 'wide', label: '3 × 3，64 個通道變 128 個', query: count(3, 64, 128), answer: 73856 },
          { id: 'one', label: '1 × 1，256 個通道變 64 個', query: count(1, 256, 64), answer: 16448 },
          { id: 'norm', label: '3 × 3，64 個通道變 64 個，接 batch norm、不用偏差', query: count(3, 64, 64, true), answer: 36992 },
          { id: 'dense', label: 'LeNet-5 的「全連接 1」：16 × 5 × 5 接到 120', query: of(LENET, 'parameters', '全連接 1'), answer: 48120 },
        ],
        hints: ['（k × k × 輸入通道 ＋ 1）× 輸出通道。', 'batch norm 每個輸出通道有兩個要學的數字。', '全連接：（輸入的數字個數 ＋ 1）× 輸出。'],
        explanation: '(25 × 1 ＋ 1) × 6 ＝ 156。(9 × 64 ＋ 1) × 128 ＝ 73,856。(256 ＋ 1) × 64 ＝ 16,448。9 × 64 × 64 ＋ 2 × 64 ＝ 36,992。(400 ＋ 1) × 120 ＝ 48,120。',
        mistakes: [
          { answer: { first: '150', wide: '73728', one: '16384', norm: '36864', dense: '48000' }, why: '只算了權重。每個輸出通道還有一個偏差，batch norm 則是兩個。' },
          { answer: { first: '156', wide: '1280', one: '128', norm: '704', dense: '48120' }, why: '卷積核有厚度：每個輸出通道的卷積核，要看輸入的每一個通道，所以是相乘。只有 1 個輸入通道時看不出差別。' },
        ],
      },
      {
        id: 'dl14-m-read', kind: 'table', title: '練習二：讀架構表',
        statement: '用兩個「逐層看」的探索器，或自己從第一層往下推。',
        blanks: [
          { id: 'side', label: 'ResNet-18，「區塊 3-1」輸出的一邊', query: of(RESNET, 'side', '區塊 3-1'), answer: 14 },
          { id: 'channels', label: 'ResNet-18，「全域平均」之後有幾個數字', query: of(RESNET, 'channels', '全域平均'), answer: 512 },
          { id: 'last', label: 'VGG-16，最後一次池化後的一邊', query: of(VGG, 'side', '池化 5'), answer: 7 },
          { id: 'most', label: 'VGG-16，「全連接 1」的參數占全部的比例（0 到 1，誤差 0.01 以內）', query: of(VGG, 'share', '全連接 1'), answer: 0.743, tolerance: 0.01 },
        ],
        hints: ['224 經過開頭的卷積變 112，再池化是 56，之後每一組再減半。', 'VGG-16 的卷積都不改變長寬，只有池化減半，一共 5 次。', '102,764,544 ÷ 138,357,544。'],
        explanation: 'ResNet-18：224、112、56，第二組 28，第三組 14。全域平均後每個通道一個數字，512 個。VGG-16：224 減半 5 次是 7。102,764,544 ÷ 138,357,544 大約 0.743。',
        mistakes: [
          { answer: { side: '28', channels: '512', last: '7', most: '0.743' }, why: '28 是第二組的大小。第三組的第一個區塊再減半一次，是 14。' },
          { answer: { side: '14', channels: '25088', last: '7', most: '0.743' }, why: '25,088 是 512 × 7 × 7，攤平的結果。全域平均池化把每個通道的 7 × 7 格變成一個數字。' },
        ],
      },
      {
        id: 'dl14-m-who', kind: 'classify', title: '練習三：這是誰的想法？',
        statement: '下面的做法，最能代表哪一個？',
        categories: ['VGG', 'ResNet', '1 × 1 卷積'],
        items: [
          { id: 'dl14-c-three', text: '整個網路只用 3 × 3 的卷積，疊幾層就池化一次', answer: 0, why: '整齊地重複 3 × 3，是 VGG 的特色。' },
          { id: 'dl14-c-add', text: '把這幾層的輸入，加回它們的輸出', answer: 1, why: '這就是殘差連接。' },
          { id: 'dl14-c-thin', text: '先把 256 個通道壓成 64 個，再做比較貴的運算', answer: 2, why: '不看旁邊的格子，只改變通道數。' },
          { id: 'dl14-c-zero', text: '多出來的層不需要的時候，只要學會輸出 0', answer: 1, why: '有了捷徑，f(x) 是 0 就等於原樣輸出。' },
          { id: 'dl14-c-big', text: '最後接三層很大的全連接，占了將近九成的參數', answer: 0, why: 'ResNet 用全域平均池化，全連接只占一小部分。' },
        ],
        hints: ['看到「加回去」就想到捷徑。'],
        explanation: 'VGG 靠重複 3 × 3 加深，ResNet 靠捷徑讓更深的網路訓練得起來，1 × 1 卷積負責調整通道數。它們常常一起出現：ResNet 的捷徑需要改變形狀時，用的就是 1 × 1 卷積。',
        mistakes: [
          { answer: { 'dl14-c-three': '0', 'dl14-c-add': '1', 'dl14-c-thin': '2', 'dl14-c-zero': '0', 'dl14-c-big': '0' }, why: 'VGG 沒有捷徑，一層要原樣輸出就得把權重調得剛剛好。輸出 0 就等於不改變，是殘差連接才有的好處。' },
        ],
      },
    ],
  },
};
