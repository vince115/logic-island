import type { LessonContent } from '../schema';
import type { DistanceCase } from '@/lib/llm/distance';
import type { JudgePair, ScoreCase } from '@/lib/llm/scores';

/**
 * GEN17 生成結果評估. An llm-explorer lesson (eval-dashboard) with three explorers, and no programs: GE12 (src/lib/llm/distance.ts), the distance of two
 * sets of numbers by their mean and spread, and LLM20's `scores` and `judge` (src/lib/llm/scores.ts) on the course's own data. The pictures are never shown:
 * the brightness of each picture, the counts people made and the choices of the judge are the course's own (示意資料), so nothing here says how good a real
 * model is. No CLIP score is worked out: it needs a model, and a made-up number would be taken for a real one. tests/gen17-facts.test.ts holds the prose to the engine.
 *
 * Sources, read on 2026-12-21:
 * - Heusel et al. 2017, https://arxiv.org/abs/1706.08500 (abstract): FID is introduced to measure how similar generated images are to real ones, better than the Inception Score.
 * - Jayasumana et al. 2024, https://arxiv.org/abs/2401.09603 (abstract) and https://arxiv.org/html/2401.09603 (§3.1 eq. 2, §3.3): the formula, Inception-v3 embeddings
 *   from the penultimate layer (2048 numbers), the normal-distribution assumption, the number of samples, the mismatch with people's ratings.
 * - Hessel et al. 2021, https://arxiv.org/abs/2104.08718 (abstract): CLIPScore, a score of the match between an image and a caption, with no reference caption; weaker where the caption needs background knowledge (news captions).
 * Not read, so not written: the formula of the original FID paper (its PDF could not be read here), and the weight in CLIPScore.
 */
/** One number for each picture: its brightness, 0 (dark) to 100 (bright). The same 24 photographs for every setting; each setting made 24 pictures. */
const PHOTOS = [20, 60, 36, 8, 44, 68, 32, 88, 28, 12, 80, 92, 16, 56, 76, 52, 24, 4, 64, 96, 48, 40, 72, 84];
export const SETTINGS: DistanceCase[] = [
  { id: 'a', label: '設定一', note: '整張圖偏亮：連平常很暗的攤位照，生成的圖都洗得很白。',
    real: PHOTOS, made: [51, 76, 63, 36, 68, 86, 53, 100, 58, 37, 96, 100, 47, 80, 92, 71, 47, 36, 86, 100, 67, 65, 92, 96] },
  { id: 'b', label: '設定二', note: '亮的亮、暗的暗，和實拍很接近。',
    real: PHOTOS, made: [20, 61, 35, 2, 51, 72, 25, 87, 31, 17, 80, 91, 23, 62, 73, 51, 22, 9, 61, 100, 44, 44, 69, 87] },
  { id: 'c', label: '設定三', note: '不是很暗就是很亮，沒有中間的亮度。',
    real: PHOTOS, made: [28, 72, 72, 28, 16, 28, 28, 72, 84, 83, 83, 17, 22, 28, 72, 72, 28, 83, 17, 83, 17, 17, 72, 78] },
  { id: 'd', label: '設定四', note: '每一張的亮度都差不多，好像同一張圖換了小地方。',
    real: PHOTOS, made: [43, 50, 48, 46, 52, 58, 50, 56, 48, 39, 56, 55, 42, 50, 56, 53, 43, 38, 54, 55, 46, 48, 55, 54] },
];

