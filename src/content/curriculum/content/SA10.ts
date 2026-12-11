import type { LessonContent } from '../schema';
import { activity, machine } from '@/lib/model/build';
import type { ModelDiagram, ModelTerm } from '@/lib/model/types';

const code = String.raw;

/**
 * SA10 UML 活動圖與狀態圖. The island's fifth diagram lesson and the first on model-diagram's MD5 (activity diagrams; state
 * machines that run: events, guards, actions, ignored events, the state table; SA0_MODEL_DIAGRAM_CAPABILITY.md §24), with
 * its † (program-code): the state machine as a switch, as a state table, and a program that looks for the table's faults,
 * all run in C++17, Java 17, Python 3 and JavaScript in tests/curriculum-code.test.ts. The examples use the island's
 * library (還書, a copy's life, a reservation's life). The exercises use an online flower shop (how it handles an order,
 * an order's states), a company's leave request (a state machine to repair) and a cinema's ticket order (the program),
 * so no example shows an exercise's answer.
 *
 * The product owner's condition (§14.1a, 3): section sa10-rules lists every rule as UML 的規定 or 本課的規則 with what
 * UML itself allows; the engine labels each rule the same way. The drawings scroll on a phone and their text version is
 * always there, so the prose names elements and never asks the reader to look at a side of a drawing.
 */

type Activity = Parameters<typeof activity>[0];
type Machine = Parameters<typeof machine>[0];
type Flows = NonNullable<Activity['flows']>;
type Transitions = NonNullable<Machine['transitions']>;

// ---- the flower shop: how an order is handled (an activity diagram) ----------------------------------------------
const LANES = ['客服', '花藝師', '外送員'];
/** The first five are the starting diagram's; the learner adds the other six. */
const FLOWER_NODES: Activity['nodes'] = [
  ['initial', '收到訂單', '客服'], ['action', '確認地址', '客服'], ['action', '通知無法配送', '客服'], ['action', '送花', '外送員'], ['final', '已送達', '外送員'],
  ['decision', '可以配送？', '客服'], ['final', '無法配送', '客服'], ['fork', '分頭準備', '客服'], ['action', '包花束', '花藝師'], ['action', '寫卡片', '客服'], ['join', '準備齊全', '外送員'],
];
const FLOWER_FLOWS: Flows = [
  ['收到訂單', '確認地址'], ['送花', '已送達'], ['確認地址', '可以配送？'], ['可以配送？', '通知無法配送', 'else'], ['通知無法配送', '無法配送'], ['可以配送？', '分頭準備', '在配送範圍內'],
  ['分頭準備', '包花束'], ['分頭準備', '寫卡片'], ['包花束', '準備齊全'], ['寫卡片', '準備齊全'], ['準備齊全', '送花'],
];
const flowers = (flows: Flows = FLOWER_FLOWS, nodes: Activity['nodes'] = FLOWER_NODES): ModelDiagram => activity({ partitions: LANES, nodes, flows });
/** The reference with one control flow replaced (by its ends), or left out. */
const reflow = (from: string, to: string, ...by: Flows): Flows => FLOWER_FLOWS.flatMap(f => f[0] === from && f[1] === to ? by : [f]);
/** The reference's elements with one of them changed, or left out. */
const renode = (name: string, ...to: Activity['nodes']): Activity['nodes'] => FLOWER_NODES.flatMap(n => n[1] === name ? to : [n]);

// ---- the flower shop: an order's states --------------------------------------------------------------------------
const ORDER_EVENTS = ['付款', '出貨', '送達', '取消訂單'];
const ORDER_NODES: Machine['nodes'] = [['initial', '開始'], ['state', '待付款'], ['state', '準備中'], ['state', '配送中'], ['final', '完成'], ['final', '已取消']];
const ORDER: Transitions = [
  ['開始', '待付款'],
  ['待付款', '準備中', '付款 [金額正確] / 寄出收據'],
  ['待付款', '已取消', '取消訂單'],
  ['準備中', '配送中', '出貨'],
  ['準備中', '已取消', '取消訂單 / 退款'],
  ['配送中', '完成', '送達'],
];
const ORDER_IGNORES: NonNullable<Machine['ignores']> = [['待付款', ['出貨', '送達']], ['準備中', ['付款', '送達']], ['配送中', ['付款', '出貨', '取消訂單']]];
const order = (over: Partial<Machine> = {}): ModelDiagram => machine({ nodes: ORDER_NODES, transitions: ORDER, events: ORDER_EVENTS, ignores: ORDER_IGNORES, ...over });

// ---- a company's leave request: a state machine to repair --------------------------------------------------------
const LEAVE_EVENTS = ['送出', '核准', '退回', '撤回'];
const LEAVE_NODES: Machine['nodes'] = [['initial', '開始'], ['state', '草稿'], ['state', '主管審核'], ['state', '經理審核'], ['final', '已核准'], ['final', '已撤回']];
const LEAVE: Transitions = [
  ['開始', '草稿'],
  ['草稿', '主管審核', '送出'],
  ['主管審核', '已核准', '核准 [三天以內]'],
  ['主管審核', '草稿', '退回'],
  ['主管審核', '已撤回', '撤回'],
  ['主管審核', '經理審核', '核准 [超過三天]'],
  ['經理審核', '已核准', '核准'],
  ['經理審核', '草稿', '退回'],
];
/** What the learner repairs: 經理審核 cannot be reached or left, 退回 leads to two places, and nothing waits for 撤回. */
const LEAVE_WRONG: Transitions = [['開始', '草稿'], ['草稿', '主管審核', '送出'], ['主管審核', '已核准', '核准'], ['主管審核', '草稿', '退回'], ['主管審核', '已撤回', '退回']];
const leave = (transitions: Transitions = LEAVE, nodes: Machine['nodes'] = LEAVE_NODES): ModelDiagram => machine({ nodes, transitions, events: LEAVE_EVENTS });
/** A list of transitions with one replaced (by position, from 1), or left out. */
const at = (list: Transitions, position: number, ...by: Transitions): Transitions => [...list.slice(0, position - 1), ...by, ...list.slice(position)];

/** Terms of one kind. */
const terms = (kinds: string[], ...names: string[]): ModelTerm[] => names.map(name => ({ name, kinds }));

