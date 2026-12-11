import type { LessonContent } from '../schema';
import type { BayesSpec } from '@/lib/ml/bayes';
import type { MlDataset } from '@/lib/ml/data';

const code = String.raw;

/**
 * ML10 單純貝氏分類器 (python-code + classification-explorer, science environment). Three made-up tables of short texts at
 * 港邊書店, their words apart by spaces: twelve messages to work one out by hand (split seed 74 keeps the last two for the
 * test, so the ten training messages have 20 words in one class, 10 in the other and 10 different words: round numbers),
 * sixty messages of the shop's inbox, some of each kind written in the other's words so that a classifier makes mistakes,
 * and twenty reviews to show what a bag of words loses. The numbers in the prose are the explorers' at the settings named;
 * averages are over the split seeds 1–20. The programs have their own data.
 */
const HAM = '正常', SPAM = '垃圾';
const kinds = (values: string[]): MlDataset['columns'] => [{ id: 'text', label: '訊息', type: 'text' }, { id: 'kind', label: '類別', type: 'category', values }];
const twelve: MlDataset = {
  id: 'ml10-twelve', title: '十二則訊息', note: '每一列是書店收到的一則訊息，只留下關鍵的詞；',
  columns: kinds([HAM, SPAM]),
  rows: [
    ['請問 書 到貨', HAM], ['免費 領取 書', SPAM], ['書 明天 到貨', HAM], ['免費 抽獎', SPAM], ['請問 座談 免費', HAM], ['明天 座談 活動', HAM],
    ['領取 贈品 活動', SPAM], ['請問 明天 座談 書', HAM], ['免費 活動', SPAM], ['請問 明天 書 到貨', HAM], ['請問 座談 明天', HAM], ['免費 贈品', SPAM],
  ],
};
const inbox: MlDataset = {
  id: 'ml10-inbox', title: '書店的收件匣', note: '每一列是一則訊息，「正常」是書店和客人之間的訊息；',
  columns: kinds([HAM, SPAM]),
  rows: [
    ['請問 明天 幾點 開門', HAM], ['我 訂 的 書 到 了 嗎', HAM], ['恭喜 你 中獎 了 立即 領取 大獎', SPAM], ['週末 的 座談 還有 位子 嗎', HAM], ['謝謝 你們 幫 我 找到 那 本 書', HAM],
    ['免費 贈品 限時 領取', SPAM], ['想 預約 星期六 的 說書 活動', HAM], ['請問 停車 要 去 哪裡', HAM], ['在家 輕鬆 賺錢 立即 加入', SPAM], ['書 的 封面 有 摺痕 可以 換 嗎', HAM],
    ['限時 優惠 全館 一折', SPAM], ['明天 下雨 說書 活動 會 取消 嗎', HAM], ['會員 生日 有 優惠 嗎', HAM], ['座談 是 免費 的 嗎', HAM], ['最後 一 天 免費 領取 手機', SPAM],
    ['請問 二手書 怎麼 賣', HAM], ['你 的 獎金 還 沒 領取', SPAM], ['我 的 傘 忘 在 店 裡 了', HAM], ['想 找 一 本 講 燈塔 的 書', HAM], ['輕鬆 賺錢 不用 經驗', SPAM],
    ['訂 的 書 可以 晚 一 天 拿 嗎', HAM], ['免費 抽獎 活動 立即 報名', SPAM], ['請問 店 裡 有 插座 嗎', HAM], ['帶 小孩 去 說書 活動 要 報名 嗎', HAM], ['恭喜 會員 獲得 免費 旅遊', SPAM],
    ['上次 買 的 繪本 孩子 很 喜歡 謝謝', HAM], ['限時 搶購 最後 機會', SPAM], ['請問 有 海洋 的 雜誌 嗎', HAM], ['活動 的 贈品 還 可以 領取 嗎', HAM], ['立即 加入 會員 送 大獎', SPAM],
    ['明天 的 讀書會 改 到 幾點', HAM], ['我 要 取消 星期六 的 預約', HAM], ['保證 賺錢 名額 有限', SPAM], ['你們 星期一 有 開門 嗎', HAM], ['你 訂 的 書 到 了 請 來 領取', HAM],
    ['名額 有限 立即 報名 免費 課程', SPAM], ['請問 二手書 現在 收 嗎', HAM], ['神奇 鍋子 限時 一折', SPAM], ['可以 幫 我 留 最後 一 本 嗎', HAM], ['超值 優惠 免費 試用', SPAM],
    ['座談 的 錄影 哪裡 看', HAM], ['集點 卡 滿 了 可以 領 贈品 嗎', HAM], ['中獎 通知 請 立即 回覆', SPAM], ['謝謝 老闆 推薦 的 書 很 好看', HAM], ['請問 說書 活動 免費 嗎', HAM],
    ['老闆 想 要 更多 客人 嗎', SPAM], ['說書 活動 限時 報名 送 書籤', HAM], ['加入 群組 天天 領 獎金', SPAM], ['週末 座談 免費 名額 有限 請 報名', HAM], ['全館 清倉 最後 機會 一折', SPAM],
    ['明天 想 帶 朋友 去 看 書', HAM], ['請問 你 想 在家 賺錢 嗎', SPAM], ['店 裡 的 貓 叫 什麼 名字', HAM], ['立即 回覆 就 送 贈品', SPAM], ['會員 優惠 明天 最後 一 天', HAM],
    ['你 訂 的 手機 到 了 立即 領取', SPAM], ['讀書會 這 週 讀 哪 本 書', HAM], ['我 有 好 消息 想 告訴 你', SPAM], ['我 可以 先 付 錢 再 拿 書 嗎', HAM], ['看 書 也 可以 天天 賺錢', SPAM],
  ],
};
const GOOD = '推薦', BAD = '不推薦';
const reviews: MlDataset = {
  id: 'ml10-reviews', title: '二十則書評', note: '每一列是讀者寫的一句書評；',
  columns: kinds([GOOD, BAD]),
  rows: [
    ['故事 好看', GOOD], ['不 好看', BAD], ['插圖 很 美', GOOD], ['故事 無聊', BAD], ['便宜 又 好看', GOOD], ['貴 又 不 好看', BAD], ['作者 很 會 說 故事', GOOD], ['讀 不 完', BAD],
    ['內容 有趣 又 好看', GOOD], ['插圖 不 美', BAD], ['孩子 很 喜歡', GOOD], ['結局 很 無聊', BAD], ['結局 很 美', GOOD], ['翻譯 不 通順', BAD], ['故事 有趣', GOOD], ['字 太 小', BAD],
    ['孩子 喜歡 插圖', GOOD], ['太 貴 不 划算', BAD], ['字 大 又 不 貴', GOOD], ['內容 無聊 又 太 貴', BAD],
  ],
};
const byHand = (smoothing: number): BayesSpec => ({ text: 'text', target: 'kind', split: { test: 0.2, seed: 74 }, smoothing });
const mail = (smoothing: number, seed = 1): BayesSpec => ({ text: 'text', target: 'kind', split: { test: 0.25, seed }, smoothing });
const opinion: BayesSpec = { text: 'text', target: 'kind', split: { test: 0.2, seed: 1 }, smoothing: 1 };
const HAND = '免費 抽獎 座談', OFFER = '限時 優惠', times = (n: number) => Array(n).fill(OFFER).join(' ');
/** A message of 501 words: the plain product of their probabilities is 0.0 in every class. */
const LONG = 'part,kind,text\ntrain,ham,tea and book and lamp\ntrain,spam,win free prize free\ntrain,spam,free lamp\ntest,?,' + [...Array(250).fill('free'), ...Array(251).fill('and')].join(' ') + '\ntest,?,' + Array(501).fill('lamp').join(' ') + '\n';

