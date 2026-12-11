import type { LessonContent } from '../schema';
import type { CaseQuery, ScheduleTask } from '@/lib/case/types';

/**
 * SA17 專案規劃、估算與風險管理. A case-analysis lesson on CA6 (schedules by the critical path method, a team's velocity),
 * with CA1's classifying and ordering and CA7's derived columns for a risk's exposure. The examples are the library's
 * mobile borrowing card (a fixed date: the critical path) and its new catalogue search (an open scope: velocity); the
 * exercises are a dormitory's repair system, so no example shows an exercise's answer.
 *
 * What is whose rule (§14.1a, 3): section sa17-rules tells the widely used terms (PMI's guide), the teams' habits that the
 * Scrum Guide does not ask for (points, poker, velocity) and the lesson's own simplifications apart. Every figure is
 * illustrative. SA03 decides whether a project is worth doing; this lesson plans one that is.
 */

/**
 * The mobile card, worked by hand: A 0–3, B 3–5, C 5–9, E 9–17, G 17–22, I 22–25 is the critical path (25 days); D 5–10
 * and F 10–16 share 1 day of float; H 5–15 has 7. The nine tasks add up to 46 days of work, 11.5 for each of four people.
 */
const CARD: ScheduleTask[] = [
  { id: 'A', name: '訪談館員與讀者', days: 3, after: [] }, { id: 'B', name: '寫需求', days: 2, after: ['A'] }, { id: 'C', name: '設計資料庫', days: 4, after: ['B'] },
  { id: 'D', name: '設計手機畫面', days: 5, after: ['B'] }, { id: 'E', name: '寫借閱服務', days: 8, after: ['C'] }, { id: 'F', name: '寫手機畫面', days: 6, after: ['D'] },
  { id: 'G', name: '整合與測試', days: 5, after: ['E', 'F'] }, { id: 'H', name: '採購掃描器', days: 10, after: ['B'] }, { id: 'I', name: '訓練與上線', days: 3, after: ['G', 'H'] },
];
/**
 * The dormitory's repair system: A 0–2, B 2–5, C 5–9, E 9–15, H 15–19, I 19–21 is the critical path (21 days); D 5–8 and
 * F 8–13 share 2 days of float; G 9–13 has 6. F taking 9 days makes 23, G taking 9 keeps 21, E taking 3 makes 19 (D and F
 * become critical, so three days saved are worth two).
 */
const DORM: ScheduleTask[] = [
  { id: 'A', name: '訪談住宿生', days: 2, after: [] }, { id: 'B', name: '寫需求', days: 3, after: ['A'] }, { id: 'C', name: '設計報修畫面', days: 4, after: ['B'] },
  { id: 'D', name: '設計資料庫', days: 3, after: ['B'] }, { id: 'E', name: '寫報修網頁', days: 6, after: ['C'] }, { id: 'F', name: '寫派工後台', days: 5, after: ['D'] },
  { id: 'G', name: '編操作手冊', days: 4, after: ['C'] }, { id: 'H', name: '系統測試', days: 4, after: ['E', 'F'] }, { id: 'I', name: '訓練與上線', days: 2, after: ['G', 'H'] },
];
const task = (id: string, column: string, unit = '天'): CaseQuery => ({ query: 'cell', table: 'schedule:tasks', column, where: [{ column: '代號', op: '==', value: id }], unit });
const plan = (label: string, column: string): CaseQuery => ({ query: 'cell', table: 'schedule:summary', column, where: [{ column: '情況', op: '==', value: label }], unit: '天' });
const speed = (column: string, unit: string): CaseQuery => ({ query: 'cell', table: 'velocity:summary', column, row: 1, unit });
/** A risk's exposure in days: its chance (a whole percentage) times how late it makes the project, to one decimal. */
const exposure = (show: boolean) => [
  { name: '機率乘影響', op: 'mul' as const, a: { column: '機率（%）' }, b: { column: '影響（天）' }, decimals: 0 },
  { name: '曝險（天）', op: 'div' as const, a: { column: '機率乘影響' }, b: { value: '100' }, decimals: 1, ...show ? { show: true } : {} },
];
const WBS_ANSWER = { w1: 'web', w2: 'office', w3: 'web', w4: 'train', w5: 'none', w6: 'office', w7: 'web', w8: 'train', w9: 'none' };
const ACTIONS = { a1: 'avoid', a2: 'reduce', a3: 'transfer', a4: 'accept', a5: 'reduce', a6: 'avoid', a7: 'transfer', a8: 'accept' };
const DORM_RIGHT = { a: '21', b: '6', c: '10', d: 'A、B、C、E、H、I' };

