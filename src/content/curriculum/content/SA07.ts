import type { LessonContent } from '../schema';
import { bpmn, dfd, type Link } from '@/lib/model/build';
import type { ModelTerm } from '@/lib/model/types';

/**
 * SA07 流程建模：DFD 與 BPMN. The island's second diagram lesson, on model-diagram's MD2 (the flow core, BPMN with
 * pools and lanes, DFD levels, numbering and balancing; SA0_MODEL_DIAGRAM_CAPABILITY.md §19). The running case is the
 * campus bookstore's online ordering (線上訂書): its context diagram, the level-1 DFD that decomposes it, and the order
 * handling drawn in BPMN with two lanes. Examples: the context diagram and its balanced level-1 DFD; a DFD with a black
 * hole and a miracle; an unbalanced level 1; the returns process with lanes; the purchase between two pools with
 * message flows; an exclusive split joined by a parallel merge; and a structured loop. Exercises: the context diagram,
 * the level-1 DFD beside it (fixed), and the order handling in BPMN.
 *
 * The product owner's condition (§14.1a, 3): section sa07-rules lists every rule as BPMN 的規定, DFD 的規定 or 本課的規則
 * with what the notation itself allows; the engine labels each rule the same way.
 */

// ---- DFD: the campus bookstore's online ordering --------------------------------------------------------------------
const SYSTEM = '線上訂書系統';
const EXTERNALS = ['學生', '金流公司', '物流公司'];
const CONTEXT_LINKS: Link[] = [
  ['flow', '學生', SYSTEM, '訂單'], ['flow', SYSTEM, '學生', '訂單確認'], ['flow', SYSTEM, '金流公司', '付款請求'],
  ['flow', '金流公司', SYSTEM, '付款結果'], ['flow', SYSTEM, '物流公司', '出貨單'],
];
/** The context diagram (level 0): the system is `${prefix}n1`. */
const context = (prefix: string, links: Link[] = CONTEXT_LINKS) =>
  dfd({ view: 'context', nodes: [['process', SYSTEM], ...EXTERNALS.map(name => ['external', name] as [string, string])], links }, prefix);

const PROCESSES = ['接收訂單', '處理付款', '安排出貨'], STORES = ['訂單檔', '書籍檔'];
const LEVEL1_LINKS: Link[] = [
  ['flow', '學生', '接收訂單', '訂單'], ['flow', '書籍檔', '接收訂單', '書籍資料'], ['flow', '接收訂單', '訂單檔', '新訂單'],
  ['flow', '接收訂單', '處理付款', '應付金額'], ['flow', '處理付款', '金流公司', '付款請求'], ['flow', '金流公司', '處理付款', '付款結果'],
  ['flow', '處理付款', '訂單檔', '付款狀態'], ['flow', '訂單檔', '安排出貨', '已付款訂單'], ['flow', '安排出貨', '物流公司', '出貨單'],
  ['flow', '安排出貨', '學生', '訂單確認'], ['flow', '接收訂單', '書籍檔', '庫存異動'],
];
/** The level-1 DFD that decomposes the system of the context diagram `refines` (its process is `${contextPrefix}n1`). */
const level1 = (refines: string, contextPrefix: string, prefix: string, links: Link[] = LEVEL1_LINKS, externals: string[] = EXTERNALS) => dfd({
  refines: { diagram: refines, node: `${contextPrefix}n1` },
  nodes: [...PROCESSES.map(n => ['process', n] as [string, string]), ...STORES.map(n => ['store', n] as [string, string]), ...externals.map(n => ['external', n] as [string, string])],
  links,
}, prefix);
const level1Without = (...drop: string[]) => LEVEL1_LINKS.filter(l => !drop.includes(l[3]!));

/** Every DFD term may be drawn as any of the three kinds: deciding the kind is part of the exercise. */
const dfdTerm = (name: string): ModelTerm => ({ name, kinds: ['process', 'store', 'external'] });
const FIXED = 'sa07-f-context';

/** The worked examples use the island's library instead, so the examples never show an exercise's answer. */
const LIB = '圖書館借閱系統';
const LIB_EXTERNALS = ['讀者', '校務系統', '館員'];
const LIB_CONTEXT_LINKS: Link[] = [
  ['flow', '讀者', LIB, '預約申請'], ['flow', LIB, '讀者', '到書通知'], ['flow', LIB, '校務系統', '資格查詢'],
  ['flow', '校務系統', LIB, '在學資格'], ['flow', '館員', LIB, '借還書紀錄'], ['flow', LIB, '館員', '逾期清單'],
];
const libContext = () => dfd({ view: 'context', nodes: [['process', LIB], ...LIB_EXTERNALS.map(n => ['external', n] as [string, string])], links: LIB_CONTEXT_LINKS }, 'c');
const LIB_LEVEL1_LINKS: Link[] = [
  ['flow', '讀者', '處理預約', '預約申請'], ['flow', '處理預約', '校務系統', '資格查詢'], ['flow', '校務系統', '處理預約', '在學資格'],
  ['flow', '處理預約', '預約檔', '預約紀錄'], ['flow', '館員', '登記借還', '借還書紀錄'], ['flow', '預約檔', '登記借還', '預約紀錄'],
  ['flow', '登記借還', '借閱檔', '借閱紀錄'], ['flow', '登記借還', '讀者', '到書通知'], ['flow', '借閱檔', '產生逾期清單', '借閱紀錄'],
  ['flow', '產生逾期清單', '館員', '逾期清單'],
];
/** The library's level-1 DFD, decomposing the process of the example sa07-d-context. */
const libLevel1 = (prefix: string, links: Link[] = LIB_LEVEL1_LINKS) => dfd({
  refines: { diagram: 'sa07-d-context', node: 'cn1' },
  nodes: [['process', '處理預約'], ['process', '登記借還'], ['process', '產生逾期清單'], ['store', '預約檔'], ['store', '借閱檔'], ...LIB_EXTERNALS.map(n => ['external', n] as [string, string])],
  links,
}, prefix);

