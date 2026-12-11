import type { LessonContent } from '../schema';
import { architecture, classes, machine, sequence, type Link } from '@/lib/model/build';
import type { ModelDiagram, ModelEdge, ModelTerm } from '@/lib/model/types';

/**
 * SA20 系統分析與設計島綜合專題. The island's capstone (challenge-stages): one system, the campus's lost property office,
 * from what people say to what the test plan and the briefing say, in five stages. Seven exercises: classifying what was
 * said (CA1), a use-case diagram (MD1), a sequence diagram that agrees with the class diagram beside it (MD3, MD4), an
 * item's state machine (MD5), a container diagram that agrees with the context diagram beside it (MD6), a matrix of tests
 * and requirements, and who is told what (CA1). A later stage starts from an earlier one's result, shown beside the editor.
 *
 * The examples are the library's, so no example shows an answer. The product owner's condition (§14.1a, 3): section
 * sa20-rules says which of the agreements between diagrams are the lesson's. Nothing here is new: the lesson names where
 * each step was taught. Every figure is illustrative.
 */
const SYSTEM = '失物招領系統';
const terms = (kinds: string[], ...names: string[]): ModelTerm[] => names.map(name => ({ name, kinds }));

// ---- stage 2: the use cases ------------------------------------------------------------------------------------------
// In the order the drawing is clearest in: no line passes behind another use case.
const ACTORS = ['失主', '值班人員', '校務系統', '郵件服務'], CASES = ['申請認領', '登記失物', '查詢失物', '確認身分', '審核認領'];
const CASE_LINKS: Link[] = [
  ['association', '失主', '查詢失物'], ['association', '失主', '申請認領'], ['association', '值班人員', '登記失物'], ['association', '值班人員', '審核認領'],
  ['include', '申請認領', '確認身分'], ['include', '登記失物', '確認身分'], ['include', '審核認領', '確認身分'],
  ['association', '校務系統', '確認身分'], ['association', '郵件服務', '審核認領'],
];
function caseDiagram(list: Link[] = CASE_LINKS, actors: string[] = ACTORS, inside: string[] = [], cases: string[] = CASES): ModelDiagram {
  const nodes = [...actors.map(name => ({ kind: 'actor', name })), ...inside.map(name => ({ kind: 'actor', name, in: 'g1' })), ...cases.map(name => ({ kind: 'use-case', name, in: 'g1' }))]
    .map((n, i) => ({ id: `n${i + 1}`, ...n }));
  const id = (name: string) => nodes.find(n => n.name === name)?.id ?? `missing:${name}`;
  const edges: ModelEdge[] = list.map(([kind, from, to], i) => ({ id: `e${i + 1}`, kind, from: id(from), to: id(to) }));
  return { notation: 'use-case', nodes, edges, groups: [{ id: 'g1', kind: 'boundary', name: SYSTEM }] };
}
/** A list of links without one (by its kind and ends), and with others. */
const relink = (list: Link[], drop: string, ...more: Link[]): Link[] => [...list.filter(([kind, a, b]) => `${kind} ${a} ${b}` !== drop), ...more];

// ---- stage 3: claiming an item, beside the class diagram ----------------------------------------------------------------
const LIFELINES: Parameters<typeof sequence>[0]['nodes'] = [['actor', '失主'], ['lifeline', '服務', '認領服務'], ['lifeline', '失物', '失物'], ['lifeline', '申請', '認領申請'], ['lifeline', '通知', '通知管道']];
const CLAIM: Link[] = [
  ['sync', '失主', '服務', '申請(編號, 特徵)'],
  ['sync', '服務', '失物', '可否認領()'],
  ['reply', '失物', '服務', '可以或不可以'],
  ['create', '服務', '申請', '建立(特徵)'],
  ['sync', '服務', '失物', '開始審核()'],
  ['reply', '失物', '服務', '完成'],
  ['async', '服務', '通知', '寄出(有新的申請)'],
  ['reply', '服務', '失主', '申請結果'],
];
const CLAIM_OPT: Parameters<typeof sequence>[0]['fragments'] = [['opt', [['可以認領', 4, 7]]]];
const claim = (messages: Link[] = CLAIM, fragments: Parameters<typeof sequence>[0]['fragments'] = CLAIM_OPT, nodes = LIFELINES): ModelDiagram => sequence({ nodes, messages, fragments });
/** The reference with the message at a position (from 1) replaced. */
const at = (list: Link[], position: number, ...by: Link[]): Link[] => [...list.slice(0, position - 1), ...by, ...list.slice(position)];

// ---- stage 4: an item's life, and the containers ------------------------------------------------------------------------
type Machine = Parameters<typeof machine>[0];
const EVENTS = ['申請認領', '核准', '退回', '領走', '逾期未領', '保管期滿'];
const STATES: Machine['nodes'] = [['initial', '開始'], ['state', '保管中'], ['state', '審核中'], ['state', '待領取'], ['final', '已領回'], ['final', '已捐出']];
const LIFE: NonNullable<Machine['transitions']> = [
  ['開始', '保管中'], ['保管中', '審核中', '申請認領'], ['審核中', '待領取', '核准 / 寄信通知'], ['審核中', '保管中', '退回 / 寄信通知'],
  ['待領取', '已領回', '領走'], ['待領取', '保管中', '逾期未領'], ['保管中', '已捐出', '保管期滿'],
];
const item = (transitions = LIFE, nodes = STATES): ModelDiagram => machine({ nodes, transitions, events: EVENTS });
const turn = (position: number, ...by: NonNullable<Machine['transitions']>) => [...LIFE.slice(0, position - 1), ...by, ...LIFE.slice(position)];

type Spec = Parameters<typeof architecture>[0];
const CONTEXT = 'sa20-f-context';
const OUTSIDE: Spec['nodes'] = [['person', '失主'], ['person', '值班人員'], ['external-system', '校務系統'], ['external-system', '郵件服務']];
const INSIDE: Spec['nodes'] = [['container', '失物網頁', SYSTEM], ['container', '值班畫面', SYSTEM], ['container', '失物服務', SYSTEM], ['container', '通知程式', SYSTEM], ['database', '失物資料庫', SYSTEM], ['queue', '通知佇列', SYSTEM]];
const CONTAINER_LINKS: Link[] = [
  ['use', '失主', '失物網頁'], ['use', '值班人員', '值班畫面'], ['call', '失物網頁', '失物服務'], ['call', '值班畫面', '失物服務'],
  ['read', '失物服務', '失物資料庫'], ['write', '失物服務', '失物資料庫'], ['call', '失物服務', '校務系統'],
  ['publish', '失物服務', '通知佇列'], ['subscribe', '通知程式', '通知佇列'], ['call', '通知程式', '郵件服務'],
];
const containers = (links: Link[] = CONTAINER_LINKS, nodes: Spec['nodes'] = [...OUTSIDE, ...INSIDE]): ModelDiagram =>
  architecture({ view: 'container', refines: { diagram: CONTEXT, node: 'fn1' }, boundary: SYSTEM, nodes, links });