export const SA17: LessonContent = {
  lessonId: 'SA17',
  motivation: '圖書館要把塑膠借書證換成手機上的「行動借閱證」，開學那天啟用，離現在還有 28 個工作天。九件工作要做的天數加起來是 46 天。館長問：「開學前做得完嗎？」有人說 46 天超過 28 天，來不及；有人說四個人一起做，46 ÷ 4 不到 12 天，綽綽有餘。兩個答案都錯，因為他們都沒有看工作的先後。這一課學怎麼好好回答這個問題：先把要做的事列完整，再算出時程與真正卡住時程的那幾件工作，用團隊過去的速度估算，最後把可能出錯的地方先寫下來、排好先後。',
  sections: [
    {
      id: 'sa17-why', title: '開學前做得完嗎：三個要先回答的問題',
      blocks: [
        { type: 'p', text: 'SA03 的可行性研究回答的是「值不值得做」。決定要做之後，接下來的問題是「怎麼做得完」。專案規劃把它拆成三個問題，這一課的每一節各解決其中一部分：' },
        { type: 'table', head: ['問題', '用什麼回答', '沒回答會怎樣'], rows: [
          ['要做哪些事？', '工作分解結構（WBS）', '快上線了才發現沒有人買掃描器'],
          ['要做多久？', '要徑法與甘特圖；或故事點與速度', '答應了做不到的日期，或白白加班'],
          ['會出什麼事？', '風險登錄表', '每一次出事都是意外，每一次都來不及'],
        ] },
        { type: 'p', text: '估算不是承諾。估算是「依我們現在知道的，大概要多久」，知道得越多就越準；承諾是「我們答應這一天交出來」。把估算直接當成承諾，是專案延誤最常見的起點。好的回答會說出根據，也說出有多不確定，例如「預計 25 天，離開學還有 3 天的緩衝，最擔心的是館員會再改畫面」。這一課結束時，你就說得出這句話是怎麼來的。' },
      ],
    },
    {
      id: 'sa17-wbs', title: '要做哪些事：工作分解結構',
      blocks: [
        { type: 'p', text: '工作分解結構（Work Breakdown Structure，WBS）把專案要交出來的東西，一層一層拆小，拆到每一塊都能估算、能交給一個人或一個小組負責為止。最下面的一塊叫做工作包（work package）。' },
        { type: 'example', id: 'sa17-card-wbs' },
        { type: 'list', items: [
          '拆的是交付物，用名詞寫：寫「借閱服務」，不寫「努力寫程式」。交付物做好了，看得到也驗收得了。',
          '100% 規則：每一塊拆出來的小塊，合起來剛好等於原來的那一塊。少了，會有事情沒人做；多了，表示做了不在範圍裡的事。',
          '拆到哪裡為止？常見的經驗是一個工作包大約幾天到兩週。再大，估不準；再小，光是管理這張表就花掉一堆時間。',
        ] },
        { type: 'p', text: 'WBS 最大的用處是讓人看見漏掉的東西。寫程式的人列工作，常常只列出寫程式；把交付物全部攤開來看，才會想到還有掃描器要買、館員要訓練。反過來，WBS 上沒有的就是不做。有人說「順便把座位預約也做一做」，答案是先改範圍、重新估算，而不是默默塞進去。' },
        { type: 'callout', tone: 'warning', title: 'WBS 不是時程', text: 'WBS 的編號 1.1、1.2 只表示誰屬於誰，不是先後。哪一件先做、哪些可以同時做，要到下一節才決定。把「第一週」「第二週」當成 WBS 的第一層，是最常見的錯誤：那是時程，看不出有沒有漏掉東西。' },
        { type: 'p', text: '換你試試看。學生宿舍要做一個報修系統，下面是會議上提出來的東西，後面的練習要把它們放進 WBS：' },
        { type: 'example', id: 'sa17-dorm-wbs' },
      ],
    },
    {
      id: 'sa17-cpm', title: '要做多久：要徑法',
      blocks: [
        { type: 'p', text: '把每個工作包變成一件或幾件工作，替每一件估出天數，再問一句：「開始做它之前，哪些工作一定要先做完？」那些就是它的前置工作。行動借閱證有九件：' },
        { type: 'table', head: ['代號', '工作', '天數', '前置工作'], rows: CARD.map(t => [t.id, t.name, String(t.days), t.after.join('、') || '（沒有）']) },
        { type: 'p', text: '要徑法（Critical Path Method，CPM）算兩趟。第一趟由前往後，算最早什麼時候能做：A 從第 0 天做到第 3 天，B 接著做到第 5 天。B 做完之後，C、D、H 可以同時開始，所以時間不能直接相加。G 要等 E 和 F 都做完；E 在第 17 天完成，F 在第 16 天，取晚的那一個，G 就從第 17 天開始。這樣一路算到 I，總工期是 25 天。' },
        { type: 'p', text: '第二趟由後往前，算最晚什麼時候非做不可。I 最晚要在第 25 天完成，所以第 22 天一定要開始，G 最晚第 22 天完成、第 17 天開始，F 也就最晚第 17 天完成、第 11 天開始。F 最早第 10 天就能開始，最晚可以拖到第 11 天，中間這 1 天叫做總浮時（total float）：晚這麼多，整個專案也不會晚。' },
        { type: 'p', text: '浮時是 0 的工作一天都不能晚。它們由頭到尾連成的那一條路，就是要徑（critical path），這裡是 A → B → C → E → G → I。總工期就是要徑的長度，所以館長的答案是 25 天，比開學早 3 天。下面的範例列出全部的結果。' },
        { type: 'example', id: 'sa17-card' },
        { type: 'callout', tone: 'note', title: '人夠不夠，要另外檢查', text: '要徑法只看工作的先後，假設每件工作要開始時都有人做。行動借閱證同一時間最多做三件工作，四個人夠用。如果兩件同時進行的工作都要同一個人做，就得排隊，真正的時程會比算出來的長。' },
      ],
    },
    {
      id: 'sa17-gantt', title: '看懂甘特圖，回答「如果」',
      blocks: [
        { type: 'p', text: '上一節最後的圖是甘特圖（Gantt chart）：橫軸是日子，一件工作一條，條的長度是天數。它讓人一眼看出什麼時候、哪些工作同時在進行。本課的圖還用顏色與 ★ 標出要徑，用虛線標出浮時。甘特圖最有用的時候，是計畫改變的時候。把範例裡「其他情況」的四列讀一遍：' },
        { type: 'table', head: ['如果', '結果', '為什麼'], rows: [
          ['E 寫借閱服務多 3 天', '專案晚 3 天', 'E 在要徑上，它晚幾天，專案就晚幾天'],
          ['H 採購掃描器多 3 天', '專案不會晚', 'H 有 7 天的浮時，用掉 3 天，還剩 4 天'],
          ['D 設計手機畫面多 3 天', '專案晚 2 天', 'D 只有 1 天浮時，多出來的 2 天就拖到專案；要徑也換成經過 D、F 的那一條'],
          ['E 寫借閱服務少 3 天', '專案只早 1 天', 'E 變快之後，D、F 那一條成了最長的，要徑換了'],
        ] },
        { type: 'list', items: [
          '想提早完成，只有縮短要徑上的工作才有用。而且縮到某個程度要徑就會換人，再縮下去也不會更快。',
          '浮時是同一條路上共用的。D 和 F 的浮時都寫著 1 天，其實是同一天：D 用掉了，F 就沒有了。',
          '要徑會變。每隔幾天用實際的進度重算一次，才知道現在該盯著誰。',
        ] },
        { type: 'p', text: '非提早不可時，有兩種做法。一種是趕工（crashing），替要徑上的工作加人或加班，花的是錢。另一種是快速跟進（fast tracking），把原本先後做的工作改成同時做，例如資料庫還沒設計完就開始寫程式，冒的是重做的風險。' },
        { type: 'callout', tone: 'warning', title: '加人不一定比較快', text: '八天的工作，兩個人不一定四天做完。新來的人要有人教，人越多，要溝通的事也越多。布魯克斯（Frederick Brooks）在《人月神話》裡提醒，軟體專案已經落後時再加人，往往只會更晚。能切開、不必互相等待的工作，加人才有用。' },
        { type: 'p', text: '宿舍報修系統的九件工作與三種「如果」在下面。後面的練習要你自己算：總工期多久、誰在要徑上、計畫改變時會晚幾天。' },
        { type: 'example', id: 'sa17-dorm' },
      ],
    },
    {
      id: 'sa17-points', title: '需求還會變：故事點與規劃撲克',
      blocks: [
        { type: 'p', text: '行動借閱證的內容很清楚、日期固定，適合用要徑法。圖書館的另一個專案「新版館藏查詢」就不同：做出一部分，給讀者試用，再決定下一步，一年後要做什麼，現在沒有人說得出來。SA02 的 Scrum 團隊用另一種方式估算：不估每件工作要幾天，只估每則使用者故事有多大。' },
        { type: 'p', text: '大小的單位叫故事點（story point），看的是工作量、複雜度與不確定的程度，合起來給一個數字。數字是比出來的：先挑一則大家都熟的小故事當作 2 點，其他的和它比。常用的數字是 1、2、3、5、8、13，越大間隔越寬，因為越大的故事越估不準，分辨 12 和 13 沒有意義。' },
        { type: 'table', head: ['故事', '和參考故事比', '點數'], rows: [
          ['身為讀者，我想依書名查館藏', '參考故事', '2'],
          ['身為讀者，我想只看現在借得到的書', '多一個條件，大一點', '3'],
          ['身為讀者，我想在地圖上看到書在哪個書架', '要整理全館書架的位置，大很多', '8'],
          ['身為讀者，我想用一句話描述想看的書', '誰都沒做過，說不準', '13，先拆小再估'],
        ] },
        { type: 'p', text: '點數由做事的人一起估，常用的方法是規劃撲克（planning poker）：每個人手上一副寫著點數的牌，看完故事各出一張。牌要先蓋著，等所有人都選好才一起翻，這樣就不會跟著第一個開口的人走。有一次團隊估「在手機上顯示借閱證」，三個人出 3，一個人出 8。出 8 的人說：「地下室收不到訊號，沒有網路時也要能顯示。」其他人都沒想到。大家再出一次牌，都是 5。估算最大的收穫常常不是那個數字，而是估不一樣時的那段對話。' },
        { type: 'callout', tone: 'warning', title: '一點等於幾天？', text: '不要換算。點數只能和同一個團隊的其他故事比。甲團隊的 5 點可能是乙團隊的 13 點，所以點數不能拿來比較團隊，更不能拿來打個人的考績：一旦這樣做，大家就會把點數越估越大。' },
        { type: 'p', text: '宿舍報修系統上線後，團隊也改用故事點。下面六件事是一輪規劃撲克會做的，順序打亂了，後面的練習要排好：' },
        { type: 'example', id: 'sa17-poker' },
      ],
    },
    {
      id: 'sa17-velocity', title: '用速度預測：還要幾個 Sprint',
      blocks: [
        { type: 'p', text: '一個 Sprint 結束時，把真正完成的故事的點數加起來，就是這個 Sprint 完成的點數；做到一半的不算。最近幾個 Sprint 的平均叫做速度（velocity）。新版館藏查詢的團隊做了五個 Sprint，還剩 120 點：' },
        { type: 'example', id: 'sa17-search' },
        { type: 'p', text: '最近三個 Sprint 完成 17、24、22 點，平均 21 點。120 ÷ 21 大約是 5.7，所以還要 6 個 Sprint：剩下一點點，也要用掉一個 Sprint。第一個 Sprint 只有 12 點，那時團隊剛組成，現在已經不是那樣了，所以不拿來算。' },
        { type: 'p', text: '只說「6 個」會讓人以為很確定。把範圍也算出來：如果每個 Sprint 都像最好的那次（24 點），要 5 個；都像最差的那次（17 點），要 8 個。所以回答館長時應該說：「大約 6 個 Sprint，也就是十二週；可能是 5 到 8 個。」以後每做完一個 Sprint 就重算一次，範圍會越來越小。' },
        { type: 'list', items: [
          '速度是量出來的，不是訂出來的。主管要求「下一次做到 30 點」，團隊只會把每則故事的點數估大一點。',
          '故事會增加。剩餘點數每個月多出 20 點，就要一起算進去。',
          '有人請假、換人、放長假的 Sprint，速度會變。預測時要說清楚假設了什麼。',
        ] },
        { type: 'p', text: '宿舍團隊也做了五個 Sprint，還剩 150 點。後面的練習要估算還要幾個 Sprint：' },
        { type: 'example', id: 'sa17-dorm-team' },
      ],
    },
    {
      id: 'sa17-risk', title: '會出什麼事：風險登錄表',
      blocks: [
        { type: 'p', text: '風險（risk）是還沒發生、可能發生、發生了會影響目標的事。已經發生的不叫風險，叫問題（issue），要馬上處理。風險登錄表（risk register）把風險一條一條寫下來，趁還沒發生時決定怎麼辦。寫的時候說清楚三件事：因為什麼、可能發生什麼、結果會怎樣。「時程很趕」不是風險，「供應商缺貨（因為），掃描器可能晚十天到（發生什麼），上線會晚三天（結果）」才是。' },
        { type: 'p', text: '風險那麼多，先處理哪一個？把機率和影響相乘，得到曝險（risk exposure）。這裡的影響用「整個專案會晚幾天」計算：' },
        { type: 'example', id: 'sa17-card-risks' },
        { type: 'p', text: '看第四列：掃描器晚十天到，為什麼影響只有 3 天？因為 H 有 7 天的浮時，前 7 天不會拖到專案。沒有先算要徑，就會高估這件事，把力氣花錯地方。再看第三列：有人離職的影響最大，但機率只有 10%，曝險反而排第三。只看機率，或只看影響，都會排錯。' },
        { type: 'p', text: '五個風險的曝險合計 5.9 天。平均來說，專案會被拖慢將近 6 天，緩衝卻只有 3 天，什麼都不做，很可能趕不上開學。所以要選一種方法回應，從曝險最高的開始：' },
        { type: 'table', head: ['回應', '做什麼', '用在行動借閱證'], rows: [
          ['避免（avoid）', '改變計畫，讓這件事不可能發生', '不自己存讀者資料，直接查圖書館系統，就不會有欄位對不起來的問題'],
          ['減輕（mitigate）', '降低機率，或降低影響', '第一週就拿畫面的草圖給館員看，上線前才說要改的機會就小多了'],
          ['轉移（transfer）', '把損失交給別人承擔，通常要付錢', '和供應商約定，晚到貨要免費借我們備用的掃描器'],
          ['接受（accept）', '記下來，不改計畫；或留一點緩衝，發生了再用', '訓練的教室借不到，就改到閱覽室，不另外準備'],
        ] },
        { type: 'p', text: '每個風險再加上兩欄：誰負責盯著它，以及看到什麼就要動手（例如「第 8 天還沒收到出貨通知」）。每週或每個 Sprint 重看一次：沒事了的劃掉，新的加進來。登錄表寫完就收進抽屜，等於沒寫。' },
        { type: 'p', text: '最後是宿舍報修系統的風險，以及團隊想到的應對。後面的練習要算曝險、排先後，並看出每個做法是哪一種回應：' },
        { type: 'example', id: 'sa17-dorm-risks' },
        { type: 'example', id: 'sa17-dorm-actions' },
      ],
    },
    {
      id: 'sa17-rules', title: '通行的做法與本課的規則',
      blocks: [
        { type: 'p', text: '這一課的名詞來自不同的地方，和別人討論前先弄清楚是哪一種。' },
        { type: 'table', head: ['種類', '例子', '可以怎麼說'], rows: [
          ['專案管理通行的名詞', 'WBS、100% 規則、要徑、總浮時、四種回應', '出自 PMI 的《PMBOK 指南》這類教材，大家的意思大致相同；指南的回應還多一種「往上呈報」'],
          ['敏捷團隊的習慣', '故事點、規劃撲克、速度', '很多團隊在用，但《Scrum 指南》沒有規定，不用也可以叫 Scrum'],
          ['經驗法則', '工作包幾天到兩週、用最近三個 Sprint', '可以依團隊調整'],
          ['本課的規則', '從第 0 天算、只有「做完才能開始」', '為了能用手算而簡化'],
        ] },
        { type: 'p', text: '本課的時程從第 0 天開始，工作之間只有一種關係：前一件做完，後一件才能開始，中間不等待。實際的專案軟體還有另外三種關係，例如「兩件要一起開始」，也能設定「油漆完要等兩天才乾」這種延遲。機率與影響，本課用數字相乘；很多團隊只分高、中、低，查表決定，意思是一樣的。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'sa17-q-wbs', prompt: '下列哪一種拆法最適合當作「校刊網站」專案的 WBS 第一層？',
      options: ['第一週、第二週、第三週、第四週', '小明的工作、小華的工作、小美的工作', '網站、文章內容、編輯使用手冊', '努力寫程式、認真測試、準時上線'],
      answer: 2, explanation: 'WBS 拆的是要交出來的東西，用名詞寫，合起來剛好是整個專案。按週拆是時程，按人拆是分工，兩種都看不出有沒有漏掉東西；「努力」「準時」是態度，驗收不了。',
    },
    {
      id: 'sa17-q-scope', prompt: '專案做到一半，行銷組說：「順便加一個抽獎頁面吧，很簡單。」WBS 上沒有抽獎頁面。下列哪一個處理最恰當？',
      options: ['先估算它對時程與成本的影響，由有權決定範圍的人決定要不要改計畫', '很簡單就先做，反正不會花多少時間', '一律拒絕，計畫訂了就不能再改', '把它放進「其他」這個工作包，不必告訴別人'],
      answer: 0, explanation: 'WBS 上沒有的就是不在範圍裡。要加可以，但要看過影響、由有權的人決定，再更新計畫。默默塞進去，時程會在沒有人知道的情況下變長；一律拒絕則可能錯過真正值得做的改變。',
    },
    {
      id: 'sa17-q-add', prompt: '一個專案有十件工作，天數加起來是 60 天，團隊有五個人。專案最快要多久？',
      options: ['60 天，因為每一件都要做', '12 天，因為 60 ÷ 5 ＝ 12', '看天數最長的那一件', '不知道，還要看工作的先後關係'],
      answer: 3, explanation: '可以同時做的工作不必相加，不能同時做的工作也不會因為人多就變快，所以一定要知道先後。60 天是全部排成一列時最慢的情況；12 天假設工作可以任意切開；最長的那一件之前，可能還有別的工作要先做完。',
    },
    {
      id: 'sa17-q-float', prompt: '甲、乙兩件工作一前一後在同一條路上，總浮時都是 3 天。甲晚了 2 天才完成。現在乙還可以晚幾天，而不會拖到專案？',
      options: ['3 天，甲用掉的是甲自己的浮時', '1 天', '0 天，甲已經延誤了', '5 天'],
      answer: 1, explanation: '同一條路上的浮時是共用的。甲用掉 2 天，乙就只剩下 1 天。兩個 3 天是同一個 3 天，不是加起來 6 天。',
    },
    {
      id: 'sa17-q-faster', prompt: '專案要提早兩天完成。團隊打算替一件「有 4 天浮時」的工作加派人手。結果會怎樣？',
      options: ['專案提早兩天完成', '專案提早，但不到兩天', '專案的完成日不變，錢白花了', '專案會變慢'],
      answer: 2, explanation: '有浮時的工作本來就不是它在卡時程，做得再快，後面的工作還是要等要徑上的那一件。要提早，只能縮短要徑上的工作。',
    },
    {
      id: 'sa17-q-poker', prompt: '玩規劃撲克時，為什麼要等所有人都選好，才同時翻牌？',
      options: ['讓每個人先有自己的判斷，不會跟著第一個說出數字的人', '這樣比較快，可以少討論一點', '才知道誰估錯了，記下來當作考績', '因為《Scrum 指南》這樣規定'],
      answer: 0, explanation: '先聽到別人的數字，自己的判斷就會被拉過去，真正的不同意見就不見了。翻牌之後數字差很多，正是該討論的時候。《Scrum 指南》沒有規定規劃撲克，點數也不該拿來評個人。',
    },
    {
      id: 'sa17-q-points', prompt: '甲團隊上個 Sprint 完成 40 點，乙團隊完成 25 點。下列哪一個結論是對的？',
      options: ['甲團隊的效率比較高', '乙團隊應該增加人手', '把乙團隊的點數乘上 1.6，就能互相比較', '光看這兩個數字，比不出什麼'],
      answer: 3, explanation: '點數是每個團隊和自己的參考故事比出來的，兩個團隊的 1 點不一樣大，所以不能比較，也沒有固定的換算。要比的是團隊自己的過去。',
    },
    {
      id: 'sa17-q-answer', prompt: '依速度推算，剩下的故事大約還要 6 個 Sprint，最快 5 個、最慢 8 個。主管問：「第 5 個 Sprint 結束時能全部做完嗎？」下列哪一個回答最好？',
      options: ['「可以，我們會加班。」', '「每個 Sprint 都像最好的那次才可能，比較可能是第 6 個；如果日期不能動，請先告訴我們哪些故事可以不做。」', '「不知道，敏捷團隊不做預測。」', '「可以，把每則故事的點數改小一點就好。」'],
      answer: 1, explanation: '5 個是最樂觀的情況，答應它等於沒有任何餘裕。誠實說出範圍，並提出可以調整的是範圍，主管才能做決定。敏捷團隊當然會預測，只是會一直更新；改點數不會讓工作變少。',
    },
    {
      id: 'sa17-q-issue', prompt: '下列哪一句最適合寫進風險登錄表？',
      options: ['時程很趕，大家要加油', '昨天主機壞了，網站到現在還打不開', '負責報表的同事下個月可能請陪產假，報表會晚兩週完成', '資安很重要'],
      answer: 2, explanation: '風險是還沒發生、可能發生的事，而且說得出原因與結果。主機已經壞了，那是問題，要立刻修，不是登錄；「很趕」「很重要」沒有說可能發生什麼，也就想不出怎麼辦。',
    },
    {
      id: 'sa17-q-impact', prompt: '「印海報的廠商可能晚 5 天交貨，機率 40%。」印海報這件工作有 6 天的浮時。用「專案會晚幾天」來算，這個風險的曝險是多少？',
      options: ['2 天，因為 40% × 5 ＝ 2', '5 天，發生了就是晚 5 天', '2.4 天，因為 40% × 6 ＝ 2.4', '0 天，晚 5 天還在浮時之內'],
      answer: 3, explanation: '影響要看整個專案，不是這件工作。6 天的浮時吃得下 5 天的延誤，專案不會晚，影響是 0。不過浮時用掉之後就沒有了，還是值得留意。',
    },
  ],
  cases: {
    scenarios: [
      {
        id: 'sa17-card-wbs', title: '行動借閱證的工作分解結構',
        description: '第一層是整個專案，第二層是五個交付物，第三層是工作包。最右邊是下一節時程裡負責做出它的工作。',
        tables: [{
          id: 'wbs', title: '行動借閱證的 WBS', head: ['編號', '交付物或工作包', '做出它的工作'],
          rows: [
            ['1', '行動借閱證', ''],
            ['1.1', '需求', ''], ['1.1.1', '訪談紀錄', 'A 訪談館員與讀者'], ['1.1.2', '需求文件', 'B 寫需求'],
            ['1.2', '借閱服務', ''], ['1.2.1', '資料庫設計', 'C 設計資料庫'], ['1.2.2', '借閱服務的程式', 'E 寫借閱服務'],
            ['1.3', '手機畫面', ''], ['1.3.1', '畫面設計', 'D 設計手機畫面'], ['1.3.2', '手機畫面的程式', 'F 寫手機畫面'],
            ['1.4', '館內設備', ''], ['1.4.1', '櫃台掃描器', 'H 採購掃描器'],
            ['1.5', '上線', ''], ['1.5.1', '測試報告', 'G 整合與測試'], ['1.5.2', '受過訓練的館員', 'I 訓練與上線'],
          ],
        }],
      },
      {
        id: 'sa17-card', title: '行動借閱證的時程',
        description: '九件工作、四個人，離開學還有 28 個工作天。下面是算好的時程；最後的探索器可以改任何一件工作的天數，看整個時程怎麼變。',
        schedule: {
          tasks: CARD, worked: true,
          changes: [{ label: 'E 多 3 天', days: { E: 11 } }, { label: 'H 多 3 天', days: { H: 13 } }, { label: 'D 多 3 天', days: { D: 8 } }, { label: 'E 少 3 天', days: { E: 5 } }],
        },
      },
      {
        id: 'sa17-search', title: '新版館藏查詢：團隊的速度',
        description: '團隊每兩週一個 Sprint，已經完成五個。',
        velocity: { sprints: [12, 19, 17, 24, 22], last: 3, remaining: 120, worked: true },
      },
      {
        id: 'sa17-card-risks', title: '行動借閱證的風險登錄表',
        description: '影響是「發生的話，整個專案會晚幾天」。機率是團隊討論後的判斷，全部是示意數字。',
        tables: [{
          id: 'risks', title: '五個風險', head: ['代號', '風險', '機率（%）', '影響（天）'], numeric: ['機率（%）', '影響（天）'],
          rows: [
            ['R1', '館員看到做好的畫面才要求修改', '50', '4'],
            ['R2', '讀者資料和圖書館系統的欄位對不起來', '30', '6'],
            ['R3', '寫借閱服務的人中途離職', '10', '10'],
            ['R4', '供應商缺貨，掃描器晚十天到', '30', '3'],
            ['R5', '訓練用的教室臨時借不到', '20', '1'],
          ],
          derive: exposure(true),
          totals: [{ column: '曝險（天）', equals: '5.9' }],
        }],
      },
      {
        id: 'sa17-dorm-wbs', title: '宿舍報修系統：範圍與工作包',
        description: '學生宿舍要做一個報修系統：住宿生上網報修，宿舍管理員在後台派工，並且教會管理員使用。實際的維修，以及報修以外的宿舍業務，都不在這個專案裡。下面是大家在會議上提出來的九樣東西。',
        cards: [
          { id: 'w1', text: '填寫報修單的畫面' },
          { id: 'w2', text: '把報修單分配給維修人員的功能' },
          { id: 'w3', text: '上傳損壞照片的功能' },
          { id: 'w4', text: '給管理員看的操作手冊' },
          { id: 'w5', text: '修好三樓漏水的水管' },
          { id: 'w6', text: '每個月各棟報修件數的統計表' },
          { id: 'w7', text: '住宿生查詢維修進度的畫面' },
          { id: 'w8', text: '管理員訓練課程的投影片' },
          { id: 'w9', text: '線上繳住宿費的功能' },
        ],
      },
      {
        id: 'sa17-dorm', title: '宿舍報修系統的時程',
        description: '九件工作，下面還列出三種「如果」，後面的練習會用到。',
        schedule: {
          tasks: DORM,
          changes: [{ label: 'F 多 4 天', days: { F: 9 } }, { label: 'G 多 5 天', days: { G: 9 } }, { label: 'E 少 3 天', days: { E: 3 } }],
        },
      },
      {
        id: 'sa17-poker', title: '一輪規劃撲克',
        description: '團隊要替「身為住宿生，我想上傳照片，這樣維修人員就知道壞在哪裡」估點數。下面六件事的順序打亂了。',
        cards: [
          { id: 'k1', text: '所有人同時把牌翻過來' },
          { id: 'k2', text: '產品負責人唸出故事與驗收條件' },
          { id: 'k3', text: '再出一次牌，數字差不多了，就把點數寫在故事上' },
          { id: 'k4', text: '每個人選一張牌，蓋在桌上' },
          { id: 'k5', text: '出最大和最小的兩個人，說明自己的理由' },
          { id: 'k6', text: '大家發問，把不清楚的地方問完' },
        ],
      },
      {
        id: 'sa17-dorm-team', title: '宿舍系統後續功能：團隊的速度',
        description: '報修系統上線之後，同一個團隊用 Scrum 繼續增加功能，已經做了五個 Sprint。',
        velocity: { sprints: [14, 20, 23, 19, 27], last: 3, remaining: 150 },
      },
      {
        id: 'sa17-dorm-risks', title: '宿舍報修系統的風險登錄表',
        description: '影響是「發生的話，整個專案會晚幾天」，已經把浮時算進去了。全部是示意數字。',
        tables: [{
          id: 'dorm-risks', title: '五個風險', head: ['代號', '風險', '機率（%）', '影響（天）'], numeric: ['機率（%）', '影響（天）'],
          rows: [
            ['K1', '寫派工後台的人期中考週請假', '60', '2'],
            ['K2', '管理員臨時要求改報修單的欄位', '50', '3'],
            ['K3', '學校帳號系統的說明文件過期，登入接不起來', '40', '5'],
            ['K4', '主機的採購公文卡住', '20', '8'],
            ['K5', '上線那一週遇到停電檢修', '10', '4'],
          ],
          derive: exposure(false),
        }],
      },
      {
        id: 'sa17-dorm-actions', title: '宿舍報修系統：團隊的應對',
        description: '團隊替八個風險各想了一個做法。',
        cards: [
          { id: 'a1', text: '怕串接金流出錯，決定不做線上付維修費，改到櫃台繳。' },
          { id: 'a2', text: '第一週先寫一支小程式，確認學校的帳號系統接得起來。' },
          { id: 'a3', text: '主機租廠商的，合約寫明故障由廠商修好並賠償。' },
          { id: 'a4', text: '上線那週可能停電半天，影響很小，記下來就好。' },
          { id: 'a5', text: '派工後台由兩個人一起寫，一個人請假時，另一個接得下去。' },
          { id: 'a6', text: '原本想用一個剛推出的框架，擔心有問題，改用團隊熟悉的。' },
          { id: 'a7', text: '替報修用的平板買意外險，摔壞了由保險公司賠。' },
          { id: 'a8', text: '欄位可能還會改，不改計畫，只在最後留三天緩衝，真的改了再用。' },
        ],
      },
    ],
    exercises: [
      {
        id: 'sa17-x-wbs', kind: 'classify', scenario: 'sa17-dorm-wbs', title: '這個工作包屬於哪一個交付物？',
        statement: '宿舍報修系統的 WBS 第二層有三個交付物。把九樣東西放到它該屬於的交付物；不在專案範圍裡的，也要挑出來。',
        items: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'],
        categories: [{ id: 'web', label: '報修網頁（住宿生用）' }, { id: 'office', label: '派工後台（管理員用）' }, { id: 'train', label: '教育訓練' }, { id: 'none', label: '不在範圍裡' }],
        answer: WBS_ANSWER,
        hints: ['先看是誰要用：住宿生，還是管理員？', '回頭看情境的第一段：哪兩種事說了不做？'],
        explanation: '填報修單、上傳照片、查進度都是住宿生用的，屬於報修網頁。分配維修人員、每月的統計是管理員用的，屬於派工後台。手冊與投影片是用來教會管理員的，屬於教育訓練。修水管是實際的維修，繳住宿費是報修以外的宿舍業務，情境說得很清楚，都不在範圍裡；把它們寫進 WBS，時程與經費就會在沒有人決定的情況下變大。',
        mistakes: [
          { answer: { ...WBS_ANSWER, w9: 'web' }, rule: 'classify.category', why: '繳住宿費也是住宿生上網做的事，但和報修無關：順手加進來，就是範圍悄悄變大。' },
          { answer: { ...WBS_ANSWER, w4: 'office' }, rule: 'classify.category', why: '手冊雖然是管理員看的，它是用來教人的教材，不是後台的一部分。後台做完了，手冊不會自己出現。' },
          { answer: { ...WBS_ANSWER, w7: 'office' }, rule: 'classify.category', why: '進度雖然由後台更新，查詢的畫面是給住宿生看的。' },
        ],
      },
      {
        id: 'sa17-x-cpm', kind: 'table', scenario: 'sa17-dorm', title: '算出總工期、浮時與要徑',
        statement: '用要徑法算宿舍報修系統的時程（原本的計畫，不管下面的三種「如果」）。先由前往後，再由後往前。',
        blanks: [
          { id: 'a', label: '總工期是幾天？', query: plan('原計畫', '總工期') },
          { id: 'b', label: '「G 編操作手冊」的總浮時是幾天？', query: task('G', '總浮時') },
          { id: 'c', label: '「F 寫派工後台」最晚要在第幾天開始？（填數字）', query: task('F', '最晚開始', '') },
          { id: 'd', label: '要徑上有哪些工作？（寫代號，以頓號分開）', query: { query: 'select', table: 'schedule:tasks', column: '代號', where: [{ column: '總浮時', op: '==', value: 0 }] } },
        ],
        hints: ['由前往後：C 在第 9 天完成，D 在第 8 天完成，所以 E 和 F 各從哪一天開始？H 要等比較晚的那一個。', '由後往前：H 最晚第 15 天要開始，所以 F 最晚第 15 天要完成，再減掉 F 的天數。', 'I 最晚第 19 天要開始，所以 G 最晚第 19 天要完成；它最早第幾天就能完成？'],
        explanation: '由前往後：A 做到第 2 天，B 到第 5 天，C 到第 9 天、D 到第 8 天，E 到第 15 天、F 到第 13 天、G 到第 13 天。H 要等 E 和 F，從第 15 天做到第 19 天；I 要等 G 和 H，從第 19 天做到第 21 天，總工期 21 天。由後往前：G 最晚第 19 天完成，最早第 13 天就完成，浮時 6 天。F 最晚第 15 天完成，所以最晚第 10 天開始。浮時是 0 的是 A、B、C、E、H、I，這就是要徑。',
        mistakes: [
          { answer: { ...DORM_RIGHT, a: '33' }, rule: 'value.wrong', why: '把九件工作的天數全部加起來：C 和 D、E 和 F 可以同時做，不必一件接一件。' },
          { answer: { ...DORM_RIGHT, d: 'A、B、D、F、H、I' }, rule: 'value.wrong', why: '選到了另一條路：A、B、D、F、H、I 只要 19 天，比較短。要徑是最長的那一條。' },
          { answer: { ...DORM_RIGHT, c: '8' }, rule: 'value.wrong', why: '第 8 天是 F 最早能開始的日子。它有 2 天浮時，最晚可以到第 10 天。' },
          { answer: { ...DORM_RIGHT, b: '2' }, rule: 'value.wrong', why: 'G 後面只有 I，不必趕在 H 開始之前完成。' },
        ],
      },
      {
        id: 'sa17-x-whatif', kind: 'table', scenario: 'sa17-dorm', title: '計畫改變了，專案會晚幾天？',
        statement: '同一個時程，三件事各自發生時（一次只發生一件），專案會怎樣？',
        blanks: [
          { id: 'a', label: 'F 多 4 天：專案晚幾天？', query: plan('F 多 4 天', '多幾天') },
          { id: 'b', label: 'G 多 5 天：專案晚幾天？', query: plan('G 多 5 天', '多幾天') },
          { id: 'c', label: 'E 少 3 天：總工期變成幾天？', query: plan('E 少 3 天', '總工期') },
        ],
        hints: ['先看這件工作的浮時：晚的天數沒有超過浮時，專案就不會晚；超過了，晚的是超過的部分。', 'E 變快之後，H 還要等 F。F 在第幾天完成？'],
        explanation: 'F 有 2 天浮時，多 4 天，超過 2 天，專案晚 2 天。G 有 6 天浮時，多 5 天還在浮時之內，專案不會晚。E 少 3 天，第 12 天就完成，可是 F 要到第 13 天才完成，H 只能從第 13 天開始，總工期是 13＋4＋2＝19 天：縮短了 3 天，只早了 2 天，因為要徑換成經過 D 和 F 的那一條。',
        mistakes: [
          { answer: { a: '4', b: '5', c: '18' }, rule: 'value.wrong', why: '直接把多的天數當成專案晚的天數，沒有看浮時；E 少 3 天也沒有看另一條路還要等多久。' },
          { answer: { a: '2', b: '0', c: '18' }, rule: 'value.wrong', why: 'E 少 3 天，不代表專案早 3 天：H 還在等 F。' },
          { answer: { a: '0', b: '0', c: '19' }, rule: 'value.wrong', why: 'F 不在要徑上，但它的浮時只有 2 天，多 4 天就不夠用了。' },
        ],
      },
      {
        id: 'sa17-x-poker', kind: 'order', scenario: 'sa17-poker', title: '排出一輪規劃撲克',
        statement: '把六件事依進行的先後排好。',
        items: ['k5', 'k4', 'k1', 'k6', 'k3', 'k2'],
        before: [['k2', 'k6'], ['k6', 'k4'], ['k4', 'k1'], ['k1', 'k5'], ['k5', 'k3']],
        hints: ['還沒聽過故事，能出牌嗎？', '最大和最小的人要說明理由。這時候大家看得到牌了嗎？'],
        explanation: '先知道要做什麼（唸故事、問清楚），再各自判斷（蓋牌），一起翻開才不會互相影響。數字不同，請差最多的兩個人說理由，通常是有人想到了別人沒想到的事；聽完再出一次，差不多了就記下來。',
        mistakes: [
          { answer: { order: 'k2,k4,k6,k1,k5,k3' }, rule: 'order.before', why: '先出牌才問問題：每個人心裡想的故事不一樣，估出來的數字也就沒有意義。' },
          { answer: { order: 'k2,k6,k4,k5,k1,k3' }, rule: 'order.before', why: '牌還沒翻開就請最大和最小的人說明：不知道是誰；如果先問出來，其他人也會跟著改。' },
          { answer: { order: 'k2,k6,k4,k1,k3,k5' }, rule: 'order.before', why: '沒有聽理由就再出一次牌：大家只是往中間靠，漏掉的事還是沒有人知道。' },
        ],
      },
      {
        id: 'sa17-x-sprints', kind: 'table', scenario: 'sa17-dorm-team', title: '還要幾個 Sprint？',
        statement: '用最近三個 Sprint 的速度，估算剩下的 150 點還要幾個 Sprint，並算出最快與最慢。',
        blanks: [
          { id: 'a', label: '速度（一個 Sprint 幾點）', query: speed('速度', '點') },
          { id: 'b', label: '還要幾個 Sprint？', query: speed('還要幾個 Sprint', '個') },
          { id: 'c', label: '最快幾個（每次都像最好的那次）？', query: speed('最快幾個 Sprint', '個') },
          { id: 'd', label: '最慢幾個（每次都像最差的那次）？', query: speed('最慢幾個 Sprint', '個') },
        ],
        hints: ['只用有 ★ 的三個 Sprint。', '除不盡就進位：剩下一點點，也要用掉一個 Sprint。'],
        explanation: '最近三個 Sprint 完成 23、19、27 點，平均 23 點。150 ÷ 23 大約是 6.5，進位成 7 個。最好的一次是 27 點，150 ÷ 27 大約 5.6，要 6 個；最差的一次是 19 點，150 ÷ 19 大約 7.9，要 8 個。所以可以說「大約 7 個 Sprint，可能是 6 到 8 個」。',
        mistakes: [
          { answer: { a: '20.6', b: '8', c: '6', d: '11' }, rule: 'value.wrong', why: '五個 Sprint 都算進去了：第一個 Sprint 團隊還不熟，已經不能代表現在。' },
          { answer: { a: '23', b: '6', c: '5', d: '7' }, rule: 'value.wrong', why: '除不盡時捨去了：6 個 Sprint 只做得完 138 點，還剩 12 點。' },
          { answer: { a: '23', b: '7', c: '8', d: '6' }, rule: 'value.wrong', why: '最快和最慢寫反了：一個 Sprint 完成的點數越多，需要的 Sprint 越少。' },
        ],
      },
      {
        id: 'sa17-x-risks', kind: 'table', scenario: 'sa17-dorm-risks', title: '先處理哪一個風險？',
        statement: '曝險 ＝ 機率 × 影響。算出曝險，再由高到低排序。',
        blanks: [
          { id: 'a', label: 'K4「主機的採購公文卡住」的曝險是幾天？', query: { query: 'cell', table: 'dorm-risks', column: '曝險（天）', where: [{ column: '代號', op: '==', value: 'K4' }], unit: '天' } },
          { id: 'b', label: '五個風險的曝險合計是幾天？', query: { query: 'sum', table: 'dorm-risks', column: '曝險（天）', unit: '天' } },
          { id: 'c', label: '五個風險依曝險由高到低（寫代號，以頓號分開）', query: { query: 'rank', table: 'dorm-risks', by: { column: '曝險（天）' }, order: 'desc', label: '代號' } },
        ],
        hints: ['20% 就是 0.2，0.2 × 8 ＝ ？', '五個都算出來再排。機率最高的是 K1，影響最大的是 K4，它們都不是第一名。'],
        explanation: 'K1 是 60% × 2 ＝ 1.2 天，K2 是 50% × 3 ＝ 1.5 天，K3 是 40% × 5 ＝ 2 天，K4 是 20% × 8 ＝ 1.6 天，K5 是 10% × 4 ＝ 0.4 天，合計 6.7 天。由高到低是 K3、K4、K2、K1、K5。登入接不起來，機率和影響都不是最高，乘起來卻最值得先處理。',
        mistakes: [
          { answer: { a: '1.6', b: '6.7', c: 'K1、K2、K3、K4、K5' }, rule: 'value.wrong', why: '只照機率排：K1 最常發生，但一發生也只晚 2 天。' },
          { answer: { a: '1.6', b: '6.7', c: 'K4、K3、K5、K2、K1' }, rule: 'value.wrong', why: '只照影響排：K5 的影響不小，但十次只會發生一次。' },
          { answer: { a: '160', b: '670', c: 'K3、K4、K2、K1、K5' }, rule: 'value.wrong', why: '忘了百分比要除以 100：20% 是 0.2，不是 20。' },
        ],
      },
      {
        id: 'sa17-x-actions', kind: 'classify', scenario: 'sa17-dorm-actions', title: '這是哪一種回應？',
        statement: '把八個做法分成四種回應：避免、減輕、轉移、接受。',
        items: ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'],
        categories: [{ id: 'avoid', label: '避免' }, { id: 'reduce', label: '減輕' }, { id: 'transfer', label: '轉移' }, { id: 'accept', label: '接受' }],
        answer: ACTIONS,
        hints: ['做了之後，這件事還有可能發生嗎？完全不可能了，就是避免。', '損失由別人（廠商、保險公司）承擔，是轉移。計畫完全沒變，或只留下緩衝，是接受。'],
        explanation: '不做線上付費、換成熟悉的框架，都是改變計畫，讓那件事不可能發生，是避免。先寫小程式確認、兩個人一起寫，事情還是可能發生，但機率或影響變小了，是減輕。合約賠償與保險把損失交給別人，是轉移。停電記下來就好，是什麼都不做的接受；留三天緩衝是準備好的接受，計畫沒有改，需求會不會變也沒有因此變少。',
        mistakes: [
          { answer: { ...ACTIONS, a8: 'reduce' }, rule: 'classify.category', why: '留緩衝沒有讓需求比較不會改，改了也一樣要花那麼多時間：只是先把時間準備好，屬於接受。' },
          { answer: { ...ACTIONS, a2: 'avoid' }, rule: 'classify.category', why: '先試作可以早點發現問題，但登入還是有可能接不起來，所以是減輕，不是避免。' },
          { answer: { ...ACTIONS, a3: 'avoid', a7: 'reduce' }, rule: 'classify.category', why: '主機還是會故障，平板還是會摔壞，只是損失由別人付：這是轉移。' },
        ],
      },
    ],
  },
};