// ---- BPMN: the order handling, the returns process, the purchase -------------------------------------------------
const SHOP = '校園書店';
const ORDER_NODES: [string, string, string][] = [
  ['start', '收到訂單', '客服'], ['task', '確認庫存', '客服'], ['xor', '庫存足夠？', '客服'], ['task', '通知學生缺貨', '客服'], ['task', '揀書', '倉儲'],
  ['and', '同時準備', '倉儲'], ['task', '包裝', '倉儲'], ['task', '開立發票', '客服'], ['and', '準備完成', '倉儲'], ['task', '交寄物流', '倉儲'],
  ['xor', '處理完畢', '客服'], ['end', '訂單完成', '客服'],
];
const ORDER_LINKS: Link[] = [
  ['sequence', '收到訂單', '確認庫存'], ['sequence', '確認庫存', '庫存足夠？'], ['sequence', '庫存足夠？', '揀書', '有庫存'], ['sequence', '庫存足夠？', '通知學生缺貨', '缺貨'],
  ['sequence', '揀書', '同時準備'], ['sequence', '同時準備', '包裝'], ['sequence', '同時準備', '開立發票'], ['sequence', '包裝', '準備完成'],
  ['sequence', '開立發票', '準備完成'], ['sequence', '準備完成', '交寄物流'], ['sequence', '交寄物流', '處理完畢'], ['sequence', '通知學生缺貨', '處理完畢'],
  ['sequence', '處理完畢', '訂單完成'],
];
const order = (links: Link[] = ORDER_LINKS, nodes: [string, string, string][] = ORDER_NODES) => bpmn({ pools: [[SHOP, ['客服', '倉儲']]], nodes, links });
/** The order flow with the flow from → to replaced (or removed). */
const orderWith = (from: string, to: string, replacement?: Link) => order(ORDER_LINKS.flatMap(l => l[1] === from && l[2] === to ? replacement ? [replacement] : [] : [l]));

