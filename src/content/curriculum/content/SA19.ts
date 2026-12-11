import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * SA19 軟體維護與演進. A program lesson (recording what an untested program does, comparing it with its rewrite, and
 * searching for what a change affects, in four languages) with case-analysis beside it (§14.1a, 1): the four types of
 * maintenance, a change request's order, code smells, an impact matrix (CA1) and technical debt (CA7's derived columns).
 *
 * The examples are the library's fines; the exercises are a sports center's bookings, so no example shows an answer.
 * The program exercise's starter is the center's own program, its price written three times: it passes the first sample
 * and the old rules, and the change request needs it written once. Impact on a diagram is SA12's and SA13's (MD6); here
 * it is also the paper, the tests and the people. What is whose rule: section sa19-rules. Every figure is illustrative.
 */
const TYPE_ANSWER = { m1: 'corrective', m2: 'adaptive', m3: 'perfective', m4: 'preventive', m5: 'adaptive', m6: 'perfective', m7: 'corrective', m8: 'preventive' };
const SMELL_ANSWER = { k1: 'magic', k2: 'copy', k3: 'name', k4: 'long', k5: 'dead', k6: 'copy', k7: 'name', k8: 'dead' };
/** Which parts each change affects: whatever uses the changed part, directly or through another. */
const IMPACT = {
  'booking|A': 'x', 'desk|A': 'x', 'phone|A': 'x', 'report|A': 'x', 'sign|A': 'x',
  'booking|B': 'x', 'desk|B': 'x', 'phone|B': 'x', 'screen|B': 'x',
};
const PARTS = ['booking', 'desk', 'phone', 'screen', 'report', 'sign'], CHANGES = ['A', 'B', 'C'];
const without = (answer: Record<string, string>, ...keys: string[]) => Object.fromEntries(Object.entries(answer).filter(([k]) => !keys.includes(k)));