// ---- stages 1 and 5 ----------------------------------------------------------------------------------------------------
const NEEDS = { n1: 'func', n2: 'func', n3: 'quality', n4: 'limit', n5: 'how', n6: 'limit', n7: 'how', n8: 'quality', n9: 'func' };
const BRIEF = { b1: 'boss', b2: 'boss', b3: 'desk', b4: 'desk', b5: 'team', b6: 'team', b7: 'boss', b8: 'desk' };
const TRACE: Record<string, string> = { 't1|R1': 'x', 't2|R2': 'x', 't3|R3': 'x', 't4|R4': 'x', 't5|R5': 'x', 't6|R4': 'x' };
const TESTS = ['t1', 't2', 't3', 't4', 't5', 't6', 't7'], REQUIREMENTS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'];

export const SA20: LessonContent = {
  lessonId: 'SA20',
  motivation: '校園裡一年撿到一千多件東西：雨傘、水壺、學生證、一隻左腳的球鞋。它們散在五個服務台的紙箱裡，失主得一處一處去問，所以有七百件等不到主人。總務長找上你：「做一個失物招領系統，這學期結束前要能用。」這一次沒有人告訴你下一步是什麼。需求要自己聽出來，圖要自己畫，而且前後要說得通；最後還要站到總務長面前，說明為什麼這樣設計、要花多久。前面十九課學過的工具，這一課全部用上。',
  sections: [
    {
      id: 'sa20-how', title: '五個關卡，一個系統',
      blocks: [
        { type: 'p', text: '前面每一課教一種工具，用完就換下一個例子。真正的專案不是這樣：同一個系統，從頭走到尾，前面說錯一句話，後面的圖全部跟著錯。這一課用同一個題目走完五個關卡：' },
        { type: 'table', head: ['關卡', '要做出什麼', '用到哪幾課'], rows: [
          ['一　需求', '從大家說的話，整理出有編號的需求', 'SA03–SA05'],
          ['二　使用案例', '誰用這個系統做什麼', 'SA06'],
          ['三　類別與循序', '一件事怎麼一步一步完成，和類別圖一致', 'SA08、SA09、SA11'],
          ['四　狀態與架構', '一件失物的一生；系統由哪些部分組成', 'SA10、SA12、SA15'],
          ['五　測試與簡報', '每一條需求都有測試；向不同的人說明', 'SA15–SA19'],
        ] },
        { type: 'p', text: '後面的關卡會用到前面的結果。卡住的時候，回到那一課看一下，再回來繼續。不必一次做完，每個關卡都可以分開做；只是離開這一頁之後，還沒做完的圖不會保留。' },
      ],
    },
    {
      id: 'sa20-needs', title: '第一關　從大家說的話，整理出需求',
      blocks: [
        { type: 'p', text: '你訪談了四種人：服務台的值班人員、找東西的失主、出錢的總務長，還有管機器的資訊組。他們說的話混在一起，有四種：' },
        { type: 'table', head: ['種類', '怎麼認', '圖書館的例子（SA04、SA05）'], rows: [
          ['功能性需求', '系統要做什麼', '讀者可以在網路上預約圖書'],
          ['非功能性需求', '做得多好：多快、多安全、多好學', '三百人同時查詢，三秒內看到結果'],
          ['限制', '不能商量的條件：法規、期限、經費', '個人資料要照法律保管'],
          ['做法', '有人已經替你想好怎麼做了', '「按鈕放右上角」「用試算表就好」'],
        ] },
        { type: 'p', text: '前三種都要寫進規格。第四種要小心：它說的是答案，不是問題。不要馬上照做，也不要直接拒絕，先問「為什麼」，常常會問出背後真正的需求。' },
        { type: 'example', id: 'sa20-lost-talk' },
        { type: 'p', text: '整理、追問，再和大家確認之後，留下這七條需求。之後每一關，都用編號來指它們：' },
        { type: 'table', head: ['編號', '需求', '誰提的'], rows: [
          ['R1', '值班人員可以登記撿到的東西，附一張照片', '值班人員'],
          ['R2', '任何人不必登入，就查得到類別、日期與地點；但是看不到特徵，免得有人冒領', '失主、總務長'],
          ['R3', '失主登入之後，可以寫出特徵，申請認領', '失主'],
          ['R4', '值班人員可以核准或退回申請，系統寄信通知失主結果', '值班人員'],
          ['R5', '核准之後，失主 7 天沒有來領，東西回到保管中，別人可以再申請', '值班人員'],
          ['R6', '保管中滿六個月沒有人申請，改成已捐出；正在審核或等人來領的不算', '總務長'],
          ['R7', '五百人同時查詢，兩秒內看到結果', '失主'],
        ] },
      ],
    },
    {
      id: 'sa20-usecases', title: '第二關　誰用它做什麼',
      blocks: [
        { type: 'p', text: '有了需求，就能畫使用案例圖。SA06 說過三個判斷：' },
        { type: 'list', items: [
          '參與者是直接和系統互動的角色，可以是人，也可以是別的系統。得到好處、但是不碰系統的人，不是參與者。',
          '使用案例是參與者想完成的一件事，不是其中的一個步驟。',
          '好幾個使用案例都一定要做的共同步驟，抽出來用 include。',
        ] },
        { type: 'p', text: '學校規定登入一律用校務系統的帳號，寄信一律用學校的郵件服務。它們是別的系統，所以也是參與者。有一個角色容易弄錯：撿到東西的人只是把東西交給服務台，從頭到尾沒有碰過系統。' },
        { type: 'callout', tone: 'tip', title: '畫完之後，拿需求對一遍', text: '一條一條唸需求，用手指著圖：這一條在哪裡？R7 找不到是正常的，它說的是「多快」，使用案例圖畫不出來，要寫進規格，到第五關用測試驗證。' },
      ],
    },
    {
      id: 'sa20-design', title: '第三關　類別圖與循序圖要說得通',
      blocks: [
        { type: 'p', text: '類別圖說「有哪些東西、各自會做什麼」，循序圖說「一件事發生的時候，誰叫誰做什麼」。兩張圖畫的是同一個系統，所以循序圖裡每一次呼叫，對方都要真的有這個操作。下面是圖書館的「續借」，先看類別圖：' },
        { type: 'example', id: 'sa20-d-classes' },
        { type: 'p', text: '再看循序圖。網站檢查出一個問題：' },
        { type: 'example', id: 'sa20-d-mismatch' },
        { type: 'p', text: '循序圖叫借閱紀錄「延長到期日」，類別圖上卻沒有這個操作。哪一張錯了？不能一看到就補進類別圖，要先想：這件事本來就該由借閱紀錄做嗎？到期日是它的資料，由它自己改很合理（SA11 的職責分配），所以這裡是類別圖漏了。如果循序圖是叫「讀者」延長到期日，錯的就是循序圖。' },
        { type: 'p', text: '先畫循序圖，常常能發現類別圖漏了什麼。這不是做錯了，這正是畫兩張圖的用處。' },
      ],
    },
    {
      id: 'sa20-behavior', title: '第四關　一件失物的一生，一個系統的樣子',
      blocks: [
        { type: 'p', text: '第三關看的是一件事怎麼完成。換個角度，盯著一件失物看：從送進服務台到離開，它會停在哪些狀態？R4、R5、R6 說的都是這件事，但是分散在三條需求裡，放進一張狀態圖才看得出有沒有漏洞。' },
        { type: 'p', text: '最值得檢查的是「兩條需求撞在一起」的時候。例如：一件東西剛好滿六個月，而這時候有人申請，值班人員正在審核。捐掉還是不捐？R6 的後半句回答了這個問題。如果當初沒有寫，畫到這裡就會發現，那就回頭去問總務長，把答案補進需求。' },
        { type: 'p', text: '接著把鏡頭拉遠，看整個系統。先用脈絡圖（SA15）確定它和誰往來，再打開來，畫出裡面的容器。有一個設計的決定要在這一關做：值班人員核准之後要寄信，萬一郵件服務正在停機，怎麼辦？團隊討論了兩個做法：' },
        { type: 'table', head: ['做法', '好處', '代價'], rows: [
          ['失物服務直接呼叫郵件服務', '簡單，少兩個部分', '郵件服務一停機，核准也跟著失敗，值班人員的工作卡住'],
          ['失物服務把通知放進佇列，通知程式再慢慢寄', '郵件服務停機時，登記與審核照常', '多了佇列與通知程式要照顧；信可能晚幾分鐘才到'],
        ] },
        { type: 'p', text: '失主等的是幾天，不差幾分鐘；值班人員面前卻可能排著隊。所以團隊選了第二個，並且寫成一份架構決策紀錄。' },
      ],
    },
    {
      id: 'sa20-adr', title: '把決定寫下來：ADR',
      blocks: [
        { type: 'p', text: '半年後換了一個工程師，看到佇列會想：寄個信而已，何必這麼麻煩？架構決策紀錄（ADR，SA15）就是寫給這個人看的：' },
        { type: 'table', head: ['欄位', 'ADR-2：通知經過佇列寄出'], rows: [
          ['狀態', '已接受'],
          ['脈絡', '核准或退回申請之後要寄信（R4）。學校的郵件服務每個月會停機兩三次，每次幾十分鐘。值班人員不能等。'],
          ['決策', '失物服務把通知放進佇列，由通知程式取出來，呼叫郵件服務；失敗就過五分鐘再試。'],
          ['替代方案', '直接呼叫郵件服務：比較簡單，但是停機時值班人員沒辦法審核。'],
          ['後果', '審核不受郵件服務影響。信會晚幾秒到幾分鐘。多了兩個部分要監控：佇列塞住時，要有人知道。'],
        ] },
        { type: 'p', text: '好的 ADR 把壞處也寫出來。只寫好處，讀的人會懷疑你沒有想清楚；真的出問題的時候，也不知道是意外，還是早就接受的代價。' },
      ],
    },
    {
      id: 'sa20-delivery', title: '第五關　測試、上線，然後說服大家',
      blocks: [
        { type: 'p', text: '測試計畫最重要的一件事，是需求和測試要對得起來。這張對照叫追溯矩陣（traceability matrix），要往兩個方向看：' },
        { type: 'list', items: [
          '從需求看：有沒有哪一條需求，沒有任何測試？那一條做對了沒有，誰也不知道。',
          '從測試看：有沒有哪一個測試，對不到任何需求？可能是漏寫了一條需求，也可能是做了沒有人要的東西。',
        ] },
        { type: 'example', id: 'sa20-lost-tests' },
        { type: 'p', text: '上線的計畫用 SA17 與 SA18 的方法。五個服務台的做法都一樣，所以採用試點：先在圖書館的服務台用兩週，其他四處照舊，沒有問題再一起換。' },
        { type: 'table', head: ['週次', '工作', '完成的樣子'], rows: [
          ['1', '確認需求與設計', '總務長在需求與 ADR 上簽名'],
          ['2–4', '實作與測試', '追溯矩陣上，每一條需求都有通過的測試'],
          ['5–6', '圖書館的服務台試點', '兩週內沒有弄丟任何一筆登記'],
          ['7', '五個服務台一起換', '舊的紙本登記單收進倉庫，保留一學期'],
        ] },
        { type: 'p', text: '最後要向大家說明。同一個系統，對不同的人要說不同的事：決定要不要做的人，想知道值不值得；每天要用的人，想知道自己的工作會怎麼變；要做出來的人，想知道為什麼這樣設計。把工程師的細節講給總務長聽，或是把經費講給值班人員聽，都是在浪費對方的時間。' },
        { type: 'example', id: 'sa20-lost-brief' },
      ],
    },
    {
      id: 'sa20-rules', title: '前後一致的檢查清單',
      blocks: [
        { type: 'p', text: '交出去之前，用這張表檢查一遍。它也說明哪些是記法本身的規定，哪些是本課的規則：' },
        { type: 'table', head: ['兩邊', '要一致的地方', '誰的規定'], rows: [
          ['需求與使用案例圖', '每一條功能性需求，都找得到對應的使用案例', '本課的規則'],
          ['使用案例圖與脈絡圖', '參與者，就是脈絡圖上的人物與外部系統', '本課的規則；UML 與 C4 是兩套記法，沒有互相規定'],
          ['循序圖與類別圖', '每一次呼叫的操作，類別圖上都有', '本課的規則；UML 允許兩張圖各畫一部分'],
          ['狀態圖與需求', '每一條「什麼時候會變成什麼」的需求，都走得到', '本課的規則'],
          ['脈絡圖與容器圖', '往來的對象與方向都相同', '本課的規則；C4 建議一致，沒有規定要逐條對應'],
          ['需求與測試', '每一條需求至少有一個測試', '常見的做法；有些品質要用別的方法驗證'],
        ] },
        { type: 'p', text: '清單上的每一項，改了一邊就要檢查另一邊。所以小的改動也要走 SA19 的變更請求：先問影響誰，再動手。' },
        { type: 'callout', tone: 'tip', title: '完成這座島之後', text: '系統分析與設計的每一步，都是在問同一個問題：我們真的了解要解決的是什麼嗎？接下來可以到管理資訊系統島，看組織怎麼用系統；到介面設計島，學怎麼讓系統好用；或是到系統與雲端工程群島，把設計好的系統真的放上線。' },
      ],
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '失物招領系統：五個關卡',
    stages: [
      {
        title: '需求', concepts: ['SA03', 'SA04', 'SA05'],
        goal: '把訪談聽到的九句話，分成功能性需求、非功能性需求、限制與做法。',
        detail: '做法不是需求：先問為什麼，問出背後真正想解決的事。整理好的需求一條一個編號，之後的每一張圖、每一個測試都用編號指它。',
      },
      {
        title: '使用案例', concepts: ['SA06'],
        goal: '畫出使用案例圖：失主、值班人員與兩個外部系統，各自和哪些使用案例有關，哪些共用「確認身分」。',
        detail: '拾獲東西的人沒有碰過系統，所以不是參與者。查詢不必登入，所以不 include 確認身分。畫完拿需求一條一條對。',
      },
      {
        title: '類別與循序', concepts: ['SA08', 'SA09', 'SA11'],
        goal: '看著類別圖，畫出「申請認領」的循序圖：每一次呼叫，類別圖上都要有那個操作。',
        detail: '東西已經有人在審核時，不能再申請，所以建立申請、開始審核與通知都放在 opt 裡；回覆失主放在外面。',
      },
      {
        title: '狀態與架構', concepts: ['SA10', 'SA12', 'SA15'],
        goal: '畫出一件失物的狀態圖，再打開脈絡圖，畫出系統的六個容器。',
        detail: '逾期沒領回到保管中，保管期滿才捐出。通知經過佇列，郵件服務停機時，登記與審核照常。',
      },
      {
        title: '測試與簡報', concepts: ['SA16', 'SA17', 'SA18', 'SA19'],
        goal: '填出測試與需求的追溯矩陣，找出沒有測試的需求與沒有需求的測試；再把八句話分給三種聽眾。',
        detail: '決定的人聽值不值得，使用的人聽工作怎麼變，做的人聽為什麼這樣設計。',
      },
    ],
  },
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'sa20-q-gap', prompt: '畫失物的狀態圖時，你發現需求沒有說：「失主領走之後，發現拿錯了，怎麼辦？」最好的做法是什麼？',
      options: ['先照自己的想法畫，之後有人反應再改', '不畫這一段，因為需求沒有寫', '回頭問總務處，把答案補進需求，再改圖', '在圖上寫一個問號，交給工程師決定'],
      answer: 2, explanation: '畫圖本來就會發現需求的漏洞，這是它的用處。決定怎麼處理的是提需求的人，不是畫圖的人，也不是工程師。問清楚、補進需求，再改圖，前後才會一致。',
    },
    {
      id: 'sa20-q-mismatch', prompt: '循序圖裡，「認領服務」叫「失物」做「寄信通知()」。類別圖的「失物」沒有這個操作，「通知管道」有「寄出()」。最可能錯的是哪一邊？',
      options: ['循序圖：寄信不是失物該做的事，應該叫通知管道', '類別圖：「失物」漏了「寄信通知()」', '兩邊都對，因為 UML 允許不一樣', '兩邊都錯，應該刪掉通知'],
      answer: 0, explanation: '兩張圖不一致時，先想這件事該由誰做。失物知道自己的特徵與狀態，不知道怎麼寄信；寄信是通知管道的職責。硬把操作補進「失物」，圖是一致了，設計卻變差了。',
    },
    {
      id: 'sa20-q-actor', prompt: '使用案例圖上，「郵件服務」是一個參與者。到了容器圖，它應該畫在哪裡？',
      options: ['系統邊界裡，因為系統要用它寄信', '不必畫，因為它不是我們做的', '系統邊界裡，畫成一個容器', '系統邊界外，畫成外部系統'],
      answer: 3, explanation: '參與者是系統外面、和系統互動的角色。它換了一種記法，位置沒有變：還是在邊界外。不畫出來，就看不出系統依賴它，也想不到它停機時會怎樣。',
    },
    {
      id: 'sa20-q-how', prompt: '值班人員說：「登記的畫面要有一個下拉選單，列出全校 240 個地點。」身為分析師，接下來最適合問什麼？',
      options: ['「下拉選單要什麼顏色？」', '「為什麼需要選地點？登記時會遇到什麼困難？」', '「可以改成用打字的嗎？」', '「這 240 個地點的清單在哪裡？」'],
      answer: 1, explanation: '下拉選單是做法，不是需求。問為什麼，也許會知道：每個人寫的地點名稱都不同，失主才查不到。真正的需求是「同一個地點要有同一個名稱」，做法可以有很多種，240 項的選單未必最好。',
    },
    {
      id: 'sa20-q-notest', prompt: '追溯矩陣上，R6「保管滿六個月改成已捐出」那一欄是空的。這表示什麼？',
      options: ['R6 不重要，可以從需求裡刪掉', '沒有測試會檢查 R6，做錯了也不會發現', 'R6 已經通過了，所以不必測', '追溯矩陣畫錯了，每一欄都要有勾'],
      answer: 1, explanation: '空白的欄位是在提醒：這一條沒有任何測試。應該補一個，例如把測試環境的時間往後撥六個月。隨便打一個勾讓矩陣好看，只是把問題藏起來。',
    },
    {
      id: 'sa20-q-change', prompt: '總務處把 R5 的「7 天」改成「14 天」。下列哪一樣最不需要跟著檢查？',
      options: ['檢查逾期的那一個測試', '核准通知信裡寫的期限', '服務台牆上的說明', '容器圖上有哪些容器'],
      answer: 3, explanation: '改的是一個期限，系統由哪些部分組成完全不受影響。測試的時間要改，通知信與牆上的說明都寫著 7 天，也要改。影響分析（SA19）不只找程式，也要找文件。',
    },
    {
      id: 'sa20-q-adr', prompt: '下列哪一句話，最應該寫在 ADR-2 的「後果」裡？',
      options: ['通知信可能晚幾分鐘才寄到，而且佇列塞住時要有人知道', '學校的郵件服務每個月會停機兩三次', '失物服務把通知放進佇列', '也可以直接呼叫郵件服務'],
      answer: 0, explanation: '後果寫的是「做了這個決定之後會怎樣」，好的壞的都要寫。停機的次數是脈絡，放進佇列是決策，直接呼叫是替代方案。',
    },
    {
      id: 'sa20-q-pilot', prompt: '五個服務台的做法都一樣，同仁沒有用過這類系統，而且每天的失物不多。為什麼適合先在一個服務台試點？',
      options: ['因為試點不需要訓練值班人員', '因為一個服務台的資料，不必轉換', '出了問題只影響一處，也能從真實的使用學到東西', '因為試點之後，其他四處就不必測試了'],
      answer: 2, explanation: '試點把風險縮小到一處，學到的可以直接用在其他四處，因為做法都一樣。試點的值班人員還是要訓練，資料也還是要處理；其他四處上線前，也要確認環境是對的。',
    },
    {
      id: 'sa20-q-nfr', prompt: 'R7「五百人同時查詢，兩秒內看到結果」在使用案例圖與狀態圖上都找不到。這樣可以嗎？',
      options: ['可以，它說的是做得多快，寫在規格裡，再用測試驗證', '不可以，所有的需求都要畫在圖上', '可以，因為它不算需求', '不可以，應該加一個「快速查詢」的使用案例'],
      answer: 0, explanation: '圖畫的是系統做什麼、由什麼組成。多快、多安全這類非功能性需求，通常寫在規格裡，用測試或量測來驗證。沒有畫在圖上不代表不重要，所以更要記得放進測試計畫。',
    },
    {
      id: 'sa20-q-brief', prompt: '你有五分鐘向總務長簡報，目的是請總務長同意開始做。第一張投影片放什麼最好？',
      options: ['容器圖，並說明佇列的好處', '七條需求的完整內容', '團隊成員與分工', '一年七百件東西等不到主人，這個系統怎麼改善、要花多少'],
      answer: 3, explanation: '做決定的人最先想知道的是：問題有多大？做了會變好多少？代價是什麼？容器圖是給工程師看的，七條需求可以附在後面。順序反過來，五分鐘過去了，還沒說到重點。',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'sa20-d-classes', title: '圖書館：和續借有關的類別',
        description: '借閱服務負責續借；每一次借閱，都是一筆借閱紀錄。',
        diagram: classes({
          nodes: [['class', '借閱服務', ['+續借(條碼)：String']], ['class', '借閱紀錄', ['-到期日：Date', '+可否續借()：boolean']], ['interface', '通知管道', ['+寄出(收件人, 內容)']]],
          links: [['navigable', '借閱服務', '借閱紀錄', ['1', '0..*']], ['dependency', '借閱服務', '通知管道']],
        }, 'c'),
      },
      {
        id: 'sa20-d-mismatch', title: '圖書館：續借的循序圖，和類別圖不一致',
        description: '讀者在網頁上續借一本書。',
        diagram: sequence({
          nodes: [['actor', '讀者'], ['lifeline', '服務', '借閱服務'], ['lifeline', '紀錄', '借閱紀錄']],
          messages: [['sync', '讀者', '服務', '續借(條碼)'], ['sync', '服務', '紀錄', '可否續借()'], ['reply', '紀錄', '服務', '可以'], ['sync', '服務', '紀錄', '延長到期日()'], ['reply', '紀錄', '服務', '新的到期日'], ['reply', '服務', '讀者', '續借結果']],
        }, 's'),
        shows: ['seq.unknown-operation'],
      },
    ],
    exercises: [
      {
        id: 'sa20-x-cases', kind: 'build', title: '第二關：失物招領系統的使用案例圖',
        statement: '依需求 R1 到 R4，畫出失物招領系統的使用案例圖。值班人員登記失物、審核認領；失主查詢失物、申請認領。除了查詢以外，其他三件事都要先確認身分，確認身分時向學校的校務系統查帳號。審核之後的通知信，交給學校的郵件服務寄。',
        hints: ['參與者有四個，其中兩個是別的系統。撿到東西的人，自己碰過系統嗎？', '三個使用案例都 include 同一個「確認身分」，箭頭從需要它的那一個出發。', '郵件服務和哪一個使用案例有關？看 R4。'],
        explanation: '四個參與者：失主、值班人員、校務系統與郵件服務。查詢失物不必登入，所以沒有 include；其他三個都 include 確認身分，共用同一段行為。拾獲者把東西交給服務台，由值班人員登記，拾獲者沒有碰過系統。「登入」是確認身分的一個步驟，不必另外畫。',
        terms: [...terms(['boundary'], SYSTEM), ...terms(['actor', 'use-case'], ...ACTORS, ...CASES, '拾獲者', '登入', '失物資料庫')],
        starter: caseDiagram([], ['失主'], [], ['查詢失物']),
        solution: caseDiagram(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：值班人員登記失物', check: 'edge', kind: 'association', from: '值班人員', to: '登記失物' },
          { id: 'R2', label: '需求 R2：查詢失物不必登入', check: 'no-edge', kind: 'include', from: '查詢失物', to: '確認身分' },
          { id: 'R3', label: '需求 R3：申請認領之前要先確認身分', check: 'edge', kind: 'include', from: '申請認領', to: '確認身分', hint: 'include 的箭頭從需要它的使用案例出發。' },
          { id: 'R4', label: '需求 R4：審核之後，由郵件服務寄信通知', check: 'edge', kind: 'association', from: '郵件服務', to: '審核認領' },
        ],
        mistakes: [
          { diagram: caseDiagram([...CASE_LINKS, ['include', '查詢失物', '確認身分']]), rule: 'R2', why: '查詢也 include 了確認身分：這樣一來，只是想看看有沒有人撿到雨傘，也得先登入。' },
          { diagram: caseDiagram(relink(CASE_LINKS, 'include 申請認領 確認身分', ['include', '確認身分', '申請認領'])), rule: 'R3', why: 'include 的箭頭畫反了，變成每次確認身分都要申請認領一次。' },
          { diagram: caseDiagram(CASE_LINKS, ['失主', '值班人員', '郵件服務'], ['校務系統']), rule: 'uc.actor-outside', why: '校務系統是學校的另一套系統，我們只是向它查帳號，所以畫在邊界外。' },
          { diagram: caseDiagram([...CASE_LINKS, ['association', '拾獲者', '登記失物']], [...ACTORS, '拾獲者']), rule: 'distractor:拾獲者', why: '拾獲者把東西交給服務台就離開了，操作系統的是值班人員。' },
          { diagram: caseDiagram(relink(CASE_LINKS, 'association 郵件服務 審核認領'), ACTORS.slice(0, 3)), rule: 'R4', why: '忘了郵件服務：從圖上看不出這個系統要靠別人寄信。' },
        ],
      },
      {
        id: 'sa20-x-claim', kind: 'build', title: '第三關：「申請認領」的循序圖',
        statement: '上方是團隊畫好的類別圖。把「申請認領」畫成循序圖：失主向認領服務送出「申請(編號, 特徵)」。服務問失物「可否認領()」，失物回覆「可以或不可以」。可以認領的時候，服務建立一筆認領申請「建立(特徵)」，再請失物「開始審核()」，失物回覆「完成」，最後請通知管道「寄出(有新的申請)」給值班人員，不必等它。不可以認領的時候（例如已經有人在申請），這些都不做。不論可不可以，服務最後都回覆失主「申請結果」。',
        hints: ['只有一種情況要多做事，另一種什麼都不做：用 opt，守衛是「可以認領」。', '先把八則訊息依序加完，再加片段，選它從第幾則包到第幾則。', '認領申請原本不存在，用哪一種訊息？通知不必等，用哪一種訊息？'],
        explanation: 'opt 包住建立申請、開始審核、它的回覆與寄出通知；問失物與回覆失主在外面，因為兩種情況都會發生。能不能認領由失物自己回答，因為它知道自己現在的狀態。這裡的「開始審核」，就是第四關狀態圖上從「保管中」到「審核中」的那一步。',
        terms: [{ name: '失主', kinds: ['actor'] }, { name: '服務', kinds: ['lifeline'], type: '認領服務' }, { name: '失物', kinds: ['lifeline'], type: '失物' }, { name: '申請', kinds: ['lifeline'], type: '認領申請' },
          { name: '通知', kinds: ['lifeline'], type: '通知管道' }, { name: '審核', kinds: ['lifeline'], type: '審核服務' }],
        labels: ['申請(編號, 特徵)', '可否認領()', '可以或不可以', '建立(特徵)', '開始審核()', '完成', '寄出(有新的申請)', '申請結果', '登記領回()'],
        guards: ['可以認領', '不可以認領', '已登入'],
        fixed: [{ id: 'sa20-f-classes', title: '失物招領系統的類別圖', diagram: classes({
          nodes: [['class', '認領服務', ['+申請(編號, 特徵)：String', '+核准(編號)', '+退回(編號)']], ['class', '失物', ['-編號：String', '-類別：String', '-特徵：String', '+可否認領()：boolean', '+開始審核()', '+登記領回()']],
            ['class', '認領申請', ['-特徵：String', '-日期：Date']], ['interface', '通知管道', ['+寄出(收件人, 內容)']]],
          links: [['dependency', '認領服務', '通知管道'], ['navigable', '認領服務', '失物', ['1', '0..*']], ['association', '失物', '認領申請', ['1', '0..*']]],
        }, 'f') }],
        starter: claim([], [], LIFELINES.slice(0, 2)),
        solution: claim(),
        rules: ['seq.unknown-type', 'seq.unknown-operation'],
        fromReference: true,
        checks: [
          { id: 'Q1', label: '可以認領時，建立申請、開始審核並通知，最後回覆失主', check: 'order', exact: true, given: { holds: ['可以認領'] },
            messages: ['申請(編號, 特徵)', '可否認領()', '可以或不可以', '建立(特徵)', '開始審核()', '完成', '寄出(有新的申請)', '申請結果'] },
          { id: 'Q2', label: '不可以認領時，什麼都不建立，只回覆失主', check: 'order', exact: true, given: { holds: [] },
            messages: ['申請(編號, 特徵)', '可否認領()', '可以或不可以', '申請結果'] },
        ],
        mistakes: [
          { diagram: claim(CLAIM, []), rule: 'Q2', why: '沒有畫片段：已經有人在申請的東西，還是又建立了一筆申請。' },
          { diagram: claim(CLAIM, [['opt', [['可以認領', 4, 6]]]]), rule: 'Q2', why: '通知放到了片段外面：沒有申請成功，值班人員還是收到「有新的申請」。' },
          { diagram: claim(CLAIM, [['opt', [['可以認領', 4, 8]]]]), rule: 'Q2', why: '回覆也包進了 opt：不可以認領的時候，失主按下去就沒有下文了。' },
          { diagram: claim(at(CLAIM, 5, ['sync', '服務', '申請', '開始審核()']).map(m => m[3] === '完成' ? ['reply', '申請', '服務', '完成'] as Link : m)), rule: 'seq.unknown-operation', why: '「開始審核()」送給了認領申請，但類別圖上這是失物的操作：狀態改變的是失物。' },
          { diagram: claim(at(CLAIM, 2, ['sync', '服務', '審核', '可否認領()']).map(m => m[3] === '可以或不可以' ? ['reply', '審核', '服務', '可以或不可以'] as Link : m), CLAIM_OPT, [...LIFELINES, ['lifeline', '審核', '審核服務']]), rule: 'seq.unknown-type', why: '類別圖上沒有「審核服務」這個類別。能不能認領，問失物自己就知道。' },
        ],
      },
      {
        id: 'sa20-x-life', kind: 'build', title: '第四關之一：一件失物的狀態圖',
        statement: '畫出一件失物的狀態圖。登記之後是「保管中」。有人申請認領，就變成「審核中」。審核中的失物，核准之後變成「待領取」，退回的話回到「保管中」；不管核准還是退回，系統都寄信通知。待領取的失物，失主領走就是「已領回」；逾期未領，就回到「保管中」。「保管中」的失物保管期滿，就變成「已捐出」；審核中與待領取的不算。已領回與已捐出的，都結束了。',
        hints: ['先找會停下來等的狀態：三個。申請、核准、領走都是一瞬間的事，是事件。', '寄信通知是轉換時順便做的事，寫在轉換的動作上。', '「已捐出」只有一條路進得去，從哪裡？'],
        explanation: '三個狀態在等事件，兩個結束狀態。從「待領取」逾期會回到「保管中」，所以同一件東西可能繞好幾圈，這就是為什麼「保管期滿」只能從保管中出發：別人正在等審核的東西，不會忽然被捐掉。寄信寫在核准與退回兩條轉換上，漏掉任何一條，就有一位失主等不到結果。',
        terms: [...terms(['initial'], '開始'), ...terms(['state'], '保管中', '審核中', '待領取'), ...terms(['state', 'final'], '已領回', '已捐出'), ...terms(['state'], '核准', '寄信')],
        labels: EVENTS,
        actions: ['寄信通知'],
        starter: item(LIFE.slice(0, 1), STATES.slice(0, 2)),
        solution: item(),
        fromReference: true,
        checks: [
          { id: 'R3', label: '需求 R3、R4：申請、核准、領走之後，失物已領回', check: 'run', events: [{ event: '申請認領' }, { event: '核准' }, { event: '領走' }], ends: '已領回' },
          { id: 'R4', label: '需求 R4：退回之後，別人可以再申請', check: 'run', events: [{ event: '申請認領' }, { event: '退回' }, { event: '申請認領' }], ends: '審核中' },
          { id: 'R5', label: '需求 R5：逾期沒有來領，回到保管中', check: 'run', events: [{ event: '申請認領' }, { event: '核准' }, { event: '逾期未領' }], ends: '保管中' },
          { id: 'R6', label: '需求 R6：正在審核的失物，保管期滿也不捐出', check: 'run', events: [{ event: '申請認領' }, { event: '保管期滿' }], refuses: 2 },
          { id: 'R7', label: '其他的事件順序也要正確（順序不公開）', check: 'run', hidden: true, events: [{ event: '申請認領' }, { event: '核准' }, { event: '逾期未領' }, { event: '申請認領' }, { event: '退回' }, { event: '保管期滿' }], ends: '已捐出' },
        ],
        mistakes: [
          { diagram: item(turn(6, ['待領取', '已捐出', '逾期未領'])), rule: 'R5', why: '七天沒來領就捐掉：真正的失主可能只是還沒看到信，別人也沒有機會申請。' },
          { diagram: item([...LIFE, ['審核中', '已捐出', '保管期滿']]), rule: 'R6', why: '有人正在等審核，東西卻因為滿六個月被捐掉了。' },
          { diagram: item(turn(4)), rule: 'R4', why: '漏了退回：有人亂申請一次，這件東西就永遠停在審核中。' },
          { diagram: item(LIFE, STATES.map(([kind, name]) => [name === '已領回' ? 'state' : kind, name])), rule: 'ref:node:已領回', why: '已領回畫成狀態，表示領走之後還在等下一件事，而不是結束了。' },
          { diagram: item(turn(3, ['審核中', '寄信', '核准'], ['寄信', '待領取', '領走']), [...STATES, ['state', '寄信']]), rule: 'distractor:寄信', why: '寄信一下子就做完了，失物不會停在那裡等，所以是轉換的動作，不是狀態。' },
        ],
      },
      {
        id: 'sa20-x-containers', kind: 'build', title: '第四關之二：打開系統，畫出容器圖',
        statement: '上方是失物招領系統的脈絡圖。請把系統打開，畫出容器圖，而且要和脈絡圖一致。失主用「失物網頁」，值班人員用「值班畫面」，兩個都呼叫「失物服務」，自己不碰資料庫。失物服務讀取、寫入「失物資料庫」，也負責呼叫校務系統確認身分。依 ADR-2，失物服務把通知發布到「通知佇列」，由「通知程式」訂閱它，再呼叫郵件服務。線上不必寫說明。',
        hints: ['六個容器都放在系統邊界裡，人物與外部系統在外面。', '失物服務與資料庫之間畫兩條：讀取與寫入。', '誰呼叫郵件服務？不是失物服務。'],
        explanation: '脈絡圖上的四條線，在容器圖上各有一個容器接手。失物服務與郵件服務之間隔著佇列，所以郵件服務停機時，只有通知程式受影響，它等郵件服務恢復再繼續寄。這就是 ADR-2 要的效果，現在從圖上就看得出來。',
        terms: [...terms(['boundary', 'system'], SYSTEM), ...terms(['person'], '失主', '值班人員'), ...terms(['external-system', 'container'], '校務系統', '郵件服務'), ...terms(['container', 'component'], '失物網頁', '值班畫面', '失物服務', '通知程式'), ...terms(['database', 'queue'], '失物資料庫', '通知佇列'), ...terms(['component'], '特徵比對')],
        fixed: [{ id: CONTEXT, title: '失物招領系統的脈絡圖', diagram: architecture({ view: 'context', nodes: [['system', SYSTEM], ...OUTSIDE],
          links: [['use', '失主', SYSTEM, '查詢與申請'], ['use', '值班人員', SYSTEM, '登記與審核'], ['call', SYSTEM, '校務系統', '確認身分'], ['call', SYSTEM, '郵件服務', '寄信']] }, 'f') }],
        starter: containers([], OUTSIDE),
        solution: containers(),
        fromReference: true,
        checks: [
          { id: 'D1', label: '設計決定 D1：失物網頁不會自己碰資料庫', check: 'no-path', from: '失物網頁', to: '失物資料庫', avoid: '失物服務' },
          { id: 'D2', label: '設計決定 D2（ADR-2）：郵件服務停機時，登記與審核不受影響', check: 'impact', of: '郵件服務', spares: ['失物服務', '值班畫面', '失物網頁'] },
          { id: 'D3', label: '設計決定 D3：由失物服務向校務系統確認身分', check: 'edge', kind: 'call', from: '失物服務', to: '校務系統' },
        ],
        mistakes: [
          { diagram: containers([...CONTAINER_LINKS, ['call', '失物服務', '郵件服務']]), rule: 'D2', why: '失物服務還是直接呼叫了郵件服務：它一停機，值班人員就沒辦法審核，佇列等於白畫了。' },
          { diagram: containers([...CONTAINER_LINKS, ['read', '失物網頁', '失物資料庫']]), rule: 'D1', why: '網頁直接讀資料庫：特徵也會被讀走，R2 說過不能讓人看到。' },
          { diagram: containers(relink(CONTAINER_LINKS, 'call 失物服務 校務系統')), rule: 'c4.refine', why: '脈絡圖上系統會向校務系統確認身分，打開之後卻沒有任何容器做這件事。' },
          { diagram: containers(relink(CONTAINER_LINKS, 'call 失物服務 校務系統', ['call', '失物網頁', '校務系統'])), rule: 'D3', why: '由網頁自己去確認身分：網頁在別人的電腦上執行，可以被改掉，確認要在服務裡做。' },
          { diagram: containers([...CONTAINER_LINKS, ['call', '失物服務', '特徵比對']], [...OUTSIDE, ...INSIDE, ['component', '特徵比對', SYSTEM]]), rule: 'c4.container', why: '特徵比對是失物服務裡面的一個部分，不能單獨執行，到下一層的元件圖才畫。' },
          { diagram: containers(CONTAINER_LINKS, [...OUTSIDE.filter(n => n[1] !== '郵件服務'), ['external-system', '郵件服務', SYSTEM], ...INSIDE]), rule: 'c4.container', why: '郵件服務是學校的，不是我們做的，要放在邊界外面。' },
        ],
      },
    ],
  },
  cases: {
    scenarios: [
      {
        id: 'sa20-lost-talk', title: '失物招領：訪談聽到的九句話',
        description: '這些話照著訪談的順序抄下來，還沒有整理。',
        cards: [
          { id: 'n1', text: '撿到東西的時候，我要能在系統上登記，再附一張照片。', source: '值班人員' },
          { id: 'n2', text: '我想在網頁上查，有沒有人撿到我的雨傘。', source: '失主' },
          { id: 'n3', text: '開學那一週，五百個人一起查也要兩秒內看到結果。', source: '失主' },
          { id: 'n4', text: '學校規定，所有系統都要用校務系統的帳號登入。', source: '資訊組' },
          { id: 'n5', text: '登記的畫面要有一個紅色的大按鈕，放在右下角。', source: '值班人員' },
          { id: 'n6', text: '經費只有十萬元，這學期結束前一定要上線。', source: '總務長' },
          { id: 'n7', text: '資料放在試算表裡就好，大家都會用。', source: '資訊組' },
          { id: 'n8', text: '新來的工讀生沒有人教，五分鐘內也要會登記。', source: '值班人員' },
          { id: 'n9', text: '滿六個月沒有人領的，要列成一張清單，送去捐贈。', source: '總務長' },
        ],
      },
      {
        id: 'sa20-lost-tests', title: '失物招領：測試計畫的草稿',
        description: '測試人員寫了七個測試。R7 的速度由資訊組另外量，不在這張表裡。',
        tables: [{
          id: 'tests', title: '七個測試', head: ['測試', '做什麼', '預期的結果'],
          rows: [
            ['T1', '值班人員登記一把雨傘', '值班畫面的清單多了這把雨傘，也有照片'],
            ['T2', '不登入，在網頁上查雨傘', '看得到類別、日期、地點，看不到特徵'],
            ['T3', '失主登入，寫出特徵，申請認領', '值班畫面上多了一筆申請'],
            ['T4', '值班人員核准一筆申請', '失主收到「請來領取」的信'],
            ['T5', '核准之後，把時間往後撥 8 天', '失物回到保管中，又可以申請'],
            ['T6', '值班人員退回一筆申請', '失主收到「特徵不符」的信'],
            ['T7', '打開值班畫面', '標題列是深綠色'],
          ],
        }],
      },
      {
        id: 'sa20-lost-brief', title: '失物招領：簡報要說的八件事',
        description: '簡報有三場，聽的人不同：總務長、值班人員、負責實作的工程師。',
        cards: [
          { id: 'b1', text: '一年有七百件東西等不到主人，這個系統預計讓一半回到失主手上。' },
          { id: 'b2', text: '需要七週、十萬元，請您同意這一週開始。' },
          { id: 'b3', text: '下週二有半小時的練習。以後登記一件東西，只要拍照、選類別。' },
          { id: 'b4', text: '失主來領的時候，先請對方說出特徵，相符才交給對方。' },
          { id: 'b5', text: '通知經過佇列，郵件服務停機也不影響審核，原因寫在 ADR-2。' },
          { id: 'b6', text: '要測「逾期未領」，先把測試環境的時間往後撥 8 天。' },
          { id: 'b7', text: '也可以買現成的系統，不過每年多花三萬元，您看哪一個划算？' },
          { id: 'b8', text: '系統停擺的時候，改用抽屜裡的紙本登記單，恢復之後再補登。' },
        ],
      },
    ],
    exercises: [
      {
        id: 'sa20-x-needs', kind: 'classify', scenario: 'sa20-lost-talk', title: '第一關：聽到的是需求，還是做法？',
        statement: '把訪談聽到的九句話，分成四種。',
        items: ['n5', 'n3', 'n1', 'n6', 'n8', 'n2', 'n7', 'n4', 'n9'],
        categories: [{ id: 'func', label: '功能性需求' }, { id: 'quality', label: '非功能性需求' }, { id: 'limit', label: '限制' }, { id: 'how', label: '做法（要再問為什麼）' }],
        answer: NEEDS,
        hints: ['說「做什麼」的是功能性需求；說「做得多快、多好學」的是非功能性需求。', '限制和做法都像是命令。差別在能不能商量：學校的規定、期限與經費不能；按鈕的顏色可以。'],
        explanation: '登記、查詢、列出要捐的清單，說的是系統做什麼。兩秒與五分鐘量的是快不快、好不好學，是非功能性需求。學校的規定、十萬元與期限不能商量，是限制。紅色的大按鈕與試算表是別人替你想好的做法：問為什麼，會知道真正的需求是「登記要很順手」與「資料要很容易拿出來看」。',
        mistakes: [
          { answer: { ...NEEDS, n5: 'func' }, rule: 'classify.category', why: '紅色、右下角說的是畫面長什麼樣子，是做法。真正的需求是登記要快，也許有更好的辦法。' },
          { answer: { ...NEEDS, n4: 'how' }, rule: 'classify.category', why: '這也在說怎麼做，但它是學校的規定，問了為什麼也不能改，所以是限制。' },
          { answer: { ...NEEDS, n8: 'func' }, rule: 'classify.category', why: '登記是功能，但這句話要求的是「五分鐘內學會」，量的是好不好學，是非功能性需求。' },
        ],
      },
      {
        id: 'sa20-x-trace', kind: 'matrix', scenario: 'sa20-lost-tests', title: '第五關之一：測試對得起需求嗎？',
        statement: '看「做什麼」和「預期的結果」，勾出每個測試驗證的是哪一條需求（需求的內容在第一關的表裡）。一個測試最多驗證一條；如果哪一條都對不到，就整列留白。',
        rows: TESTS.map(id => ({ id, label: id.toUpperCase() })),
        columns: [{ id: 'R1', label: 'R1 登記' }, { id: 'R2', label: 'R2 查詢' }, { id: 'R3', label: 'R3 申請' }, { id: 'R4', label: 'R4 通知' }, { id: 'R5', label: 'R5 逾期' }, { id: 'R6', label: 'R6 捐出' }],
        values: [{ id: 'x', label: '✓' }],
        rules: [
          { rule: 'count', label: '一個測試最多對到一條需求', per: 'row', value: 'x', max: 1 },
          ...TESTS.flatMap(row => REQUIREMENTS.map(column => `${row}|${column}` in TRACE
            ? { rule: 'cell' as const, label: '測試檢查到的需求，要打勾', row, column, value: 'x', must: true }
            : { rule: 'cell' as const, label: '測試沒有檢查到的需求，不要打勾', row, column, value: 'x', must: false })),
        ],
        reference: TRACE,
        hints: ['只看預期的結果在檢查什麼。準備的動作不算，例如 T4 要先有一筆申請，但它檢查的不是申請。', '有一個測試對不到任何需求，也有一條需求沒有任何測試。'],
        explanation: 'R4 有兩個測試：核准與退回各一個，因為兩種結果都要寄信。R6 一個也沒有，所以「滿六個月就捐出」做錯了也不會有人知道，要補一個測試，還要再補一個「正在審核的不會被捐出」。T7 檢查標題是不是綠色，卻沒有任何需求提過：要去問是誰要求的，如果沒有人要，這個測試就該刪掉。',
        mistakes: [
          { answer: { ...TRACE, 't5|R6': 'x' }, rule: 'matrix.count', why: 'T5 撥的是 8 天，檢查逾期未領；六個月的捐出，沒有測試檢查到。' },
          { answer: { ...TRACE, 't7|R1': 'x' }, rule: 'matrix.cell', why: 'T7 打開的是值班畫面，但只檢查標題的顏色，沒有檢查能不能登記。' },
          { answer: Object.fromEntries(Object.entries(TRACE).filter(([key]) => key !== 't6|R4')), rule: 'matrix.cell', why: 'R4 說核准或退回都要通知失主，所以 T6 驗證的也是 R4。' },
        ],
      },
      {
        id: 'sa20-x-brief', kind: 'classify', scenario: 'sa20-lost-brief', title: '第五關之二：這句話要說給誰聽？',
        statement: '把八件事分給三場簡報，每一件說給最需要知道的人聽。',
        items: ['b5', 'b3', 'b1', 'b8', 'b6', 'b2', 'b4', 'b7'],
        categories: [{ id: 'boss', label: '總務長（決定要不要做）' }, { id: 'desk', label: '值班人員（每天要用）' }, { id: 'team', label: '工程師（實作與維護）' }],
        answer: BRIEF,
        hints: ['先問：聽完之後，這個人要做什麼？決定、照著用，還是動手寫？', '經費、期限與別的選擇，只有一個人能決定。'],
        explanation: '總務長要決定值不值得，所以聽問題有多大、要花多少、有沒有別的選擇。值班人員要知道自己的工作怎麼變：登記、交還，以及系統停擺時怎麼辦。工程師要知道為什麼這樣設計、怎麼測。同一份投影片講三次，三場都有人在打瞌睡。',
        mistakes: [
          { answer: { ...BRIEF, b5: 'boss' }, rule: 'classify.category', why: '佇列與 ADR 是設計的細節，總務長只需要知道「郵件壞了也不影響服務台」。' },
          { answer: { ...BRIEF, b8: 'team' }, rule: 'classify.category', why: '停擺時要拿出紙本登記單的是服務台的人，他們事先不知道，當天就會手忙腳亂。' },
          { answer: { ...BRIEF, b7: 'team' }, rule: 'classify.category', why: '要不要多花三萬元買現成的，是出錢的人決定的，不是工程師。' },
        ],
      },
    ],
  },
};