export const SA07: LessonContent = {
  lessonId: 'SA07',
  motivation: '使用案例說出使用者想透過系統完成哪些目標，卻沒有說資料怎麼流動、工作按什麼順序由誰完成。系統分析師要和業務單位確認「訂單從哪裡來、存到哪裡、交給誰」，也要指出現行流程哪裡重複、哪裡在等待，就需要流程模型。這一課學兩種最常用的流程圖：資料流程圖（DFD）畫資料的來源、處理、儲存與去向，從一張環境圖分解成平衡的下一層；BPMN 畫工作的先後、判斷與分工，用泳道看出每一步由誰負責。學完後，你能把線上訂書的流程畫成兩層平衡的 DFD 與一張有泳道的 BPMN 圖，並判斷一個問題該用哪一種圖回答。',
  sections: [
    {
      id: 'sa07-two-views', title: '流程模型：資料怎麼流，工作怎麼走',
      blocks: [
        { type: 'p', text: '同一個「線上訂書」可以從兩個角度描述。第一個角度問資料：學生送出的訂單經過哪些處理、存在哪裡、最後變成哪些輸出送到誰手上。資料流程圖（data flow diagram，DFD）回答這個問題，它只畫資料的移動與轉換，不畫先後順序、判斷或時間。第二個角度問工作：收到訂單之後先做什麼、在哪裡要判斷、哪些工作可以同時進行、每一步由哪個單位負責。業務流程模型與標記法（Business Process Model and Notation，BPMN）回答這個問題。' },
        { type: 'table', head: ['面向', 'DFD', 'BPMN'], rows: [
          ['回答的問題', '資料從哪裡來、經過哪些處理、存到哪裡、送到哪裡', '工作的先後順序、判斷、同時進行的工作，以及誰負責'],
          ['主要元素', '外部實體、處理、資料儲存、資料流', '事件、工作、閘道、順序流、池與泳道、訊息流'],
          ['不畫的東西', '順序、條件判斷、迴圈、時間', '資料存在哪裡、資料的內容'],
          ['常見的用途', '界定系統範圍、找出需要的資料與資料庫', '分析與改善業務流程、說明分工與交接'],
        ] },
        { type: 'p', text: '流程模型常常畫兩次。先畫現況流程（as-is），照實記錄今天的做法，和實際做事的人確認沒有畫錯；從圖上找出問題，例如同一筆資料在兩個單位各輸入一次、工作在兩條泳道之間來回交接、某一步總是在等待。再畫未來流程（to-be），把改善的想法畫成新的流程，例如讓學生在網站上直接查到庫存，客服就不必再打電話確認。兩張圖用同一套記法、同樣的名稱，差異才看得出來，也才能估計改善的效益。' },
        { type: 'callout', tone: 'tip', title: '先問要回答什麼問題', text: '要討論「系統需要哪些資料、資料存在哪裡」時畫 DFD；要討論「誰在什麼時候做什麼、哪裡可以縮短」時畫 BPMN。同一個專案兩種都會用到，但一張圖只回答一類問題，混在一起反而看不清楚。' },
      ],
    },
    {
      id: 'sa07-context', title: '環境圖：第 0 層 DFD',
      blocks: [
        { type: 'p', text: 'DFD 有四種元素。外部實體（external entity）是系統外面提供資料或接收資料的人、單位或其他系統；處理（process）把輸入的資料轉換成輸出；資料儲存（data store）是暫時或長期存放資料的地方，例如一個資料檔或資料表；資料流（data flow）是一筆有名稱的資料從一個元素移到另一個元素，箭頭表示方向。本課用 Gane–Sarson 的符號：處理是圓角框、上方寫編號，資料儲存是左邊一格寫編號（D1、D2）的開口框，外部實體是方框；Yourdon／DeMarco 的符號把處理畫成圓圈、資料儲存畫成兩條平行線，意思相同。' },
        { type: 'p', text: '畫 DFD 先畫環境圖（context diagram），也稱為第 0 層。整個系統畫成一個處理，編號 0；四周是和系統往來的外部實體，中間只畫系統與外部實體之間的資料流。環境圖的用途是界定範圍：哪些人或系統在外面、系統要從他們那裡收到什麼、要交給他們什麼。環境圖不畫資料儲存，因為資料存在系統裡的哪裡是系統內部的事，到下一層才畫。' },
        { type: 'p', text: '本課的 DFD 範例是這座島一直在用的校園圖書館：讀者在網路上預約被借出的書，系統向學校的校務系統確認讀者仍在學；館員在櫃台登記借書與還書，預約的書還回來時系統通知讀者到館取書；館員每天早上拿到逾期清單。練習再請你替校園書店的線上訂書系統畫同樣的兩層圖。' },
        { type: 'example', id: 'sa07-d-context' },
        { type: 'p', text: '外部實體只畫和這個系統直接交換資料的對象。圖書館向書商採購新書，但採購由另一套系統處理，借閱系統不和書商交換資料，就不畫；讀者把書交給館員是人與人之間的事，也不在圖上。資料流的名稱寫資料本身（「預約申請」「在學資格」），不寫動作（「預約」「查詢」）：DFD 描述的是資料，不是控制或時間。' },
        { type: 'callout', tone: 'note', title: '外部實體不一定是外人', text: '校務系統是學校的另一套系統；館員雖然在圖書館裡工作，卻是使用系統、輸入資料的人，不是系統的一部分。判斷的標準是「在不在這次要開發的範圍裡」：在範圍外、和系統交換資料的，就是外部實體。' },
      ],
    },
    {
      id: 'sa07-level1', title: '分解：第 1 層 DFD、編號與資料儲存',
      blocks: [
        { type: 'p', text: '把環境圖唯一的處理拆開，就得到第 1 層 DFD。圖書館借閱系統拆成三個處理：處理預約、登記借還、產生逾期清單，編號 1、2、3；再分解處理 2 時，下一層的處理編號是 2.1、2.2，從編號就看得出它屬於哪一個上層處理。第 1 層也開始畫資料儲存：預約檔記下每一筆預約，借閱檔記下每一次借出與歸還，編號 D1、D2。網站的圖由引擎依層級與元素的順序產生編號，你只要畫出元素。' },
        { type: 'example', id: 'sa07-d-level1' },
        { type: 'p', text: '畫第 1 層時檢查四件事。第一，每條資料流至少有一端是處理：資料不會自己從外部實體跑進資料儲存，也不會自己從一個資料儲存搬到另一個，一定經過某個處理；兩個外部實體之間的往來則不在系統裡，不畫。第二，每個處理都有輸出：只有輸入、沒有輸出的處理稱為黑洞（black hole），資料進去就消失了。第三，每個處理都有輸入：只有輸出、沒有輸入的處理稱為奇蹟（miracle），它的輸出無中生有。第四，資料儲存有處理寫入、也有處理讀取，否則存了沒有人用，或讀的資料不知道從哪裡來。' },
        { type: 'example', id: 'sa07-d-hole' },
        { type: 'callout', tone: 'warning', title: '資料流不是控制流', text: '「通知登記借還」「觸發逾期檢查」這類箭頭表達的是「接著做什麼」，那是 BPMN 的順序流。DFD 的箭頭上一定是一筆資料，例如「預約紀錄」；如果說不出箭頭上流的是什麼資料，這條線多半不該畫。' },
      ],
    },
    {
      id: 'sa07-balance', title: '上下層平衡',
      blocks: [
        { type: 'p', text: '分解只是把一個處理拆開來看，不會改變它和外面的往來。所以第 1 層邊界上的資料流，必須和環境圖上那個處理的資料流一致，這稱為平衡（balancing）。檢查的方法是把兩層的邊界資料流逐條比對：環境圖上的每一條（資料名稱、方向、對象），第 1 層都要有，第 1 層也不能多出環境圖沒有的。只出現在第 1 層的資料儲存（預約檔、借閱檔）屬於處理內部，它們的資料流不在邊界上，不必出現在環境圖。' },
        { type: 'table', head: ['不平衡的情形', '例子', '怎麼改'], rows: [
          ['缺少', '環境圖有送給讀者的「到書通知」，第 1 層沒有畫', '補上：由某個子處理送給讀者'],
          ['多出', '第 1 層多了登記借還送給讀者的「借閱收據」', '環境圖也要有，或刪掉這條'],
          ['改名', '環境圖是「逾期清單」，第 1 層寫成「逾期報表」', '同一筆資料用同一個名稱'],
          ['方向相反', '第 1 層畫成處理預約把「在學資格」送給校務系統', '依環境圖的方向改正'],
        ] },
        { type: 'example', id: 'sa07-d-unbalanced' },
        { type: 'p', text: 'DFD 的方法允許上一層的一條資料流在下一層拆成幾條，例如環境圖的「借還書紀錄」在第 1 層拆成「借書紀錄」與「還書紀錄」，再由資料字典（data dictionary）說明「借還書紀錄 = 借書紀錄 + 還書紀錄」；很多教材的分解圖也不重畫外部實體。本課沒有資料字典，所以用比較嚴格的本課的規則：分解圖重畫和上一層相連的外部實體，邊界上的資料流以資料名稱、方向與對象逐條相同。另外，分解圖不能出現上一層沒有的外部實體，這是 DFD 本身的規定：拆開一個處理，系統外面的對象不會因此變多。' },
      ],
    },
    {
      id: 'sa07-bpmn', title: 'BPMN：事件、工作、泳道與訊息',
      blocks: [
        { type: 'p', text: 'BPMN 的流程從開始事件（細線圓圈）出發，經過一個個工作（圓角框，寫一個動作，例如「確認庫存」），到結束事件（粗線圓圈）為止；順序流（實線箭頭）表示做完一件工作之後接著做哪一件。池（pool）代表一個參與者，通常是一個組織；池裡的泳道（lane）把工作依負責的角色或單位分開。泳道讓分工一目了然：箭頭每跨一次泳道，就是一次交接，也就是流程容易延誤或出錯的地方。' },
        { type: 'example', id: 'sa07-d-returns' },
        { type: 'p', text: '一個流程只描述一個參與者內部怎麼做事時，畫一個池就夠了。流程牽涉兩個以上的組織時，每個組織一個池，池與池之間不畫順序流，改畫訊息流（虛線、起點是空心圓）：一個組織沒辦法命令另一個組織的下一步，只能送出訊息，例如學生送出的訂單、書店寄出的書。這是 BPMN 本身的規定。' },
        { type: 'example', id: 'sa07-d-purchase' },
        { type: 'callout', tone: 'tip', title: '工作的名稱用「動詞＋受詞」', text: '「確認庫存」「開立發票」比「庫存」「發票」清楚：工作是一件要做的事。事件的名稱說發生了什麼，例如「收到訂單」「訂單完成」。' },
      ],
    },
    {
      id: 'sa07-gateways', title: '閘道：互斥、平行與成對',
      blocks: [
        { type: 'p', text: '流程要分岔時畫閘道（菱形）。互斥閘道（菱形加 ×）是「選一條走」：每條流出寫一個條件，例如「有庫存」「缺貨」，只走條件成立的那一條；可以有一條不寫條件，稱為預設流（線的起點畫一條斜線），在其他條件都不成立時走它。平行閘道（菱形加 ＋）是「全部都走」：每條分支同時開始，不寫條件。分開的路線要再匯合時，也畫一個閘道：互斥合併等任何一條分支到達就繼續，平行合併要等每一條分支都到齊才繼續。' },
        { type: 'p', text: '閘道配錯會讓流程出問題。互斥分歧之後用平行合併收回，平行合併要等每一條分支都到，可是互斥分歧只走了其中一條，流程就卡住了；平行分歧之後用互斥合併收回，互斥合併不等待，每條分支到達時都會讓後面的工作執行一次，訂單就被寄出兩次。本課要求每個分歧都配上收回它的同種合併：互斥配互斥、平行配平行，平行分支要全部收回才繼續；互斥分支可以各自走到不同的結束事件。' },
        { type: 'example', id: 'sa07-d-unpaired' },
        { type: 'p', text: '需要重做的工作畫成迴圈。本課的迴圈要畫成結構化的形式：迴圈從一個互斥合併進入，最後由一個互斥分歧決定要回到入口重做、還是離開，而且迴圈只有這一個入口。下面的退貨申請中，資料不齊全時回到「上傳退貨文件」重新上傳，入口是互斥合併「開始上傳」。' },
        { type: 'example', id: 'sa07-d-loop' },
        { type: 'callout', tone: 'note', title: '工作與事件一進一出', text: 'BPMN 允許一個工作直接有多條流出或流入（隱含的分歧與合併）。本課要求工作與事件只有一條流入、一條流出，分岔與匯合都畫成閘道，而且一個閘道只做分歧或只做合併：流程的結構看得清楚，分歧與合併也才能成對檢查。' },
      ],
    },
    {
      id: 'sa07-rules', title: '本課的子集：BPMN 與 DFD 的規定，和本課的規則',
      blocks: [
        { type: 'p', text: '本課教的是 BPMN 與 DFD 的一個子集。BPMN 只用開始與結束事件、工作、互斥與平行閘道、順序流與訊息流、池與泳道，不含包容閘道、事件閘道、中間事件、子流程與資料物件；DFD 只用處理、資料儲存、外部實體與具名的資料流，不含資料字典與實體 DFD。網站檢查圖的時候，把每一條規則標成兩類：「BPMN 的規定」「DFD 的規定」是記法本身的要求，在任何地方畫圖都要遵守；「本課的規則」是本站為了教學與自動檢查而加上的限制，比記法本身嚴格。' },
        { type: 'table', head: ['檢查的項目', '屬於', '說明'], rows: [
          ['互斥分歧的流出寫條件（最多一條預設流）', 'BPMN 的規定', '沒有條件就無法決定要走哪一條'],
          ['順序流不跨池；訊息流只畫在池之間', 'BPMN 的規定', '不同的參與者之間只能傳訊息'],
          ['至少一個開始事件與一個結束事件；每一步走得到、也走得完', '本課的規則', 'BPMN 允許不畫開始與結束事件，規格本身也不檢查走不走得到'],
          ['工作與事件一進一出；閘道只做分歧或只做合併', '本課的規則', 'BPMN 允許隱含的分歧與合併，也允許一個閘道同時分歧與合併'],
          ['條件只寫在互斥分歧上，同一個分歧的條件互不相同', '本課的規則', 'BPMN 也允許從工作直接畫出有條件的順序流'],
          ['分歧與合併成對；迴圈由互斥分歧回到之前的互斥合併', '本課的規則', 'BPMN 不要求閘道成對，順序流也可以回到任何較早的位置'],
          ['有泳道時每個元素都在一條泳道裡', '本課的規則', 'BPMN 允許不畫泳道'],
          ['資料流至少一端是處理；處理有進有出；環境圖只有一個處理、沒有資料儲存；分解圖不新增外部實體', 'DFD 的規定', '這些是 DFD 方法本身的要求'],
          ['每條資料流都寫出資料名稱', '本課的規則', 'DFD 允許進出資料儲存的資料流不寫名稱（代表整筆紀錄）'],
          ['與上一層平衡：邊界資料流逐條相同', '本課的規則', 'DFD 要求平衡，但允許以資料字典把一條資料流拆成幾條'],
          ['每個資料儲存都有處理寫入、也有處理讀取（部分練習開啟）', '本課的規則', '有些教材允許只讀或只寫的資料儲存'],
        ] },
        { type: 'p', text: '本課的建模練習沿用上一課的結構化編輯器：從詞庫選一個詞和它的種類新增元素，BPMN 的元素在新增時選它所在的泳道；再選關係的種類、兩端，以及條件、訊息或資料名稱。圖由網站排版，下方有逐行的文字版。分解練習會在編輯器上方顯示上一層的環境圖，平衡就和它比對。按「檢查」後，每一項都寫出它屬於哪一類；本課的規則另外附上記法本身允許什麼。' },
        { type: 'callout', tone: 'warning', title: '本課的規則不是記法的規定', text: '在課本、考題或工作上看到沒有開始事件的 BPMN、讓工作直接分岔的流程，或用資料字典拆開資料流的 DFD，都是合法的畫法。本課的規則是為了讓結構錯誤可以被確定地指出來，回答「BPMN 或 DFD 規定什麼」時，要以記法本身的規定為準。' },
      ],
    },
    {
      id: 'sa07-choose', title: '怎麼選：DFD 還是 BPMN',
      blocks: [
        { type: 'p', text: '兩種圖可以描述同一個業務，但問的問題不同。要和業務單位確認系統的範圍、需要哪些資料、資料存在哪裡、哪些資料要交給外部的系統時，畫 DFD；它也是設計資料庫之前的好起點，資料儲存大多會變成資料表。要討論工作的順序、誰負責、哪裡可以同時進行、哪裡在等待或重工時，畫 BPMN；它也是和使用者一起找出流程問題、設計未來流程的共同語言。' },
        { type: 'list', items: [
          '「書籍的庫存資料從哪裡更新？」問的是資料的來源與儲存：DFD。',
          '「缺貨時誰要通知學生、在包裝之前還是之後開發票？」問的是順序與分工：BPMN。',
          '「系統要和哪些外部系統交換資料？」問的是範圍：環境圖。',
          '「退貨申請來回補件太多次，哪一步可以改？」問的是流程的重工：BPMN 的現況與未來流程。',
        ] },
        { type: 'p', text: '兩種圖也互相檢查。DFD 上的每個處理，通常對應 BPMN 上的一段工作；BPMN 上某個工作需要的資料（例如確認庫存要讀書籍檔），在 DFD 上也該有一條資料流。兩張圖對不起來，往往就是需求還沒問清楚的地方。' },
        { type: 'callout', tone: 'note', title: '流程圖不是程式流程圖', text: 'BPMN 描述的是組織裡的人與系統怎麼合作完成一件事，工作的粒度是「確認庫存」這種業務上的一步，不是程式的一行指令。程式內部的控制流程，之後用活動圖或程式本身來描述。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'sa07-q-which', prompt: '書店想知道「缺貨時誰要通知學生、在包裝之前還是之後開發票」。應該畫哪一種圖？',
      options: ['DFD，因為通知學生是一條資料流', 'BPMN，因為問題是工作的先後順序與分工', '環境圖，因為要先確認系統的範圍', '使用案例圖，因為通知學生是一個使用案例'],
      answer: 1, explanation: '問題問的是工作的先後與誰負責，這是 BPMN 回答的：泳道看出誰負責，順序流看出先後。DFD 只畫資料的移動，不畫順序與判斷；環境圖只界定範圍；使用案例圖只列出目標，不畫流程。',
    },
    {
      id: 'sa07-q-context-store', prompt: '一位同學在線上訂書系統的環境圖上畫了資料儲存「訂單檔」。這樣畫的問題是什麼？',
      options: ['沒有問題，訂單一定要存起來，環境圖應該畫出來', '訂單檔應該畫成外部實體，因為它在系統外面', '環境圖把整個系統畫成一個處理，資料存在系統裡的哪裡是內部的事，到第 1 層才畫', '訂單檔要畫在學生與系統之間，由學生直接寫入'],
      answer: 2, explanation: '環境圖（第 0 層）只畫系統這一個處理和外部實體之間的資料流，資料儲存屬於系統內部，到分解的第 1 層才畫；這是 DFD 本身的規定。訂單檔不是系統外的對象，也不能由學生直接寫入：資料流至少有一端是處理。',
    },
    {
      id: 'sa07-q-black-hole', prompt: '第 1 層 DFD 上，處理「安排出貨」有「已付款訂單」流入，卻沒有任何資料流出。這稱為什麼？',
      options: ['奇蹟：處理的輸出無中生有', '黑洞：資料進入處理後就消失了', '不平衡：與上一層的資料流不一致', '這是正常的，處理可以只接收資料'],
      answer: 1, explanation: '只有輸入、沒有輸出的處理是黑洞，處理一定會產生某種輸出（這裡應該有給物流公司的出貨單）。奇蹟是相反的情形：只有輸出、沒有輸入。',
    },
    {
      id: 'sa07-q-extra', prompt: '環境圖上線上訂書系統只送給學生「訂單確認」。第 1 層多畫了處理付款送給學生的「付款收據」，其他都與環境圖相同。下列敘述何者正確？',
      options: ['兩層平衡，因為第 1 層本來就比較詳細', '兩層不平衡：第 1 層邊界上多出環境圖沒有的資料流，要嘛環境圖也補上，要嘛刪掉這條', '兩層平衡，因為付款收據是處理內部的資料', '兩層不平衡，因為第 1 層不能畫外部實體'],
      answer: 1, explanation: '分解不會改變系統和外面的往來。付款收據從子處理送到外部實體學生，在邊界上，環境圖卻沒有，所以多出一條、不平衡。詳細的部分應該在處理內部（處理之間、處理與只在這一層的資料儲存之間），不在邊界上。',
    },
    {
      id: 'sa07-q-local-store', prompt: '書籍檔只出現在第 1 層，接收訂單從它讀取「書籍資料」，也寫入「庫存異動」。這兩條資料流會讓兩層不平衡嗎？',
      options: ['會，環境圖沒有書籍資料與庫存異動', '會，環境圖也必須畫出書籍檔', '不會，只出現在第 1 層的資料儲存屬於處理內部，它的資料流不在邊界上', '不會，因為資料儲存的資料流都不需要寫名稱'],
      answer: 2, explanation: '平衡只比對邊界上的資料流：子處理和外部實體（或上一層也有的資料儲存）之間的往來。只在第 1 層出現的書籍檔是系統內部的資料，它的資料流不必出現在環境圖。本課也要求每條資料流都寫出資料名稱，所以最後一項不對。',
    },
    {
      id: 'sa07-q-gateway', prompt: '有庫存時，包裝與開立發票同時進行，兩件都完成才交寄物流。這一段應該怎麼畫？',
      options: ['互斥閘道分成兩條，再用互斥閘道合併', '平行閘道分成兩條，再用平行閘道合併', '平行閘道分成兩條，再用互斥閘道合併', '不用閘道，從揀書直接畫兩條順序流到包裝與開立發票'],
      answer: 1, explanation: '兩件工作都要做、而且要等兩件都完成，所以用平行閘道分歧、平行閘道合併。用互斥合併收回時不會等待，每條分支到達都會讓交寄物流執行一次；用互斥分歧則只會做其中一件。不畫閘道直接分岔，BPMN 允許，但本課要求分岔一律畫成閘道。',
    },
    {
      id: 'sa07-q-lane', prompt: '在書店的訂單處理圖上，「客服」與「倉儲」畫成同一個池裡的兩條泳道。泳道代表什麼？',
      options: ['兩個不同的組織，彼此之間只能畫訊息流', '負責工作的角色或單位：箭頭跨泳道就是一次交接', '兩個平行執行的分支', '兩個不同的系統，各有自己的資料儲存'],
      answer: 1, explanation: '泳道把同一個參與者（池）裡的工作依負責的角色或單位分開，跨泳道的順序流就是交接。不同的組織才畫成不同的池，池之間用訊息流；平行分支用平行閘道表示，和泳道無關。',
    },
    {
      id: 'sa07-q-standard', prompt: '下列哪一項是 BPMN 本身的規定，而不是本課為了教學與自動檢查而加上的規則？',
      options: ['每個分歧都要配上同種的合併', '工作只能有一條流入與一條流出', '順序流不能跨池，不同的池之間要用訊息流', '畫了泳道時，每個元素都要放在一條泳道裡'],
      answer: 2, explanation: '順序流只在一個池（參與者）裡，不同參與者之間用訊息流，這是 BPMN 的規定。其他三項都是本課的規則：BPMN 不要求閘道成對，允許工作有多條流入或流出，也允許流程不畫泳道。',
    },
    {
      id: 'sa07-q-as-is', prompt: '分析退貨流程時，為什麼通常先畫現況流程（as-is），再畫未來流程（to-be）？',
      options: ['現況流程一定是錯的，畫出來才能證明需要新系統', '先照實記錄今天的做法並和實際做事的人確認，才看得出重工、等待與交接的問題，未來流程也才有比較的基準', '未來流程不能用 BPMN 畫，只能先畫現況', 'BPMN 規定每個專案都要先畫現況流程'],
      answer: 1, explanation: '現況流程是理解與比較的基準：照實記錄、和做事的人確認之後，才能指出哪裡重複輸入、哪裡在等待、哪裡交接太多，再把改善畫成未來流程，兩張圖的差異就是改善的內容。現況不一定是錯的，BPMN 也沒有規定畫圖的先後。',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'sa07-d-context', title: '圖書館借閱系統的環境圖（第 0 層）',
        description: '整個系統是一個處理（編號 0），四周是三個外部實體；只畫系統與外部實體之間的資料流，不畫資料儲存。',
        diagram: libContext(),
      },
      {
        id: 'sa07-d-level1', title: '第 1 層 DFD：分解圖書館借閱系統',
        description: '處理 0 拆成處理預約、登記借還、產生逾期清單三個處理與兩個資料儲存。邊界上的六條資料流與環境圖相同，所以兩層平衡；預約檔與借閱檔只在這一層，是處理內部的資料。',
        diagram: libLevel1('l'),
      },
      {
        id: 'sa07-d-hole', title: '黑洞與奇蹟',
        description: '「計算罰款」讀取逾期紀錄卻沒有任何輸出（黑洞），「產生借閱統計」送出借閱統計卻沒有任何輸入（奇蹟）。兩者都違反 DFD 的規定。',
        diagram: dfd({
          nodes: [['external', '館員'], ['process', '登記借還'], ['process', '計算罰款'], ['process', '產生借閱統計'], ['store', '借閱檔'], ['external', '館長']],
          links: [['flow', '館員', '登記借還', '借還書紀錄'], ['flow', '登記借還', '借閱檔', '借閱紀錄'], ['flow', '借閱檔', '計算罰款', '逾期紀錄'], ['flow', '產生借閱統計', '館長', '借閱統計']],
        }, 'h'),
        shows: ['dfd.black-hole', 'dfd.miracle'],
      },
      {
        id: 'sa07-d-unbalanced', title: '不平衡的第 1 層：少了到書通知',
        description: '和平衡的第 1 層只差一條：登記借還沒有把「到書通知」送給讀者。環境圖上有這條資料流，這一層沒有，所以不平衡。',
        diagram: libLevel1('b', LIB_LEVEL1_LINKS.filter(l => l[3] !== '到書通知')),
        shows: ['dfd.balance'],
      },
      {
        id: 'sa07-d-returns', title: '退貨處理：一個池、兩條泳道',
        description: '客服審核退貨申請，互斥閘道依是否符合規定分成兩條路；符合時倉儲收回書籍、客服退款。兩條路以互斥合併收回再結束；跨泳道的箭頭就是客服與倉儲之間的交接。',
        diagram: bpmn({
          pools: [[SHOP, ['客服', '倉儲']]],
          nodes: [['start', '收到退貨申請', '客服'], ['task', '審核申請', '客服'], ['xor', '符合退貨規定？', '客服'], ['task', '收回書籍', '倉儲'], ['task', '退款給學生', '客服'],
            ['task', '說明不能退貨的原因', '客服'], ['xor', '結案', '客服'], ['end', '退貨申請結案', '客服']],
          links: [['sequence', '收到退貨申請', '審核申請'], ['sequence', '審核申請', '符合退貨規定？'], ['sequence', '符合退貨規定？', '收回書籍', '符合'],
            ['sequence', '符合退貨規定？', '說明不能退貨的原因', '不符合'], ['sequence', '收回書籍', '退款給學生'], ['sequence', '退款給學生', '結案'],
            ['sequence', '說明不能退貨的原因', '結案'], ['sequence', '結案', '退貨申請結案']],
        }, 'r'),
      },
      {
        id: 'sa07-d-purchase', title: '兩個參與者：學生與書店之間的訊息流',
        description: '學生與校園書店各是一個池，各自的工作以順序流相連；池與池之間只畫訊息流：訂單從學生送到書店，書籍從書店寄給學生。',
        diagram: bpmn({
          pools: [['學生'], [SHOP]],
          nodes: [['start', '想買教科書', '學生'], ['task', '送出訂單', '學生'], ['task', '收到書籍', '學生'], ['end', '完成購買', '學生'],
            ['start', '收到訂單', SHOP], ['task', '寄出書籍', SHOP], ['end', '訂單結案', SHOP]],
          links: [['sequence', '想買教科書', '送出訂單'], ['sequence', '送出訂單', '收到書籍'], ['sequence', '收到書籍', '完成購買'],
            ['sequence', '收到訂單', '寄出書籍'], ['sequence', '寄出書籍', '訂單結案'],
            ['message', '送出訂單', '收到訂單', '訂單'], ['message', '寄出書籍', '收到書籍', '書籍']],
        }, 'p'),
      },
      {
        id: 'sa07-d-unpaired', title: '閘道配錯：互斥分歧由平行合併收回',
        description: '審核後只會走「核准」或「退回」其中一條，平行合併「完成審核」卻要等兩條都到，流程會卡住。違反本課的規則「分歧與合併成對」。',
        diagram: bpmn({
          nodes: [['start', '收到申請'], ['xor', '審核結果？'], ['task', '核准申請'], ['task', '退回申請'], ['and', '完成審核'], ['end', '申請結案']],
          links: [['sequence', '收到申請', '審核結果？'], ['sequence', '審核結果？', '核准申請', '核准'], ['sequence', '審核結果？', '退回申請', '退回'],
            ['sequence', '核准申請', '完成審核'], ['sequence', '退回申請', '完成審核'], ['sequence', '完成審核', '申請結案']],
        }, 'u'),
        shows: ['flow.pairing'],
      },
      {
        id: 'sa07-d-loop', title: '結構化的迴圈：資料不齊全就重新上傳',
        description: '迴圈從互斥合併「開始上傳」進入；客服檢查後由互斥分歧「資料齊全？」決定回到入口重新上傳，或繼續審核。迴圈只有一個入口。',
        diagram: bpmn({
          pools: [[SHOP, ['學生', '客服']]],
          nodes: [['start', '提出退貨', '學生'], ['xor', '開始上傳', '學生'], ['task', '上傳退貨文件', '學生'], ['task', '檢查文件', '客服'], ['xor', '資料齊全？', '客服'],
            ['task', '審核退貨', '客服'], ['end', '進入審核', '客服']],
          links: [['sequence', '提出退貨', '開始上傳'], ['sequence', '開始上傳', '上傳退貨文件'], ['sequence', '上傳退貨文件', '檢查文件'], ['sequence', '檢查文件', '資料齊全？'],
            ['sequence', '資料齊全？', '審核退貨', '齊全'], ['sequence', '資料齊全？', '開始上傳', '缺少文件'], ['sequence', '審核退貨', '進入審核']],
        }, 'o'),
      },
    ],
    exercises: [
      {
        id: 'sa07-x-context', kind: 'build', title: '畫出線上訂書系統的環境圖',
        statement: '校園書店要開發線上訂書系統。學生在網站上送出訂單，系統在安排好出貨後寄出訂單確認；付款交給金流公司處理：系統送出付款請求，金流公司回傳付款結果；出貨交給物流公司，系統送出出貨單。出版社只和書店的採購往來，不和這個系統交換資料。畫出這個系統的環境圖。',
        hints: ['環境圖只有一個處理，就是整個系統；四周是系統外面、和系統交換資料的對象。', '環境圖不畫資料儲存；資料流的名稱寫資料，箭頭方向是資料移動的方向。'],
        explanation: '系統畫成一個處理，三個外部實體各自和它交換資料：學生送出訂單、收到訂單確認；金流公司收到付款請求、送回付款結果；物流公司收到出貨單。出版社不和系統交換資料，不畫；訂單檔是系統內部的資料，環境圖不畫。',
        terms: [SYSTEM, ...EXTERNALS, '出版社', '訂單檔'].map(dfdTerm),
        labels: ['訂單', '訂單確認', '付款請求', '付款結果', '出貨單', '新訂單', '書籍資料'],
        starter: dfd({ view: 'context', nodes: [['process', SYSTEM]] }),
        solution: context(''),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：學生在網站上送出訂單', check: 'edge', kind: 'flow', from: '學生', to: SYSTEM, edgeLabel: '訂單' },
          { id: 'R2', label: '需求 R2：付款結果由金流公司回傳給系統', check: 'edge', kind: 'flow', from: '金流公司', to: SYSTEM, edgeLabel: '付款結果' },
          { id: 'R3', label: '需求 R3：出貨單交給物流公司', check: 'edge', kind: 'flow', from: SYSTEM, to: '物流公司', edgeLabel: '出貨單' },
        ],
        mistakes: [
          {
            diagram: dfd({ view: 'context', nodes: [['process', SYSTEM], ...EXTERNALS.map(n => ['external', n] as [string, string]), ['store', '訂單檔']], links: [...CONTEXT_LINKS, ['flow', SYSTEM, '訂單檔', '新訂單']] }),
            rule: 'dfd.context', why: '環境圖畫了資料儲存：訂單存在哪裡是系統內部的事，到第 1 層才畫。',
          },
          { diagram: context('', CONTEXT_LINKS.map(l => l[3] === '付款結果' ? ['flow', SYSTEM, '金流公司', '付款結果'] : l)), rule: 'R2', why: '付款結果的方向畫反了：付款結果是金流公司送給系統的。' },
          { diagram: context('', CONTEXT_LINKS.filter(l => l[3] !== '出貨單')), rule: 'R3', why: '少了給物流公司的出貨單，系統的範圍少了出貨的部分。' },
        ],
      },
      {
        id: 'sa07-x-level1', kind: 'build', title: '把環境圖分解成第 1 層 DFD',
        statement: '上方是線上訂書系統的環境圖。把它唯一的處理拆成「接收訂單」「處理付款」「安排出貨」三個處理，加上資料儲存「訂單檔」與「書籍檔」：接收訂單讀取書籍檔的書籍資料（價格與庫存）、在書籍檔扣除訂購的數量（庫存異動），把新訂單寫入訂單檔，並把應付金額交給處理付款；處理付款向金流公司送出付款請求、收到付款結果，並把付款狀態寫入訂單檔；安排出貨從訂單檔讀取已付款訂單，送出出貨單給物流公司、訂單確認給學生。',
        hints: ['先畫出環境圖上的三個外部實體：邊界上的資料流要與環境圖逐條相同（資料名稱、方向與對象）。', '每個處理都要有流入與流出；每個資料儲存都要有處理寫入、也有處理讀取。', '資料流至少有一端是處理：學生的訂單不能直接寫進訂單檔。'],
        explanation: '邊界上的五條資料流（訂單、訂單確認、付款請求、付款結果、出貨單）與環境圖相同，所以兩層平衡。訂單檔與書籍檔只出現在第 1 層，是處理內部的資料：訂單檔由接收訂單與處理付款寫入、由安排出貨讀取；書籍檔由接收訂單讀取，也由它扣除庫存。',
        terms: [...PROCESSES, ...STORES, ...EXTERNALS, '計算運費', '員工薪資檔', '銀行'].map(dfdTerm),
        labels: ['訂單', '書籍資料', '新訂單', '應付金額', '付款請求', '付款結果', '付款狀態', '已付款訂單', '出貨單', '訂單確認', '庫存異動', '付款收據'],
        fixed: [{ id: FIXED, title: '線上訂書系統的環境圖（第 0 層）', diagram: context('f') }],
        starter: dfd({ refines: { diagram: FIXED, node: 'fn1' }, nodes: EXTERNALS.map(n => ['external', n] as [string, string]) }),
        solution: level1(FIXED, 'f', ''),
        rules: ['dfd.store-use'],
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：學生的訂單先存進訂單檔，付款完成後才據以出貨', check: 'path', from: '學生', to: '物流公司', via: '訂單檔' },
          { id: 'R2', label: '需求 R2：接收訂單時讀取書籍檔的價格與庫存', check: 'edge', kind: 'flow', from: '書籍檔', to: '接收訂單', edgeLabel: '書籍資料' },
          { id: 'R3', label: '需求 R3：接收訂單時扣除書籍檔的庫存', check: 'edge', kind: 'flow', from: '接收訂單', to: '書籍檔', edgeLabel: '庫存異動' },
        ],
        mistakes: [
          { diagram: level1(FIXED, 'f', '', level1Without('訂單確認')), rule: 'dfd.balance', why: '少了給學生的訂單確認：環境圖上有這條資料流，分解後也要有。' },
          { diagram: level1(FIXED, 'f', '', LEVEL1_LINKS.map(l => l[3] === '付款結果' ? ['flow', '處理付款', '金流公司', '付款結果'] : l)), rule: 'dfd.balance', why: '付款結果的方向畫反了，與環境圖不一致。' },
          { diagram: level1(FIXED, 'f', '', [...LEVEL1_LINKS, ['flow', '學生', '訂單檔', '訂單']]), rule: 'dfd.process-end', why: '學生的訂單沒有經過處理就直接寫進訂單檔。' },
          { diagram: level1(FIXED, 'f', '', LEVEL1_LINKS.filter(l => l[1] !== '安排出貨')), rule: 'dfd.black-hole', why: '安排出貨只有流入、沒有流出：出貨單與訂單確認都沒有畫。' },
          { diagram: level1(FIXED, 'f', '', LEVEL1_LINKS.map(l => l.map(x => x === '金流公司' ? '銀行' : x) as Link), ['學生', '銀行', '物流公司']), rule: 'dfd.new-external', why: '第 1 層出現了環境圖沒有的外部實體「銀行」。' },
          { diagram: level1(FIXED, 'f', '', level1Without('庫存異動')), rule: 'dfd.store-use', why: '書籍檔只被讀取、沒有處理寫入：接收訂單時的庫存異動沒有畫。' },
        ],
      },
      {
        id: 'sa07-x-order', kind: 'build', title: '畫出書店訂單處理的 BPMN 圖',
        statement: '「校園書店」池裡有「客服」與「倉儲」兩條泳道。客服收到訂單後確認庫存：有庫存時倉儲先揀書，接著同時進行包裝（倉儲）與開立發票（客服），兩件都完成後倉儲交寄物流；缺貨時由客服通知學生缺貨。兩種結果最後都走到「訂單完成」。',
        hints: ['先把每個元素放進負責它的泳道，再畫順序流。', '「同時進行、兩件都完成才繼續」用平行閘道分歧，也用平行閘道收回。', '有庫存與缺貨是互斥閘道的兩條分支，最後以互斥閘道合併。'],
        explanation: '庫存的判斷是互斥分歧，以互斥合併「處理完畢」收回；包裝與開立發票是平行分歧，以平行合併「準備完成」收回，兩件都做完才交寄物流。缺貨的分支不經過揀書與交寄物流，所以缺貨時不會出貨。',
        terms: [
          { name: SHOP, kinds: ['pool'] }, { name: '客服', kinds: ['lane'] }, { name: '倉儲', kinds: ['lane'] }, { name: '會計', kinds: ['lane'] },
          { name: '收到訂單', kinds: ['start', 'end'] }, { name: '訂單完成', kinds: ['start', 'end'] },
          ...['確認庫存', '通知學生缺貨', '揀書', '包裝', '開立發票', '交寄物流', '退款給學生'].map(name => ({ name, kinds: ['task'] })),
          ...['庫存足夠？', '處理完畢', '同時準備', '準備完成'].map(name => ({ name, kinds: ['xor', 'and'] })),
        ],
        labels: ['有庫存', '缺貨', '已付款'],
        starter: bpmn({ pools: [[SHOP, ['客服', '倉儲']]], nodes: [['start', '收到訂單', '客服']] }),
        solution: order(),
        alternatives: [orderWith('庫存足夠？', '通知學生缺貨', ['sequence', '庫存足夠？', '通知學生缺貨'])],
        checks: [
          { id: 'R1', label: '需求 R1：揀書由倉儲負責', check: 'node', name: '揀書', kind: 'task', in: '倉儲' },
          { id: 'R2', label: '需求 R2：包裝由倉儲負責', check: 'node', name: '包裝', kind: 'task', in: '倉儲' },
          { id: 'R3', label: '需求 R3：交寄物流由倉儲負責', check: 'node', name: '交寄物流', kind: 'task', in: '倉儲' },
          { id: 'R4', label: '需求 R4：開立發票由客服負責', check: 'node', name: '開立發票', kind: 'task', in: '客服' },
          { id: 'R5', label: '需求 R5：缺貨時由客服通知學生', check: 'node', name: '通知學生缺貨', kind: 'task', in: '客服' },
          { id: 'R6', label: '需求 R6：依庫存是否足夠選一條路走', check: 'node', name: '庫存足夠？', kind: 'xor' },
          { id: 'R7', label: '需求 R7：包裝與開立發票同時進行', check: 'node', name: '同時準備', kind: 'and' },
          { id: 'R8', label: '需求 R8：有庫存時從「庫存足夠？」走到「揀書」', check: 'edge', kind: 'sequence', from: '庫存足夠？', to: '揀書', edgeLabel: '有庫存' },
          { id: 'R9', label: '需求 R9：有庫存時，經過揀書走得到交寄物流', check: 'path', from: '收到訂單', to: '交寄物流', via: '揀書' },
          { id: 'R10', label: '需求 R10：缺貨時通知學生，也走得到訂單完成', check: 'path', from: '收到訂單', to: '訂單完成', via: '通知學生缺貨' },
          { id: 'R11', label: '需求 R11：通知學生缺貨之後不會交寄物流', check: 'no-path', from: '通知學生缺貨', to: '交寄物流' },
          { id: 'R12', label: '需求 R12：包裝與開立發票都完成，才交寄物流', check: 'no-path', from: '同時準備', to: '交寄物流', avoid: '準備完成' },
        ],
        mistakes: [
          { diagram: order(ORDER_LINKS, ORDER_NODES.map(n => n[1] === '準備完成' ? ['xor', n[1], n[2]] : n)), rule: 'flow.pairing', why: '用互斥閘道收回平行分支：互斥合併不等待，交寄物流會執行兩次。' },
          { diagram: orderWith('揀書', '同時準備', ['sequence', '揀書', '同時準備', '有庫存']), rule: 'flow.condition-use', why: '條件寫在工作之後的順序流上，而不是互斥閘道的分歧上。' },
          { diagram: { ...order(), nodes: order().nodes.map(n => n.name === '開立發票' ? { ...n, in: 'g1' } : n) }, rule: 'bpmn.lane', why: '「開立發票」直接放在池裡，看不出由誰負責。' },
          { diagram: order(ORDER_LINKS.map(l => l[2] === '揀書' ? [l[0], l[1], l[2], '缺貨'] : l[2] === '通知學生缺貨' ? [l[0], l[1], l[2], '有庫存'] : l)), rule: 'R8', why: '兩條分支的條件寫反了。' },
          { diagram: orderWith('通知學生缺貨', '處理完畢', ['sequence', '通知學生缺貨', '揀書']), rule: 'R11', why: '通知缺貨之後又去揀書，缺貨的訂單也會交寄物流。' },
          { diagram: order(ORDER_LINKS.map(l => l[1] === '庫存足夠？' ? [l[0], l[1], l[2]] : l)), rule: 'flow.conditions', why: '互斥分歧的兩條流出都沒有寫條件，看不出各在什麼情況走。' },
          { diagram: orderWith('通知學生缺貨', '處理完畢'), rule: 'flow.dead-end', why: '通知學生缺貨之後沒有接回流程，走不到結束事件。' },
        ],
      },
    ],
  },
};
