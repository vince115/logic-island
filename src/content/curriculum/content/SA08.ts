import type { LessonContent } from '../schema';
import { classes, memberBank, type ClassLink } from '@/lib/model/build';
import type { ModelDiagram, ModelTerm } from '@/lib/model/types';

const code = String.raw;

/**
 * SA08 UML 類別圖. The island's third diagram lesson, on model-diagram's MD3 (class diagrams: members, multiplicities,
 * the class grid; SA0_MODEL_DIAGRAM_CAPABILITY.md §21), and the first with its † (program-code, §14.1a item 1): the class
 * skeletons of the blueprint's outcome run in C++17, Java 17, Python 3 and JavaScript in tests/curriculum-code.test.ts.
 * The examples use the island's library; the exercises use the school's course enrolment (選課系統), so no example shows
 * an exercise's answer: its domain model, which member belongs to which class, and its design class diagram; then the
 * program exercise turns one association into two classes.
 *
 * The product owner's condition (§14.1a, 3): section sa08-rules lists every rule as UML 的規定 or 本課的規則 with what
 * UML itself allows; the engine labels each rule the same way.
 */

// ---- the school's course enrolment: the references of the exercises ---------------------------------------------
type Nodes = Parameters<typeof classes>[0]['nodes'];
const DOMAIN_NAMES = ['學生', '教師', '課程', '上課時段', '教室'];
const DOMAIN_LINKS: ClassLink[] = [
  ['association', '學生', '課程', ['0..*', '0..*'], '選修'],
  ['association', '教師', '課程', ['1', '0..*'], '開設'],
  ['composition', '課程', '上課時段', ['1', '1..*']],
  ['association', '上課時段', '教室', ['0..*', '1'], '使用'],
];
const domain = (links: ClassLink[] = DOMAIN_LINKS, extra: string[] = []): ModelDiagram =>
  classes({ nodes: [...DOMAIN_NAMES, ...extra].map(name => ['class', name] as [string, string]), links });
/** The reference with one relationship replaced (by its ends), or left out. */
const changed = (list: ClassLink[], from: string, to: string, ...by: ClassLink[]): ClassLink[] =>
  list.flatMap(l => l[1] === from && l[2] === to ? by : [l]);

const RECORD_MEMBERS: Record<string, string[]> = {
  學生: ['-學號：String', '-姓名：String', '+計算總學分()：int'],
  選課紀錄: ['-選課日期：Date', '-成績：int', '+是否及格()：boolean'],
  課程: ['-課名：String', '-學分數：int', '-人數上限：int', '+是否額滿()：boolean'],
};
const RECORD_LINKS: ClassLink[] = [['association', '學生', '選課紀錄', ['1', '0..*']], ['association', '課程', '選課紀錄', ['1', '0..*']]];
const records = (members: Record<string, string[]> = RECORD_MEMBERS, links: ClassLink[] = RECORD_LINKS): ModelDiagram =>
  classes({ nodes: ['學生', '選課紀錄', '課程'].map(name => ['class', name, ...members[name]?.length ? [members[name]] : []] as Nodes[number]), links });
/** The reference with one member moved to another class. */
const moved = (text: string, from: string, to: string) => records({ ...RECORD_MEMBERS, [from]: RECORD_MEMBERS[from].filter(m => m !== text), [to]: [...RECORD_MEMBERS[to], text] });

const DESIGN_NODES: Nodes = [
  ['abstract', '使用者', ['-帳號：String', '+登入(密碼)：boolean', '+首頁() {abstract}']],
  ['class', '學生', ['-學號：String']],
  ['class', '教師', ['-職稱：String']],
  ['class', '課程', ['-課名：String', '-人數上限：int', '+加選(學生)：boolean']],
  ['class', '課表'],
  ['interface', '可匯出', ['+匯出()：String']],
  ['enumeration', '課程狀態', ['開放', '額滿', '停開']],
];
const DESIGN_LINKS: ClassLink[] = [
  ['generalization', '學生', '使用者'],
  ['generalization', '教師', '使用者'],
  ['association', '學生', '課程', ['0..*', '0..*'], '選修'],
  ['association', '教師', '課程', ['1', '0..*'], '開設'],
  ['realization', '課表', '可匯出'],
  ['navigable', '課表', '課程', ['0..*', '0..*']],
  ['dependency', '課程', '課程狀態'],
];
const design = (links: ClassLink[] = DESIGN_LINKS, nodes: Nodes = DESIGN_NODES): ModelDiagram => classes({ nodes, links });
const designNodes = (name: string, to: Nodes[number]): Nodes => DESIGN_NODES.map(n => n[1] === name ? to : n);

/** A noun that could be a class: the learner decides whether it is one. */
const noun = (name: string): ModelTerm => ({ name, kinds: ['class'] });