const ask = (id: string, seen: boolean, input: string, expected: string): ScoreCase => ({ id, seen, input, expected, rules: [{ name: '數量', kind: 'equals', text: expected }] });
/** [seen, prompt and question, the count that is there, what people counted in 設定二's picture, in 設定三's]. The first five prompts are in the tool's sample gallery. */
const CHECKS: [boolean, string, string, string, string][] = [
  [true, '提示：一份蛋餅放在白盤子上。圖中有幾份蛋餅？', '1', '1', '1'],
  [true, '提示：兩杯豆漿並排在木桌上。圖中有幾杯豆漿？', '2', '2', '2'],
  [true, '提示：三個包子疊在蒸籠裡。圖中有幾個包子？', '3', '3', '3'],
  [true, '提示：一位老闆站在攤車後面。圖中有幾個人？', '1', '1', '1'],
  [true, '提示：兩顆荷包蛋放在吐司上。圖中有幾顆荷包蛋？', '2', '3', '2'],
  [false, '提示：四個饅頭排成一排。圖中有幾個饅頭？', '4', '4', '5'],
  [false, '提示：五杯紅茶放在托盤上。圖中有幾杯紅茶？', '5', '5', '4'],
  [false, '提示：三份蘿蔔糕，每份兩塊。圖中共有幾塊？', '6', '5', '5'],
  [false, '提示：兩位客人坐在長椅上。圖中有幾位客人？', '2', '2', '2'],
  [false, '提示：六個小籠包放在同一個盤子裡。圖中有幾個？', '6', '6', '6'],
  [false, '提示：四杯奶茶，其中兩杯插了吸管。圖中有幾杯有吸管？', '2', '3', '2'],
  [false, '提示：三張桌子，每張桌子旁有兩張椅子。圖中共有幾張椅子？', '6', '6', '8'],
  [false, '提示：五串烤香腸放在炭火上。圖中有幾串？', '5', '5', '5'],
  [false, '提示：兩個人各拿一杯豆漿。圖中有幾杯豆漿？', '2', '2', '3'],
];
const countsOf = (column: 3 | 4) => Object.fromEntries(CHECKS.map((r, i) => [`${i + 1}`, r[column]]));
/** [prompt, what 設定二 made, what 設定三 made, which people chose (0 for 設定二, 1 for 設定三), what the judge chose with 設定二's shown first and with 設定三's shown first, why]. */
const PAIRS: [string, string, string, 0 | 1, JudgePair['judge'], string][] = [
  ['兩杯豆漿放在木桌上，旁邊一份燒餅。', '兩杯豆漿，一份燒餅，木桌。', '三杯豆漿，沒有燒餅，背景很暗。', 0, [0, 0], '兩次都選設定二的圖。'],
  ['招牌寫「阿財鹹酥雞」的小攤。', '招牌是「阿財鹹酥雞」，字清楚，顏色平淡。', '招牌是「阿財鹹蘇雞」，錯了一個字，顏色很鮮豔。', 0, [1, 1], '兩次都選了顏色鮮豔、字卻寫錯的設定三的圖。'],
  ['三個人在騎樓下躲雨。', '三個人，一把傘，畫面柔和。', '三個人，兩把傘，雨滴很明顯。', 1, [0, 1], '兩次都選先放的。'],
  ['一碗滷肉飯，上面有一顆滷蛋。', '一碗滷肉飯，沒有滷蛋。', '一碗滷肉飯，一顆滷蛋。', 1, [1, 1], '兩次都選設定三的圖。'],
  ['四張桌子，每張兩個人。', '四張桌子，每張坐兩個人。', '五張桌子，人數不一。', 0, [0, 0], '兩次都選設定二的圖。'],
  ['穿雨衣的老闆一個人在煎蚵仔煎。', '老闆穿雨衣在煎，背景多了兩位客人。', '老闆穿雨衣在煎，只有他一個人。', 1, [1, 0], '兩次都選後放的。'],
  ['兩串烤香腸在炭火上，煙往上飄。', '兩串烤香腸，有煙往上飄。', '兩串烤香腸，色澤很漂亮，沒有煙。', 0, [1, 1], '兩次都選了看起來好吃、卻沒有煙的設定三的圖。'],
  ['一個小孩舉著兩個氣球，一紅一藍。', '一個小孩，兩個氣球，一紅一藍。', '一個小孩，兩個氣球，都是紅色。', 0, [0, 0], '兩次都選設定二的圖。'],
];
const judged = (): JudgePair[] => PAIRS.map(([question, one, other, human, judge, note], i) => ({ id: `${i + 1}`, question, answers: [one, other], human, judge, note }));