export const ML10: LessonContent = {
  lessonId: 'ML10',
  motivation: '港邊書店的收件匣裡，客人問「我訂的書到了嗎」，旁邊夾著「恭喜你中獎了，立即領取大獎」。店長一眼就分得出來，因為有些詞他只在垃圾訊息裡看過。本課把這個直覺變成算式：數一數每個詞在兩種訊息裡各出現幾次，再用貝氏定理把線索合起來，算出一則新訊息是垃圾訊息的機率。這個方法叫單純貝氏分類器，訓練只要數一次詞，幾十則訊息就能開始用。學完以後，你能親手算出一則訊息的機率，用 Python 做出垃圾訊息分類器，也說得出它在哪裡會弄錯。',
  sections: [
    {
      id: 'ml10-bayes', title: '看到一個詞，改變多少想法？',
      blocks: [
        { type: 'p', text: '店長把上個月的 40 則訊息一則一則標成「正常」或「垃圾」，再數有幾則出現「免費」：' },
        { type: 'table', head: ['', '有「免費」', '沒有「免費」', '合計'], rows: [
          ['垃圾', '12 則', '4 則', '16 則'],
          ['正常', '3 則', '21 則', '24 則'],
          ['合計', '15 則', '25 則', '40 則'],
        ] },
        { type: 'p', text: '現在進來一則新訊息，還沒打開，它是垃圾訊息的機率有多少？40 則裡有 16 則是，所以是 0.4。這是看到內容之前的機率，叫先驗機率（prior probability）。打開一看，裡面有「免費」。有「免費」的 15 則裡 12 則是垃圾，所以機率變成 12 ÷ 15 ＝ 0.8。這是看到線索之後的機率，叫後驗機率（posterior probability）。AIF13 教過這兩個名詞，寫法是 P(垃圾) ＝ 0.4、P(垃圾 | 免費) ＝ 0.8，直線後面是已經知道的事。' },
        { type: 'p', text: '這次可以直接數，是因為線索只有一個。如果要看整則訊息的六、七個詞，就找不到「剛好有這六、七個詞」的舊訊息可以數了。貝氏定理（Bayes\' theorem）提供另一條路：從容易數的反方向算回來。反方向是「垃圾訊息裡，有幾成含有這個詞」，這種機率叫概似（likelihood）。每一類都算「先驗 × 概似」，再除以總和：' },
        { type: 'list', items: [
          '垃圾：P(垃圾) × P(免費 | 垃圾) ＝ 0.4 × 12/16 ＝ 0.3',
          '正常：P(正常) × P(免費 | 正常) ＝ 0.6 × 3/24 ＝ 0.075',
          '後驗 ＝ 0.3 ÷（0.3 ＋ 0.075）＝ 0.8，和直接數的答案相同。',
        ] },
        { type: 'p', text: '為什麼會相同？取出 40% 的垃圾訊息，再從裡面取出有「免費」的 75%，得到的就是「又是垃圾、又有免費」的比例：0.3 正好是 12/40。同樣地，0.075 是 3/40。兩個相加是 15/40，再相除，40 約掉，剩下 12/15。最後「除以總和」的步驟，就是 AIF13 的正規化。' },
        { type: 'example', id: 'ml10-e-bayes' },
        { type: 'p', text: '程式裡的 `spam` 是垃圾訊息，`ham` 是正常訊息，這是寫垃圾訊息程式時常見的代號。看最後四行：「免費」這個詞完全沒有變，只換了先驗。如果這個信箱平常只有 5% 是垃圾訊息，看到「免費」之後也只升到 0.24，仍然比較可能是正常的。「免費」做的事永遠相同：把「垃圾比正常」放大 0.75 ÷ 0.125 ＝ 6 倍。從 0.4 比 0.6 出發，放大成 2.4 比 0.6，也就是 4 比 1，後驗是 0.8；從 0.05 比 0.95 出發，放大成 0.3 比 0.95，後驗就只有 0.24。' },
        { type: 'callout', tone: 'warning', title: '把 P(免費 | 垃圾) 當成 P(垃圾 | 免費)', text: '「垃圾訊息裡有 75% 含有免費」和「含有免費的訊息裡有 80% 是垃圾」是兩件事，這裡剛好接近，換一個信箱就差很多：先驗是 5% 時，前者還是 75%，後者只剩 24%。看到一個條件機率，先問直線後面寫的是什麼，再問分母是哪一群訊息。' },
      ],
    },
    {
      id: 'ml10-bag', title: '詞袋與條件獨立：把訊息簡化到可以數',
      blocks: [
        { type: 'p', text: '要一次用上整則訊息，得先把文字變成電腦能數的東西。做法很簡單：把訊息拆成詞，只記每個詞出現幾次，不管順序。這叫詞袋模型（bag of words），像把一句話剪成一張張詞卡丟進袋子裡。「免費 領取 免費 贈品」的袋子裡有：免費 2 張、領取 1 張、贈品 1 張。' },
        { type: 'p', text: '英文的詞之間本來就有空格，中文沒有，所以要先決定在哪裡切開，這個步驟叫斷詞（word segmentation）。本課的訊息都由課程先用空格切好，例如「我 訂 的 書 到 了 嗎」。切法不同，數出來的詞就不同：沒有切開的「書到了嗎」會被當成一個從來沒看過的長詞。下面的瀏覽器互動有書店的 60 則訊息，先切到「資料表」看看長相，再回到「每個詞的機率」。' },
        { type: 'example', id: 'ml10-x-words' },
        { type: 'p', text: '60 則訊息裡，15 則留作測試，45 則用來訓練（ML04：測試集要假裝沒看過，才量得出真本事）。訓練的 45 則有 28 則正常、17 則垃圾，所以先驗機率是 62.22% 與 37.78%。再看四個詞：' },
        { type: 'table', head: ['詞', '在「正常」出現（共 186 個詞）', '在「垃圾」出現（共 89 個詞）', '在「正常」的機率', '在「垃圾」的機率'], rows: [
          ['嗎', '14', '2', '0.0753', '0.0225'],
          ['書', '9', '0', '0.0484', '0'],
          ['立即', '0', '6', '0', '0.0674'],
          ['免費', '1', '4', '0.00538', '0.0449'],
        ] },
        { type: 'p', text: '這裡的機率是「這個詞出現的次數 ÷ 這一類的總詞數」，意思是：把這一類訊息的詞全部倒進一個大袋子，隨手抽一張，抽到這個詞的機率。一定要除以總詞數，不能直接比次數，因為正常訊息的詞多了一倍。例如「免費」是 1/186 對 4/89，後者大約是 8 倍。（頁面把很小的數字寫成 5.38 × 10⁻³，就是 0.00538；平滑先維持 0，第 4 節再說明。）' },
        { type: 'callout', tone: 'warning', title: '分母是詞數，不是訊息數', text: '第 1 節只看一個詞，數的是「幾則訊息含有它」。從這裡開始數的是「出現幾次」，分母是那一類的總詞數，同一則訊息裡重複的詞要重複算。把 4/89 寫成 4/17（17 是垃圾訊息的則數）是手算時最常見的錯誤。' },
        { type: 'p', text: '有了每個詞的機率，整則訊息呢？「免費 領取」兩個詞，就假設 P(免費 領取 | 垃圾) ＝ P(免費 | 垃圾) × P(領取 | 垃圾)，一直乘下去。這個假設叫條件獨立（conditional independence）：已經知道是垃圾訊息之後，出現了「免費」，不會讓「領取」變得更容易或更難出現。分類器名字裡的「單純」（naive）指的就是它。（AIF13 的例子是：已經知道天氣之後，帶傘與地面濕不再互相透露消息。）好處是資料夠用：60 則訊息沒有兩則一模一樣，整則去數一定數不到；拆成一個一個詞，訓練用的 45 則就只要數 120 個不同的詞。' },
        { type: 'p', text: '但這個假設是錯的。看 36 則正常訊息：有「活動」的是 6 則，只占 17%；可是有「說書」的 5 則，每一則都有「活動」，占 100%。說書會帶出活動，兩個詞是同一條線索，分類器卻會算兩次。詞的順序也丟掉了：「好看 不 貴」與「貴 不 好看」的袋子完全相同，意思卻相反。' },
        { type: 'p', text: '假設錯了，為什麼還能用？因為分類只需要知道哪一類的分數比較高，不需要分數本身準確。重複計算一條線索，就像兩位證人其實是聽同一個人說的：我們會太有把握，但通常不會因此選錯邊。真正的代價在第 5 節，是後驗機率常常高得不合理。' },
        { type: 'example', id: 'ml10-e-bag' },
        { type: 'p', text: '這個 Python 範例用 scikit-learn 的 `CountVectorizer` 數詞：每一列是一則訊息，每一欄是一個詞，格子裡是次數。`fit_transform` 從訓練的訊息決定有哪些欄，`transform` 用同樣的欄去數新訊息，沒看過的 poster 就被略過。兩個參數不能省：`tokenizer=str.split` 表示照空格切，`token_pattern=None` 表示關掉預設的切法。預設的切法會丟掉只有一個字的詞，「書 到 了 嗎」一個都不剩。' },
      ],
    },
    {
      id: 'ml10-hand', title: '親手算一則訊息',
      blocks: [
        { type: 'p', text: '用一份小到可以手算的資料：10 則訓練訊息，6 則正常、4 則垃圾；正常共 20 個詞，垃圾共 10 個詞。新訊息是「免費 書 活動」，它像客人問的，也像廣告。每一類從先驗機率開始，把每個詞的機率一個一個乘上去：' },
        { type: 'table', head: ['要乘的項目', '正常', '垃圾'], rows: [
          ['先驗機率', '6/10 ＝ 0.6', '4/10 ＝ 0.4'],
          ['免費', '1/20 ＝ 0.05', '3/10 ＝ 0.3'],
          ['書', '4/20 ＝ 0.2', '1/10 ＝ 0.1'],
          ['活動', '1/20 ＝ 0.05', '2/10 ＝ 0.2'],
          ['全部相乘', '0.0003', '0.0024'],
          ['後驗機率', '0.0003 ÷ 0.0027 ＝ 11.11%', '0.0024 ÷ 0.0027 ＝ 88.89%'],
        ] },
        { type: 'p', text: '垃圾的乘積是正常的 8 倍，所以分類器說是垃圾，機率 88.89%。注意「書」在正常訊息裡比較常見，它把答案往正常拉；先驗機率也是；但「免費」往垃圾拉了 6 倍、「活動」拉了 4 倍，合起來贏過它們。單純貝氏的好處就在這裡：為什麼這樣判斷，一行一行都看得到。' },
        { type: 'p', text: '下面的瀏覽器互動一開始就是這一則訊息。「資料表」的 12 列裡，最後兩列留作測試，所以訓練的是前 10 列。請先切到「每個詞的機率」，確認每個詞的次數；再回到「分類一則訊息」，對照上面的表。頁面把 0.0003 寫成 3.00 × 10⁻⁴，0.0024 寫成 2.40 × 10⁻³。「相乘後取 ln」那一行先不用管，第 5 節會用到。' },
        { type: 'example', id: 'ml10-x-hand' },
        { type: 'p', text: '「訊息」欄可以自己輸入，詞和詞之間記得打空格。試試「免費 免費 活動」：「免費」出現兩次，就乘兩次，垃圾的機率升到 98.97%。再試「免費 海報」：「海報」在訓練時沒有出現過，頁面會說它不列入計算，剩下「免費」一個詞，垃圾的機率是 80%。' },
      ],
    },
    {
      id: 'ml10-smoothing', title: '一個 0 毀掉全部：拉普拉斯平滑',
      blocks: [
        { type: 'p', text: '在同一個瀏覽器互動裡，選「免費 活動 明天」。前兩個詞都像垃圾，但分類器說 100% 是正常。再選「免費 抽獎 座談」，這次乾脆說分不出來。看表格就知道原因：「明天」從來沒有在垃圾訊息裡出現，機率是 0/10 ＝ 0，前面乘得再高，一乘 0 就沒了；「抽獎」又沒有在正常訊息裡出現，兩類的乘積都變成 0。' },
        { type: 'p', text: '可是垃圾訊息只收集了 4 則、10 個詞，沒看過「明天」，不代表永遠不會出現，只是還沒遇到。0 的意思是「絕對不可能」，話說得太滿。解法是假裝每個詞都多看過 1 次，叫拉普拉斯平滑（Laplace smoothing）：' },
        { type: 'list', items: [
          '一個詞在某一類的機率 ＝（出現次數 ＋ 1）÷（這一類的總詞數 ＋ 詞的種類數）。',
          '詞的種類數，是全部訓練訊息裡有幾個不同的詞，這裡是 10 個。',
          '分母為什麼加 10？10 種詞各多算 1 次，總次數就多了 10。這樣所有詞的機率加起來，仍然是 1。',
        ] },
        { type: 'table', head: ['詞（在「垃圾」）', '次數', '不平滑', '拉普拉斯平滑'], rows: [
          ['免費', '3', '3/10 ＝ 0.3', '(3 ＋ 1)/(10 ＋ 10) ＝ 0.2'],
          ['活動', '2', '2/10 ＝ 0.2', '(2 ＋ 1)/(10 ＋ 10) ＝ 0.15'],
          ['明天', '0', '0/10 ＝ 0', '(0 ＋ 1)/(10 ＋ 10) ＝ 0.05'],
        ] },
        { type: 'p', text: '把「平滑：每個詞多算幾次」改成「1（拉普拉斯平滑）」。正常那一類的分母是 20 ＋ 10 ＝ 30，所以「免費 活動 明天」的計算是：垃圾 0.4 × 0.2 × 0.15 × 0.05 ＝ 0.0006，正常 0.6 × 2/30 × 2/30 × 5/30，大約 0.000444，垃圾的機率是 57.45%。沒看過的「明天」還是對垃圾不利，但不再一票否決。「免費 抽獎 座談」也有答案了：垃圾 69.23%。' },
        { type: 'p', text: '平滑會把所有的機率往中間拉：「免費 書 活動」從 88.89% 降到 72.97%。多算 10 次就太多了，同一則變成 46.72%，真正數到的 3 次、2 次，被假裝的 10 次蓋過去，分類器反而說是正常。多算幾次是一個要自己決定的設定。把書店的 60 則訊息用種子 1 到 20 各切一次，測試集（15 則）的平均成績是：' },
        { type: 'table', head: ['平滑', '平均準確率', '說明'], rows: [
          ['0', '66.3%', '平均每次有將近 4 則分不出來，算答錯'],
          ['0.1', '82.3%', ''],
          ['1', '84.0%', '和 0.1 的差距太小，不足以說誰比較好'],
          ['10', '76.0%', '數到的次數被蓋過去'],
          ['（一律猜正常）', '61.7%', '基準：不看內容就有的成績'],
        ] },
        { type: 'example', id: 'ml10-e-hand' },
        { type: 'p', text: '這個 Python 範例用同樣的 10 則訊息，從數詞開始，自己寫完整個分類器，印出平滑 0、1、10 時的垃圾機率，數字和瀏覽器互動相同。平滑不只用在文字。例如用天氣猜書店忙不忙，訓練資料裡忙的日子從來沒有下過雪，P(下雪 | 忙) 就是 0；任何特徵遇到訓練時沒看過的值，都可以用同樣的方法處理。' },
        { type: 'callout', tone: 'warning', title: '兩種「沒看過」，處理方法不同', text: '「明天」在正常訊息看過、在垃圾訊息沒看過，要靠平滑給它一個小機率。「海報」在所有訓練訊息都沒看過，沒有任何依據說它像哪一類，頁面與 `CountVectorizer` 都直接略過。如果硬要用平滑公式，它在垃圾是 1/20、在正常是 1/30，會無緣無故讓訊息偏向垃圾，只因為垃圾的總詞數比較少。' },
      ],
    },
    {
      id: 'ml10-logs', title: '用對數相加，以及太有把握的分類器',
      blocks: [
        { type: 'p', text: '三個詞就乘到 0.0003，一封 200 個詞的信呢？假設每個詞的機率是 0.01，乘 200 次是小數點後面 399 個 0 才出現 1。電腦的浮點數存不下這麼小的數，會直接變成 0.0，叫下溢（underflow）。每一類都是 0.0，又分不出來了，而這次連平滑也救不了。' },
        { type: 'p', text: '解法是不要相乘，改成相加。自然對數（natural logarithm，寫作 ln）問的是「e 的幾次方會是這個數」，e 大約是 2.718。只要記住幾個值：ln 1 ＝ 0，ln 0.1 大約 −2.303，ln 0.01 大約 −4.605。它有兩個好用的性質：' },
        { type: 'list', items: [
          '乘變成加：0.1 × 0.1 ＝ 0.01，而 −2.303 ＋ −2.303 大約是 −4.605。200 個 0.01 相乘，變成 200 個 −4.605 相加，大約 −921，電腦輕鬆存得下。',
          '大小順序不變：數字越大，ln 也越大。所以直接比 ln 的總和，就知道哪一類贏。負數要小心：−6.032 比 −8.112 大。',
        ] },
        { type: 'p', text: '要把 ln 的總和變回機率，看兩類相差多少。第 3 節的例子（平滑改回 0，選「免費 書 活動」），頁面寫著正常 −8.112、垃圾 −6.032，相差 2.08，而 e 的 2.08 次方大約是 8，所以垃圾是正常的 8 倍，機率是 8 ÷ 9 ＝ 88.89%，和剛才一樣。' },
        { type: 'example', id: 'ml10-e-logs' },
        { type: 'p', text: '範例裡，每個詞在正常訊息的機率是 0.012，只比垃圾的 0.01 多一點點。3 個詞時，正常的機率是 63%；30 個詞就 99.6%；200 個詞時相乘已經變成 0.0，相加仍然算得出來，四捨五入之後是 100%。一點點差別乘很多次，就變成絕對的把握。' },
        { type: 'p', text: '這就是條件獨立的代價。如果 200 個詞真的是 200 條互不相干的線索，這麼有把握是對的；但實際上很多詞會一起出現，等於同一條線索數了好幾次。下面的範例做一個極端的實驗：同樣的訊息，每個詞都重複 3 次、10 次，沒有增加任何新的資訊。' },
        { type: 'example', id: 'ml10-e-copies' },
        { type: 'p', text: '三行的準確率完全相同，都是 72.2%，因為這裡兩類的訊息一樣多，重複不會改變哪一類比較高。但分類器的平均把握（兩類之中較大的那個後驗機率）從 69.9% 變成 86.7%、98.3%。原本說七成就是對七成，後來嘴上說 98%，其實還是只對七成。這種情況叫過度自信（overconfidence）。' },
        { type: 'callout', tone: 'warning', title: '「機率 99.9%」不代表一千則只錯一則', text: '單純貝氏的後驗機率適合拿來排名（哪一則比較像垃圾）與分類（哪一類比較高），不適合當成真的機率。訊息越長、一起出現的詞越多，數字就越極端。書店的訊息很短，問題還不大：20 次切分裡，把握在 95% 以上的 130 則，對了 124 則。換成好幾百個詞的信，幾乎每一封都會是 0% 或 100%。' },
      ],
    },
    {
      id: 'ml10-classifier', title: '一個真正的垃圾訊息分類器，和它會錯的地方',
      blocks: [
        { type: 'p', text: '回到書店的 60 則訊息。打開下面的瀏覽器互動，「測試分類器」會用 45 則訓練，再判斷沒看過的 15 則。訓練集 45 則全對，測試集對 11 則，準確率 73.33%。基準是什麼？測試集有 8 則正常，一律猜正常就有 8 ÷ 15 ＝ 53.33%。' },
        { type: 'example', id: 'ml10-x-inbox' },
        { type: 'p', text: '只有 15 則，錯一則就差 6.67 個百分點，換一個種子，對的則數從 9 到 15 都有，平均是 84%。所以不要太在意 73.33% 這個數字，看它錯在哪裡更有用。兩則是把正常說成垃圾（誤報），兩則是漏掉的垃圾：' },
        { type: 'table', head: ['列', '訊息', '真正的類別', '分類器說', '為什麼'], rows: [
          ['49', '週末 座談 免費 名額 有限 請 報名', '正常', '垃圾 98.66%', '「名額」「有限」在訓練集裡只出現在垃圾訊息；四個詞都像廣告，一起算就非常有把握'],
          ['47', '說書 活動 限時 報名 送 書籤', '正常', '垃圾 58.25%', '「限時」像垃圾；「送」「書籤」沒看過，不計算'],
          ['58', '我 有 好 消息 想 告訴 你', '垃圾', '正常 87.31%', '「好」「消息」「告訴」都沒看過，只剩下很普通的詞'],
          ['60', '看 書 也 可以 天天 賺錢', '垃圾', '正常 78.6%', '「書」「可以」在訓練集裡只出現在正常訊息，「賺錢」一個詞拉不回來'],
        ] },
        { type: 'p', text: '四個錯誤有兩種原因：訓練資料太少，很多詞沒看過；同一個詞兩類訊息都會用，光看詞分不清楚。收集更多訊息，第一種會減少。還有一種錯誤，增加資料也修不好：詞袋根本沒有記下來的東西，也就是順序。下面的瀏覽器互動是讀者的書評，選「好看 不 貴」，再選「貴 不 好看」：兩則的表格除了列的先後，數字一模一樣，分類器都說不推薦，機率 81.8%。第一則其實是稱讚。' },
        { type: 'example', id: 'ml10-x-order' },
        { type: 'p', text: '補救的方法是改變「什麼算一個詞」。斷詞時把「不貴」「不好看」當成一個詞，或者把相鄰的兩個詞也當成一欄，順序的資訊就留下一部分；代價是詞的種類變多，每一種能數到的次數變少。無論怎麼切，它都不懂意思，只是在數。' },
        { type: 'p', text: '實際寫程式時，用 ML04 教過的 Pipeline 把 `CountVectorizer` 與 `MultinomialNB`（scikit-learn 的單純貝氏）串起來，它的 `alpha` 就是平滑，預設是 1。詞的種類只能從訓練集決定，Pipeline 會自動做到。' },
        { type: 'example', id: 'ml10-e-pipeline' },
        { type: 'callout', tone: 'warning', title: 'predict_proba 的第 0 欄，不是你寫在最前面的那一類', text: 'scikit-learn 會把類別排序，不管資料裡誰先出現。範例的訓練資料從「正常」開始，但 `model.classes_` 印出「垃圾」在前，所以 `predict_proba` 的第 0 欄是垃圾的機率，和瀏覽器互動的欄位順序相反。取機率之前，先印出 `classes_` 確認。' },
        { type: 'p', text: '把整課串起來，做一個文字分類器的順序是：' },
        { type: 'list', ordered: true, items: [
          '收集標好類別的訊息，決定怎麼斷詞，切出訓練、驗證與測試集。',
          '用訓練集數詞，得到每一類的先驗機率與每個詞的機率。',
          '平滑至少要大於 0；要試好幾個值，用驗證集挑，不要看測試集（ML04 的規矩）。',
          '最後用測試集評分一次，和「一律猜最多的那一類」比，並寫出測試集有幾則。',
          '讀一讀弄錯的訊息。誤報（客人的訊息被當成垃圾）通常比漏掉嚴重，所以不要自動刪除，移到另一個資料夾讓人看就好。之後的課會教怎麼把兩種錯分開計算。',
        ] },
      ],
    },
  ],
  examples: [
    { id: 'ml10-e-bayes', title: '用貝氏定理算後驗機率', description: '先算第 1 節的 40 則訊息，確認和直接數的答案相同；再換幾個先驗機率，看同一個詞的效果。', code: { Python: code`def posterior(prior, in_spam, in_ham):
    spam = prior * in_spam
    ham = (1 - prior) * in_ham
    return spam / (spam + ham)

# 40 messages: 16 spam, 24 ham; "free" is in 12 and 3 of them
prior, in_spam, in_ham = 16 / 40, 12 / 16, 3 / 24
print(f"P(free | spam)   {in_spam:.3f}")
print(f"P(spam | free)   {posterior(prior, in_spam, in_ham):.3f}")
print(f"counted directly {12 / (12 + 3):.3f}")

print("the same word, other priors:")
for prior in [0.05, 0.2, 0.4, 0.6]:
    after = posterior(prior, in_spam, in_ham)
    print(f"  prior {prior:.2f} -> posterior {after:.2f}")` }, output: 'P(free | spam)   0.750\nP(spam | free)   0.800\ncounted directly 0.800\nthe same word, other priors:\n  prior 0.05 -> posterior 0.24\n  prior 0.20 -> posterior 0.60\n  prior 0.40 -> posterior 0.80\n  prior 0.60 -> posterior 0.90' },
    { id: 'ml10-e-bag', title: '用 CountVectorizer 做詞袋', description: '四則訊息變成一張次數表；看順序不同的兩則、沒看過的詞，以及只有一個字的詞怎麼處理。', code: { Python: code`import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer

notes = ["free gift free book", "is my book here",
         "good not dear", "dear not good"]
bag = CountVectorizer(tokenizer=str.split, token_pattern=None)
X = bag.fit_transform(notes)
table = pd.DataFrame(X.toarray(), columns=bag.get_feature_names_out())
print(table)
print("last two rows equal:", (table.loc[2] == table.loc[3]).all())

new = bag.transform(["free poster"])    # poster was never seen
print("words known:", new.sum(), "of 2")

text = "請問 書 到 了 嗎"
print("default:", CountVectorizer().fit([text]).get_feature_names_out())
print("ours:   ", bag.fit([text]).get_feature_names_out())
print("no spaces:", "請問書到了嗎".split())` }, output: "   book  dear  free  gift  good  here  is  my  not\n0     1     0     2     1     0     0   0   0    0\n1     1     0     0     0     0     1   1   1    0\n2     0     1     0     0     1     0   0   0    1\n3     0     1     0     0     1     0   0   0    1\nlast two rows equal: True\nwords known: 1 of 2\ndefault: ['請問']\nours:    ['了' '到' '嗎' '書' '請問']\nno spaces: ['請問書到了嗎']" },
    { id: 'ml10-e-hand', title: '自己寫單純貝氏分類器', description: '用 `Counter` 數 10 則訓練訊息的詞，對三則新訊息印出平滑 0、1、10 時的垃圾機率。', code: { Python: code`from collections import Counter

texts = {
    "正常": ["請問 書 到貨", "書 明天 到貨", "請問 座談 免費",
             "明天 座談 活動", "請問 明天 座談 書",
             "請問 明天 書 到貨"],
    "垃圾": ["免費 領取 書", "免費 抽獎", "領取 贈品 活動",
             "免費 活動"],
}
counts = {k: Counter(" ".join(t).split()) for k, t in texts.items()}
vocabulary = set().union(*counts.values())
n = sum(len(t) for t in texts.values())

def chance_of_spam(message, smoothing):
    score = {}
    for kind, count in counts.items():
        score[kind] = len(texts[kind]) / n          # prior
        total = count.total() + smoothing * len(vocabulary)
        for w in message.split():
            if w in vocabulary:     # a word never seen: left out
                score[kind] *= (count[w] + smoothing) / total
    whole = sum(score.values())
    return f"{score['垃圾'] / whole:.4f}" if whole else "分不出來"

print({k: c.total() for k, c in counts.items()}, len(vocabulary))
for message in ["免費 書 活動", "免費 活動 明天", "免費 抽獎 座談"]:
    print(message, [chance_of_spam(message, s) for s in [0, 1, 10]])` }, output: "{'正常': 20, '垃圾': 10} 10\n免費 書 活動 ['0.8889', '0.7297', '0.4672']\n免費 活動 明天 ['0.0000', '0.5745', '0.4435']\n免費 抽獎 座談 ['分不出來', '0.6923', '0.4640']" },
    { id: 'ml10-e-logs', title: '相乘會變成 0，相加不會', description: '每個詞在垃圾訊息的機率是 0.01、在正常訊息是 0.012，比較 3、30、200 個詞的訊息。', code: { Python: code`import math

print([round(math.log(x), 3) for x in [1, 0.1, 0.01]])
print(f"{0.01 ** 100:.0e}", 0.01 ** 200)

def multiply(prior, chances):
    for p in chances:
        prior *= p
    return prior

def add(prior, chances):
    return math.log(prior) + sum(math.log(p) for p in chances)

for n in [3, 30, 200]:
    spam, ham = [0.01] * n, [0.012] * n      # a message of n words
    print(f"{n} words")
    a, b = multiply(0.5, spam), multiply(0.5, ham)
    print(f"  multiplied: spam {a:.1e}, ham {b:.1e}")
    a, b = add(0.5, spam), add(0.5, ham)
    print(f"  added:      spam {a:.1f}, ham {b:.1f}")
    print(f"  P(ham) = {1 / (1 + math.exp(a - b)):.4f}")` }, output: '[0.0, -2.303, -4.605]\n1e-200 0.0\n3 words\n  multiplied: spam 5.0e-07, ham 8.6e-07\n  added:      spam -14.5, ham -14.0\n  P(ham) = 0.6334\n30 words\n  multiplied: spam 5.0e-61, ham 1.2e-58\n  added:      spam -138.8, ham -133.4\n  P(ham) = 0.9958\n200 words\n  multiplied: spam 0.0e+00, ham 0.0e+00\n  added:      spam -921.7, ham -885.3\n  P(ham) = 1.0000' },
    { id: 'ml10-e-copies', title: '同一條線索數很多次', description: '2000 則產生的訊息，每則 4 個詞；把次數乘 3、乘 10，看準確率與平均把握怎麼變。', code: { Python: code`import numpy as np
from sklearn.naive_bayes import MultinomialNB

rng = np.random.default_rng(10)
# 1000 ham, then 1000 spam: how often each has free, book, the
ham = rng.multinomial(4, [0.15, 0.45, 0.4], 1000)
spam = rng.multinomial(4, [0.35, 0.25, 0.4], 1000)
X = np.vstack([ham, spam])
y = np.repeat(["ham", "spam"], 1000)

for copies in [1, 3, 10]:
    many = X * copies             # every message says it again
    model = MultinomialNB().fit(many[::2], y[::2])
    p = model.predict_proba(many[1::2])
    right = model.score(many[1::2], y[1::2])
    sure = p.max(axis=1).mean()
    print(f"{copies:2} copies: right {right:.3f}, confidence {sure:.3f}")` }, output: ' 1 copies: right 0.722, confidence 0.699\n 3 copies: right 0.722, confidence 0.867\n10 copies: right 0.722, confidence 0.983' },
    { id: 'ml10-e-pipeline', title: '用 Pipeline 訓練文字分類器', description: '10 則訓練、5 則測試；印出類別的順序、每一則的機率，再和基準比。', code: { Python: code`import io
import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

train = pd.read_csv(io.StringIO("""kind,text
正常,請問 明天 幾點 開門
正常,我 訂 的 書 到 了 嗎
正常,座談 是 免費 的 嗎
正常,請問 有 海洋 的 雜誌 嗎
正常,明天 的 讀書會 改 到 幾點
正常,會員 生日 有 優惠 嗎
垃圾,免費 贈品 限時 領取
垃圾,恭喜 你 中獎 了 立即 領取 大獎
垃圾,限時 優惠 全館 一折
垃圾,立即 加入 免費 抽獎
"""))
test = pd.read_csv(io.StringIO("""kind,text
正常,請問 書 到 了 嗎
正常,免費 座談 名額 有限
正常,明天 的 活動 改 到 幾點
垃圾,立即 領取 免費 手機
垃圾,你 想 在家 賺錢 嗎
"""))
bag = CountVectorizer(tokenizer=str.split, token_pattern=None)
model = make_pipeline(bag, MultinomialNB(alpha=1))
model.fit(train["text"], train["kind"])

print(model.classes_)
p = model.predict_proba(test["text"])
said = model.predict(test["text"])
for kind, guess, row in zip(test["kind"], said, p):
    mark = "ok" if kind == guess else "wrong"
    print(kind, guess, row.round(3), mark)
print(f"accuracy {model.score(test['text'], test['kind']):.2f}")
print(f"baseline {(test['kind'] == train['kind'].mode()[0]).mean():.2f}")` }, output: "['垃圾' '正常']\n正常 正常 [0.023 0.977] ok\n正常 正常 [0.444 0.556] ok\n正常 正常 [0.008 0.992] ok\n垃圾 垃圾 [0.948 0.052] ok\n垃圾 正常 [0.299 0.701] wrong\naccuracy 0.80\nbaseline 0.60" },
  ],
  ml: {
    datasets: [twelve, inbox, reviews],
    explorers: [
      {
        type: 'bayes', id: 'ml10-x-words', title: '收件匣裡的每個詞', dataset: 'ml10-inbox', views: ['words', 'table'],
        description: '看每個詞在兩類訊息裡各出現幾次；再把「排列方式」換成『最像「垃圾」的在前』，找出最有力的線索。',
        bayes: mail(0),
      },
      {
        type: 'bayes', id: 'ml10-x-hand', title: '親手算一則訊息', dataset: 'ml10-twelve', views: ['message', 'words', 'table'],
        description: '先用紙筆算，再和這裡的每一行對照；第 4 節會回來把「平滑」改成 1。',
        bayes: byHand(0), messages: ['免費 書 活動', '免費 活動 明天', HAND],
      },
      {
        type: 'bayes', id: 'ml10-x-inbox', title: '分類書店的收件匣', dataset: 'ml10-inbox', views: ['score', 'message', 'words', 'table'],
        description: '看測試集的每一則判斷對不對；弄錯的可以在「分類一則訊息」裡逐詞檢查原因。',
        bayes: mail(1), messages: ['週末 座談 免費 名額 有限 請 報名', '說書 活動 限時 報名 送 書籤', '我 有 好 消息 想 告訴 你', '看 書 也 可以 天天 賺錢'],
      },
      {
        type: 'bayes', id: 'ml10-x-order', title: '詞的順序不見了', dataset: 'ml10-reviews', views: ['message', 'table'],
        description: '比較兩則用詞相同、意思相反的書評；也試試沒有空格的「不好看」。',
        bayes: opinion, messages: ['好看 不 貴', '貴 不 好看'],
      },
    ],
    exercises: [
      {
        id: 'ml10-m-hand', kind: 'table', title: '手算一則平滑後的訊息',
        statement: '用「親手算一則訊息」的資料（先按「恢復預設設定」），把「平滑：每個詞多算幾次」改成「1（拉普拉斯平滑）」。訊息是「免費 抽獎 座談」。前三格先查「每個詞的機率」的次數，用紙筆算，再回到「分類一則訊息」對照；最後一格是總結果。機率容許誤差 0.001，後驗機率容許誤差 0.005。',
        blanks: [
          { id: 'talk', label: '「座談」在垃圾訊息的機率', query: { of: 'word-probability', dataset: 'ml10-twelve', bayes: byHand(1), word: '座談', value: SPAM }, answer: 0.05, tolerance: 0.001 },
          { id: 'draw', label: '「抽獎」在正常訊息的機率', query: { of: 'word-probability', dataset: 'ml10-twelve', bayes: byHand(1), word: '抽獎', value: HAM }, answer: 0.0333, tolerance: 0.001 },
          { id: 'free', label: '「免費」在垃圾訊息的機率', query: { of: 'word-probability', dataset: 'ml10-twelve', bayes: byHand(1), word: '免費', value: SPAM }, answer: 0.2, tolerance: 0.001 },
          { id: 'spam', label: '這則訊息是垃圾的後驗機率', query: { of: 'posterior', dataset: 'ml10-twelve', bayes: byHand(1), message: HAND, value: SPAM }, answer: 0.6923, tolerance: 0.005 },
        ],
        hints: ['切換檢視之後，訊息會回到第一則，要重新選一次。', '分子是次數 ＋ 1。分母是這一類的總詞數 ＋ 10：垃圾是 20，正常是 30。', '後驗機率：垃圾是 0.4 × 4/20 × 2/20 × 1/20，正常是 0.6 × 2/30 × 1/30 × 4/30，再除以兩者的和。'],
        explanation: '垃圾：0.4 × 0.2 × 0.1 × 0.05 ＝ 0.0004。正常：0.6 × 2/30 × 1/30 × 4/30，大約 0.000178。垃圾的後驗機率是 0.0004 ÷ 0.000578，大約 69.23%。不平滑時兩類的乘積都是 0，分不出來；平滑之後，分得出來，也沒有說得太滿。',
        mistakes: [
          { answer: { talk: '0', draw: '0', free: '0.3', spam: '0.6923' }, why: '沒有平滑，用了 0/10、0/20 與 3/10。' },
          { answer: { talk: '0.1', draw: '0.05', free: '0.4', spam: '0.8421' }, why: '分子加了 1，分母忘了加詞的種類數 10。' },
          { answer: { talk: '0.05', draw: '0.0333', free: '0.2', spam: '0.7714' }, why: '忘了乘先驗機率，等於把兩類當成一樣多。' },
        ],
      },
      {
        id: 'ml10-m-words', kind: 'table', title: '換一批訓練訊息，重新數一次',
        statement: '用「收件匣裡的每個詞」的「每個詞的機率」。先按「恢復預設設定」，把「切分的亂數種子」改成 2（測試集維持 25%），「平滑」改成「1（拉普拉斯平滑）」。機率容許誤差 0.0005。',
        blanks: [
          { id: 'prior', label: '「垃圾」的先驗機率', query: { of: 'prior', dataset: 'ml10-inbox', bayes: mail(1, 2), value: SPAM }, answer: 0.4, tolerance: 0.0005 },
          { id: 'vocabulary', label: '訓練訊息裡有幾個不同的詞', query: { of: 'vocabulary', dataset: 'ml10-inbox', bayes: mail(1, 2) }, answer: 117 },
          { id: 'count', label: '「免費」在垃圾訊息出現幾次', query: { of: 'word-count', dataset: 'ml10-inbox', bayes: mail(1, 2), word: '免費', value: SPAM }, answer: 5 },
          { id: 'spam', label: '「免費」在垃圾訊息的機率', query: { of: 'word-probability', dataset: 'ml10-inbox', bayes: mail(1, 2), word: '免費', value: SPAM }, answer: 0.0286, tolerance: 0.0005 },
          { id: 'ham', label: '「免費」在正常訊息的機率', query: { of: 'word-probability', dataset: 'ml10-inbox', bayes: mail(1, 2), word: '免費', value: HAM }, answer: 0.0102, tolerance: 0.0005 },
        ],
        hints: ['不同的詞有幾個，寫在詞表的標題「前 12 個詞，共 … 個」。', '「免費」在前 12 個詞裡就找得到。'],
        explanation: '種子 2 的訓練集有 27 則正常、18 則垃圾，垃圾的先驗機率是 18 ÷ 45 ＝ 0.4。垃圾共 93 個詞，所以「免費」是 (5 ＋ 1)/(93 ＋ 117) ＝ 0.0286；正常共 177 個詞，是 (2 ＋ 1)/(177 ＋ 117) ＝ 0.0102。看到「免費」，垃圾比正常的比例乘上大約 2.8 倍。',
        mistakes: [
          { answer: { prior: '0.3778', vocabulary: '120', count: '4', spam: '0.0239', ham: '0.00654' }, why: '種子還是 1，沒有改成 2。' },
          { answer: { prior: '0.4', vocabulary: '117', count: '5', spam: '0.0538', ham: '0.0113' }, why: '平滑還是 0，沒有改成 1。' },
          { answer: { prior: '0.4', vocabulary: '117', count: '5', spam: '0.0102', ham: '0.0286' }, why: '把兩類的機率寫反了，頁面的「正常」在前。' },
        ],
      },
      {
        id: 'ml10-m-twice', kind: 'table', title: '同一句話說三遍',
        statement: '用「分類書店的收件匣」的「分類一則訊息」，先按「恢復預設設定」。在「訊息」欄輸入「限時 優惠」（中間有空格），讀出垃圾的後驗機率；再輸入說兩遍、說三遍的樣子。最後把「平滑」改成「0（不平滑）」，再讀一次「限時 優惠」。容許誤差 0.005。',
        blanks: [
          { id: 'once', label: '「限時 優惠」，平滑 1', query: { of: 'posterior', dataset: 'ml10-inbox', bayes: mail(1), message: times(1), value: SPAM }, answer: 0.8127, tolerance: 0.005 },
          { id: 'twice', label: '「限時 優惠 限時 優惠」，平滑 1', query: { of: 'posterior', dataset: 'ml10-inbox', bayes: mail(1), message: times(2), value: SPAM }, answer: 0.9688, tolerance: 0.005 },
          { id: 'thrice', label: '「限時 優惠 限時 優惠 限時 優惠」，平滑 1', query: { of: 'posterior', dataset: 'ml10-inbox', bayes: mail(1), message: times(3), value: SPAM }, answer: 0.9955, tolerance: 0.005 },
          { id: 'plain', label: '「限時 優惠」，平滑 0', query: { of: 'posterior', dataset: 'ml10-inbox', bayes: mail(0), message: times(1), value: SPAM }, answer: 1 },
        ],
        hints: ['先切到「分類一則訊息」，再按「恢復預設設定」；每次都讀「後驗機率」那一行的「垃圾」欄。', '輸入的詞之間一定要有空格，否則會被當成一個沒看過的詞。'],
        explanation: '說一遍是 81.27%，說三遍就到 99.55%，內容沒有變多，把握卻變大：條件獨立的假設把重複的詞當成新的線索。平滑 0 時「限時」在正常訊息的機率是 0，一個詞就讓垃圾變成 100%，這是另一種說得太滿。',
        mistakes: [
          { answer: { once: '0.8127', twice: '0.8127', thrice: '0.8127', plain: '1' }, why: '以為說幾遍都一樣。詞袋記的是次數，重複的詞會重複相乘。' },
          { answer: { once: '0.1873', twice: '0.0313', thrice: '0.0045', plain: '0' }, why: '讀成了「正常」那一欄。' },
        ],
      },
      {
        id: 'ml10-m-bag', kind: 'classify', title: '分類器看到的是同一則嗎？',
        statement: '一個訓練好的單純貝氏分類器（詞袋，拉普拉斯平滑，照空格切詞）。下面每一組的兩則訊息，它給的後驗機率會一樣嗎？沒有特別說明的詞，訓練時都看過。',
        categories: ['一定一樣', '可能不一樣'],
        items: [
          { id: 'ml10-b-order', text: '「好看 不 貴」與「貴 不 好看」', answer: 0, why: '兩則的詞和次數完全相同，詞袋不記順序。' },
          { id: 'ml10-b-twice', text: '「免費 贈品」與「免費 免費 贈品」', answer: 1, why: '「免費」出現兩次，就多乘一次它的機率。' },
          { id: 'ml10-b-alien', text: '「免費 贈品」與「免費 贈品 外星人」，其中「外星人」訓練時沒有出現過', answer: 0, why: '所有類別都沒看過的詞不列入計算，所以乘的項目一樣。' },
          { id: 'ml10-b-space', text: '「書 到 了 嗎」與「書到了嗎」（第二則沒有空格）', answer: 1, why: '沒有空格就變成一個沒看過的長詞，被略過，只剩先驗機率。' },
          { id: 'ml10-b-one', text: '「請問 座談」與「請問 座談 嗎」，其中「嗎」訓練時只在正常訊息出現過', answer: 1, why: '「嗎」在訓練時看過，要列入計算；它在垃圾訊息的次數是 0，平滑後是一個小機率，所以要乘的項目變了。' },
          { id: 'ml10-b-reverse', text: '「座談 明天 免費 嗎」與「免費 明天 座談 嗎」', answer: 0, why: '只有順序不同，詞和次數都一樣。' },
        ],
        hints: ['先把每一則變成「哪些詞、各幾次」。', '分清楚兩種沒看過：所有類別都沒看過，還是只有某一類沒看過。'],
        explanation: '詞袋只留下「看過的詞各出現幾次」。順序不同、多了一個完全沒看過的詞，都不會改變；多一次、少一個空格、多一個看過的詞，就會改變。',
        mistakes: [
          { answer: { 'ml10-b-order': '1', 'ml10-b-twice': '0', 'ml10-b-alien': '0', 'ml10-b-space': '1', 'ml10-b-one': '1', 'ml10-b-reverse': '1' }, why: '以為順序有影響、次數沒有影響，剛好相反。' },
          { answer: { 'ml10-b-order': '0', 'ml10-b-twice': '1', 'ml10-b-alien': '1', 'ml10-b-space': '0', 'ml10-b-one': '0', 'ml10-b-reverse': '0' }, why: '把兩種「沒看過」弄反了，也以為少了空格沒關係。' },
        ],
      },
    ],
  },
  exercises: [
    {
      id: 'ml10-x-count', title: '數出每個詞的機率',
      statement: '讀入標好類別的訊息，算出每一類的先驗機率與總詞數，再算出題目要問的詞在每一類的機率（平滑的次數由輸入決定）。',
      inputFormat: '第一行是平滑的次數（大於或等於 0，可以是小數），後面接一個以上要問的詞。之後每行一則訓練訊息：先是類別，再是一個以上的詞。全部以空白分隔。',
      outputFormat: '先依類別的字母順序，每類印一行：類別、先驗機率、總詞數（重複的也算）。再印一行 `vocabulary` 與不同的詞有幾個。接著依第一行的順序，每個詞印一行：詞，以及它在各類的機率（類別順序同上）；訓練訊息裡沒有出現過的詞，印 `詞 unknown`。機率都印到小數第四位。訓練訊息只有一類時，只印 `need two classes`。',
      constraints: ['1 到 500 則訓練訊息，每則 1 到 50 個詞', '類別與詞都是小寫英文'],
      samples: [
        { kind: 'normal', input: '1 free book lamp\nham book here book\nspam free prize free\nham is book free\n', output: 'ham 0.6667 6\nspam 0.3333 3\nvocabulary 5\nfree 0.1818 0.3750\nbook 0.3636 0.1250\nlamp unknown', note: 'ham 共 6 個詞、free 出現 1 次：(1 + 1) ÷ (6 + 5) = 0.1818；spam 共 3 個詞、free 出現 2 次：(2 + 1) ÷ (3 + 5) = 0.375' },
      ],
      tests: [
        { kind: 'normal', input: '0.5 gift\nspam gift gift now\nham tea\n', output: 'ham 0.5000 1\nspam 0.5000 3\nvocabulary 3\ngift 0.2000 0.5556', note: '平滑 0.5：分母多加的是 0.5 × 3 = 1.5；gift 在 ham 沒出現過，是 0.5 ÷ 2.5' },
        { kind: 'edge', input: '0 free book\nham book here book\nspam free prize free\nham is book here\n', output: 'ham 0.6667 6\nspam 0.3333 3\nvocabulary 5\nfree 0.0000 0.6667\nbook 0.5000 0.0000', note: '平滑 0：某一類沒出現過的詞，機率就是 0' },
        { kind: 'error', input: '1 free\nspam free gift\nspam free\n', output: 'need two classes', note: '只有一類，沒有東西可以比' },
      ],
      hints: [
        '每一類準備一個 `Counter`，用 `update(words)` 累加；總詞數是 `count.total()`。',
        '不同的詞要把所有類別合起來數：`set().union(*counts.values())`。',
        '常見錯誤（測資會抓到）：分母用訊息的則數、詞的種類只數了自己那一類、平滑不是 1 的時候分母仍然只加種類數。',
      ],
      solution: { Python: code`import sys
from collections import Counter

smoothing, *asked = sys.stdin.readline().split()
smoothing = float(smoothing)
texts, counts = Counter(), {}
for line in sys.stdin:
    kind, *words = line.split()
    texts[kind] += 1
    counts.setdefault(kind, Counter()).update(words)

if len(counts) < 2:
    print("need two classes")
else:
    kinds = sorted(counts)
    vocabulary = set().union(*counts.values())
    for kind in kinds:
        prior = texts[kind] / texts.total()
        print(f"{kind} {prior:.4f} {counts[kind].total()}")
    print(f"vocabulary {len(vocabulary)}")
    for word in asked:
        if word not in vocabulary:
            print(word, "unknown")
            continue
        # 每種詞都多算 smoothing 次，分母要跟著加「次數 × 詞的種類」
        chances = [(counts[k][word] + smoothing)
                   / (counts[k].total() + smoothing * len(vocabulary))
                   for k in kinds]
        print(word, *[f"{p:.4f}" for p in chances])` },
      judge: 'none',
    },
    {
      id: 'ml10-x-classify', title: '自己寫分類器，用對數相加',
      statement: '不使用 scikit-learn，用訓練訊息（`part` 是 `train`）訓練單純貝氏分類器（拉普拉斯平滑，每個詞多算 1 次），再替每一則測試訊息（`part` 是 `test`）印出最可能的類別與它的後驗機率。訊息可能很長，直接相乘會變成 0.0。',
      inputFormat: 'CSV，第一行是欄名 `part,kind,text`，之後每行一則訊息；測試訊息的 `kind` 是 `?`。訓練與測試的訊息可能交錯。',
      outputFormat: '依輸入的順序，每一則測試訊息印一行：類別、後驗機率（小數第四位）。訓練訊息裡沒出現過的詞略過；一個認得的詞都沒有時，就只用先驗機率。同分時取字母順序在前的類別。',
      constraints: ['類別有兩種以上，每一類至少一則訓練訊息', '每則訊息 1 到 1000 個詞，都是小寫英文，以空白分隔'],
      samples: [
        { kind: 'normal', input: 'part,kind,text\ntrain,ham,book is here\ntest,?,free prize today\ntrain,ham,free talk today\ntrain,spam,free prize now\ntest,?,book talk dragon\n', output: 'spam 0.5076\nham 0.8316', note: '第一則：ham 是 2/3 × 2/14 × 1/14 × 2/14，spam 是 1/3 × 2/11 × 2/11 × 1/11。第二則的 dragon 沒看過，略過；它也不能算進詞的種類數（8 種）' },
      ],
      tests: [
        { kind: 'normal', input: 'part,kind,text\ntest,?,storm boat boat\ntrain,trip,boat harbour\ntrain,news,storm warning boat\ntest,?,book sale sale\ntrain,shop,book sale\ntest,?,boat sale\ntrain,shop,sale today book\ntest,?,harbour\n', output: 'news 0.5463\nshop 0.9295\nshop 0.4825\ntrip 0.4545', note: '三種類別；最可能的類別，機率可能不到一半' },
        { kind: 'edge', input: 'part,kind,text\ntrain,spam,win prize\ntrain,ham,read book\ntest,?,dragon castle\ntest,?,win book\ntrain,ham,book talk\ntrain,spam,prize today\ntest,?,win dragon\n', output: 'ham 0.5000\nham 0.6000\nspam 0.6667', note: '第一則沒有認得的詞，兩類的先驗又相同，取字母順序在前的 ham' },
        { kind: 'edge', input: LONG, output: 'spam 1.0000\nham 1.0000', note: '兩則都有 501 個詞：直接相乘，兩類都變成 0.0' },
      ],
      errorPolicy: '題目保證 CSV 格式正確，每一類都有訓練訊息，所以沒有錯誤輸入的測資。',
      hints: [
        '每一類的分數是 `math.log(先驗)`，加上每個認得的詞的 `math.log(機率)`。',
        '變回機率：先讓每個分數減去最大的分數，再取 `math.exp`，除以總和。最大的那一類會變成 e 的 0 次方，也就是 1。',
        '常見錯誤（測資會抓到）：直接相乘、把測試訊息的詞也算進詞的種類、忘了先驗機率、把類別寫死成 ham 與 spam。',
      ],
      solution: { Python: code`import sys
import math
from collections import Counter
import pandas as pd

table = pd.read_csv(sys.stdin)
train = table[table["part"] == "train"]
kinds = sorted(train["kind"].unique())
counts = {k: Counter(" ".join(train.loc[train["kind"] == k, "text"]).split())
          for k in kinds}
vocabulary = set().union(*counts.values())
prior = train["kind"].value_counts(normalize=True)

for text in table.loc[table["part"] == "test", "text"]:
    score = {}
    for k in kinds:
        bottom = counts[k].total() + len(vocabulary)
        score[k] = math.log(prior[k]) + sum(
            math.log((counts[k][w] + 1) / bottom)
            for w in text.split() if w in vocabulary)
    top = max(score.values())
    whole = sum(math.exp(s - top) for s in score.values())
    best = max(kinds, key=score.get)     # 同分時留下排在前面的
    print(f"{best} {1 / whole:.4f}")     # 最大的那一類是 e 的 0 次方` },
      judge: 'none',
    },
    {
      id: 'ml10-x-choose', title: '用驗證集挑平滑，再評分一次',
      statement: '用 scikit-learn 的 `CountVectorizer` 與 `MultinomialNB` 做文字分類器，只用訓練集訓練。依序試 `alpha` ＝ 0.1、1、10，選驗證集準確率最高的；同分時選比較小的 `alpha`。最後才用測試集評分，並和基準（一律猜訓練集裡最多的類別）比較。',
      inputFormat: 'CSV，第一行是欄名 `part,kind,text`；`part` 是 `train`、`validation` 或 `test`，各列可能交錯。',
      outputFormat: '先印三行 `alpha 值 validation 準確率`（值印成 `0.1`、`1`、`10`），再印 `chosen 值`、`test 準確率`、`baseline 準確率`。準確率都印到小數第二位。',
      constraints: ['三個部分都至少有 1 則訊息，訓練集有兩種以上的類別', '訓練集裡最多的類別只有一種', '訊息的詞以空白分隔，可能是單一個字'],
      samples: [
        { kind: 'normal', input: 'part,kind,text\ntrain,ham,free book gift\ntest,ham,book talk\ntrain,spam,sale win\nvalidation,ham,map talk\ntrain,spam,prize today\ntest,ham,tea map\ntrain,ham,talk book map\ntest,ham,talk cat\ntrain,spam,prize gift free win\ntrain,spam,free cat win now\nvalidation,ham,cat sale free\ntrain,spam,sale prize win\ntest,ham,sale talk book tea\ntest,spam,prize now win\nvalidation,spam,cat talk\ntrain,spam,now sale\nvalidation,ham,prize sale\nvalidation,ham,map book\ntrain,ham,free map book\n', output: 'alpha 0.1 validation 0.40\nalpha 1 validation 0.60\nalpha 10 validation 0.20\nchosen 1\ntest 0.80\nbaseline 0.20', note: 'alpha 0.1 的測試準確率其實是 1.00，但測試集不能用來挑設定，所以仍然選 1' },
      ],
      tests: [
        { kind: 'normal', input: 'part,kind,text\ntrain,spam,win prize\ntest,ham,win cat gift\ntrain,ham,now talk book tea\nvalidation,spam,now win gift\ntrain,ham,book cat now free\ntest,ham,sale book\ntrain,ham,talk today\ntest,ham,gift today cat map\ntrain,spam,book map\ntrain,ham,book tea talk map\nvalidation,ham,talk free today win\ntrain,spam,win gift now\ntest,ham,gift cat today\ntest,spam,today win\nvalidation,ham,today book talk map\ntrain,ham,sale prize talk win\nvalidation,ham,talk prize book gift\nvalidation,spam,now prize\ntrain,ham,map book talk prize\n', output: 'alpha 0.1 validation 1.00\nalpha 1 validation 0.80\nalpha 10 validation 0.60\nchosen 0.1\ntest 0.20\nbaseline 0.80', note: '驗證集全對，測試集卻輸給基準：只有 5 則的驗證集，分數常常是運氣' },
        { kind: 'edge', input: 'part,kind,text\ntrain,ham,win book now gift\ntest,spam,gift sale\ntrain,spam,today free map gift\nvalidation,spam,now talk\ntrain,ham,map book now\ntest,spam,sale prize free win\ntrain,ham,book tea map\ntest,ham,tea sale\ntrain,ham,today now cat talk\ntrain,spam,win map\nvalidation,ham,book gift talk\ntrain,spam,free book now\ntest,spam,map win\ntest,spam,gift now today\nvalidation,ham,now free\ntrain,ham,tea talk\nvalidation,ham,map free book talk\nvalidation,spam,free prize\ntrain,ham,talk sale tea\n', output: 'alpha 0.1 validation 0.40\nalpha 1 validation 0.60\nalpha 10 validation 0.60\nchosen 1\ntest 0.60\nbaseline 0.20', note: '1 與 10 在驗證集同分，選比較小的 1' },
        { kind: 'edge', input: 'part,kind,text\ntrain,ham,書 到 了 嗎\nvalidation,ham,到 了 嗎\ntrain,spam,大 獎\ntest,spam,獎\ntrain,ham,書 好 看\n', output: 'alpha 0.1 validation 1.00\nalpha 1 validation 1.00\nalpha 10 validation 1.00\nchosen 0.1\ntest 1.00\nbaseline 0.00', note: '每個詞都只有一個字；用預設的切法，一個詞都不會留下' },
      ],
      errorPolicy: '題目保證三個部分都有訊息，而且訓練集有兩種以上的類別，所以沒有錯誤輸入的測資。',
      hints: [
        '`make_pipeline(CountVectorizer(tokenizer=str.split, token_pattern=None), MultinomialNB(alpha=alpha))`。',
        '要分數「更高」才換掉目前最好的，同分時就會留下先試的、比較小的 `alpha`。',
        '常見錯誤（測資會抓到）：用測試集挑 `alpha`、同分時選到後面的、沒有改掉預設的切法。',
      ],
      solution: { Python: code`import sys
import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

table = pd.read_csv(sys.stdin)
train, val, test = [table[table["part"] == p]
                    for p in ["train", "validation", "test"]]

best_score = -1
for alpha in [0.1, 1, 10]:
    model = make_pipeline(
        CountVectorizer(tokenizer=str.split, token_pattern=None),
        MultinomialNB(alpha=alpha))
    model.fit(train["text"], train["kind"])
    score = model.score(val["text"], val["kind"])
    print(f"alpha {alpha} validation {score:.2f}")
    if score > best_score:            # 同分時留下先試的、比較小的
        best, best_alpha, best_score = model, alpha, score

most = train["kind"].mode()[0]
print(f"chosen {best_alpha}")
print(f"test {best.score(test['text'], test['kind']):.2f}")
print(f"baseline {(test['kind'] == most).mean():.2f}")` },
      judge: 'none',
    },
  ],
  quiz: [
    {
      id: 'ml10-q-direction', prompt: '店長標了 50 則訊息：20 則垃圾裡有 10 則出現「優惠」，30 則正常裡有 5 則出現「優惠」。新來的訊息有「優惠」，它是垃圾的機率是多少？',
      options: ['10 ÷ 20 ＝ 50%', '10 ÷ 15，大約 67%', '20 ÷ 50 ＝ 40%', '10 ÷ 50 ＝ 20%'],
      answer: 1, explanation: '已經知道有「優惠」，所以只看有「優惠」的 15 則，其中 10 則是垃圾。50% 是反方向的 P(優惠 | 垃圾)，分母是垃圾訊息。40% 是先驗機率，還沒用上「優惠」這個線索。20% 是「又是垃圾、又有優惠」的比例，還沒有除以有「優惠」的比例。',
    },
    {
      id: 'ml10-q-prior', prompt: '「優惠」在垃圾訊息裡出現的比例是 1/2，在正常訊息裡是 1/6。這兩個比例不變，換到一個垃圾訊息只占 10% 的信箱，有「優惠」的訊息是垃圾的機率是多少？',
      options: ['50%', '10%', '大約 67%，詞的比例沒變，答案就不變', '25%'],
      answer: 3, explanation: '垃圾：0.1 × 1/2 ＝ 0.05；正常：0.9 × 1/6 ＝ 0.15。後驗是 0.05 ÷ 0.2 ＝ 25%。67% 是垃圾占 40% 的信箱才會有的答案；先驗變了，後驗就會變。10% 是還沒看到「優惠」的先驗機率；50% 是 P(優惠 | 垃圾)，不是 P(垃圾 | 優惠)。',
    },
    {
      id: 'ml10-q-bag', prompt: '這段程式印出什麼？對用詞袋的分類器來說，這代表什麼？',
      code: { language: 'Python', text: 'from collections import Counter\na = Counter("好看 不 貴".split())\nb = Counter("貴 不 好看".split())\nprint(a == b)' },
      options: ['`False`：順序不同，分類器會給不同的機率', '`True`：兩句話的意思相同，所以機率相同', '`True`：分類器看到的完全一樣，分不出這兩句相反的話', '出現錯誤：兩個 `Counter` 不能用 `==` 比較'],
      answer: 2, explanation: '兩則的詞與次數都相同，所以兩個 `Counter` 相等，分類器會給一樣的機率，即使一句是稱讚、一句是抱怨。`Counter` 比較的是每個詞的次數，和順序無關，所以不是 `False`，也可以用 `==`。相等只代表袋子相同，不代表意思相同。',
    },
    {
      id: 'ml10-q-naive', prompt: '單純貝氏的「條件獨立」假設，說的是什麼？',
      options: ['已經知道類別之後，一個詞有沒有出現，不會改變其他詞出現的機率', '不管是哪一類，每個詞出現的機率都相同', '詞和類別沒有關係，所以要靠先驗機率判斷', '必須先確認每一對詞真的獨立，才能使用這個分類器'],
      answer: 0, explanation: '「條件」指的是已經知道類別，「獨立」指的是詞和詞之間互不影響，所以可以把機率直接相乘。每個詞在不同類別的機率當然可以不同，那正是分類的線索；如果詞和類別無關，就沒有東西可以學了。實際上這個假設幾乎都不成立（有「說書」就會有「活動」），但分類仍然常常是對的，因為只需要比較哪一類高。',
    },
    {
      id: 'ml10-q-smooth', prompt: '垃圾訊息共 30 個詞（重複的也算），全部訓練訊息裡有 20 種不同的詞，「抽獎」在垃圾訊息出現 4 次。用拉普拉斯平滑，P(抽獎 | 垃圾) 是多少？',
      options: ['4 ÷ 30', '5 ÷ 31', '4 ÷ 50', '5 ÷ 50'],
      answer: 3, explanation: '（4 ＋ 1）÷（30 ＋ 20）＝ 5/50 ＝ 0.1。4/30 沒有平滑。5/31 只替「抽獎」多算 1 次，但 20 種詞都要多算，分母要加 20。4/50 只改了分母，沒出現過的詞的機率仍然是 0，等於沒有平滑。',
    },
    {
      id: 'ml10-q-zero', prompt: '平滑設成 0。訓練時「中獎」「大獎」「抽獎」只在垃圾訊息出現過，「讀書會」只在正常訊息出現過。訊息「中獎 大獎 抽獎 讀書會」會怎麼樣？',
      options: ['兩類的乘積都是 0，分不出來', '說是垃圾，因為三個詞比一個詞多', '說是正常，因為「讀書會」讓垃圾的乘積變成 0', '四個詞都略過，只看先驗機率'],
      answer: 0, explanation: '垃圾那一邊乘到「讀書會」變成 0，正常那一邊乘到「中獎」也變成 0，兩邊都是 0，沒有辦法比。它不是用詞數投票，所以三比一沒有用。第三個選項只看了垃圾那一邊。略過的是所有類別都沒看過的詞，這四個詞都看過。把平滑改成 1，就能分出來。',
    },
    {
      id: 'ml10-q-logs', prompt: '分類器用對數相加，得到：正常的總和是 −14.6，垃圾的總和是 −12.3。e 的 2.3 次方大約是 10。結論是什麼？',
      options: ['正常，因為 14.6 比 12.3 大', '垃圾，機率大約是 14.6 ÷（14.6 ＋ 12.3）＝ 54%', '垃圾，機率大約是 10 ÷ 11 ＝ 91%', '算錯了，機率取對數不會是負的'],
      answer: 2, explanation: '−12.3 比 −14.6 大，所以是垃圾。兩者相差 2.3，表示垃圾的乘積大約是正常的 10 倍，機率是 10 ÷（10 ＋ 1），大約 91%。負數要看大小，不是看絕對值。對數不能直接拿來算比例，要先用 e 的次方變回來。機率不超過 1，對數一定是 0 或負的，所以沒有算錯。',
    },
    {
      id: 'ml10-q-columns', prompt: '下面是一個訓練好的文字分類器，註解是印出的結果。訊息 `free prize` 是垃圾訊息（spam）的機率是多少？',
      code: { language: 'Python', text: 'model.fit(texts, kinds)   # kinds 的第一個是 "spam"\nprint(model.classes_)     # [\'ham\' \'spam\']\np = model.predict_proba(["free prize"])\nprint(p.round(2))         # [[0.2 0.8]]' },
      options: ['0.2，因為 `kinds` 的第一個是 spam，所以第一欄是 spam', '0.8，因為欄的順序和 `model.classes_` 相同，spam 是第二欄', '0.8，因為 `predict_proba` 的最後一欄一定是 spam', '看不出來，還要再乘上 spam 的先驗機率'],
      answer: 1, explanation: '`predict_proba` 的欄照 `model.classes_` 的順序，而 scikit-learn 會把類別排序，和資料裡誰先出現無關，所以 0.2 是 ham、0.8 是 spam。第三個選項的數字對，理由錯：換成「正常」與「垃圾」，排在前面的就是垃圾。後驗機率已經把先驗算進去了，不用再乘。',
    },
  ],
};