export const SA08: LessonContent = {
  lessonId: 'SA08',
  motivation: '使用案例與流程圖說明了系統要做什麼、工作怎麼進行，卻還沒說系統裡要有哪些東西：借書時要記住哪些資料、一位讀者可以有幾筆借閱、「逾期了沒有」該由誰來算。這些問題沒有先想清楚，程式寫到一半就會發現同一筆資料存了三份，或一個類別什麼都管。類別圖把這些東西畫成類別、屬性、操作與它們之間的關係，是分析師和工程師共用的設計圖。這一課學怎麼從需求的名詞與動詞找出類別，用多重性、組合與繼承把關係說清楚，再把圖寫成 C++、Java、Python 與 JavaScript 的類別骨架。學完後，你能替選課系統畫出類別圖，並寫出對應的程式。',
  sections: [
    {
      id: 'sa08-classes', title: '類別圖畫什麼：類別、屬性與操作',
      blocks: [
        { type: 'p', text: '類別圖（class diagram）是 UML 最常用的一種圖，描述系統裡有哪些類別，以及類別之間的關係。它畫的是靜態的結構：哪些東西存在、彼此怎麼連在一起；事情按什麼順序發生，要到下一課的循序圖才畫。類別（class）代表同一種東西的共同描述，例如「書目」；物件（object）是其中具體的一個，例如《演算法導論》這一筆書目。一個類別可以有很多個物件，類別圖上只畫類別。' },
        { type: 'p', text: '類別畫成一個分成三格的方框。第一格是名稱，用名詞，例如「館藏」。第二格是屬性（attribute），每個物件各自記住的資料，寫成「名稱：型別」，例如「條碼：String」。第三格是操作（operation），這種物件能做的事，寫成「名稱(參數)：回傳的型別」，例如「借出()：boolean」。後面兩格可以省略不畫，通常在還在討論有哪些類別的階段。' },
        { type: 'table', head: ['符號', '可見性', '誰可以使用', '常見的用途'], rows: [
          ['+', '公開（public）', '任何類別', '提供給別人呼叫的操作'],
          ['-', '私有（private）', '只有這個類別自己', '屬性，以及內部使用的操作'],
          ['#', '保護（protected）', '這個類別和它的子類別', '要讓子類別使用的成員'],
          ['~', '套件（package）', '同一個套件裡的類別', '同一個模組內部共用的成員'],
        ] },
        { type: 'p', text: '成員前面的符號是可見性（visibility），說明誰可以使用它。屬性通常畫成私有，其他類別只能透過公開的操作來改變它，這樣規則才有人守：借出一本書之前，一定要先檢查它是不是在架上。這就是物件導向的封裝，PL02 有四種語言的寫法。' },
        { type: 'example', id: 'sa08-d-class' },
        { type: 'p', text: '「館藏狀態」是列舉（enumeration），列出一個型別所有可能的值，類別名稱上面會寫 «enumeration»。把狀態畫成列舉，看圖的人就知道館藏只會是在架、借出或修補中，不會有人自己填一個「不見了」。' },
        { type: 'callout', tone: 'note', title: '書目和館藏為什麼是兩個類別？', text: '圖書館買了三本《演算法導論》。書名、作者與 ISBN 三本都一樣，只要記一次，這是「書目」；但每一本各有自己的條碼，也各自可能在架上或被借走，這是「館藏」。如果只畫一個「書」類別，書名就要重複存三份，改一個錯字要改三個地方。「同一種書」和「這一本書」的區別，在商品與庫存、課程與開課班別、電影與場次裡都會遇到。' },
      ],
    },
    {
      id: 'sa08-analysis', title: '從需求找出類別：名詞與動詞分析',
      blocks: [
        { type: 'p', text: '類別從哪裡來？最常用的起點是名詞與動詞分析：把需求敘述裡的名詞圈出來，它們是類別或屬性的候選；把動詞圈出來，它們是操作或關聯的候選。再逐一判斷要留下哪些、放在哪裡。以圖書館的一段需求為例：' },
        { type: 'callout', tone: 'note', title: '需求敘述', text: '讀者憑讀者證號向圖書館借閱館藏，每位讀者最多同時借十本。系統為每一本借出的館藏記下借閱紀錄，包含借出日期與到期日。館藏歸還時，系統計算逾期天數。每筆書目記錄書名、作者與 ISBN，一筆書目可以有多本館藏。館員可以列印催還通知。' },
        { type: 'table', head: ['名詞', '判斷', '怎麼處理'], rows: [
          ['讀者、館藏、書目、借閱紀錄', '系統要記住它的資料，而且有很多個、各自不同', '畫成類別'],
          ['讀者證號、書名、ISBN、借出日期、到期日', '只是一個值，用來描述某個東西', '畫成那個類別的屬性'],
          ['圖書館、系統', '整個系統只有一個，就是正在設計的對象本身', '不畫'],
          ['逾期天數', '可以從到期日與今天算出來', '不必存成屬性，畫成操作'],
          ['館員', '操作系統的人；這段需求沒有要記住館員的資料', '留在使用案例圖當參與者；需要記錄「誰辦理的」時才畫成類別'],
          ['催還通知', '列印出來的文件', '看系統要不要保存它；只是列印就不畫'],
        ] },
        { type: 'p', text: '判斷一個名詞是類別還是屬性，問：「它是一個簡單的值，還是本身還有別的資料要記？」到期日只是一個日期，是屬性；借閱紀錄有借出日期、到期日，還連著讀者與館藏，是類別。同一個名詞的答案會隨需求改變：只要印在書標上，「作者」是書目的一個屬性；要查一位作者的所有作品、還要記作者的國籍時，作者就該是一個類別。' },
        { type: 'p', text: '動詞則指出操作：「借閱」「歸還」「計算逾期天數」。操作要放在哪個類別？常用的原則是放在擁有所需資料的類別：計算逾期天數要用到到期日，到期日在借閱紀錄，所以操作就放在借閱紀錄，畫成「計算逾期天數(今天)：int」。如果放在讀者，讀者就要先把借閱紀錄的資料拿出來再算，類別之間的牽連就變多了。' },
        { type: 'callout', tone: 'tip', title: '名詞分析只是起點', text: '圈名詞會漏掉沒寫出來的類別，也會帶進不需要的。常見的遺漏是「事件」：需求只說「讀者借閱館藏」，動詞「借閱」的背後藏著要記住的一筆借閱紀錄。凡是發生過、之後還要查的事（借閱、訂單、報名、付款），多半要有一個類別記住它。' },
      ],
    },
    {
      id: 'sa08-associations', title: '關聯與多重性',
      blocks: [
        { type: 'p', text: '兩個類別的物件之間如果有需要記住的連結，就畫一條關聯（association），可以寫上名稱，例如讀者與書目之間的「收藏」。兩邊都不畫箭頭，表示兩邊都找得到對方，或還沒決定方向；一端畫上開放的箭頭，表示只從另一端找得到它，稱為單向關聯。例如書目知道自己的前一版是哪一筆，前一版不必知道後來出了新版。' },
        { type: 'p', text: '關聯的兩端各寫一個多重性（multiplicity），說明一邊的一個物件，會對應另一邊的幾個物件。多重性寫在「被數的那一端」：一位讀者可以有 0 到多筆借閱紀錄，這個「0..*」就寫在借閱紀錄那一端；每筆借閱紀錄只屬於一位讀者，「1」就寫在讀者那一端。所以讀一條關聯要讀兩句話，兩個方向各一句。' },
        { type: 'table', head: ['寫法', '意思', '圖書館的例子'], rows: [
          ['1', '剛好一個', '每本館藏屬於 1 筆書目'],
          ['0..1', '沒有，或一個', '一筆書目有 0..1 個前一版'],
          ['0..*（或 *）', '0 到多個，沒有上限', '一位讀者有 0..* 筆借閱紀錄'],
          ['1..*', '至少一個', '一張借閱單有 1..* 筆明細'],
          ['0..10', '有明確的下限與上限', '一位讀者同時最多借 0..10 本'],
        ] },
        { type: 'example', id: 'sa08-d-associations' },
        { type: 'p', text: '決定多重性時，兩端分別問：「最少幾個？最多幾個？」最少是 0 還是 1 很容易被跳過，卻會影響程式。「一筆書目有 1..* 本館藏」表示不能有沒有館藏的書目，那麼新書已經訂購、還沒到館時就無法先建書目；寫成 0..* 才允許。這種問題要回去問館員，不能自己猜。' },
        { type: 'p', text: '多對多的關聯常常藏著一個類別。「讀者借閱館藏」乍看是讀者與館藏的多對多關聯，但每一次借閱都有自己的借出日期與到期日：這些資料不屬於讀者（讀者有很多次借閱），也不屬於館藏（一本館藏會被很多人借過），而是屬於「這一次借閱」。所以拆成一個「借閱紀錄」類別，兩邊各變成一對多。單純的收藏清單沒有自己的資料，才保留成多對多。' },
        { type: 'callout', tone: 'note', title: '和資料庫的 ER 圖比較', text: 'DB08 的 ER 圖也寫「一對多」「多對多」，觀念相同；多對多在資料庫裡要拆成中間的資料表，正好就是上面的「借閱紀錄」。不同的是 ER 圖描述資料怎麼存，類別圖還描述操作與繼承，而且類別不一定都要存進資料庫。' },
      ],
    },
    {
      id: 'sa08-whole-part', title: '聚合與組合：整體與部分',
      blocks: [
        { type: 'p', text: '關聯之中有一種特別的關係：整體與部分。UML 用菱形畫在「整體」那一端。實心菱形是組合（composition）：部分專屬於一個整體，而且跟著整體存在與消失，例如借閱單與它的明細，借閱單刪掉了，明細也沒有意義。空心菱形是聚合（aggregation）：整體收集了一些部分，但部分可以獨立存在，也可能同時被好幾個整體收集，例如老師開的書單與書單上的書目，書單刪掉了，書目還在。' },
        { type: 'example', id: 'sa08-d-whole-part' },
        { type: 'p', text: '分辨時問兩個問題。第一，整體刪除時，部分要不要一起刪除？要，就是組合。第二，一個部分能不能同時屬於兩個整體？能，就一定不是組合。UML 規定組合的整體那一端只能是 1 或 0..1，因為一個部分同時只能屬於一個整體；下面這張圖把它寫成 0..*，表示一筆明細同時屬於好幾張借閱單，和組合的意思矛盾。' },
        { type: 'example', id: 'sa08-d-composite-wrong' },
        { type: 'p', text: '寫成程式時，差別在「誰建立、誰擁有」。組合的部分由整體在自己的方法裡建立，不把它交給別人保管；聚合的部分在外面建立好，再交給整體。下面的程式裡，借閱單自己建立明細，書單則收下已經存在的書目；書單消失之後，書目仍然在。' },
        { type: 'example', id: 'sa08-c-whole-part' },
        { type: 'callout', tone: 'note', title: '分不出來時，畫關聯就好', text: 'UML 對聚合的意義沒有嚴格的定義，規格說它的精確含意依應用領域與建模的人而定，所以許多團隊乾脆不用空心菱形。真正有用的區別是組合與其他關係：它告訴工程師「刪除時要一起刪」。拿不定主意時畫一般的關聯，把刪除的規則寫在需求裡。' },
      ],
    },
    {
      id: 'sa08-generalization', title: '繼承、介面與相依',
      blocks: [
        { type: 'p', text: '繼承（generalization，一般化）表示「是一種」：學生讀者是一種讀者，所以擁有讀者的所有屬性、操作與關聯，再加上自己的。它畫成實線加空心三角形，從子類別指向父類別。父類別只列出共同的部分，子類別只寫自己多出來的，不必重複抄一遍。' },
        { type: 'p', text: '有些父類別不應該直接建立物件。圖書館的每位讀者不是學生就是教師，沒有「只是讀者」的人，這時讀者是抽象類別（abstract class）。UML 把名稱寫成斜體，或在名稱下面加註 {abstract}；中文的斜體不容易辨認，本站用後者。抽象類別可以有抽象操作：只規定要有這個操作，內容由各個子類別決定，例如學生讀者可以借 10 本、教師讀者可以借 30 本，讀者只規定「每一種讀者都要說得出借閱上限」。' },
        { type: 'p', text: '介面（interface）更進一步，只規定要有哪些操作，不管是哪一種東西。借閱紀錄與書目是完全不同的東西，但都可以匯出成一行文字，就讓它們實作（realization）「可匯出」這個介面，畫成虛線加空心三角形，名稱上面寫 «interface»。最後是相依（dependency），虛線加開放的箭頭：一個類別用到另一個，但不保存它，例如操作的參數或屬性的型別。' },
        { type: 'example', id: 'sa08-d-inheritance' },
        { type: 'example', id: 'sa08-c-inheritance' },
        { type: 'p', text: '畫繼承時常見的錯誤有三種，下面這張圖全都有。第一，類別用繼承的線連到介面：類別到介面要用實作。第二，繼承繞了一圈：讀者是一種校友，校友又是一種讀者，這樣誰也不是誰的父類別。第三，一般的類別有抽象操作：一般的類別可以直接建立物件，但抽象操作沒有內容，呼叫時就不知道該做什麼。' },
        { type: 'example', id: 'sa08-d-inheritance-wrong' },
        { type: 'callout', tone: 'warning', title: '會改變的身分，不要用繼承', text: '繼承的身分在物件建立時就決定了，之後不能換。館員下班後也會借書，如果畫成「館員」與「讀者」兩個類別都繼承「人」，同一個人就要建立兩個物件，資料還會不一致；學生畢業後留校當老師，也不能把一個學生物件變成教師物件。這種「某人在某個時候扮演的角色」，畫成關聯比較合適：一個「人」有 0..* 個「身分」。能用「是一種」，而且一輩子都是，才用繼承。' },
      ],
    },
    {
      id: 'sa08-domain-design', title: '領域模型與設計類別圖',
      blocks: [
        { type: 'p', text: '同一個系統的類別圖會畫兩次，給不同的人看。分析階段畫的是領域模型（domain model）：業務裡有哪些東西、彼此什麼關係，用館員聽得懂的詞，通常不畫操作、型別與可見性。它的用途是確認「我們對圖書館的理解是對的」。設計階段畫的是設計類別圖：在領域模型上補齊屬性的型別、操作與參數、可見性、關聯的方向，再加上業務裡沒有、程式才需要的類別，例如負責協調借書步驟的「借閱服務」。它的用途是讓工程師照著寫程式。' },
        { type: 'table', head: ['', '領域模型', '設計類別圖'], rows: [
          ['階段', '需求分析', '系統設計'],
          ['給誰看', '使用者、業務單位、分析師', '工程師'],
          ['類別的來源', '業務裡的名詞', '領域模型，加上程式需要的類別（服務、介面）'],
          ['屬性', '只寫名稱，或省略', '名稱、型別與可見性'],
          ['操作', '不畫', '名稱、參數、回傳的型別與可見性'],
          ['關聯', '多重性與名稱，不畫方向', '多重性，並決定誰要找得到誰'],
        ] },
        { type: 'example', id: 'sa08-d-domain' },
        { type: 'example', id: 'sa08-d-design' },
        { type: 'p', text: '兩張圖對照著看：領域模型的四個業務類別都還在，設計類別圖多了「借閱服務」與介面「通知管道」。借閱服務只相依於通知管道，不管通知是寄電子郵件還是傳簡訊，之後換一種通知方式，借閱服務不用改。關聯也有了方向：借閱紀錄找得到館藏，館藏不需要知道自己所有的借閱紀錄。' },
        { type: 'callout', tone: 'tip', title: '先畫領域模型，再畫設計', text: '一開始就畫型別與方法，討論會立刻陷進「這裡該用 int 還是 String」，業務單位也插不上話，真正重要的「一本書可以被幾個人同時預約」反而沒有人問。先用領域模型把東西與多重性談清楚，再往下設計。' },
      ],
    },
    {
      id: 'sa08-code', title: '從類別圖到程式碼骨架',
      blocks: [
        { type: 'p', text: '設計類別圖可以逐項翻成程式。類別變成 class，屬性變成欄位，操作變成方法；真正需要想一下的是關聯，因為程式語言沒有「關聯」這種東西，要靠欄位來記住對方，而多重性決定了欄位的型別。' },
        { type: 'table', head: ['類別圖', '程式', '說明'], rows: [
          ['多重性 1', '一個欄位，在建構子裡就給值', '沒有對方就不能建立物件'],
          ['多重性 0..1', '可以是空的欄位', 'C++ 的 std::optional、Java 的 null 或 Optional、Python 的 None、JavaScript 的 null'],
          ['多重性 0..* 或 1..*', '一個集合欄位', 'C++ 的 std::vector、Java 的 List、Python 的 list、JavaScript 的 Array'],
          ['有上限，例如 0..10', '集合欄位，加入前先檢查數量', '圖上的上限變成方法裡的一個 if'],
          ['單向關聯', '只有一邊有欄位', '沒有箭頭的另一邊不記住對方'],
          ['繼承、實作', 'C++ 的 `: public`、Java 的 `extends` 與 `implements`、Python 的 `class B(A)`、JavaScript 的 `extends`', 'JavaScript 沒有介面，有同名的方法就能用'],
          ['抽象操作', 'C++ 的 `= 0`、Java 的 `abstract`、Python 的 `@abstractmethod`', 'JavaScript 沒有對應的語法，常在父類別丟出錯誤'],
        ] },
        { type: 'p', text: '下面的程式是書目與館藏。一本館藏一定屬於一筆書目（1），所以建構子就要收到書目；一筆書目有 0..* 本館藏，所以用集合；館藏目前的借閱是 0..1，沒有借出時就是空的。' },
        { type: 'example', id: 'sa08-c-fields' },
        { type: 'p', text: '雙向關聯要特別小心：兩邊各有一個欄位，改一邊就要改另一邊，否則兩邊的說法會不一致。常用的做法是只讓一邊的方法負責，由它同時更新兩邊，其他程式都不能直接碰。本課最後的程式練習就會遇到：學生加選一門課時，課程的名單與學生的選課清單要一起改。' },
        { type: 'callout', tone: 'note', title: '類別圖沒有說的事', text: '類別圖只說結構，不說過程。「借書時先查庫存再建立借閱紀錄」這種先後順序，從類別圖上看不出來；操作「借出()」的內容要怎麼寫，也要看需求。下一課的循序圖會把物件之間怎麼合作畫出來，再回頭檢查類別圖缺了哪些操作。' },
      ],
    },
    {
      id: 'sa08-rules', title: '本課的子集：UML 的規定與本課的規則',
      blocks: [
        { type: 'p', text: '本課教的是 UML 類別圖的一個子集：類別、抽象類別、介面與列舉，屬性與操作，以及關聯（含單向關聯）、聚合、組合、繼承、實作、相依。UML 還有許多東西本課不教：關聯類別、角色名稱、限定詞、超過兩個類別的關聯、樣板、靜態成員與屬性的預設值。在其他課本或工具裡看到它們，都是 UML 的一部分。' },
        { type: 'p', text: '和前兩課一樣，網站把每一條檢查標成兩類：「UML 的規定」在任何地方畫類別圖都成立；「本課的規則」是本站為了教學與自動檢查而加上的限制，比 UML 嚴格。' },
        { type: 'table', head: ['檢查的項目', '屬於', '說明'], rows: [
          ['關係連接的元素種類合乎記法', 'UML 的規定', '例如繼承與實作不會連到列舉'],
          ['每個元素只畫一次', 'UML 的規定', '同一張圖裡同名的類別就是同一個類別'],
          ['繼承不形成循環', 'UML 的規定', '一個類別不能直接或間接是自己的一種'],
          ['類別繼承類別、介面繼承介面，類別到介面用實作', 'UML 的規定', '繼承與實作是不同的關係，線的畫法也不同'],
          ['組合的整體那一端是 1 或 0..1', 'UML 的規定', '一個部分同時只能屬於一個整體；不寫多重性時視為 1'],
          ['多重性的寫法正確，下限不大於上限', 'UML 的規定', '例如 3..1 沒有意義'],
          ['有抽象操作的是抽象類別或介面', 'UML 的規定', '一般的類別可以直接建立物件，不能有沒有內容的操作'],
          ['同一種關係在兩個元素之間只畫一次', '本課的規則', 'UML 沒有禁止重複畫，只是第二條不會多表達任何事；名稱不同的關聯算不同的關係'],
          ['每條關聯、聚合與組合的兩端都寫出多重性（練習開啟時才檢查）', '本課的規則', 'UML 允許不寫，表示沒有說明數量'],
        ] },
        { type: 'p', text: '練習使用結構化的編輯器：從詞庫選一個詞和它的種類新增類別，從成員庫選屬性或操作放進類別並選可見性，再選關係的種類、兩端與多重性。詞庫與成員庫裡放了一些用不到的詞，其中有些名詞該當屬性、不該當類別，有些成員不屬於這個系統。圖由網站自動排版，下方有逐行的文字版。' },
        { type: 'callout', tone: 'warning', title: '同一段需求可以有不只一種正確的類別圖', text: '練習的檢查比對的是題目敘述裡寫明的事，所以每個類別、成員與多重性都能從敘述找到依據。實際工作上，兩位分析師畫出不同的類別圖很正常；重要的是說得出每個決定的理由，並能拿回去和使用者確認。' },
      ],
    },
  ],
  examples: [
    {
      id: 'sa08-c-whole-part', title: '組合與聚合：誰建立、誰擁有', description: '借閱單自己建立明細（組合）；書單收下在外面建立的書目（聚合），書單消失後書目還在。',
      output: 'slip has 2 items\nlist has 1 title\nafter the list is gone: Algorithms',
      code: {
        'C++': code`#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct LoanItem { std::string barcode; };
struct Title { std::string name; };

class LoanSlip {  // 組合：明細由借閱單自己建立，跟著借閱單一起消失
public:
    void addItem(const std::string& barcode) { items_.push_back(LoanItem{barcode}); }
    std::size_t size() const { return items_.size(); }

private:
    std::vector<LoanItem> items_;
};

class ReadingList {  // 聚合：書目在外面建立，書單只是收集它們
public:
    void add(const std::shared_ptr<Title>& title) { titles_.push_back(title); }
    std::size_t size() const { return titles_.size(); }

private:
    std::vector<std::shared_ptr<Title>> titles_;
};

int main() {
    LoanSlip slip;
    slip.addItem("B1");
    slip.addItem("B2");
    std::cout << "slip has " << slip.size() << " items\n";

    auto title = std::make_shared<Title>(Title{"Algorithms"});
    {
        ReadingList list;
        list.add(title);
        std::cout << "list has " << list.size() << " title\n";
    }  // 書單在這裡消失，書目還在
    std::cout << "after the list is gone: " << title->name << "\n";
    return 0;
}`,
        Java: code`import java.util.ArrayList;
import java.util.List;

class LoanItem {
    final String barcode;
    LoanItem(String barcode) { this.barcode = barcode; }
}

class Title {
    final String name;
    Title(String name) { this.name = name; }
}

class LoanSlip {  // 組合：明細由借閱單自己建立，不把它交給外面
    private final List<LoanItem> items = new ArrayList<>();
    void addItem(String barcode) { items.add(new LoanItem(barcode)); }
    int size() { return items.size(); }
}

class ReadingList {  // 聚合：書目在外面建立，書單只是收集它們
    private final List<Title> titles = new ArrayList<>();
    void add(Title title) { titles.add(title); }
    int size() { return titles.size(); }
}

public class Main {
    public static void main(String[] args) {
        LoanSlip slip = new LoanSlip();
        slip.addItem("B1");
        slip.addItem("B2");
        System.out.println("slip has " + slip.size() + " items");

        Title title = new Title("Algorithms");
        ReadingList list = new ReadingList();
        list.add(title);
        System.out.println("list has " + list.size() + " title");
        list = null;  // 書單沒有人用了，書目還在
        System.out.println("after the list is gone: " + title.name);
    }
}`,
        Python: code`class LoanItem:
    def __init__(self, barcode):
        self.barcode = barcode


class Title:
    def __init__(self, name):
        self.name = name


class LoanSlip:  # 組合：明細由借閱單自己建立，不把它交給外面
    def __init__(self):
        self._items = []

    def add_item(self, barcode):
        self._items.append(LoanItem(barcode))

    def size(self):
        return len(self._items)


class ReadingList:  # 聚合：書目在外面建立，書單只是收集它們
    def __init__(self):
        self._titles = []

    def add(self, title):
        self._titles.append(title)

    def size(self):
        return len(self._titles)


slip = LoanSlip()
slip.add_item("B1")
slip.add_item("B2")
print(f"slip has {slip.size()} items")

title = Title("Algorithms")
reading_list = ReadingList()
reading_list.add(title)
print(f"list has {reading_list.size()} title")
del reading_list  # 書單沒有人用了，書目還在
print(f"after the list is gone: {title.name}")`,
        JavaScript: code`class LoanItem {
  constructor(barcode) { this.barcode = barcode; }
}

class Title {
  constructor(name) { this.name = name; }
}

class LoanSlip {  // 組合：明細由借閱單自己建立，不把它交給外面
  #items = [];
  addItem(barcode) { this.#items.push(new LoanItem(barcode)); }
  get size() { return this.#items.length; }
}

class ReadingList {  // 聚合：書目在外面建立，書單只是收集它們
  #titles = [];
  add(title) { this.#titles.push(title); }
  get size() { return this.#titles.length; }
}

const slip = new LoanSlip();
slip.addItem("B1");
slip.addItem("B2");
console.log("slip has " + slip.size + " items");

const title = new Title("Algorithms");
let list = new ReadingList();
list.add(title);
console.log("list has " + list.size + " title");
list = null;  // 書單沒有人用了，書目還在
console.log("after the list is gone: " + title.name);`,
      },
    },
    {
      id: 'sa08-c-inheritance', title: '抽象類別與介面', description: '讀者是抽象類別，學生讀者與教師讀者各自說出借閱上限；借閱紀錄實作可匯出這個介面。',
      output: 'Amy can borrow 10\nLin can borrow 30\nB1,Amy',
      code: {
        'C++': code`#include <iostream>
#include <memory>
#include <string>
#include <utility>
#include <vector>

class Reader {  // 抽象類別：有一個 = 0 的操作，不能直接建立物件
public:
    explicit Reader(std::string name) : name_(std::move(name)) {}
    virtual ~Reader() = default;
    const std::string& name() const { return name_; }
    virtual int loanLimit() const = 0;

private:
    std::string name_;
};

class StudentReader : public Reader {  // 繼承：學生讀者是一種讀者
public:
    using Reader::Reader;
    int loanLimit() const override { return 10; }
};

class TeacherReader : public Reader {
public:
    using Reader::Reader;
    int loanLimit() const override { return 30; }
};

class Exportable {  // 介面：只規定要有哪些操作
public:
    virtual ~Exportable() = default;
    virtual std::string exportLine() const = 0;
};

class Loan : public Exportable {  // 實作：借閱紀錄可以匯出
public:
    Loan(std::string barcode, const Reader& reader) : barcode_(std::move(barcode)), reader_(reader) {}
    std::string exportLine() const override { return barcode_ + "," + reader_.name(); }

private:
    std::string barcode_;
    const Reader& reader_;
};

int main() {
    std::vector<std::unique_ptr<Reader>> readers;
    readers.push_back(std::make_unique<StudentReader>("Amy"));
    readers.push_back(std::make_unique<TeacherReader>("Lin"));
    for (const auto& r : readers) std::cout << r->name() << " can borrow " << r->loanLimit() << "\n";

    Loan loan("B1", *readers[0]);
    const Exportable& line = loan;
    std::cout << line.exportLine() << "\n";
    return 0;
}`,
        Java: code`import java.util.List;

abstract class Reader {  // 抽象類別：不能直接建立物件
    private final String name;
    Reader(String name) { this.name = name; }
    String getName() { return name; }
    abstract int loanLimit();
}

class StudentReader extends Reader {  // 繼承：學生讀者是一種讀者
    StudentReader(String name) { super(name); }
    @Override int loanLimit() { return 10; }
}

class TeacherReader extends Reader {
    TeacherReader(String name) { super(name); }
    @Override int loanLimit() { return 30; }
}

interface Exportable {  // 介面：只規定要有哪些操作
    String exportLine();
}

class Loan implements Exportable {  // 實作：借閱紀錄可以匯出
    private final String barcode;
    private final Reader reader;
    Loan(String barcode, Reader reader) { this.barcode = barcode; this.reader = reader; }
    @Override public String exportLine() { return barcode + "," + reader.getName(); }
}

public class Main {
    public static void main(String[] args) {
        List<Reader> readers = List.of(new StudentReader("Amy"), new TeacherReader("Lin"));
        for (Reader r : readers) System.out.println(r.getName() + " can borrow " + r.loanLimit());

        Exportable line = new Loan("B1", readers.get(0));
        System.out.println(line.exportLine());
    }
}`,
        Python: code`from abc import ABC, abstractmethod


class Reader(ABC):  # 抽象類別：有 @abstractmethod，不能直接建立物件
    def __init__(self, name):
        self.name = name

    @abstractmethod
    def loan_limit(self):
        ...


class StudentReader(Reader):  # 繼承：學生讀者是一種讀者
    def loan_limit(self):
        return 10


class TeacherReader(Reader):
    def loan_limit(self):
        return 30


class Exportable(ABC):  # 介面：Python 用只有抽象方法的類別表示
    @abstractmethod
    def export_line(self):
        ...


class Loan(Exportable):  # 實作：借閱紀錄可以匯出
    def __init__(self, barcode, reader):
        self._barcode = barcode
        self._reader = reader

    def export_line(self):
        return f"{self._barcode},{self._reader.name}"


readers = [StudentReader("Amy"), TeacherReader("Lin")]
for r in readers:
    print(f"{r.name} can borrow {r.loan_limit()}")

line = Loan("B1", readers[0])
print(line.export_line())`,
        JavaScript: code`class Reader {  // JavaScript 沒有抽象類別：在建構子與方法裡自己擋
  constructor(name) {
    if (new.target === Reader) throw new TypeError("Reader is abstract");
    this.name = name;
  }
  loanLimit() { throw new Error("not implemented"); }
}

class StudentReader extends Reader {  // 繼承：學生讀者是一種讀者
  loanLimit() { return 10; }
}

class TeacherReader extends Reader {
  loanLimit() { return 30; }
}

class Loan {  // JavaScript 沒有介面：有 exportLine 方法就能匯出
  #barcode;
  #reader;
  constructor(barcode, reader) {
    this.#barcode = barcode;
    this.#reader = reader;
  }
  exportLine() { return this.#barcode + "," + this.#reader.name; }
}

const readers = [new StudentReader("Amy"), new TeacherReader("Lin")];
for (const r of readers) console.log(r.name + " can borrow " + r.loanLimit());

const line = new Loan("B1", readers[0]);
console.log(line.exportLine());`,
      },
    },
    {
      id: 'sa08-c-fields', title: '多重性決定欄位的型別', description: '館藏屬於 1 筆書目（建構子就給）、目前的借閱是 0..1（可以是空的）、書目有 0..* 本館藏（集合）。',
      output: 'Algorithms: 2 copies\nB1 of Algorithms: on loan to Amy\nB2 of Algorithms: available',
      code: {
        'C++': code`#include <iostream>
#include <memory>
#include <optional>
#include <string>
#include <utility>
#include <vector>

struct Loan { std::string reader; };
class Title;

class Copy {
public:
    Copy(const Title& title, std::string barcode) : title_(title), barcode_(std::move(barcode)) {}
    void lend(const std::string& reader) { loan_ = Loan{reader}; }
    const Title& title() const { return title_; }
    const std::string& barcode() const { return barcode_; }
    const std::optional<Loan>& loan() const { return loan_; }

private:
    const Title& title_;         // 1：一定屬於一筆書目，建構子就要給
    std::string barcode_;
    std::optional<Loan> loan_;   // 0..1：沒有借出時是空的
};

class Title {
public:
    explicit Title(std::string name) : name_(std::move(name)) {}
    Copy& addCopy(const std::string& barcode) {
        copies_.push_back(std::make_unique<Copy>(*this, barcode));
        return *copies_.back();
    }
    const std::string& name() const { return name_; }
    const std::vector<std::unique_ptr<Copy>>& copies() const { return copies_; }

private:
    std::string name_;
    std::vector<std::unique_ptr<Copy>> copies_;  // 0..*：集合
};

int main() {
    Title title("Algorithms");
    title.addCopy("B1").lend("Amy");
    title.addCopy("B2");
    std::cout << title.name() << ": " << title.copies().size() << " copies\n";
    for (const auto& copy : title.copies()) {
        std::cout << copy->barcode() << " of " << copy->title().name() << ": ";
        if (copy->loan()) std::cout << "on loan to " << copy->loan()->reader << "\n";
        else std::cout << "available\n";
    }
    return 0;
}`,
        Java: code`import java.util.ArrayList;
import java.util.List;

class Loan {
    final String reader;
    Loan(String reader) { this.reader = reader; }
}

class Copy {
    private final Title title;   // 1：一定屬於一筆書目，建構子就要給
    private final String barcode;
    private Loan loan = null;    // 0..1：沒有借出時是 null

    Copy(Title title, String barcode) { this.title = title; this.barcode = barcode; }
    void lend(String reader) { loan = new Loan(reader); }
    Title getTitle() { return title; }
    String getBarcode() { return barcode; }
    Loan getLoan() { return loan; }
}

class Title {
    private final String name;
    private final List<Copy> copies = new ArrayList<>();  // 0..*：集合

    Title(String name) { this.name = name; }
    Copy addCopy(String barcode) {
        Copy copy = new Copy(this, barcode);
        copies.add(copy);
        return copy;
    }
    String getName() { return name; }
    List<Copy> getCopies() { return copies; }
}

public class Main {
    public static void main(String[] args) {
        Title title = new Title("Algorithms");
        title.addCopy("B1").lend("Amy");
        title.addCopy("B2");
        System.out.println(title.getName() + ": " + title.getCopies().size() + " copies");
        for (Copy copy : title.getCopies()) {
            String state = copy.getLoan() == null ? "available" : "on loan to " + copy.getLoan().reader;
            System.out.println(copy.getBarcode() + " of " + copy.getTitle().getName() + ": " + state);
        }
    }
}`,
        Python: code`class Loan:
    def __init__(self, reader):
        self.reader = reader


class Copy:
    def __init__(self, title, barcode):
        self.title = title    # 1：一定屬於一筆書目，建構子就要給
        self.barcode = barcode
        self.loan = None      # 0..1：沒有借出時是 None

    def lend(self, reader):
        self.loan = Loan(reader)


class Title:
    def __init__(self, name):
        self.name = name
        self.copies = []      # 0..*：集合

    def add_copy(self, barcode):
        copy = Copy(self, barcode)
        self.copies.append(copy)
        return copy


title = Title("Algorithms")
title.add_copy("B1").lend("Amy")
title.add_copy("B2")
print(f"{title.name}: {len(title.copies)} copies")
for copy in title.copies:
    state = "available" if copy.loan is None else f"on loan to {copy.loan.reader}"
    print(f"{copy.barcode} of {copy.title.name}: {state}")`,
        JavaScript: code`class Loan {
  constructor(reader) { this.reader = reader; }
}

class Copy {
  constructor(title, barcode) {
    this.title = title;    // 1：一定屬於一筆書目，建構子就要給
    this.barcode = barcode;
    this.loan = null;      // 0..1：沒有借出時是 null
  }
  lend(reader) { this.loan = new Loan(reader); }
}

class Title {
  constructor(name) {
    this.name = name;
    this.copies = [];      // 0..*：集合
  }
  addCopy(barcode) {
    const copy = new Copy(this, barcode);
    this.copies.push(copy);
    return copy;
  }
}

const title = new Title("Algorithms");
title.addCopy("B1").lend("Amy");
title.addCopy("B2");
console.log(title.name + ": " + title.copies.length + " copies");
for (const copy of title.copies) {
  const state = copy.loan === null ? "available" : "on loan to " + copy.loan.reader;
  console.log(copy.barcode + " of " + copy.title.name + ": " + state);
}`,
      },
    },
  ],
  quiz: [
    {
      id: 'sa08-q-noun', prompt: '需求寫道：「系統為每位讀者記下姓名與電子郵件，並保存每一次借閱的借出日期與到期日。」依名詞分析，哪一組最適合畫成類別？',
      options: ['讀者、姓名、電子郵件', '讀者、借閱紀錄', '系統、讀者、借出日期、到期日', '姓名、電子郵件、借出日期、到期日'],
      answer: 1, explanation: '讀者與借閱紀錄都有多個、各自還有資料要記，所以是類別。姓名、電子郵件、借出日期與到期日都只是一個值，是屬性；「系統」是正在設計的對象本身，不畫成類別。「借閱紀錄」在原文裡藏在「每一次借閱」，這種發生過、之後還要查的事通常要有一個類別。',
    },
    {
      id: 'sa08-q-operation', prompt: '「判斷這筆借閱有沒有逾期」需要比對到期日與今天。這個操作最適合放在哪個類別？',
      options: ['讀者，因為逾期的是讀者', '館員，因為是館員在查', '借閱紀錄，因為到期日記在這裡', '書目，因為每本書的借期不同'],
      answer: 2, explanation: '操作通常放在擁有所需資料的類別：到期日是借閱紀錄的屬性，由它自己判斷就不必把資料交給別人。放在讀者，讀者得先取出借閱紀錄的到期日；館員是操作系統的人，不一定是類別；書目是同一種書的共同資料，不知道某一次借閱哪天到期。',
    },
    {
      id: 'sa08-q-multiplicity', prompt: '「出版社」與「書目」之間的關聯，出版社那一端寫 1，書目那一端寫 0..*。這表示什麼？',
      options: ['每家出版社只出版一筆書目，每筆書目可以有很多家出版社', '每筆書目剛好屬於一家出版社，每家出版社可以有 0 到多筆書目', '出版社最多只能有一家', '每筆書目可以沒有出版社'],
      answer: 1, explanation: '多重性寫在被數的那一端：從一筆書目看過去，出版社那一端是 1，所以剛好一家；從一家出版社看過去，書目那一端是 0..*，所以 0 到多筆。第一個選項把兩端讀反了；1 是「每筆書目對應一家」，不是全系統只有一家；書目可以沒有出版社的話，要寫成 0..1。',
    },
    {
      id: 'sa08-q-association-class', prompt: '每位學生可以選修很多門課，每門課有很多位學生，每次選修都有一個成績。成績應該放在哪裡？',
      options: ['學生的屬性', '課程的屬性', '新增「選課紀錄」類別，成績是它的屬性', '學生與課程各放一份，方便查詢'],
      answer: 2, explanation: '一位學生有很多個成績（每門課一個），一門課也有很多個成績（每位學生一個），所以成績不屬於其中任何一邊，而屬於「這位學生選修這門課」這件事。把它畫成選課紀錄類別，兩邊各是一對多。兩邊各放一份會讓同一筆資料有兩個版本。',
    },
    {
      id: 'sa08-q-composition', prompt: '下列哪一組最適合畫成組合（實心菱形在前者）？',
      options: ['訂單與訂單明細', '社團與社員', '書單與書目', '教室與課程'],
      answer: 0, explanation: '訂單刪除時，它的明細也跟著刪除，而且一筆明細只屬於一張訂單，這是組合。社員可以參加好幾個社團，社團解散後人還在；書目可以被很多書單收集；教室與課程只是使用的關係，都不是組合。',
    },
    {
      id: 'sa08-q-interface', prompt: '「借閱紀錄」「書目」「讀者」都要能匯出成一行文字，除此之外沒有共同點。怎麼畫最合適？',
      options: ['新增父類別「可匯出的東西」，三者都繼承它', '新增介面「可匯出」，三者都實作它', '讓書目與讀者繼承借閱紀錄，因為它已經會匯出', '在三者之間兩兩畫上關聯'],
      answer: 1, explanation: '三者不是「一種」什麼，只是剛好都要有「匯出」這個操作，所以用介面與實作。用繼承會把毫不相干的東西綁在一起；書目不是一種借閱紀錄；關聯表示物件之間要記住彼此，和能不能匯出無關。',
    },
    {
      id: 'sa08-q-role', prompt: '學校的系統裡，同一個人可能先是學生，畢業後成為職員，也可能同時有兩種身分。下列畫法何者比較合適？',
      options: ['「學生」與「職員」都繼承「人」，身分改變時把物件換成另一個類別', '「人」繼承「學生」與「職員」', '「人」與「身分」之間畫關聯，一個人有 0..* 個身分', '把「學生」與「職員」合成一個類別「學生職員」'],
      answer: 2, explanation: '繼承的身分在建立物件時就決定、之後不能改變，也不適合同時有好幾個。會改變、可以重疊的身分是「角色」，用關聯表示：一個人有 0..* 個身分。第一項得刪掉舊物件再建立新的，過去的紀錄就斷了；第二項的意思是每個人都同時是學生與職員。',
    },
    {
      id: 'sa08-q-domain', prompt: '下列哪一項通常不會出現在領域模型裡，要到設計類別圖才畫？',
      options: ['讀者與借閱紀錄之間的一對多關聯', '「借閱紀錄」這個類別', '操作「寄出通知(收件人：String)：boolean」與它的可見性', '「一位讀者最多同時借十本」的多重性'],
      answer: 2, explanation: '領域模型描述業務裡有哪些東西與它們的關係，包括類別、關聯與多重性；操作的參數、回傳型別與可見性是給工程師看的設計細節，到設計類別圖才畫。',
    },
    {
      id: 'sa08-q-code', prompt: '類別圖上，「課程」與「教室」之間是單向關聯：課程指向教室，教室那一端寫 0..1。把它寫成程式時，哪一個說法正確？',
      options: ['課程有一個可以是空的教室欄位，教室沒有課程的欄位', '課程有一個教室的集合，教室也有一個課程的集合', '教室有一個可以是空的課程欄位，課程沒有教室的欄位', '課程一定要在建構子收到教室，不能是空的'],
      answer: 0, explanation: '單向關聯只有一邊記住對方：箭頭從課程指向教室，所以欄位在課程。0..1 表示可能沒有（例如線上課程），欄位可以是空的。1 才要求建構子就給值；0..* 才需要集合。',
    },
    {
      id: 'sa08-q-standard', prompt: '下列哪一項是本課為了教學與自動檢查而加上的規則，而不是 UML 的規定？',
      options: ['繼承不能形成循環', '組合的整體那一端只能是 1 或 0..1', '練習要求每條關聯的兩端都寫出多重性', '有抽象操作的類別必須是抽象類別'],
      answer: 2, explanation: 'UML 允許不寫多重性，只是圖沒有說明數量；本課在部分練習要求兩端都寫，才看得出、也檢查得到「一個對應幾個」。其他三項都是 UML 本身的規定。',
    },
  ],
  exercises: [
    {
      id: 'sa08-e-enrolment', title: '把選修的關聯寫成程式',
      statement: '類別圖上，Student（學生）與 Course（課程）是雙向的多對多關聯「選修」：一門課程最多有 capacity 位學生，一位學生最多選修 limit 門課程，兩邊都記得對方。寫出這兩個類別：Student 有學號，Course 有課名與人數上限，加選與退選寫成方法，由方法守住兩端的上限，並同時更新兩邊的紀錄。第一次出現的學號或課名，就建立對應的物件（即使那個指令被拒絕）。加選時依序檢查：已經選了這門課輸出 `already`；課程額滿輸出 `full`；學生選滿了輸出 `limit`；都不是才加選成功，輸出 `ok`。退選時，沒有選這門課輸出 `not enrolled`，否則退選並輸出 `ok`。所有指令做完後，從課程那一邊輸出每門課的人數，再從學生那一邊輸出每位學生選修的門數。',
      inputFormat: '第一行是 capacity 與 limit；第二行是指令數 n；接著 n 行，每行是 `enroll 學號 課名` 或 `drop 學號 課名`。',
      outputFormat: '每個指令一行結果；接著依課名的字典順序，每門課一行 `course 課名 人數`；最後依學號的字典順序，每位學生一行 `student 學號 門數`。',
      constraints: ['1 ≤ capacity、limit ≤ 100', '1 ≤ n ≤ 1000', '學號與課名是 1–20 個英文字母或數字；指令只會是 enroll 或 drop'],
      samples: [{ kind: 'normal', input: '2 1\n6\nenroll s1 CS101\nenroll s2 CS101\nenroll s3 CS101\nenroll s1 MA101\ndrop s2 CS101\nenroll s3 CS101', output: 'ok\nok\nfull\nlimit\nok\nok\ncourse CS101 2\ncourse MA101 0\nstudent s1 1\nstudent s2 0\nstudent s3 1', note: 's2 退選後，s3 才加選得進去；MA101 雖然沒有人選上，也輸出一行' }],
      tests: [
        { kind: 'normal', input: '2 1\n6\nenroll s1 CS101\nenroll s2 CS101\nenroll s3 CS101\nenroll s1 MA101\ndrop s2 CS101\nenroll s3 CS101', output: 'ok\nok\nfull\nlimit\nok\nok\ncourse CS101 2\ncourse MA101 0\nstudent s1 1\nstudent s2 0\nstudent s3 1', note: '範例' },
        { kind: 'normal', input: '30 3\n5\nenroll amy CS101\nenroll amy MA101\nenroll bob CS101\ndrop amy MA101\nenroll amy PH101', output: 'ok\nok\nok\nok\nok\ncourse CS101 2\ncourse MA101 0\ncourse PH101 1\nstudent amy 2\nstudent bob 1', note: '沒有碰到任何上限' },
        { kind: 'edge', input: '1 1\n3\nenroll s1 A\nenroll s2 B\nenroll s1 B', output: 'ok\nok\nfull\ncourse A 1\ncourse B 1\nstudent s1 1\nstudent s2 1', note: '課程額滿、學生也選滿時，先檢查課程' },
        { kind: 'edge', input: '1 2\n5\nenroll s1 A\ndrop s1 A\nenroll s2 A\nenroll s1 B\nenroll s1 A', output: 'ok\nok\nok\nok\nfull\ncourse A 1\ncourse B 1\nstudent s1 1\nstudent s2 1', note: '退選後名額與門數都要還回去' },
        { kind: 'error', input: '2 2\n4\ndrop s1 A\nenroll s1 A\nenroll s1 A\ndrop s1 B', output: 'not enrolled\nok\nalready\nnot enrolled\ncourse A 1\ncourse B 0\nstudent s1 1', note: '重複加選、退選沒有選的課，都不改變紀錄' },
        { kind: 'error', input: '1 1\n3\nenroll s1 A\nenroll s1 A\nenroll s1 B', output: 'ok\nalready\nlimit\ncourse A 1\ncourse B 0\nstudent s1 1', note: '已經選了就輸出 already，不輸出 full 或 limit' },
      ],
      hints: [
        '多重性的上限變成方法裡的檢查：Course 記住自己的人數上限，Student 記住自己最多選幾門。',
        '讓 Course 的 enroll 與 drop 負責整件事：檢查都通過之後，把學生加進自己的名單，也呼叫學生的方法把這門課加進他的清單。只改一邊，最後兩段輸出就會對不起來。',
        '用對照表（map）以課名找 Course、以學號找 Student；C++ 的 std::map 與 Java 的 TreeMap 本來就依字典順序走訪，Python 與 JavaScript 在輸出前排序。',
      ],
      solution: {
        'C++': code`#include <cstddef>
#include <iostream>
#include <map>
#include <set>
#include <string>

class Course;

class Student {
public:
    explicit Student(std::size_t limit) : limit_(limit) {}
    bool isFull() const { return courses_.size() >= limit_; }
    std::size_t count() const { return courses_.size(); }

private:
    friend class Course;  // 只有 Course 的 enroll 與 drop 能改這一邊
    std::size_t limit_;
    std::set<const Course*> courses_;  // 0..limit
};

class Course {
public:
    explicit Course(std::size_t capacity) : capacity_(capacity) {}
    std::string enroll(Student& s) {
        if (students_.count(&s) > 0) return "already";
        if (students_.size() >= capacity_) return "full";
        if (s.isFull()) return "limit";
        students_.insert(&s);  // 兩邊一起改
        s.courses_.insert(this);
        return "ok";
    }
    std::string drop(Student& s) {
        if (students_.erase(&s) == 0) return "not enrolled";
        s.courses_.erase(this);
        return "ok";
    }
    std::size_t count() const { return students_.size(); }

private:
    std::size_t capacity_;
    std::set<const Student*> students_;  // 0..capacity
};

int main() {
    std::size_t capacity, limit;
    int n;
    std::cin >> capacity >> limit >> n;
    std::map<std::string, Course> courses;
    std::map<std::string, Student> students;
    for (int i = 0; i < n; ++i) {
        std::string op, id, name;
        std::cin >> op >> id >> name;
        Student& s = students.try_emplace(id, limit).first->second;
        Course& c = courses.try_emplace(name, capacity).first->second;
        std::cout << (op == "enroll" ? c.enroll(s) : c.drop(s)) << "\n";
    }
    for (const auto& [name, c] : courses) std::cout << "course " << name << " " << c.count() << "\n";
    for (const auto& [id, s] : students) std::cout << "student " << id << " " << s.count() << "\n";
    return 0;
}`,
        Java: code`import java.util.HashSet;
import java.util.Map;
import java.util.Scanner;
import java.util.Set;
import java.util.TreeMap;

class Student {
    private final int limit;
    private final Set<Course> courses = new HashSet<>();  // 0..limit

    Student(int limit) { this.limit = limit; }
    boolean isFull() { return courses.size() >= limit; }
    int count() { return courses.size(); }
    // 只由 Course 的 enroll 與 drop 呼叫，兩邊才會一致
    void add(Course course) { courses.add(course); }
    void remove(Course course) { courses.remove(course); }
}

class Course {
    private final int capacity;
    private final Set<Student> students = new HashSet<>();  // 0..capacity

    Course(int capacity) { this.capacity = capacity; }

    String enroll(Student s) {
        if (students.contains(s)) return "already";
        if (students.size() >= capacity) return "full";
        if (s.isFull()) return "limit";
        students.add(s);  // 兩邊一起改
        s.add(this);
        return "ok";
    }

    String drop(Student s) {
        if (!students.remove(s)) return "not enrolled";
        s.remove(this);
        return "ok";
    }

    int count() { return students.size(); }
}

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int capacity = sc.nextInt(), limit = sc.nextInt(), n = sc.nextInt();
        Map<String, Course> courses = new TreeMap<>();
        Map<String, Student> students = new TreeMap<>();
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < n; i++) {
            String op = sc.next(), id = sc.next(), name = sc.next();
            Student s = students.computeIfAbsent(id, k -> new Student(limit));
            Course c = courses.computeIfAbsent(name, k -> new Course(capacity));
            out.append(op.equals("enroll") ? c.enroll(s) : c.drop(s)).append("\n");
        }
        courses.forEach((name, c) -> out.append("course ").append(name).append(" ").append(c.count()).append("\n"));
        students.forEach((id, s) -> out.append("student ").append(id).append(" ").append(s.count()).append("\n"));
        System.out.print(out);
    }
}`,
        Python: code`class Student:
    def __init__(self, limit):
        self._limit = limit
        self._courses = set()  # 0..limit

    def is_full(self):
        return len(self._courses) >= self._limit

    def count(self):
        return len(self._courses)

    # 只由 Course 的 enroll 與 drop 呼叫，兩邊才會一致
    def add(self, course):
        self._courses.add(course)

    def remove(self, course):
        self._courses.remove(course)


class Course:
    def __init__(self, capacity):
        self._capacity = capacity
        self._students = set()  # 0..capacity

    def enroll(self, student):
        if student in self._students:
            return "already"
        if len(self._students) >= self._capacity:
            return "full"
        if student.is_full():
            return "limit"
        self._students.add(student)  # 兩邊一起改
        student.add(self)
        return "ok"

    def drop(self, student):
        if student not in self._students:
            return "not enrolled"
        self._students.remove(student)
        student.remove(self)
        return "ok"

    def count(self):
        return len(self._students)


capacity, limit = map(int, input().split())
courses = {}
students = {}
for _ in range(int(input())):
    op, student_id, name = input().split()
    student = students.setdefault(student_id, Student(limit))
    course = courses.setdefault(name, Course(capacity))
    print(course.enroll(student) if op == "enroll" else course.drop(student))
for name in sorted(courses):
    print("course", name, courses[name].count())
for student_id in sorted(students):
    print("student", student_id, students[student_id].count())`,
        JavaScript: code`class Student {
    #limit;
    #courses = new Set();  // 0..limit

    constructor(limit) { this.#limit = limit; }
    get isFull() { return this.#courses.size >= this.#limit; }
    get count() { return this.#courses.size; }
    // 只由 Course 的 enroll 與 drop 呼叫，兩邊才會一致
    add(course) { this.#courses.add(course); }
    remove(course) { this.#courses.delete(course); }
}

class Course {
    #capacity;
    #students = new Set();  // 0..capacity

    constructor(capacity) { this.#capacity = capacity; }

    enroll(student) {
        if (this.#students.has(student)) return "already";
        if (this.#students.size >= this.#capacity) return "full";
        if (student.isFull) return "limit";
        this.#students.add(student);  // 兩邊一起改
        student.add(this);
        return "ok";
    }

    drop(student) {
        if (!this.#students.delete(student)) return "not enrolled";
        student.remove(this);
        return "ok";
    }

    get count() { return this.#students.size; }
}

const lines = require("fs").readFileSync(0, "utf8").trim().split("\n");
const [capacity, limit] = lines[0].trim().split(/\s+/).map(Number);
const n = Number(lines[1]);
const courses = new Map();
const students = new Map();
const out = [];
for (let i = 0; i < n; i++) {
    const [op, id, name] = lines[2 + i].trim().split(/\s+/);
    if (!students.has(id)) students.set(id, new Student(limit));
    if (!courses.has(name)) courses.set(name, new Course(capacity));
    const student = students.get(id), course = courses.get(name);
    out.push(op === "enroll" ? course.enroll(student) : course.drop(student));
}
for (const name of [...courses.keys()].sort()) out.push("course " + name + " " + courses.get(name).count);
for (const id of [...students.keys()].sort()) out.push("student " + id + " " + students.get(id).count);
console.log(out.join("\n"));`,
      },
      judge: 'none',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'sa08-d-class', title: '書目、館藏與館藏狀態',
        description: '書目記住一種書的共同資料，館藏是架上的每一本，兩者都有屬性（私有）與操作（公開）；館藏狀態是列舉，只有三個值。',
        diagram: classes({
          nodes: [['class', '書目', ['-書名：String', '-作者：String', '-ISBN：String', '+可借數量()：int']], ['class', '館藏', ['-條碼：String', '-狀態：館藏狀態', '+借出()：boolean', '+歸還()']],
            ['enumeration', '館藏狀態', ['在架', '借出', '修補中']]],
          links: [['association', '書目', '館藏', ['1', '0..*']], ['dependency', '館藏', '館藏狀態']],
        }, 'a'),
      },
      {
        id: 'sa08-d-associations', title: '讀者、書目、館藏與借閱紀錄的關聯',
        description: '借閱紀錄連接讀者與館藏，兩邊各是一對多；讀者可以收藏很多筆書目（多對多）；書目單向連到自己的前一版，最多一個。',
        diagram: classes({
          nodes: [['class', '讀者'], ['class', '借閱紀錄'], ['class', '館藏'], ['class', '書目']],
          links: [['association', '讀者', '借閱紀錄', ['1', '0..*']], ['association', '館藏', '借閱紀錄', ['1', '0..*']], ['association', '書目', '館藏', ['1', '0..*']],
            ['association', '讀者', '書目', ['0..*', '0..*'], '收藏'], ['navigable', '書目', '書目', ['0..1', '0..1'], '前一版']],
        }, 'b'),
      },
      {
        id: 'sa08-d-whole-part', title: '組合與聚合：借閱單與書單',
        description: '借閱單由明細組成，一筆明細只屬於一張借閱單；書單聚合書目，同一筆書目可以出現在很多份書單裡。',
        diagram: classes({
          nodes: [['class', '借閱單'], ['class', '借閱明細'], ['class', '書單'], ['class', '書目']],
          links: [['composition', '借閱單', '借閱明細', ['1', '1..*']], ['aggregation', '書單', '書目', ['0..*', '0..*']]],
        }, 'w'),
      },
      {
        id: 'sa08-d-composite-wrong', title: '組合的整體那一端寫成 0..*',
        description: '借閱單那一端寫成 0..*，表示一筆明細可以同時屬於好幾張借閱單，違反 UML 對組合的規定。',
        diagram: classes({ nodes: [['class', '借閱單'], ['class', '借閱明細']], links: [['composition', '借閱單', '借閱明細', ['0..*', '1..*']]] }, 'x'),
        shows: ['class.composite-end'],
      },
      {
        id: 'sa08-d-inheritance', title: '抽象的讀者、兩種子類別與可匯出介面',
        description: '讀者是抽象類別，只規定要有借閱上限這個操作；學生讀者與教師讀者繼承它。借閱紀錄實作介面「可匯出」。',
        diagram: classes({
          nodes: [['abstract', '讀者', ['-姓名：String', '+借閱上限()：int {abstract}']], ['class', '學生讀者', ['-學號：String']], ['class', '教師讀者', ['-系所：String']],
            ['class', '借閱紀錄', ['-到期日：Date']], ['interface', '可匯出', ['+匯出()：String']]],
          links: [['generalization', '學生讀者', '讀者'], ['generalization', '教師讀者', '讀者'], ['association', '讀者', '借閱紀錄', ['1', '0..*']], ['realization', '借閱紀錄', '可匯出']],
        }, 'g'),
      },
      {
        id: 'sa08-d-inheritance-wrong', title: '三個繼承的錯誤',
        description: '讀者與校友互相繼承，形成循環；借閱紀錄用繼承的線連到介面；讀者有抽象操作，卻不是抽象類別。',
        diagram: classes({
          nodes: [['class', '讀者', ['+借閱上限()：int {abstract}']], ['class', '校友'], ['class', '借閱紀錄'], ['interface', '可匯出', ['+匯出()：String']]],
          links: [['generalization', '讀者', '校友'], ['generalization', '校友', '讀者'], ['generalization', '借閱紀錄', '可匯出']],
        }, 'h'),
        shows: ['class.generalization-cycle', 'class.generalization-kinds', 'class.abstract-operation'],
      },
      {
        id: 'sa08-d-domain', title: '圖書館的領域模型',
        description: '四個業務類別與它們之間的多重性，屬性只寫名稱，不畫操作與可見性。',
        diagram: classes({
          nodes: [['class', '讀者', ['讀者證號', '姓名']], ['class', '借閱紀錄', ['借出日期', '到期日']], ['class', '館藏', ['條碼']], ['class', '書目', ['書名', '作者']]],
          links: [['association', '讀者', '借閱紀錄', ['1', '0..*']], ['association', '館藏', '借閱紀錄', ['1', '0..*']], ['association', '書目', '館藏', ['1', '0..*']]],
        }, 'm'),
      },
      {
        id: 'sa08-d-design', title: '圖書館的設計類別圖',
        description: '四個業務類別補上型別、操作與可見性，關聯有了方向；另外加上協調流程的借閱服務，以及它相依的介面「通知管道」。',
        diagram: classes({
          nodes: [['class', '借閱服務', ['+借書(證號, 條碼)：boolean', '+還書(條碼)：boolean']], ['interface', '通知管道', ['+寄出(收件人, 內容)']], ['class', '電子郵件通知'],
            ['class', '讀者', ['-讀者證號：String', '-姓名：String', '+可否再借()：boolean']], ['class', '借閱紀錄', ['-借出日期：Date', '-到期日：Date', '+計算逾期天數(今天)：int']],
            ['class', '館藏', ['-條碼：String', '-狀態：館藏狀態', '+標記借出()']], ['class', '書目', ['-書名：String', '-作者：String']]],
          links: [['dependency', '借閱服務', '通知管道'], ['realization', '電子郵件通知', '通知管道'], ['navigable', '借閱服務', '借閱紀錄', ['1', '0..*']],
            ['association', '讀者', '借閱紀錄', ['1', '0..*']], ['navigable', '借閱紀錄', '館藏', ['0..*', '1']], ['association', '書目', '館藏', ['1', '0..*']]],
        }, 'd'),
      },
    ],
    exercises: [
      {
        id: 'sa08-x-domain', kind: 'build', title: '畫出選課系統的領域模型',
        statement: '學校要開發選課系統，先畫它的領域模型：只畫類別、關聯與多重性，不加屬性與操作。學生選修課程：一位學生可以選修 0 到多門課程，一門課程可以有 0 到多位學生。每門課程由一位教師開設，一位教師可以開設 0 到多門課程。每門課程由 1 到多個上課時段組成，一個時段只屬於一門課程，停開一門課程時，它的時段也一起刪除。每個上課時段使用一間教室，一間教室可以被 0 到多個時段使用。系統會記住每位學生的學號，以及每門課程的人數上限。關聯請寫上名稱「選修」「開設」「使用」。',
        hints: ['學號與人數上限只是一個值，不是類別；「選課系統」是正在設計的對象本身，也不畫。', '多重性寫在被數的那一端：「一位教師可以開設 0 到多門課程」的 0..* 寫在課程那一端。', '「停開一門課程時，它的時段也一起刪除」說的是整體與部分的哪一種關係？'],
        explanation: '五個名詞是類別：學生、教師、課程、上課時段、教室；學號與人數上限是屬性。課程與上課時段是組合，因為時段專屬於一門課程、跟著它一起刪除；教室可以被很多時段使用，課程停開後教室還在，所以只是關聯。',
        terms: [...DOMAIN_NAMES, '學號', '人數上限', '選課系統'].map(noun),
        labels: ['選修', '開設', '使用'],
        multiplicities: ['1', '0..1', '0..*', '1..*'],
        rules: ['class.multiplicity-written'],
        starter: classes({ nodes: [['class', '課程']] }),
        solution: domain(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：一位學生選修 0 到多門課程，一門課程有 0 到多位學生', check: 'edge', kind: 'association', from: '學生', to: '課程', edgeLabel: '選修', ends: { from: '0..*', to: '0..*' } },
          { id: 'R2', label: '需求 R2：每門課程由一位教師開設，一位教師開設 0 到多門課程', check: 'edge', kind: 'association', from: '教師', to: '課程', edgeLabel: '開設', ends: { from: '1', to: '0..*' } },
          { id: 'R3', label: '需求 R3：課程由 1 到多個上課時段組成，停開時一起刪除', check: 'edge', kind: 'composition', from: '課程', to: '上課時段', ends: { from: '1', to: '1..*' } },
          { id: 'R4', label: '需求 R4：每個上課時段使用一間教室，一間教室被 0 到多個時段使用', check: 'edge', kind: 'association', from: '上課時段', to: '教室', edgeLabel: '使用', ends: { from: '0..*', to: '1' } },
        ],
        mistakes: [
          { diagram: domain(DOMAIN_LINKS, ['學號']), rule: 'distractor:學號', why: '學號只是學生的一個值，應該是屬性，不是類別。' },
          { diagram: domain(changed(DOMAIN_LINKS, '教師', '課程', ['association', '教師', '課程', ['0..*', '1'], '開設'])), rule: 'R2', why: '開設的多重性寫反了，變成一位教師只開一門課、一門課有很多位教師。' },
          { diagram: domain(changed(DOMAIN_LINKS, '課程', '上課時段', ['composition', '上課時段', '課程', ['1..*', '1']])), rule: 'class.composite-end', why: '組合畫反了：上課時段成了整體，一門課程同時屬於好幾個整體。' },
          { diagram: domain(changed(DOMAIN_LINKS, '課程', '上課時段', ['association', '課程', '上課時段', ['1', '1..*']])), rule: 'R3', why: '只畫成一般的關聯，看不出停開課程時要一起刪除時段。' },
          { diagram: domain(changed(DOMAIN_LINKS, '上課時段', '教室', ['association', '課程', '教室', ['0..*', '1'], '使用'])), rule: 'R4', why: '教室連到課程，就表示一門課程的所有時段都在同一間教室。' },
          { diagram: domain(changed(DOMAIN_LINKS, '學生', '課程', ['association', '學生', '課程', undefined, '選修'])), rule: 'class.multiplicity-written', why: '選修沒有寫多重性，看不出是一對多還是多對多。' },
        ],
      },
      {
        id: 'sa08-x-members', kind: 'build', title: '屬性與操作該放在哪個類別',
        statement: '選課系統要記住每一次選修的成績，所以學生與課程之間多了一個「選課紀錄」類別，三個類別與關聯都已經畫好。把下列資料與功能從成員庫放進正確的類別：學生有學號與姓名，也能計算自己的總學分。課程有課名、學分數與人數上限，能判斷自己是否額滿。學生每選修一門課程，系統就記下選課日期；學期結束後登記成績，並能判斷這次選修是否及格。屬性一律私有（-），操作一律公開（+）。課程有哪些學生，從選課紀錄就找得到；選課網頁的按鈕是綠色的。',
        hints: ['一位學生有很多個成績，一門課也有很多個成績：成績屬於「這位學生選修這門課」這件事。', '操作放在擁有所需資料的類別：判斷是否額滿要用到人數上限。', '成員庫裡有兩個用不到：一個已經由關聯表示了，一個是畫面的細節。'],
        explanation: '選課日期、成績與是否及格都屬於某一次選修，放在選課紀錄；學分數與人數上限是課程本身的資料，所以是否額滿也放在課程。「選修的學生」已經由課程與選課紀錄的關聯表示，再寫成屬性就重複了；按鈕顏色是畫面的細節，不屬於這三個類別。',
        terms: [noun('學生'), noun('選課紀錄'), noun('課程'), noun('成績')],
        members: memberBank([...Object.values(RECORD_MEMBERS).flat(), '選修的學生：List', '按鈕顏色：String']),
        multiplicities: ['1', '0..1', '0..*', '1..*'],
        starter: records({}),
        solution: records(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：每一次選修各有自己的成績', check: 'member', of: '選課紀錄', member: 'attribute', name: '成績' },
          { id: 'R2', label: '需求 R2：課程能判斷自己是否額滿', check: 'member', of: '課程', member: 'operation', name: '是否額滿', visibility: '+' },
          { id: 'R3', label: '需求 R3：學生能計算自己的總學分', check: 'member', of: '學生', member: 'operation', name: '計算總學分', visibility: '+' },
        ],
        mistakes: [
          { diagram: moved('-成績：int', '選課紀錄', '學生'), rule: 'R1', why: '成績放在學生，一位學生就只能有一個成績。' },
          { diagram: moved('+是否額滿()：boolean', '課程', '學生'), rule: 'R2', why: '學生沒有人數上限的資料，無法判斷課程是否額滿。' },
          { diagram: moved('-學分數：int', '課程', '選課紀錄'), rule: 'ref:member:課程.學分數', why: '學分數對每位選修的學生都一樣，是課程的資料；放在選課紀錄就要重複存很多份。' },
          { diagram: records({ ...RECORD_MEMBERS, 學生: ['+學號：String', '-姓名：String', '+計算總學分()：int'] }), rule: 'ref:member:學生.學號', why: '學號畫成公開，任何類別都能直接改它。' },
          { diagram: records({ ...RECORD_MEMBERS, 課程: [...RECORD_MEMBERS.課程, '-選修的學生：List'] }), rule: 'distractor:member:選修的學生', why: '課程與選課紀錄的關聯已經表示了有哪些學生，再寫成屬性就重複了。' },
        ],
      },
      {
        id: 'sa08-x-design', kind: 'build', title: '畫出選課系統的設計類別圖',
        statement: '接著畫選課系統的設計類別圖（學生、教師、課程與其間的關聯已經畫好）。學生與教師都是使用者：使用者有帳號，能用密碼登入，也都有自己的首頁；系統裡沒有「只是使用者」的帳號，學生與教師的首頁各不相同，所以使用者只規定要有首頁這個操作。學生有學號，教師有職稱。課程有課名與人數上限，能加選學生；課程狀態只有開放、額滿與停開三種，課程會用到它，畫成相依。一份課表列出 0 到多門課程，一門課程可以出現在 0 到多份課表裡，課表找得到課程，課程不必知道自己在哪些課表裡。課表可以匯出成文字，之後還會有別的東西也能匯出，所以「可匯出」畫成介面。屬性一律私有（-），操作一律公開（+）；子類別與實作介面的類別，不必重複畫出上層的操作。',
        hints: ['「系統裡沒有只是使用者的帳號」：使用者要畫成哪一種元素？', '課表與可匯出之間是類別到介面。', '課表找得到課程、課程不必知道課表：選單向關聯，從課表到課程。', '選課清單已經由選修的關聯表示了，不必再寫成屬性。'],
        explanation: '使用者是抽象類別，首頁是抽象操作；學生與教師繼承它，帳號與登入只寫在使用者。課表實作介面「可匯出」，單向關聯到課程；課程相依於列舉「課程狀態」。',
        terms: [
          ...['使用者', '學生', '教師'].map((name): ModelTerm => ({ name, kinds: ['class', 'abstract'] })), noun('課程'), noun('課表'),
          { name: '可匯出', kinds: ['interface', 'class'] }, { name: '課程狀態', kinds: ['enumeration', 'class'] }, noun('首頁'),
        ],
        labels: ['選修', '開設'],
        members: memberBank(['帳號：String', '登入(密碼)：boolean', '首頁() {abstract}', '學號：String', '職稱：String', '課名：String', '人數上限：int', '加選(學生)：boolean', '匯出()：String', '選課清單：List'],
          ['開放', '額滿', '停開']),
        multiplicities: ['1', '0..1', '0..*', '1..*'],
        rules: ['class.multiplicity-written'],
        starter: classes({ nodes: [['class', '學生'], ['class', '教師'], ['class', '課程']], links: DESIGN_LINKS.filter(l => l[0] === 'association') }),
        solution: design(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：系統裡沒有「只是使用者」的帳號', check: 'node', name: '使用者', kind: 'abstract' },
          { id: 'R2', label: '需求 R2：學生是一種使用者', check: 'edge', kind: 'generalization', from: '學生', to: '使用者' },
          { id: 'R3', label: '需求 R3：教師是一種使用者', check: 'edge', kind: 'generalization', from: '教師', to: '使用者' },
          { id: 'R4', label: '需求 R4：課表可以匯出', check: 'edge', kind: 'realization', from: '課表', to: '可匯出' },
          { id: 'R5', label: '需求 R5：課表找得到課程，課程不必知道課表', check: 'edge', kind: 'navigable', from: '課表', to: '課程' },
        ],
        mistakes: [
          { diagram: design(DESIGN_LINKS, designNodes('使用者', ['class', '使用者', ['-帳號：String', '+登入(密碼)：boolean', '+首頁() {abstract}']])), rule: 'class.abstract-operation', why: '使用者有抽象操作，卻畫成一般的類別，這樣就能建立「只是使用者」的物件。' },
          { diagram: design(changed(DESIGN_LINKS, '學生', '使用者', ['generalization', '使用者', '學生'])), rule: 'R2', why: '繼承的方向畫反了，變成每位使用者都是一種學生。' },
          { diagram: design([...DESIGN_LINKS, ['generalization', '使用者', '學生']]), rule: 'class.generalization-cycle', why: '學生與使用者互相繼承，形成循環。' },
          { diagram: design(changed(DESIGN_LINKS, '課表', '可匯出', ['generalization', '課表', '可匯出'])), rule: 'class.generalization-kinds', why: '類別到介面要用實作，不用繼承。' },
          { diagram: design(changed(DESIGN_LINKS, '課表', '課程', ['navigable', '課程', '課表', ['0..*', '0..*']])), rule: 'R5', why: '單向關聯的方向畫反了，變成課程找得到課表、課表反而找不到課程。' },
          { diagram: design(DESIGN_LINKS, designNodes('使用者', ['abstract', '使用者', ['+登入(密碼)：boolean', '+首頁() {abstract}']]).map(n => n[1] === '學生' ? ['class', '學生', ['-學號：String', '-帳號：String']] : n)), rule: 'ref:member:使用者.帳號', why: '帳號只放在學生，教師就沒有帳號了；兩者共同的資料要放在使用者。' },
        ],
      },
    ],
  },
};