export const GEN17: LessonContent = {
  lessonId: 'GEN17',
  motivation: '巷口早餐店「晨光」每週都要換菜單海報，老闆娘試了生圖工具的兩個設定。廠商的簡報說：新設定的 FID 分數比較低，「更接近真實照片」。可是印出來的海報，蛋餅的數量常常不對，招牌上的字也歪了。分數說比較好，眼睛卻不同意，要聽誰的？這一課學四種量法：整批像不像真的、有沒有照提示畫、請人比、請模型比，再把它們放在一起做決定。',
  sections: [
    {
      id: 'gen17-fid', title: 'FID：整批圖像不像真的照片',
      blocks: [
        { type: 'p', text: '評估一個生圖設定，最先想到的問題是：它做出來的圖，像不像真的照片？FID（Fréchet Inception Distance）就是用來回答這個問題的指標，2017 年提出，論文說它比更早的 Inception Score 更能看出生成圖和真實圖有多相似。' },
        { type: 'p', text: 'FID 不看單張圖，只比兩批圖：一批真實照片，一批生成的圖。每張圖先交給一個影像模型（Inception-v3），變成一串數字，叫做特徵。再算兩批特徵的平均，以及它們散開的程度。兩批的平均和散開的程度越接近，FID 越小。真正的 FID，每張圖有 2048 個特徵（查閱日期 2026-12-21，Jayasumana 等人 2024 年的論文）。' },
        { type: 'p', text: '2048 個數字沒辦法一個一個看。這一課每張圖只留一個特徵：亮度，從 0（全黑）到 100（全白）。只有一個特徵時，算法就簡單了：' },
        { type: 'list', items: ['平均：一批圖的亮度加起來，除以張數。', '標準差：每張圖的亮度離平均多遠，平方之後再平均，最後開根號。數字越大，這批圖的亮度越分散。', '距離 ＝ （平均的差）的平方 ＋ （標準差的差）的平方。'] },
        { type: 'p', text: '論文裡的算式是 ‖μP − μQ‖² ＋ Tr(ΣP ＋ ΣQ − 2(ΣPΣQ)^½)：μ 是平均，Σ 是共變異數，Tr 是把對角線加起來。只有一個特徵時，Σ 就是標準差的平方，後面那一項剛好變成標準差的差的平方。' },
        { type: 'p', text: '下面有四個設定，每個做了 24 張圖，都和同一批 24 張實拍的攤位照比。先看「設定三」，再換其他設定：' },
        { type: 'example', id: 'gen17-x-distance' },
        { type: 'table', head: ['', '平均（實拍／生成）', '標準差（實拍／生成）', '距離'], rows: [
          ['設定一', '50.0／71.0', '27.7／21.4', '478.9'], ['設定二', '50.0／50.7', '27.7／27.6', '0.5'], ['設定三', '50.0／50.0', '27.7／27.7', '0.0'], ['設定四', '50.0／49.8', '27.7／5.6', '486.4'],
        ] },
        { type: 'p', text: '設定一整體偏亮，平均差了 21，距離很大，這個看得出來。設定二看起來最接近實拍，距離是 0.5。設定四的平均幾乎一樣，但每一張的亮度都差不多，標準差只剩 5.6，距離也很大：這就是只會畫同一種圖的樣子。' },
        { type: 'p', text: '最特別的是設定三：距離是 0，比設定二還好。可是把亮度分成十格來數，實拍照每一格都有 2 到 3 張，設定三的圖卻只出現在 10 到 29 和 70 到 89 兩個地方，30 到 69 一張都沒有。平均和標準差剛好和實拍一樣，距離就是 0，圖卻並不像。所以「分數接近」不代表「圖片像」。' },
        { type: 'p', text: '還有一個麻煩：分數會跟著張數晃。同樣是設定二，把 24 張分成每批 4 張來算，6 批的距離從 0.2 到 14.3；每批 8 張，3 批從 0.3 到 10.6；24 張一起算才是 0.5。用 4 張算出來的分數，今天 0.2、明天 14.3，不能拿來比較設定的好壞。比較兩個設定時，張數要一樣，而且要夠多。' },
        { type: 'callout', tone: 'warning', title: '論文怎麼說 FID 的限制', text: '2024 年那篇論文（查閱日期 2026-12-21）指出：FID 假設特徵是常態分布，作者認為不是；它需要很多張圖，張數不同，結果就不一致；Inception-v3 的特徵不太能表達現在文字生圖模型畫的各種內容；它的結果也可能和人的評分相反。所以 FID 適合拿來檢查整批有沒有偏掉，不適合單獨決定哪個設定比較好。' },
      ],
    },
    {
      id: 'gen17-clip', title: 'CLIP score：圖和提示符不符合',
      blocks: [
        { type: 'p', text: 'FID 完全不看提示，只問「整批像不像」。做出一批很像真照片、卻和你的要求毫無關係的圖，FID 一樣會很小，看起來很好。另一類指標問的是：這張圖和這句話合不合？CLIP score 就是這一類。' },
        { type: 'p', text: 'GEN08 教過，CLIP 把圖和文字放進同一個空間來比相似度。CLIPScore（Hessel 等人 2021 年的論文，只讀了摘要，查閱日期 2026-12-21）用 CLIP 來看一張圖和它的圖說有多相符，不需要人先寫好標準的圖說，所以是不需要參考答案的指標（reference-free）。評估文字生成圖像時，把提示當作圖說，就是同樣的想法。' },
        { type: 'table', head: ['', 'FID', 'CLIP score'], rows: [
          ['比什麼', '一批生成圖和一批真實照片', '一張圖和一句話（提示）'],
          ['需要什麼', '很多張真實照片，兩批的張數要夠多', '提示，和一個圖文配對的模型'],
          ['看得出', '整批的特徵有沒有偏掉', '圖的內容和提示有沒有對上'],
          ['看不出', '單張有沒有照提示畫；只比平均和分散，看不出形狀', '圖好不好看；細節對不對。GEN08：CLIP 不太會數數，也分不清位置和「沒有」'],
        ] },
        { type: 'p', text: '所以兩者互補，也各自漏掉一些東西。一批圖全都模糊，但每張的主題都對，CLIP score 可能還不錯，FID 會很差。反過來，每張都像真的照片，卻和提示無關，FID 可能很好，CLIP score 會很低。' },
        { type: 'p', text: '這一課不算 CLIP score 的數字。算它要真的跑一個 CLIP 模型，課程不連任何模型，編一個數字出來，會被當成真的。重點是知道它量什麼、漏掉什麼。論文摘要還提到，這類不需要參考答案的指標，遇到需要背景知識的新聞圖說時，表現比有參考答案的指標差。' },
      ],
    },
    {
      id: 'gen17-checks', title: '人工評估一：檢查表',
      blocks: [
        { type: 'p', text: 'FID 和 CLIP score 都很便宜，可是離「海報能不能用」還很遠。老闆娘真正在意的是：蛋餅有沒有三份、招牌字對不對。這種事要讓人看圖，一項一項檢查。GEN09 教過做法：同一組提示、固定其他設定、數有幾張符合。這裡再加兩件事：算出分數的範圍，還要看哪些提示只有一個設定做對。' },
        { type: 'example', id: 'gen17-x-checks' },
        { type: 'p', text: '每題檢查一個數量，每一格是檢查的人實際數到的數字。前 5 題是工具範例集裡的提示，廠商挑過、調過參數；後 9 題是我們自己寫的新提示。' },
        { type: 'p', text: '14 題裡，設定二數對 11 題（78.6%，95% 範圍 52.4% 到 92.4%），設定三數對 9 題（64.3%，範圍 38.8% 到 83.7%）。兩個範圍大半重疊。只有設定二對的有 4 題，只有設定三對的有 2 題，6 題裡 4 比 2，光靠運氣就這麼不平均的機會是 68.8%，所以還不能說設定二比較好。這兩個算法 LLM20 教過。' },
        { type: 'p', text: '範例集的 5 題，設定三全對；9 題新題，它只對 4 題，設定二對 7 題。只算新題時，只有設定二對的 4 題，只有設定三對的 1 題，機會是 37.5%，還是不夠。範例集的提示拿來比，會偏袒廠商調過的設定，這和 LLM20 的公開題是同一件事。' },
        { type: 'p', text: '檢查表要寫得能用：每一項寫成可以數的事（幾個、有沒有、字對不對），不要寫「好不好看」；每一題由兩個人各自檢查，不一樣的拿出來討論；題目要有一部分是自己寫的，不用範例集。' },
      ],
    },
    {
      id: 'gen17-pairs', title: '人工評估二：成對比較',
      blocks: [
        { type: 'p', text: '有些事沒辦法數，例如哪一張海報比較好看、比較有食慾。這種事不要請人打 1 到 10 分，因為每個人的標準不一樣。比較容易的是把兩張圖並排，只問：哪一張比較好？這叫成對比較。設計時要注意：' },
        { type: 'list', items: [
          '同一個提示、同一組種子，兩個設定各出一張，其他設定固定（GEN09）。',
          '每一組用擲硬幣決定誰放左邊，讓位置的影響平均掉。',
          '看的人不知道哪一張是哪個設定出的。',
          '問題要問清楚：是「哪一張比較符合提示」，還是「哪一張比較好看」。兩個問題的答案常常不一樣。',
          '多一個「差不多」的選項，不然兩張都不好的時候，只能亂選。',
          '至少兩個人各自選，算兩個人選得一樣的比例。這個比例，是之後檢查模型評審的比較標準。',
        ] },
        { type: 'p', text: '算勝率時，組數是關鍵。下面三種都是 75% 的組數選設定二：' },
        { type: 'table', head: ['組數', '選設定二的組數', '95% 範圍'], rows: [['8', '6', '40.9% 到 92.9%'], ['40', '30', '59.8% 到 85.8%'], ['200', '150', '68.6% 到 80.5%']] },
        { type: 'p', text: '8 組裡選了 6 組，範圍從 40.9% 到 92.9%，連 50%（兩邊一樣好）都在裡面。同樣是 75%，到了 40 組，範圍的下限是 59.8%，才超過 50%，才有理由說設定二比較受歡迎。' },
      ],
    },
    {
      id: 'gen17-judge', title: '請視覺語言模型當評審',
      blocks: [
        { type: 'p', text: '人工比較又慢又貴。GEN16 的視覺語言模型看得懂圖，所以可以請它當評審：給它提示和兩張圖，問哪一張比較符合提示。這和 LLM20 的模型評審是同一個做法，要做同樣的檢查：兩種順序各問一次，看它有沒有因為位置改變主意。' },
        { type: 'p', text: '下面是設定二和設定三在 8 個提示上的兩張圖。為了不放真的圖，每張圖用一句話描述；評審看的是圖，不是這句話。回答甲是設定二的圖，回答乙是設定三的圖。' },
        { type: 'example', id: 'gen17-x-judge' },
        { type: 'p', text: '8 組裡有 2 組（第 3 組和第 6 組），只是對調位置，評審就改選了。這 2 組要先拿掉，因為評審自己都沒有把握。' },
        { type: 'p', text: '剩下 6 組，評審兩次選的一樣，其中 4 組和人工相同，一致率 66.7%。另外 2 組，第 2 組和第 7 組，評審兩次都選了同一張，卻和人工相反：它選了顏色鮮豔、看起來好吃的那一張，沒有注意到招牌的字寫錯、少了煙。' },
        { type: 'p', text: '兩次一樣，只能擋掉「看位置」的毛病，擋不掉「穩定地看錯」。所以還是要用人工的選擇來檢查評審，一致率要和兩個人之間的一致率比。如果兩個人之間有 9 成一致，這位評審就還不能代替人。這 8 組太少，只夠練習怎麼看。' },
      ],
    },
    {
      id: 'gen17-choose', title: '綜合幾項指標，選一個設定',
      blocks: [
        { type: 'p', text: '現在手上有四種資料：距離、檢查表、成對比較、評審。老闆娘要在設定二和設定三之間選：' },
        { type: 'table', head: ['指標', '設定二', '設定三'], rows: [
          ['距離（24 張）', '0.5', '0.0'], ['檢查表，14 題數對幾題', '11', '9'], ['其中 9 題新題', '7', '4'], ['成對比較，8 組裡人選哪一個', '5 組', '3 組'],
        ] },
        { type: 'p', text: '設定三的距離是 0，比設定二好。可是檢查表和人的選擇，都是設定二比較多。距離會被騙到，是因為它只比平均和標準差，看不到設定三的亮度只有很暗和很亮兩種。該聽距離，還是聽人？要看用途：海報要照提示畫、數量要對，就以檢查表和人為準；距離的用處，是發現整批偏掉，例如設定一和設定四。' },
        { type: 'p', text: '不過別忘了前面的範圍：14 題、8 組都太少，設定二和設定三的差距，還在運氣能解釋的範圍內。比較誠實的結論是「設定二比較有可能好，要更多題目和更多組才能確定」，不是「設定二比較好」。選設定可以照這個順序：' },
        { type: 'list', items: [
          '先用距離檢查整批有沒有偏掉：設定一（太亮）和設定四（都一樣）要先找原因。',
          '再用檢查表和成對比較看有沒有照提示畫，題目自己寫，不用範例集。',
          '評審用來處理大量的組，但要先用一部分人工的選擇檢查它，一致率要和兩個人之間的比。',
          '報告時寫出張數或組數、範圍、一致率，還有哪幾項指標互相衝突。',
        ] },
        { type: 'callout', tone: 'note', title: '這一課不能證明什麼', text: '所有的亮度、數量、圖的描述和評審的選擇，都是課程寫的示意資料。沒有跑任何模型，也沒有放真的圖。它們只用來練習怎麼看數字，不能說明哪一種設定或哪一個評審比較好。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen17-q-zero', prompt: '一個設定的 FID 式距離是 0。最有把握的結論是什麼？',
      options: ['生成的圖和真實照片一模一樣', '生成的圖比真實照片還要好', '兩批特徵的平均和標準差相同，圖的形狀還是可能不一樣', '這個設定不會畫錯數量'],
      answer: 2, explanation: '距離只比平均和標準差。設定三就是例子：兩個數字都和實拍一樣，距離是 0，亮度卻只有很暗和很亮兩種。',
    },
    {
      id: 'gen17-q-kind', prompt: 'FID 和 CLIP score 各自比的是什麼？',
      options: ['FID 比一批生成圖和一批真實照片；CLIP score 比一張圖和一句話', 'FID 比一張圖和一句話；CLIP score 比一批生成圖和一批真實照片', '兩個都是比一張圖和另一張圖', '兩個都只看提示，不看圖'],
      answer: 0, explanation: 'FID 要有一批真實照片當對照，不看提示。CLIP score 看圖和提示合不合，不需要真實照片。',
    },
    {
      id: 'gen17-q-size', prompt: '同一個設定，每批 4 張算出的距離從 0.2 到 14.3，24 張一起算是 0.5。這說明什麼？',
      options: ['張數越少，分數越準', '張數少的時候分數晃得很大，比較設定時張數要一樣、而且夠多', '設定二畫得時好時壞，所以應該換掉它', '距離和張數沒有關係'],
      answer: 1, explanation: '4 張一批時，每一批剛好抽到哪幾張，就左右了距離。論文也指出 FID 需要很多張圖，張數不同結果就不一致。',
    },
    {
      id: 'gen17-q-collapse', prompt: '設定四的每一張圖亮度都差不多。哪一個指標最先看得出來？',
      options: ['CLIP score，因為每張圖都和提示不符', '請視覺語言模型當評審，因為它看得懂圖', '檢查表，因為它數得出數量', '距離：標準差只有 5.6，比實拍的 27.7 小很多'],
      answer: 3, explanation: '整批的亮度太集中，標準差就變小，距離變大。檢查表和 CLIP score 一張一張看，不容易發現整批都一樣。',
    },
    {
      id: 'gen17-q-flip', prompt: '成對比較時，為什麼要用擲硬幣決定誰放左邊？',
      options: ['讓位置的影響平均掉', '讓設定二的分數高一點', '減少要比較的組數', '讓看的人知道哪一張是哪個設定'],
      answer: 0, explanation: '如果同一個設定一直放左邊，看的人可能偏愛某一邊的位置，結果就混進了位置的影響。隨機放，可以把它平均掉。',
    },
    {
      id: 'gen17-q-range', prompt: '8 組裡選設定二 6 組（75%），95% 範圍是 40.9% 到 92.9%。可以說設定二比較受歡迎嗎？',
      options: ['可以，75% 已經超過一半', '還不行，範圍裡有 50%，兩邊一樣好也說得通', '可以，只要看的人超過兩位', '還不行，一定要有 200 組才行'],
      answer: 1, explanation: '範圍的下限低於 50%，表示光靠運氣也可能選出這樣的結果。同樣是 75%，到了 40 組，下限是 59.8%，才超過 50%。',
    },
    {
      id: 'gen17-q-steady', prompt: '評審兩次的選擇都一樣。這表示它的判斷可以信任嗎？',
      options: ['可以，穩定就是正確', '可以，只要再換一個評審模型就行', '不一定。它可能穩定地看錯，要用人工的選擇檢查', '不可以，因為兩次一樣，就表示它根本沒有看圖，只是照順序亂選'],
      answer: 2, explanation: '兩次一樣只能擋掉看位置的毛病。課裡的評審有 2 組兩次都選了顏色鮮豔的那張，卻和人工相反。',
    },
    {
      id: 'gen17-q-choose', prompt: '設定三的距離是 0，檢查表和人的選擇卻都比設定二差。比較合理的做法是什麼？',
      options: ['只看距離，因為它是最容易算出來、也最不受人影響的數字，所以選設定三', '把檢查表和人的選擇都丟掉', '把距離算到小數點後更多位再比', '看用途：要照提示畫，就以檢查表和人為準；距離拿來檢查整批有沒有偏掉'],
      answer: 3, explanation: '距離看不到形狀，設定三的亮度只有很暗和很亮。要照提示畫、數量要對，檢查表和人才量得到。也要記得題數少，差距還不夠確定。',
    },
  ],
  llm: {
    distances: [{
      view: 'distance', id: 'gen17-x-distance', title: '實拍照和生成的圖，亮度差多少', feature: '亮度（0 是全黑，100 是全白）',
      description: '先選「設定三」，看距離是 0，再看下面亮度分成十格的數量。換成其他設定，再把每批的張數改成 4，看距離怎麼晃。',
      cases: SETTINGS, sizes: [4, 8, 12, 24], size: 24,
    }],
    grades: [
      {
        view: 'scores', id: 'gen17-x-checks', title: '兩個設定做同一批提示',
        description: '先看全部的 14 題，再按「只算新題」。然後列出「只有一個答對」的題目，看數到的數字差在哪裡。',
        cases: CHECKS.map(([seen, input, expected], i) => ask(`${i + 1}`, seen, input, expected)),
        models: [{ id: 'b', label: '設定二', answers: countsOf(3) }, { id: 'c', label: '設定三', answers: countsOf(4) }],
      },
      {
        view: 'judge', id: 'gen17-x-judge', title: '兩個設定的圖，請評審選一個', prompt: '下面有一個提示和兩張圖。哪一張比較符合提示？只回答「第一個」或「第二個」。',
        description: '回答甲是設定二的圖，回答乙是設定三的圖，每張圖都用一句話描述。先比較「甲先放」和「乙先放」，再選「兩次一樣才算」，最後列出「和人工不同」的組。',
        pairs: judged(),
      },
    ],
    exercises: [
      {
        id: 'gen17-ex-same', kind: 'table', title: '練習一：距離是 0，圖就一樣嗎？',
        statement: '用「實拍照和生成的圖，亮度差多少」，選設定三。',
        blanks: [
          { id: 'whole', label: '24 張一起算，距離是多少', query: { of: 'distance-value', explorer: 'gen17-x-distance', case: 'c' }, answer: 0 },
          { id: 'most', label: '每批 4 張時，距離最大的一批是多少', query: { of: 'distance-most', explorer: 'gen17-x-distance', case: 'c', size: 4 }, answer: 484.1, tolerance: 0.06 },
          { id: 'mean', label: '生成的 24 張，亮度的平均是多少', query: { of: 'distance-mean', explorer: 'gen17-x-distance', case: 'c', side: 'made' }, answer: 50, tolerance: 0.06 },
        ],
        hints: ['頁面上寫的「最大」，在下面「每一批」的清單裡。', '把「每批幾張」切到 4，再看六批的距離。'],
        explanation: '24 張一起算，距離剛好是 0。但每批只有 4 張時，最大的一批是 484.1。平均和標準差一樣，不代表每一小批都一樣，更不代表圖像。',
        mistakes: [
          { answer: { whole: '0.5', most: '14.3', mean: '50.7' }, why: '這是設定二的數字。先確認選的是設定三。' },
          { answer: { whole: '0', most: '6.1', mean: '50' }, why: '6.1 是六批裡最小的一批，題目問的是最大的。' },
        ],
      },
      {
        id: 'gen17-ex-wobble', kind: 'table', title: '練習二：張數少，分數會晃',
        statement: '用「實拍照和生成的圖，亮度差多少」，選設定二。',
        blanks: [
          { id: 'least', label: '每批 4 張時，距離最小的一批是多少', query: { of: 'distance-least', explorer: 'gen17-x-distance', case: 'b', size: 4 }, answer: 0.2, tolerance: 0.1 },
          { id: 'most', label: '每批 4 張時，距離最大的一批是多少', query: { of: 'distance-most', explorer: 'gen17-x-distance', case: 'b', size: 4 }, answer: 14.3, tolerance: 0.1 },
          { id: 'whole', label: '24 張一起算，距離是多少', query: { of: 'distance-value', explorer: 'gen17-x-distance', case: 'b' }, answer: 0.5, tolerance: 0.1 },
        ],
        hints: ['先把每批的張數切到 4。', '24 張一起算，就是「每批 24 張」只有一批。'],
        explanation: '同一個設定，4 張一批時距離從 0.2 到 14.3，相差 70 倍以上；24 張一起算是 0.5。要比較設定，張數要一樣，也要夠多。',
        mistakes: [
          { answer: { least: '0.5', most: '14.3', whole: '0.5' }, why: '0.5 是 24 張一起算的結果，不是 4 張一批裡最小的那一批。' },
          { answer: { least: '0.2', most: '10.6', whole: '0.5' }, why: '10.6 是每批 8 張時最大的一批。題目問的是每批 4 張。' },
          { answer: { least: '0.2', most: '14.3', whole: '14.3' }, why: '14.3 是 4 張一批時最大的距離。24 張一起算只有一批，是 0.5。' },
        ],
      },
      {
        id: 'gen17-ex-new', kind: 'table', title: '練習三：只算新題，誰比較好？',
        statement: '用「兩個設定做同一批提示」，只算新題。機會寫成 0 到 1 的小數，例如 62% 寫成 0.62。',
        blanks: [
          { id: 'two', label: '設定二答對幾題', query: { of: 'score-right', explorer: 'gen17-x-checks', model: 'b', set: 'unseen' }, answer: 7 },
          { id: 'three', label: '設定三答對幾題', query: { of: 'score-right', explorer: 'gen17-x-checks', model: 'c', set: 'unseen' }, answer: 4 },
          { id: 'luck', label: '光靠運氣就分得這麼不平均的機會', query: { of: 'score-chance', explorer: 'gen17-x-checks', set: 'unseen' }, answer: 0.375, tolerance: 0.002 },
        ],
        hints: ['把「算哪些題目」切到「只算新題」。', '頁面上的機會是百分比，要換成小數。'],
        explanation: '新題上設定二對 7 題、設定三對 4 題，差距看起來不小，但機會還有 37.5%，只有 9 題，還不能說誰比較好。',
        mistakes: [
          { answer: { two: '11', three: '9', luck: '0.688' }, why: '這是全部 14 題的結果，包含 5 題範例集的提示。' },
          { answer: { two: '7', three: '4', luck: '37.5' }, why: '37.5 是百分比。題目要的是 0 到 1 的小數，也就是 0.375。' },
        ],
      },
      {
        id: 'gen17-ex-judge', kind: 'table', title: '練習四：評審穩定，就是對的嗎？',
        statement: '用「兩個設定的圖，請評審選一個」，選「兩次一樣才算」。',
        blanks: [
          { id: 'flips', label: '換了順序就改選的有幾組', query: { of: 'judge-flips', explorer: 'gen17-x-judge' }, answer: 2 },
          { id: 'decided', label: '有結論的有幾組', query: { of: 'judge-decided', explorer: 'gen17-x-judge', order: 'both' }, answer: 6 },
          { id: 'agree', label: '其中和人工一樣的有幾組', query: { of: 'judge-agree', explorer: 'gen17-x-judge', order: 'both' }, answer: 4 },
        ],
        hints: ['沒有結論的，是換了順序就改選的那幾組。', '「有結論」和「和人工一樣」是兩個不同的數字。'],
        explanation: '8 組裡拿掉 2 組換順序就改選的，剩 6 組有結論，其中 4 組和人工一樣。另外 2 組兩次都選同一張，卻選錯了：穩定不等於正確。',
        mistakes: [
          { answer: { flips: '2', decided: '8', agree: '5' }, why: '8 組、5 組是只看一種順序的結果，沒有把換了順序就改選的拿掉。' },
          { answer: { flips: '2', decided: '6', agree: '6' }, why: '6 組都有結論，但其中第 2 組和第 7 組兩次選的一樣、卻和人工相反，所以不是 6 組。' },
        ],
      },
    ],
  },
};