export const SA19: LessonContent = {
  lessonId: 'SA19',
  motivation: '圖書館的系統上線兩年了。館長說：「罰款從每天 2 元改成 3 元，十分鐘就好吧？」工程師找到那一行，改了一個數字，換上正式的主機。隔天，自助借書機收 3 元，櫃台收 2 元，月報表的總額怎麼算都不對。原來同一條規則，程式裡寫了好幾份。想再改，卻沒有人敢動：寫這段程式的人已經離職，沒有文件，也沒有測試。這一課教你怎麼照顧一個已經在用的系統：分清楚為什麼要改、先算出改了會影響誰、把難懂的程式一小步一小步整理好，也學會說明「現在不整理，以後要付多少代價」。',
  sections: [
    {
      id: 'sa19-why', title: '上線之後，才是最長的一段',
      blocks: [
        { type: 'p', text: '做一個系統也許半年，用它卻可能用上十年。上線之後的修改都叫維護（maintenance）。這個詞容易讓人想到替機器上油，可是軟體不會生鏽，放著不動，明天還是跟今天一樣。要維護的原因是別的東西在變：法規改了、手機換新的版本、讀者想要新的功能，或是藏了兩年的錯誤今天才被發現。' },
        { type: 'p', text: 'Lehman 從 1970 年代起觀察大型的軟體，整理出幾條規律。其中兩條，今天的工程師還是天天遇到：' },
        { type: 'list', items: [
          '一直有人用的軟體必須一直改，不然會越來越不合用。',
          '越改會越複雜，除非特別花力氣去整理它。',
        ] },
        { type: 'p', text: '第一條說的是為什麼要改，第二條說的是為什麼越來越難改。這一課的前半談「改什麼、影響誰」，後半談「怎麼讓它不要越來越難改」。' },
      ],
    },
    {
      id: 'sa19-types', title: '四種維護：看的是為什麼要改',
      blocks: [
        { type: 'p', text: '維護依照原因分成四種。同樣是改一行程式，原因不同，緊急的程度和該找誰決定也不同：' },
        { type: 'table', head: ['種類', '為什麼要改', '圖書館的例子'], rows: [
          ['修正性維護（corrective）', '現在就是錯的：做出來的和規定不一樣', '每年跨年那一天，逾期天數多算 365 天'],
          ['適應性維護（adaptive）', '程式沒有錯，是外面變了', '學校換了新的登入系統，圖書館要跟著改才能登入'],
          ['完善性維護（perfective）', '現在是對的，想要更好用、更快、更多', '讀者想在手機上看到還剩幾天到期'],
          ['預防性維護（preventive）', '現在沒事，但是不先處理，以後會出事', '罰款的規則寫了好幾份，先合成一份'],
        ] },
        { type: 'p', text: '判斷時依序問三個問題。第一，現在的結果和規定一樣嗎？不一樣，是外面變了（適應性），還是本來就寫錯（修正性）？第二，結果都對，那是有人想要新的東西嗎？是的話，就是完善性。第三，沒有人要求，只是先防範以後的麻煩，就是預防性。' },
        { type: 'callout', tone: 'note', title: '「壞了」不一定是修正性', text: '換了登入系統之後，大家都進不去，看起來像是程式壞了。可是程式和上線那天一樣，變的是學校。分清楚這一點很實際：修正性的問題，要回頭找當初為什麼沒測到；適應性的問題，要問下次能不能早一點知道外面要變。' },
        { type: 'p', text: '一座運動中心用了三年的場地租借系統，這個月收到了八件要改的事。它們各是哪一種維護？' },
        { type: 'example', id: 'sa19-gym-requests' },
      ],
    },
    {
      id: 'sa19-request', title: '變更請求：先登記，再決定',
      blocks: [
        { type: 'p', text: '想改系統的人很多，有人打電話，有人在走廊上攔住工程師。誰先開口就先做誰的，重要的事會被蓋過去，也沒有人記得為什麼改成這樣。所以每一件事都先寫成一張變更請求（change request），再照同一個流程走：' },
        { type: 'table', head: ['步驟', '做什麼', '留下什麼'], rows: [
          ['登記', '寫下要改什麼、為什麼、誰提的', '一個編號，之後都用它指這件事'],
          ['分析影響', '找出要改哪些地方、會影響誰、要花多少時間', '清單與估計的時間'],
          ['決定', '同意、不同意，或是排到以後', '決定與理由'],
          ['修改', '在分支上改，並替新的行為寫測試', '和編號連在一起的提交'],
          ['重跑測試', '以前的測試全部再跑一次（SA16 的回歸測試）', '測試的結果'],
          ['發布與確認', '換上新版本，請提出的人確認', '這張請求可以關閉了'],
        ] },
        { type: 'p', text: '順序有道理：先分析影響才決定，因為「只是改一個數字」聽起來很便宜，要知道它會動到四個地方，才算得出值不值得。也先決定才動手，因為做到一半才說不要，時間就白花了。' },
        { type: 'p', text: '負責決定的可以是一個人，也可以是一個小組，常叫變更控制委員會（change control board，CCB）。SA18 的組態管理裡，「控制」那一項做的就是這件事。只有一種情況可以先修再補手續：系統停擺了。這種緊急變更修好之後，還是要把登記、分析與測試補齊。' },
        { type: 'p', text: '運動中心要改收費的辦法，這張請求的編號是 CR-21。下面是它從提出到完成的七件事，順序打亂了。' },
        { type: 'example', id: 'sa19-gym-cr' },
      ],
    },
    {
      id: 'sa19-impact', title: '影響分析：改這裡，哪裡會動？',
      blocks: [
        { type: 'p', text: '影響分析從一個問題開始：誰用到它？圖書館的系統有這些部分：' },
        { type: 'example', id: 'sa19-lib-uses' },
        { type: 'p', text: '要改的是罰款規則。直接用到它的有借還服務與月報表。可是還沒有完：櫃台畫面、自助借書機與催還郵件都用到借還服務，借還服務算出來的罰款變了，它們顯示的金額也會變。所以要往回一路找，找到沒有新的為止。方向別弄反：是「用到它的」受影響，不是「它用到的」。' },
        { type: 'p', text: '這正是在圖上找「走得到的點」，只是箭頭要倒著走。下面的程式用廣度優先搜尋（BFS）做這件事，數字是隔了幾層：' },
        { type: 'example', id: 'sa19-c-impact' },
        { type: 'p', text: '找到的是「要檢查」的清單，不是「一定要改」的清單。櫃台畫面只是把金額印出來，檢查過也許不必改。寧可多檢查一個，也不要漏掉一個。SA12 與 SA13 的圖也會列出改動的影響，原理一樣。' },
        { type: 'p', text: '不過，圖上只看得到程式。還有四樣東西常被忘記：' },
        { type: 'list', items: [
          '資料：已經存在資料庫裡、照舊規則算的罰款，要不要重算？',
          '文件：使用手冊、網站的說明、貼在牆上的價目表。',
          '測試：哪些測試的預期結果要跟著改？',
          '人：櫃台的館員什麼時候知道？讀者問起來，要怎麼回答？',
        ] },
        { type: 'p', text: '運動中心也有一張「誰用到誰」的表，其中一列不是程式，是一張紙。' },
        { type: 'example', id: 'sa19-gym-uses' },
      ],
    },
    {
      id: 'sa19-smell', title: '程式碼異味：還沒壞，但是聞得出來',
      blocks: [
        { type: 'p', text: '有些程式算得完全正確，卻讓人一看就不想改。這種跡象叫程式碼異味（code smell）：它不是錯誤，測試也測不出來，只是提醒你這裡可能有設計上的問題。常見的五種：' },
        { type: 'table', head: ['異味', '看起來像什麼', '為什麼麻煩', '怎麼整理'], rows: [
          ['重複的程式', '同一段出現在好幾個地方', '改一個漏一個，一開始的罰款就是這樣', '抽成一個函式'],
          ['做太多事的函式', '一個函式好幾百行', '想看懂一件事，要先看完全部', '一件事抽成一個函式'],
          ['看不懂的名稱', '`f`、`data2`、`flag`', '每次讀都要重新猜一次', '改成說得出意思的名稱'],
          ['魔術數字', '突然出現的 `100`、`0.9`', '不知道它是什麼，也不知道別處的 100 是不是同一個', '取一個名稱，例如 `MAX_FINE`'],
          ['沒有人用的程式', '被註解掉的舊程式、再也不會執行的分支', '讀的人以為它還有用，不敢動它', '刪掉，版本控制裡找得回來'],
        ] },
        { type: 'p', text: '異味不等於一定要改。一段很醜但三年沒有人碰過的程式，整理它沒有好處；一段普通的程式，如果每個禮拜都要改，就值得先整理。' },
        { type: 'p', text: '運動中心的新工程師讀了一遍程式，記下八個發現：' },
        { type: 'example', id: 'sa19-gym-smells' },
      ],
    },
    {
      id: 'sa19-record', title: '沒有測試的舊程式：先記下它現在怎麼做',
      blocks: [
        { type: 'p', text: 'SA11 說過，重構之前先要有測試。可是圖書館這段算罰款的程式沒有測試，也沒有文件，連「正確的結果應該是多少」都問不到人。這種程式常被叫做遺留程式（legacy code）。這時候不要問它「應該」做什麼，先記下它「現在」做什麼：餵給它各種輸入，把輸出抄下來，當成測試。這叫特徵測試（characterization test）。' },
        { type: 'example', id: 'sa19-c-record' },
        { type: 'p', text: '前面七行都合理，最後一行卻很意外：地圖（map）逾期九天，罰款是 0 元。因為程式只認得書和 DVD，其他的一律不罰。這是故意的，還是忘了？不知道。重要的是：這是系統現在真正的行為，也許有人已經靠它做事了。' },
        { type: 'callout', tone: 'warning', title: '發現錯誤，先記下來，不要順手改', text: '整理到一半發現疑似錯誤，很容易想順手修好。可是這樣一來，前後的結果不一樣，你就分不清是修好了，還是整理的時候改壞了。把它登記成另一張變更請求，等整理完再處理。' },
      ],
    },
    {
      id: 'sa19-steps', title: '一小步一小步重構',
      blocks: [
        { type: 'p', text: '重構（refactoring）是不改變行為、只改善內部的結構（SA11）。有了特徵測試，就可以開始。圖書館的做法是一步一步來，每一步都跑一次測試：' },
        { type: 'list', ordered: true, items: [
          '改名稱：`f` 改成 `late_fee`，`t`、`d`、`s` 改成種類、天數、是不是教職員。',
          '替數字取名稱：2 元、100 元、3 天各是什麼。',
          '抽出重複的部分：四段「乘以單價、超過上限就用上限」合成一段。',
          '拿掉一層一層的 `if`：不用罰的天數，先扣掉再算。',
        ] },
        { type: 'p', text: '輸入不多的時候，還有一個更有力的辦法：舊的先不要刪，把新舊兩份放在一起，用很多輸入比對。下面的程式比對了 378 種情況：' },
        { type: 'example', id: 'sa19-c-compare' },
        { type: 'p', text: '第一次改寫時，工程師想「不認得的就當成書吧」，結果 117 種情況不一樣，第一個就是地圖。人看起來很合理的改寫，比對一下馬上露出馬腳。第二次照著舊的行為寫，一個也沒有差。至於地圖到底該不該罰，另外提一張變更請求，讓館長決定。' },
        { type: 'p', text: '整理好之後，罰款從 2 元改成 3 元，就真的只要改一個數字了。這也是重構最常見的時機：要加新功能之前，先把那個地方整理到「好加」的樣子，再加。兩件事分開提交，出事時才查得出是哪一件造成的。' },
      ],
    },
    {
      id: 'sa19-debt', title: '技術債：現在省下的，以後要付利息',
      blocks: [
        { type: 'p', text: '開學前一天，工程師把罰款的程式複製了一份，貼到自助借書機裡。這樣最快，也趕上了。可是從此以後，每次改規則都要多改一個地方。Ward Cunningham 把這件事比喻成借錢，叫做技術債（technical debt）：' },
        { type: 'table', head: ['借錢', '技術債'], rows: [
          ['本金', '現在把它整理好，要花多少時間'],
          ['利息', '不整理，以後每個月多花多少時間'],
          ['還債', '重構、補測試、把手動的工作自動化'],
        ] },
        { type: 'p', text: '借錢不一定是壞事：為了趕上開學先借一筆，知道自己借了多少、打算什麼時候還，這是決定。麻煩的是不知道自己在借，或是知道了卻從來不還。把本金與利息估出來，就能排出先還哪一筆：' },
        { type: 'example', id: 'sa19-lib-debt' },
        { type: 'p', text: '「回本」是本金除以利息：花 12 小時整理罰款的規則，每個月省下 6 小時，兩個月就賺回來了。舊報表的程式最難懂，要花 30 小時，可是幾乎沒有人碰它，每個月只省 1 小時，要兩年半才回本。所以最醜的不一定最該先整理，要看利息。' },
        { type: 'p', text: '錢要慢慢還，技術債也一樣。常見的三種辦法：' },
        { type: 'list', items: [
          '順手還：改到哪裡，就把那裡整理得比原來乾淨一點。這叫童子軍規則。',
          '固定還：每個 Sprint 留一部分的時間，例如兩成，專門還債。',
          '一次還：排一個專門的 Sprint。效果大，但是那兩週沒有新功能，要先說服決定的人。',
        ] },
        { type: 'p', text: '說服的時候，不要說「程式很醜」，要說「這裡每個月多花我們 16 小時，花 40 小時就能解決」。' },
        { type: 'p', text: '運動中心也列出了自己的技術債。' },
        { type: 'example', id: 'sa19-gym-debt' },
      ],
    },
    {
      id: 'sa19-end', title: '重構、重寫，還是退役',
      blocks: [
        { type: 'p', text: '程式實在太難改的時候，總有人提議：「不如整個重寫吧！」重寫很吸引人，也很危險：舊程式雖然醜，裡面有好幾年累積下來的特殊情況，每一條都是某次出錯之後補上的。重寫的人不知道這些，就會把同樣的錯再犯一次；而且重寫的半年裡，舊系統還是要一直維護。' },
        { type: 'table', head: ['做法', '適合', '要小心'], rows: [
          ['重構', '大多數的情況；行為是對的，只是難改', '沒有測試就不要開始'],
          ['一塊一塊換掉', '系統太大、技術太舊；新的蓋好一塊，就接手一塊', '新舊並存的期間，兩邊的資料要一致'],
          ['整個重寫', '系統很小，或是原來的技術已經沒有人支援', '舊的特殊情況要先用特徵測試記下來'],
          ['退役', '已經沒有人用，或是有現成的可以買', '資料要保存多久、誰還在用，都要先查清楚'],
        ] },
        { type: 'p', text: '「一塊一塊換掉」的精神，和 SA18 的分階段轉換一樣：每次只冒一小塊的風險。退役也是維護的一部分，而且是最常被忘記的一部分：沒有人用的系統還開著，就還要付主機的錢，也還會有安全的漏洞。' },
      ],
    },
    {
      id: 'sa19-rules', title: '哪些是標準，哪些是經驗',
      blocks: [
        { type: 'p', text: '這一課的內容來自不同的地方，有的書寫法會不一樣：' },
        { type: 'table', head: ['內容', '誰說的', '要知道的事'], rows: [
          ['四種維護', '國際標準 ISO/IEC/IEEE 14764', '2022 年版把「增加新功能」另外分成第五種（additive）；本課還是放在完善性'],
          ['重構算哪一種維護', '各家不同', '本課的分法：沒有人要求、先防範以後的麻煩，就算預防性；也有書把它歸在完善性'],
          ['變更請求的步驟', '各單位自己訂', '本課的流程；步驟的名稱可以不同，先分析再決定、先決定再動手是共同的道理'],
          ['Lehman 的規律、程式碼異味、技術債', '經驗與比喻', '用來提醒和溝通，不是公式；小時數都是估計的'],
          ['影響的範圍', '本課的規則', '直接或間接用到，就列入檢查；實際上要不要改，看了才知道'],
        ] },
        { type: 'callout', tone: 'tip', title: '帶走一句話', text: '改之前問三件事：為什麼改？誰會受影響？我怎麼知道沒有改壞？' },
      ],
    },
  ],
  examples: [
    {
      id: 'sa19-c-impact', title: '改一個部分，影響誰？', description: '`USES` 記下誰用到誰。從要改的部分出發，倒著找用到它的，再找用到那些的，直到沒有新的。`loan 1` 表示借還服務直接用到，`desk 2` 表示櫃台畫面隔了一層。櫃台畫面沒有人用到，改它不影響別人。',
      output: 'fine: loan 1, report 1, desk 2, kiosk 2, mail 2\ncatalog: loan 1, web 1, desk 2, kiosk 2, mail 2\ndesk: nothing else',
      code: {
        'C++': code`#include <iostream>
#include <map>
#include <string>
#include <utility>
#include <vector>

// 誰用到誰：左邊用到右邊
const std::vector<std::pair<std::string, std::string>> USES = {
    {"desk", "loan"}, {"kiosk", "loan"}, {"loan", "fine"}, {"loan", "catalog"},
    {"report", "fine"}, {"mail", "loan"}, {"web", "catalog"}};

void printAffected(const std::string& changed) {
    std::map<std::string, int> distance = {{changed, 0}};
    std::vector<std::string> queue = {changed};
    // 一邊走一邊把新找到的排到後面，沒有新的就停
    for (std::size_t i = 0; i < queue.size(); ++i) {
        const std::string part = queue[i];
        for (const auto& [user, used] : USES) {
            if (used == part && distance.count(user) == 0) {
                distance[user] = distance[part] + 1;
                queue.push_back(user);
            }
        }
    }
    std::cout << changed << ":";
    if (queue.size() == 1) std::cout << " nothing else";
    for (std::size_t i = 1; i < queue.size(); ++i) {
        std::cout << (i == 1 ? " " : ", ") << queue[i] << " " << distance[queue[i]];
    }
    std::cout << "\n";
}

int main() {
    for (const std::string part : {"fine", "catalog", "desk"}) printAffected(part);
    return 0;
}`,
        Python: code`# 誰用到誰：左邊用到右邊
USES = [("desk", "loan"), ("kiosk", "loan"), ("loan", "fine"), ("loan", "catalog"),
        ("report", "fine"), ("mail", "loan"), ("web", "catalog")]


def affected(changed):
    distance = {changed: 0}
    queue = [changed]
    i = 0
    while i < len(queue):  # 一邊走一邊把新找到的排到後面，沒有新的就停
        part = queue[i]
        i += 1
        for user, used in USES:
            if used == part and user not in distance:
                distance[user] = distance[part] + 1
                queue.append(user)
    return [f"{part} {distance[part]}" for part in queue[1:]]


for part in ["fine", "catalog", "desk"]:
    print(f"{part}:", ", ".join(affected(part)) or "nothing else")`,
        Java: code`import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Main {
    // 誰用到誰：左邊用到右邊
    static final String[][] USES = {
        {"desk", "loan"}, {"kiosk", "loan"}, {"loan", "fine"}, {"loan", "catalog"},
        {"report", "fine"}, {"mail", "loan"}, {"web", "catalog"}};

    static List<String> affected(String changed) {
        Map<String, Integer> distance = new HashMap<>(Map.of(changed, 0));
        List<String> queue = new ArrayList<>(List.of(changed));
        List<String> found = new ArrayList<>();
        // 一邊走一邊把新找到的排到後面，沒有新的就停
        for (int i = 0; i < queue.size(); i++) {
            String part = queue.get(i);
            for (String[] use : USES) {
                if (use[1].equals(part) && !distance.containsKey(use[0])) {
                    distance.put(use[0], distance.get(part) + 1);
                    queue.add(use[0]);
                    found.add(use[0] + " " + distance.get(use[0]));
                }
            }
        }
        return found;
    }

    public static void main(String[] args) {
        for (String part : new String[]{"fine", "catalog", "desk"}) {
            List<String> found = affected(part);
            System.out.println(part + ": " + (found.isEmpty() ? "nothing else" : String.join(", ", found)));
        }
    }
}`,
        JavaScript: code`// 誰用到誰：左邊用到右邊
const USES = [["desk", "loan"], ["kiosk", "loan"], ["loan", "fine"], ["loan", "catalog"],
              ["report", "fine"], ["mail", "loan"], ["web", "catalog"]];

function affected(changed) {
    const distance = new Map([[changed, 0]]), queue = [changed];
    // 一邊走一邊把新找到的排到後面，沒有新的就停
    for (let i = 0; i < queue.length; i++) {
        const part = queue[i];
        for (const [user, used] of USES) {
            if (used === part && !distance.has(user)) {
                distance.set(user, distance.get(part) + 1);
                queue.push(user);
            }
        }
    }
    return queue.slice(1).map(part => part + " " + distance.get(part));
}

for (const part of ["fine", "catalog", "desk"]) {
    console.log(part + ": " + (affected(part).join(", ") || "nothing else"));
}`,
      },
    },
    {
      id: 'sa19-c-record', title: '先記下舊程式現在怎麼做', description: '`f` 的三個參數是種類、逾期天數、是不是教職員。先別急著改它：挑幾組輸入，把現在的結果抄下來。書每天 2 元、最多 100 元，DVD 每天 10 元、最多 300 元，教職員前 3 天不罰，都看得出來；最後一行的地圖卻是 0 元。',
      output: 'book 5 reader -> 10\nbook 5 staff -> 4\nbook 60 reader -> 100\ndvd 2 reader -> 20\ndvd 2 staff -> 0\ndvd 40 staff -> 300\nbook -2 reader -> 0\nmap 9 reader -> 0',
      code: {
        'C++': code`#include <iostream>
#include <string>

// 逾期罰款。能用，也算得對，可是沒有人敢改
int f(const std::string& t, int d, bool s) {
    if (t == "book") {
        if (s) {
            if (d > 3) {
                int x = (d - 3) * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                int x = d * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        }
    }
    if (t == "dvd") {
        if (s) {
            if (d > 3) {
                int x = (d - 3) * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                int x = d * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        }
    }
    return 0;
}

struct Case {
    std::string t;
    int d;
    bool s;
};

int main() {
    // 不知道「應該」是多少，就先記下「現在」是多少
    const Case cases[] = {{"book", 5, false}, {"book", 5, true}, {"book", 60, false}, {"dvd", 2, false},
                          {"dvd", 2, true}, {"dvd", 40, true}, {"book", -2, false}, {"map", 9, false}};
    for (const Case& c : cases) {
        std::cout << c.t << " " << c.d << (c.s ? " staff" : " reader") << " -> " << f(c.t, c.d, c.s) << "\n";
    }
    return 0;
}`,
        Python: code`# 逾期罰款。能用，也算得對，可是沒有人敢改
def f(t, d, s):
    if t == "book":
        if s:
            if d > 3:
                x = (d - 3) * 2
                if x > 100:
                    x = 100
                return x
            else:
                return 0
        else:
            if d > 0:
                x = d * 2
                if x > 100:
                    x = 100
                return x
            else:
                return 0
    if t == "dvd":
        if s:
            if d > 3:
                x = (d - 3) * 10
                if x > 300:
                    x = 300
                return x
            else:
                return 0
        else:
            if d > 0:
                x = d * 10
                if x > 300:
                    x = 300
                return x
            else:
                return 0
    return 0


# 不知道「應該」是多少，就先記下「現在」是多少
cases = [("book", 5, False), ("book", 5, True), ("book", 60, False), ("dvd", 2, False),
         ("dvd", 2, True), ("dvd", 40, True), ("book", -2, False), ("map", 9, False)]
for t, d, s in cases:
    print(t, d, "staff" if s else "reader", "->", f(t, d, s))`,
        Java: code`public class Main {
    // 逾期罰款。能用，也算得對，可是沒有人敢改
    static int f(String t, int d, boolean s) {
        if (t.equals("book")) {
            if (s) {
                if (d > 3) {
                    int x = (d - 3) * 2;
                    if (x > 100) x = 100;
                    return x;
                } else {
                    return 0;
                }
            } else {
                if (d > 0) {
                    int x = d * 2;
                    if (x > 100) x = 100;
                    return x;
                } else {
                    return 0;
                }
            }
        }
        if (t.equals("dvd")) {
            if (s) {
                if (d > 3) {
                    int x = (d - 3) * 10;
                    if (x > 300) x = 300;
                    return x;
                } else {
                    return 0;
                }
            } else {
                if (d > 0) {
                    int x = d * 10;
                    if (x > 300) x = 300;
                    return x;
                } else {
                    return 0;
                }
            }
        }
        return 0;
    }

    record Case(String t, int d, boolean s) {}

    public static void main(String[] args) {
        // 不知道「應該」是多少，就先記下「現在」是多少
        Case[] cases = {new Case("book", 5, false), new Case("book", 5, true), new Case("book", 60, false), new Case("dvd", 2, false),
                        new Case("dvd", 2, true), new Case("dvd", 40, true), new Case("book", -2, false), new Case("map", 9, false)};
        for (Case c : cases) {
            System.out.println(c.t() + " " + c.d() + (c.s() ? " staff" : " reader") + " -> " + f(c.t(), c.d(), c.s()));
        }
    }
}`,
        JavaScript: code`// 逾期罰款。能用，也算得對，可是沒有人敢改
function f(t, d, s) {
    if (t === "book") {
        if (s) {
            if (d > 3) {
                let x = (d - 3) * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                let x = d * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        }
    }
    if (t === "dvd") {
        if (s) {
            if (d > 3) {
                let x = (d - 3) * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                let x = d * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        }
    }
    return 0;
}

// 不知道「應該」是多少，就先記下「現在」是多少
const cases = [["book", 5, false], ["book", 5, true], ["book", 60, false], ["dvd", 2, false],
               ["dvd", 2, true], ["dvd", 40, true], ["book", -2, false], ["map", 9, false]];
for (const [t, d, s] of cases) {
    console.log(t + " " + d + (s ? " staff" : " reader") + " -> " + f(t, d, s));
}`,
      },
    },
    {
      id: 'sa19-c-compare', title: '新的和舊的，比對 378 種情況', description: '三種東西（書、DVD、地圖）、兩種身分、逾期 -2 天到 60 天，一共 378 種。舊的一個字也不改，新的整理過；兩邊都算一次，數數看有幾個不一樣，並印出第一個。',
      output: 'first try: 117 of 378 differ, first: map 1 was 0, now 2\nsecond try: 0 of 378 differ',
      code: {
        'C++': code`#include <algorithm>
#include <iostream>
#include <string>

// 舊的：照抄，一個字也不改
int oldFee(const std::string& t, int d, bool s) {
    if (t == "book") {
        if (s) {
            if (d > 3) {
                int x = (d - 3) * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                int x = d * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        }
    }
    if (t == "dvd") {
        if (s) {
            if (d > 3) {
                int x = (d - 3) * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                int x = d * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        }
    }
    return 0;
}

const int STAFF_FREE_DAYS = 3;

struct Rate {
    int perDay, most;
};
const Rate BOOK = {2, 100}, DVD = {10, 300};

int capped(const Rate& rate, int days, bool isStaff) {
    const int charged = std::max(0, days - (isStaff ? STAFF_FREE_DAYS : 0));
    return std::min(charged * rate.perDay, rate.most);
}

// 第一次改寫：不認得的，就當成書吧
int firstTry(const std::string& kind, int days, bool isStaff) {
    return capped(kind == "dvd" ? DVD : BOOK, days, isStaff);
}

// 第二次改寫：不認得的不罰，和舊的一樣。該不該罰，另外提一張變更請求
int secondTry(const std::string& kind, int days, bool isStaff) {
    if (kind == "book") return capped(BOOK, days, isStaff);
    if (kind == "dvd") return capped(DVD, days, isStaff);
    return 0;
}

void compare(const std::string& name, int (*newFee)(const std::string&, int, bool)) {
    int cases = 0, different = 0;
    std::string first;
    for (const std::string kind : {"book", "dvd", "map"}) {
        for (const bool isStaff : {false, true}) {
            for (int days = -2; days <= 60; ++days) {
                const int before = oldFee(kind, days, isStaff), after = newFee(kind, days, isStaff);
                ++cases;
                if (before == after) continue;
                if (++different == 1) first = ", first: " + kind + " " + std::to_string(days) + " was " + std::to_string(before) + ", now " + std::to_string(after);
            }
        }
    }
    std::cout << name << ": " << different << " of " << cases << " differ" << first << "\n";
}

int main() {
    compare("first try", firstTry);
    compare("second try", secondTry);
    return 0;
}`,
        Python: code`# 舊的：照抄，一個字也不改
def old_fee(t, d, s):
    if t == "book":
        if s:
            if d > 3:
                x = (d - 3) * 2
                if x > 100:
                    x = 100
                return x
            else:
                return 0
        else:
            if d > 0:
                x = d * 2
                if x > 100:
                    x = 100
                return x
            else:
                return 0
    if t == "dvd":
        if s:
            if d > 3:
                x = (d - 3) * 10
                if x > 300:
                    x = 300
                return x
            else:
                return 0
        else:
            if d > 0:
                x = d * 10
                if x > 300:
                    x = 300
                return x
            else:
                return 0
    return 0


STAFF_FREE_DAYS = 3
RATES = {"book": (2, 100), "dvd": (10, 300)}  # 種類：每天幾元、最多幾元


def capped(rate, days, is_staff):
    per_day, most = rate
    charged = max(0, days - (STAFF_FREE_DAYS if is_staff else 0))
    return min(charged * per_day, most)


def first_try(kind, days, is_staff):
    # 第一次改寫：不認得的，就當成書吧
    return capped(RATES.get(kind, RATES["book"]), days, is_staff)


def second_try(kind, days, is_staff):
    # 第二次改寫：不認得的不罰，和舊的一樣。該不該罰，另外提一張變更請求
    return capped(RATES[kind], days, is_staff) if kind in RATES else 0


def compare(name, new_fee):
    cases = different = 0
    first = ""
    for kind in ["book", "dvd", "map"]:
        for is_staff in [False, True]:
            for days in range(-2, 61):
                before, after = old_fee(kind, days, is_staff), new_fee(kind, days, is_staff)
                cases += 1
                if before != after:
                    different += 1
                    if different == 1:
                        first = f", first: {kind} {days} was {before}, now {after}"
    print(f"{name}: {different} of {cases} differ{first}")


compare("first try", first_try)
compare("second try", second_try)`,
        Java: code`import java.util.Map;

public class Main {
    // 舊的：照抄，一個字也不改
    static int oldFee(String t, int d, boolean s) {
        if (t.equals("book")) {
            if (s) {
                if (d > 3) {
                    int x = (d - 3) * 2;
                    if (x > 100) x = 100;
                    return x;
                } else {
                    return 0;
                }
            } else {
                if (d > 0) {
                    int x = d * 2;
                    if (x > 100) x = 100;
                    return x;
                } else {
                    return 0;
                }
            }
        }
        if (t.equals("dvd")) {
            if (s) {
                if (d > 3) {
                    int x = (d - 3) * 10;
                    if (x > 300) x = 300;
                    return x;
                } else {
                    return 0;
                }
            } else {
                if (d > 0) {
                    int x = d * 10;
                    if (x > 300) x = 300;
                    return x;
                } else {
                    return 0;
                }
            }
        }
        return 0;
    }

    static final int STAFF_FREE_DAYS = 3;

    record Rate(int perDay, int most) {}

    static final Map<String, Rate> RATES = Map.of("book", new Rate(2, 100), "dvd", new Rate(10, 300));

    static int capped(Rate rate, int days, boolean isStaff) {
        int charged = Math.max(0, days - (isStaff ? STAFF_FREE_DAYS : 0));
        return Math.min(charged * rate.perDay(), rate.most());
    }

    // 第一次改寫：不認得的，就當成書吧
    static int firstTry(String kind, int days, boolean isStaff) {
        return capped(RATES.getOrDefault(kind, RATES.get("book")), days, isStaff);
    }

    // 第二次改寫：不認得的不罰，和舊的一樣。該不該罰，另外提一張變更請求
    static int secondTry(String kind, int days, boolean isStaff) {
        return RATES.containsKey(kind) ? capped(RATES.get(kind), days, isStaff) : 0;
    }

    interface Fee {
        int of(String kind, int days, boolean isStaff);
    }

    static void compare(String name, Fee newFee) {
        int cases = 0, different = 0;
        String first = "";
        for (String kind : new String[]{"book", "dvd", "map"}) {
            for (boolean isStaff : new boolean[]{false, true}) {
                for (int days = -2; days <= 60; days++) {
                    int before = oldFee(kind, days, isStaff), after = newFee.of(kind, days, isStaff);
                    cases++;
                    if (before == after) continue;
                    if (++different == 1) first = ", first: " + kind + " " + days + " was " + before + ", now " + after;
                }
            }
        }
        System.out.println(name + ": " + different + " of " + cases + " differ" + first);
    }

    public static void main(String[] args) {
        compare("first try", Main::firstTry);
        compare("second try", Main::secondTry);
    }
}`,
        JavaScript: code`// 舊的：照抄，一個字也不改
function oldFee(t, d, s) {
    if (t === "book") {
        if (s) {
            if (d > 3) {
                let x = (d - 3) * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                let x = d * 2;
                if (x > 100) x = 100;
                return x;
            } else {
                return 0;
            }
        }
    }
    if (t === "dvd") {
        if (s) {
            if (d > 3) {
                let x = (d - 3) * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        } else {
            if (d > 0) {
                let x = d * 10;
                if (x > 300) x = 300;
                return x;
            } else {
                return 0;
            }
        }
    }
    return 0;
}

const STAFF_FREE_DAYS = 3;
const RATES = new Map([["book", { perDay: 2, most: 100 }], ["dvd", { perDay: 10, most: 300 }]]);

function capped(rate, days, isStaff) {
    const charged = Math.max(0, days - (isStaff ? STAFF_FREE_DAYS : 0));
    return Math.min(charged * rate.perDay, rate.most);
}

// 第一次改寫：不認得的，就當成書吧
function firstTry(kind, days, isStaff) {
    return capped(RATES.get(kind) ?? RATES.get("book"), days, isStaff);
}

// 第二次改寫：不認得的不罰，和舊的一樣。該不該罰，另外提一張變更請求
function secondTry(kind, days, isStaff) {
    return RATES.has(kind) ? capped(RATES.get(kind), days, isStaff) : 0;
}

function compare(name, newFee) {
    let cases = 0, different = 0, first = "";
    for (const kind of ["book", "dvd", "map"]) {
        for (const isStaff of [false, true]) {
            for (let days = -2; days <= 60; days++) {
                const before = oldFee(kind, days, isStaff), after = newFee(kind, days, isStaff);
                cases++;
                if (before === after) continue;
                if (++different === 1) first = ", first: " + kind + " " + days + " was " + before + ", now " + after;
            }
        }
    }
    console.log(name + ": " + different + " of " + cases + " differ" + first);
}

compare("first try", firstTry);
compare("second try", secondTry);`,
      },
    },
  ],
  quiz: [
    {
      id: 'sa19-q-kind', prompt: '圖書館的系統把閏年的 2 月 29 日算錯，那一天還書的人都被多罰一天。這個錯從上線第一天就在，今年才碰到。把它改對，是哪一種維護？',
      options: ['適應性維護，因為日期變了', '預防性維護，因為明年不會再錯', '修正性維護，因為結果和規定不一樣', '完善性維護，因為讀者會更滿意'],
      answer: 2, explanation: '現在算出來的和規定不一樣，而且是當初就寫錯，所以是修正性。日曆本來就有閏年，不算外面變了。改好以後當然不會再錯，也會讓人滿意，但分類看的是為什麼要改。',
    },
    {
      id: 'sa19-q-adapt', prompt: '簡訊公司公告：三個月後停用舊的連線方式。圖書館的催還通知現在一切正常。改用新的連線方式，是哪一種維護？',
      options: ['適應性維護，因為外面的環境變了', '修正性維護，因為再不改就會壞', '完善性維護，因為新的連線比較好', '不算維護，因為現在沒有問題'],
      answer: 0, explanation: '程式沒有寫錯，也沒有人要求更多功能，是合作的公司變了。現在還沒壞，不代表不用改：提早知道，就能從容地改。上線之後的修改都是維護。',
    },
    {
      id: 'sa19-q-first', prompt: '館長說：「把罰款上限從 100 元改成 200 元，改一個數字而已，今天就換上去吧。」照變更請求的流程，登記之後的下一步是什麼？',
      options: ['先改程式，改完再看有沒有問題', '分析會影響哪些地方、要花多久', '直接拒絕，罰款不能隨便改', '先請所有的館員投票'],
      answer: 1, explanation: '先分析影響，才能決定要不要做、什麼時候做。看起來只有一個數字，可能寫在好幾個地方，也可能寫在網站的說明和牆上的公告裡。改完才看，出事的時候已經來不及了。',
    },
    {
      id: 'sa19-q-reach', prompt: '「成績單」用到「成績計算」，「獎學金審核」用到「成績單」，「成績計算」用到「課程資料」。要修改「成績計算」，哪些部分應該檢查？',
      options: ['只有「成績單」', '「成績單」與「課程資料」', '全部都要', '「成績單」與「獎學金審核」'],
      answer: 3, explanation: '往回找用到它的：「成績單」直接用到，「獎學金審核」透過成績單間接用到。「課程資料」是它用到的，箭頭的方向相反，改「成績計算」不會影響課程資料。',
    },
    {
      id: 'sa19-q-smell', prompt: '下列哪一段話說的是程式碼異味，而不是錯誤？',
      options: ['會員的九折算成了八折', '按下「取消」之後，畫面整個當掉', '折扣算得都對，但是同一段程式寫在五個地方', '輸入負的時數，系統還是照樣收費'],
      answer: 2, explanation: '異味是「結果對，但是結構有麻煩」的跡象。五份一樣的程式，今天都對，可是下次改折扣很容易漏掉一份。其他三個的結果都不對，是錯誤。',
    },
    {
      id: 'sa19-q-refactor', prompt: '下列哪一件事是重構？',
      options: ['把兩百行的函式拆成五個，所有測試的結果都和以前一樣', '把查詢改快，順便多顯示一欄資料', '把算錯的運費改對', '換一種程式語言，重新寫一個新版本'],
      answer: 0, explanation: '重構只改善結構，不改變行為。多顯示一欄是加功能，改對運費是修錯誤，這兩件事都會讓結果不同。換語言整個重新寫，是重寫，風險大得多。',
    },
    {
      id: 'sa19-q-legacy', prompt: '你接手一段算獎金的程式：沒有測試、沒有文件，寫的人離職了，但是每個月都算得出來。你要整理它，第一件事做什麼？',
      options: ['照獎金辦法重新寫一份，比較快', '先把變數改成看得懂的名稱', '先用很多輸入執行它，把現在的結果記下來當測試', '先請主管找回原來寫的人'],
      answer: 2, explanation: '沒有測試，改壞了也不會知道，連改名稱都可能出錯。先把現在的行為記下來（特徵測試），之後每一步都能比對。照辦法重新寫，會漏掉程式裡累積的特殊情況。',
    },
    {
      id: 'sa19-q-found', prompt: '你正在重構薪資程式，發現它把加班費少算了一元。應該怎麼做？',
      options: ['順手改對，反正是錯的', '登記成另一張變更請求，這次先保持原來的結果', '假裝沒看到，重構不能改變行為', '停止重構，把所有程式退回去'],
      answer: 1, explanation: '混在一起做，新舊的結果不一樣時，分不清是修好了還是改壞了。先登記，重構完再修，兩件事分開。但也不能當作沒看到：少算加班費是真的錯誤，要讓人知道。',
    },
    {
      id: 'sa19-q-interest', prompt: '一段難懂的報表程式，整理要 30 小時，整理好每個月可以省 5 小時。這個系統再四個月就要退役了。該不該整理？',
      options: ['該，難懂的程式都應該整理', '該，30 小時之後每個月都省 5 小時', '不該，技術債本來就不用還', '不該，四個月只能省 20 小時，不到 30 小時'],
      answer: 3, explanation: '四個月省 5 × 4 ＝ 20 小時，比要花的 30 小時少，還不回來。技術債要不要還，看的是還要用多久、多常改到它，不是看它醜不醜。如果系統還要用好幾年，答案就相反了。',
    },
    {
      id: 'sa19-q-regress', prompt: '工程師只改了一行程式，卻要把六百個舊的測試全部重跑。下列哪一個是最好的理由？',
      options: ['規定要跑，所以就跑', '多跑幾次，錯誤會自己消失', '改一個地方，可能影響到想不到的地方', '這樣才能增加測試的涵蓋率'],
      answer: 2, explanation: '這是回歸測試：一行程式可能被很多地方直接或間接用到，影響分析也可能漏掉。重跑同樣的測試，涵蓋率不會增加，錯誤也不會自己消失。',
    },
  ],
  exercises: [
    {
      id: 'sa19-e-fees', title: '先重構，再加上新的收費規則',
      statement: '運動中心的程式有三個指令：報價（quote）、預約（book）、取消（cancel）。起始程式就是他們現在用的版本，每一種語言都能執行，規則是：羽球（badminton）每小時 200 元，網球（tennis）每小時 300 元，會員（yes）打九折；取消時退還費用的 80%；一次可以租 1 到 8 小時。現在館方同意了變更請求 CR-21，有兩項：（一）新增桌球（table），每小時 100 元；（二）一次租滿 3 小時，費用先減 50 元，再打會員的折扣，報價、預約與取消都要照新的算。起始程式把計費寫了三份，直接改很容易漏掉一份。請先重構，讓計費只寫在一個地方，每走一步就用範例一確認沒有改壞，再加上 CR-21。',
      inputFormat: '第一行是一個整數 n；接著 n 行，每行是 `指令 場地 時數 會員`。指令是 `quote`、`book` 或 `cancel`，會員是 `yes` 或 `no`。',
      outputFormat: '依序對每一行輸出一行：`quote 費用`、`booked 費用` 或 `refund 退費`。沒有這種場地，輸出 `unknown court`；有這種場地，但時數不是 1 到 8，輸出 `invalid hours`。最後一行輸出 `total 總額`：預約的費用加起來，減掉退的費用。',
      constraints: ['1 ≤ n ≤ 1000', '時數是 -100 到 100 的整數', '所有的費用與退費剛好都是整數，不必考慮小數'],
      samples: [
        { kind: 'normal', input: '4\nquote badminton 2 no\nbook tennis 1 yes\ncancel tennis 1 yes\nquote squash 1 no', output: 'quote 400\nbooked 270\nrefund 216\nunknown court\ntotal 54', note: '只有舊的規則：網球 1 小時 300 元，會員 270 元，取消退 80% 是 216 元' },
        { kind: 'normal', input: '4\nquote table 3 no\nbook badminton 3 yes\ncancel badminton 3 yes\nbook table 2 no', output: 'quote 250\nbooked 495\nrefund 396\nbooked 200\ntotal 299', note: '羽球 3 小時 600 元，減 50 元再打九折是 495 元；取消退 396 元，不是 432 元' },
      ],
      tests: [
        { kind: 'normal', input: '4\nquote badminton 2 no\nbook tennis 1 yes\ncancel tennis 1 yes\nquote squash 1 no', output: 'quote 400\nbooked 270\nrefund 216\nunknown court\ntotal 54', note: '範例一：舊的規則，起始程式就通過' },
        { kind: 'normal', input: '4\nquote table 3 no\nbook badminton 3 yes\ncancel badminton 3 yes\nbook table 2 no', output: 'quote 250\nbooked 495\nrefund 396\nbooked 200\ntotal 299', note: '範例二：新的規則' },
        { kind: 'normal', input: '6\nquote tennis 3 yes\nbook tennis 3 yes\ncancel tennis 3 yes\nquote badminton 8 no\nbook badminton 8 no\ncancel badminton 8 no', output: 'quote 765\nbooked 765\nrefund 612\nquote 1550\nbooked 1550\nrefund 1240\ntotal 463', note: '報價、預約、取消算的是同一個金額' },
        { kind: 'normal', input: '2\nbook tennis 2 no\ncancel tennis 2 no', output: 'booked 600\nrefund 480\ntotal 120', note: '沒有租滿 3 小時，和以前一樣' },
        { kind: 'edge', input: '4\nquote badminton 2 yes\nquote badminton 3 yes\nbook table 1 yes\nbook table 8 yes', output: 'quote 360\nquote 495\nbooked 90\nbooked 675\ntotal 765', note: '2 小時與 3 小時的交界；最長 8 小時' },
        { kind: 'edge', input: '1\ncancel tennis 8 no', output: 'refund 1880\ntotal -1880', note: '取消別天的預約：總額可以是負的' },
        { kind: 'error', input: '6\nquote squash 0 no\nbook table 0 yes\ncancel tennis 9 no\nbook Table 2 no\nbook tennis -1 yes\nbook tennis 1 no', output: 'unknown court\ninvalid hours\ninvalid hours\nunknown court\ninvalid hours\nbooked 300\ntotal 300', note: '場地與時數都不對時，先說場地；大寫的 Table 不是 table' },
        { kind: 'error', input: '3\nbook gym 3 yes\nquote pool 9 no\ncancel table 12 yes', output: 'unknown court\nunknown court\ninvalid hours\ntotal 0', note: '全部都不接受，總額是 0' },
      ],
      hints: [
        '先不要加新的規則。執行起始程式，輸入範例一，確認它現在是對的，這就是你的特徵測試。',
        '三份計費的程式，除了變數的名稱，其他都一樣。抽成一個函式，收下場地、時數與是不是會員，傳回費用。換掉一份，就跑一次範例一。',
        '檢查場地與時數的程式也有三份，一樣抽出來。場地的單價，最好只寫在一個地方，例如一張對照表。',
        '都只剩一份之後，桌球是加一筆單價，減 50 元是加一個判斷。先減再打折，順序不能反過來。',
      ],
      starter: {
        'C++': code`#include <iostream>
#include <string>

// 運動中心現在的程式：規則沒有變的時候，它是對的
int main() {
    int n, t = 0;
    std::cin >> n;
    while (n-- > 0) {
        std::string c, k, m;
        int h;
        std::cin >> c >> k >> h >> m;
        if (c == "quote") {
            if (k != "badminton" && k != "tennis") std::cout << "unknown court\n";
            else if (h < 1 || h > 8) std::cout << "invalid hours\n";
            else {
                int x = k == "badminton" ? h * 200 : h * 300;
                if (m == "yes") x = x * 90 / 100;
                std::cout << "quote " << x << "\n";
            }
        } else if (c == "book") {
            if (k != "badminton" && k != "tennis") std::cout << "unknown court\n";
            else if (h < 1 || h > 8) std::cout << "invalid hours\n";
            else {
                int a = k == "badminton" ? h * 200 : h * 300;
                if (m == "yes") a = a * 90 / 100;
                t = t + a;
                std::cout << "booked " << a << "\n";
            }
        } else {
            if (k != "badminton" && k != "tennis") std::cout << "unknown court\n";
            else if (h < 1 || h > 8) std::cout << "invalid hours\n";
            else {
                int p = k == "badminton" ? h * 200 : h * 300;
                if (m == "yes") p = p * 90 / 100;
                t = t - p * 80 / 100;
                std::cout << "refund " << p * 80 / 100 << "\n";
            }
        }
    }
    std::cout << "total " << t << "\n";
    return 0;
}`,
        Python: code`# 運動中心現在的程式：規則沒有變的時候，它是對的
n = int(input())
t = 0
for _ in range(n):
    c, k, h, m = input().split()
    h = int(h)
    if c == "quote":
        if k != "badminton" and k != "tennis":
            print("unknown court")
        elif h < 1 or h > 8:
            print("invalid hours")
        else:
            x = h * 200 if k == "badminton" else h * 300
            if m == "yes":
                x = x * 90 // 100
            print("quote", x)
    elif c == "book":
        if k != "badminton" and k != "tennis":
            print("unknown court")
        elif h < 1 or h > 8:
            print("invalid hours")
        else:
            a = h * 200 if k == "badminton" else h * 300
            if m == "yes":
                a = a * 90 // 100
            t = t + a
            print("booked", a)
    else:
        if k != "badminton" and k != "tennis":
            print("unknown court")
        elif h < 1 or h > 8:
            print("invalid hours")
        else:
            p = h * 200 if k == "badminton" else h * 300
            if m == "yes":
                p = p * 90 // 100
            t = t - p * 80 // 100
            print("refund", p * 80 // 100)
print("total", t)`,
        Java: code`import java.util.Scanner;

public class Main {
    // 運動中心現在的程式：規則沒有變的時候，它是對的
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt(), t = 0;
        while (n-- > 0) {
            String c = in.next(), k = in.next();
            int h = in.nextInt();
            String m = in.next();
            if (c.equals("quote")) {
                if (!k.equals("badminton") && !k.equals("tennis")) System.out.println("unknown court");
                else if (h < 1 || h > 8) System.out.println("invalid hours");
                else {
                    int x = k.equals("badminton") ? h * 200 : h * 300;
                    if (m.equals("yes")) x = x * 90 / 100;
                    System.out.println("quote " + x);
                }
            } else if (c.equals("book")) {
                if (!k.equals("badminton") && !k.equals("tennis")) System.out.println("unknown court");
                else if (h < 1 || h > 8) System.out.println("invalid hours");
                else {
                    int a = k.equals("badminton") ? h * 200 : h * 300;
                    if (m.equals("yes")) a = a * 90 / 100;
                    t = t + a;
                    System.out.println("booked " + a);
                }
            } else {
                if (!k.equals("badminton") && !k.equals("tennis")) System.out.println("unknown court");
                else if (h < 1 || h > 8) System.out.println("invalid hours");
                else {
                    int p = k.equals("badminton") ? h * 200 : h * 300;
                    if (m.equals("yes")) p = p * 90 / 100;
                    t = t - p * 80 / 100;
                    System.out.println("refund " + (p * 80 / 100));
                }
            }
        }
        System.out.println("total " + t);
    }
}`,
        JavaScript: code`// 運動中心現在的程式：規則沒有變的時候，它是對的
const w = require("fs").readFileSync(0, "utf8").split(/\s+/).filter(Boolean);
let n = Number(w[0]), i = 1, t = 0;
while (n-- > 0) {
    const c = w[i++], k = w[i++], h = Number(w[i++]), m = w[i++];
    if (c === "quote") {
        if (k !== "badminton" && k !== "tennis") console.log("unknown court");
        else if (h < 1 || h > 8) console.log("invalid hours");
        else {
            let x = k === "badminton" ? h * 200 : h * 300;
            if (m === "yes") x = Math.floor(x * 90 / 100);
            console.log("quote " + x);
        }
    } else if (c === "book") {
        if (k !== "badminton" && k !== "tennis") console.log("unknown court");
        else if (h < 1 || h > 8) console.log("invalid hours");
        else {
            let a = k === "badminton" ? h * 200 : h * 300;
            if (m === "yes") a = Math.floor(a * 90 / 100);
            t = t + a;
            console.log("booked " + a);
        }
    } else {
        if (k !== "badminton" && k !== "tennis") console.log("unknown court");
        else if (h < 1 || h > 8) console.log("invalid hours");
        else {
            let p = k === "badminton" ? h * 200 : h * 300;
            if (m === "yes") p = Math.floor(p * 90 / 100);
            t = t - Math.floor(p * 80 / 100);
            console.log("refund " + Math.floor(p * 80 / 100));
        }
    }
}
console.log("total " + t);`,
      },
      solution: {
        'C++': code`#include <iostream>
#include <map>
#include <string>

// 單價、上限與優惠都只寫在這裡
const std::map<std::string, int> RATES = {{"badminton", 200}, {"tennis", 300}, {"table", 100}};
const int MAX_HOURS = 8, LONG_HOURS = 3, LONG_OFF = 50;

std::string problem(const std::string& court, int hours) {
    if (RATES.count(court) == 0) return "unknown court";
    if (hours < 1 || hours > MAX_HOURS) return "invalid hours";
    return "";
}

// 費用只在這裡算；報價、預約與取消都來問它
int fee(const std::string& court, int hours, bool member) {
    int price = RATES.at(court) * hours;
    if (hours >= LONG_HOURS) price -= LONG_OFF;
    return member ? price * 90 / 100 : price;
}

int main() {
    int n, total = 0;
    std::cin >> n;
    while (n-- > 0) {
        std::string command, court, member;
        int hours;
        std::cin >> command >> court >> hours >> member;
        const std::string error = problem(court, hours);
        if (!error.empty()) {
            std::cout << error << "\n";
            continue;
        }
        const int price = fee(court, hours, member == "yes");
        if (command == "quote") {
            std::cout << "quote " << price << "\n";
        } else if (command == "book") {
            total += price;
            std::cout << "booked " << price << "\n";
        } else {
            const int refund = price * 80 / 100;
            total -= refund;
            std::cout << "refund " << refund << "\n";
        }
    }
    std::cout << "total " << total << "\n";
    return 0;
}`,
        Python: code`# 單價、上限與優惠都只寫在這裡
RATES = {"badminton": 200, "tennis": 300, "table": 100}
MAX_HOURS = 8
LONG_HOURS, LONG_OFF = 3, 50


def problem(court, hours):
    if court not in RATES:
        return "unknown court"
    if hours < 1 or hours > MAX_HOURS:
        return "invalid hours"
    return ""


# 費用只在這裡算；報價、預約與取消都來問它
def fee(court, hours, member):
    price = RATES[court] * hours
    if hours >= LONG_HOURS:
        price -= LONG_OFF
    return price * 90 // 100 if member else price


total = 0
for _ in range(int(input())):
    command, court, hours, member = input().split()
    hours = int(hours)
    error = problem(court, hours)
    if error:
        print(error)
        continue
    price = fee(court, hours, member == "yes")
    if command == "quote":
        print("quote", price)
    elif command == "book":
        total += price
        print("booked", price)
    else:
        refund = price * 80 // 100
        total -= refund
        print("refund", refund)
print("total", total)`,
        Java: code`import java.util.Map;
import java.util.Scanner;

public class Main {
    // 單價、上限與優惠都只寫在這裡
    static final Map<String, Integer> RATES = Map.of("badminton", 200, "tennis", 300, "table", 100);
    static final int MAX_HOURS = 8, LONG_HOURS = 3, LONG_OFF = 50;

    static String problem(String court, int hours) {
        if (!RATES.containsKey(court)) return "unknown court";
        if (hours < 1 || hours > MAX_HOURS) return "invalid hours";
        return "";
    }

    // 費用只在這裡算；報價、預約與取消都來問它
    static int fee(String court, int hours, boolean member) {
        int price = RATES.get(court) * hours;
        if (hours >= LONG_HOURS) price -= LONG_OFF;
        return member ? price * 90 / 100 : price;
    }

    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = in.nextInt(), total = 0;
        while (n-- > 0) {
            String command = in.next(), court = in.next();
            int hours = in.nextInt();
            boolean member = in.next().equals("yes");
            String error = problem(court, hours);
            if (!error.isEmpty()) {
                System.out.println(error);
                continue;
            }
            int price = fee(court, hours, member);
            if (command.equals("quote")) {
                System.out.println("quote " + price);
            } else if (command.equals("book")) {
                total += price;
                System.out.println("booked " + price);
            } else {
                int refund = price * 80 / 100;
                total -= refund;
                System.out.println("refund " + refund);
            }
        }
        System.out.println("total " + total);
    }
}`,
        JavaScript: code`// 單價、上限與優惠都只寫在這裡
const RATES = new Map([["badminton", 200], ["tennis", 300], ["table", 100]]);
const MAX_HOURS = 8, LONG_HOURS = 3, LONG_OFF = 50;

function problem(court, hours) {
    if (!RATES.has(court)) return "unknown court";
    if (hours < 1 || hours > MAX_HOURS) return "invalid hours";
    return "";
}

// 費用只在這裡算；報價、預約與取消都來問它
function fee(court, hours, member) {
    let price = RATES.get(court) * hours;
    if (hours >= LONG_HOURS) price -= LONG_OFF;
    return member ? Math.floor(price * 90 / 100) : price;
}

const [, ...lines] = require("fs").readFileSync(0, "utf8").trim().split("\n");
let total = 0;
for (const line of lines) {
    const [command, court, hours, member] = line.trim().split(/\s+/);
    const error = problem(court, Number(hours));
    if (error) {
        console.log(error);
        continue;
    }
    const price = fee(court, Number(hours), member === "yes");
    if (command === "quote") {
        console.log("quote " + price);
    } else if (command === "book") {
        total += price;
        console.log("booked " + price);
    } else {
        const refund = Math.floor(price * 80 / 100);
        total -= refund;
        console.log("refund " + refund);
    }
}
console.log("total " + total);`,
      },
      judge: 'none',
    },
  ],
  cases: {
    scenarios: [
      {
        id: 'sa19-gym-requests', title: '運動中心：這個月要改的八件事',
        description: '系統用了三年，這個月收到了八件要改的事。',
        cards: [
          { id: 'm1', text: '公告寫會員打九折，系統卻算成九五折，有三位會員來申訴。' },
          { id: 'm2', text: '政府換了電子發票的格式，下個月起不收舊的格式。' },
          { id: 'm3', text: '很多人想在手機上看到今天還有哪些場地空著。' },
          { id: 'm4', text: '場地的編號只留了兩位數，現在用到 87 號，趁還夠用，先改成四位數。' },
          { id: 'm5', text: '櫃台的平板升級了作業系統，原本好好的簽到畫面打不開了。' },
          { id: 'm6', text: '查詢空場地要等六秒，雖然查得到，大家還是希望一秒內就好。' },
          { id: 'm7', text: '晚上十點以後的預約，從上線那天起就記成前一天，上週才有人發現。' },
          { id: 'm8', text: '計費的程式只剩一個人看得懂，趁這個月比較閒，先整理好並補上測試。' },
        ],
      },
      {
        id: 'sa19-gym-cr', title: '運動中心：CR-21 的七件事',
        description: '館方想讓一次租滿 3 小時的人少付 50 元。這張變更請求從提出到完成，一共有七件事。',
        cards: [
          { id: 'r1', text: '館長看過清單與時數，同意排進下個月的版本。' },
          { id: 'r2', text: '寫成變更請求：要改什麼、為什麼、誰提的，編號 CR-21。' },
          { id: 'r3', text: '列出會影響的地方：報價、預約、取消、價目表，估計要 12 小時。' },
          { id: 'r4', text: '在另一條分支上修改程式，並且替新的規則寫測試。' },
          { id: 'r5', text: '把以前所有的測試全部重跑一次，確認沒有改壞別的。' },
          { id: 'r6', text: '一號凌晨換上新的版本，同時換掉牆上的價目表。' },
          { id: 'r7', text: '櫃台確認收費都對了，把 CR-21 標成已完成。' },
        ],
      },
      {
        id: 'sa19-lib-uses', title: '圖書館：誰用到誰',
        description: '每一列說的是：左邊的部分，要靠右邊的部分才能做事。',
        tables: [{
          id: 'uses', title: '圖書館系統的各個部分', head: ['部分', '用到'],
          rows: [
            ['櫃台畫面（desk）', '借還服務'],
            ['自助借書機（kiosk）', '借還服務'],
            ['借還服務（loan）', '罰款規則、館藏資料'],
            ['月報表（report）', '罰款規則'],
            ['催還郵件（mail）', '借還服務'],
            ['查書網頁（web）', '館藏資料'],
            ['罰款規則（fine）', '（沒有）'],
            ['館藏資料（catalog）', '（沒有）'],
          ],
        }],
      },
      {
        id: 'sa19-gym-uses', title: '運動中心：誰用到誰',
        description: '每一列說的是：左邊的部分，要靠右邊的部分才能做事。牆上的價目表是紙本，金額照著計費規則抄。',
        tables: [{
          id: 'uses', title: '運動中心系統的各個部分', head: ['部分', '用到'],
          rows: [
            ['預約服務', '計費規則、場地資料'],
            ['櫃台畫面', '預約服務'],
            ['手機網頁', '預約服務'],
            ['入口的空場看板', '場地資料'],
            ['月報表', '計費規則'],
            ['牆上的價目表', '計費規則'],
            ['計費規則', '（沒有）'],
            ['場地資料', '（沒有）'],
          ],
        }],
      },
      {
        id: 'sa19-gym-smells', title: '運動中心：讀程式的八個發現',
        description: '這些程式執行起來都沒有錯。',
        cards: [
          { id: 'k1', text: '程式裡寫著 `price = price + 80`，沒有說明 80 是什麼。' },
          { id: 'k2', text: '算會員折扣的五行程式，報價、預約、取消各有一份，一模一樣。' },
          { id: 'k3', text: '有一個函式叫 `doIt2`，收下 `a`、`b`、`flag` 三個參數。' },
          { id: 'k4', text: '一個函式從頭到尾四百行：檢查時段、算錢、存檔、寄信，全部都在裡面。' },
          { id: 'k5', text: '傳真預約前年就停了，接收傳真的程式還留著，再也不會執行。' },
          { id: 'k6', text: '判斷「今天是不是假日」的十行程式，從櫃台畫面原封不動貼到手機網頁裡。' },
          { id: 'k7', text: '三個變數叫 `data`、`data2`、`temp`，其實是會員、場地與金額。' },
          { id: 'k8', text: '一段舊程式被註解掉了，旁邊寫著：先留著，說不定以後有用。' },
        ],
      },
      {
        id: 'sa19-lib-debt', title: '圖書館：四筆技術債',
        description: '「還清要」是整理好要花的時間，「每月多花」是不整理的時候，每個月多花的時間。都是示意數字。',
        tables: [{
          id: 'debt', title: '圖書館的技術債', head: ['技術債', '還清要（小時）', '每月多花（小時）'], numeric: ['還清要（小時）', '每月多花（小時）'],
          rows: [
            ['罰款規則寫了好幾份', '12', '6'],
            ['沒有自動的測試', '40', '16'],
            ['每次發布都要手動做', '16', '4'],
            ['沒人看得懂的舊報表', '30', '1'],
          ],
          derive: [{ name: '回本（月）', op: 'div', a: { column: '還清要（小時）' }, b: { column: '每月多花（小時）' }, decimals: 1, show: true }],
        }],
      },
      {
        id: 'sa19-gym-debt', title: '運動中心：五筆技術債',
        description: '「還清要」是整理好要花的時間，「每月多花」是不整理的時候，每個月多花的時間。都是示意數字。',
        tables: [{
          id: 'debt', title: '運動中心的技術債', head: ['代號', '技術債', '還清要（小時）', '每月多花（小時）'], numeric: ['還清要（小時）', '每月多花（小時）'],
          rows: [
            ['D1', '計費規則寫了三份', '10', '5'],
            ['D2', '沒有自動的測試', '48', '12'],
            ['D3', '停用的傳真程式還留著', '20', '1'],
            ['D4', '月報表要手動整理', '9', '6'],
            ['D5', '套件三年沒有更新', '24', '8'],
          ],
          derive: [
            { name: '回本', op: 'div', a: { column: '還清要（小時）' }, b: { column: '每月多花（小時）' }, decimals: 1 },
            { name: '一年的利息', op: 'mul', a: { column: '每月多花（小時）' }, b: { value: '12' }, decimals: 0 },
            { name: '一年淨省', op: 'sub', a: { column: '一年的利息' }, b: { column: '還清要（小時）' }, decimals: 0 },
          ],
        }],
      },
    ],
    exercises: [
      {
        id: 'sa19-x-types', kind: 'classify', scenario: 'sa19-gym-requests', title: '這是哪一種維護？',
        statement: '把運動中心要改的八件事，分到四種維護。',
        items: ['m4', 'm1', 'm6', 'm2', 'm8', 'm5', 'm3', 'm7'],
        categories: [{ id: 'corrective', label: '修正性' }, { id: 'adaptive', label: '適應性' }, { id: 'perfective', label: '完善性' }, { id: 'preventive', label: '預防性' }],
        answer: TYPE_ANSWER,
        hints: ['先找結果和規定不一樣的。再問：是本來就寫錯，還是外面變了？', '剩下的都沒有錯。有人想要更好的，還是沒有人要求、只是先防範？'],
        explanation: '九折算成九五折、晚上的預約記錯日期，都是從一開始就寫錯，是修正性。發票的格式與平板的作業系統，都是外面變了，是適應性。看空場地與查快一點，是有人想要更好，是完善性。編號快用完、程式快沒人懂，現在都還沒事，先處理免得以後出事，是預防性。',
        mistakes: [
          { answer: { ...TYPE_ANSWER, m5: 'corrective' }, rule: 'classify.category', why: '畫面打不開，看起來像程式壞了。可是程式沒有變，變的是平板的作業系統，所以是適應性。' },
          { answer: { ...TYPE_ANSWER, m6: 'corrective' }, rule: 'classify.category', why: '查得到，結果也對，只是大家想要更快。沒有違反任何規定，所以是完善性。' },
          { answer: { ...TYPE_ANSWER, m7: 'preventive' }, rule: 'classify.category', why: '現在的日期就是錯的，只是上週才有人發現，所以是修正性，不是先防範。' },
        ],
      },
      {
        id: 'sa19-x-request', kind: 'order', scenario: 'sa19-gym-cr', title: '排出變更請求的流程',
        statement: '把 CR-21 的七件事，依先後排好。',
        items: ['r5', 'r1', 'r7', 'r3', 'r6', 'r2', 'r4'],
        before: [['r2', 'r3'], ['r3', 'r1'], ['r1', 'r4'], ['r4', 'r5'], ['r5', 'r6'], ['r6', 'r7']],
        hints: ['館長要看什麼，才能決定做不做？', '新版本換上去之前，要先確定什麼？'],
        explanation: '先登記，才有編號可以追蹤；分析了影響，館長才知道要花 12 小時、會動到四個地方；館長同意了，才動手改。改好之後重跑所有的測試，通過了才換上去，最後由櫃台確認、關閉這張請求。',
        mistakes: [
          { answer: { order: 'r2,r1,r3,r4,r5,r6,r7' }, rule: 'order.before', why: '還沒分析就同意：館長看的清單與時數，是分析影響之後才有的。' },
          { answer: { order: 'r2,r3,r4,r1,r5,r6,r7' }, rule: 'order.before', why: '先改再問：如果館長不同意，寫好的程式就白做了。' },
          { answer: { order: 'r2,r3,r1,r4,r6,r5,r7' }, rule: 'order.before', why: '換上去才重跑測試：有錯的話，客人已經碰到了。' },
        ],
      },
      {
        id: 'sa19-x-impact', kind: 'matrix', scenario: 'sa19-gym-uses', title: '三個改動，各要檢查哪些部分？',
        statement: '館方想做三個改動：A 改計費規則，B 改場地資料的格式，C 改手機網頁的版面。依本課的規則，直接或間接用到被改的部分，就要檢查。替每個改動勾出要檢查的部分（被改的那一個不用勾）。',
        rows: [{ id: 'booking', label: '預約服務' }, { id: 'desk', label: '櫃台畫面' }, { id: 'phone', label: '手機網頁' }, { id: 'screen', label: '入口的空場看板' }, { id: 'report', label: '月報表' }, { id: 'sign', label: '牆上的價目表' }],
        columns: [{ id: 'A', label: 'A 改計費規則' }, { id: 'B', label: 'B 改場地資料' }, { id: 'C', label: 'C 改手機網頁' }],
        values: [{ id: 'x', label: '✓' }],
        rules: PARTS.flatMap(row => CHANGES.map(column => `${row}|${column}` in IMPACT
          ? { rule: 'cell' as const, label: `改動 ${column}：直接或間接用到它的部分，都要打勾`, row, column, value: 'x', must: true }
          : { rule: 'cell' as const, label: `改動 ${column}：沒有用到它的部分，不要打勾`, row, column, value: 'x', must: false })),
        reference: IMPACT,
        hints: ['在「用到」那一欄找被改的部分，左邊就是直接用到它的。再拿這些，到「用到」那一欄找一次。', '方向是「用到它的」，不是「它用到的」。可能有一個改動，不影響任何別的部分。'],
        explanation: 'A：預約服務、月報表與價目表直接用到計費規則；櫃台畫面與手機網頁透過預約服務間接用到。B：預約服務與看板直接用到場地資料；櫃台畫面與手機網頁同樣是間接的。C：沒有誰用到手機網頁，所以改它的版面不影響別人。越多人靠它做事的部分，改起來就要越小心。',
        mistakes: [
          { answer: without(IMPACT, 'desk|A', 'phone|A', 'desk|B', 'phone|B'), rule: 'matrix.cell', why: '只找了直接用到的。預約服務算出來的金額變了，顯示它的櫃台畫面與手機網頁也要檢查。' },
          { answer: without(IMPACT, 'sign|A'), rule: 'matrix.cell', why: '忘了牆上的價目表：它不是程式，沒有人會自動更新它，但是客人會看。' },
          { answer: { ...IMPACT, 'booking|C': 'x' }, rule: 'matrix.cell', why: '方向反了：手機網頁用到預約服務，所以預約服務變了會影響網頁；網頁換版面，不影響預約服務。' },
        ],
      },
      {
        id: 'sa19-x-smells', kind: 'classify', scenario: 'sa19-gym-smells', title: '聞到的是哪一種異味？',
        statement: '把新工程師的八個發現，分到五種程式碼異味。',
        items: ['k7', 'k4', 'k2', 'k8', 'k1', 'k5', 'k3', 'k6'],
        categories: [{ id: 'copy', label: '重複的程式' }, { id: 'long', label: '做太多事的函式' }, { id: 'name', label: '看不懂的名稱' }, { id: 'magic', label: '魔術數字' }, { id: 'dead', label: '沒有人用的程式' }],
        answer: SMELL_ANSWER,
        hints: ['先問：同樣的東西出現了幾次？再問：刪掉它，系統會有不同嗎？', '函式或變數的名稱，和直接寫出來的數字，是兩種不同的異味。'],
        explanation: '同一段程式貼到好幾個地方，是重複；前年就停用的、被註解掉的，是沒有人用的程式；四百行的函式做了四件事；`doIt2` 與 `data2` 看不出意思；沒有說明的 80 是魔術數字。判斷假日的程式雖然只有兩份，其中一份改了、另一份忘了，櫃台與手機就會一個說是假日、一個說不是。',
        mistakes: [
          { answer: { ...SMELL_ANSWER, k1: 'name' }, rule: 'classify.category', why: '`price` 這個名稱看得懂，看不懂的是 80：這是魔術數字，替它取一個名稱，例如「夜間加價」，就好了。' },
          { answer: { ...SMELL_ANSWER, k8: 'copy' }, rule: 'classify.category', why: '它已經被註解掉，不會執行，所以是沒有人用的程式。版本控制裡找得回來，可以放心刪。' },
          { answer: { ...SMELL_ANSWER, k6: 'long' }, rule: 'classify.category', why: '十行不長，問題是同樣的十行出現在兩個地方，改一個會忘記另一個。' },
        ],
      },
      {
        id: 'sa19-x-debt', kind: 'table', scenario: 'sa19-gym-debt', title: '先還哪一筆技術債？',
        statement: '回本的月數＝還清要的小時 ÷ 每月多花的小時。回本越快的越先還。依運動中心的資料，填出下面四格。',
        blanks: [
          { id: 'first', label: '最先還的（代號）', query: { query: 'rank', table: 'debt', by: { column: '回本' }, order: 'asc', label: '代號', position: 1 } },
          { id: 'second', label: '第二個還的（代號）', query: { query: 'rank', table: 'debt', by: { column: '回本' }, order: 'asc', label: '代號', position: 2 } },
          { id: 'last', label: '現在最不值得還的（代號）', query: { query: 'rank', table: 'debt', by: { column: '回本' }, order: 'desc', label: '代號', position: 1 } },
          { id: 'net', label: '還清 D5，一年（12 個月）一共淨省幾小時', query: { query: 'cell', table: 'debt', column: '一年淨省', where: [{ column: '代號', op: '==', value: 'D5' }], unit: '小時' } },
        ],
        hints: ['每一列都算一次，例如 D2 是 48 ÷ 12 ＝ 4 個月。', '淨省：一年省下的利息，要先扣掉還清花的時間。'],
        explanation: '回本的月數依序是 D1 兩個月、D2 四個月、D3 二十個月、D4 一個半月、D5 三個月。所以先還 D4，再還 D1；D3 的傳真程式幾乎不礙事，排最後。D5 一年省下 8 × 12 ＝ 96 小時，扣掉還清要的 24 小時，淨省 72 小時。',
        mistakes: [
          { answer: { first: 'D2', second: 'D5', last: 'D3', net: '72' }, rule: 'value.wrong', why: '只看每月多花最多的：D2 的利息最高，可是要花 48 小時才還得清，四個月才回本。' },
          { answer: { first: 'D4', second: 'D1', last: 'D2', net: '72' }, rule: 'value.wrong', why: 'D2 要花的時間最多，但四個月就回本；D3 要二十個月，才是最不值得的。' },
          { answer: { first: 'D4', second: 'D1', last: 'D3', net: '96' }, rule: 'value.wrong', why: '96 小時是一年省下的利息，還沒扣掉還清 D5 花掉的 24 小時。' },
        ],
      },
    ],
  },
};
