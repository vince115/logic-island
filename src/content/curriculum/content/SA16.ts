import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * SA16 測試策略. A program lesson (the unit tests and a coverage record in four languages, the conditional-branch
 * visualization) with case-analysis beside it (§14.1a, 1): test levels, equivalence classes, a decision table (CA2),
 * the branches a test takes, a coverage report and a risk ranking. CA5 (the engine computing coverage from the
 * visualization's own configuration) is not built, so the branch exercise is a matrix checked against its rules.
 *
 * The examples are the library's copying fee; the exercises are an online bookshop's, so no example shows an answer.
 * The program exercise's seven faults are in its starter code: there is no judge, so the learner runs it themself.
 */

// ---- the branch exercise: which branches each test takes ------------------------------------------------------------
const TAKEN = {
  'T1|A1': 'x', 'T1|B1': 'x', 'T1|C0': 'x', 'T2|A0': 'x', 'T2|B0': 'x', 'T2|C0': 'x',
  'T3|A0': 'x', 'T3|B1': 'x', 'T3|C0': 'x', 'T4|A1': 'x', 'T4|B0': 'x', 'T4|C0': 'x',
};
const TEST_IDS = ['T1', 'T2', 'T3', 'T4'], BRANCH_IDS = ['A1', 'A0', 'B1', 'B0', 'C1', 'C0'];
const CELLS = TEST_IDS.flatMap(t => BRANCH_IDS.map(b => `${t}|${b}`));
const without = (answer: Record<string, string>, ...keys: string[]) => Object.fromEntries(Object.entries(answer).filter(([k]) => !keys.includes(k)));

// ---- the decision-table exercise ------------------------------------------------------------------------------------
const PRICES = ['p80', 'p85', 'p90', 'p95', 'p100'];
/** One rule as a learner fills it: its three conditions and the one price it gives. */
const fill = (rule: string, member: string, coupon: string, big: string, price: string): Record<string, string> => ({
  [`${rule}.member`]: member, [`${rule}.coupon`]: coupon, [`${rule}.big`]: big,
  ...Object.fromEntries(PRICES.map(p => [`${rule}.${p}`, p === price ? 'yes' : 'no'])),
});

const LEVEL_ANSWER = { l1: 'unit', l2: 'integration', l3: 'system', l4: 'acceptance', l5: 'integration', l6: 'system', l7: 'acceptance', l8: 'unit' };
const CLASS_ANSWER = { n0: 'low', n1: 'ship', n250: 'ship', n499: 'ship', n500: 'plain', n700: 'plain', n999: 'plain', n1000: 'off', n30000: 'off', n100000: 'off', n100001: 'high', n5: 'low' };

export const SA16: LessonContent = {
  lessonId: 'SA16',
  motivation: '圖書館的影印機改成自動算錢：一次印 50 張以上打九折。上線前，工程師自己印了 10 張和 200 張，金額都對，就放心交出去了。第二天，有人剛好印了 50 張，機器收了原價。程式只錯了一個符號，把「大於或等於」寫成「大於」。印 10 張、20 張、200 張、300 張都測不出來，印 50 張一次就測出來了。所以問題不是測得不夠多，而是選的不對。這一課學怎麼用很少的測試，抓到最多的錯誤：該測哪些值、測到什麼程度算夠、時間不夠的時候先測什麼。',
  sections: [
    {
      id: 'sa16-what', title: '測試是什麼，不是什麼',
      blocks: [
        { type: 'p', text: '一個測試案例（test case）有三個部分：給程式什麼輸入、照規定應該得到什麼結果，以及實際得到什麼結果。後面兩個一樣就是通過，不一樣就是找到一個問題。' },
        { type: 'p', text: '最重要的是中間那個「應該得到什麼」。它要從需求算出來，不能從程式抄過來。如果先執行程式，看到畫面顯示 100 元，就把 100 元寫成預期的結果，那麼不管程式對不對，這個測試永遠會通過，等於沒測。' },
        { type: 'p', text: '測試也有做不到的事。影印費這麼簡單的程式，光是張數就有 500 種可以印的值，再加上無數種不能印的值；真正的系統不可能每一種情況都試過。所以測試能告訴你「這裡有錯」，卻不能證明「沒有錯」。全部通過，只表示你想到的情況都沒問題。' },
        { type: 'p', text: 'F17 教的除錯，是已經知道有錯，要找出錯在哪裡；測試是還不知道有沒有錯，想辦法讓它現形。既然不可能全部都試，關鍵就是挑。接下來會依序回答三個問題：在哪裡測、挑哪些值、測到什麼程度。' },
      ],
    },
    {
      id: 'sa16-levels', title: '四個層級：從一個函式到整個系統',
      blocks: [
        { type: 'p', text: '蓋房子的時候，不會等到蓋好才第一次檢查磚塊。軟體也一樣，從小的零件測到整個系統，分成四個層級。' },
        { type: 'table', head: ['層級', '測什麼', '通常由誰做', '圖書館的例子', '主要對照'], rows: [
          ['單元測試', '一個函式或一個類別，單獨測', '寫程式的人', '印 50 張，算出來是 90 元', '類別與函式的設計（SA08）'],
          ['整合測試', '幾個部分接起來，能不能合作', '開發團隊', '借閱服務存進資料庫的紀錄，讀出來一樣', '架構與介面（SA12）'],
          ['系統測試', '整個系統，在和正式環境相似的地方', '測試人員', '從刷卡、借書、到收到通知信，完整走一次；一百人同時借書，兩秒內有回應', '需求規格（SA05）'],
          ['驗收測試', '是不是使用者要的，能不能上線', '使用者或客戶', '館員用自己的工作流程試用一天，依驗收條件逐條確認', '驗收條件（SA05）'],
        ] },
        { type: 'p', text: '前三個層級問的是「有沒有照規格做對」；驗收測試問的是「做的是不是使用者要的東西」。兩個都要問，因為照著錯的規格，也能做出完全沒有錯誤、卻沒有人要用的系統。' },
        { type: 'p', text: '單元測試要單獨測一個零件，碰到資料庫或郵件服務怎麼辦？用 SA11 介紹過的測試替身，換成一個假的。這樣測試跑得快，失敗的時候也可以確定，錯的是這個零件，不是網路。' },
        { type: 'p', text: '這一課的練習，換成一家網路書店。下面是書店的八個測試，等一下的練習會請你分辨它們的層級。' },
        { type: 'example', id: 'sa16-shop-tests' },
      ],
    },
    {
      id: 'sa16-pyramid', title: '測試金字塔與測試計畫',
      blocks: [
        { type: 'p', text: '四個層級各要寫多少？常見的建議是測試金字塔（test pyramid）：底層的單元測試最多，中間的整合測試少一些，最上面、操作整個系統的測試最少。' },
        { type: 'table', head: ['', '跑一次要多久', '失敗的時候', '改版面就會壞嗎', '建議的數量'], rows: [
          ['單元測試', '幾毫秒', '知道是哪一個函式', '不會', '很多，例如 300 個'],
          ['整合測試', '幾秒', '知道是哪幾個部分之間', '不太會', '中等，例如 50 個'],
          ['操作整個系統的測試', '幾十秒到幾分鐘', '只知道「流程走不完」', '常常會', '很少，例如 10 個'],
        ] },
        { type: 'p', text: '數字只是比例的示意。如果倒過來，大部分的測試都在操作整個系統，跑一次要兩個小時，大家就懶得跑了；而且按鈕換個位置，就有幾十個測試一起失敗。最上面那幾個還是要有，因為每個零件都正常，接起來不一定正常。' },
        { type: 'p', text: '時間永遠不夠，所以還要決定順序。測試計畫常用風險來排：風險是「出錯的可能性」乘上「出錯的影響」，分數越高的越先測、測得越仔細。下面是圖書館的例子，分數是 1 到 5 分的示意數字，由團隊一起估。' },
        { type: 'example', id: 'sa16-plan' },
        { type: 'p', text: '「誤刪讀者資料」影響最大，但很少發生，排第二；「影印費算錯」單次的影響不大，但規則複雜、天天有人印，排在第一。和 SA12 的加權總分一樣，這個分數不是科學的測量，它的用處是逼大家把理由講出來。' },
        { type: 'p', text: '一份測試計畫（test plan）不必很長，一頁就能回答：測什麼、明確不測什麼、每一項在哪個層級測、誰負責、什麼時候做，以及怎樣才算測完。例如「最高風險的三項，分支全部走過；沒有尚未處理的嚴重問題」。練習會請你替網路書店排出順序。' },
        { type: 'example', id: 'sa16-shop-risk' },
      ],
    },
    {
      id: 'sa16-values', title: '挑哪些值：等價類別與邊界值',
      blocks: [
        { type: 'p', text: '先把程式當成看不到裡面的黑箱，只照規定挑輸入，這叫黑箱測試（black-box testing）。影印費的規定是：每張 2 元；50 張以上打九折，100 張以上打八折，不足一元捨去；一次只能印 1 到 500 張，其他的張數一律拒絕。' },
        { type: 'p', text: '第一個方法是等價類別（equivalence class）：把程式「應該用同樣方式處理」的輸入分成一組。印 60 張和印 70 張都打九折，如果 60 張算對了，70 張多半也對，所以每一組挑一個代表就好。不要忘記，不合法的輸入也是一組，而且太小和太大要分開。' },
        { type: 'table', head: ['等價類別', '應該怎麼處理', '代表'], rows: [
          ['0 張以下', '拒絕', '-3'], ['1 到 49 張', '原價', '20'], ['50 到 99 張', '九折', '60'], ['100 到 500 張', '八折', '300'], ['501 張以上', '拒絕', '800'],
        ] },
        { type: 'p', text: '第二個方法是邊界值（boundary value）。寫程式的人最容易弄錯的就是交界的地方：是「大於」還是「大於或等於」？從 0 開始還是從 1 開始？所以每個交界，測兩邊緊鄰的值：0 和 1、49 和 50、99 和 100、500 和 501。八個值，就測完了四個交界，而且五個等價類別也都各有代表了。' },
        { type: 'callout', tone: 'tip', title: '測試也會找出需求的問題', text: '照規定算一算：印 45 張是 90 元，印 50 張打九折，也是 90 元；那印 49 張呢？98 元，比 50 張還貴。程式沒有錯，是規定本身奇怪。寫測試的人是第一個認真把每條規定都算過一遍的人，常常比寫程式的人更早發現這種問題。發現了不要自己決定，回去問訂規定的人。' },
        { type: 'p', text: '下面的互動圖就是影印費的規則。試試八個邊界值，看每一個走到哪裡。' },
        { type: 'p', text: '書店的運費與折扣也有規定，練習會請你替它分出等價類別。' },
        { type: 'example', id: 'sa16-shop-spec' },
      ],
    },
    {
      id: 'sa16-table', title: '條件很多的時候：用決策表推出測試',
      blocks: [
        { type: 'p', text: '等價類別一次看一個輸入。如果結果由好幾個條件一起決定，單獨看每個條件就會漏掉組合。SA02 學過的決策表正好派上用場：每一條規則，至少寫一個測試。' },
        { type: 'p', text: '圖書館下學期的新辦法是：彩色影印不打折；黑白影印滿 100 張打八折；黑白沒滿 100 張的話，學生打九折，其他人原價。' },
        { type: 'example', id: 'sa16-copy-rules' },
        { type: 'p', text: '三個條件各有兩種值，組合有 8 種，但只需要 4 條規則，所以最少 4 個測試。不過 R1 把四種組合合併成一條，只從裡面挑一個來測，可能剛好挑到不會出錯的那個：如果工程師先檢查「滿 100 張」才檢查彩色，「彩色、滿 100 張」就會誤打八折，而「彩色、沒滿 100 張」看不出來。合併得越多、風險越高的規則，越值得多測幾種組合。' },
        { type: 'p', text: '書店的週年慶有更複雜的優惠辦法，但決策表只寫了三條規則，另外兩條還是空的，練習會請你補完。' },
        { type: 'example', id: 'sa16-shop-sale' },
      ],
    },
    {
      id: 'sa16-unit', title: '寫成程式：自動的單元測試',
      blocks: [
        { type: 'p', text: '挑好值，就可以寫成程式了。最簡單的寫法是一張表加一個迴圈：表裡是輸入與預期的結果，迴圈逐一執行、比較，不一樣就印出來。下面的影印費程式藏了開頭說的那個錯誤，看看哪一個測試抓得到它。' },
        { type: 'example', id: 'sa16-c-tests' },
        { type: 'p', text: '八個測試裡，只有 50 張失敗。訊息要同時寫出預期與實際的結果，看的人才知道差在哪裡。好的單元測試還要做到三件事：很快，改一行就可以全部跑一遍；彼此獨立，不管先跑哪一個，結果都一樣；每次的結果都相同，不會因為今天是星期幾而不同。' },
        { type: 'p', text: '預期的結果有好幾個條件時，表也可以照樣寫。上一節說，決策表的 R1 把四種組合合併成一條，只挑一種來測可能會漏。下面的程式正好犯了那個錯：先檢查滿 100 張，才檢查彩色。' },
        { type: 'example', id: 'sa16-c-rules' },
        { type: 'p', text: '每條規則測一次，四個測試全部通過；八種組合都測，才看到彩色滿 100 張被誤打了八折。組合只有八種，全部測完也不費力，就不必省；條件多到組合有好幾百種的時候，才需要挑。' },
        { type: 'p', text: '真正的專案不必自己寫迴圈，會用現成的測試框架，它會幫忙找出所有的測試、一一執行、整理報告。寫法略有不同，想法完全一樣。' },
        { type: 'table', head: ['語言', '常用的測試框架', '量涵蓋率的工具'], rows: [
          ['C++', 'GoogleTest、Catch2', 'gcov'], ['Java', 'JUnit', 'JaCoCo'], ['Python', 'pytest、內建的 `unittest`', 'coverage.py'], ['JavaScript', 'Vitest、Jest、Node.js 內建的 `node:test`', 'c8'],
        ] },
      ],
    },
    {
      id: 'sa16-coverage', title: '測到什麼程度：敘述涵蓋與分支涵蓋',
      blocks: [
        { type: 'p', text: '黑箱測試照著規定挑值。如果打開來看程式，就可以再問一個問題：有沒有哪一行，從來沒有任何測試走到？這叫白箱測試（white-box testing），常用兩種比率來量。' },
        { type: 'list', items: [
          '敘述涵蓋率（statement coverage）＝ 走到過的敘述數 ÷ 全部的敘述數。',
          '分支涵蓋率（branch coverage）＝ 走到過的分支數 ÷ 全部的分支數。每一個判斷，「成立」算一條分支，「不成立」算另一條，沒有寫 else 也一樣有兩條。',
        ] },
        { type: 'p', text: '影印費有三個判斷：能不能印、滿不滿 100 張、滿不滿 50 張，所以一共有六條分支。如果只測 10 張和 120 張：' },
        { type: 'table', head: ['測試', '不能印？', '滿 100 張？', '滿 50 張？'], rows: [
          ['10 張', '不成立', '不成立', '不成立'], ['120 張', '不成立', '成立', '（前面已經成立，走不到）'],
        ] },
        { type: 'p', text: '走過的分支有四條：不能印的「不成立」、滿 100 張的「成立」與「不成立」、滿 50 張的「不成立」。所以分支涵蓋率是 4 ÷ 6，大約 67%。再加上 0 張與 60 張，六條就都走過了，這叫完整的分支涵蓋。' },
        { type: 'p', text: '兩個比率差在哪裡？看下面的程式：黑白影印的單價忘了寫，變成 0 元。' },
        { type: 'example', id: 'sa16-c-coverage' },
        { type: 'p', text: '只測彩色的時候，每一行都執行過了，敘述涵蓋率是 100%，錯誤卻藏得好好的，因為「不是彩色」這條分支沒有走過。分支涵蓋率 50% 就看出來了。所以兩個比率之中，分支涵蓋比較嚴格：分支全部走過，敘述一定也全部走過；反過來不一定。' },
        { type: 'callout', tone: 'warning', title: '100% 不等於沒有錯誤', text: '用 0、20、60、300 張來測開頭那個程式，六條分支全部走過，涵蓋率 100%，四個測試都通過，但是 50 張的錯誤還在。涵蓋率低，確定有地方沒測到；涵蓋率高，只能說每個地方都走過一次，不能說測得對。把它當成檢查漏網之魚的工具，不要當成目標，更不要為了湊數字，寫出沒有比較結果的測試。' },
        { type: 'p', text: '練習裡有書店算運費的流程與四個測試，還有一份涵蓋率報告。' },
        { type: 'example', id: 'sa16-shop-branch' },
        { type: 'example', id: 'sa16-shop-report' },
      ],
    },
    {
      id: 'sa16-tdd', title: 'TDD 與回歸測試',
      blocks: [
        { type: 'p', text: '測試什麼時候寫？最常見的是寫完程式再補。另一種做法是先寫測試，稱為測試驅動開發（Test-Driven Development，TDD）。它是一個很小的循環，幾分鐘就走完一圈：' },
        { type: 'list', ordered: true, items: [
          '紅：先寫一個測試，說出你要的行為，執行它，看到它失敗。',
          '綠：寫最少的程式，只要讓這個測試通過就好。',
          '重構：整理程式（SA11），測試要一直保持通過。然後回到第一步。',
        ] },
        { type: 'p', text: '為什麼要先看到它失敗？因為沒有失敗過的測試，不知道它抓不抓得到錯誤。也許是漏了比較結果，也許是測到別的函式，這種測試會一直顯示通過，讓人白白放心。' },
        { type: 'p', text: '軟體改來改去，原本好的地方常常被改壞，這叫回歸（regression）。對付它的方法是回歸測試：把所有測試留著，每次修改之後全部重跑一遍。這件事靠人一定會忘記，所以交給 CI（CICD03）：每次有人推送程式，就自動執行。修正一個錯誤的時候，也先替它寫一個會失敗的測試，再修程式。這樣同樣的錯誤就不會偷偷回來。' },
        { type: 'p', text: '書店收到了一個錯誤回報。下面是修正它的六個步驟，順序打亂了。' },
        { type: 'example', id: 'sa16-shop-fix' },
      ],
    },
  ],
  visualization: {
    kind: 'conditional-branch', title: '影印費：這個張數走到哪一條規則？', variable: 'pages', min: -10, max: 510, initial: 20,
    branches: [
      { label: 'pages < 1 或 pages > 500', when: { any: [{ op: '<', value: 1 }, { op: '>', value: 500 }] }, result: '拒絕' },
      { label: 'pages >= 100', when: { all: [{ op: '>=', value: 100 }] }, result: '打八折' },
      { label: 'pages >= 50', when: { all: [{ op: '>=', value: 50 }] }, result: '打九折' },
    ],
    otherwise: '原價',
  },
  examples: [
    {
      id: 'sa16-c-tests', title: '一張表，一個迴圈：影印費的單元測試', description: '`fee` 算影印費，裡面藏了一個錯誤。八個測試是四個交界兩邊的值，預期的結果照規定用手算。只有 50 張失敗：應該是 90 元，卻算成 100 元。',
      output: 'ok   0\nok   1\nok   49\nFAIL 50: expected 90, got 100\nok   99\nok   100\nok   500\nok   501\n7 of 8 passed',
      code: {
        'C++': code`#include <iostream>
#include <vector>

// 影印費：每張 2 元，50 張以上九折，100 張以上八折，不足一元捨去。
// 一次印 1 到 500 張，其他傳回 -1。這一版藏了一個錯誤
int fee(int pages) {
    if (pages < 1 || pages > 500) return -1;
    if (pages >= 100) return pages * 2 * 80 / 100;
    if (pages > 50) return pages * 2 * 90 / 100;
    return pages * 2;
}

struct Test {
    int pages, expected;
};

int main() {
    // 每個交界兩邊的值；預期的結果照規定用手算，不是從程式抄來的
    const std::vector<Test> tests = {{0, -1}, {1, 2}, {49, 98}, {50, 90}, {99, 178}, {100, 160}, {500, 800}, {501, -1}};
    int passed = 0;
    for (const Test& t : tests) {
        const int actual = fee(t.pages);
        if (actual == t.expected) {
            ++passed;
            std::cout << "ok   " << t.pages << "\n";
        } else {
            std::cout << "FAIL " << t.pages << ": expected " << t.expected << ", got " << actual << "\n";
        }
    }
    std::cout << passed << " of " << tests.size() << " passed\n";
    return 0;
}`,
        Python: code`# 影印費：每張 2 元，50 張以上九折，100 張以上八折，不足一元捨去。
# 一次印 1 到 500 張，其他傳回 -1。這一版藏了一個錯誤
def fee(pages):
    if pages < 1 or pages > 500:
        return -1
    if pages >= 100:
        return pages * 2 * 80 // 100
    if pages > 50:
        return pages * 2 * 90 // 100
    return pages * 2


# 每個交界兩邊的值；預期的結果照規定用手算，不是從程式抄來的
tests = [(0, -1), (1, 2), (49, 98), (50, 90), (99, 178), (100, 160), (500, 800), (501, -1)]
passed = 0
for pages, expected in tests:
    actual = fee(pages)
    if actual == expected:
        passed += 1
        print(f"ok   {pages}")
    else:
        print(f"FAIL {pages}: expected {expected}, got {actual}")
print(f"{passed} of {len(tests)} passed")`,
        Java: code`import java.util.List;

public class Main {
    // 影印費：每張 2 元，50 張以上九折，100 張以上八折，不足一元捨去。
    // 一次印 1 到 500 張，其他傳回 -1。這一版藏了一個錯誤
    static int fee(int pages) {
        if (pages < 1 || pages > 500) return -1;
        if (pages >= 100) return pages * 2 * 80 / 100;
        if (pages > 50) return pages * 2 * 90 / 100;
        return pages * 2;
    }

    record Test(int pages, int expected) {}

    public static void main(String[] args) {
        // 每個交界兩邊的值；預期的結果照規定用手算，不是從程式抄來的
        List<Test> tests = List.of(new Test(0, -1), new Test(1, 2), new Test(49, 98), new Test(50, 90),
                new Test(99, 178), new Test(100, 160), new Test(500, 800), new Test(501, -1));
        int passed = 0;
        for (Test t : tests) {
            int actual = fee(t.pages());
            if (actual == t.expected()) {
                ++passed;
                System.out.println("ok   " + t.pages());
            } else {
                System.out.println("FAIL " + t.pages() + ": expected " + t.expected() + ", got " + actual);
            }
        }
        System.out.println(passed + " of " + tests.size() + " passed");
    }
}`,
        JavaScript: code`// 影印費：每張 2 元，50 張以上九折，100 張以上八折，不足一元捨去。
// 一次印 1 到 500 張，其他傳回 -1。這一版藏了一個錯誤
function fee(pages) {
    if (pages < 1 || pages > 500) return -1;
    if (pages >= 100) return Math.floor(pages * 2 * 80 / 100);
    if (pages > 50) return Math.floor(pages * 2 * 90 / 100);
    return pages * 2;
}

// 每個交界兩邊的值；預期的結果照規定用手算，不是從程式抄來的
const tests = [[0, -1], [1, 2], [49, 98], [50, 90], [99, 178], [100, 160], [500, 800], [501, -1]];
let passed = 0;
for (const [pages, expected] of tests) {
    const actual = fee(pages);
    if (actual === expected) {
        ++passed;
        console.log("ok   " + pages);
    } else {
        console.log("FAIL " + pages + ": expected " + expected + ", got " + actual);
    }
}
console.log(passed + " of " + tests.length + " passed");`,
      },
    },
    {
      id: 'sa16-c-rules', title: '每條規則測一次，還是每種組合都測？', description: '影印費的新辦法：彩色每張 10 元，不打折；黑白每張 2 元，滿 100 張打八折，沒滿的話學生打九折。程式把檢查的順序寫反了。每條規則挑一種組合，四個測試都通過；八種組合都測，有兩個失敗。',
      output: 'one per rule: 4 of 4 passed\nFAIL color 200 student: expected 2000, got 1600\nFAIL color 200 other: expected 2000, got 1600\nevery combination: 6 of 8 passed',
      code: {
        'C++': code`#include <iostream>
#include <string>
#include <vector>

struct Test {
    std::string kind;  // color 或 black
    int pages;
    std::string who;  // student 或 other
    int expected;
};

int fee(const Test& t) {
    const bool color = t.kind == "color";
    const int full = t.pages * (color ? 10 : 2);
    if (t.pages >= 100) return full * 80 / 100;  // 錯誤：應該先看是不是彩色
    if (color) return full;
    return t.who == "student" ? full * 90 / 100 : full;
}

void run(const std::string& name, const std::vector<Test>& tests) {
    int passed = 0;
    for (const Test& t : tests) {
        const int actual = fee(t);
        if (actual == t.expected) ++passed;
        else std::cout << "FAIL " << t.kind << " " << t.pages << " " << t.who << ": expected " << t.expected << ", got " << actual << "\n";
    }
    std::cout << name << ": " << passed << " of " << tests.size() << " passed\n";
}

int main() {
    run("one per rule", {{"color", 20, "other", 200}, {"black", 200, "other", 320}, {"black", 20, "student", 36}, {"black", 20, "other", 40}});
    run("every combination", {
        {"color", 200, "student", 2000}, {"color", 200, "other", 2000}, {"color", 20, "student", 200}, {"color", 20, "other", 200},
        {"black", 200, "student", 320}, {"black", 200, "other", 320}, {"black", 20, "student", 36}, {"black", 20, "other", 40},
    });
    return 0;
}`,
        Python: code`def fee(kind, pages, who):
    full = pages * (10 if kind == "color" else 2)
    if pages >= 100:  # 錯誤：應該先看是不是彩色
        return full * 80 // 100
    if kind == "color":
        return full
    return full * 90 // 100 if who == "student" else full


def run(name, tests):
    passed = 0
    for kind, pages, who, expected in tests:  # kind 是 color 或 black，who 是 student 或 other
        actual = fee(kind, pages, who)
        if actual == expected:
            passed += 1
        else:
            print(f"FAIL {kind} {pages} {who}: expected {expected}, got {actual}")
    print(f"{name}: {passed} of {len(tests)} passed")


run("one per rule", [("color", 20, "other", 200), ("black", 200, "other", 320), ("black", 20, "student", 36), ("black", 20, "other", 40)])
run("every combination", [
    ("color", 200, "student", 2000), ("color", 200, "other", 2000), ("color", 20, "student", 200), ("color", 20, "other", 200),
    ("black", 200, "student", 320), ("black", 200, "other", 320), ("black", 20, "student", 36), ("black", 20, "other", 40),
])`,
        Java: code`import java.util.List;

public class Main {
    // kind 是 color 或 black，who 是 student 或 other
    record Test(String kind, int pages, String who, int expected) {}

    static int fee(Test t) {
        boolean color = t.kind().equals("color");
        int full = t.pages() * (color ? 10 : 2);
        if (t.pages() >= 100) return full * 80 / 100;  // 錯誤：應該先看是不是彩色
        if (color) return full;
        return t.who().equals("student") ? full * 90 / 100 : full;
    }

    static void run(String name, List<Test> tests) {
        int passed = 0;
        for (Test t : tests) {
            int actual = fee(t);
            if (actual == t.expected()) ++passed;
            else System.out.println("FAIL " + t.kind() + " " + t.pages() + " " + t.who() + ": expected " + t.expected() + ", got " + actual);
        }
        System.out.println(name + ": " + passed + " of " + tests.size() + " passed");
    }

    public static void main(String[] args) {
        run("one per rule", List.of(new Test("color", 20, "other", 200), new Test("black", 200, "other", 320),
                new Test("black", 20, "student", 36), new Test("black", 20, "other", 40)));
        run("every combination", List.of(
                new Test("color", 200, "student", 2000), new Test("color", 200, "other", 2000),
                new Test("color", 20, "student", 200), new Test("color", 20, "other", 200),
                new Test("black", 200, "student", 320), new Test("black", 200, "other", 320),
                new Test("black", 20, "student", 36), new Test("black", 20, "other", 40)));
    }
}`,
        JavaScript: code`function fee(kind, pages, who) {
    const full = pages * (kind === "color" ? 10 : 2);
    if (pages >= 100) return Math.floor(full * 80 / 100);  // 錯誤：應該先看是不是彩色
    if (kind === "color") return full;
    return who === "student" ? Math.floor(full * 90 / 100) : full;
}

function run(name, tests) {
    let passed = 0;
    for (const [kind, pages, who, expected] of tests) {  // kind 是 color 或 black，who 是 student 或 other
        const actual = fee(kind, pages, who);
        if (actual === expected) ++passed;
        else console.log("FAIL " + kind + " " + pages + " " + who + ": expected " + expected + ", got " + actual);
    }
    console.log(name + ": " + passed + " of " + tests.length + " passed");
}

run("one per rule", [["color", 20, "other", 200], ["black", 200, "other", 320], ["black", 20, "student", 36], ["black", 20, "other", 40]]);
run("every combination", [
    ["color", 200, "student", 2000], ["color", 200, "other", 2000], ["color", 20, "student", 200], ["color", 20, "other", 200],
    ["black", 200, "student", 320], ["black", 200, "other", 320], ["black", 20, "student", 36], ["black", 20, "other", 40],
]);`,
      },
    },
    {
      id: 'sa16-c-coverage', title: '記下走過的分支', description: '黑白影印的單價忘了設定，所以是 0 元。只測彩色，一個測試通過，兩條分支只走過一條；彩色與黑白都測，兩條都走過，錯誤就出現了：兩個測試只通過一個。真正的專案由工具自動記錄，這裡自己記，是為了看出它怎麼運作。',
      output: 'color only: 1 of 1 passed, 1 of 2 branches\nboth: 1 of 2 passed, 2 of 2 branches',
      code: {
        'C++': code`#include <iostream>
#include <set>
#include <string>
#include <vector>

std::set<std::string> taken;  // 走過的分支

int total(int pages, bool color) {
    int price = 0;  // 錯誤：黑白影印應該是每張 2 元
    if (color) {
        taken.insert("color");
        price = 10;
    } else {
        taken.insert("black");  // 原本沒有 else，只是為了記錄才加上
    }
    return pages * price;
}

struct Test {
    int pages;
    bool color;
    int expected;
};

void run(const std::string& name, const std::vector<Test>& tests) {
    taken.clear();
    int passed = 0;
    for (const Test& t : tests) {
        if (total(t.pages, t.color) == t.expected) ++passed;
    }
    std::cout << name << ": " << passed << " of " << tests.size() << " passed, " << taken.size() << " of 2 branches\n";
}

int main() {
    run("color only", {{10, true, 100}});
    run("both", {{10, true, 100}, {10, false, 20}});
    return 0;
}`,
        Python: code`taken = set()  # 走過的分支


def total(pages, color):
    price = 0  # 錯誤：黑白影印應該是每張 2 元
    if color:
        taken.add("color")
        price = 10
    else:
        taken.add("black")  # 原本沒有 else，只是為了記錄才加上
    return pages * price


def run(name, tests):
    taken.clear()
    passed = sum(total(pages, color) == expected for pages, color, expected in tests)
    print(f"{name}: {passed} of {len(tests)} passed, {len(taken)} of 2 branches")


run("color only", [(10, True, 100)])
run("both", [(10, True, 100), (10, False, 20)])`,
        Java: code`import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class Main {
    static final Set<String> taken = new HashSet<>();  // 走過的分支

    static int total(int pages, boolean color) {
        int price = 0;  // 錯誤：黑白影印應該是每張 2 元
        if (color) {
            taken.add("color");
            price = 10;
        } else {
            taken.add("black");  // 原本沒有 else，只是為了記錄才加上
        }
        return pages * price;
    }

    record Test(int pages, boolean color, int expected) {}

    static void run(String name, List<Test> tests) {
        taken.clear();
        int passed = 0;
        for (Test t : tests) {
            if (total(t.pages(), t.color()) == t.expected()) ++passed;
        }
        System.out.println(name + ": " + passed + " of " + tests.size() + " passed, " + taken.size() + " of 2 branches");
    }

    public static void main(String[] args) {
        run("color only", List.of(new Test(10, true, 100)));
        run("both", List.of(new Test(10, true, 100), new Test(10, false, 20)));
    }
}`,
        JavaScript: code`const taken = new Set();  // 走過的分支

function total(pages, color) {
    let price = 0;  // 錯誤：黑白影印應該是每張 2 元
    if (color) {
        taken.add("color");
        price = 10;
    } else {
        taken.add("black");  // 原本沒有 else，只是為了記錄才加上
    }
    return pages * price;
}

function run(name, tests) {
    taken.clear();
    let passed = 0;
    for (const [pages, color, expected] of tests) {
        if (total(pages, color) === expected) ++passed;
    }
    console.log(name + ": " + passed + " of " + tests.length + " passed, " + taken.size + " of 2 branches");
}

run("color only", [[10, true, 100]]);
run("both", [[10, true, 100], [10, false, 20]]);`,
      },
    },
  ],
  quiz: [
    {
      id: 'sa16-q-prove', prompt: '一個系統的 800 個測試全部通過了。下列哪一個說法正確？',
      options: ['系統已經沒有任何錯誤', '只要再加到 1000 個測試，就能證明沒有錯誤', '這 800 種情況沒有發現錯誤，其他情況還不知道', '測試全部通過，所以使用者一定滿意'],
      answer: 2, explanation: '測試能找出錯誤，不能證明沒有錯誤，再多也一樣，因為可能的輸入幾乎無限多。使用者滿不滿意，是驗收測試要回答的另一個問題：規格本身可能就不是使用者要的。',
    },
    {
      id: 'sa16-q-expected', prompt: '小林寫測試的方法是：先執行程式，把程式印出的答案抄下來，當作預期的結果。這樣做有什麼問題？',
      options: ['程式就算算錯，測試也會通過', '這樣寫太慢了', '預期的結果應該由主管決定', '沒有問題，這是最準確的做法'],
      answer: 0, explanation: '預期的結果要照規定獨立算出來，才有東西可以和程式比較。從程式抄來的答案，只是把程式現在的行為記下來，原本就算錯的也會被當成對的。',
    },
    {
      id: 'sa16-q-level', prompt: '測試「訂單服務把事件放進佇列，通知服務能不能收到並且看懂」，屬於哪一個層級？',
      options: ['單元測試', '整合測試', '系統測試', '驗收測試'],
      answer: 1, explanation: '它測的是兩個部分接起來能不能合作，既不是單獨一個函式，也不是整個系統從頭走到尾。單元測試各自都通過，接起來還是可能出錯，例如一邊把日期寫成 2026/12/12，另一邊只看得懂 2026-12-12。',
    },
    {
      id: 'sa16-q-pyramid', prompt: '一個團隊有 400 個「打開瀏覽器、操作整個網站」的測試，只有 15 個單元測試。最可能遇到什麼困擾？',
      options: ['測試跑得太快，來不及看結果', '沒辦法知道整個系統能不能用', '單元測試太少，所以程式不能執行', '跑一次很久，失敗時也很難看出是哪裡錯'],
      answer: 3, explanation: '操作整個系統的測試慢，換個版面就容易壞，失敗時只知道流程走不完。測試金字塔建議倒過來：單元測試最多，操作整個系統的最少。它們仍然有用，只是不該是大部分。',
    },
    {
      id: 'sa16-q-boundary', prompt: '規定「密碼的長度是 8 到 20 個字」。測邊界值，應該選哪一組長度？',
      options: ['1、10、30', '8、14、20', '7、8、20、21', '0、8、20、100'],
      answer: 2, explanation: '有兩個交界：7 與 8 之間、20 與 21 之間，每個交界測兩邊緊鄰的值。只測 8、14、20 都是合法的，看不出太短、太長會不會被拒絕；0 與 100 雖然不合法，但離交界太遠，測不出「大於」與「大於或等於」寫錯。',
    },
    {
      id: 'sa16-q-class', prompt: '門票規定：未滿 6 歲免費，6 到 17 歲半價，18 到 64 歲全票，65 歲以上半價，年齡只接受 0 到 120。最少要分成幾個等價類別？',
      options: ['3 個：免費、半價、全票', '4 個：四段年齡', '5 個：四段年齡，加上不合法的年齡', '6 個：四段年齡，加上小於 0 與大於 120'],
      answer: 3, explanation: '同樣是半價，6 到 17 歲和 65 歲以上在程式裡通常是不同的判斷，要分開。不合法的年齡也要分成太小與太大兩組，因為只測 -1，看不出程式有沒有檢查 120 這個上限。',
    },
    {
      id: 'sa16-q-branch', prompt: '一段程式有兩個判斷，沒有寫 else。三個測試執行之後，第一個判斷「成立」與「不成立」都走過，第二個判斷每次都「成立」。分支涵蓋率是多少？',
      options: ['75%', '100%，因為沒有 else', '50%', '67%'],
      answer: 0, explanation: '每個判斷有兩條分支，沒有寫 else 也一樣，所以一共四條。走過三條，3 ÷ 4 是 75%。少的那一條是第二個判斷的「不成立」，再加一個測試就補齊了。',
    },
    {
      id: 'sa16-q-full', prompt: '主管規定「分支涵蓋率要達到 100%」。結果達到了，錯誤卻沒有變少。最可能的原因是什麼？',
      options: ['涵蓋率的工具壞了', '測試走過每一條分支，卻沒有比較結果對不對，或沒測交界的值', '應該改成敘述涵蓋率 100%', '程式沒有錯誤，所以不會變少'],
      answer: 1, explanation: '涵蓋率只看有沒有走過，不看有沒有檢查結果，也不看挑的值好不好。把它當成目標，大家就會為了數字寫出沒有用的測試。敘述涵蓋比分支涵蓋更寬鬆，換成它不會比較好。',
    },
    {
      id: 'sa16-q-red', prompt: 'TDD 的第一步是寫一個測試，而且要看到它失敗。為什麼要看到它失敗？',
      options: ['這樣寫起來比較快', '因為測試框架規定一定要先失敗', '失敗過，才確定這個測試真的抓得到錯誤', '這樣主管才知道有人在工作'],
      answer: 2, explanation: '一個從來沒失敗過的測試，可能根本沒有檢查到任何東西，例如忘了寫比較的那一行。先看它失敗，寫好程式之後再看它變成通過，才能確定它測的就是這件事。',
    },
    {
      id: 'sa16-q-regress', prompt: '修好了「滿額沒有打折」的錯誤，三個月後，同樣的錯誤又出現了。怎樣做最能避免這種情況？',
      options: ['修正之前先替這個錯誤寫一個測試，之後由 CI 每次自動執行', '請大家修改的時候小心一點', '把修正的過程寫在群組訊息裡', '規定這段程式以後都不准再改'],
      answer: 0, explanation: '這是回歸測試：錯誤一旦再出現，測試馬上失敗，還沒合併就會被發現。小心與訊息都靠人記得，三個月後沒有人記得；不准修改，等於新的需求也不能做。',
    },
  ],
  exercises: [
    {
      id: 'sa16-e-catch', title: '寫出抓得到錯誤的測試',
      statement: '網路書店的函式 `price(訂單金額, 是不是會員)` 算出應付的金額，規定有四條。（一）訂單金額必須是 1 到 100000 元，其他的金額一律拒絕，傳回 -1。（二）會員打 95 折；訂單滿 1000 元打 9 折；又是會員、又滿 1000 元，打 85 折。（三）打折之後，不足一元的部分捨去。（四）打折之後的金額未滿 500 元，加收運費 60 元。起始程式裡有 `price` 的八個版本：版本 0 是對的，版本 1 到 7 各藏了一個錯誤。請你寫一份測試的清單，讓版本 0 全部通過，版本 1 到 7 都至少有一個測試失敗。寫完之前，請把 `price` 當成看不到裡面的黑箱，不要先看：它的程式一看就知道答案了。',
      inputFormat: '第一行是一個整數 m；第二行是 m 個整數，每一個是要測試的版本編號。',
      outputFormat: '依序對每個版本輸出一行：全部的測試都通過，輸出 `編號 pass`；至少有一個測試失敗，輸出 `編號 fail`；沒有這個版本，輸出 `編號 unknown`。',
      constraints: ['1 ≤ m ≤ 100', '編號是 -1000 到 1000 的整數，只有 0 到 7 是存在的版本'],
      samples: [
        { kind: 'normal', input: '1\n0', output: '0 pass', note: '正確的版本要通過你的每一個測試；如果失敗，是你的預期結果算錯了' },
        { kind: 'normal', input: '4\n0 1 2 9', output: '0 pass\n1 fail\n2 fail\n9 unknown', note: '版本 1、2 各有一個錯誤，你的測試要抓得到；沒有版本 9' },
      ],
      tests: [
        { kind: 'normal', input: '1\n0', output: '0 pass', note: '範例一' },
        { kind: 'normal', input: '4\n0 1 2 9', output: '0 pass\n1 fail\n2 fail\n9 unknown', note: '範例二' },
        { kind: 'normal', input: '3\n3 7 0', output: '3 fail\n7 fail\n0 pass', note: '這兩個錯誤，要把不同的規定放在一起看才會出現' },
        { kind: 'edge', input: '3\n4 6 1', output: '4 fail\n6 fail\n1 fail', note: '只在交界的那一個值才會出錯' },
        { kind: 'edge', input: '8\n0 1 2 3 4 5 6 7', output: '0 pass\n1 fail\n2 fail\n3 fail\n4 fail\n5 fail\n6 fail\n7 fail', note: '七個錯誤全部抓到' },
        { kind: 'error', input: '2\n5 0', output: '5 fail\n0 pass', note: '版本 5 沒有拒絕不合法的訂單金額' },
        { kind: 'error', input: '3\n8 -1 1000', output: '8 unknown\n-1 unknown\n1000 unknown', note: '不存在的版本' },
      ],
      hints: [
        '先畫出金額的交界：能不能接受的下限與上限、滿不滿 1000 元。每個交界，測兩邊緊鄰的值。',
        '會員、滿 1000 元，兩個條件有四種組合，每一種都要有測試。預期的結果自己用手算，不要執行程式來抄。',
        '運費看的是「打折之後」的金額。有沒有哪一筆訂單，打折之前滿 500 元，打折之後卻沒滿？打折之後剛好 500 元的訂單呢？',
        '「捨去」和「四捨五入」什麼時候不一樣？找一個打折之後，小數是 0.5 以上的金額。',
        '版本 0 失敗時，先在標準錯誤印出是哪一個測試、預期與實際各是多少。',
      ],
      starter: {
        'C++': code`#include <iostream>
#include <vector>

// 版本 0 是對的，版本 1 到 7 各藏了一個錯誤。寫完測試之前先不要看，也不要修改
int price(int total, bool member, int version) {
    const int smallest = version == 5 ? 0 : 1, largest = version == 6 ? 99999 : 100000;
    if (total < smallest || total > largest) return -1;
    const bool big = version == 1 ? total > 1000 : total >= 1000;
    int percent = 100;
    if (big && member) percent = version == 2 ? 90 : 85;
    else if (big) percent = 90;
    else if (member) percent = 95;
    const int paid = (total * percent + (version == 7 ? 50 : 0)) / 100;
    const int basis = version == 3 ? total : paid;
    const bool small = version == 4 ? basis <= 500 : basis < 500;
    return small ? paid + 60 : paid;
}

struct Test {
    int total;
    bool member;
    int expected;
};

const std::vector<Test> TESTS = {
    {2000, false, 1800},
    // 請完成：加上你的測試
};

bool passes(int version) {
    // 請完成：執行每一個測試，有一個失敗就傳回 false
    return true;
}

int main() {
    int m;
    std::cin >> m;
    while (m-- > 0) {
        int version;
        std::cin >> version;
        if (version < 0 || version > 7) std::cout << version << " unknown\n";
        else std::cout << version << (passes(version) ? " pass" : " fail") << "\n";
    }
    return 0;
}`,
        Python: code`# 版本 0 是對的，版本 1 到 7 各藏了一個錯誤。寫完測試之前先不要看，也不要修改
def price(total, member, version):
    smallest, largest = (0 if version == 5 else 1), (99999 if version == 6 else 100000)
    if total < smallest or total > largest:
        return -1
    big = total > 1000 if version == 1 else total >= 1000
    percent = 100
    if big and member:
        percent = 90 if version == 2 else 85
    elif big:
        percent = 90
    elif member:
        percent = 95
    paid = (total * percent + (50 if version == 7 else 0)) // 100
    basis = total if version == 3 else paid
    small = basis <= 500 if version == 4 else basis < 500
    return paid + 60 if small else paid


TESTS = [
    (2000, False, 1800),
    # 請完成：加上你的測試
]


def passes(version):
    # 請完成：執行每一個測試，有一個失敗就傳回 False
    return True


input()
for version in map(int, input().split()):
    if version < 0 or version > 7:
        print(version, "unknown")
    else:
        print(version, "pass" if passes(version) else "fail")`,
        Java: code`import java.util.List;
import java.util.Scanner;

public class Main {
    // 版本 0 是對的，版本 1 到 7 各藏了一個錯誤。寫完測試之前先不要看，也不要修改
    static int price(int total, boolean member, int version) {
        int smallest = version == 5 ? 0 : 1, largest = version == 6 ? 99999 : 100000;
        if (total < smallest || total > largest) return -1;
        boolean big = version == 1 ? total > 1000 : total >= 1000;
        int percent = 100;
        if (big && member) percent = version == 2 ? 90 : 85;
        else if (big) percent = 90;
        else if (member) percent = 95;
        int paid = (total * percent + (version == 7 ? 50 : 0)) / 100;
        int basis = version == 3 ? total : paid;
        boolean small = version == 4 ? basis <= 500 : basis < 500;
        return small ? paid + 60 : paid;
    }

    record Test(int total, boolean member, int expected) {}

    static final List<Test> TESTS = List.of(
            // 請完成：加上你的測試
            new Test(2000, false, 1800));

    static boolean passes(int version) {
        // 請完成：執行每一個測試，有一個失敗就傳回 false
        return true;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int m = in.nextInt();
        while (m-- > 0) {
            int version = in.nextInt();
            if (version < 0 || version > 7) System.out.println(version + " unknown");
            else System.out.println(version + (passes(version) ? " pass" : " fail"));
        }
    }
}`,
        JavaScript: code`// 版本 0 是對的，版本 1 到 7 各藏了一個錯誤。寫完測試之前先不要看，也不要修改
function price(total, member, version) {
    const smallest = version === 5 ? 0 : 1, largest = version === 6 ? 99999 : 100000;
    if (total < smallest || total > largest) return -1;
    const big = version === 1 ? total > 1000 : total >= 1000;
    let percent = 100;
    if (big && member) percent = version === 2 ? 90 : 85;
    else if (big) percent = 90;
    else if (member) percent = 95;
    const paid = Math.floor((total * percent + (version === 7 ? 50 : 0)) / 100);
    const basis = version === 3 ? total : paid;
    const small = version === 4 ? basis <= 500 : basis < 500;
    return small ? paid + 60 : paid;
}

const TESTS = [
    [2000, false, 1800],
    // 請完成：加上你的測試
];

function passes(version) {
    // 請完成：執行每一個測試，有一個失敗就傳回 false
    return true;
}

const [, ...versions] = require("fs").readFileSync(0, "utf8").split(/\s+/).filter(Boolean).map(Number);
for (const version of versions) {
    if (version < 0 || version > 7) console.log(version + " unknown");
    else console.log(version + (passes(version) ? " pass" : " fail"));
}`,
      },
      solution: {
        'C++': code`#include <iostream>
#include <vector>

// 版本 0 是對的，版本 1 到 7 各藏了一個錯誤
int price(int total, bool member, int version) {
    const int smallest = version == 5 ? 0 : 1, largest = version == 6 ? 99999 : 100000;
    if (total < smallest || total > largest) return -1;
    const bool big = version == 1 ? total > 1000 : total >= 1000;
    int percent = 100;
    if (big && member) percent = version == 2 ? 90 : 85;
    else if (big) percent = 90;
    else if (member) percent = 95;
    const int paid = (total * percent + (version == 7 ? 50 : 0)) / 100;
    const int basis = version == 3 ? total : paid;
    const bool small = version == 4 ? basis <= 500 : basis < 500;
    return small ? paid + 60 : paid;
}

struct Test {
    int total;
    bool member;
    int expected;
};

const std::vector<Test> TESTS = {
    {0, false, -1}, {1, false, 61},                 // 下限的兩邊（抓到版本 5）
    {100000, false, 90000}, {100001, false, -1},    // 上限的兩邊（抓到版本 6）
    {999, false, 999}, {1000, false, 900},          // 滿 1000 的兩邊（抓到版本 1）
    {600, true, 570}, {2000, true, 1700},           // 會員，沒滿與滿 1000（抓到版本 2）
    {499, false, 559}, {500, false, 500},           // 運費的兩邊（抓到版本 4）
    {520, true, 554},                               // 打折之前滿 500，打折之後 494（抓到版本 3）
    {1015, false, 913},                             // 打折之後 913.5，要捨去（抓到版本 7）
};

bool passes(int version) {
    for (const Test& t : TESTS) {
        if (price(t.total, t.member, version) != t.expected) return false;
    }
    return true;
}

int main() {
    int m;
    std::cin >> m;
    while (m-- > 0) {
        int version;
        std::cin >> version;
        if (version < 0 || version > 7) std::cout << version << " unknown\n";
        else std::cout << version << (passes(version) ? " pass" : " fail") << "\n";
    }
    return 0;
}`,
        Python: code`# 版本 0 是對的，版本 1 到 7 各藏了一個錯誤
def price(total, member, version):
    smallest, largest = (0 if version == 5 else 1), (99999 if version == 6 else 100000)
    if total < smallest or total > largest:
        return -1
    big = total > 1000 if version == 1 else total >= 1000
    percent = 100
    if big and member:
        percent = 90 if version == 2 else 85
    elif big:
        percent = 90
    elif member:
        percent = 95
    paid = (total * percent + (50 if version == 7 else 0)) // 100
    basis = total if version == 3 else paid
    small = basis <= 500 if version == 4 else basis < 500
    return paid + 60 if small else paid


TESTS = [
    (0, False, -1), (1, False, 61),                 # 下限的兩邊（抓到版本 5）
    (100000, False, 90000), (100001, False, -1),    # 上限的兩邊（抓到版本 6）
    (999, False, 999), (1000, False, 900),          # 滿 1000 的兩邊（抓到版本 1）
    (600, True, 570), (2000, True, 1700),           # 會員，沒滿與滿 1000（抓到版本 2）
    (499, False, 559), (500, False, 500),           # 運費的兩邊（抓到版本 4）
    (520, True, 554),                               # 打折之前滿 500，打折之後 494（抓到版本 3）
    (1015, False, 913),                             # 打折之後 913.5，要捨去（抓到版本 7）
]


def passes(version):
    return all(price(total, member, version) == expected for total, member, expected in TESTS)


input()
for version in map(int, input().split()):
    if version < 0 or version > 7:
        print(version, "unknown")
    else:
        print(version, "pass" if passes(version) else "fail")`,
        Java: code`import java.util.List;
import java.util.Scanner;

public class Main {
    // 版本 0 是對的，版本 1 到 7 各藏了一個錯誤
    static int price(int total, boolean member, int version) {
        int smallest = version == 5 ? 0 : 1, largest = version == 6 ? 99999 : 100000;
        if (total < smallest || total > largest) return -1;
        boolean big = version == 1 ? total > 1000 : total >= 1000;
        int percent = 100;
        if (big && member) percent = version == 2 ? 90 : 85;
        else if (big) percent = 90;
        else if (member) percent = 95;
        int paid = (total * percent + (version == 7 ? 50 : 0)) / 100;
        int basis = version == 3 ? total : paid;
        boolean small = version == 4 ? basis <= 500 : basis < 500;
        return small ? paid + 60 : paid;
    }

    record Test(int total, boolean member, int expected) {}

    static final List<Test> TESTS = List.of(
            new Test(0, false, -1), new Test(1, false, 61),                 // 下限的兩邊（抓到版本 5）
            new Test(100000, false, 90000), new Test(100001, false, -1),    // 上限的兩邊（抓到版本 6）
            new Test(999, false, 999), new Test(1000, false, 900),          // 滿 1000 的兩邊（抓到版本 1）
            new Test(600, true, 570), new Test(2000, true, 1700),           // 會員，沒滿與滿 1000（抓到版本 2）
            new Test(499, false, 559), new Test(500, false, 500),           // 運費的兩邊（抓到版本 4）
            new Test(520, true, 554),                                       // 打折之前滿 500，打折之後 494（抓到版本 3）
            new Test(1015, false, 913));                                    // 打折之後 913.5，要捨去（抓到版本 7）

    static boolean passes(int version) {
        for (Test t : TESTS) {
            if (price(t.total(), t.member(), version) != t.expected()) return false;
        }
        return true;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int m = in.nextInt();
        while (m-- > 0) {
            int version = in.nextInt();
            if (version < 0 || version > 7) System.out.println(version + " unknown");
            else System.out.println(version + (passes(version) ? " pass" : " fail"));
        }
    }
}`,
        JavaScript: code`// 版本 0 是對的，版本 1 到 7 各藏了一個錯誤
function price(total, member, version) {
    const smallest = version === 5 ? 0 : 1, largest = version === 6 ? 99999 : 100000;
    if (total < smallest || total > largest) return -1;
    const big = version === 1 ? total > 1000 : total >= 1000;
    let percent = 100;
    if (big && member) percent = version === 2 ? 90 : 85;
    else if (big) percent = 90;
    else if (member) percent = 95;
    const paid = Math.floor((total * percent + (version === 7 ? 50 : 0)) / 100);
    const basis = version === 3 ? total : paid;
    const small = version === 4 ? basis <= 500 : basis < 500;
    return small ? paid + 60 : paid;
}

const TESTS = [
    [0, false, -1], [1, false, 61],                 // 下限的兩邊（抓到版本 5）
    [100000, false, 90000], [100001, false, -1],    // 上限的兩邊（抓到版本 6）
    [999, false, 999], [1000, false, 900],          // 滿 1000 的兩邊（抓到版本 1）
    [600, true, 570], [2000, true, 1700],           // 會員，沒滿與滿 1000（抓到版本 2）
    [499, false, 559], [500, false, 500],           // 運費的兩邊（抓到版本 4）
    [520, true, 554],                               // 打折之前滿 500，打折之後 494（抓到版本 3）
    [1015, false, 913],                             // 打折之後 913.5，要捨去（抓到版本 7）
];

const passes = version => TESTS.every(([total, member, expected]) => price(total, member, version) === expected);

const [, ...versions] = require("fs").readFileSync(0, "utf8").split(/\s+/).filter(Boolean).map(Number);
for (const version of versions) {
    if (version < 0 || version > 7) console.log(version + " unknown");
    else console.log(version + (passes(version) ? " pass" : " fail"));
}`,
      },
      judge: 'none',
    },
  ],
  cases: {
    scenarios: [
      {
        id: 'sa16-plan', title: '圖書館系統的風險與測試的順序',
        description: '可能性與影響是 1 到 5 分的示意數字，風險是兩個相乘。',
        tables: [{
          id: 'plan', title: '五個項目', head: ['項目', '為什麼', '可能性', '影響'], numeric: ['可能性', '影響'],
          rows: [
            ['影印費算錯', '規則多，又常常改；天天有人印', '4', '3'],
            ['誤刪讀者資料', '很少人會用到刪除，但救不回來', '2', '5'],
            ['逾期通知沒寄出', '依賴外面的郵件服務', '3', '3'],
            ['書名查詢不到', '用的是成熟的搜尋套件', '1', '4'],
            ['首頁的公告排版跑掉', '館員常常更換公告', '3', '1'],
          ],
          derive: [{ name: '風險', op: 'mul', a: { column: '可能性' }, b: { column: '影響' }, decimals: 0, show: true }],
        }],
      },
      {
        id: 'sa16-copy-rules', title: '影印費的新辦法',
        description: '彩色影印不打折；黑白影印滿 100 張打八折；黑白沒滿 100 張的話，學生打九折，其他人原價。',
        decisionTables: [{
          id: 'copy', title: '影印費的決策表', expand: true,
          conditions: [{ id: 'kind', label: '顏色', values: ['彩色', '黑白'] }, { id: 'many', label: '滿 100 張', values: ['是', '否'] }, { id: 'who', label: '學生', values: ['是', '否'] }],
          actions: [{ id: 'full', label: '原價' }, { id: 'ninety', label: '打九折' }, { id: 'eighty', label: '打八折' }],
          rules: [
            { id: 'R1', when: { kind: '彩色' }, then: ['full'] },
            { id: 'R2', when: { kind: '黑白', many: '是' }, then: ['eighty'] },
            { id: 'R3', when: { kind: '黑白', many: '否', who: '是' }, then: ['ninety'] },
            { id: 'R4', when: { kind: '黑白', many: '否', who: '否' }, then: ['full'] },
          ],
        }],
      },
      {
        id: 'sa16-shop-tests', title: '網路書店的八個測試',
        description: '書店有訂單服務、倉庫服務，以及一個資料庫。下面是團隊寫的八個測試。',
        cards: [
          { id: 'l1', text: '呼叫算折扣的函式，給它 1000 元、會員，確認傳回 850。' },
          { id: 'l2', text: '訂單服務把一筆訂單存進真的資料庫，再讀出來，確認一模一樣。' },
          { id: 'l3', text: '在和正式環境相同的機器上，模擬 500 人同時下單，確認兩秒內都有回應。' },
          { id: 'l4', text: '請書店的客服人員，用他們平常的流程處理一筆退貨，看合不合用。' },
          { id: 'l5', text: '訂單服務把訂單放進佇列，確認倉庫服務收得到，也讀得懂內容。' },
          { id: 'l6', text: '測試人員從搜尋一本書開始，加入購物車、付款，一直到收到確認信。' },
          { id: 'l7', text: '上線之前，店長拿著當初談好的驗收條件，一條一條確認。' },
          { id: 'l8', text: '呼叫檢查書號的函式，給它少一碼的書號，確認會被拒絕。' },
        ],
      },
      {
        id: 'sa16-shop-risk', title: '網路書店：先測哪一項？',
        description: '團隊替六個項目估了可能性與影響，1 到 5 分，都是示意數字。風險是可能性乘上影響。',
        tables: [{
          id: 'risk', title: '六個項目', head: ['代號', '項目', '可能性', '影響'], numeric: ['可能性', '影響'],
          rows: [
            ['P1', '刷卡重複扣款', '3', '5'], ['P2', '折扣算錯', '4', '4'], ['P3', '書評的排序不對', '3', '1'],
            ['P4', '庫存扣錯，賣出沒有的書', '4', '5'], ['P5', '首頁的輪播圖不會動', '5', '1'], ['P6', '電子發票沒寄出', '2', '4'],
          ],
        }],
      },
      {
        id: 'sa16-shop-spec', title: '網路書店的價格規定（不是會員的客人）',
        description: '訂單金額必須是 1 到 100000 元的整數，其他一律拒絕。滿 1000 元打九折。打折之後未滿 500 元，加收運費 60 元。下面是十二個訂單金額。',
        cards: [
          { id: 'n0', text: '0 元' }, { id: 'n1', text: '1 元' }, { id: 'n250', text: '250 元' }, { id: 'n499', text: '499 元' }, { id: 'n500', text: '500 元' }, { id: 'n700', text: '700 元' },
          { id: 'n999', text: '999 元' }, { id: 'n1000', text: '1000 元' }, { id: 'n30000', text: '30000 元' }, { id: 'n100000', text: '100000 元' }, { id: 'n100001', text: '100001 元' }, { id: 'n5', text: '-5 元' },
        ],
      },
      {
        id: 'sa16-shop-sale', title: '網路書店的週年慶',
        description: '優惠辦法：會員只要輸入優惠碼，一律八折，不看金額。優惠碼只給會員用，不是會員的人輸入了，等於沒有輸入。沒有優惠碼的會員，滿 1000 元打 85 折，沒滿打 95 折。不是會員的人，滿 1000 元打 9 折，沒滿就是原價。',
        decisionTables: [{
          id: 'sale', title: '週年慶的決策表',
          conditions: [{ id: 'member', label: '會員', values: ['是', '否'] }, { id: 'coupon', label: '輸入優惠碼', values: ['有', '沒有'] }, { id: 'big', label: '滿 1000 元', values: ['是', '否'] }],
          actions: [{ id: 'p80', label: '8 折' }, { id: 'p85', label: '85 折' }, { id: 'p90', label: '9 折' }, { id: 'p95', label: '95 折' }, { id: 'p100', label: '原價' }],
          rules: [
            { id: 'R1', when: { member: '是', coupon: '有' }, then: ['p80'] },
            { id: 'R2', when: { member: '是', coupon: '沒有', big: '是' }, then: ['p85'] },
            { id: 'R3', when: { member: '是', coupon: '沒有', big: '否' }, then: ['p95'] },
            { id: 'R4', when: { member: '否', big: '是' }, then: ['p90'] },
            { id: 'R5', when: { member: '否', big: '否' }, then: ['p100'] },
          ],
        }],
      },
      {
        id: 'sa16-shop-branch', title: '網路書店算運費的流程與四個測試',
        description: '流程從步驟 1 走到步驟 4。步驟 1 到 3 各有一個判斷，所以一共有六條分支。四個測試都通過了。',
        tables: [
          { id: 'steps', title: '流程', head: ['步驟', '做什麼'], rows: [
            ['1', '判斷 A：是會員嗎？是，門檻設成 300 元；不是，門檻設成 500 元'],
            ['2', '判斷 B：訂單金額滿門檻嗎？滿，運費是 0 元；沒滿，運費是 60 元'],
            ['3', '判斷 C：送到離島嗎？是，運費再加 100 元'],
            ['4', '傳回運費'],
          ] },
          { id: 'tests', title: '四個測試', head: ['測試', '會員', '訂單金額（元）', '離島', '預期的運費（元）'], numeric: ['訂單金額（元）', '預期的運費（元）'], rows: [
            ['T1', '是', '350', '否', '0'], ['T2', '否', '350', '否', '60'], ['T3', '否', '800', '否', '0'], ['T4', '是', '299', '否', '60'],
          ] },
        ],
      },
      {
        id: 'sa16-shop-report', title: '網路書店的涵蓋率報告',
        description: '工具統計了四個模組的敘述與分支，以及測試走過多少。',
        tables: [{
          id: 'report', title: '四個模組', head: ['模組', '全部的敘述', '走過的敘述', '全部的分支', '走過的分支'], numeric: ['全部的敘述', '走過的敘述', '全部的分支', '走過的分支'],
          rows: [['訂單', '100', '96', '20', '18'], ['付款', '60', '60', '14', '9'], ['運費', '30', '28', '8', '7'], ['折扣', '40', '38', '8', '6']],
          derive: [{ name: '分支涵蓋率（%）', op: 'div', a: { column: '走過的分支' }, b: { column: '全部的分支' }, decimals: 1, percent: true }],
        }],
      },
      {
        id: 'sa16-shop-fix', title: '修正一個錯誤的六個步驟',
        description: '客人回報：訂單剛好 1000 元，卻沒有打折。團隊用 TDD 的方式修正它。',
        cards: [
          { id: 'o1', text: '整理程式，把 1000 這個數字取一個看得懂的名字，測試保持通過。' },
          { id: 'o2', text: '寫一個新的測試：訂單 1000 元，應該付 900 元。' },
          { id: 'o3', text: '把修改和新的測試一起推送，CI 自動跑完全部的測試，都通過才合併。' },
          { id: 'o4', text: '修改程式，把「超過 1000」改成「滿 1000」，新的測試通過了。' },
          { id: 'o5', text: '照著客人的回報操作一遍，確認真的有這個問題。' },
          { id: 'o6', text: '執行新的測試，看到它失敗：預期 900，實際 1000。' },
        ],
      },
    ],
    exercises: [
      {
        id: 'sa16-x-levels', kind: 'classify', scenario: 'sa16-shop-tests', title: '這個測試屬於哪一個層級？',
        statement: '把網路書店的八個測試，分到四個層級。',
        items: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8'],
        categories: [{ id: 'unit', label: '單元測試' }, { id: 'integration', label: '整合測試' }, { id: 'system', label: '系統測試' }, { id: 'acceptance', label: '驗收測試' }],
        answer: LEVEL_ANSWER,
        hints: ['先找只測一個函式的，再找測兩個部分能不能合作的。', '剩下的四個都用到整個系統。是測試人員在檢查合不合規格，還是使用的人在確認合不合用？'],
        explanation: '單獨呼叫一個函式的是單元測試。訂單服務與資料庫、訂單服務與倉庫服務，都是兩個部分接起來，是整合測試。500 人同時下單、從搜尋走到確認信，測的是整個系統合不合規格，是系統測試；效能這類非功能需求，通常也在這個層級測。客服人員與店長都是使用的人，他們確認的是合不合用、要不要收下，是驗收測試。',
        mistakes: [
          { answer: { ...LEVEL_ANSWER, l2: 'unit' }, rule: 'classify.category', why: '它用了真的資料庫，測的是訂單服務和資料庫能不能合作。如果換成假的資料庫，才是單元測試。' },
          { answer: { ...LEVEL_ANSWER, l3: 'acceptance' }, rule: 'classify.category', why: '500 人同時下單是由測試人員檢查規格裡的效能要求，不是使用的人在試用。' },
          { answer: { ...LEVEL_ANSWER, l4: 'system' }, rule: 'classify.category', why: '走的雖然是整個系統，但做的人是客服人員，問的是「合不合用」，這是驗收測試。' },
        ],
      },
      {
        id: 'sa16-x-risk', kind: 'table', scenario: 'sa16-shop-risk', title: '依風險排出測試的順序',
        statement: '算出網路書店六個項目的風險（可能性乘上影響），寫出最應該先測的前三項的代號。',
        blanks: [
          { id: 'first', label: '第一個要測的（代號）', query: { query: 'rank', table: 'risk', by: { product: ['可能性', '影響'] }, order: 'desc', label: '代號', position: 1 } },
          { id: 'second', label: '第二個要測的（代號）', query: { query: 'rank', table: 'risk', by: { product: ['可能性', '影響'] }, order: 'desc', label: '代號', position: 2 } },
          { id: 'third', label: '第三個要測的（代號）', query: { query: 'rank', table: 'risk', by: { product: ['可能性', '影響'] }, order: 'desc', label: '代號', position: 3 } },
        ],
        hints: ['每一列把兩個數字相乘，例如 P1 是 3 × 5 ＝ 15。', '有兩個項目的影響都是 5 分，要看可能性才分得出先後。'],
        explanation: '六個項目的風險依序是 15、16、3、20、5、8。所以先測 P4 庫存扣錯（20），再測 P2 折扣算錯（16），然後是 P1 重複扣款（15）。P5 的輪播圖最常出問題，但壞了也沒什麼影響，只有 5 分。P1 和 P2 只差 1 分，其實差不多重要；如果團隊認為重複扣款會讓客人再也不來，影響應該更高，就值得回頭討論分數。',
        mistakes: [
          { answer: { first: 'P5', second: 'P4', third: 'P2' }, rule: 'value.wrong', why: '只看可能性：輪播圖最常壞，可是壞了也不影響買書。' },
          { answer: { first: 'P4', second: 'P1', third: 'P2' }, rule: 'value.wrong', why: '先看影響再看可能性：P1 的影響比較大，但乘起來是 15，比 P2 的 16 少一點。' },
          { answer: { first: 'P1', second: 'P4', third: 'P2' }, rule: 'value.wrong', why: 'P1 與 P4 的影響一樣，但 P4 比較可能發生，所以風險更高。' },
        ],
      },
      {
        id: 'sa16-x-classes', kind: 'classify', scenario: 'sa16-shop-spec', title: '分出等價類別',
        statement: '依書店的規定（不是會員的客人），把十二個訂單金額分到五個等價類別。',
        items: ['n0', 'n1', 'n250', 'n499', 'n500', 'n700', 'n999', 'n1000', 'n30000', 'n100000', 'n100001', 'n5'],
        categories: [{ id: 'low', label: '太小，拒絕' }, { id: 'ship', label: '原價，加運費' }, { id: 'plain', label: '原價，免運費' }, { id: 'off', label: '打九折' }, { id: 'high', label: '太大，拒絕' }],
        answer: CLASS_ANSWER,
        hints: ['先把不合法的挑出來，再看剩下的有沒有滿 1000 元。', '「滿 1000 元」包含剛好 1000 元；「未滿 500 元」不包含剛好 500 元。', '滿 1000 元的訂單，打折之後有沒有可能要付運費？'],
        explanation: '訂單金額分成五段：0 以下、1 到 499、500 到 999、1000 到 100000、100001 以上。滿 1000 元的訂單，打九折之後至少 900 元，不會有運費，所以不必再分。十二個金額裡，0、1、499、500、999、1000、100000、100001 這八個是四個交界兩邊的值：只用這八個，就測完了所有的邊界，也涵蓋了每一個等價類別。-5、250、700、30000 雖然也對，卻測不出更多東西。',
        mistakes: [
          { answer: { ...CLASS_ANSWER, n500: 'ship' }, rule: 'classify.category', why: '「未滿 500 元」不包含剛好 500 元。這正是寫程式的人最容易弄錯的地方。' },
          { answer: { ...CLASS_ANSWER, n1000: 'plain' }, rule: 'classify.category', why: '「滿 1000 元」包含剛好 1000 元。' },
          { answer: { ...CLASS_ANSWER, n100001: 'low' }, rule: 'classify.category', why: '太大和太小都會被拒絕，卻是兩個不同的類別：程式可能檢查了下限，卻忘了檢查上限。' },
        ],
      },
      {
        id: 'sa16-x-rules', kind: 'decision-table', scenario: 'sa16-shop-sale', table: 'sale', title: '補完週年慶的決策表',
        statement: '依週年慶的優惠辦法，補完 R1 與 R4 的條件與動作（條件選「－」表示不論這個條件是什麼），讓每一種組合都有規則，而且沒有矛盾。',
        blanks: [{ rule: 'R1' }, { rule: 'R4' }],
        hints: ['R2、R3、R5 已經寫了優惠辦法的哪幾句？剩下哪兩句？', '「不看金額」和「等於沒有輸入」，是在說哪一個條件不重要？'],
        explanation: 'R1 是「會員、有優惠碼、不論金額」→ 8 折；R4 是「不是會員、滿 1000 元、不論優惠碼」→ 9 折。三個條件有 8 種組合，合併成 5 條規則，所以最少要 5 個測試。其中 R1、R4、R5 各合併了兩種組合，最好兩種都測。特別是「不是會員、輸入了優惠碼」：工程師很可能忘了檢查是不是會員，就給了 8 折。',
        mistakes: [
          { answer: { ...fill('R1', '是', '有', '-', 'p80'), ...fill('R4', '否', '沒有', '是', 'p90') }, rule: 'decision.incomplete', why: 'R4 只寫了沒有優惠碼的情況：不是會員、滿 1000 元、又輸入優惠碼的人，就沒有規則可以查。這種組合也要測試。' },
          { answer: { ...fill('R1', '-', '有', '-', 'p80'), ...fill('R4', '否', '-', '是', 'p90') }, rule: 'decision.contradiction', why: 'R1 沒有寫要是會員：不是會員的人輸入優惠碼，同時符合 R1 的 8 折與 R4 的 9 折。' },
          { answer: { ...fill('R1', '是', '有', '-', 'p80'), ...fill('R4', '否', '-', '是', 'p85') }, rule: 'decision.differs', why: '85 折是會員滿 1000 元才有的，不是會員只有 9 折。' },
        ],
      },
      {
        id: 'sa16-x-branches', kind: 'matrix', scenario: 'sa16-shop-branch', title: '四個測試走過哪些分支？',
        statement: '依算運費的流程，替每個測試勾出它走過的分支。填完之後看看：四個測試都通過了，有沒有哪一條分支，沒有任何測試走過？',
        rows: [{ id: 'T1', label: 'T1 會員 350 元' }, { id: 'T2', label: 'T2 非會員 350 元' }, { id: 'T3', label: 'T3 非會員 800 元' }, { id: 'T4', label: 'T4 會員 299 元' }],
        columns: [{ id: 'A1', label: 'A 是會員' }, { id: 'A0', label: 'A 不是會員' }, { id: 'B1', label: 'B 滿門檻' }, { id: 'B0', label: 'B 沒滿門檻' }, { id: 'C1', label: 'C 離島' }, { id: 'C0', label: 'C 不是離島' }],
        values: [{ id: 'x', label: '✓' }],
        rules: [
          ...['A', 'B', 'C'].map(x => ({ rule: 'count' as const, label: `每個測試經過判斷 ${x}，剛好走其中一條`, per: 'row' as const, value: 'x', min: 1, max: 1, of: [`${x}1`, `${x}0`] })),
          ...CELLS.filter(key => !(key in TAKEN)).map(key => ({ rule: 'cell' as const, label: '沒有走過的分支，不要打勾', row: key.split('|')[0], column: key.split('|')[1], value: 'x', must: false })),
        ],
        reference: TAKEN,
        hints: ['一次看一個測試，從步驟 1 走到步驟 4，每個判斷只會走其中一條。', '門檻不是固定的：會員是 300 元，不是會員是 500 元。'],
        explanation: '同樣是 350 元，T1 是會員，門檻 300 元，滿了；T2 不是會員，門檻 500 元，沒滿。四個測試走過六條分支裡的五條，分支涵蓋率是 5 ÷ 6，大約 83%。沒走過的是「離島」：如果那一步寫成「運費改成 100 元」，而不是再加 100 元，這四個測試全部都還是通過。只要把任何一個測試改成送到離島，涵蓋率就是 100%；改 T2 或 T4 更好，因為原本就有運費，才看得出是「加上」還是「換成」。',
        mistakes: [
          { answer: { ...without(TAKEN, 'T1|B1'), 'T1|B0': 'x' }, rule: 'matrix.cell', why: 'T1 當成沒滿門檻：會員的門檻是 300 元，350 元已經滿了。' },
          { answer: { ...without(TAKEN, 'T2|B0'), 'T2|B1': 'x' }, rule: 'matrix.cell', why: 'T2 不是會員，門檻是 500 元，350 元沒有滿。' },
          { answer: without(TAKEN, 'T1|C0', 'T2|C0', 'T3|C0', 'T4|C0'), rule: 'matrix.count', why: '沒有寫「否則」，不代表沒有這條分支：不是離島，也是判斷 C 的一個結果，四個測試都走過。' },
        ],
      },
      {
        id: 'sa16-x-report', kind: 'table', scenario: 'sa16-shop-report', title: '讀懂涵蓋率報告',
        statement: '依網路書店的報告，算出兩個分支涵蓋率，並找出分支涵蓋率最低的模組。',
        blanks: [
          { id: 'discount', label: '折扣模組的分支涵蓋率（%）', query: { query: 'ratio', of: { query: 'cell', table: 'report', column: '走過的分支', where: [{ column: '模組', op: '==', value: '折扣' }] }, to: { query: 'cell', table: 'report', column: '全部的分支', where: [{ column: '模組', op: '==', value: '折扣' }] }, percent: true, decimals: 0 } },
          { id: 'all', label: '四個模組合計的分支涵蓋率（%）', query: { query: 'ratio', of: { query: 'sum', table: 'report', column: '走過的分支' }, to: { query: 'sum', table: 'report', column: '全部的分支' }, percent: true, decimals: 0 } },
          { id: 'lowest', label: '分支涵蓋率最低的模組', query: { query: 'rank', table: 'report', by: { column: '分支涵蓋率（%）' }, order: 'asc', label: '模組', position: 1 } },
        ],
        hints: ['分支涵蓋率是走過的分支除以全部的分支，不要用到敘述的數字。', '合計要把四個模組走過的分支加起來，除以全部的分支加起來，不是把四個百分比平均。'],
        explanation: '折扣模組走過 6 條、一共 8 條，是 75%。合計走過 40 條、一共 50 條，是 80%。最低的是付款，只有 9 ÷ 14，大約 64%，但它的敘述涵蓋率卻是 100%：每一行都執行過，仍有五條分支沒走過，多半是「不成立」的那一邊，例如刷卡沒有被拒絕過。付款又是風險很高的地方，應該先補它。',
        mistakes: [
          { answer: { discount: '95', all: '97', lowest: '運費' }, rule: 'value.wrong', why: '用了敘述的數字算。敘述涵蓋率都很高，看不出付款有五條分支沒走過。' },
          { answer: { discount: '75', all: '79', lowest: '付款' }, rule: 'value.wrong', why: '把四個模組的百分比直接平均：訂單的分支比較多，應該占比較大的份量。' },
          { answer: { discount: '75', all: '80', lowest: '折扣' }, rule: 'value.wrong', why: '折扣走過的分支數最少，但它的分支本來就只有 8 條。比的是比率，付款是 9 ÷ 14。' },
        ],
      },
      {
        id: 'sa16-x-tdd', kind: 'order', scenario: 'sa16-shop-fix', title: '用 TDD 修正一個錯誤',
        statement: '把修正錯誤的六個步驟，依先後排好。',
        items: ['o1', 'o2', 'o3', 'o4', 'o5', 'o6'],
        before: [['o5', 'o2'], ['o2', 'o6'], ['o6', 'o4'], ['o4', 'o1'], ['o1', 'o3']],
        hints: ['紅、綠、重構：先看到測試失敗，再修改程式，最後整理。', '還沒有確認問題是什麼，就寫得出測試嗎？'],
        explanation: '先確認問題真的存在，再寫測試，執行它、看到它失敗（紅），然後修改程式讓它通過（綠），接著整理程式（重構），最後推送，讓 CI 跑完全部的測試。這個新的測試會一直留著，以後有人又把「滿」改成「超過」，CI 馬上就會發現。',
        mistakes: [
          { answer: { order: 'o5,o4,o2,o6,o1,o3' }, rule: 'order.before', why: '先改程式才寫測試：這時候測試一執行就通過，不可能看到失敗，也就不知道它抓不抓得到這個錯誤。' },
          { answer: { order: 'o5,o2,o6,o1,o4,o3' }, rule: 'order.before', why: '測試還是失敗的時候就整理程式：改壞了什麼也看不出來。要先修好，再在測試通過的保護下整理。' },
          { answer: { order: 'o2,o6,o5,o4,o1,o3' }, rule: 'order.before', why: '還沒確認問題就寫測試：也許客人用的是舊的優惠辦法，這個測試就寫錯了。' },
        ],
      },
    ],
  },
};
