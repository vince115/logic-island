import type { LessonContent } from '../schema';
import type { MlDataset } from '@/lib/ml/data';
import { partsOf, type LearnQuery, type TransferExplorer } from '@/lib/ml/learn';
import type { SplitSpec, WindowSpec } from '@/lib/ml/windows';
import { mulberry32 } from '@/lib/llm/prng';
import { roundTo } from '@/lib/ml/strict';

const code = String.raw;

/**
 * DL25 深度學習島綜合專題 (capstone, challenge-stages; python-code in the deep environment + the island's explorers,
 * docs/curriculum/DL6D_CAPSTONE.md). No new idea: six stages of one project, each naming the lessons it uses. A mountain
 * cableway: an old motor with 200 labelled stretches of vibration, a new one with 20 to learn from. The page's tables
 * hold two numbers a stretch and are drawn from a rule; the PyTorch project makes sequences of its own, and the lesson says
 * so. The new motor's table was picked out of six (§2.1), which the lesson says too. tests/dl25-facts.test.ts holds the
 * prose to the page's engines, the dl-python job runs the programs.
 */
type Stretch = [size: number, speed: number, state: '正常' | '異常'];
/** A stretch is in trouble when it changes faster than its size explains. */
const stretches = (seed: number, count: number, trouble: (size: number, speed: number) => boolean): Stretch[] => {
  const u = mulberry32(seed);
  return Array.from({ length: count }, () => { const size = roundTo(4 * u() - 2, 2), speed = roundTo(4 * u() - 2, 2); return [size, speed, trouble(size, speed) ? '異常' : '正常']; });
};
const motor = (id: string, title: string, note: string, rows: Stretch[]): MlDataset => ({
  id, title, note, rows,
  columns: [{ id: 'size', label: '震動的大小', type: 'number', unit: '級', decimals: 2 }, { id: 'speed', label: '變化的快慢', type: 'number', unit: '級', decimals: 2 }, { id: 'state', label: '下一分鐘', type: 'category', values: ['正常', '異常'] }],
});
const HELD = { rows: 160, seed: 1 };
/** The first 20 stretches drawn are the ones to learn from, wherever the split puts those. */
const placed = (rows: Stretch[]) => { const { learned, held } = partsOf(rows.length, HELD), out: Stretch[] = []; [...learned, ...held].forEach((place, k) => { out[place] = rows[k]; }); return out; };
const OLD = motor('dl25-old', '舊馬達的 200 段', '每一列是連續 6 分鐘的震動，濃縮成兩個數字：比平常大幾級、變化比平常快幾級；', stretches(101, 200, (a, b) => b > a * a - 0.8));
const NEW = motor('dl25-new', '新馬達的 180 段', '欄位和舊馬達相同，20 段用來學，160 段用來驗證；', placed(stretches(201, 180, (a, b) => b > (a - 0.4) * (a - 0.4) - 0.3)));

const rowsOf = { columns: ['size', 'speed'] as [string, string], target: 'state' };
const spec: TransferExplorer['spec'] = { hidden: [8, 8], activation: 'tanh', before: { rate: 0.3, batch: 20, epochs: 150 }, rate: 0.1, epochs: 300, seed: 1 };
type Asked = Extract<LearnQuery, { of: 'transfer' }>;
const moved = (way: Asked['way'], what: Asked['what']): Asked => ({ of: 'transfer', ...rowsOf, dataset: OLD.id, task: NEW.id, held: HELD, size: 20, spec: { ...spec, tuneRate: 0.5 }, way, what });
type Trained = Extract<LearnQuery, { of: 'trained' }>;
const fresh = (decay: number, what: Trained['what']): Trained => ({ of: 'trained', ...rowsOf, dataset: NEW.id, held: HELD, hidden: [8, 8], activation: 'tanh', init: 'xavier', weightSeed: 1, spec: { rate: 0.5, batch: 20, epochs: 600, seed: 1, ...decay ? { decay } : {} }, what });

/** An hour of the new motor's vibration, a number a minute; only its length and the windows over it matter. */
const hour = (() => { const u = mulberry32(25); return Array.from({ length: 60 }, (_, i) => roundTo(5 + 2 * Math.sin(i / 4) + 2 * u() - 1, 1)); })();
const SIX: WindowSpec = { size: 6, ahead: 1, stride: 1 };
const split = (how: SplitSpec, what: 'unused' | 'held' | 'leaked' | 'past') => ({ of: 'window-split' as const, length: hour.length, window: SIX, split: how, what });
const byTime = (gap: number): SplitSpec => ({ way: 'time', share: 0.25, gap });