export const SA10: LessonContent = {
  lessonId: 'SA10',
  motivation: '類別圖說明系統裡有哪些東西，循序圖說明一次互動裡誰呼叫誰，但有兩類問題它們回答不了。第一類是工作怎麼走：還書之後，什麼情況要留給預約的人、哪些事可以同時做、誰要等誰？第二類是一個東西的一生：這本書正在修補，為什麼還借得出去？這些情況沒有事先想清楚，程式就會出現沒有人處理的事：同一本書借給兩個人，已經取消的訂單照樣出貨。活動圖把工作的先後、判斷與分工畫成流程；狀態圖列出一個物件會處於哪些狀態，以及收到什麼事件會變成什麼。學完後，你能畫出一筆訂單的狀態圖，找出走不到的狀態與沒有人處理的事件，再用狀態表寫成程式，把不合法的操作擋下來。',
  sections: [
    {
      id: 'sa10-activity', title: '活動圖：動作、決策與合併',
      blocks: [
        { type: 'p', text: '活動圖（activity diagram）說明一件工作怎麼一步一步完成：先做什麼、在哪裡要判斷、哪些可以同時做、每一步由誰做。其中的一步稱為動作（action），畫成圓角方框，名稱用「動詞＋受詞」，例如「登記借出」。箭頭稱為控制流（control flow）：前一個動作做完，才輪到下一個。實心圓是起始點，圓圈裡有一個實心圓是終點，走到終點，整件工作就結束了。' },
        { type: 'p', text: '要依情況走不同的路時，畫一個菱形，稱為決策（decision）：一條流入，好幾條流出，每條流出在方括號裡寫守衛（guard），也就是走這條路的條件。每次只走守衛成立的那一條；「其餘的情況」寫成 [else]。分開的路要再接回同一條，也畫一個菱形，稱為合併（merge）：好幾條流入，一條流出，不論從哪一條來，到了就繼續往下走。下面是館員在櫃台辦理借書的過程。' },
        { type: 'example', id: 'sa10-d-borrow' },
        { type: 'p', text: '怎麼確定自己讀對了？想像起始點放出一顆權杖（token），沿著箭頭往前走，走到哪個動作，就執行哪個動作。遇到決策，權杖挑一條守衛成立的路；遇到合併，權杖直接通過；走到終點，工作結束。UML 就是用權杖的移動來定義活動圖的意思，下一節判斷圖畫得對不對，也靠它。' },
        { type: 'p', text: 'SA07 的 BPMN 圖和活動圖的主要觀念相同，差別大多在符號。BPMN 擅長好幾個組織之間的往來，有池與訊息流；活動圖屬於 UML，和使用案例圖、類別圖是同一套語言，除了業務流程，也能畫一個操作內部的步驟。' },
        { type: 'table', head: ['意思', 'BPMN（SA07）', 'UML 活動圖'], rows: [
          ['開始、結束', '細線圓圈、粗線圓圈', '實心圓、圓圈裡有實心圓'],
          ['其中一步', '工作（圓角框）', '動作（圓角框）'],
          ['選一條路走', '菱形加 ×', '空白的菱形'],
          ['同時進行', '菱形加 ＋', '粗線'],
          ['條件', '寫在線旁，一條可以不寫（預設流）', '寫在方括號裡，其餘的是 [else]'],
          ['誰負責', '池與泳道', '泳道'],
        ] },
        { type: 'callout', tone: 'tip', title: '從使用案例開始畫', text: 'SA06 的使用案例描述是現成的材料：主要流程的每一步是一個動作，替代流程與例外裡的每一個「如果」是一個決策。先把主要流程從頭到尾畫通，再把「如果」一個一個加上去，比一開始就想畫完整容易得多。' },
      ],
    },
    {
      id: 'sa10-parallel', title: '分叉、匯合與泳道',
      blocks: [
        { type: 'p', text: '有些工作不必排隊。書還回來而且有人預約時，系統寄通知、館員把書放到保留架，誰先誰後都可以。這種同時進行的工作用分叉（fork）表示：一條粗線，一條流入，好幾條流出，每一條都會走，所以不寫守衛。權杖走到分叉會變成好幾顆，每條流出各一顆。要等這些工作都做完，用匯合（join）：也是一條粗線，好幾條流入，一條流出，每一條流入的權杖都到了，才合成一顆繼續。' },
        { type: 'p', text: '泳道（swimlane）把動作依負責的人或系統分開，和 BPMN 的泳道一樣，UML 的正式名稱是活動分區（activity partition）。控制流跨過泳道，就是一次交接，也是最容易漏掉或等太久的地方。下面是還書的活動圖，有「館員」與「系統」兩條泳道。' },
        { type: 'example', id: 'sa10-d-return' },
        { type: 'p', text: '用權杖走一遍。沒有人預約時，權杖從決策走 [else]，館員把書放回書架，經過合併到終點。有人預約時，權杖在分叉變成兩顆：一顆讓系統寄出通知，一顆讓館員把書放到保留架；兩件都做完，匯合才放一顆權杖出去。決策由合併收回，分叉由匯合收回，裡面那一對完整地包在外面那一對之內，就像程式的大括號。' },
        { type: 'table', head: ['分開用', '收回用', '結果'], rows: [
          ['決策', '合併', '正確：走哪一條都會繼續'],
          ['分叉', '匯合', '正確：全部做完才繼續'],
          ['決策', '匯合', '卡住：只來一顆權杖，匯合還在等另一條'],
          ['分叉', '合併', '重複：每顆權杖都通過，後面的動作可能做好幾次'],
        ] },
        { type: 'example', id: 'sa10-d-pairing-wrong' },
        { type: 'p', text: '這張整理新書的圖，兩種配錯都有。決策「封面破損？」只會走其中一條，匯合「整理完成」卻要等兩條都到，流程永遠停在那裡，這種永遠等不到的情況稱為死結（deadlock）。就算把它改成合併，後面還有一個錯：分叉「分頭登錄」放出兩顆權杖，合併「登錄完成」不等人，來一顆就讓一顆過去，還沒等到兩件工作都完成就上架，而且「上架」可能做兩次。' },
        { type: 'callout', tone: 'warning', title: '分叉的分支不要各自走到終點', text: 'UML 規定，只要有一顆權杖走到活動的終點，整個活動就立刻結束，其他分支做到一半的工作也跟著中止。如果寄通知做完就走到終點，館員可能還來不及把書放到保留架。所以同時進行的分支要先匯合，再一起走到終點。決策的分支則可以各自走到不同的終點，因為每次只會走一條。' },
      ],
    },
    {
      id: 'sa10-state', title: '物件的狀態：什麼時候需要狀態圖',
      blocks: [
        { type: 'p', text: '現在換一個角度：不看一件工作怎麼走，只盯著一本館藏，看它從進館到報廢會經過什麼。它可能在架上、被借走，或正在修補，這些就是狀態（state）：一段等待事件的期間，在這段期間裡，它對事件的反應方式都一樣。事件（event）是發生在它身上、可能讓它改變的一件事，例如借書、還書、送修。' },
        { type: 'p', text: '同一個事件，在不同的狀態會有不同的結果。收到「借書」時，在架的書會變成借出，修補中的書卻不能借。光知道事件還不能決定要做什麼，要看之前發生過什麼事；狀態就是把「之前發生過什麼」濃縮成一個詞。狀態機圖（state machine diagram，常簡稱狀態圖）畫出一個物件所有的狀態，以及哪個事件會讓它從哪個狀態換到哪個狀態。' },
        { type: 'example', id: 'sa10-d-copy' },
        { type: 'p', text: '狀態畫成圓角方框。實心圓是起始點，指向一開始的狀態；圓圈裡有實心圓是結束狀態，表示這個物件的一生到此為止，不再回應任何事件。狀態之間的箭頭稱為轉移（transition），旁邊寫讓它發生的事件。圖的下方還有一張狀態表：一列是一個狀態，一欄是一個事件，格子裡寫會換到哪裡，「—」表示沒有轉移在等這個事件。表和圖說的是同一件事，後面找毛病、寫程式都用得到它。' },
        { type: 'p', text: '不是每個物件都需要狀態圖。問自己：同一個要求，會不會因為之前發生過的事，而有不同的反應？會，才值得畫。' },
        { type: 'table', head: ['物件', '需要嗎？', '為什麼'], rows: [
          ['一本館藏', '需要', '在架、借出與修補中，收到「借書」的反應不同'],
          ['一筆預約', '需要', '還在排隊時不能取書，書到館之後才可以'],
          ['一筆書目', '不需要', '書名改了幾次都一樣，隨時能查詢與修改'],
          ['逾期天數', '不需要', '只是一個算出來的數字，不會收到事件'],
        ] },
        { type: 'callout', tone: 'warning', title: '不要用一堆「是否」欄位代替狀態', text: '用「是否借出」「是否保留」「是否修補」三個欄位記錄一本書，就有 2 × 2 × 2 = 8 種組合，有意義的卻只有 4 種（三個都是「否」就是在架）；「借出而且修補中」根本不可能，程式卻存得進去。改成一個「狀態」欄位，值只能是其中一個，不可能的組合就寫不出來。SA08 把館藏狀態畫成列舉就是這個用意，那時只有在架、借出、修補中三個值，加上預約之後還要補上「保留中」。' },
      ],
    },
    {
      id: 'sa10-transition', title: '轉移：事件 [守衛] / 動作',
      blocks: [
        { type: 'p', text: '轉移的完整寫法是「事件 [守衛] / 動作」，例如「還書 [有人預約] / 通知預約的人」。在本課，離開狀態的轉移一定要寫事件，另外兩個需要時才加。' },
        { type: 'table', head: ['部分', '意思', '例子'], rows: [
          ['事件', '發生了什麼；沒有事件，就停在原來的狀態', '還書'],
          ['[守衛]', '事件來的那一刻檢查的條件，成立才走', '[有人預約]'],
          ['/ 動作', '走這條轉移時順便做的一件事', '/ 通知預約的人'],
        ] },
        { type: 'p', text: '守衛讓同一個事件走向不同的地方。書還回來時，有人預約就換到保留中，沒有人預約就換到在架：兩條轉移的事件都是「還書」，靠守衛分開。守衛自己不會引起轉移，有人預約的那一刻，書還是借出，要等到還書這個事件來了才會檢查。動作在 UML 裡稱為效果（effect），是走轉移時做的事，例如寄通知、記下日期。' },
        { type: 'p', text: '轉移也可以回到原來的狀態，稱為自身轉移（self transition）。在架的書收到「盤點」，狀態仍是在架，但是執行了「記下盤點日期」。這和不能處理的事件不同：後者什麼都沒有做。' },
        { type: 'p', text: '事件從哪裡來？在程式裡，多半是有人呼叫了這個物件的操作：SA08 的館藏有「借出()」與「歸還()」兩個操作，對應的就是借書與還書；時間到了也算事件，例如「保留期滿」。下面是加上預約與報廢之後，一本館藏完整的一生。' },
        { type: 'example', id: 'sa10-d-copy-full' },
        { type: 'p', text: '圖的下方可以「逐一送出事件」，哪些守衛成立由你在「現在成立的守衛」勾選。照下面的順序試一次：' },
        { type: 'list', ordered: true, items: [
          '按「借書」：從在架換到借出。',
          '什麼都不勾，按「還書」：被拒絕，因為兩個守衛都不成立。',
          '勾選「有人預約」，再按「還書」：換到保留中，並通知預約的人。',
          '按「借書」：被拒絕，因為沒有勾「是預約的人」，別人不能借走保留的書。',
          '按「保留期滿」，再按「還書」：先換到在架；在架的書沒有轉移在等還書，所以後一個事件被拒絕。',
        ] },
        { type: 'callout', tone: 'tip', title: '狀態是一段時間，事件是一瞬間', text: '最常見的錯誤是把「借書」「付款」畫成狀態。分辨的方法是問：「它會停在這裡，等下一件事發生嗎？」書會停在「借出」好幾天，所以借出是狀態；借書在櫃台刷一下就完成了，所以借書是事件。狀態的名稱多半像「修補中」「待取書」「已取消」，事件則是動詞。' },
      ],
    },
    {
      id: 'sa10-review', title: '挑出狀態圖的毛病',
      blocks: [
        { type: 'p', text: '畫狀態圖最大的收穫，是逼自己把每一種情況都想過一遍。下面是一筆預約的狀態圖：讀者可以暫停預約（例如出國期間），書到館時系統寄出通知，讀者逾期沒有來取書就要處理。圖裡有三個網站檢查得出來的錯誤，還有一個要從狀態表才看得出來。先自己找找看。' },
        { type: 'example', id: 'sa10-d-reservation-wrong' },
        { type: 'table', head: ['毛病', '在哪裡', '會怎麼樣', '怎麼改'], rows: [
          ['走不到的狀態', '待確認', '沒有一筆預約會變成這樣', '補上進去的轉移，或刪掉'],
          ['離不開的狀態', '已暫停', '暫停之後再也恢復不了', '補上離開的轉移，或畫成結束狀態'],
          ['兩條都能走', '待取書收到「逾期未取」', '看不出會取消還是重新排隊', '加上守衛，或刪掉一條'],
          ['沒有人管的事件', '「取消預約」整欄都是「—」', '讀者按了取消，什麼都沒發生', '補上轉移，或列為忽略'],
        ] },
        { type: 'p', text: '前三個可以照規則找。走不到的狀態：從起始點出發，把沿著轉移走得到的狀態都做記號，沒有記號的就是。離不開的狀態：看哪一個狀態（不是結束狀態）沒有轉移通往別處。兩條都能走：看同一個狀態有沒有兩條轉移寫同樣的事件，卻沒有守衛，或守衛會同時成立。' },
        { type: 'p', text: '第四個最容易漏，因為圖上只看得到畫出來的東西，看不到忘記畫的。方法是讀狀態表，一格一格問：在這個狀態收到這個事件，該怎麼辦？每一格只有兩種答案：有轉移，或是想過了、決定忽略。「—」表示還沒有人想過。UML 規定，目前的狀態沒有在等的事件會直接略過，不算錯誤，所以這種遺漏不會有任何警告，要到使用者抱怨「按了沒反應」才會發現。' },
        { type: 'p', text: '守衛也要成對檢查：會不會同時成立？會不會都不成立？例如把逾期的處理寫成 [逾期超過 3 天] 與 [逾期不到 3 天]，剛好逾期 3 天時兩個都不成立，這筆預約就卡住了。' },
        { type: 'example', id: 'sa10-d-reservation' },
        { type: 'p', text: '問過館員之後改成上面這樣：預約不必確認，所以刪掉待確認；暫停的預約可以恢復；逾期未取就取消；三個狀態都可以取消預約。其餘的格子都寫明忽略，例如已暫停時書到館，這本書會留給下一位，所以忽略。3 個狀態 × 6 個事件 = 18 格，8 格有轉移、10 格忽略，沒有一格是「—」。' },
        { type: 'callout', tone: 'warning', title: '走不到的狀態，先問再刪', text: '走不到的狀態可能是多畫的，也可能是少畫了一條轉移，兩種情況的改法相反。刪掉之前先回去問需求：「真的有這種情況嗎？什麼事會讓它變成這樣？」沒有問就刪，等於替使用者決定不要那個功能。' },
      ],
    },
    {
      id: 'sa10-code', title: '從狀態圖到程式：switch 與狀態表',
      blocks: [
        { type: 'p', text: '狀態圖寫成程式有兩種常見的做法。第一種是 switch：用一個變數記住目前的狀態，每個狀態是一個 case，裡面每一個 if 是一條轉移；守衛寫在 if 的條件裡，動作寫在換狀態之前。沒有一個 if 成立，就表示這個事件不合法，回報被拒絕，狀態不變。Python 的範例用 if／elif 寫，結構相同。為了簡短，程式只取館藏的三個狀態：在架（ON_SHELF）、借出（ON_LOAN）、保留中（ON_HOLD），也不檢查來借的是不是預約的人。' },
        { type: 'example', id: 'sa10-c-switch' },
        { type: 'p', text: '第二種是狀態表（state table）：把轉移全部列成資料，一列就是圖上的一個箭頭，依序是狀態、事件、守衛、下一個狀態、動作。程式只剩下一件事：找出符合的那一列，找不到就拒絕。下面和上一個程式是同一個狀態機，輸出完全相同。' },
        { type: 'example', id: 'sa10-c-table' },
        { type: 'table', head: ['比較', 'switch', '狀態表'], rows: [
          ['多一條轉移', '改程式，多寫一個 if', '多加一列資料'],
          ['和圖對照', '要讀懂程式', '一列對一個箭頭'],
          ['守衛與動作', '直接寫成程式，最自由', '先用名稱代表，再對應到程式'],
          ['自動檢查', '不容易', '可以用程式走訪整張表'],
          ['適合', '狀態少，守衛與動作複雜', '狀態與事件多，多半只是換狀態'],
        ] },
        { type: 'p', text: '表格是資料，所以可以交給另一支程式檢查。下面的程式從開始的狀態出發，沿著表格一列一列走（就是 A14 的廣度優先搜尋），走不到的狀態、離不開的狀態、沒有任何一列在等的事件，全部找出來。它檢查的是另一張小表，故意留了兩個錯：忘了「送修」那一列，所以走不到修補中（IN_REPAIR）；也忘了遺失的書找回來（found）該怎麼辦，所以遺失（LOST）的書永遠回不了書架。' },
        { type: 'example', id: 'sa10-c-check' },
        { type: 'p', text: '不論哪一種寫法，收到不合法的事件時都要做到兩件事：狀態不能改變，而且要讓呼叫的人知道（回傳 false、丟出例外，或至少記錄下來）。UML 的「直接略過」用在圖上沒有問題，程式卻不該默默略過：使用者看到的是「按了沒反應」，工程師也查不到原因。' },
        { type: 'callout', tone: 'warning', title: '狀態只能從一個地方改', text: '把狀態設成私有欄位，只有處理事件的那一個方法能改。只要有一行程式直接寫 `state = ON_SHELF`，就跳過了所有的守衛與動作：預約的人沒有收到通知，修補中的書被放回架上，狀態圖也就白畫了。' },
        { type: 'callout', tone: 'note', title: '你可能已經寫過狀態機', text: '狀態機不只用在訂單與預約。FE07 的表單送出流程（idle、submitting、success、error）是一個狀態機，送出中再按一次會被擋下來；PL10 的 lexer 一個字元一個字元讀，也是一個狀態機，事件就是讀到的字元。' },
      ],
    },
    {
      id: 'sa10-choose', title: '活動圖、狀態圖還是循序圖？',
      blocks: [
        { type: 'p', text: '三種圖都在描述「事情怎麼發生」，但主角不同：活動圖的主角是一件工作，狀態圖的主角是一個物件，循序圖的主角是一次互動。' },
        { type: 'table', head: ['圖', '回答的問題', '適合畫'], rows: [
          ['活動圖', '先做什麼、哪裡要判斷、誰負責、哪些同時做', '跨部門的流程，分支很多的步驟'],
          ['狀態圖', '這個物件現在能做什麼、收到事件會變成什麼', '訂單、預約、申請單的一生'],
          ['循序圖', '誰把什麼訊息送給誰、按什麼順序', '一個使用案例裡，物件怎麼合作'],
        ] },
        { type: 'p', text: '拿還書來說。活動圖畫館員與系統分工的每一步，同時牽涉書、通知與保留架；循序圖畫館員、借閱服務、借閱紀錄與館藏之間的每一則訊息，也就是 SA09 的例子；狀態圖只看館藏這一個物件，卻跨越了借書、還書、預約與報廢好幾個使用案例。想知道「這一次怎麼做」，看前兩種；想知道「任何時候收到任何事件會怎樣」，看狀態圖。' },
        { type: 'list', items: [
          '「退書給書商要經過哪幾關，哪幾關可以同時辦？」問的是工作：活動圖。',
          '「已經逾期的預約還能不能改取書地點？」問的是一個物件在某個時候能做什麼：狀態圖。',
          '「借書時由誰去檢查罰款？」問的是物件的分工：循序圖。',
        ] },
        { type: 'p', text: '三種圖也可以互相檢查。活動圖走到「放到保留架」，狀態圖上的館藏就該是保留中；循序圖裡送給館藏的「標記歸還()」，狀態圖上就該有「還書」這個事件。對不起來的地方，通常就是需求還沒有問清楚。' },
        { type: 'callout', tone: 'note', title: '兩種圖的圓角方框，意思不同', text: '活動圖的圓角方框是動作，表示正在做事，做完就自己往下走；狀態圖的圓角方框是狀態，表示正在等待，沒有事件就不會動。所以在本課，活動圖的箭頭不寫事件，離開狀態的箭頭一定寫事件。看到別人的圖，先分清楚是哪一種再讀。' },
      ],
    },
    {
      id: 'sa10-rules', title: '本課的子集：UML 的規定與本課的規則',
      blocks: [
        { type: 'p', text: '本課教的是 UML 的一個子集。活動圖有起始點、動作、決策、合併、分叉、匯合、終點、泳道與控制流，不含物件流、只結束一條分支的流程終點，以及訊號。狀態圖有起始點、狀態、結束狀態與轉移，不含狀態裡面再畫狀態的複合狀態、歷史狀態、進入與離開狀態時的動作，以及不寫事件、做完就自動離開的完成轉移。在別的課本或工具裡看到它們，都是 UML 的一部分。' },
        { type: 'p', text: '網站檢查時，把每一條標成「UML 的規定」或「本課的規則」。UML 的規定在哪裡畫圖都成立；本課的規則比 UML 嚴格，是為了讓網站能確定地指出錯在哪裡。' },
        { type: 'table', head: ['檢查的項目', '屬於', '說明'], rows: [
          ['控制流與轉移連接的元素種類合乎記法', 'UML 的規定', '例如終點與結束狀態沒有流出'],
          ['狀態圖的每個元素只畫一次', 'UML 的規定', '同名的狀態就是同一個狀態'],
          ['決策與分叉一條流入，合併與匯合一條流出', 'UML 的規定', 'UML 另有簡寫，把一個合併與一個決策畫成同一個菱形，本課不用'],
          ['狀態圖的起始點最多一個，只有一條轉移離開，不寫事件與守衛', 'UML 的規定', '一開始就走，不等任何事'],
          ['活動圖每個元素的名稱都不同', '本課的規則', 'UML 允許兩個動作同名，表示同一件事在兩個地方做'],
          ['活動圖有起始點與終點，每個元素都走得到、走得完', '本課的規則', 'UML 允許不畫，也不檢查走不走得到'],
          ['動作、起始點與終點一進一出；分開與收回都至少兩條', '本課的規則', 'UML 允許動作有好幾條：流入要全部到齊才做，流出會同時走'],
          ['決策的每條流出寫不同的守衛，別的控制流不寫', '本課的規則', 'UML 允許任何控制流寫守衛，沒有寫就當成永遠成立'],
          ['決策配合併、分叉配匯合；迴圈由決策回到之前的合併', '本課的規則', 'UML 不要求成對，只是沒有配好容易卡住或重複'],
          ['兩個元素之間的控制流只畫一條；有泳道時，每個元素都在泳道裡', '本課的規則', 'UML 沒有這兩項限制'],
          ['狀態圖有起始點，而且走得到每個狀態', '本課的規則', 'UML 允許不畫起始點，也不檢查'],
          ['離開狀態的轉移都寫事件', '本課的規則', 'UML 允許不寫，表示狀態裡的工作做完就離開'],
          ['同一個狀態、同一個事件，最多一條轉移可以走', '本課的規則', 'UML 允許好幾條，但沒有規定會走哪一條'],
          ['每個狀態都離得開（練習開啟時才檢查）', '本課的規則', 'UML 允許進去就出不來的狀態'],
          ['每個狀態對每個事件都有轉移或列為忽略（練習開啟時才檢查）', '本課的規則', 'UML 會略過沒有在等的事件，不要求寫明'],
        ] },
        { type: 'p', text: '練習的編輯器沿用前幾課的做法：從詞庫新增元素，再選兩端新增關係。活動圖的元素要選所在的泳道，守衛從選單選，方括號由網站加上；狀態圖的轉移有事件、守衛與動作三個選單。有的練習要求每個事件都有交代，這時每個狀態會多一排「忽略的事件」可以勾。編輯器下面也能逐一送出事件，執行你畫到一半的圖。檢查時，有些練習會用一串事件執行你的圖，其中可能有一串不公開。' },
        { type: 'p', text: '範例與練習寫的「被拒絕」是本站的說法，意思是這個事件在這個時候沒有作用，狀態不變。UML 只說這樣的事件會被略過，不稱它為錯誤。' },
        { type: 'callout', tone: 'warning', title: '檢查通過，不代表守衛沒有漏洞', text: '網站看得出守衛有沒有寫、是不是同一個，看不懂守衛的內容，所以不知道「金額足夠」與「金額剛好」會同時成立。用一串事件執行你的圖時，它也只看停在哪個狀態、哪個事件被拒絕，不看做了哪些動作。這些地方要自己再讀一遍，或請同事看。' },
      ],
    },
  ],
  examples: [
    {
      id: 'sa10-c-switch', title: '用 switch 寫館藏的狀態機', description: '先看目前的狀態，再看事件；還書時依有沒有人預約換到不同的狀態。第二次 borrow 不合法，被拒絕而且狀態不變。',
      output: 'borrow -> ON_LOAN\nborrow refused, still ON_LOAN\nnotify reader\nreturn -> ON_HOLD\nexpire -> ON_SHELF',
      code: {
        'C++': code`#include <iostream>
#include <string>

enum State { ON_SHELF, ON_LOAN, ON_HOLD };
const char* const NAMES[] = {"ON_SHELF", "ON_LOAN", "ON_HOLD"};

class Copy {
public:
    // 處理一個事件；回傳 false 表示被拒絕，狀態不變
    bool handle(const std::string& event, bool reserved) {
        switch (state_) {
            case ON_SHELF:
                if (event == "borrow") { state_ = ON_LOAN; return true; }
                break;
            case ON_LOAN:
                if (event == "return" && reserved) {  // [有人預約] / 通知
                    std::cout << "notify reader\n";
                    state_ = ON_HOLD;
                    return true;
                }
                if (event == "return") { state_ = ON_SHELF; return true; }
                break;
            case ON_HOLD:
                if (event == "borrow") { state_ = ON_LOAN; return true; }
                if (event == "expire") { state_ = ON_SHELF; return true; }
                break;
        }
        return false;
    }
    const char* name() const { return NAMES[state_]; }
private:
    State state_ = ON_SHELF;  // 只有 handle 能改
};

void send(Copy& copy, const std::string& event, bool reserved) {
    const bool ok = copy.handle(event, reserved);
    std::cout << event << (ok ? " -> " : " refused, still ") << copy.name() << "\n";
}
int main() {
    Copy copy;
    send(copy, "borrow", false);
    send(copy, "borrow", false);
    send(copy, "return", true);
    send(copy, "expire", false);
}`,
        Java: code`enum State { ON_SHELF, ON_LOAN, ON_HOLD }

class Copy {
    private State state = State.ON_SHELF;  // 只有 handle 能改

    State getState() { return state; }

    // 處理一個事件；回傳 false 表示被拒絕，狀態不變
    boolean handle(String event, boolean reserved) {
        switch (state) {
            case ON_SHELF -> {
                if (event.equals("borrow")) { state = State.ON_LOAN; return true; }
            }
            case ON_LOAN -> {
                if (event.equals("return") && reserved) {  // [有人預約] / 通知
                    System.out.println("notify reader");
                    state = State.ON_HOLD;
                    return true;
                }
                if (event.equals("return")) { state = State.ON_SHELF; return true; }
            }
            case ON_HOLD -> {
                if (event.equals("borrow")) { state = State.ON_LOAN; return true; }
                if (event.equals("expire")) { state = State.ON_SHELF; return true; }
            }
        }
        return false;
    }
}

public class Main {
    static void send(Copy copy, String event, boolean reserved) {
        boolean ok = copy.handle(event, reserved);
        System.out.println(event + (ok ? " -> " : " refused, still ") + copy.getState());
    }

    public static void main(String[] args) {
        Copy copy = new Copy();
        send(copy, "borrow", false);
        send(copy, "borrow", false);
        send(copy, "return", true);
        send(copy, "expire", false);
    }
}`,
        Python: code`from enum import Enum


class State(Enum):
    ON_SHELF = 1
    ON_LOAN = 2
    ON_HOLD = 3


class Copy:
    def __init__(self):
        self._state = State.ON_SHELF  # 只有 handle 能改

    @property
    def name(self):
        return self._state.name

    def handle(self, event, reserved):
        """處理一個事件；回傳 False 表示被拒絕，狀態不變。"""
        if self._state == State.ON_SHELF:
            if event == "borrow":
                self._state = State.ON_LOAN
                return True
        elif self._state == State.ON_LOAN:
            if event == "return" and reserved:  # [有人預約] / 通知
                print("notify reader")
                self._state = State.ON_HOLD
                return True
            if event == "return":
                self._state = State.ON_SHELF
                return True
        elif self._state == State.ON_HOLD:
            if event == "borrow":
                self._state = State.ON_LOAN
                return True
            if event == "expire":
                self._state = State.ON_SHELF
                return True
        return False

copy = Copy()
events = [("borrow", False), ("borrow", False), ("return", True), ("expire", False)]
for event, reserved in events:
    ok = copy.handle(event, reserved)
    print(event, "->" if ok else "refused, still", copy.name)`,
        JavaScript: code`class Copy {
  #state = "ON_SHELF";  // 只有 handle 能改

  get state() { return this.#state; }

  // 處理一個事件；回傳 false 表示被拒絕，狀態不變
  handle(event, reserved) {
    switch (this.#state) {
      case "ON_SHELF":
        if (event === "borrow") { this.#state = "ON_LOAN"; return true; }
        break;
      case "ON_LOAN":
        if (event === "return" && reserved) {  // [有人預約] / 通知
          console.log("notify reader");
          this.#state = "ON_HOLD";
          return true;
        }
        if (event === "return") { this.#state = "ON_SHELF"; return true; }
        break;
      case "ON_HOLD":
        if (event === "borrow") { this.#state = "ON_LOAN"; return true; }
        if (event === "expire") { this.#state = "ON_SHELF"; return true; }
        break;
    }
    return false;
  }
}

const copy = new Copy();
const events = [["borrow", false], ["borrow", false], ["return", true], ["expire", false]];
for (const [event, reserved] of events) {
  const ok = copy.handle(event, reserved);
  console.log(event + (ok ? " -> " : " refused, still ") + copy.state);
}`,
      },
    },
    {
      id: 'sa10-c-table', title: '同一個狀態機，改用狀態表', description: '表的一列就是圖上的一條轉移：狀態、事件、守衛、下一個狀態、動作。程式只負責查表，找不到就拒絕。',
      output: 'borrow -> ON_LOAN\nborrow refused, still ON_LOAN\nnotify reader\nreturn -> ON_HOLD\nexpire -> ON_SHELF',
      code: {
        'C++': code`#include <iostream>
#include <string>
#include <utility>
#include <vector>

struct Row { std::string state, event, guard, next, action; };

// 一列是圖上的一個箭頭；守衛或動作是空字串，表示沒有寫
const std::vector<Row> TABLE = {
    {"ON_SHELF", "borrow", "", "ON_LOAN", ""},
    {"ON_LOAN", "return", "reserved", "ON_HOLD", "notify reader"},
    {"ON_LOAN", "return", "not reserved", "ON_SHELF", ""},
    {"ON_HOLD", "borrow", "", "ON_LOAN", ""},
    {"ON_HOLD", "expire", "", "ON_SHELF", ""},
};

// fact 是事件來的時候成立的守衛；找不到符合的列就回傳 nullptr
const Row* find(const std::string& state, const std::string& event, const std::string& fact) {
    for (const Row& row : TABLE) {
        const bool holds = row.guard.empty() || row.guard == fact;
        if (row.state == state && row.event == event && holds) return &row;
    }
    return nullptr;
}

int main() {
    const std::vector<std::pair<std::string, std::string>> events = {
        {"borrow", "not reserved"}, {"borrow", "not reserved"},
        {"return", "reserved"}, {"expire", "not reserved"}};
    std::string state = "ON_SHELF";
    for (const auto& [event, fact] : events) {
        const Row* row = find(state, event, fact);
        if (row == nullptr) {
            std::cout << event << " refused, still " << state << "\n";
            continue;
        }
        if (!row->action.empty()) std::cout << row->action << "\n";
        state = row->next;
        std::cout << event << " -> " << state << "\n";
    }
    return 0;
}`,
        Java: code`import java.util.List;

record Row(String state, String event, String guard, String next, String action) {}

public class Main {
    // 一列是圖上的一個箭頭；守衛或動作是空字串，表示沒有寫
    static final List<Row> TABLE = List.of(
        new Row("ON_SHELF", "borrow", "", "ON_LOAN", ""),
        new Row("ON_LOAN", "return", "reserved", "ON_HOLD", "notify reader"),
        new Row("ON_LOAN", "return", "not reserved", "ON_SHELF", ""),
        new Row("ON_HOLD", "borrow", "", "ON_LOAN", ""),
        new Row("ON_HOLD", "expire", "", "ON_SHELF", ""));

    // fact 是事件來的時候成立的守衛；找不到符合的列就回傳 null
    static Row find(String state, String event, String fact) {
        for (Row row : TABLE) {
            if (row.state().equals(state) && row.event().equals(event)
                    && (row.guard().isEmpty() || row.guard().equals(fact))) return row;
        }
        return null;
    }

    public static void main(String[] args) {
        String[][] events = {{"borrow", "not reserved"}, {"borrow", "not reserved"},
            {"return", "reserved"}, {"expire", "not reserved"}};
        String state = "ON_SHELF";
        for (String[] e : events) {
            Row row = find(state, e[0], e[1]);
            if (row == null) {
                System.out.println(e[0] + " refused, still " + state);
                continue;
            }
            if (!row.action().isEmpty()) System.out.println(row.action());
            state = row.next();
            System.out.println(e[0] + " -> " + state);
        }
    }
}`,
        Python: code`# 一列是圖上的一個箭頭：狀態、事件、守衛、下一個狀態、動作；空字串表示沒有寫
TABLE = [
    ("ON_SHELF", "borrow", "", "ON_LOAN", ""),
    ("ON_LOAN", "return", "reserved", "ON_HOLD", "notify reader"),
    ("ON_LOAN", "return", "not reserved", "ON_SHELF", ""),
    ("ON_HOLD", "borrow", "", "ON_LOAN", ""),
    ("ON_HOLD", "expire", "", "ON_SHELF", ""),
]


def find(state, event, fact):
    """fact 是事件來的時候成立的守衛；找不到符合的列就回傳 None。"""
    for row in TABLE:
        if row[0] == state and row[1] == event and row[2] in ("", fact):
            return row
    return None


state = "ON_SHELF"
events = [("borrow", "not reserved"), ("borrow", "not reserved"),
          ("return", "reserved"), ("expire", "not reserved")]
for event, fact in events:
    row = find(state, event, fact)
    if row is None:
        print(f"{event} refused, still {state}")
        continue
    _, _, _, state, action = row
    if action:
        print(action)
    print(f"{event} -> {state}")`,
        JavaScript: code`// 一列是圖上的一個箭頭；沒有寫 guard 或 action，表示圖上沒有
const TABLE = [
  { state: "ON_SHELF", event: "borrow", next: "ON_LOAN" },
  { state: "ON_LOAN", event: "return", guard: "reserved", next: "ON_HOLD", action: "notify reader" },
  { state: "ON_LOAN", event: "return", guard: "not reserved", next: "ON_SHELF" },
  { state: "ON_HOLD", event: "borrow", next: "ON_LOAN" },
  { state: "ON_HOLD", event: "expire", next: "ON_SHELF" },
];

// fact 是事件來的時候成立的守衛；找不到符合的列就回傳 undefined
const find = (state, event, fact) =>
  TABLE.find(row => row.state === state && row.event === event && (!row.guard || row.guard === fact));

const events = [["borrow", "not reserved"], ["borrow", "not reserved"],
  ["return", "reserved"], ["expire", "not reserved"]];
let state = "ON_SHELF";
for (const [event, fact] of events) {
  const row = find(state, event, fact);
  if (!row) {
    console.log(event + " refused, still " + state);
    continue;
  }
  if (row.action) console.log(row.action);
  state = row.next;
  console.log(event + " -> " + state);
}`,
      },
    },
    {
      id: 'sa10-c-check', title: '讓程式檢查狀態表', description: '從開始的狀態走訪整張表，找出走不到的狀態、離不開的狀態，以及沒有任何一列在等的事件。',
      output: 'unreachable: IN_REPAIR\ndead end: LOST\nnever handled: found',
      code: {
        'C++': code`#include <iostream>
#include <queue>
#include <set>
#include <string>
#include <vector>

struct Row { std::string state, event, next; };

int main() {
    const std::vector<std::string> states = {"ON_SHELF", "ON_LOAN", "IN_REPAIR", "LOST"};
    const std::vector<std::string> events = {"borrow", "return", "fixed", "lose", "found"};
    const std::vector<Row> table = {
        {"ON_SHELF", "borrow", "ON_LOAN"},
        {"ON_LOAN", "return", "ON_SHELF"},
        {"ON_LOAN", "lose", "LOST"},
        {"IN_REPAIR", "fixed", "ON_SHELF"},
    };

    std::set<std::string> reached = {"ON_SHELF"};  // 走得到的狀態
    std::queue<std::string> todo;
    todo.push("ON_SHELF");
    while (!todo.empty()) {
        const std::string state = todo.front();
        todo.pop();
        for (const Row& row : table) {
            if (row.state == state && reached.insert(row.next).second) todo.push(row.next);
        }
    }

    std::set<std::string> leaves, handled;  // 離得開的狀態、有人在等的事件
    for (const Row& row : table) {
        if (row.next != row.state) leaves.insert(row.state);
        handled.insert(row.event);
    }
    for (const auto& s : states) if (!reached.count(s)) std::cout << "unreachable: " << s << "\n";
    for (const auto& s : states) if (!leaves.count(s)) std::cout << "dead end: " << s << "\n";
    for (const auto& e : events) if (!handled.count(e)) std::cout << "never handled: " << e << "\n";
    return 0;
}`,
        Java: code`import java.util.ArrayDeque;
import java.util.HashSet;
import java.util.List;
import java.util.Queue;
import java.util.Set;

record Row(String state, String event, String next) {}

public class Main {
    public static void main(String[] args) {
        List<String> states = List.of("ON_SHELF", "ON_LOAN", "IN_REPAIR", "LOST");
        List<String> events = List.of("borrow", "return", "fixed", "lose", "found");
        List<Row> table = List.of(
            new Row("ON_SHELF", "borrow", "ON_LOAN"),
            new Row("ON_LOAN", "return", "ON_SHELF"),
            new Row("ON_LOAN", "lose", "LOST"),
            new Row("IN_REPAIR", "fixed", "ON_SHELF"));

        Set<String> reached = new HashSet<>(Set.of("ON_SHELF"));  // 走得到的狀態
        Queue<String> todo = new ArrayDeque<>(reached);
        while (!todo.isEmpty()) {
            String state = todo.remove();
            for (Row row : table) {
                if (row.state().equals(state) && reached.add(row.next())) todo.add(row.next());
            }
        }

        Set<String> leaves = new HashSet<>();   // 離得開的狀態
        Set<String> handled = new HashSet<>();  // 有人在等的事件
        for (Row row : table) {
            if (!row.next().equals(row.state())) leaves.add(row.state());
            handled.add(row.event());
        }
        for (String s : states) if (!reached.contains(s)) System.out.println("unreachable: " + s);
        for (String s : states) if (!leaves.contains(s)) System.out.println("dead end: " + s);
        for (String e : events) if (!handled.contains(e)) System.out.println("never handled: " + e);
    }
}`,
        Python: code`from collections import deque

STATES = ["ON_SHELF", "ON_LOAN", "IN_REPAIR", "LOST"]
EVENTS = ["borrow", "return", "fixed", "lose", "found"]
TABLE = [
    ("ON_SHELF", "borrow", "ON_LOAN"),
    ("ON_LOAN", "return", "ON_SHELF"),
    ("ON_LOAN", "lose", "LOST"),
    ("IN_REPAIR", "fixed", "ON_SHELF"),
]

reached = {"ON_SHELF"}  # 走得到的狀態
todo = deque(reached)
while todo:
    current = todo.popleft()
    for state, _, following in TABLE:
        if state == current and following not in reached:
            reached.add(following)
            todo.append(following)

leaves = {state for state, _, following in TABLE if following != state}  # 離得開的狀態
handled = {event for _, event, _ in TABLE}  # 有人在等的事件
for s in STATES:
    if s not in reached:
        print("unreachable:", s)
for s in STATES:
    if s not in leaves:
        print("dead end:", s)
for e in EVENTS:
    if e not in handled:
        print("never handled:", e)`,
        JavaScript: code`const states = ["ON_SHELF", "ON_LOAN", "IN_REPAIR", "LOST"];
const events = ["borrow", "return", "fixed", "lose", "found"];
const table = [
  { state: "ON_SHELF", event: "borrow", next: "ON_LOAN" },
  { state: "ON_LOAN", event: "return", next: "ON_SHELF" },
  { state: "ON_LOAN", event: "lose", next: "LOST" },
  { state: "IN_REPAIR", event: "fixed", next: "ON_SHELF" },
];

const reached = new Set(["ON_SHELF"]);  // 走得到的狀態
const todo = [...reached];
while (todo.length > 0) {
  const current = todo.shift();
  for (const { state, next } of table) {
    if (state === current && !reached.has(next)) {
      reached.add(next);
      todo.push(next);
    }
  }
}

const leaves = new Set(table.filter(r => r.next !== r.state).map(r => r.state));  // 離得開的狀態
const handled = new Set(table.map(r => r.event));  // 有人在等的事件
for (const s of states) if (!reached.has(s)) console.log("unreachable: " + s);
for (const s of states) if (!leaves.has(s)) console.log("dead end: " + s);
for (const e of events) if (!handled.has(e)) console.log("never handled: " + e);`,
      },
    },
  ],
  quiz: [
    {
      id: 'sa10-q-join', prompt: '活動圖上，決策「書有破損？」分成「送修」與「放回書架」兩條路，兩條路再由一個匯合收回，接到「更新館藏紀錄」。照這張圖執行，會發生什麼事？',
      options: ['「更新館藏紀錄」會執行兩次，因為有兩條路走到匯合', '流程會停在匯合，因為它還在等沒有走的那一條路', '一切正常，先走到匯合的那一條會讓流程繼續', '書不論有沒有破損都會送修，因為匯合要兩條路都走'],
      answer: 1, explanation: '決策只走其中一條路，匯合卻要等每一條流入都到齊，沒有走的那一條永遠不會來，流程就卡住了；決策的分支要用合併收回。執行兩次是分叉之後用合併收回的結果；到了就繼續的是合併，不是匯合；匯合只會等，不能改變決策選了哪一條路。',
    },
    {
      id: 'sa10-q-merge', prompt: '活動圖上，分叉同時開始「貼條碼」「蓋館藏章」「建立書目資料」三個動作，三條路再由一個合併收回，接到「上架」。「上架」會在什麼時候開始？',
      options: ['永遠不會開始，合併一直在等三條路同時到', '三個動作都完成之後開始，一共只做一次', '最先完成的那個動作之後開始，只做一次', '每完成一個動作就開始一次，可能做三次'],
      answer: 3, explanation: '分叉放出三顆權杖，合併不等人也不計數，來一顆就讓一顆通過，所以每完成一個動作，上架就開始一次，可能一共做三次。「都完成之後才做一次」是匯合的行為，也正是這張圖該改成的樣子；合併不會擋下後來的權杖，所以也不是只算最先完成的那一個。',
    },
    {
      id: 'sa10-q-needs', prompt: '研討室系統裡有下列四樣東西，哪一個最需要畫狀態圖？',
      options: ['研討室的名稱與座位數，因為館員可以修改它們', '計算使用時數的規則，因為它有好幾個步驟', '一筆借用申請，因為核准前後能做的事不一樣', '研討室的使用統計，因為每天的數字都會改變'],
      answer: 2, explanation: '借用申請在核准之前可以修改，核准之後只能取消：同一個要求在不同的時候有不同的反應，這就是需要狀態圖的徵兆。名稱、座位數與統計只是會改變的資料，不論數字是多少，反應都一樣；有好幾個步驟的計算，適合用活動圖。',
    },
    {
      id: 'sa10-q-transition', prompt: '館藏的狀態圖上，從「借出」到「保留中」的轉移寫著「還書 [有人預約] / 通知預約的人」。下列解讀何者正確？',
      options: ['收到還書時，如果有人預約，就換到保留中，並通知預約的人', '書借出時，只要有人預約，就立刻換到保留中，並且通知他', '收到還書時，先通知預約的人，他確定要借才換到保留中', '收到還書時，先換到保留中，再檢查是不是真的有人預約'],
      answer: 0, explanation: '「還書」是事件，方括號裡是守衛，斜線後面是走這條轉移時做的動作。守衛自己不會引起轉移，所以有人預約的那一刻書還是借出，要等還書才會換；通知是換狀態時做的事，不是條件；守衛在換狀態之前就檢查，不成立就不會換。',
    },
    {
      id: 'sa10-q-trace', prompt: '下面的程式用狀態表執行一台販賣機，表裡沒有的組合不改變狀態。最後印出什麼？',
      code: { language: 'Python', text: code`table = {
    ("IDLE", "coin"): "READY",
    ("IDLE", "unplug"): "OFF",
    ("READY", "coin"): "READY",
    ("READY", "press"): "IDLE",
}
state = "IDLE"
for event in ["press", "coin", "coin", "unplug", "press"]:
    state = table.get((state, event), state)
print(state)` },
      options: ['IDLE', 'READY', 'OFF', '發生錯誤，因為表裡找不到某些組合'],
      answer: 0, explanation: '第一個 press 在 IDLE 沒有對應的列，狀態不變；coin 換到 READY，再一個 coin 仍是 READY；unplug 只在 IDLE 有作用，這時是 READY，不變；最後的 press 換回 IDLE。沒有看當時的狀態，才會以為 unplug 會換到 OFF；漏了最後的 press，才會選 READY；get 的第二個參數是找不到時用的值，所以不會發生錯誤。',
    },
    {
      id: 'sa10-q-guards', prompt: '會員點數的狀態圖上，在「累積中」收到「結帳」有兩條轉移：[滿 100 點] 換到「可兌換」，[不超過 100 點] 留在「累積中」。下列說法何者正確？',
      options: ['UML 規定同一個事件只能有一條轉移，要刪掉一條', '剛好 100 點時兩個守衛都不成立，結帳沒有反應', '沒有問題，兩個守衛寫得不一樣，就不會同時成立', '剛好 100 點時兩個守衛都成立，看不出會走哪一條'],
      answer: 3, explanation: '「滿 100 點」包含 100，「不超過 100 點」也包含 100，所以剛好 100 點時兩條都能走，而 UML 沒有規定走哪一條；把第二個守衛改成「不滿 100 點」就好。同一個事件可以有好幾條轉移，靠守衛分開；守衛的文字不同，不代表不會重疊，網站也檢查不出來。',
    },
    {
      id: 'sa10-q-unhandled', prompt: '影音訂閱的狀態表裡，「退訂」這一欄，在「試用中」與「訂閱中」都寫著下一個狀態，在「已暫停」那一格卻是「—」。接下來最合適的做法是什麼？',
      options: ['不用管它，UML 規定沒有轉移在等的事件會被略過', '刪掉「已暫停」這個狀態，就沒有空著的格子了', '問清楚暫停時能不能退訂，再補上轉移或列為忽略', '從「已暫停」畫一條回到自己的轉移，把格子填滿'],
      answer: 2, explanation: '「—」表示沒有人想過這個情況，所以先問清楚需求：可以退訂就補上轉移，不可以就明白列為忽略。UML 的確會略過它，但結果是使用者按了退訂卻沒有反應，也沒有人知道；刪掉狀態會失去暫停的功能；隨手畫一條回到自己的轉移，只是把沒有想清楚的事藏起來。',
    },
    {
      id: 'sa10-q-code', prompt: '洗衣機的狀態圖規定：門關著（CLOSED）時才能打開，洗衣中（WASHING）不能開門。寫成下面的程式之後，哪裡寫錯了？',
      code: { language: 'Python', text: code`def handle(state, event):
    if state == "CLOSED" and event == "start":
        return "WASHING"
    if state == "WASHING" and event == "finish":
        return "CLOSED"
    if event == "open":
        return "OPEN"
    return state` },
      options: ['最後一行不該回傳原來的狀態，應該換到別的狀態', '收到 open 時沒有看目前的狀態，洗衣中也會開門', '少了 OPEN 狀態的判斷，門打開之後程式就會停止', '應該先看事件再看狀態，順序寫反了結果就會不同'],
      answer: 1, explanation: '前兩個 if 同時看狀態與事件，處理 open 的 if 卻只看事件，所以 WASHING 收到 open 也會變成 OPEN；條件要改成 state == "CLOSED" and event == "open"。不合法的事件不改變狀態，回傳原來的狀態是對的；沒有列出的狀態會走到最後一行，程式不會停止；先看哪一個都可以，只要兩個都看。',
    },
    {
      id: 'sa10-q-standard', prompt: '下列哪一項是 UML 的規定，而不是本課為了教學與自動檢查加上的規則？',
      options: ['決策分開的路，要用一個合併收回來', '動作只能有一條流入與一條流出', '離開狀態圖起始點的轉移，不寫事件與守衛', '每個狀態對每個事件，都要有轉移或列為忽略'],
      answer: 2, explanation: '狀態機一開始就走離開起始點的轉移，不等任何事件，所以 UML 規定它不寫事件與守衛。其他三項都是本課的規則：UML 不要求決策與合併成對，允許動作有好幾條流入或流出（意思是全部到齊才做、同時走每一條），也會直接略過沒有轉移在等的事件。',
    },
    {
      id: 'sa10-q-which', prompt: '圖書館想縮短新書上架的時間，要討論採購、編目與流通三組各做哪些步驟、哪些可以同時進行、哪裡在等別組。畫哪一種圖最合適？',
      options: ['活動圖，用泳道分開三組，用分叉與匯合表示同時進行', '狀態圖，畫出一本新書從到館到上架經過的每一個狀態', '循序圖，把三組之間傳遞的每一則訊息依順序畫出來', '類別圖，把三組與新書畫成類別，再畫出彼此的關聯'],
      answer: 0, explanation: '要看的是跨單位的工作怎麼走、哪裡能同時做、哪裡在等待，這是活動圖的強項。狀態圖只看新書這一個物件，看不出是哪一組在做；循序圖擅長物件之間的呼叫，不容易看出分工與同時進行；類別圖沒有先後順序。',
    },
  ],
  exercises: [
    {
      id: 'sa10-e-ticket', title: '用狀態表模擬一張電影票訂單',
      statement: '電影院的網路訂票系統用狀態機管理每一張訂單，請把它寫成狀態表，再依序處理收到的事件。訂單一開始是 HELD（保留座位）。HELD 收到 pay（付款）換到 PAID，收到 change（換座位）留在 HELD，收到 cancel（取消）或 expire（逾時未付款）都換到 CANCELLED。PAID（已付款）收到 change 留在 PAID，收到 cancel 換到 REFUNDED，收到 print（取票）換到 ISSUED。ISSUED（已取票）收到 enter（入場）換到 USED。CANCELLED（已取消）、REFUNDED（已退款）與 USED（已入場）是結束狀態，不再接受任何事件。以上沒有提到的組合，以及不認得的事件，一律拒絕，狀態不變。',
      inputFormat: '第一行是事件數 n；接著 n 行，每行一個事件的名稱。',
      outputFormat: '每個事件一行：接受時輸出 `ok 狀態`，拒絕時輸出 `refused 狀態`，狀態是處理完這個事件之後的狀態。最後一行輸出 `accepted 接受的事件數 refused 拒絕的事件數`。',
      constraints: ['1 ≤ n ≤ 1000', '事件的名稱是 1–20 個小寫英文字母，不一定是上面提到的事件'],
      samples: [{ kind: 'normal', input: '5\npay\nenter\nchange\nprint\nenter', output: 'ok PAID\nrefused PAID\nok PAID\nok ISSUED\nok USED\naccepted 4 refused 1', note: '第一個 enter 被拒絕，因為還沒有取票；change 留在 PAID，但它是合法的事件，所以是 ok' }],
      tests: [
        { kind: 'normal', input: '5\npay\nenter\nchange\nprint\nenter', output: 'ok PAID\nrefused PAID\nok PAID\nok ISSUED\nok USED\naccepted 4 refused 1', note: '範例' },
        { kind: 'normal', input: '3\nchange\npay\ncancel', output: 'ok HELD\nok PAID\nok REFUNDED\naccepted 3 refused 0', note: '付款之後取消，換到 REFUNDED 而不是 CANCELLED' },
        { kind: 'edge', input: '1\nexpire', output: 'ok CANCELLED\naccepted 1 refused 0', note: '只有一個事件' },
        { kind: 'edge', input: '4\npay\nexpire\nprint\ncancel', output: 'ok PAID\nrefused PAID\nok ISSUED\nrefused ISSUED\naccepted 2 refused 2', note: '同樣的事件在不同的狀態，結果不同' },
        { kind: 'edge', input: '4\ncancel\npay\nchange\ncancel', output: 'ok CANCELLED\nrefused CANCELLED\nrefused CANCELLED\nrefused CANCELLED\naccepted 1 refused 3', note: '結束狀態拒絕所有的事件' },
        { kind: 'error', input: '3\nrefund\nconstructor\npay', output: 'refused HELD\nrefused HELD\nok PAID\naccepted 1 refused 2', note: '不認得的事件被拒絕之後，還能繼續處理後面的事件' },
        { kind: 'error', input: '2\nenter\nprint', output: 'refused HELD\nrefused HELD\naccepted 0 refused 2', note: '全部都被拒絕' },
      ],
      hints: [
        '先把敘述寫成一張狀態表：一列是一個狀態，一欄是一個事件，格子裡寫下一個狀態，沒有提到的空著。一共有 8 格有內容。',
        '用「狀態＋事件」當作鍵，在對照表（map）裡查下一個狀態；查不到就是拒絕，狀態不變。結束狀態不必寫進表裡，自然查不到。',
        '不要用「狀態有沒有改變」判斷接受或拒絕：change 合法，但狀態不變。要看的是表裡查不查得到。',
      ],
      solution: {
        'C++': code`#include <iostream>
#include <map>
#include <string>
#include <utility>

int main() {
    // 狀態表：(狀態, 事件) 對應下一個狀態；表裡沒有就是拒絕
    const std::map<std::pair<std::string, std::string>, std::string> table = {
        {{"HELD", "pay"}, "PAID"},
        {{"HELD", "change"}, "HELD"},
        {{"HELD", "cancel"}, "CANCELLED"},
        {{"HELD", "expire"}, "CANCELLED"},
        {{"PAID", "change"}, "PAID"},
        {{"PAID", "cancel"}, "REFUNDED"},
        {{"PAID", "print"}, "ISSUED"},
        {{"ISSUED", "enter"}, "USED"},
    };

    int n, accepted = 0;
    std::cin >> n;
    std::string state = "HELD", event;
    for (int i = 0; i < n; ++i) {
        std::cin >> event;
        const auto row = table.find({state, event});
        const bool ok = row != table.end();
        if (ok) {
            state = row->second;
            ++accepted;
        }
        std::cout << (ok ? "ok " : "refused ") << state << "\n";
    }
    std::cout << "accepted " << accepted << " refused " << n - accepted << "\n";
    return 0;
}`,
        Java: code`import java.util.Map;
import java.util.Scanner;

public class Main {
    // 狀態表：狀態 → 事件 → 下一個狀態；表裡沒有就是拒絕
    static final Map<String, Map<String, String>> TABLE = Map.of(
        "HELD", Map.of("pay", "PAID", "change", "HELD", "cancel", "CANCELLED", "expire", "CANCELLED"),
        "PAID", Map.of("change", "PAID", "cancel", "REFUNDED", "print", "ISSUED"),
        "ISSUED", Map.of("enter", "USED"));

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), accepted = 0;
        String state = "HELD";
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < n; i++) {
            String next = TABLE.getOrDefault(state, Map.of()).get(sc.next());
            if (next != null) {
                state = next;
                accepted++;
            }
            out.append(next != null ? "ok " : "refused ").append(state).append("\n");
        }
        out.append("accepted ").append(accepted).append(" refused ").append(n - accepted);
        System.out.println(out);
    }
}`,
        Python: code`# 狀態表：(狀態, 事件) 對應下一個狀態；表裡沒有就是拒絕
TABLE = {
    ("HELD", "pay"): "PAID",
    ("HELD", "change"): "HELD",
    ("HELD", "cancel"): "CANCELLED",
    ("HELD", "expire"): "CANCELLED",
    ("PAID", "change"): "PAID",
    ("PAID", "cancel"): "REFUNDED",
    ("PAID", "print"): "ISSUED",
    ("ISSUED", "enter"): "USED",
}

n = int(input())
state = "HELD"
accepted = 0
for _ in range(n):
    key = (state, input().strip())
    if key in TABLE:
        state = TABLE[key]
        accepted += 1
        print("ok", state)
    else:
        print("refused", state)
print("accepted", accepted, "refused", n - accepted)`,
        JavaScript: code`// 狀態表：「狀態 事件」對應下一個狀態；表裡沒有就是拒絕
const TABLE = new Map([
    ["HELD pay", "PAID"],
    ["HELD change", "HELD"],
    ["HELD cancel", "CANCELLED"],
    ["HELD expire", "CANCELLED"],
    ["PAID change", "PAID"],
    ["PAID cancel", "REFUNDED"],
    ["PAID print", "ISSUED"],
    ["ISSUED enter", "USED"],
]);

const [first, ...rest] = require("fs").readFileSync(0, "utf8").trim().split(/\s+/);
const n = Number(first);
let state = "HELD", accepted = 0;
const out = [];
for (const event of rest.slice(0, n)) {
    const next = TABLE.get(state + " " + event);
    if (next !== undefined) {
        state = next;
        accepted++;
    }
    out.push((next !== undefined ? "ok " : "refused ") + state);
}
out.push("accepted " + accepted + " refused " + (n - accepted));
console.log(out.join("\n"));`,
      },
      judge: 'none',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'sa10-d-borrow', title: '在櫃台辦理借書',
        description: '館員查詢讀者資料之後，由決策選一條路：可以再借就登記借出、把書交給讀者，其餘的情況說明原因；兩條路以合併收回，再走到終點。',
        diagram: activity({
          nodes: [['initial', '開始'], ['action', '查詢讀者資料'], ['decision', '可以再借？'], ['action', '登記借出'], ['action', '把書交給讀者'], ['action', '說明不能借的原因'], ['merge', '辦理完畢'], ['final', '結束']],
          flows: [['開始', '查詢讀者資料'], ['查詢讀者資料', '可以再借？'], ['可以再借？', '登記借出', '可以再借'], ['登記借出', '把書交給讀者'], ['可以再借？', '說明不能借的原因', 'else'],
            ['把書交給讀者', '辦理完畢'], ['說明不能借的原因', '辦理完畢'], ['辦理完畢', '結束']],
        }, 'a'),
      },
      {
        id: 'sa10-d-return', title: '還書：判斷有沒有人預約，通知與放書同時進行',
        description: '系統登記歸還之後看有沒有人預約。有人預約時，系統寄通知與館員把書放到保留架同時進行，兩件都做完才繼續；沒有人預約時，館員把書放回書架。',
        diagram: activity({
          partitions: ['館員', '系統'],
          nodes: [['initial', '收到書', '館員'], ['action', '掃描條碼', '館員'], ['action', '登記歸還', '系統'], ['decision', '有人預約？', '系統'], ['fork', '分頭處理', '系統'],
            ['action', '寄出到書通知', '系統'], ['action', '放到保留架', '館員'], ['join', '都做完了', '館員'], ['action', '放回書架', '館員'], ['merge', '還書完成', '館員'], ['final', '結束', '館員']],
          flows: [['收到書', '掃描條碼'], ['掃描條碼', '登記歸還'], ['登記歸還', '有人預約？'], ['有人預約？', '分頭處理', '有人預約'], ['有人預約？', '放回書架', 'else'], ['分頭處理', '寄出到書通知'],
            ['分頭處理', '放到保留架'], ['寄出到書通知', '都做完了'], ['放到保留架', '都做完了'], ['都做完了', '還書完成'], ['放回書架', '還書完成'], ['還書完成', '結束']],
        }, 'r'),
      },
      {
        id: 'sa10-d-pairing-wrong', title: '配錯了：決策用匯合收回，分叉用合併收回',
        description: '整理一本新書：封面破損就修補，否則直接包書套；接著同時貼條碼與建立書目資料，最後上架。兩個收回的地方都用錯了元素，違反本課的規則「決策與合併、分叉與匯合成對」。',
        diagram: activity({
          nodes: [['initial', '開始'], ['action', '檢查新書'], ['decision', '封面破損？'], ['action', '修補封面'], ['action', '包上書套'], ['join', '整理完成'], ['fork', '分頭登錄'],
            ['action', '貼條碼'], ['action', '建立書目資料'], ['merge', '登錄完成'], ['action', '上架'], ['final', '結束']],
          flows: [['開始', '檢查新書'], ['檢查新書', '封面破損？'], ['封面破損？', '修補封面', '破損'], ['封面破損？', '包上書套', 'else'], ['修補封面', '整理完成'], ['包上書套', '整理完成'], ['整理完成', '分頭登錄'],
            ['分頭登錄', '貼條碼'], ['分頭登錄', '建立書目資料'], ['貼條碼', '登錄完成'], ['建立書目資料', '登錄完成'], ['登錄完成', '上架'], ['上架', '結束']],
        }, 'w'),
        shows: ['act.pairing'],
      },
      {
        id: 'sa10-d-copy', title: '一本館藏的狀態（先不管預約）',
        description: '館藏一開始在架，可以借出再還回來，也可以送修再修好；修補時發現不能修，就報廢，館藏的一生結束。',
        diagram: machine({
          nodes: [['initial', '進館'], ['state', '在架'], ['state', '借出'], ['state', '修補中'], ['final', '已報廢']],
          transitions: [['進館', '在架'], ['在架', '借出', '借書'], ['借出', '在架', '還書'], ['在架', '修補中', '送修'], ['修補中', '在架', '修好'], ['修補中', '已報廢', '報廢']],
          events: ['借書', '還書', '送修', '修好', '報廢'],
        }, 'c'),
      },
      {
        id: 'sa10-d-copy-full', title: '一本館藏完整的一生',
        description: '還書時依有沒有人預約換到保留中或在架；保留中的書只有預約的人能借走，保留期滿就回到在架；在架的書盤點之後仍是在架。',
        diagram: machine({
          nodes: [['initial', '進館'], ['state', '在架'], ['state', '借出'], ['state', '保留中'], ['state', '修補中'], ['final', '已報廢']],
          transitions: [['進館', '在架'], ['在架', '借出', '借書'], ['在架', '在架', '盤點 / 記下盤點日期'], ['在架', '修補中', '送修'], ['借出', '保留中', '還書 [有人預約] / 通知預約的人'], ['借出', '在架', '還書 [沒有人預約]'],
            ['保留中', '借出', '借書 [是預約的人]'], ['保留中', '在架', '保留期滿'], ['修補中', '在架', '修好'], ['修補中', '已報廢', '報廢']],
          events: ['借書', '還書', '保留期滿', '盤點', '送修', '修好', '報廢'],
        }, 'f'),
        play: true,
      },
      {
        id: 'sa10-d-reservation-wrong', title: '一筆預約的狀態圖（有錯）',
        description: '三個違反本課規則的地方：有一個狀態走不到，有一個狀態離不開，有一個狀態收到同一個事件時兩條轉移都能走。狀態表裡還藏著一個沒有人管的事件。',
        diagram: machine({
          nodes: [['initial', '開始'], ['state', '排隊中'], ['state', '待取書'], ['state', '已暫停'], ['state', '待確認'], ['final', '已完成'], ['final', '已取消']],
          transitions: [['開始', '排隊中'], ['排隊中', '待取書', '書到館 / 寄出通知'], ['排隊中', '已暫停', '暫停'], ['待取書', '已完成', '取書'], ['待取書', '已取消', '逾期未取'], ['待取書', '排隊中', '逾期未取'], ['待確認', '排隊中', '確認']],
          events: ['書到館', '取書', '逾期未取', '暫停', '確認', '取消預約'],
        }, 'x'),
        shows: ['state.unreachable', 'state.nondeterministic', 'state.dead-end'],
      },
      {
        id: 'sa10-d-reservation', title: '一筆預約的狀態圖（修正後）',
        description: '三個狀態都走得到、離得開；每個狀態收到每個事件，不是換狀態，就是寫明忽略。',
        diagram: machine({
          nodes: [['initial', '開始'], ['state', '排隊中'], ['state', '待取書'], ['state', '已暫停'], ['final', '已完成'], ['final', '已取消']],
          transitions: [['開始', '排隊中'], ['排隊中', '待取書', '書到館 / 寄出通知'], ['排隊中', '已暫停', '暫停'], ['排隊中', '已取消', '取消預約'], ['待取書', '已完成', '取書'], ['待取書', '已取消', '逾期未取'], ['待取書', '已取消', '取消預約'],
            ['已暫停', '排隊中', '恢復'], ['已暫停', '已取消', '取消預約']],
          events: ['書到館', '取書', '逾期未取', '暫停', '恢復', '取消預約'],
          ignores: [['排隊中', ['取書', '逾期未取', '恢復']], ['待取書', ['書到館', '暫停', '恢復']], ['已暫停', ['書到館', '取書', '逾期未取', '暫停']]],
        }, 'v'),
      },
    ],
    exercises: [
      {
        id: 'sa10-x-flowers', kind: 'build', title: '畫出花店處理訂單的活動圖',
        statement: '一家網路花店這樣處理訂單：客服先確認地址，再看可不可以配送。地址不在配送範圍內時，客服通知顧客無法配送，這筆訂單就結束了（終點「無法配送」）。地址在配送範圍內時，分頭準備：花藝師包花束，客服寫卡片，兩件工作同時進行；兩件都完成、準備齊全之後，外送員才送花，走到終點「已送達」。三條泳道與前後的五個元素已經畫好，請補上其餘六個元素，再用控制流把它們接起來。菱形、粗線與終點不是誰的工作，放在哪一條泳道都可以。',
        hints: ['「依情況選一條走」和「同時進行」要用不同的元素：哪一種只走一條，哪一種每一條都走？', '兩件工作都完成才能送花，要用哪一種元素收回？', '守衛只寫在決策的流出：在配送範圍內是一條，其餘的情況選 else。', '通知顧客之後訂單就結束了，另外畫一個終點，不要接回送花。'],
        explanation: '「可以配送？」是決策，兩條流出都寫守衛；無法配送的那一條自己走到終點，所以不需要合併。「分頭準備」是分叉，「準備齊全」是匯合：匯合要等花束與卡片都完成，外送員才出發。如果用合併收回，其中一件做完就會去送花，還可能送兩次；如果把分叉畫成決策，就只會準備其中一樣。',
        terms: [
          ...terms(['partition'], ...LANES), ...terms(['initial'], '收到訂單'), ...terms(['action'], '確認地址', '通知無法配送', '包花束', '寫卡片', '送花', '修改地址'),
          ...terms(['decision', 'fork'], '可以配送？'), ...terms(['fork', 'decision'], '分頭準備'), ...terms(['merge', 'join'], '準備齊全'), ...terms(['final'], '無法配送', '已送達'),
        ],
        labels: ['在配送範圍內', 'else'],
        starter: flowers(FLOWER_FLOWS.slice(0, 2), FLOWER_NODES.slice(0, 5)),
        solution: flowers(),
        checks: [
          { id: 'R1', label: '需求 R1：花束由花藝師包', check: 'node', name: '包花束', kind: 'action', in: '花藝師' },
          { id: 'R2', label: '需求 R2：卡片由客服寫', check: 'node', name: '寫卡片', kind: 'action', in: '客服' },
          { id: 'R3', label: '需求 R3：確認地址之後，依能不能配送選一條路', check: 'node', name: '可以配送？', kind: 'decision' },
          { id: 'R4', label: '需求 R4：地址在配送範圍內，才分頭準備', check: 'edge', kind: 'flow', from: '可以配送？', to: '分頭準備', edgeLabel: '在配送範圍內' },
          { id: 'R5', label: '需求 R5：不能配送時，通知顧客之後就結束', check: 'path', from: '確認地址', to: '無法配送', via: '通知無法配送' },
          { id: 'R6', label: '需求 R6：不能配送的訂單不會送花', check: 'no-path', from: '通知無法配送', to: '送花' },
          { id: 'R7', label: '需求 R7：分頭準備時，兩件工作同時進行', check: 'node', name: '分頭準備', kind: 'fork' },
          { id: 'R8', label: '需求 R8：寫卡片不必等花束包好', check: 'no-path', from: '包花束', to: '寫卡片' },
          { id: 'R9', label: '需求 R9：包花束不必等卡片寫好', check: 'no-path', from: '寫卡片', to: '包花束' },
          { id: 'R10', label: '需求 R10：花束與卡片都完成，外送員才送花', check: 'no-path', from: '分頭準備', to: '送花', avoid: '準備齊全' },
        ],
        mistakes: [
          { diagram: flowers(FLOWER_FLOWS, renode('準備齊全', ['merge', '準備齊全', '外送員'])), rule: 'act.pairing', why: '用合併收回分叉：合併不等人，花束與卡片只要有一件做好，外送員就出發，還可能送兩次。' },
          { diagram: flowers(FLOWER_FLOWS, renode('分頭準備', ['decision', '分頭準備', '客服'])), rule: 'R7', why: '把分頭準備畫成決策，就只會包花束或寫卡片其中一件。' },
          { diagram: flowers(FLOWER_FLOWS, renode('包花束', ['action', '包花束', '客服'])), rule: 'R1', why: '包花束放在客服的泳道，變成由客服負責。' },
          { diagram: flowers(reflow('可以配送？', '通知無法配送', ['可以配送？', '通知無法配送'])), rule: 'act.guards', why: '不能配送的那一條沒有寫守衛，看不出什麼時候走。' },
          { diagram: flowers(reflow('通知無法配送', '無法配送', ['通知無法配送', '送花']), renode('無法配送')), rule: 'R6', why: '通知顧客無法配送之後，又接回送花。' },
          { diagram: flowers(reflow('寫卡片', '準備齊全', ['寫卡片', '送花'])), rule: 'R10', why: '寫完卡片直接接到送花，沒有等花束包好。' },
        ],
      },
      {
        id: 'sa10-x-order', kind: 'build', title: '畫出花店訂單的狀態圖',
        statement: '畫出花店一筆訂單的狀態圖。訂單成立時是「待付款」。待付款時收到付款，金額正確才變成「準備中」，系統同時寄出收據；金額不正確的付款不會被接受，圖上不必另外表示。準備中的訂單出貨之後變成「配送中」，送達之後就「完成」了。出貨之前，顧客可以取消訂單，訂單變成「已取消」；已經付款的訂單取消時，還要退款。完成與已取消的訂單都結束了，不再回應任何事件。其他沒有提到的情況，訂單都不受影響：請在每個狀態的「忽略的事件」勾選那些事件。',
        hints: ['先找狀態：訂單會停在哪裡等下一件事？付款與出貨是一瞬間的事，是事件。', '待付款與準備中都還沒有出貨，所以都能取消；其中哪一個已經付過款？', '「完成」與「已取消」之後不再回應任何事件，要畫成哪一種元素？', '最後看狀態表：還有「—」的格子，就是還沒有勾選忽略的事件。'],
        explanation: '訂單在三個狀態裡等待事件：待付款、準備中、配送中；完成與已取消是結束狀態。「準備中」就表示已經付款，所以退款寫在準備中的取消上，待付款的取消不必退款。配送中收到取消訂單要明白列為忽略：這正是最容易忘記的一格，沒有寫清楚，程式就可能讓已經出門的花也被取消。',
        terms: [...terms(['initial'], '開始'), ...terms(['state'], '待付款', '準備中', '配送中'), ...terms(['state', 'final'], '完成', '已取消'), ...terms(['state'], '付款', '收據')],
        labels: ORDER_EVENTS,
        guards: ['金額正確', '金額不正確'],
        actions: ['寄出收據', '退款'],
        rules: ['state.unhandled'],
        starter: order({ nodes: ORDER_NODES.slice(0, 2), transitions: ORDER.slice(0, 1), ignores: [] }),
        solution: order(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：付對金額、出貨、送達之後，訂單完成', check: 'run', events: [{ event: '付款', holds: ['金額正確'] }, { event: '出貨' }, { event: '送達' }], ends: '完成' },
          { id: 'R2', label: '需求 R2：金額不正確的付款不會被接受', check: 'run', events: [{ event: '付款', holds: ['金額不正確'] }], refuses: 1 },
          { id: 'R3', label: '需求 R3：出貨之後收到取消訂單，不受影響', check: 'run', events: [{ event: '付款', holds: ['金額正確'] }, { event: '出貨' }, { event: '取消訂單' }], ends: '配送中' },
          { id: 'R4', label: '需求 R4：取消已經付款的訂單時要退款', check: 'edge', kind: 'transition', from: '準備中', to: '已取消', edgeLabel: '取消訂單', action: '退款' },
          { id: 'R5', label: '需求 R5：其他的事件順序也要正確（順序不公開）', check: 'run', hidden: true, events: [{ event: '出貨' }, { event: '付款', holds: ['金額正確'] }, { event: '送達' }, { event: '取消訂單' }], ends: '已取消' },
        ],
        mistakes: [
          { diagram: order({ transitions: at(ORDER, 2, ['待付款', '準備中', '付款 / 寄出收據']) }), rule: 'R2', why: '付款沒有寫守衛，金額不對也變成準備中。' },
          { diagram: order({ transitions: [...ORDER, ['配送中', '已取消', '取消訂單']], ignores: ORDER_IGNORES.map(([s, e]) => [s, e.filter(x => s !== '配送中' || x !== '取消訂單')]) }), rule: 'R3', why: '配送中也能取消，花已經出門了。' },
          { diagram: order({ transitions: at(ORDER, 5, ['準備中', '已取消', '取消訂單']) }), rule: 'R4', why: '準備中的訂單已經付款，取消時沒有退款。' },
          { diagram: order({ ignores: ORDER_IGNORES.slice(0, 2) }), rule: 'state.unhandled', why: '配送中收到付款、出貨或取消訂單時，圖上沒有說該怎麼辦。' },
          { diagram: order({ nodes: ORDER_NODES.map(([kind, name]) => [name === '已取消' ? 'state' : kind, name]) }), rule: 'ref:node:已取消', why: '已取消畫成狀態，表示訂單取消之後還在等事件，而不是結束了。' },
          { diagram: order({ nodes: ORDER_NODES.map(([kind, name]) => [kind, name === '準備中' ? '付款' : name]), transitions: ORDER.map(([a, b, t]) => [a === '準備中' ? '付款' : a, b === '準備中' ? '付款' : b, t]), ignores: ORDER_IGNORES.map(([s, e]) => [s === '準備中' ? '付款' : s, e]) }), rule: 'distractor:付款', why: '把付款畫成狀態：付款是一瞬間的事件，付款之後訂單是在準備中。' },
        ],
      },
      {
        id: 'sa10-x-leave', kind: 'build', title: '修好請假單的狀態圖',
        statement: '一家公司用狀態圖規定請假單怎麼走，但是下面這張圖畫錯了。依照規定修好它；元素都不必新增或刪除，只要改轉移。規定是：請假單一開始是「草稿」，員工送出之後進入「主管審核」。主管核准時，請假三天以內就「已核准」；超過三天，還要進入「經理審核」，經理核准之後才「已核准」。主管或經理都可以退回，退回之後一律回到草稿，員工修改後再送出。只有在主管審核期間，員工可以撤回，請假單就「已撤回」。已核准與已撤回的請假單都結束了。',
        hints: ['先按「檢查」，看違反了哪些規則：哪個狀態走不到、離不開？哪個事件有兩條轉移可以走？', '看狀態表：哪一個事件整欄都是「—」？規定裡什麼時候會收到它？', '主管核准之後有兩種結果，兩條轉移都要寫守衛。', '經理審核收到核准與退回，各會到哪裡？'],
        explanation: '原來的圖有四個毛病：沒有轉移通往經理審核（走不到），經理審核也沒有轉移離開（離不開），主管審核收到退回有兩條轉移可以走，而撤回這個事件沒有人處理。把錯寫的退回改成撤回，就解決了後兩個；再補上主管審核到經理審核的轉移，並且替兩條核准寫上守衛，最後補上經理的核准與退回。不能把走不到的經理審核刪掉：規定裡真的有這一關，是圖少畫了轉移。',
        terms: [...terms(['initial'], '開始'), ...terms(['state'], '草稿', '主管審核', '經理審核'), ...terms(['final'], '已核准', '已撤回'), ...terms(['state'], '退回', '請假天數')],
        labels: LEAVE_EVENTS,
        guards: ['三天以內', '超過三天'],
        rules: ['state.dead-end'],
        starter: leave(LEAVE_WRONG),
        solution: leave(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：三天以內，主管核准就可以', check: 'run', events: [{ event: '送出' }, { event: '核准', holds: ['三天以內'] }], ends: '已核准' },
          { id: 'R2', label: '需求 R2：超過三天，主管核准之後還要經理審核', check: 'run', events: [{ event: '送出' }, { event: '核准', holds: ['超過三天'] }], ends: '經理審核' },
          { id: 'R3', label: '需求 R3：主管審核期間，員工可以撤回', check: 'run', events: [{ event: '送出' }, { event: '撤回' }], ends: '已撤回' },
          { id: 'R4', label: '需求 R4：經理退回之後，員工修改再送出，重新給主管審核', check: 'run', events: [{ event: '送出' }, { event: '核准', holds: ['超過三天'] }, { event: '退回' }, { event: '送出' }], ends: '主管審核' },
        ],
        mistakes: [
          { diagram: leave(at(at(LEAVE, 3, ['主管審核', '已核准', '核准']), 6, ['主管審核', '經理審核', '核准 [超過三天]'])), rule: 'state.nondeterministic', why: '只有一條核准寫了守衛：超過三天時，沒有守衛的那一條也可以走。' },
          { diagram: leave(at(at(LEAVE, 3, ['主管審核', '已核准', '核准 [超過三天]']), 6, ['主管審核', '經理審核', '核准 [三天以內]'])), rule: 'R1', why: '兩個守衛寫反了，三天以內反而要經理審核。' },
          { diagram: leave(LEAVE.slice(0, 6)), rule: 'state.dead-end', why: '經理審核沒有轉移離開，請假單進去就卡住了。' },
          { diagram: leave(LEAVE.filter(([a, b]) => a !== '經理審核' && b !== '經理審核'), LEAVE_NODES.filter(n => n[1] !== '經理審核')), rule: 'R2', why: '經理審核走不到，就把它刪掉：規定裡有這一關，是少畫了轉移。' },
          { diagram: leave(at(LEAVE, 8, ['經理審核', '主管審核', '退回'])), rule: 'R4', why: '經理退回時回到主管審核，員工沒有機會修改。' },
          { diagram: leave(at(LEAVE, 5)), rule: 'R3', why: '只刪掉畫錯的那一條退回，沒有補上撤回，員工就撤回不了。' },
        ],
      },
    ],
  },
};