export const DL25: LessonContent = {
  lessonId: 'DL25',
  motivation: '登山纜車換了新馬達。舊馬達運轉了十年，哪一段震動之後出了事，維修站都有紀錄；新馬達才裝上三個星期，技師只標了 20 段。站長問：能不能在出事前一分鐘就通知我們？這一課沒有新的觀念，而是把整座島走一遍：定義問題、切資料、先確認程式沒寫錯、比較做法、只考一次、交出別人能用的模型。',
  sections: [
    {
      id: 'dl25-goal', title: '關卡一：定義問題與及格線',
      blocks: [
        { type: 'p', text: '動手之前，先把下面六件事寫下來，拿給站長看過：' },
        { type: 'table', head: ['要先決定的事', '這個專題的答案'], rows: [
          ['一筆資料是什麼？', '連續 6 分鐘的震動，叫做一段'],
          ['要猜什麼？', '接下來的一分鐘，正常還是異常'],
          ['什麼時候要答案？', '那 6 分鐘一結束，0.1 秒之內'],
          ['答案拿來做什麼？', '說「異常」就通知山上的維修站，派人去看'],
          ['猜錯要付出什麼？', '誤報：白跑一趟，算 1 分。漏報：客人困在半空中，算 5 分'],
          ['沒有模型的話怎麼做？', '每段都不通知，或每段都通知'],
        ] },
        { type: 'p', text: '再寫清楚手上有哪些資料，標註從哪裡來，各自拿來做什麼：' },
        { type: 'table', head: ['資料', '段數', '標註從哪裡來', '用途'], rows: [
          ['舊馬達', '200', '十年的維修紀錄', '練骨幹'],
          ['新馬達：學習', '20', '剛裝上時，技師當場判斷', '唯一能拿來學的'],
          ['新馬達：驗證', '160', '後來請技師回頭聽錄音補標', '選做法、選設定、看曲線'],
          ['新馬達：測試', '160', '同上，鎖起來', '關卡五只開一次'],
        ] },
        { type: 'callout', tone: 'note', title: '真實的專案，評分用的標註常常沒有這麼多', text: '補標 320 段要花技師好幾天。這裡準備這麼多，是為了讓比較看得清楚。如果補標的段可以拿來學，也應該先想想要不要分一些過去。關卡四會看到，驗證只有 20 段時，選出來的做法有多不可靠。' },
        { type: 'p', text: '現在算及格線。驗證的 160 段裡有 44 段異常：' },
        { type: 'table', head: ['不用模型的做法', '答對', '漏報', '誤報', '總代價'], rows: [
          ['每段都不通知', '116', '44', '0', '44 × 5 ＝ 220'],
          ['每段都通知', '44', '0', '116', '116'],
        ] },
        { type: 'p', text: '「每段都不通知」答對 116 段，聽起來不錯，代價卻是最貴的。所以這個專題用總代價來選，答對幾段只當參考。模型的總代價要低於 116，才值得裝上去。' },
      ],
    },
    {
      id: 'dl25-split', title: '關卡二：切段，而且兩邊不能重疊',
      blocks: [
        { type: 'p', text: '震動是一條連續的紀錄，要切成一段一段才能學。下面是一個小時的紀錄，看 6 分鐘、猜下一分鐘，每次往後移 1 分鐘。先看「隨機抽」，再換成「照時間」，最後選「再空 6 分鐘」：' },
        { type: 'example', id: 'dl25-x-cut' },
        { type: 'p', text: '隨機抽的 14 筆驗證，答案全部在訓練時出現過。照時間切就沒有這個問題，但還有 6 筆驗證的輸入，用到了訓練的最後幾分鐘。再空 6 分鐘，就連輸入也不重疊，代價是有 6 筆兩邊都不用。' },
        { type: 'p', text: '猜未來的時候，輸入用到過去不算洩漏，因為上線時過去本來就知道。這裡還是留空，是因為我們想知道「換一段沒聽過的時間，還認不認得」。兩段只差 1 分鐘，內容有六分之五相同，幾乎是同一題。' },
        { type: 'p', text: '用 PyTorch 切段，可以把每一段包含哪幾分鐘也切出來，直接檢查兩邊有沒有交集：' },
        { type: 'example', id: 'dl25-e-split' },
        { type: 'callout', tone: 'tip', title: '檢查要寫成程式，不要用看的', text: '`shared` 只有一行，卻能擋下最常見的錯。把它放進專案，每次重切資料都跑一次；結果不是 0，就不要往下做。' },
      ],
    },
    {
      id: 'dl25-tiny', title: '關卡三：先證明程式學得會',
      blocks: [
        { type: 'p', text: '新馬達只有 20 段，練不好有兩種可能：資料太少，或程式寫錯。先排除後者：只拿 8 段，反覆練同樣的 8 段。程式沒錯的話，損失應該降到接近 0。' },
        { type: 'p', text: '從這裡開始，PyTorch 程式自己產生震動：每段 32 格，異常的段裡藏著一次短短的敲擊。這是另一份資料，數字和探索器的不能互相比較。網路是兩層一維卷積，每個特徵只留整段最大的一格，因為敲擊在哪裡出現都一樣：' },
        { type: 'example', id: 'dl25-e-tiny' },
        { type: 'p', text: '第二種寫法先自己做了一次 `sigmoid`，再交給 `binary_cross_entropy_with_logits`，而它裡面還會再做一次。程式不會報錯，損失也會下降，就是降不到 0：異常和正常各半時，怎麼練都不會低於 0.50。' },
        { type: 'p', text: '要是跳過這一關，看到損失停在 0.5，很容易怪資料太少，然後請技師再標一個星期。' },
      ],
    },
    {
      id: 'dl25-compare', title: '關卡四之一：四種做法，用代價來比',
      blocks: [
        { type: 'p', text: '回到頁面上的資料。這裡把每一段濃縮成兩個數字：震動比平常大幾級、變化比平常快幾級。大小和平常差很多時，變化本來就會快一點；大小平常、變化卻很快，才像軸承裡有東西在敲。新馬達的分界和舊馬達形狀相同，位置移了一點。' },
        { type: 'p', text: '按「開始訓練」，用同樣的 20 段比較四種做法：' },
        { type: 'example', id: 'dl25-x-ways' },
        { type: 'p', text: '探索器列出答對幾段。下面的表用同樣的四個網路，再把漏報和誤報分開數：' },
        { type: 'table', head: ['做法（學習率 0.1）', '答對', '漏報', '誤報', '總代價'], rows: [
          ['直接沿用', '136', '4', '20', '40'],
          ['從零開始', '135', '1', '24', '29'],
          ['凍結骨幹', '142', '8', '10', '50'],
          ['全部微調', '149', '0', '11', '11'],
        ] },
        { type: 'p', text: '看答對幾段，凍結骨幹贏過從零開始；看總代價，它反而是四種裡最貴的，因為漏掉了 8 段。四種都低於及格線 116，全部微調最便宜。換 16 個起點，微調的代價每一次都最低。' },
        { type: 'callout', tone: 'warning', title: '換一份資料，結論可能就變了', text: '這份資料是從 6 份裡挑出來的，挑的時候只看答對幾段：凍結和微調最差的一次，也比另外兩種最好的一次答對得多，6 份裡只有這一份是這樣。改看總代價，微調在 16 個起點都最便宜的，6 份裡只有 2 份。照同樣的規則另外產生的一份，直接沿用有 11 次答對得比微調多，凍結骨幹有 12 次比微調便宜。所以要記住的是「四種都試，用驗證資料選」，不是「微調最好」。' },
      ],
    },
    {
      id: 'dl25-tune', title: '關卡四之二：正則化、調參與訓練曲線',
      blocks: [
        { type: 'p', text: '剛才的比較還不公平：從零開始的設定沒有調過。下面的網路從零開始，學習率 0.5，練 600 輪。先不加權重衰減，看兩條曲線；再把 λ 換成 0.003、0.01、0.1：' },
        { type: 'example', id: 'dl25-x-curves' },
        { type: 'p', text: '沒有權重衰減時，訓練損失一路降到 0.003，驗證損失卻在第 11 輪就到了最低的 0.332，最後是 0.444。這是過擬合的樣子：網路對那 20 段越來越有把握，對沒看過的段，錯的時候也越有把握。' },
        { type: 'table', head: ['從零開始，學習率 0.5', '最後的訓練損失', '最後的驗證損失', '答對', '總代價'], rows: [
          ['λ ＝ 0', '0.003', '0.444', '145', '23'],
          ['λ ＝ 0.003', '0.021', '0.236', '152', '12'],
          ['λ ＝ 0.01', '0.082', '0.264', '147', '13'],
          ['λ ＝ 0.1', '0.256', '0.368', '132', '80'],
        ] },
        { type: 'p', text: '加一點權重衰減，驗證損失練到最後還在下降；加太多，連訓練資料都學不好，這是欠擬合。λ ＝ 0.003 把總代價從 23 降到 12，差一點就追上微調的 11。原本看起來很大的差距，有一大部分只是沒有調參。' },
        { type: 'p', text: '微調也該有同樣的機會。把上一個探索器的微調學習率換成 0.5，答對 152 段，漏報 0、誤報 8，總代價 8。換 16 個起點，微調的代價在 7 到 14 之間，調過的從零開始在 7 到 18 之間，兩個範圍重疊。結論只能寫：微調略好，差距不大。' },
        { type: 'callout', tone: 'note', title: '損失與代價不一定同一個方向', text: 'λ ＝ 0 時，第 11 輪的驗證損失最低，當時答對 138 段；練到最後損失變大，答對的反而是 145 段。損失在乎有多少把握，代價只在乎有沒有猜對。曲線用來了解發生了什麼事，最後要用關卡一定好的指標來選。' },
        { type: 'p', text: '到這裡一共比了 9 組設定，全部看同樣的 160 段驗證資料。從很多組裡挑分數最好的一組，那個分數有一部分是運氣，所以會偏高。驗證資料越少，運氣的成分越大。把 160 段分成 8 份，每份 20 段，各自從學習率 0.1 的四種做法裡選：只有 4 份單獨選到微調，2 份分不出微調和直接沿用，1 份選凍結，1 份選從零開始。選到凍結的那一份，它的代價是 0；可是在全部 160 段上，它是最貴的。' },
        { type: 'p', text: 'PyTorch 的專案走同樣的路：三種做法、各三組設定，用驗證資料的總代價選。舊馬達這次有 600 段：' },
        { type: 'example', id: 'dl25-e-choose' },
        { type: 'p', text: '這份資料選到的是凍結骨幹、學習率 0.01，和上面不同。骨幹已經聽得出敲擊，20 段只夠重練最後一層。加不加 0.1 的權重衰減，代價相同或差不多，所以後面用比較簡單的：不加。這裡的種子 3 也是挑過的，差距比較大，在不同的電腦上才會選到同一個答案。把 3 換成別的數字，選到的做法可能會變。' },
      ],
    },
    {
      id: 'dl25-test', title: '關卡五：測試集只開一次',
      blocks: [
        { type: 'p', text: '做法、學習率都寫進紀錄了：全部微調，學習率 0.5。現在打開測試的 160 段，其中 43 段異常：' },
        { type: 'table', head: ['測試 160 段', '答對', '漏報', '誤報', '總代價'], rows: [
          ['選到的模型', '151', '0', '9', '9'],
          ['每段都通知', '43', '0', '117', '117'],
          ['每段都不通知', '117', '43', '0', '215'],
        ] },
        { type: 'p', text: '驗證是 8 分，測試是 9 分，很接近。報告要寫 9，因為 8 是挑出來的。這次沒有差很多，是因為只比了 9 組，驗證又有 160 段。' },
        { type: 'p', text: '接著看錯在哪裡。依震動的大小把測試資料分成三組，每組只看正常的段，因為這次的錯全是誤報：' },
        { type: 'table', head: ['震動的大小', '正常的段', '誤報'], rows: [
          ['比平常小（低於 −0.67 級）', '63', '2'], ['和平常差不多', '29', '4'], ['比平常大（高於 0.67 級）', '25', '3'],
        ] },
        { type: 'p', text: '和平常差不多、比平常大的兩組，誤報的比例比較高，而它們正是異常最常出現的地方。9 段裡有 8 段離真正的分界不到 0.3 級，也就是本來就難分。每組只錯幾段，這只能當作線索，不能當作結論。' },
        { type: 'callout', tone: 'warning', title: '不要回頭改', text: '寫這一課時，我們把調過的「從零開始」也拿去考了一次，總代價同樣是 9。真正的專案不要這樣做：一旦看過兩個成績再選，測試集就變成另一份驗證資料。這裡說出來，是要讓你知道，驗證時的 8 比 12，並不保證真的比較好。' },
        { type: 'p', text: 'PyTorch 的專案照選到的設定重練，再打開測試集。它知道每次敲擊有多重，所以可以依輕重分組：' },
        { type: 'example', id: 'dl25-e-test' },
        { type: 'p', text: '漏掉的大多是輕的敲擊；最後一層換幾個起點，這一點都不變。這樣的發現可以告訴站長兩件事：這個模型聽不到剛開始的小毛病，例行檢查不能取消；下一次補標註，應該多找輕的敲擊。' },
      ],
    },
    {
      id: 'dl25-ship', title: '關卡六：匯出，並寫模型卡',
      blocks: [
        { type: 'p', text: '公司一共有 2,400 個感測器，每個每分鐘送來一段，平均 25 ms 一段。機器算一批固定要 20 ms，每段再加 2 ms，這些時間是設定的。關卡一說好要在 100 ms 之內回答，看看一批最多幾段才夠：' },
        { type: 'example', id: 'dl25-x-queue' },
        { type: 'table', head: ['設定', 'p50', 'p95', '100 ms 之內？'], rows: [
          ['一次 1 段', '76.5 ms', '212.2 ms', '不行'],
          ['最多 4 段，不等', '31.6 ms', '45 ms', '可以'],
          ['最多 4 段，最多等 50 ms', '55.1 ms', '76 ms', '可以，但白等了'],
        ] },
        { type: 'p', text: '換 16 個種子，一次 1 段的 p95 每一次都超過 100 ms，最多 4 段、不等的每一次都在 47 ms 以內。選後者。' },
        { type: 'p', text: '最後把整個專題寫成一個函式，匯出模型、比對答案，再產生模型卡。模型卡就是使用說明：能做什麼、不能做什麼、怎麼練的、考得怎樣。執行兩次，兩張卡要完全相同：' },
        { type: 'example', id: 'dl25-e-ship' },
        { type: 'p', text: '頁面上那個模型的卡可以這樣寫：' },
        { type: 'table', head: ['項目', '內容'], rows: [
          ['用途', '看 6 分鐘的震動，提早一分鐘通知維修站。不能代替例行檢查，也不能用來決定要不要載客'],
          ['資料', '舊馬達 200 段、新馬達 20 段；新馬達的紀錄只有三個星期'],
          ['做法', '舊馬達練出的網路，用學習率 0.5 全部微調。比過 9 組設定，依「漏報 5、誤報 1」選'],
          ['結果', '測試 160 段：漏報 0、誤報 9，總代價 9；每段都通知是 117'],
          ['有多不確定', '測試只有 43 段異常，多漏一段，代價就從 9 變成 14'],
          ['限制', '沒有冬天和強風的紀錄；靠近分界的段容易誤報；換馬達要重練'],
          ['速度', '最多 4 段一批、不等待，p95 是 45 ms（設定的時間，上線前要實際量）'],
          ['重做', '種子、套件版本、資料的日期與切分方式，以及一個指令'],
          ['上線之後', '每週看通知幾次、漏掉幾次；負責人：維修站長'],
        ] },
        { type: 'callout', tone: 'warning', title: '沒有通知的段，誰來檢查？', text: '模型說異常，技師才去看，所以誤報很快就知道。漏報卻不會有人發現，除非出事。每天隨機抽幾段「正常」的來聽，才知道漏掉多少，也才有新的標註可以重練。' },
        { type: 'p', text: '從及格線到模型卡，一個專題就走完了。下次換成你自己的資料，先從關卡一的那張表開始寫。' },
      ],
    },
  ],
  examples: [
    { id: 'dl25-e-split', title: '切段，並檢查兩邊有沒有重疊', description: '用分鐘的編號代替震動，比較打散、照時間、照時間再留空，各有幾分鐘同時出現在兩邊。', code: { Python: code`import torch

SIZE, STRIDE = 6, 2                                      # 一段 6 分鐘，每 2 分鐘切一段
minutes = torch.arange(120)                              # 用第幾分鐘代表那一分鐘的震動
pieces = minutes.unfold(0, SIZE, STRIDE)                 # 每列一段
starts = pieces[:, 0]
print("segments:", tuple(pieces.shape))


def shared(learn, check):
    """兩邊都出現過的分鐘有幾個。"""
    return len(set(learn.flatten().tolist()) & set(check.flatten().tolist()))


torch.manual_seed(0)
order = torch.randperm(len(pieces))
cut = len(pieces) * 3 // 4
print("shuffled first | shared minutes > 0:", shared(pieces[order[:cut]], pieces[order[cut:]]) > 0)

learn, check = pieces[:cut], pieces[cut:]
print("by time        | shared minutes:", shared(learn, check))

ends = learn[-1, -1]                                     # 學習的最後一分鐘
check = pieces[starts > ends]                            # 碰到它的段，兩邊都不用
print("by time, gap   | shared minutes:", shared(learn, check))
print("learn", len(learn), "check", len(check), "unused", len(pieces) - len(learn) - len(check))` }, output: 'segments: (58, 6)\nshuffled first | shared minutes > 0: True\nby time        | shared minutes: 4\nby time, gap   | shared minutes: 0\nlearn 43 check 13 unused 2' },
    { id: 'dl25-e-tiny', title: '8 段練不練得起來', description: '同一個網路，一次寫對，一次多做了 sigmoid，看損失能不能降到 0.01 以下。', code: { Python: code`import numpy as np
import torch
from torch import nn

torch.set_num_threads(1)


def segments(count, rng, hum=0.4, gain=1.0):
    """count 段震動，每段 32 格，其中三成接下來出了異常。"""
    load = rng.uniform(0.5, 2, (count, 1))               # 載客越多，晃得越大
    x = load * np.sin(hum * np.arange(32) + rng.uniform(0, 6.3, (count, 1)))
    x += rng.normal(0, 0.3, x.shape)
    trouble = rng.permutation(count) < 0.3 * count
    knock = rng.uniform(0.6, 2, count)                   # 敲得多重
    for i in np.flatnonzero(trouble):
        at = rng.integers(2, 26)
        x[i, at:at + 4] += knock[i] * np.array([1, -1, 1, -1])
    return (torch.tensor(x[:, None] * gain, dtype=torch.float32),
            torch.tensor(trouble, dtype=torch.float32), knock)


class Listener(nn.Module):
    def __init__(self):
        super().__init__()
        self.backbone = nn.Sequential(
            nn.Conv1d(1, 8, 5), nn.ReLU(), nn.Conv1d(8, 8, 5), nn.ReLU())
        self.head = nn.Linear(8, 1)

    def forward(self, x):
        return self.head(self.backbone(x).amax(2))[:, 0]  # 每個特徵只留最大的一格


def learn_few(wrong, steps=400):
    """只拿 8 段，一半異常，反覆練。wrong：把機率當成分數交給損失函數。"""
    x, y, _ = segments(40, np.random.default_rng(0))
    few = torch.cat([y.nonzero()[:4, 0], (1 - y).nonzero()[:4, 0]])
    x, y = x[few], y[few]
    torch.manual_seed(0)
    model = Listener()
    optimizer = torch.optim.Adam(model.parameters(), lr=0.01)
    for _ in range(steps):
        score = torch.sigmoid(model(x)) if wrong else model(x)
        loss = nn.functional.binary_cross_entropy_with_logits(score, y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
    return loss.item()


for name, wrong in (("right", False), ("sigmoid twice", True)):
    print(f"{name:13} | loss below 0.01: {learn_few(wrong) < 0.01}")

# 兩次 sigmoid 的下限：異常最多算成 1，正常最少算成 0
best = nn.functional.binary_cross_entropy_with_logits(
    torch.tensor([1.0, 0.0]), torch.tensor([1.0, 0.0]))
print(f"sigmoid twice cannot go below {best.item():.2f}")` }, output: 'right         | loss below 0.01: True\nsigmoid twice | loss below 0.01: False\nsigmoid twice cannot go below 0.50' },
    { id: 'dl25-e-choose', title: '九組設定，用驗證的代價選', description: '先用舊馬達練骨幹，再用新馬達的 20 段比較從零開始、凍結與微調。只印不會因電腦而改變的結論。', code: { Python: code`import numpy as np
import torch
from torch import nn

torch.set_num_threads(1)
MISS, FALSE = 5, 1                                       # 漏報與誤報的代價


def segments(count, rng, hum=0.4, gain=1.0):
    """count 段震動，每段 32 格，其中三成接下來出了異常。"""
    load = rng.uniform(0.5, 2, (count, 1))               # 載客越多，晃得越大
    x = load * np.sin(hum * np.arange(32) + rng.uniform(0, 6.3, (count, 1)))
    x += rng.normal(0, 0.3, x.shape)
    trouble = rng.permutation(count) < 0.3 * count
    knock = rng.uniform(0.6, 2, count)                   # 敲得多重
    for i in np.flatnonzero(trouble):
        at = rng.integers(2, 26)
        x[i, at:at + 4] += knock[i] * np.array([1, -1, 1, -1])
    return (torch.tensor(x[:, None] * gain, dtype=torch.float32),
            torch.tensor(trouble, dtype=torch.float32), knock)


class Listener(nn.Module):
    def __init__(self):
        super().__init__()
        self.backbone = nn.Sequential(
            nn.Conv1d(1, 8, 5), nn.ReLU(), nn.Conv1d(8, 8, 5), nn.ReLU())
        self.head = nn.Linear(8, 1)

    def forward(self, x):
        return self.head(self.backbone(x).amax(2))[:, 0]  # 每個特徵只留最大的一格


def fit(model, learns, x, y, steps, rate, decay, rng):
    optimizer = torch.optim.AdamW(learns, lr=rate, weight_decay=decay)
    for _ in range(steps):
        rows = torch.tensor(rng.permutation(len(x))[:32])
        loss = nn.functional.binary_cross_entropy_with_logits(model(x[rows]), y[rows])
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()


def mistakes(model, x, y):
    """漏報幾段、誤報幾段。"""
    with torch.inference_mode():
        says = model(x) > 0
    return int((~says & (y == 1)).sum()), int((says & (y == 0)).sum())


rng = np.random.default_rng(3)
new = dict(hum=0.6, gain=0.8)                            # 新馬達轉得快，感測器裝得鬆
old_x, old_y, _ = segments(600, rng)
learn_x, learn_y, _ = segments(20, rng, **new)
check_x, check_y, _ = segments(160, rng, **new)          # 驗證：只用來選

torch.manual_seed(3)
before = Listener()
fit(before, before.parameters(), old_x, old_y, 300, 0.01, 0, rng)

tried = {}
for way in ("scratch", "frozen", "tune"):
    for rate, decay in ((0.003, 0), (0.01, 0), (0.01, 0.1)):
        torch.manual_seed(100)  # 每一組設定都從同樣的起點開始
        model = Listener()
        if way != "scratch":
            model.backbone.load_state_dict(before.backbone.state_dict())
        learns = model.head.parameters() if way == "frozen" else model.parameters()
        fit(model, learns, learn_x, learn_y, 200, rate, decay, rng)
        missed, wasted = mistakes(model, check_x, check_y)
        tried[way, rate, decay] = MISS * missed + FALSE * wasted

never, always = MISS * int(check_y.sum()), FALSE * int((check_y == 0).sum())
print("never notify:", never, "| always notify:", always)
print("settings tried:", len(tried))
cheapest = {}
for (way, _, _), cost in tried.items():
    cheapest[way] = min(cost, cheapest.get(way, cost))
print("every way's best beats always notifying:", max(cheapest.values()) < always)
print("the old backbone helps:", min(cheapest["frozen"], cheapest["tune"]) < cheapest["scratch"])
way, rate, _ = min(tried, key=tried.get)
print(f"chosen: {way}, rate {rate}")` }, output: 'never notify: 240 | always notify: 112\nsettings tried: 9\nevery way\'s best beats always notifying: True\nthe old backbone helps: True\nchosen: frozen, rate 0.01' },
    { id: 'dl25-e-test', title: '打開測試集，再分組看漏報', description: '照選到的設定重練一次。1.2 以下算輕的敲擊。練的順序和最後一層的起點都與挑選時不同，網路不會完全一樣。', code: { Python: code`import numpy as np
import torch
from torch import nn

torch.set_num_threads(1)
MISS, FALSE = 5, 1


def segments(count, rng, hum=0.4, gain=1.0):
    """count 段震動，每段 32 格，其中三成接下來出了異常。"""
    load = rng.uniform(0.5, 2, (count, 1))               # 載客越多，晃得越大
    x = load * np.sin(hum * np.arange(32) + rng.uniform(0, 6.3, (count, 1)))
    x += rng.normal(0, 0.3, x.shape)
    trouble = rng.permutation(count) < 0.3 * count
    knock = rng.uniform(0.6, 2, count)                   # 敲得多重
    for i in np.flatnonzero(trouble):
        at = rng.integers(2, 26)
        x[i, at:at + 4] += knock[i] * np.array([1, -1, 1, -1])
    return (torch.tensor(x[:, None] * gain, dtype=torch.float32),
            torch.tensor(trouble, dtype=torch.float32), knock)


class Listener(nn.Module):
    def __init__(self):
        super().__init__()
        self.backbone = nn.Sequential(
            nn.Conv1d(1, 8, 5), nn.ReLU(), nn.Conv1d(8, 8, 5), nn.ReLU())
        self.head = nn.Linear(8, 1)

    def forward(self, x):
        return self.head(self.backbone(x).amax(2))[:, 0]  # 每個特徵只留最大的一格


def fit(model, learns, x, y, steps, rate, decay, rng):
    optimizer = torch.optim.AdamW(learns, lr=rate, weight_decay=decay)
    for _ in range(steps):
        rows = torch.tensor(rng.permutation(len(x))[:32])
        loss = nn.functional.binary_cross_entropy_with_logits(model(x[rows]), y[rows])
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()


rng = np.random.default_rng(3)
new = dict(hum=0.6, gain=0.8)
old_x, old_y, _ = segments(600, rng)
learn_x, learn_y, _ = segments(20, rng, **new)
segments(160, rng, **new)                                # 驗證：已經選完了
test_x, test_y, knock = segments(160, rng, **new)        # 測試：第一次打開

torch.manual_seed(3)
model = Listener()
fit(model, model.parameters(), old_x, old_y, 300, 0.01, 0, rng)
model.head = nn.Linear(8, 1)                             # 選到的：凍結骨幹，學習率 0.01
fit(model, model.head.parameters(), learn_x, learn_y, 200, 0.01, 0, rng)

with torch.inference_mode():
    says = (model(test_x) > 0).numpy()
trouble = test_y.numpy() == 1
missed, wasted = trouble & ~says, ~trouble & says
cost = MISS * missed.sum() + FALSE * wasted.sum()
print("test segments:", len(says), "| trouble:", trouble.sum())
print("cheaper than always notifying:", bool(cost < FALSE * (~trouble).sum()))

light = trouble & (knock < 1.2)                          # 異常的段，依敲得多重分兩組
heavy = trouble & (knock >= 1.2)
for name, group in (("light knocks", light), ("heavy knocks", heavy)):
    print(f"{name}: {group.sum()} segments")
print("light knocks are missed more often:",
      bool(missed[light].mean() > missed[heavy].mean()))
print("at least 3 of 4 misses are light:", bool(missed[light].sum() >= 3 * missed[heavy].sum()))` }, output: 'test segments: 160 | trouble: 48\ncheaper than always notifying: True\nlight knocks: 19 segments\nheavy knocks: 29 segments\nlight knocks are missed more often: True\nat least 3 of 4 misses are light: True' },
    { id: 'dl25-e-ship', title: '匯出、比對，產生模型卡', description: '整個專題在一個函式裡，所以可以重做一次，確認得到同樣的卡。把 card 整個印出來，可以看到漏報與誤報幾段。', code: { Python: code`import io

import numpy as np
import torch
from torch import nn

torch.set_num_threads(1)
SEED, MISS, FALSE = 3, 5, 1


def segments(count, rng, hum=0.4, gain=1.0):
    """count 段震動，每段 32 格，其中三成接下來出了異常。"""
    load = rng.uniform(0.5, 2, (count, 1))               # 載客越多，晃得越大
    x = load * np.sin(hum * np.arange(32) + rng.uniform(0, 6.3, (count, 1)))
    x += rng.normal(0, 0.3, x.shape)
    trouble = rng.permutation(count) < 0.3 * count
    knock = rng.uniform(0.6, 2, count)                   # 敲得多重
    for i in np.flatnonzero(trouble):
        at = rng.integers(2, 26)
        x[i, at:at + 4] += knock[i] * np.array([1, -1, 1, -1])
    return (torch.tensor(x[:, None] * gain, dtype=torch.float32),
            torch.tensor(trouble, dtype=torch.float32), knock)


class Listener(nn.Module):
    def __init__(self):
        super().__init__()
        self.backbone = nn.Sequential(
            nn.Conv1d(1, 8, 5), nn.ReLU(), nn.Conv1d(8, 8, 5), nn.ReLU())
        self.head = nn.Linear(8, 1)

    def forward(self, x):
        return self.head(self.backbone(x).amax(2))[:, 0]  # 每個特徵只留最大的一格


def fit(model, learns, x, y, steps, rate, decay, rng):
    optimizer = torch.optim.AdamW(learns, lr=rate, weight_decay=decay)
    for _ in range(steps):
        rows = torch.tensor(rng.permutation(len(x))[:32])
        loss = nn.functional.binary_cross_entropy_with_logits(model(x[rows]), y[rows])
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()


def project():
    """從頭做到尾，回傳模型、測試用的段，和模型卡。"""
    rng = np.random.default_rng(SEED)
    new = dict(hum=0.6, gain=0.8)
    old_x, old_y, _ = segments(600, rng)
    learn_x, learn_y, _ = segments(20, rng, **new)
    segments(160, rng, **new)
    test_x, test_y, _ = segments(160, rng, **new)
    torch.manual_seed(SEED)
    model = Listener()
    fit(model, model.parameters(), old_x, old_y, 300, 0.01, 0, rng)
    model.head = nn.Linear(8, 1)
    fit(model, model.head.parameters(), learn_x, learn_y, 200, 0.01, 0, rng)
    model.eval()
    with torch.inference_mode():
        says = model(test_x) > 0
    card = {
        "use": "看 32 格震動，猜接下來會不會異常；不能代替例行檢查",
        "learned from": f"舊馬達 {len(old_x)} 段，新馬達 {len(learn_x)} 段",
        "tested on": len(test_x),
        "missed": int((~says & (test_y == 1)).sum()),
        "false alarms": int((says & (test_y == 0)).sum()),
        "limit": "敲得輕的異常比較容易漏掉；沒有冬天的紀錄",
        "seed": SEED, "torch": torch.__version__.split("+")[0]}
    return model, test_x, card


model, test_x, card = project()
size = torch.export.Dim("segments")
program = torch.export.export(model, (test_x[:4],), dynamic_shapes={"x": {0: size}})
file = io.BytesIO()
torch.export.save(program, file)
file.seek(0)
loaded = torch.export.load(file).module()
with torch.inference_mode():
    same = all(torch.allclose(loaded(test_x[:n]), model(test_x[:n]), atol=1e-5)
               for n in (1, 7, 160))
print("the file answers the same:", same)

for name in ("use", "learned from", "tested on", "limit", "seed"):
    print(f"{name}: {card[name]}")
cost = MISS * card["missed"] + FALSE * card["false alarms"]
print("cheaper than always notifying:", cost < FALSE * 112)
print("the same card again:", project()[2] == card)` }, output: 'the file answers the same: True\nuse: 看 32 格震動，猜接下來會不會異常；不能代替例行檢查\nlearned from: 舊馬達 600 段，新馬達 20 段\ntested on: 160\nlimit: 敲得輕的異常比較容易漏掉；沒有冬天的紀錄\nseed: 3\ncheaper than always notifying: True\nthe same card again: True' },
  ],
  exercises: [
    {
      id: 'dl25-x-split', title: '留空的照時間切分',
      statement: '把一條紀錄切成重疊的段，再照時間分成學習和驗證，兩邊不能有同一分鐘。碰到切點的段，兩邊都不用。另外算出：如果不留空，把學習以外的段全部拿去驗證，會有幾分鐘同時出現在兩邊。',
      inputFormat: '一行四個整數：每段幾分鐘、每次移幾分鐘、紀錄共幾分鐘、切點。分鐘從 0 數起，切點那一分鐘屬於驗證。',
      outputFormat: '第一行 `learn a, check b, unused c`。第二行 `without the gap n minutes would be shared`。學習或驗證一段都沒有時，只印 `not enough on both sides`。',
      constraints: ['學習的段，最後一分鐘要在切點之前', '驗證的段，第一分鐘要在切點或之後'],
      samples: [
        { kind: 'normal', input: '6 2 30 20\n', output: 'learn 8, check 3, unused 2\nwithout the gap 4 minutes would be shared', note: '會洩漏的例子：不留空的話，有 4 分鐘兩邊都看過' },
      ],
      tests: [
        { kind: 'normal', input: '4 1 12 8\n', output: 'learn 5, check 1, unused 3\nwithout the gap 3 minutes would be shared', note: '每次只移 1 分鐘，要丟掉 3 段' },
        { kind: 'edge', input: '5 5 30 20\n', output: 'learn 4, check 2, unused 0\nwithout the gap 0 minutes would be shared', note: '段和段不重疊，切點也剛好對齊' },
        { kind: 'error', input: '8 2 12 6\n', output: 'not enough on both sides', note: '沒有一段能完全放在切點之前' },
      ],
      hints: [
        '`torch.arange(total).unfold(0, size, stride)` 的每一列，就是一段包含的分鐘。',
        '每列的第一個與最後一個數字，就能決定它屬於哪一邊。',
      ],
      solution: { Python: code`import sys
import torch

size, stride, total, cut = (int(n) for n in sys.stdin.read().split())
pieces = torch.arange(total).unfold(0, size, stride)     # 每列是一段，內容是第幾分鐘
first, last = pieces[:, 0], pieces[:, -1]

learn = pieces[last < cut]                               # 整段都在切點之前
check = pieces[first >= cut]                             # 整段都在切點之後
rest = pieces[last >= cut]                               # 不留空的話，其他的全部拿去驗證
shared = set(learn.flatten().tolist()) & set(rest.flatten().tolist())

if len(learn) == 0 or len(check) == 0:
    print("not enough on both sides")
else:
    print(f"learn {len(learn)}, check {len(check)}, unused {len(pieces) - len(learn) - len(check)}")
    print(f"without the gap {len(shared)} minutes would be shared")` },
      judge: 'none',
    },
    {
      id: 'dl25-x-groups', title: '分組算漏報、誤報與代價',
      statement: '給你每一段屬於哪一組、真正的答案與模型的答案，分組算出漏報、誤報和總代價，再找出平均每段代價最高的一組。',
      inputFormat: '第一行兩個整數：漏報一段的代價、誤報一段的代價。之後每行一段：組名、真正的答案、模型的答案，1 是異常，0 是正常。',
      outputFormat: '每組一行，照第一次出現的順序：`組名: missed a of b, false c of d, cost e`，b 是這組異常的段數，d 是正常的段數。最後一行 `look first at: 組名`，平均相同時取先出現的。答案不是 0 或 1 時，只印 `a mark is 0 or 1`。',
      constraints: ['一組可能全部正常，或全部異常', '比較各組時，用總代價除以這組的段數'],
      samples: [
        { kind: 'normal', input: '5 1\nlight 1 0\nlight 1 1\nlight 0 0\nheavy 1 1\nheavy 0 1\nheavy 0 0\n', output: 'light: missed 1 of 2, false 0 of 1, cost 5\nheavy: missed 0 of 1, false 1 of 2, cost 1\nlook first at: light', note: '兩組各錯一段，代價卻差 5 倍' },
      ],
      tests: [
        { kind: 'normal', input: '1 1\nfull 0 1\nfull 0 0\nempty 1 0\n', output: 'full: missed 0 of 0, false 1 of 2, cost 1\nempty: missed 1 of 1, false 0 of 0, cost 1\nlook first at: empty', note: '代價相同，但 empty 只有一段' },
        { kind: 'edge', input: '5 1\ncalm 0 0\ncalm 0 0\n', output: 'calm: missed 0 of 0, false 0 of 2, cost 0\nlook first at: calm', note: '只有一組，全部正常，也全部答對' },
        { kind: 'error', input: '5 1\nlight 1 2\n', output: 'a mark is 0 or 1', note: '出現 2，不是合法的答案' },
      ],
      hints: [
        '漏報是「真正 1、模型 0」，誤報是「真正 0、模型 1」，可以用 `&` 接起布林 tensor。',
        '`dict.fromkeys(...)` 會去掉重複的組名，並保留順序。',
      ],
      solution: { Python: code`import sys
import torch

lines = sys.stdin.read().strip().split("\n")
miss, false = (int(n) for n in lines[0].split())
rows = [line.split() for line in lines[1:]]
names = list(dict.fromkeys(name for name, _, _ in rows))  # 照第一次出現的順序
marks = torch.tensor([[int(truth), int(says)] for _, truth, says in rows])

if ((marks != 0) & (marks != 1)).any():
    print("a mark is 0 or 1")
else:
    truth, says = marks[:, 0], marks[:, 1]
    each = {}
    for name in names:
        here = torch.tensor([row[0] == name for row in rows])
        missed = int((here & (truth == 1) & (says == 0)).sum())
        wasted = int((here & (truth == 0) & (says == 1)).sum())
        cost, count = miss * missed + false * wasted, int(here.sum())
        each[name] = cost / count
        print(f"{name}: missed {missed} of {int((here & (truth == 1)).sum())}, "
              f"false {wasted} of {int((here & (truth == 0)).sum())}, cost {cost}")
    print("look first at:", max(names, key=each.get))` },
      judge: 'none',
    },
    {
      id: 'dl25-x-gate', title: '放行檢查',
      statement: '交出模型之前的最後一關。檢查模型卡有沒有缺項目、代價有沒有贏過及格線，以及匯出的檔案和原本的模型答案是否相同。全部通過才放行。',
      inputFormat: '兩段，中間空一行。第一段是模型卡，每行一項：名稱、空格、內容。第二段兩行，是原本的模型和匯出的檔案對同樣輸入的分數。',
      outputFormat: '有問題時，照下面的順序，一個問題一行：`missing: 缺的名稱`（用空格隔開）、`no better than the baseline`、`the exported file answers differently`。沒有問題就印 `release`。',
      constraints: ['必要的項目依序是 use、limit、seed、cost、baseline', '代價等於及格線，也算沒有贏；兩項缺了任何一項，就不做這個比較', '分數的差小於 0.0001 才算相同，分數再大也一樣；不會出現剛好相差 0.0001 的輸入', '個數不同就是不同'],
      samples: [
        { kind: 'normal', input: 'use warn the station\nlimit no winter data\nseed 3\ncost 20\nbaseline 112\n\n1.5 -0.2\n1.5 -0.20001\n', output: 'release', note: '全部通過' },
      ],
      tests: [
        { kind: 'normal', input: 'use warn the station\nseed 3\ncost 130\nbaseline 112\n\n1.5 -0.2\n1.5 0.3\n', output: 'missing: limit\nno better than the baseline\nthe exported file answers differently', note: '三個問題都有' },
        { kind: 'normal', input: 'use warn\nlimit none\nseed 1\ncost 20\nbaseline 112\n\n1000 -0.2\n1000.005 -0.2\n', output: 'the exported file answers differently', note: '分數很大，只差 0.005，也算不同' },
        { kind: 'edge', input: 'use warn\nlimit none\nseed 1\ncost 112\nbaseline 112\n\n1 2\n1 2\n', output: 'no better than the baseline', note: '剛好等於及格線，不算贏' },
        { kind: 'error', input: 'use warn\nlimit none\nseed 1\n\n1 2 3\n1 2\n', output: 'missing: cost baseline\nthe exported file answers differently', note: '沒有寫代價，匯出的檔案也少回答一筆' },
      ],
      hints: [
        '`line.split(maxsplit=1)` 只切第一個空格，內容裡的空格會留著。',
        '先比形狀，再用 `torch.allclose(..., rtol=0, atol=1e-4)` 比數字。`rtol` 不設成 0 的話，分數越大，容許的差也越大。用 `float64` 讀數字，才分得出這麼小的差。',
      ],
      solution: { Python: code`import sys
import torch

NEEDED = ["use", "limit", "seed", "cost", "baseline"]
card, answers = (part.strip().split("\n") for part in sys.stdin.read().split("\n\n"))
card = dict(line.split(maxsplit=1) for line in card)
before, after = (torch.tensor([float(v) for v in line.split()], dtype=torch.float64)
                 for line in answers)

problems = []
missing = [name for name in NEEDED if name not in card]
if missing:
    problems.append("missing: " + " ".join(missing))
if "cost" in card and "baseline" in card and float(card["cost"]) >= float(card["baseline"]):
    problems.append("no better than the baseline")
if before.shape != after.shape or not torch.allclose(before, after, rtol=0, atol=1e-4):
    problems.append("the exported file answers differently")
print("\n".join(problems) if problems else "release")` },
      judge: 'none',
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '纜車馬達的提早通知：六個關卡',
    stages: [
      { title: '定義問題', concepts: ['DL09', 'DL19'], goal: '寫下要猜什麼、猜錯的代價，並算出不用模型要付多少。', detail: '漏報 5 分、誤報 1 分。每段都不通知 220，每段都通知 116，模型要低於 116。' },
      { title: '切段', concepts: ['DL20', 'DL21'], goal: '照時間切分，邊界留空，用程式確認兩邊沒有同一分鐘。', detail: '隨機抽的 14 筆驗證，答案全部看過。再空 6 分鐘，輸入與答案都不重疊。' },
      { title: '先學會幾段', concepts: ['DL15', 'DL22'], goal: '只練 8 段，損失要接近 0，證明程式沒有寫錯。', detail: '多做一次 sigmoid，損失就不會低於 0.50，而且不會報錯。' },
      { title: '比較與調參', concepts: ['DL11', 'DL12', 'DL19'], goal: '四種做法都調過，用驗證資料的總代價選。', detail: '微調 8、調過的從零開始 12。調參之前是 11 比 29，差距大部分來自設定。' },
      { title: '測試與錯誤分析', concepts: ['DL22', 'DL23'], goal: '測試集只開一次，再把錯誤分組，找出模型的弱點。', detail: '總代價 9，每段都通知是 117。看過成績之後不再改設定。' },
      { title: '匯出與模型卡', concepts: ['DL21', 'DL24'], goal: '匯出並比對答案，確認延遲，寫出別人看得懂、做得出來的模型卡。', detail: '一批最多 4 段、不等待，p95 是 45 ms。卡上要有用途、限制、結果與重做的方法。' },
    ],
  },
  quiz: [
    {
      id: 'dl25-q-cost', prompt: '兩個模型考同樣的 100 段。甲答對 92 段，漏報 6、誤報 2；乙答對 85 段，漏報 1、誤報 14。漏報算 5 分、誤報算 1 分，該選哪一個？',
      options: ['甲，答對比較多', '乙，總代價 19 比 32 低', '都可以，錯誤的種類不重要', '要看哪一個訓練比較久'],
      answer: 1, explanation: '甲是 6 × 5 ＋ 2 ＝ 32，乙是 1 × 5 ＋ 14 ＝ 19。答對的段數把兩種錯誤當成一樣嚴重。',
    },
    {
      id: 'dl25-q-tiny', prompt: '只用 8 段反覆練 400 步，損失停在 0.5 不再下降。最該先做什麼？',
      options: ['請技師多標一些資料', '加大權重衰減', '換成更大的骨幹', '檢查程式，例如損失函數和標註有沒有接對'],
      answer: 3, explanation: '8 段連背都背得起來。背不起來，問題多半在程式，多標資料也不會好。',
    },
    {
      id: 'dl25-q-fair', prompt: '微調試了 20 組設定，從零開始只用預設值，結果微調比較好。報告應該怎麼寫？',
      options: ['兩邊試的次數不同，要讓從零開始也調過再比', '微調比從零開始好', '從零開始沒有用', '再多試 20 組微調，差距會更清楚'],
      answer: 0, explanation: '這一課裡，從零開始調過權重衰減與學習率之後，代價從 29 降到 12。沒有調過的對手，贏了也說明不了什麼。',
    },
    {
      id: 'dl25-q-curve', prompt: '訓練損失一直下降，驗證損失從第 11 輪開始上升。下面哪一個做法最合理？',
      options: ['學習率一定太小，調大十倍', '繼續練，驗證損失總會回來', '試試權重衰減或提早停止，再看驗證資料的結果', '把驗證資料加進訓練，驗證損失就會下降'],
      answer: 2, explanation: '這是過擬合。把驗證資料加進訓練，驗證損失當然會變小，但它就不再是沒看過的資料了。',
    },
    {
      id: 'dl25-q-best', prompt: '從 50 組設定裡選出驗證代價最低的一組，代價是 6。上線之後，代價最可能怎樣？',
      options: ['剛好是 6', '比 6 低，因為已經選了最好的', '和驗證的結果完全無關', '比 6 高一些，因為被選中的分數有一部分是運氣'],
      answer: 3, explanation: '試得越多、驗證資料越少，最好的分數就越偏樂觀。所以要留一份測試集，只看一次。',
    },
    {
      id: 'dl25-q-gap', prompt: '每段 6 分鐘，每次移 1 分鐘。照時間切分之後，為什麼還要在邊界留空？',
      options: ['為了讓驗證資料比較多', '邊界兩側的段有好幾分鐘相同，幾乎是同一題', '因為 PyTorch 規定要留空', '讓訓練快一點'],
      answer: 1, explanation: '相鄰的兩段只差 1 分鐘。一段在學習、一段在驗證，考的就不是沒聽過的聲音。',
    },
    {
      id: 'dl25-q-card', prompt: '模型卡的「限制」一欄，哪一句對使用的人最有幫助？',
      options: ['沒有冬天的紀錄；輕的敲擊容易漏掉，例行檢查要照做', '本模型可能有誤差', '使用了兩層一維卷積', '測試成績非常好'],
      answer: 0, explanation: '它說出在什麼情況下不能相信，以及該怎麼做。「可能有誤差」每個模型都適用，等於沒說。',
    },
  ],
  ml: {
    datasets: [OLD, NEW],
    explorers: [
      {
        type: 'window', id: 'dl25-x-cut', title: '一個小時的震動，怎麼切、怎麼分', views: ['split', 'cut'], series: { label: '震動', unit: '級', step: '分鐘', values: hour },
        description: '示意資料。先看隨機抽，再換成照時間，最後再空 6 分鐘，比較有幾筆驗證用到了訓練時的分鐘。',
        sizes: [6], aheads: [1], strides: [1, 2], split: { share: 0.25, seed: 1, gaps: [0, 6] },
      },
      {
        type: 'transfer', id: 'dl25-x-ways', title: '20 段新資料，四種做法', views: ['ways', 'table'], dataset: OLD.id, ...rowsOf,
        description: '先用舊馬達的 200 段練骨幹，再用新馬達的 20 段學，拿另外 160 段驗證。之後把微調的學習率換成 0.5。',
        tasks: [{ label: '新馬達', data: NEW }], held: HELD, sizes: [20], tuneRates: [0.1, 0.5], spec,
      },
      {
        type: 'training', id: 'dl25-x-curves', title: '從零開始，加多少權重衰減', views: ['train', 'table'], dataset: NEW.id, ...rowsOf, held: HELD,
        description: '只用新馬達的 20 段，練 600 輪。換 λ，看驗證損失從哪裡開始上升。',
        choices: { hidden: [[8, 8]], activations: ['tanh'], inits: ['xavier'], rates: [0.5], batches: [20], decays: [0, 0.003, 0.01, 0.1], epochs: 600, seed: 1 },
      },
      {
        type: 'serving', id: 'dl25-x-queue', title: '一批最多幾段，才趕得上 100 ms', views: ['queue'],
        description: '換一批最多幾段，以及第一段最多等多久，看 p95 有沒有超過 100 ms。',
        costs: [{ label: '公司的機器', fixed: 20, each: 2 }], everies: [25, 50], mosts: [1, 4, 16], waits: [0, 50], count: 400, seed: 1, unit: '段',
      },
    ],
    exercises: [
      {
        id: 'dl25-m-split', kind: 'table', title: '練習一：換一種切法，少掉幾筆？',
        statement: '用「一個小時的震動」的探索器，看 6 分鐘、每次移 1 分鐘、預設的種子，填入四個數字。',
        blanks: [
          { id: 'leaked', label: '隨機抽：驗證的答案，訓練時看過的有幾筆', query: split({ way: 'random', share: 0.25, seed: 1 }, 'leaked'), answer: 14 },
          { id: 'past', label: '照時間、不留空：輸入用到訓練的分鐘有幾筆', query: split(byTime(0), 'past'), answer: 6 },
          { id: 'held', label: '照時間、再空 6 分鐘：驗證剩幾筆', query: split(byTime(6), 'held'), answer: 9 },
          { id: 'unused', label: '照時間、再空 6 分鐘：兩邊都不用的有幾筆', query: split(byTime(6), 'unused'), answer: 6 },
        ],
        hints: ['先選切分的方式，再選要不要再空 6 分鐘。', '兩邊都不用的筆數，就是留空的代價。'],
        explanation: '隨機抽的每一筆驗證都看過答案。照時間切，答案沒看過，但有 6 筆的輸入跨過邊界。留空之後這 6 筆不用，驗證從 15 筆變成 9 筆，兩邊就完全分開了。',
        mistakes: [
          { answer: { leaked: '14', past: '6', held: '15', unused: '6' }, why: '15 是還沒留空時的筆數。留空之後少了 6 筆。' },
          { answer: { leaked: '14', past: '14', held: '9', unused: '6' }, why: '第二格還停在隨機抽的結果。要先換成照時間。' },
        ],
      },
      {
        id: 'dl25-m-curves', kind: 'table', title: '練習二：從曲線讀出過擬合',
        statement: '用「從零開始，加多少權重衰減」的探索器，練完 600 輪再讀。前兩格用 λ ＝ 0。（損失誤差 0.001 以內都算對。）',
        blanks: [
          { id: 'best', label: 'λ ＝ 0：驗證損失最低的是第幾輪', query: fresh(0, 'held-best'), answer: 11 },
          { id: 'end', label: 'λ ＝ 0：最後的驗證損失', query: fresh(0, 'held-loss'), answer: 0.444, tolerance: 0.001 },
          { id: 'some', label: 'λ ＝ 0.003：驗證答對幾段', query: fresh(0.003, 'held-right'), answer: 152 },
          { id: 'much', label: 'λ ＝ 0.1：驗證答對幾段', query: fresh(0.1, 'held-right'), answer: 132 },
        ],
        hints: ['驗證損失的最低點在曲線很前面的地方。', '換 λ 之後要重新訓練，數字才會更新。'],
        explanation: 'λ ＝ 0 在第 11 輪之後開始過擬合。0.003 讓驗證答對 152 段；0.1 太大，網路連訓練的 20 段都學不好，只對 132 段。λ 不是越大越好。',
        mistakes: [
          { answer: { best: '600', end: '0.444', some: '152', much: '132' }, why: '600 是最後一輪，也是訓練損失最低的地方。題目問的是驗證損失。' },
          { answer: { best: '11', end: '0.332', some: '152', much: '132' }, why: '0.332 是第 11 輪的最低點。題目問的是練完 600 輪之後。' },
        ],
      },
      {
        id: 'dl25-m-ways', kind: 'table', title: '練習三：把微調的學習率也調過',
        statement: '用「20 段新資料，四種做法」的探索器，微調的學習率選 0.5，其他不變，填入三個數字。',
        blanks: [
          { id: 'most', label: '一律猜多數：驗證答對幾段', query: moved('most', 'held-right'), answer: 116 },
          { id: 'tune', label: '全部微調：驗證答對幾段', query: moved('tune', 'held-right'), answer: 152 },
          { id: 'old', label: '全部微調之後：舊馬達的 200 段，還答對幾段', query: moved('tune', 'old-right'), answer: 175 },
        ],
        hints: ['換學習率之後要重新訓練。', '舊馬達答對幾段，在同一張表的另一欄。'],
        explanation: '學習率 0.5 讓新馬達從 149 段進步到 152 段。舊的網路對舊馬達 200 段全對，微調之後剩 175 段。舊馬達如果還在用，兩個模型都要留著。',
        mistakes: [
          { answer: { most: '116', tune: '149', old: '176' }, why: '這是學習率 0.1 的結果。先換成 0.5，再重新訓練。' },
          { answer: { most: '116', tune: '152', old: '200' }, why: '200 是微調之前的舊網路。題目問的是微調之後。' },
        ],
      },
      {
        id: 'dl25-m-choose', kind: 'classify', title: '練習四：依代價選設定',
        statement: '另一條纜車有 100 段驗證資料，30 段異常。漏報 5 分、誤報 1 分。每段都通知要 70 分，這是及格線。替五組設定分類。',
        categories: ['五組裡最便宜', '贏過及格線，但不是最便宜', '沒有贏過及格線'],
        items: [
          { id: 'dl25-c-a', text: '甲：答對 68 段，漏報 2、誤報 30', answer: 1, why: '2 × 5 ＋ 30 ＝ 40。' },
          { id: 'dl25-c-b', text: '乙：答對 88 段，漏報 9、誤報 3', answer: 1, why: '9 × 5 ＋ 3 ＝ 48。答對最多，卻不是最便宜。' },
          { id: 'dl25-c-c', text: '丙：答對 87 段，漏報 5、誤報 8', answer: 0, why: '5 × 5 ＋ 8 ＝ 33，五組裡最低。' },
          { id: 'dl25-c-d', text: '丁：答對 84 段，漏報 14、誤報 2', answer: 2, why: '14 × 5 ＋ 2 ＝ 72，比每段都通知還貴。' },
          { id: 'dl25-c-e', text: '戊：答對 55 段，漏報 0、誤報 45', answer: 1, why: '0 ＋ 45 ＝ 45。一段都沒漏，但白跑太多趟。' },
        ],
        hints: ['總代價 ＝ 漏報 × 5 ＋ 誤報 × 1。', '答對幾段不用管，它把兩種錯誤當成一樣嚴重。'],
        explanation: '五組的總代價是 40、48、33、72、45。答對最多的乙排第四，答對 84 段的丁還不如每段都通知。',
        mistakes: [
          { answer: { 'dl25-c-a': '1', 'dl25-c-b': '0', 'dl25-c-c': '1', 'dl25-c-d': '1', 'dl25-c-e': '2' }, why: '這是照答對幾段排的。要用漏報 × 5 ＋ 誤報來算。' },
          { answer: { 'dl25-c-a': '1', 'dl25-c-b': '1', 'dl25-c-c': '1', 'dl25-c-d': '2', 'dl25-c-e': '0' }, why: '戊沒有漏報，但 45 趟白跑也要算進去，比丙的 33 分貴。' },
        ],
      },
    ],
  },
};
