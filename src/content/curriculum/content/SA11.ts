import type { LessonContent } from '../schema';
import { classes, memberBank, type ClassLink } from '@/lib/model/build';
import type { ModelDiagram, ModelTerm } from '@/lib/model/types';

const code = String.raw;

/**
 * SA11 物件導向設計原則. A program lesson with class diagrams (program-code beside model-diagram's MD3, as SA08;
 * SA0_MODEL_DIAGRAM_CAPABILITY.md §14.1a item 1 and §21): cohesion and coupling, Information Expert and Creator, SOLID,
 * refactoring, and when not to abstract. It builds on PL02 (classes, interfaces, inheritance) and SA08 (class diagrams)
 * and does not teach them again. The examples use the island's library; the exercises use the school's cafeteria, so no
 * example shows an exercise's answer: where the operations belong (Information Expert, Creator), an inverted dependency,
 * a split interface, and the refactoring of a checkout program whose starter already passes every test.
 *
 * What is whose rule (§14.1a, 3): section sa11-rules tells UML's rules, the lesson's own and the design principles apart.
 * Every example diagram here is legal UML, the badly designed ones too: that is one of the lesson's points.
 */

type Nodes = Parameters<typeof classes>[0]['nodes'];
/** A noun that could be a class. */
const noun = (name: string): ModelTerm => ({ name, kinds: ['class'] });
/** A name the learner draws as an interface or (a mistake) as a class. */
const face = (name: string): ModelTerm => ({ name, kinds: ['interface', 'class'] });

// ---- the cafeteria's orders: which class does what (Information Expert, Creator) --------------------------------
const ORDER_DATA: Record<string, string[]> = { 訂單: ['取餐號碼：int'], 點餐明細: ['數量：int'], 餐點: ['單價：int', '剩餘份數：int'], 儲值卡: ['餘額：int'] };
const ORDER_OPS: Record<string, string[]> = { 訂單: ['計算總額()：int', '加入(餐點, 數量)'], 點餐明細: ['計算小計()：int'], 餐點: ['是否售完()：boolean'], 儲值卡: ['扣款(金額)：boolean'] };
const orders = (ops: Record<string, string[]> = ORDER_OPS): ModelDiagram => classes({
  nodes: Object.entries(ORDER_DATA).map(([name, data]): Nodes[number] => ['class', name, [...data, ...ops[name] ?? []]]),
  links: [['composition', '訂單', '點餐明細', ['1', '1..*']], ['navigable', '點餐明細', '餐點', ['0..*', '1']], ['navigable', '訂單', '儲值卡', ['0..*', '0..1']]],
});
/** The reference with one operation moved to another class. */
const moved = (text: string, from: string, to: string) => orders({ ...ORDER_OPS, [from]: ORDER_OPS[from].filter(m => m !== text), [to]: [...ORDER_OPS[to], text] });

// ---- the pick-up notice: an inverted dependency -----------------------------------------------------------------
const PICKUP: Nodes[number] = ['class', '取餐服務', ['出餐完成(取餐號碼)']];
const SCREENS: Nodes = [['class', '叫號螢幕'], ['class', '簡訊發送器']];
const CHANNEL: Nodes[number] = ['interface', '通知管道', ['通知(取餐號碼)']];
const CHANNEL_LINKS: ClassLink[] = [['dependency', '取餐服務', '通知管道'], ['realization', '叫號螢幕', '通知管道'], ['realization', '簡訊發送器', '通知管道']];
const pickup = (links: ClassLink[] = CHANNEL_LINKS, channel: Nodes[number] = CHANNEL): ModelDiagram => classes({ nodes: [PICKUP, ...SCREENS, channel], links });

// ---- the ordering machines: a split interface -------------------------------------------------------------------
const MACHINES: Nodes = [['class', '訂餐流程'], ['class', '加值流程'], ['class', '多功能點餐機'], ['class', '手機點餐']];
const FAT: Nodes[number] = ['interface', '點餐設備', ['點餐(餐點)', '加值(金額)']];
const ORDERING: Nodes[number] = ['interface', '可點餐', ['點餐(餐點)']], TOPPING_UP: Nodes[number] = ['interface', '可加值', ['加值(金額)']];
const MACHINE_LINKS: ClassLink[] = [
  ['dependency', '訂餐流程', '可點餐'],
  ['dependency', '加值流程', '可加值'],
  ['realization', '多功能點餐機', '可點餐'],
  ['realization', '多功能點餐機', '可加值'],
  ['realization', '手機點餐', '可點餐'],
];
const machines = (links: ClassLink[] = MACHINE_LINKS, faces: Nodes = [ORDERING, TOPPING_UP]): ModelDiagram => classes({ nodes: [...MACHINES, ...faces], links });
/** A list of relationships with one replaced (by its ends), or left out. */
const changed = (list: ClassLink[], from: string, to: string, ...by: ClassLink[]): ClassLink[] =>
  list.flatMap(l => l[1] === from && l[2] === to ? by : [l]);

export const SA11: LessonContent = {
  lessonId: 'SA11',
  motivation: '類別圖畫得出來、程式也跑得動，不代表設計得好。圖書館想把「逾期一天罰五元」改成「前三天不罰」，工程師改了櫃台的程式，月報表卻還是舊的算法；想把通知從電子郵件換成簡訊，才發現寄信的程式和罰款的公式寫在同一個類別裡，一動就全部要重新測試。這些麻煩都不是語法錯誤，而是職責放錯了地方。這一課學怎麼看出一個設計以後好不好改：用內聚與耦合看類別的分工，用 Information Expert 與 Creator 決定操作放在哪裡，用 SOLID 五項原則認出常見的毛病，再用重構一步一步改好。學完後，你能指出一段程式違反了哪一項原則，把它重構成低耦合的設計，也說得出什麼時候不必這麼做。',
  sections: [
    {
      id: 'sa11-change', title: '好的設計，改的時候才看得出來',
      blocks: [
        { type: 'p', text: '兩個程式的輸出一模一樣，怎麼說哪一個設計得比較好？光看現在的結果看不出來，要看以後。程式上線之後還會一直被改：圖書館會調整罰款、換通知的方式、開放新的讀者。所以判斷設計的方法，是拿一個變更要求來問兩件事：要改幾個地方？改了這裡，會不會弄壞不相干的那裡？' },
        { type: 'p', text: '圖書館原本規定逾期一天罰五元，現在要改成前三天不罰。甲版把罰款的公式寫了三次，分別在櫃台的畫面、月報表與催還的通知信裡；乙版只寫一次，放在「罰款規則」這個類別，其他地方都來問它。' },
        { type: 'table', head: ['變更要求', '甲版要改的地方', '乙版要改的地方'], rows: [
          ['前三天不罰', '三份公式，漏一份就算錯', '罰款規則這一個類別'],
          ['通知改用簡訊', '寄信的類別，裡面還混著罰款的公式', '多寫一個寄簡訊的類別'],
          ['開放校外讀者', '每一串判斷身分的 if', '多寫一種讀者的規則'],
        ] },
        { type: 'p', text: '甲版最麻煩的不是多打幾次字，而是漏改。漏掉的那一份不會讓程式停下來，只會讓櫃台說逾期五天罰十元、月報表卻寫二十五元，等到讀者來抗議才有人發現。' },
        { type: 'p', text: '這一課的原則都在回答同一個問題：怎麼安排類別，讓常見的變更只動一個地方。它們不是用來打分數的；一個只用一次、之後不會再改的小程式，寫成一個函式就夠了。' },
        { type: 'callout', tone: 'note', title: '前面幾課教「怎麼寫」，這一課教「該不該」', text: 'PL02 教過類別、封裝、繼承與介面怎麼寫，SA08 教過怎麼把它們畫成類別圖。寫得出來、畫得出來之後，剩下的問題是要不要這樣安排：兩張類別圖都合乎 UML、程式也都能編譯，同一個變更要求，可能一張只動一個類別，另一張要動六個。' },
      ],
    },
    {
      id: 'sa11-cohesion', title: '內聚與耦合',
      blocks: [
        { type: 'p', text: '內聚力（cohesion）看一個類別的內部：裡面的資料和操作，是不是都為了同一件事。耦合度（coupling）看類別之間：一個類別要認得多少別的類別，認得多細。要追求的方向是高內聚、低耦合。下面的「逾期處理」剛好相反。' },
        { type: 'example', id: 'sa11-d-mixed' },
        { type: 'p', text: '怎麼看出它的內聚低？把每個操作用到的屬性列出來，再問誰會要求改它：' },
        { type: 'table', head: ['操作', '用到的屬性', '誰會要求改'], rows: [
          ['計算罰款', '每日罰款', '館長，調整罰款'],
          ['組成通知', '通知範本', '館員，修改文字'],
          ['寄出', '郵件主機', '資訊組，換郵件系統'],
        ] },
        { type: 'p', text: '三個操作用到三個互不相干的屬性，要求改它們的也是三群不同的人。把這個類別切成三塊，裡面沒有任何東西會被切斷，這就是內聚低的樣子。耦合的問題則在櫃台畫面：它只想知道要罰多少錢，卻得認得一個帶著郵件主機的類別，資訊組一換郵件系統，櫃台畫面也要跟著重新測試。拆開之後是這樣：' },
        { type: 'example', id: 'sa11-d-split' },
        { type: 'p', text: '現在每個類別都能用一句話說出自己的職責，櫃台畫面只認得罰款規則，郵件怎麼改都和它無關。注意線其實變多了：夜間催還原本只連到一個類別，現在連到三個。協調的工作總要有人做，線不會憑空消失；差別是每條線的後面，不再拖著用不到的東西。' },
        { type: 'p', text: '在類別圖上看耦合，從一個類別出去的線是它認得誰，進來的線是它一改誰可能受影響。在程式裡，則看它提到了別的類別的什麼，由緊到鬆大致有三種：' },
        { type: 'list', items: [
          '直接讀寫別的類別的欄位：對方改一個欄位的名稱，你就跟著壞。',
          '呼叫一個具體類別的操作：對方內部怎麼改都沒關係，但要換成別的類別時，你得改。',
          '只認得一個小小的介面：誰來實作都可以，你不用改。',
        ] },
        { type: 'callout', tone: 'warning', title: '耦合不可能是零，內聚也不是拆得越碎越好', text: '把所有東西塞進一個類別，耦合是零，內聚卻最差；把一個類別拆成二十個，每個都很單純，但做一件事要在二十個檔案之間跳來跳去。物件要合作，就一定要認得對方。高內聚、低耦合是改的時候往哪邊走的方向，不是一個要衝到滿分的數字。' },
      ],
    },
    {
      id: 'sa11-responsibility', title: '職責分配：這件事該由誰做',
      blocks: [
        { type: 'p', text: '安排類別時最常問的問題是：這個操作要放在哪裡？Craig Larman 把常用的答案整理成一組原則，稱為 GRASP（General Responsibility Assignment Software Patterns）。上一節的高內聚與低耦合也在裡面，另外兩個最常用的是：' },
        { type: 'table', head: ['原則', '回答的問題', '答案'], rows: [
          ['Information Expert（資訊專家）', '這件事該由誰做？', '擁有所需資料的類別'],
          ['Creator（建立者）', '新的物件該由誰建立？', '包含它、記錄它、密切使用它，或握有建立時所需資料的類別'],
        ] },
        { type: 'p', text: 'SA08 說過「操作放在擁有所需資料的類別」，那就是 Information Expert。例如要算一張借閱單的總罰款：每一本的到期日在明細裡，所以由明細算自己那一本；這張單子上有哪些明細，只有借閱單知道，所以由借閱單把它們加起來。每個類別只回答自己知道的事。多借一本書時要多一筆明細，借閱單包含明細，所以依 Creator 由借閱單建立。' },
        { type: 'example', id: 'sa11-d-responsibility' },
        { type: 'p', text: '資料在這裡、計算卻在別處，會發生什麼事？下面的程式裡，借閱紀錄記住到期日，櫃台與月報表各自把到期日拿出來算罰款，其中一份忘了書可能還沒到期。' },
        { type: 'example', id: 'sa11-c-expert' },
        { type: 'p', text: '到期日是第 20 天。第 17 天書還沒到期，月報表卻算出負十五元。把規則搬進借閱紀錄之後，要用的人只問「罰多少」，不再各算各的，也就不可能算得不一樣。' },
        { type: 'p', text: '兩個原則都有極限。借閱紀錄擁有自己所有的欄位，照 Information Expert 一路推下去，「把自己存進資料庫」也該是它的工作；但這樣每個業務類別都得認得資料庫，換一種資料庫就要改每一個類別，內聚和耦合都變差。這時讓內聚優先，存取資料庫交給另一個類別，例如「借閱儲存庫」。Creator 也一樣：建立一個物件如果要讀設定檔，或要從好幾種子類別裡挑一種，就另外找一個類別專門負責建立。' },
        { type: 'callout', tone: 'tip', title: '與其問資料，不如請它做', text: '如果程式一直在做「把對方的資料拿出來，算一算，再塞回去」，多半是操作放錯了類別。與其寫 `if (copy.getState() == ON_SHELF) copy.setState(ON_LOAN)`，不如寫 `copy.lend()`，由館藏自己檢查、自己修改。英文有一句口訣：Tell, don\'t ask。' },
      ],
    },
    {
      id: 'sa11-srp-ocp', title: 'SOLID：單一職責與開放封閉',
      blocks: [
        { type: 'p', text: 'SOLID 是五項物件導向設計原則的字首，由 Robert C. Martin 整理。五項從不同的角度講同一件事：讓一個變更停在一個地方。' },
        { type: 'table', head: ['原則', '一句話', '違反時的樣子'], rows: [
          ['S 單一職責（SRP）', '一個類別只有一個改變的理由', '不相干的人都來改同一個類別'],
          ['O 開放封閉（OCP）', '加功能靠新增，不靠修改', '每多一種，就多一個 if'],
          ['L 里氏替換（LSP）', '子類別守住父類別的承諾', '到處判斷是哪一種子類別'],
          ['I 介面隔離（ISP）', '不逼人相依於用不到的操作', '有些操作是空的，或只會丟出錯誤'],
          ['D 相依反轉（DIP）', '規則與細節都只認得抽象', '換一個工具，規則也要改'],
        ] },
        { type: 'p', text: '單一職責原則（Single Responsibility Principle）常被誤會成「一個類別只能有一個方法」。它說的是改變的理由：會來要求改這個類別的，應該只有一群人。前面的逾期處理，館長、館員與資訊組都會來改，所以它有三個職責，拆成三個類別正是修正的方法。反過來，罰款規則就算有「計算罰款」「計算寬限天數」「是否免罰」三個操作，也都只有館長會要求改，仍然是一個職責。' },
        { type: 'p', text: '開放封閉原則（Open–Closed Principle）說：對擴充開放，對修改封閉。多一種新的情況時，最好是新增程式，而不是回頭改已經測試過的程式。最常見的違反，是一長串判斷種類的 if。下面的程式用兩種寫法計算逾期五天的罰款：一串 if，以及把每種讀者的規則各寫成一個物件（Python 與 JavaScript 用函式）。' },
        { type: 'example', id: 'sa11-c-rules' },
        { type: 'p', text: '圖書館後來開放校外讀者（visitor）。規則物件的版本多寫一種規則、登記一行就好；if 的版本要有人記得回來改，這裡就忘了，罰款算成零元，而且程式不會報錯。實際的系統裡，同樣的一串 if 往往還散在報表、通知與畫面裡，每一處都可能漏掉。像這樣把會變的那一段做成可以替換的物件，稱為策略（strategy）。' },
        { type: 'callout', tone: 'warning', title: '「不用改舊程式」的另外一半', text: '總有一個地方要改：新的規則得在某處登記，上面的程式就是建立 `rules` 的那幾行。開放封閉是把修改集中到那裡，不是讓修改消失。也沒有一種設計能對所有變化開放：上面的設計很容易多一種讀者，但要改成「依書的價格罰款」，只收天數的 `fine(days)` 就不夠用，每一種規則都得改。所以要先問哪一種變化真的會來，再決定往哪個方向開放。' },
      ],
    },
    {
      id: 'sa11-lsp', title: '里氏替換：子類別要守住父類別的承諾',
      blocks: [
        { type: 'p', text: '里氏替換原則（Liskov Substitution Principle，以提出者 Barbara Liskov 命名）說：程式用到父類別的地方，換成它的任何一種子類別，都應該照樣正確。SA08 用「是一種」判斷能不能繼承，這裡再加一個條件：子類別要做得到父類別答應過的每一件事。' },
        { type: 'p', text: '圖書館的參考書只能在館內看，不能外借。「參考書是一種館藏」聽起來沒錯，於是畫成繼承，再把「借出」覆寫成丟出錯誤。' },
        { type: 'example', id: 'sa11-d-lsp-wrong' },
        { type: 'p', text: '這張圖合乎 UML 的每一條規定，程式也能編譯，問題到執行時才出現：借閱服務只認得館藏，館藏答應「在架上就借得出去」，碰到參考書卻出錯。常見的補救是在借閱服務加一句「如果是參考書就跳過」；接著預約、館際互借、自助借書都要加同樣的一句，之後再多一種不能外借的館藏，又要全部改一輪，開放封閉也跟著破了。' },
        { type: 'p', text: '父類別的承諾可以分成三種，子類別能不能改，規則各不相同：' },
        { type: 'table', head: ['承諾', '子類別可以', '子類別不可以'], rows: [
          ['前置條件：呼叫之前必須成立', '放寬，要求得更少', '加嚴，例如多要求「不能是參考書」'],
          ['後置條件：做完之後保證成立', '加強，保證得更多', '減弱，例如「做完不一定算借出」'],
          ['不變條件：一直都成立', '維持', '破壞，例如讓一本書同時借給兩個人'],
        ] },
        { type: 'p', text: '館藏的「借出」只要求書在架上，參考書卻連在架上都不能借，等於加嚴了前置條件，所以違反。修正的方法不是把錯誤藏起來，而是讓父類別只承諾大家都做得到的事：所有館藏都有條碼與架位，能外借的才有「借出」。借閱服務改成只認得可外借館藏，參考書根本傳不進去，C++ 與 Java 在編譯時就會擋下來。' },
        { type: 'example', id: 'sa11-d-lsp-right' },
        { type: 'p', text: '最有名的例子是正方形與矩形。矩形有 `setWidth` 與 `setHeight`，呼叫的人會假設「改寬不會動到高」。正方形繼承矩形，為了讓四邊一樣長，只好把兩個方法都覆寫成一次改兩邊：對它呼叫 `setWidth(10)` 再呼叫 `setHeight(5)`，面積是 25，不是 50。數學上正方形是一種矩形，但「寬和高可以分開改的矩形」就不是了。PL02 的正方形也繼承矩形，卻沒有問題，因為那裡的矩形沒有改寬高的方法，沒有這個承諾，就談不上違反。' },
        { type: 'callout', tone: 'note', title: '有沒有違反，要看父類別承諾了什麼', text: '同樣是參考書：如果館藏的說明寫的是「借出成功回傳 true，不能外借時回傳 false」，呼叫的人本來就要處理借不到的情況，參考書一律回傳 false 就沒有違反。承諾寫在註解、文件與測試裡；編譯器只檢查名稱、參數與型別，類別圖也看不出來。實用的檢查方法，是把父類別的測試拿子類別的物件再跑一遍。' },
      ],
    },
    {
      id: 'sa11-isp', title: '介面隔離：不要相依於用不到的操作',
      blocks: [
        { type: 'p', text: '介面隔離原則（Interface Segregation Principle）說：不要逼使用的人相依於它用不到的操作。圖書館把主機的功能全部放進一個介面「圖書館作業」，大廳的查詢機、自助借還機與館員工作站，都透過它使用主機。' },
        { type: 'example', id: 'sa11-d-isp-wrong' },
        { type: 'p', text: '程式可以執行，麻煩都在以後：' },
        { type: 'list', items: [
          '查詢機只需要查詢，卻看得到報廢：不小心在查詢機的程式裡呼叫「報廢」，編譯器不會有任何意見。',
          '報廢要多一個參數「核准人」時，三台機器都認得這個介面，都得檢查一遍自己有沒有受影響。',
          '想測試查詢機，得準備一個假的主機，連借出、歸還、報廢都要寫出來。',
          '想加一台只存了目錄副本的備援主機，它只會查詢，卻得替另外三個操作寫上「丟出錯誤」，這又違反了里氏替換。',
        ] },
        { type: 'p', text: '解法是依使用的人切開：會一起使用的操作，才放在同一個介面。' },
        { type: 'example', id: 'sa11-d-isp-right' },
        { type: 'p', text: '主機還是同一個類別，一次實作三個介面，改變的是每台機器看得到多少。館員工作站既要借還也要報廢，就相依於兩個介面。備援主機只要實作查詢服務，沒有任何操作需要假裝。' },
        { type: 'callout', tone: 'tip', title: '一起用的就留在一起', text: '借出與歸還總是同一批機器在用，留在同一個介面就好。切到每個介面只剩一個操作，使用的人反而要同時認得四、五個介面，讀起來更累。' },
      ],
    },
    {
      id: 'sa11-dip', title: '相依反轉：讓細節來配合規則',
      blocks: [
        { type: 'p', text: '借期幾天、能借幾本，是圖書館真正在乎的規則，稱為高階；怎麼寄信、連哪一台郵件主機，是達成規則的細節，稱為低階。直覺的寫法是高階直接使用低階：' },
        { type: 'example', id: 'sa11-d-dip-before' },
        { type: 'p', text: '這樣寫，規則就被細節綁住了：改用簡訊，要改借閱服務；只是想測試「借期是十四天」，也會真的寄出一封信。相依反轉原則（Dependency Inversion Principle）說：高階不該相依於低階，兩者都要相依於抽象；抽象不該相依於細節，細節要相依於抽象。做法是由借閱服務說出它需要什麼，寫成介面「通知管道」，再讓郵件寄送器去實作它。' },
        { type: 'example', id: 'sa11-d-dip-after' },
        { type: 'p', text: '反轉的是箭頭。原本箭頭從借閱服務指向郵件寄送器；現在是郵件寄送器的箭頭指向通知管道，規則不認得任何細節，反過來由細節配合規則訂的介面。執行的時候，仍然是借閱服務呼叫郵件寄送器，這一點沒有變，變的是誰認得誰。' },
        { type: 'p', text: '所以介面屬於高階的那一邊，要用規則的話來寫：「寄出(收件人, 內容)」可以，「連線(郵件主機)」就不行，否則換成簡訊時，介面又得跟著改。原則裡的「相依」也比 UML 的相依線廣，只要認得對方，畫成關聯、繼承或實作都算；下面的程式把通知管道存成欄位，嚴格來說該畫單向關聯，圖上一律畫相依，是為了看清楚方向。' },
        { type: 'example', id: 'sa11-c-dip' },
        { type: 'p', text: '`FakeNotifier` 是測試替身（test double）：它也實作了通知管道，但只把內容記下來。測試借期的規則不必寄信，也不必連網路。能不能輕鬆換上替身，是檢查耦合很實用的方法。' },
        { type: 'callout', tone: 'warning', title: '相依反轉不等於相依注入', text: '相依反轉是原則：認得抽象，不認得具體的類別。相依注入（dependency injection）是技巧：需要的物件由外面傳進來，不自己建立，程式裡的 `LoanService` 就是從建構子收到 `notifier`。兩者常一起出現，但不是同一件事。建構子的參數如果寫成 `MailSender`，就是有注入、沒有反轉：物件雖然從外面來，借閱服務認得的仍然是寄信的類別。反過來，請一個專門負責建立的類別給它一個通知管道，就是有反轉、沒有注入。' },
      ],
    },
    {
      id: 'sa11-refactor', title: '重構與取捨：一小步一小步改',
      blocks: [
        { type: 'p', text: '看出問題之後要怎麼改？重構（refactoring）是在不改變程式外部行為的前提下，改善內部的結構。它不是整個重寫，也不順便加功能或修錯誤：那些都會改變行為，混在一起做，測試一失敗就分不清是哪一步造成的。' },
        { type: 'list', ordered: true, items: [
          '先有測試：把程式現在的行為寫成測試，一般、邊界與錯誤的輸入都要有，全部通過才開始。',
          '一次只走一小步：抽出一個函式、搬一個操作，或改一個名稱。',
          '每走一步就跑一次測試；失敗就退回上一步，不要邊改邊猜。',
          '通過就存檔（例如 `git commit`），再走下一步。',
          '結構整理好了，才開始加新功能。',
        ] },
        { type: 'p', text: '測試保護的是行為，看不到設計：一個什麼都管的大類別，和五個分工清楚的類別，測試結果可以完全一樣。所以重構之後除了跑測試，還要拿下面的清單對照自己的程式，本課的程式練習也用這一份：' },
        { type: 'list', items: [
          '每個類別的職責說得出一句話，句子裡沒有「以及」「順便」。',
          '高階的類別裡找不到具體類別的名稱，也找不到細節的字，例如檔案格式、某一種讀者。',
          '假裝多一種規則，把要動的地方寫下來：最好只有「新增一種規則」與「登記一行」。',
          '實作介面的類別，介面的每個操作都真的做得到，沒有空的，也沒有只會丟出錯誤的。',
          '規則可以單獨測試：不必準備輸入、也不必看畫面，呼叫它就知道結果。',
        ] },
        { type: 'p', text: '什麼時候不要抽象？介面也有代價：多一個檔案，讀程式時要多跳一層才看得到真正做事的地方，改一個操作要同時改介面與實作。只有一種做法、看不出會有第二種、直接測試也很容易的時候，多一個介面什麼也換不到。' },
        { type: 'table', head: ['情況', '建議'], rows: [
          ['已經有兩種以上的做法', '抽出介面'],
          ['需求寫明以後會增加', '抽出介面'],
          ['外部的東西：郵件、付款、時間、亂數', '抽出介面，測試時才換得掉'],
          ['只有一種，也沒有人要求第二種', '直接寫，真的需要時再重構'],
        ] },
        { type: 'callout', tone: 'tip', title: 'YAGNI 與三次原則', text: 'YAGNI（You aren\'t gonna need it，你不會用到它）提醒不要替想像中的需求寫程式。三次原則是常用的經驗法則：第一次直接寫，第二次重複時先忍著，第三次出現再抽出來。太早抽象，往往會猜錯會變的是哪裡；只要有測試保護，晚一點再重構通常不貴。' },
      ],
    },
    {
      id: 'sa11-rules', title: 'UML 的規定、本課的規則與設計原則',
      blocks: [
        { type: 'p', text: '本課的類別圖沿用 SA08 的子集。網站的每一條檢查，標成「UML 的規定」的在任何地方都成立，標成「本課的規則」的是本站為了教學與自動檢查加上的限制。這一課的練習還多了第三種，設計原則，寫在「需求」裡檢查。差別要分清楚：違反 UML 的規定，圖就畫錯了；違反設計原則，圖仍然合法，只是以後不好改。本課所有的範例圖都合乎 UML，包括設計得不好的那幾張。' },
        { type: 'table', head: ['檢查的項目', '屬於', '說明'], rows: [
          ['關係連接的元素種類合乎記法', 'UML 的規定', '每種關係能連的元素不同'],
          ['類別到介面用實作，繼承不形成循環', 'UML 的規定', '介面不能反過來實作類別'],
          ['每個元素只畫一次', 'UML 的規定', '同一張圖裡，同名就是同一個類別'],
          ['同一種關係在兩個元素之間只畫一次', '本課的規則', 'UML 沒有禁止重複畫'],
          ['使用的一方一律畫相依', '本課的規則', '存成欄位時，UML 可以畫單向關聯'],
          ['介面的操作，實作的類別不重複畫', '本課的規則', 'UML 允許畫出來，練習要求不畫'],
          ['操作放在擁有資料的類別', '設計原則', 'UML 不管操作放在哪裡'],
          ['高階類別不連到具體的類別', '設計原則', 'UML 允許任何類別相依於任何類別'],
          ['介面只留使用者用得到的操作', '設計原則', 'UML 不限制介面有幾個操作'],
        ] },
        { type: 'p', text: '網站檢查得到的，是圖上有沒有某個元素、某條線、方向對不對，而且題目都寫明了依據。真正做設計時，要下的判斷比這多得多，有些有工具可以靠，有些只能靠人：' },
        { type: 'table', head: ['判斷', '靠什麼'], rows: [
          ['行為有沒有改變', '測試，但只看得到測試涵蓋的部分'],
          ['誰認得誰、方向對不對', '類別圖或程式碼，一看就知道'],
          ['子類別有沒有守住承諾', '測試抓得到一部分，其餘要讀程式與文件'],
          ['內聚夠不夠高、現在要不要抽象、名稱好不好', '人的判斷，可以有不同的意見'],
        ] },
        { type: 'callout', tone: 'warning', title: '原則是取捨，不是計分', text: '幾項原則有時互相拉扯：拆得越細，每個類別越單純，要認得的類別卻越多。沒有「符合四項，所以八十分」這種算法。討論設計時，只說「這裡違反了相依反轉」還不夠，要接著說「所以換成簡訊時，得改這三個檔案」；說不出會痛在哪裡，通常就還不必改。' },
      ],
    },
  ],
  examples: [
    {
      id: 'sa11-c-expert', title: '同一條規則寫了好幾次', description: '到期日在借閱紀錄（Loan）裡。櫃台與月報表各自把它拿出來算罰款，月報表忘了書可能還沒到期；由借閱紀錄自己算，就只有一種答案。',
      output: 'day 24: counter 20, report 20, loan 20\nday 17: counter 0, report -15, loan 0',
      code: {
        'C++': code`#include <algorithm>
#include <iostream>

class Loan {
public:
    explicit Loan(int dueDay) : dueDay_(dueDay) {}
    int dueDay() const { return dueDay_; }
    // 之後：到期日在這裡，罰款也由這裡算
    int fine(int today) const { return std::max(0, today - dueDay_) * 5; }

private:
    int dueDay_;
};

// 之前：櫃台與月報表把到期日拿出去，各算各的
int counterFine(const Loan& loan, int today) {
    if (today <= loan.dueDay()) return 0;
    return (today - loan.dueDay()) * 5;
}

int reportFine(const Loan& loan, int today) {
    return (today - loan.dueDay()) * 5;  // 忘了還沒到期的情況
}

int main() {
    Loan loan(20);
    for (int today : {24, 17}) {
        std::cout << "day " << today << ": counter " << counterFine(loan, today)
                  << ", report " << reportFine(loan, today)
                  << ", loan " << loan.fine(today) << "\n";
    }
    return 0;
}`,
        Java: code`class Loan {
    private final int dueDay;

    Loan(int dueDay) { this.dueDay = dueDay; }
    int getDueDay() { return dueDay; }
    // 之後：到期日在這裡，罰款也由這裡算
    int fine(int today) { return Math.max(0, today - dueDay) * 5; }
}

public class Main {
    // 之前：櫃台與月報表把到期日拿出去，各算各的
    static int counterFine(Loan loan, int today) {
        if (today <= loan.getDueDay()) return 0;
        return (today - loan.getDueDay()) * 5;
    }

    static int reportFine(Loan loan, int today) {
        return (today - loan.getDueDay()) * 5;  // 忘了還沒到期的情況
    }

    public static void main(String[] args) {
        Loan loan = new Loan(20);
        for (int today : new int[]{24, 17}) {
            System.out.println("day " + today + ": counter " + counterFine(loan, today)
                + ", report " + reportFine(loan, today)
                + ", loan " + loan.fine(today));
        }
    }
}`,
        Python: code`class Loan:
    def __init__(self, due_day):
        self.due_day = due_day

    def fine(self, today):  # 之後：到期日在這裡，罰款也由這裡算
        return max(0, today - self.due_day) * 5


# 之前：櫃台與月報表把到期日拿出去，各算各的
def counter_fine(loan, today):
    if today <= loan.due_day:
        return 0
    return (today - loan.due_day) * 5


def report_fine(loan, today):
    return (today - loan.due_day) * 5  # 忘了還沒到期的情況


loan = Loan(20)
for today in (24, 17):
    print(f"day {today}: counter {counter_fine(loan, today)}, "
          f"report {report_fine(loan, today)}, loan {loan.fine(today)}")`,
        JavaScript: code`class Loan {
  #dueDay;
  constructor(dueDay) { this.#dueDay = dueDay; }
  get dueDay() { return this.#dueDay; }
  // 之後：到期日在這裡，罰款也由這裡算
  fine(today) { return Math.max(0, today - this.#dueDay) * 5; }
}

// 之前：櫃台與月報表把到期日拿出去，各算各的
function counterFine(loan, today) {
  if (today <= loan.dueDay) return 0;
  return (today - loan.dueDay) * 5;
}

function reportFine(loan, today) {
  return (today - loan.dueDay) * 5;  // 忘了還沒到期的情況
}

const loan = new Loan(20);
for (const today of [24, 17]) {
  console.log("day " + today + ": counter " + counterFine(loan, today)
    + ", report " + reportFine(loan, today)
    + ", loan " + loan.fine(today));
}`,
      },
    },
    {
      id: 'sa11-c-rules', title: '一串 if，或一種讀者一個規則', description: '逾期五天的罰款：教職員（staff）前三天不罰、學生（student）一天五元，後來又多了校外讀者（visitor）一天十元。規則物件只多一種規則與登記的一行；那串 if 忘了改。',
      output: 'staff pays 10 (if chain: 10)\nstudent pays 25 (if chain: 25)\nvisitor pays 50 (if chain: 0)',
      code: {
        'C++': code`#include <algorithm>
#include <iostream>
#include <map>
#include <memory>
#include <string>

class FineRule {  // 介面：逾期幾天，要罰多少
public:
    virtual ~FineRule() = default;
    virtual int fine(int days) const = 0;
};
class StaffRule : public FineRule {  // 前三天不罰
public:
    int fine(int days) const override { return std::max(0, days - 3) * 5; }
};
class StudentRule : public FineRule {
public:
    int fine(int days) const override { return days * 5; }
};
class VisitorRule : public FineRule {  // 後來才有的規則：多寫一個類別
public:
    int fine(int days) const override { return days * 10; }
};

// 之前：每多一種讀者都要回來改，這裡忘了 visitor
int fineByIf(const std::string& kind, int days) {
    if (kind == "staff") return std::max(0, days - 3) * 5;
    if (kind == "student") return days * 5;
    return 0;
}

int main() {
    std::map<std::string, std::unique_ptr<FineRule>> rules;
    rules["staff"] = std::make_unique<StaffRule>();
    rules["student"] = std::make_unique<StudentRule>();
    rules["visitor"] = std::make_unique<VisitorRule>();  // 登記一行
    for (const auto& [kind, rule] : rules) {  // 不知道有哪些規則，所以不用改
        std::cout << kind << " pays " << rule->fine(5)
                  << " (if chain: " << fineByIf(kind, 5) << ")\n";
    }
    return 0;
}`,
        Java: code`import java.util.Map;
import java.util.TreeMap;

interface FineRule {  // 介面：逾期幾天，要罰多少
    int fine(int days);
}

class StaffRule implements FineRule {  // 前三天不罰
    @Override public int fine(int days) { return Math.max(0, days - 3) * 5; }
}

class StudentRule implements FineRule {
    @Override public int fine(int days) { return days * 5; }
}

class VisitorRule implements FineRule {  // 後來才有的規則：多寫一個類別
    @Override public int fine(int days) { return days * 10; }
}

public class Main {
    // 之前：每多一種讀者都要回來改，這裡忘了 visitor
    static int fineByIf(String kind, int days) {
        if (kind.equals("staff")) return Math.max(0, days - 3) * 5;
        if (kind.equals("student")) return days * 5;
        return 0;
    }

    public static void main(String[] args) {
        Map<String, FineRule> rules = new TreeMap<>();
        rules.put("staff", new StaffRule());
        rules.put("student", new StudentRule());
        rules.put("visitor", new VisitorRule());  // 登記一行
        rules.forEach((kind, rule) ->  // 不知道有哪些規則，所以不用改
            System.out.println(kind + " pays " + rule.fine(5)
                + " (if chain: " + fineByIf(kind, 5) + ")"));
    }
}`,
        Python: code`# 一種讀者一個規則。只有一個操作，Python 用函式就夠了
def staff_rule(days):  # 前三天不罰
    return max(0, days - 3) * 5


def student_rule(days):
    return days * 5


def visitor_rule(days):  # 後來才有的規則：多寫一個函式
    return days * 10


# 之前：每多一種讀者都要回來改，這裡忘了 visitor
def fine_by_if(kind, days):
    if kind == "staff":
        return max(0, days - 3) * 5
    if kind == "student":
        return days * 5
    return 0


rules = {
    "staff": staff_rule,
    "student": student_rule,
    "visitor": visitor_rule,  # 登記一行
}
for kind, rule in rules.items():  # 不知道有哪些規則，所以不用改
    print(f"{kind} pays {rule(5)} (if chain: {fine_by_if(kind, 5)})")`,
        JavaScript: code`// 一種讀者一個規則。只有一個操作，JavaScript 用函式就夠了
const staffRule = days => Math.max(0, days - 3) * 5;  // 前三天不罰
const studentRule = days => days * 5;
const visitorRule = days => days * 10;  // 後來才有的規則：多寫一個函式

// 之前：每多一種讀者都要回來改，這裡忘了 visitor
function fineByIf(kind, days) {
  if (kind === "staff") return Math.max(0, days - 3) * 5;
  if (kind === "student") return days * 5;
  return 0;
}

const rules = new Map([
  ["staff", staffRule],
  ["student", studentRule],
  ["visitor", visitorRule],  // 登記一行
]);
for (const [kind, rule] of rules) {  // 不知道有哪些規則，所以不用改
  console.log(kind + " pays " + rule(5) + " (if chain: " + fineByIf(kind, 5) + ")");
}`,
      },
    },
    {
      id: 'sa11-c-dip', title: '換上測試替身', description: '借閱服務（LoanService）只認得介面 Notifier。正式執行時傳進會寄信的 MailSender（這裡用印出來代替），測試時傳進只會記下來的 FakeNotifier。',
      output: 'mail to amy: B1 is due on day 17\ntest passed: 1 message recorded',
      code: {
        'C++': code`#include <iostream>
#include <string>
#include <vector>

class Notifier {  // 介面：借書的規則需要什麼，就規定什麼
public:
    virtual ~Notifier() = default;
    virtual void send(const std::string& to, const std::string& text) = 0;
};

class LoanService {  // 高階：只認得介面，不知道通知怎麼送
public:
    explicit LoanService(Notifier& notifier) : notifier_(notifier) {}  // 由外面傳進來
    void lend(const std::string& reader, const std::string& barcode, int today) {
        notifier_.send(reader, barcode + " is due on day " + std::to_string(today + 14));
    }
private:
    Notifier& notifier_;
};

class MailSender : public Notifier {  // 低階：寄信的細節
public:
    void send(const std::string& to, const std::string& text) override {
        std::cout << "mail to " << to << ": " << text << "\n";
    }
};

class FakeNotifier : public Notifier {  // 測試替身：不寄信，只記下來
public:
    std::vector<std::string> sent;
    void send(const std::string& to, const std::string& text) override {
        sent.push_back(to + ": " + text);
    }
};

int main() {
    MailSender mail;
    LoanService(mail).lend("amy", "B1", 3);

    FakeNotifier fake;  // 換上替身，LoanService 一行都沒改
    LoanService(fake).lend("lin", "B2", 10);
    const bool ok = fake.sent == std::vector<std::string>{"lin: B2 is due on day 24"};
    std::cout << "test " << (ok ? "passed" : "FAILED") << ": " << fake.sent.size() << " message recorded\n";
    return 0;
}`,
        Java: code`import java.util.ArrayList;
import java.util.List;

interface Notifier {  // 介面：借書的規則需要什麼，就規定什麼
    void send(String to, String text);
}

class LoanService {  // 高階：只認得介面，不知道通知怎麼送
    private final Notifier notifier;

    LoanService(Notifier notifier) { this.notifier = notifier; }  // 由外面傳進來
    void lend(String reader, String barcode, int today) {
        notifier.send(reader, barcode + " is due on day " + (today + 14));
    }
}

class MailSender implements Notifier {  // 低階：寄信的細節
    @Override public void send(String to, String text) {
        System.out.println("mail to " + to + ": " + text);
    }
}

class FakeNotifier implements Notifier {  // 測試替身：不寄信，只記下來
    final List<String> sent = new ArrayList<>();

    @Override public void send(String to, String text) { sent.add(to + ": " + text); }
}

public class Main {
    public static void main(String[] args) {
        new LoanService(new MailSender()).lend("amy", "B1", 3);

        FakeNotifier fake = new FakeNotifier();  // 換上替身，LoanService 一行都沒改
        new LoanService(fake).lend("lin", "B2", 10);
        boolean ok = fake.sent.equals(List.of("lin: B2 is due on day 24"));
        System.out.println("test " + (ok ? "passed" : "FAILED") + ": " + fake.sent.size() + " message recorded");
    }
}`,
        Python: code`from abc import ABC, abstractmethod


class Notifier(ABC):  # 介面：借書的規則需要什麼，就規定什麼
    @abstractmethod
    def send(self, to, text):
        ...


class LoanService:  # 高階：只認得介面，不知道通知怎麼送
    def __init__(self, notifier):  # 由外面傳進來
        self._notifier = notifier

    def lend(self, reader, barcode, today):
        self._notifier.send(reader, f"{barcode} is due on day {today + 14}")


class MailSender(Notifier):  # 低階：寄信的細節
    def send(self, to, text):
        print(f"mail to {to}: {text}")


class FakeNotifier(Notifier):  # 測試替身：不寄信，只記下來
    def __init__(self):
        self.sent = []

    def send(self, to, text):
        self.sent.append(f"{to}: {text}")


LoanService(MailSender()).lend("amy", "B1", 3)

fake = FakeNotifier()  # 換上替身，LoanService 一行都沒改
LoanService(fake).lend("lin", "B2", 10)
ok = fake.sent == ["lin: B2 is due on day 24"]
print(f"test {'passed' if ok else 'FAILED'}: {len(fake.sent)} message recorded")`,
        JavaScript: code`// JavaScript 沒有介面：約定「有 send(to, text) 的物件」就能當通知管道
class LoanService {  // 高階：只認得這個約定，不知道通知怎麼送
  #notifier;
  constructor(notifier) { this.#notifier = notifier; }  // 由外面傳進來
  lend(reader, barcode, today) {
    this.#notifier.send(reader, barcode + " is due on day " + (today + 14));
  }
}

class MailSender {  // 低階：寄信的細節
  send(to, text) { console.log("mail to " + to + ": " + text); }
}

class FakeNotifier {  // 測試替身：不寄信，只記下來
  sent = [];
  send(to, text) { this.sent.push(to + ": " + text); }
}

new LoanService(new MailSender()).lend("amy", "B1", 3);

const fake = new FakeNotifier();  // 換上替身，LoanService 一行都沒改
new LoanService(fake).lend("lin", "B2", 10);
const ok = fake.sent.length === 1 && fake.sent[0] === "lin: B2 is due on day 24";
console.log("test " + (ok ? "passed" : "FAILED") + ": " + fake.sent.length + " message recorded");`,
      },
    },
  ],
  quiz: [
    {
      id: 'sa11-q-lines', prompt: '類別圖上，「借閱服務」連到六個類別，「書目」只連到一個。只看線的數量，下列哪一個結論站得住腳？',
      options: ['借閱服務一定違反單一職責，應該把它拆成六個類別', '書目的內聚比借閱服務高，所以書目設計得比較好', '借閱服務比較可能受那六個類別影響，但不代表該拆', '六條線都應該改成連到介面，讓借閱服務的耦合降到零'],
      answer: 2, explanation: '線的數量說的是耦合：認得越多類別，越可能被別人的改變影響。但借閱服務本來就負責協調，連到好幾個類別很正常，要看每條線是不是它真的需要的。內聚看的是類別內部的東西相不相關，從線的數量看不出來；連到介面也是耦合，不會變成零。',
    },
    {
      id: 'sa11-q-srp', prompt: '下列哪一個類別最明顯違反單一職責原則？',
      options: ['「罰款規則」有計算罰款、計算寬限天數、判斷是否免罰三個操作，都依館長的規定', '「逾期通知」有館長規定的罰款公式，也有資訊組管理的郵件主機設定', '「書目」有書名、作者、ISBN 等八個屬性，都由編目館員維護', '「借閱服務」借書時，依序請讀者、館藏與借閱紀錄各做一件事'],
      answer: 1, explanation: '單一職責看的是「誰會要求它改」。逾期通知有兩群人會來改：館長調整罰款、資訊組換郵件主機，改一邊就可能弄壞另一邊。操作有三個、屬性有八個都沒關係，只要改變的理由只有一個；借閱服務只負責協調步驟，事情交給別人做，也是一個職責。',
    },
    {
      id: 'sa11-q-expert', prompt: '借閱紀錄記住了一次借閱的所有欄位。同事說：「依 Information Expert，把紀錄寫進資料庫的程式也該放在借閱紀錄裡。」怎麼回答最恰當？',
      options: ['同意，資料在哪個類別，所有用到它的操作就都放在那個類別', '同意，這樣可以少寫一個類別，整個系統的耦合也比較低', '不同意，Information Expert 只能用在會回傳數字的計算上', '不同意，借閱的規則會和資料庫綁在一起，應該交給另一個類別'],
      answer: 3, explanation: 'Information Expert 的答案會讓內聚變差時，以內聚優先。借閱紀錄一旦認得資料庫，換資料庫就要改它，測試「有沒有逾期」也得先準備資料庫。類別變少不代表耦合變低，反而多認得了一個資料庫；這個原則也不限於計算數字，問題不在這裡。',
    },
    {
      id: 'sa11-q-creator', prompt: '一張借閱單（`slip`）由明細（`LoanItem`）組成，最多十筆。下面是櫃台畫面的程式，自助借書機也有一段幾乎一樣的。最該怎麼改？',
      code: { language: 'Java', text: code`LoanItem item = new LoanItem(slip.getNumber(), barcode);
if (slip.getItems().size() < 10) {
    slip.getItems().add(item);
}` },
      options: ['在借閱單加上 `addItem(barcode)`，由它建立明細並檢查上限', '替 `LoanItem` 抽出一個介面，讓兩個畫面都只認得介面', '把借閱單的 `getItems()` 改成公開的欄位，少呼叫一次方法', '在兩個畫面裡，各把這幾行抽成一個私有的函式並加上註解'],
      answer: 0, explanation: '借閱單包含明細，依 Creator 由它建立；有幾筆明細也只有它知道，依 Information Expert 由它檢查上限。這樣規則只寫一次，兩個畫面都只要呼叫 `addItem`。抽成私有函式只是搬個位置，規則還是有兩份；`LoanItem` 沒有要換成別的做法，介面幫不上忙；公開欄位會讓更多程式繞過檢查。',
    },
    {
      id: 'sa11-q-ocp', prompt: '本課的程式把每種讀者的罰款規則登記在 `rules` 裡，再用迴圈一種一種印出來。現在要多一種讀者「志工」，逾期一天罰兩元。最少要動哪些地方？',
      options: ['什麼舊程式都不用動，多寫一種規則就會自動生效', '修改印出罰款的迴圈，加上一個「是不是志工」的 if', '多寫一種規則，再到建立 `rules` 的地方登記一行', '修改既有的每一種規則，讓它們遇到志工時改成罰兩元'],
      answer: 2, explanation: '開放封閉讓迴圈與既有的規則都不用改，但新的規則總要登記在某個地方，程式才找得到它，所以「什麼都不用動」說得太滿。在迴圈裡判斷身分，就又變回一串 if；既有的規則各管各的讀者，和志工無關。',
    },
    {
      id: 'sa11-q-lsp', prompt: '借閱上限的類別與它的子類別如下，程式編譯得過。哪一個說法正確？',
      code: { language: 'Java', text: code`class LoanLimit {
    // 約定：回傳還可以借幾本，不會是負數
    int remaining(int borrowed) { return Math.max(0, 10 - borrowed); }
}

class StaffLimit extends LoanLimit {
    // 教職員可以借 30 本；借超過時回傳 -1
    @Override int remaining(int borrowed) {
        return borrowed > 30 ? -1 : 30 - borrowed;
    }
}` },
      options: ['沒有問題：名稱、參數與回傳的型別都和父類別相同，編譯器檢查過了', '違反里氏替換：父類別答應不回傳負數，子類別卻會，呼叫的程式可能出錯', '違反里氏替換：父類別最多十本、子類別最多三十本，兩者的結果不同', '違反開放封閉：應該直接在 `LoanLimit` 裡加一個 if，判斷是不是教職員'],
      answer: 1, explanation: '「不會是負數」是父類別的後置條件，子類別回傳 -1 就是減弱了它，相信這個約定的程式（例如拿它當迴圈次數，或顯示「還可以借 -1 本」）會出錯。結果不同並不違反：子類別本來就是為了有不同的行為，只要在約定之內。編譯器只檢查型別，看不到註解裡的約定；在父類別加 if 才是違反開放封閉的做法。',
    },
    {
      id: 'sa11-q-isp', prompt: '介面「館員工具」規定借出、歸還、盤點、列印報表四個操作。自助借書機實作它，但做不到盤點與列印報表，所以把這兩個寫成什麼都不做。最恰當的改法是什麼？',
      options: ['把介面依使用的人拆開，自助借書機只實作借出與歸還的那一個', '維持現狀，什麼都不做總比執行到一半丟出錯誤來得安全', '改成丟出「不支援」的錯誤，讓呼叫的人馬上知道呼叫錯了', '讓自助借書機改為繼承館員工作站，沿用它的盤點與列印報表'],
      answer: 0, explanation: '做不到的操作，根本不該出現在自助借書機實作的介面裡，拆開之後就不必假裝。什麼都不做最危險：呼叫的人以為盤點完成了。丟出錯誤比較早發現，但仍然是答應了做不到的事，也違反里氏替換。自助借書機不是一種館員工作站，為了重用而繼承，會多出更多不該有的操作。',
    },
    {
      id: 'sa11-q-dip', prompt: '`MailSender` 是一個真的會寄信的類別。關於下面的程式，哪一個說法正確？',
      code: { language: 'Java', text: code`class LoanService {
    private final MailSender mail;

    LoanService(MailSender mail) { this.mail = mail; }

    void lend(String reader) { mail.send(reader, "due in 14 days"); }
}` },
      options: ['符合相依反轉，因為寄信的物件由外面傳進來，不是自己建立的', '符合相依反轉，因為高階的 `LoanService` 呼叫低階的 `MailSender`', '沒有相依注入，因為 `mail` 的型別是類別而不是介面', '有相依注入，沒有相依反轉，因為它認得的仍然是具體的類別'],
      answer: 3, explanation: '物件從建構子傳進來，這是相依注入；但型別寫的是具體的 `MailSender`，改用簡訊時還是要改 `LoanService`，所以沒有相依反轉。要反轉，得讓它認得一個介面，再由 `MailSender` 實作。注入說的是物件從哪裡來，和型別是不是介面無關；高階直接呼叫具體的低階，正是反轉之前的樣子。',
    },
    {
      id: 'sa11-q-yagni', prompt: '「計算逾期天數」是一個函式：收到期日與今天，回傳天數。全系統只有這一種算法，沒有人要求第二種，測試時直接呼叫就好。同事建議加上介面「天數計算器」與它唯一的實作。你怎麼看？',
      options: ['加。只要認得介面就符合相依反轉，設計一定比較好', '先不加。多一層要讀、要維護，卻沒有換到任何好處', '加。現在不加，等第二種算法出現時就來不及改了', '不加。其他的介面也該一起刪掉，程式越短越好維護'],
      answer: 1, explanation: '介面的好處是換得掉、測得到，這裡沒有別的做法可以換，測試也不需要替身，多一層就只剩代價。以後真的有第二種算法，有測試保護，再抽出介面並不難。也不必走到另一個極端：寄信這種外部的東西，介面仍然很有用。',
    },
    {
      id: 'sa11-q-refactor', prompt: '工程師把一個八百行的類別拆成六個。拆之前，所有的測試都通過；拆之後，同一組測試也全部通過。這能說明什麼？',
      options: ['新的設計內聚比較高、耦合比較低，重構成功了', '程式裡沒有任何錯誤，可以放心上線', '在測試涵蓋的範圍裡，程式的行為沒有改變', '拆的時候沒有搬動任何操作，只改了名稱'],
      answer: 2, explanation: '測試比對的是輸入與輸出，所以只能說明「測到的行為沒有變」，這正是重構需要的保證。六個類別分得好不好，測試看不出來，要看職責與相依；沒測到的情況可能還有錯誤；搬動操作也不會讓測試失敗，只要行為一樣。',
    },
  ],
  exercises: [
    {
      id: 'sa11-e-cafeteria', title: '重構學生餐廳的結帳程式',
      statement: '起始程式碼是學生餐廳的結帳程式，四種語言都能執行，也通過下面所有的測資。規則是：小計等於單價乘以數量；student 打九折，不足一元的部分捨去；staff 的小計滿 100 元減 20 元；guest 付原價。身分不是這三種就拒絕，原因是 `unknown type`；身分正確，但單價或數量小於 1，也拒絕，原因是 `invalid amount`。被拒絕的訂單不計入總額。問題是讀輸入、判斷身分、計價與輸出全部擠在一起，混在一串 if 之中。請在不改變任何輸出的前提下重構它，做到四件事：（一）每一種身分的計價規則各自獨立，寫成一個類別（Python 與 JavaScript 也可以寫成函式）；（二）text 與 csv 兩種輸出各寫成一個類別，實作同一個介面；（三）結帳的流程只認得介面，裡面找不到 student、csv 這些字，也不直接印出任何東西；（四）讀輸入、挑選要用哪些具體的類別，集中在程式的進入點。注意：測資只能證明行為沒有改變。起始程式碼一行都不改就會全部通過，所以通過測資不代表重構完成了，設計有沒有變好，測資看不出來。做完請對照〈重構與取捨〉那一節的清單，再試著多一種身分「alumni，打八折」，數一數要動幾個地方。',
      inputFormat: '第一行是輸出的格式（`text` 或 `csv`）與訂單數 n；接著 n 行，每行是 `編號 身分 單價 數量`。',
      outputFormat: '格式是 `text` 時：成功的訂單輸出 `編號 pays 金額`，被拒絕的輸出 `編號 rejected: 原因`，最後一行輸出 `total 總額`。格式是 `csv` 時：成功的訂單輸出 `編號,ok,金額`，被拒絕的輸出 `編號,原因,0`，最後一行輸出 `total,ok,總額`。',
      constraints: ['1 ≤ n ≤ 1000', '單價與數量是 −1000 到 1000 的整數', '編號與身分是 1–10 個英文字母或數字，格式只會是 text 或 csv'],
      samples: [
        { kind: 'normal', input: 'text 3\nA1 student 85 1\nA2 staff 60 2\nA3 teacher 50 1', output: 'A1 pays 76\nA2 pays 100\nA3 rejected: unknown type\ntotal 176', note: 'A1 打九折是 76.5 元，捨去成 76；A2 小計 120 元，減 20 元；A3 的身分不認得，不計入總額' },
        { kind: 'normal', input: 'csv 2\nB1 guest 70 2\nB2 guest 0 1', output: 'B1,ok,140\nB2,invalid amount,0\ntotal,ok,140', note: 'csv 格式；B2 的單價小於 1' },
      ],
      tests: [
        { kind: 'normal', input: 'text 3\nA1 student 85 1\nA2 staff 60 2\nA3 teacher 50 1', output: 'A1 pays 76\nA2 pays 100\nA3 rejected: unknown type\ntotal 176', note: '範例一' },
        { kind: 'normal', input: 'csv 2\nB1 guest 70 2\nB2 guest 0 1', output: 'B1,ok,140\nB2,invalid amount,0\ntotal,ok,140', note: '範例二' },
        { kind: 'edge', input: 'text 2\nC1 staff 100 1\nC2 staff 33 3', output: 'C1 pays 80\nC2 pays 99\ntotal 179', note: '剛好滿 100 元要減，99 元不減' },
        { kind: 'edge', input: 'csv 2\nD1 student 1 1\nD2 student 1000 1000', output: 'D1,ok,0\nD2,ok,900000\ntotal,ok,900000', note: '0.9 元捨去成 0 元，仍然是成功的訂單；單價與數量的上限' },
        { kind: 'error', input: 'text 3\nE1 student 40 -1\nE2 staff -50 -4\nE3 guest 30 1', output: 'E1 rejected: invalid amount\nE2 rejected: invalid amount\nE3 pays 30\ntotal 30', note: '兩個負數相乘是正的，仍然要拒絕；被拒絕之後繼續處理下一筆' },
        { kind: 'error', input: 'csv 2\nF1 vip 0 0\nF2 Student 90 1', output: 'F1,unknown type,0\nF2,unknown type,0\ntotal,ok,0', note: '兩種原因都成立時，先檢查身分；大寫的 Student 不是 student；沒有成功的訂單時，總額是 0' },
      ],
      hints: [
        '一次只走一小步。先把計價抽成一個函式，只收身分與小計、回傳金額，跑一次測資；通過了，再把每一種身分拆開。',
        '兩種格式都要輸出三種東西：成功的一筆、被拒絕的一筆、總額。這三件事就是輸出介面的三個操作。',
        '用一張對照表（map）從身分找到計價規則。找不到就是 `unknown type`，不必再寫一串比較。',
        '結帳的流程從建構子收下對照表與負責輸出的物件；這些物件由進入點建立好，再傳進去。',
      ],
      starter: {
        'C++': code`#include <iostream>
#include <string>

// 能執行，也都算對，但每一件事都擠在一起
int main() {
    std::string format;
    int n, total = 0;
    std::cin >> format >> n;
    for (int i = 0; i < n; ++i) {
        std::string id, type;
        int price, count;
        std::cin >> id >> type >> price >> count;
        if (type != "student" && type != "staff" && type != "guest") {
            if (format == "csv") std::cout << id << ",unknown type,0\n";
            else std::cout << id << " rejected: unknown type\n";
        } else if (price < 1 || count < 1) {
            if (format == "csv") std::cout << id << ",invalid amount,0\n";
            else std::cout << id << " rejected: invalid amount\n";
        } else {
            int amount = price * count;
            if (type == "student") amount = amount * 9 / 10;
            else if (type == "staff" && amount >= 100) amount -= 20;
            total += amount;
            if (format == "csv") std::cout << id << ",ok," << amount << "\n";
            else std::cout << id << " pays " << amount << "\n";
        }
    }
    if (format == "csv") std::cout << "total,ok," << total << "\n";
    else std::cout << "total " << total << "\n";
    return 0;
}`,
        Java: code`import java.util.Scanner;

public class Main {
    // 能執行，也都算對，但每一件事都擠在一起
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String format = sc.next();
        int n = sc.nextInt(), total = 0;
        for (int i = 0; i < n; i++) {
            String id = sc.next(), type = sc.next();
            int price = sc.nextInt(), count = sc.nextInt();
            if (!type.equals("student") && !type.equals("staff") && !type.equals("guest")) {
                if (format.equals("csv")) System.out.println(id + ",unknown type,0");
                else System.out.println(id + " rejected: unknown type");
            } else if (price < 1 || count < 1) {
                if (format.equals("csv")) System.out.println(id + ",invalid amount,0");
                else System.out.println(id + " rejected: invalid amount");
            } else {
                int amount = price * count;
                if (type.equals("student")) amount = amount * 9 / 10;
                else if (type.equals("staff") && amount >= 100) amount -= 20;
                total += amount;
                if (format.equals("csv")) System.out.println(id + ",ok," + amount);
                else System.out.println(id + " pays " + amount);
            }
        }
        if (format.equals("csv")) System.out.println("total,ok," + total);
        else System.out.println("total " + total);
    }
}`,
        Python: code`# 能執行，也都算對，但每一件事都擠在一起
def main():
    fmt, n = input().split()
    total = 0
    for _ in range(int(n)):
        order_id, kind, price, count = input().split()
        price, count = int(price), int(count)
        if kind != "student" and kind != "staff" and kind != "guest":
            if fmt == "csv":
                print(f"{order_id},unknown type,0")
            else:
                print(f"{order_id} rejected: unknown type")
        elif price < 1 or count < 1:
            if fmt == "csv":
                print(f"{order_id},invalid amount,0")
            else:
                print(f"{order_id} rejected: invalid amount")
        else:
            amount = price * count
            if kind == "student":
                amount = amount * 9 // 10
            elif kind == "staff" and amount >= 100:
                amount -= 20
            total += amount
            if fmt == "csv":
                print(f"{order_id},ok,{amount}")
            else:
                print(f"{order_id} pays {amount}")
    if fmt == "csv":
        print(f"total,ok,{total}")
    else:
        print(f"total {total}")


main()`,
        JavaScript: code`// 能執行，也都算對，但每一件事都擠在一起
const lines = require("fs").readFileSync(0, "utf8").trim().split("\n");
const [format, n] = lines[0].trim().split(/\s+/);
let total = 0;
for (let i = 1; i <= Number(n); i++) {
  const [id, type, p, c] = lines[i].trim().split(/\s+/);
  const price = Number(p), count = Number(c);
  if (type !== "student" && type !== "staff" && type !== "guest") {
    if (format === "csv") console.log(id + ",unknown type,0");
    else console.log(id + " rejected: unknown type");
  } else if (price < 1 || count < 1) {
    if (format === "csv") console.log(id + ",invalid amount,0");
    else console.log(id + " rejected: invalid amount");
  } else {
    let amount = price * count;
    if (type === "student") amount = Math.floor(amount * 9 / 10);
    else if (type === "staff" && amount >= 100) amount -= 20;
    total += amount;
    if (format === "csv") console.log(id + ",ok," + amount);
    else console.log(id + " pays " + amount);
  }
}
if (format === "csv") console.log("total,ok," + total);
else console.log("total " + total);`,
      },
      solution: {
        'C++': code`#include <iostream>
#include <map>
#include <memory>
#include <string>
#include <vector>

struct Order {
    std::string id, type;
    int price = 0, count = 0;
    bool isValid() const { return price >= 1 && count >= 1; }  // 資料在這裡，由它自己判斷
    int subtotal() const { return price * count; }
};

class PriceRule {  // 介面：一種身分怎麼計價
public:
    virtual ~PriceRule() = default;
    virtual int amount(int subtotal) const = 0;
};
class StudentRule : public PriceRule {
public:
    int amount(int subtotal) const override { return subtotal * 9 / 10; }
};
class StaffRule : public PriceRule {
public:
    int amount(int subtotal) const override { return subtotal >= 100 ? subtotal - 20 : subtotal; }
};
class GuestRule : public PriceRule {
public:
    int amount(int subtotal) const override { return subtotal; }
};

class Receipt {  // 介面：結帳流程需要的三種輸出
public:
    virtual ~Receipt() = default;
    virtual void paid(const std::string& id, int amount) = 0;
    virtual void rejected(const std::string& id, const std::string& reason) = 0;
    virtual void total(int sum) = 0;
};
class TextReceipt : public Receipt {
public:
    void paid(const std::string& id, int amount) override { std::cout << id << " pays " << amount << "\n"; }
    void rejected(const std::string& id, const std::string& reason) override {
        std::cout << id << " rejected: " << reason << "\n";
    }
    void total(int sum) override { std::cout << "total " << sum << "\n"; }
};
class CsvReceipt : public Receipt {
public:
    void paid(const std::string& id, int amount) override { std::cout << id << ",ok," << amount << "\n"; }
    void rejected(const std::string& id, const std::string& reason) override {
        std::cout << id << "," << reason << ",0\n";
    }
    void total(int sum) override { std::cout << "total,ok," << sum << "\n"; }
};

using Rules = std::map<std::string, std::unique_ptr<PriceRule>>;

class Checkout {  // 高階：結帳的流程，只認得兩個介面
public:
    Checkout(const Rules& rules, Receipt& receipt) : rules_(rules), receipt_(receipt) {}
    void run(const std::vector<Order>& orders) {
        int sum = 0;
        for (const Order& o : orders) {
            const auto rule = rules_.find(o.type);
            if (rule == rules_.end()) {
                receipt_.rejected(o.id, "unknown type");
            } else if (!o.isValid()) {
                receipt_.rejected(o.id, "invalid amount");
            } else {
                const int amount = rule->second->amount(o.subtotal());
                receipt_.paid(o.id, amount);
                sum += amount;
            }
        }
        receipt_.total(sum);
    }

private:
    const Rules& rules_;
    Receipt& receipt_;
};

int main() {  // 進入點：讀輸入，挑選具體的類別
    std::string format;
    int n;
    std::cin >> format >> n;
    std::vector<Order> orders(n);
    for (Order& o : orders) std::cin >> o.id >> o.type >> o.price >> o.count;

    Rules rules;
    rules["student"] = std::make_unique<StudentRule>();
    rules["staff"] = std::make_unique<StaffRule>();
    rules["guest"] = std::make_unique<GuestRule>();
    std::unique_ptr<Receipt> receipt;
    if (format == "csv") receipt = std::make_unique<CsvReceipt>();
    else receipt = std::make_unique<TextReceipt>();

    Checkout checkout(rules, *receipt);
    checkout.run(orders);
    return 0;
}`,
        Java: code`import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Scanner;

record Order(String id, String type, int price, int count) {  // record 會自動產生建構子與取值的方法
    boolean isValid() { return price >= 1 && count >= 1; }  // 資料在這裡，由它自己判斷
    int subtotal() { return price * count; }
}

interface PriceRule {  // 介面：一種身分怎麼計價
    int amount(int subtotal);
}

class StudentRule implements PriceRule {
    @Override public int amount(int subtotal) { return subtotal * 9 / 10; }
}

class StaffRule implements PriceRule {
    @Override public int amount(int subtotal) { return subtotal >= 100 ? subtotal - 20 : subtotal; }
}

class GuestRule implements PriceRule {
    @Override public int amount(int subtotal) { return subtotal; }
}

interface Receipt {  // 介面：結帳流程需要的三種輸出
    void paid(String id, int amount);
    void rejected(String id, String reason);
    void total(int sum);
}

class TextReceipt implements Receipt {
    @Override public void paid(String id, int amount) { System.out.println(id + " pays " + amount); }
    @Override public void rejected(String id, String reason) { System.out.println(id + " rejected: " + reason); }
    @Override public void total(int sum) { System.out.println("total " + sum); }
}

class CsvReceipt implements Receipt {
    @Override public void paid(String id, int amount) { System.out.println(id + ",ok," + amount); }
    @Override public void rejected(String id, String reason) { System.out.println(id + "," + reason + ",0"); }
    @Override public void total(int sum) { System.out.println("total,ok," + sum); }
}

class Checkout {  // 高階：結帳的流程，只認得兩個介面
    private final Map<String, PriceRule> rules;
    private final Receipt receipt;

    Checkout(Map<String, PriceRule> rules, Receipt receipt) {
        this.rules = rules;
        this.receipt = receipt;
    }

    void run(List<Order> orders) {
        int sum = 0;
        for (Order o : orders) {
            PriceRule rule = rules.get(o.type());
            if (rule == null) {
                receipt.rejected(o.id(), "unknown type");
            } else if (!o.isValid()) {
                receipt.rejected(o.id(), "invalid amount");
            } else {
                int amount = rule.amount(o.subtotal());
                receipt.paid(o.id(), amount);
                sum += amount;
            }
        }
        receipt.total(sum);
    }
}

public class Main {  // 進入點：讀輸入，挑選具體的類別
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        String format = sc.next();
        int n = sc.nextInt();
        List<Order> orders = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            orders.add(new Order(sc.next(), sc.next(), sc.nextInt(), sc.nextInt()));
        }

        Map<String, PriceRule> rules = Map.of(
            "student", new StudentRule(),
            "staff", new StaffRule(),
            "guest", new GuestRule());
        Receipt receipt = format.equals("csv") ? new CsvReceipt() : new TextReceipt();
        new Checkout(rules, receipt).run(orders);
    }
}`,
        Python: code`from abc import ABC, abstractmethod


class Order:
    def __init__(self, order_id, kind, price, count):
        self.order_id = order_id
        self.kind = kind
        self._price = price
        self._count = count

    def is_valid(self):  # 資料在這裡，由它自己判斷
        return self._price >= 1 and self._count >= 1

    def subtotal(self):
        return self._price * self._count


# 一種身分一個計價規則。只有一個操作，用函式就夠了
def student_rule(subtotal):
    return subtotal * 9 // 10


def staff_rule(subtotal):
    return subtotal - 20 if subtotal >= 100 else subtotal


def guest_rule(subtotal):
    return subtotal


class Receipt(ABC):  # 介面：結帳流程需要的三種輸出
    @abstractmethod
    def paid(self, order_id, amount):
        ...

    @abstractmethod
    def rejected(self, order_id, reason):
        ...

    @abstractmethod
    def total(self, amount):
        ...


class TextReceipt(Receipt):
    def paid(self, order_id, amount):
        print(f"{order_id} pays {amount}")

    def rejected(self, order_id, reason):
        print(f"{order_id} rejected: {reason}")

    def total(self, amount):
        print(f"total {amount}")


class CsvReceipt(Receipt):
    def paid(self, order_id, amount):
        print(f"{order_id},ok,{amount}")

    def rejected(self, order_id, reason):
        print(f"{order_id},{reason},0")

    def total(self, amount):
        print(f"total,ok,{amount}")


class Checkout:  # 高階：結帳的流程，不知道有哪些規則與格式
    def __init__(self, rules, receipt):
        self._rules = rules
        self._receipt = receipt

    def run(self, orders):
        total = 0
        for order in orders:
            rule = self._rules.get(order.kind)
            if rule is None:
                self._receipt.rejected(order.order_id, "unknown type")
            elif not order.is_valid():
                self._receipt.rejected(order.order_id, "invalid amount")
            else:
                amount = rule(order.subtotal())
                self._receipt.paid(order.order_id, amount)
                total += amount
        self._receipt.total(total)


def read_order():
    order_id, kind, price, count = input().split()
    return Order(order_id, kind, int(price), int(count))


def main():  # 進入點：讀輸入，挑選具體的規則與輸出
    fmt, n = input().split()
    orders = [read_order() for _ in range(int(n))]
    rules = {"student": student_rule, "staff": staff_rule, "guest": guest_rule}
    receipt = CsvReceipt() if fmt == "csv" else TextReceipt()
    Checkout(rules, receipt).run(orders)


main()`,
        JavaScript: code`class Order {
  #price;
  #count;
  constructor(id, type, price, count) {
    this.id = id;
    this.type = type;
    this.#price = price;
    this.#count = count;
  }
  get isValid() { return this.#price >= 1 && this.#count >= 1; }  // 資料在這裡，由它自己判斷
  get subtotal() { return this.#price * this.#count; }
}

// 一種身分一個計價規則。只有一個操作，用函式就夠了
const studentRule = subtotal => Math.floor(subtotal * 9 / 10);
const staffRule = subtotal => subtotal >= 100 ? subtotal - 20 : subtotal;
const guestRule = subtotal => subtotal;

// JavaScript 沒有介面：兩種輸出約定好，都有 paid、rejected 與 total
class TextReceipt {
  paid(id, amount) { console.log(id + " pays " + amount); }
  rejected(id, reason) { console.log(id + " rejected: " + reason); }
  total(sum) { console.log("total " + sum); }
}

class CsvReceipt {
  paid(id, amount) { console.log(id + ",ok," + amount); }
  rejected(id, reason) { console.log(id + "," + reason + ",0"); }
  total(sum) { console.log("total,ok," + sum); }
}

class Checkout {  // 高階：結帳的流程，不知道有哪些規則與格式
  #rules;
  #receipt;
  constructor(rules, receipt) {
    this.#rules = rules;
    this.#receipt = receipt;
  }
  run(orders) {
    let sum = 0;
    for (const order of orders) {
      const rule = this.#rules.get(order.type);
      if (!rule) {
        this.#receipt.rejected(order.id, "unknown type");
      } else if (!order.isValid) {
        this.#receipt.rejected(order.id, "invalid amount");
      } else {
        const amount = rule(order.subtotal);
        this.#receipt.paid(order.id, amount);
        sum += amount;
      }
    }
    this.#receipt.total(sum);
  }
}

// 進入點：讀輸入，挑選具體的規則與輸出
const lines = require("fs").readFileSync(0, "utf8").trim().split("\n");
const [format, n] = lines[0].trim().split(/\s+/);
const orders = lines.slice(1, 1 + Number(n)).map(line => {
  const [id, type, price, count] = line.trim().split(/\s+/);
  return new Order(id, type, Number(price), Number(count));
});
const rules = new Map([["student", studentRule], ["staff", staffRule], ["guest", guestRule]]);
const receipt = format === "csv" ? new CsvReceipt() : new TextReceipt();
new Checkout(rules, receipt).run(orders);`,
      },
      judge: 'none',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'sa11-d-mixed', title: '拆開之前：什麼都管的逾期處理',
        description: '逾期處理同時保管罰款、通知文字與郵件主機的設定。櫃台畫面只想查罰款，夜間催還要寄通知，兩者都相依於它。',
        diagram: classes({
          nodes: [['class', '櫃台畫面'], ['class', '夜間催還'], ['class', '逾期處理', ['-每日罰款：int', '-通知範本：String', '-郵件主機：String', '+計算罰款(天數)：int', '+組成通知(姓名)：String', '+寄出(信箱, 內容)']]],
          links: [['dependency', '櫃台畫面', '逾期處理'], ['dependency', '夜間催還', '逾期處理']],
        }, 'a'),
        at: { an1: [0, 0], an2: [1, 0], an3: [0, 1] },
      },
      {
        id: 'sa11-d-split', title: '拆開之後：三個類別各管一件事',
        description: '罰款規則、通知文字與郵件寄送器各有自己的資料與操作。櫃台畫面只相依於罰款規則；夜間催還負責協調，用到三者。',
        diagram: classes({
          nodes: [['class', '櫃台畫面'], ['class', '夜間催還'], ['class', '罰款規則', ['-每日罰款：int', '+計算罰款(天數)：int']], ['class', '通知文字', ['-通知範本：String', '+組成通知(姓名)：String']],
            ['class', '郵件寄送器', ['-郵件主機：String', '+寄出(信箱, 內容)']]],
          links: [['dependency', '櫃台畫面', '罰款規則'], ['dependency', '夜間催還', '罰款規則'], ['dependency', '夜間催還', '通知文字'], ['dependency', '夜間催還', '郵件寄送器']],
        }, 'b'),
        at: { bn1: [0, 0], bn2: [1, 0], bn3: [0, 1], bn4: [1, 1], bn5: [0, 2] },
      },
      {
        id: 'sa11-d-responsibility', title: '借閱單、借閱明細與館藏的職責',
        description: '借閱明細記住到期日，所以算得出自己那一本的罰款；借閱單由明細組成，所以負責建立明細（加入），也負責把罰款加總。',
        diagram: classes({
          nodes: [['class', '借閱單', ['-讀者證號：String', '+加入(館藏)', '+總罰款(今天)：int']], ['class', '借閱明細', ['-到期日：Date', '+罰款(今天)：int']], ['class', '館藏', ['-條碼：String', '+借出()']]],
          links: [['composition', '借閱單', '借閱明細', ['1', '1..*']], ['navigable', '借閱明細', '館藏', ['0..*', '1']]],
        }, 'c'),
        at: { cn1: [0, 0], cn2: [0, 1], cn3: [0, 2] },
      },
      {
        id: 'sa11-d-lsp-wrong', title: '參考書繼承館藏：合乎 UML，卻違反里氏替換',
        description: '參考書繼承館藏，並覆寫「借出」，只會丟出錯誤。借閱服務認得的是館藏，不知道有些館藏借不出去。',
        diagram: classes({
          nodes: [['class', '館藏', ['-條碼：String', '-在架：boolean', '+借出()', '+歸還()']], ['class', '參考書', ['+借出()']], ['class', '借閱服務', ['+借書(證號, 條碼)']]],
          links: [['generalization', '參考書', '館藏'], ['dependency', '借閱服務', '館藏']],
        }, 'd'),
        at: { dn1: [0, 0], dn2: [0, 1], dn3: [1, 0] },
      },
      {
        id: 'sa11-d-lsp-right', title: '把「借出」留給能外借的館藏',
        description: '館藏是抽象類別，只有條碼與架位；可外借館藏與參考書都繼承它，只有可外借館藏有借出與歸還。借閱服務只認得可外借館藏。',
        diagram: classes({
          nodes: [['abstract', '館藏', ['-條碼：String', '-架位：String']], ['class', '可外借館藏', ['-在架：boolean', '+借出()', '+歸還()']], ['class', '參考書'], ['class', '借閱服務', ['+借書(證號, 條碼)']]],
          links: [['generalization', '可外借館藏', '館藏'], ['generalization', '參考書', '館藏'], ['dependency', '借閱服務', '可外借館藏']],
        }, 'e'),
        at: { en1: [0, 0], en2: [0, 1], en3: [1, 1], en4: [0, 2] },
      },
      {
        id: 'sa11-d-isp-wrong', title: '一個什麼都有的介面',
        description: '介面「圖書館作業」規定查詢、借出、歸還與報廢四個操作，主機實作它。查詢機、自助借還機與館員工作站都相依於這一個介面。',
        diagram: classes({
          nodes: [['class', '查詢機'], ['class', '自助借還機'], ['class', '館員工作站'], ['interface', '圖書館作業', ['+查詢(書名)', '+借出(條碼)', '+歸還(條碼)', '+報廢(條碼)']], ['class', '主機']],
          links: [['dependency', '查詢機', '圖書館作業'], ['dependency', '自助借還機', '圖書館作業'], ['dependency', '館員工作站', '圖書館作業'], ['realization', '主機', '圖書館作業']],
        }, 'f'),
        at: { fn1: [0, 0], fn2: [1, 0], fn3: [2, 0], fn4: [1, 1], fn5: [1, 2] },
      },
      {
        id: 'sa11-d-isp-right', title: '依使用的人切成三個介面',
        description: '查詢服務、借還服務與報廢服務各是一個介面，主機三個都實作。查詢機只認得查詢服務，自助借還機只認得借還服務，館員工作站認得借還與報廢。',
        diagram: classes({
          nodes: [['class', '查詢機'], ['class', '自助借還機'], ['class', '館員工作站'], ['interface', '查詢服務', ['+查詢(書名)']], ['interface', '借還服務', ['+借出(條碼)', '+歸還(條碼)']], ['interface', '報廢服務', ['+報廢(條碼)']], ['class', '主機']],
          links: [['dependency', '查詢機', '查詢服務'], ['dependency', '自助借還機', '借還服務'], ['dependency', '館員工作站', '借還服務'], ['dependency', '館員工作站', '報廢服務'],
            ['realization', '主機', '查詢服務'], ['realization', '主機', '借還服務'], ['realization', '主機', '報廢服務']],
        }, 'g'),
        at: { gn1: [0, 0], gn2: [1, 0], gn3: [2, 0], gn4: [0, 1], gn5: [1, 1], gn6: [2, 1], gn7: [1, 2] },
      },
      {
        id: 'sa11-d-dip-before', title: '反轉之前：規則認得細節',
        description: '借閱服務直接相依於郵件寄送器這個具體的類別。',
        diagram: classes({
          nodes: [['class', '借閱服務', ['+借書(證號, 條碼)']], ['class', '郵件寄送器', ['-郵件主機：String', '+寄出(信箱, 內容)']]],
          links: [['dependency', '借閱服務', '郵件寄送器']],
        }, 'h'),
        at: { hn1: [0, 0], hn2: [0, 1] },
      },
      {
        id: 'sa11-d-dip-after', title: '反轉之後：細節配合規則訂的介面',
        description: '借閱服務只相依於介面「通知管道」。郵件寄送器與測試替身都實作它，借閱服務不認得這兩個類別。',
        diagram: classes({
          nodes: [['class', '借閱服務', ['+借書(證號, 條碼)']], ['interface', '通知管道', ['+寄出(收件人, 內容)']], ['class', '郵件寄送器', ['-郵件主機：String']], ['class', '測試替身', ['-紀錄：List']]],
          links: [['dependency', '借閱服務', '通知管道'], ['realization', '郵件寄送器', '通知管道'], ['realization', '測試替身', '通知管道']],
        }, 'i'),
        at: { in1: [0, 0], in2: [0, 1], in3: [0, 2], in4: [1, 2] },
      },
    ],
    exercises: [
      {
        id: 'sa11-x-responsibility', kind: 'build', title: '五個操作該由誰做',
        statement: '學生餐廳要開發點餐系統，類別、屬性與關聯都已經畫好，還缺操作。一張訂單由 1 到多筆點餐明細組成；每筆明細記住數量，也找得到點的是哪一種餐點，餐點不知道自己被哪些明細點過；餐點記住單價與今天的剩餘份數；訂單找得到付款用的儲值卡，儲值卡記住餘額。請依 Information Expert 與 Creator，把五個操作從成員庫放進正確的類別，每個操作只放一次，參數就是成員庫裡寫的那些。「計算小計()」：這一筆明細的數量乘以單價。「計算總額()」：整張訂單要付多少錢。「加入(餐點, 數量)」：學生多點一種餐時，建立一筆新的明細。「是否售完()」：這種餐點今天還有沒有剩。「扣款(金額)」：餘額足夠時，把它減少。另外，訂單之後要存進資料庫，那是另一個類別的工作，不畫在這張圖上；不必為了放操作而新增類別。可見性這一題不考，所以都沒有寫。',
        hints: ['一個操作一個操作來，先圈出它需要的資料，再找資料在哪個類別。', '「計算小計()」沒有參數，所以數量與單價都要自己就找得到：誰知道數量，又找得到餐點？', 'Creator：新的明細，由包含它的類別建立。'],
        explanation: '明細知道數量，也找得到餐點的單價，所以小計由明細算；只有訂單知道有哪些明細，所以總額由訂單算，新的明細也由訂單建立。剩餘份數在餐點、餘額在儲值卡，相關的操作就跟著資料走。把訂單存進資料庫是 Information Expert 的極限：資料雖然在訂單裡，但放進來會讓訂單認得資料庫。「點餐管理員」則會把五個操作全部收走，其他類別只剩下資料，內聚就變差了。',
        terms: [noun('訂單'), noun('點餐明細'), noun('餐點'), noun('儲值卡'), noun('點餐管理員')],
        members: memberBank([...Object.values(ORDER_OPS).flat(), '存進資料庫()', ...Object.values(ORDER_DATA).flat()]),
        multiplicities: ['1', '0..1', '0..*', '1..*'],
        starter: orders({}),
        solution: orders(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：計算小計的類別，數量與單價都不必靠別人交給它', check: 'member', of: '點餐明細', member: 'operation', name: '計算小計' },
          { id: 'R2', label: '需求 R2：計算總額的類別，知道這張訂單有哪些明細', check: 'member', of: '訂單', member: 'operation', name: '計算總額' },
          { id: 'R3', label: '需求 R3：新的明細，由包含明細的類別建立', check: 'member', of: '訂單', member: 'operation', name: '加入', params: '餐點, 數量' },
          { id: 'R4', label: '需求 R4：回答有沒有售完的類別，記住了剩餘份數', check: 'member', of: '餐點', member: 'operation', name: '是否售完' },
          { id: 'R5', label: '需求 R5：只有記住餘額的類別，才能改變餘額', check: 'member', of: '儲值卡', member: 'operation', name: '扣款', params: '金額' },
        ],
        mistakes: [
          { diagram: moved('計算小計()：int', '點餐明細', '餐點'), rule: 'R1', why: '餐點只知道單價，不知道這一筆點了幾份；放在這裡，就得有人把數量交給它。' },
          { diagram: moved('計算總額()：int', '訂單', '點餐明細'), rule: 'R2', why: '一筆明細只知道自己，不知道同一張訂單還有哪些明細。' },
          { diagram: moved('加入(餐點, 數量)', '訂單', '點餐明細'), rule: 'R3', why: '新的明細還不存在，不能請它建立自己；建立它的是包含它的訂單。' },
          { diagram: moved('扣款(金額)：boolean', '儲值卡', '訂單'), rule: 'R5', why: '訂單要扣款，就得把儲值卡的餘額拿出來改，「餘額足夠才能扣」這條規則便沒有人守了。' },
          { diagram: orders({ ...ORDER_OPS, 訂單: [...ORDER_OPS.訂單, '存進資料庫()'] }), rule: 'distractor:member:存進資料庫()', why: '訂單的確擁有要存的資料，但這樣訂單就得認得資料庫；題目也說那是另一個類別的工作。' },
          { diagram: (d => ({ ...d, nodes: [...d.nodes, ...classes({ nodes: [['class', '點餐管理員', Object.values(ORDER_OPS).flat()]] }, 'm').nodes] }))(orders({})), rule: 'distractor:點餐管理員', why: '所有的操作都集中到一個新的類別，其他類別只剩下資料，每次計算都要把資料交出去。' },
        ],
      },
      {
        id: 'sa11-x-inversion', kind: 'build', title: '把取餐通知反轉過來',
        statement: '餐點做好時，學生餐廳的取餐服務要通知學生來拿。現在它直接相依於叫號螢幕與簡訊發送器兩個具體的類別，每換一種通知的方式都要改取餐服務。請照相依反轉重畫：新增一個介面「通知管道」，只規定取餐服務需要的一件事「通知(取餐號碼)」；叫號螢幕與簡訊發送器都實作它；取餐服務改成只用到通知管道（和現在一樣畫成相依），不再認得任何一個具體的類別。螢幕怎麼顯示、簡訊怎麼寄，是那兩個類別自己的細節，不畫出來；介面的操作，實作的類別不必重複畫。餐廳以後可能加上手機推播，現在還沒有，先不畫。',
        hints: ['先把取餐服務連到具體類別的兩條線刪掉。', '實作的線從類別畫到介面；相依的線從使用的一方畫到被使用的一方。', '介面要說的是取餐服務需要什麼，不是簡訊或螢幕怎麼做。'],
        explanation: '原本兩條線都從取餐服務指向具體的類別；反轉之後，叫號螢幕與簡訊發送器的線指向通知管道，取餐服務只認得介面。以後要加手機推播，多一個實作通知管道的類別就好，取餐服務不用改；在那之前不必先畫。',
        terms: [noun('取餐服務'), noun('叫號螢幕'), noun('簡訊發送器'), face('通知管道'), noun('手機推播')],
        members: memberBank(['出餐完成(取餐號碼)', '通知(取餐號碼)', '寄簡訊(手機號碼)', '顯示在螢幕(取餐號碼)']),
        starter: classes({ nodes: [PICKUP, ...SCREENS], links: [['dependency', '取餐服務', '叫號螢幕'], ['dependency', '取餐服務', '簡訊發送器']] }),
        solution: pickup(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：取餐服務不再認得叫號螢幕', check: 'no-edge', from: '取餐服務', to: '叫號螢幕' },
          { id: 'R2', label: '需求 R2：取餐服務不再認得簡訊發送器', check: 'no-edge', from: '取餐服務', to: '簡訊發送器' },
          { id: 'R3', label: '需求 R3：取餐服務只用到通知管道', check: 'edge', kind: 'dependency', from: '取餐服務', to: '通知管道' },
          { id: 'R4', label: '需求 R4：叫號螢幕可以當作通知管道', check: 'edge', kind: 'realization', from: '叫號螢幕', to: '通知管道' },
          { id: 'R5', label: '需求 R5：簡訊發送器可以當作通知管道', check: 'edge', kind: 'realization', from: '簡訊發送器', to: '通知管道' },
        ],
        mistakes: [
          { diagram: pickup([...CHANNEL_LINKS, ['dependency', '取餐服務', '叫號螢幕'], ['dependency', '取餐服務', '簡訊發送器']]), rule: 'R1', why: '介面加上去了，原本的兩條線卻沒有刪：取餐服務還是認得具體的類別，換掉它們時照樣要改。' },
          { diagram: pickup([CHANNEL_LINKS[0], ['dependency', '通知管道', '叫號螢幕'], ['dependency', '通知管道', '簡訊發送器']]), rule: 'R4', why: '變成通知管道認得具體的類別：抽象反過來相依於細節，每加一種通知，就要改通知管道。' },
          { diagram: pickup([CHANNEL_LINKS[0], ['realization', '通知管道', '叫號螢幕'], ['realization', '通知管道', '簡訊發送器']]), rule: 'class.generalization-kinds', why: '實作的方向畫反了：是類別實作介面，介面不能實作類別。' },
          { diagram: pickup(CHANNEL_LINKS, ['class', '通知管道', ['通知(取餐號碼)']]), rule: 'class.generalization-kinds', why: '通知管道畫成了一般的類別，別的類別不能實作它，它自己也得寫出怎麼通知。' },
          { diagram: pickup(changed(CHANNEL_LINKS, '取餐服務', '通知管道', ['realization', '取餐服務', '通知管道'])), rule: 'R3', why: '取餐服務是使用通知管道的人，自己並不是一種通知管道。' },
          { diagram: pickup(CHANNEL_LINKS, ['interface', '通知管道', ['寄簡訊(手機號碼)']]), rule: 'distractor:member:寄簡訊(手機號碼)', why: '介面照著簡訊的樣子寫，叫號螢幕就做不到了；介面要由取餐服務的需要決定。' },
        ],
      },
      {
        id: 'sa11-x-segregation', kind: 'build', title: '拆開點餐設備的介面',
        statement: '學生餐廳的介面「點餐設備」規定兩個操作：「點餐(餐點)」與「加值(金額)」。多功能點餐機可以點餐，也有投幣口，可以替儲值卡加值。手機點餐只能點餐，沒辦法收現金，卻因為實作了點餐設備，只好寫一個永遠丟出錯誤的加值。使用它們的有兩個流程：訂餐流程只用到點餐，加值流程只用到加值。請依介面隔離重畫：拿掉點餐設備，換成「可點餐」與「可加值」兩個介面，各規定一個操作，彼此沒有關係；多功能點餐機與手機點餐，各自實作它們真的做得到的介面；兩個流程各自相依於用得到的那一個介面，不認得具體的機器。介面的操作，實作的類別不必重複畫。',
        hints: ['刪掉點餐設備時，連到它的四條線也會一起刪掉。', '誰做得到什麼，決定實作的線；誰用到什麼，決定相依的線。', '一個類別可以實作不只一個介面。'],
        explanation: '拆開之後，手機點餐只實作可點餐，不必再假裝會加值；多功能點餐機兩個都做得到，就實作兩個介面。訂餐流程可以使用任何一種能點餐的機器，加值流程不會再拿到不能加值的機器：原本執行時才出現的錯誤，現在編譯時就擋下來了。',
        terms: [noun('訂餐流程'), noun('加值流程'), noun('多功能點餐機'), noun('手機點餐'), face('點餐設備'), face('可點餐'), face('可加值')],
        members: memberBank(FAT[2]!),
        starter: classes({ nodes: [...MACHINES, FAT], links: [['dependency', '訂餐流程', '點餐設備'], ['dependency', '加值流程', '點餐設備'], ['realization', '多功能點餐機', '點餐設備'], ['realization', '手機點餐', '點餐設備']] }),
        solution: machines(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：手機點餐可以點餐', check: 'edge', kind: 'realization', from: '手機點餐', to: '可點餐' },
          { id: 'R2', label: '需求 R2：手機點餐不必假裝自己會加值', check: 'no-edge', from: '手機點餐', to: '可加值' },
          { id: 'R3', label: '需求 R3：訂餐流程只認得它用到的介面', check: 'edge', kind: 'dependency', from: '訂餐流程', to: '可點餐' },
          { id: 'R4', label: '需求 R4：加值流程只認得它用到的介面', check: 'edge', kind: 'dependency', from: '加值流程', to: '可加值' },
          { id: 'R5', label: '需求 R5：兩個介面彼此沒有關係', check: 'no-edge', from: '可點餐', to: '可加值' },
        ],
        mistakes: [
          { diagram: machines([...MACHINE_LINKS, ['realization', '手機點餐', '可加值']]), rule: 'R2', why: '介面拆開了，手機點餐卻還是實作兩個，它仍然要寫一個只會丟出錯誤的加值。' },
          { diagram: machines(changed(MACHINE_LINKS, '訂餐流程', '可點餐', ['dependency', '訂餐流程', '多功能點餐機'])), rule: 'R3', why: '訂餐流程認得了具體的機器，學生改用手機點餐時就用不上了。' },
          { diagram: machines([['dependency', '訂餐流程', '可點餐'], ['dependency', '加值流程', '點餐設備'], ['realization', '多功能點餐機', '點餐設備'], ['realization', '手機點餐', '可點餐']], [ORDERING, FAT]), rule: 'distractor:點餐設備', why: '只替手機點餐切出一個小介面，原本的大介面還在，加值流程仍然看得到用不到的點餐。' },
          { diagram: machines([['dependency', '訂餐流程', '可點餐'], ['dependency', '加值流程', '可加值'], ['generalization', '可加值', '可點餐'], ['realization', '多功能點餐機', '可加值'], ['realization', '手機點餐', '可點餐']]), rule: 'R5', why: '可加值繼承了可點餐，加值流程又看得到用不到的點餐，等於沒有拆開。' },
          { diagram: machines(MACHINE_LINKS, [['interface', '可點餐', FAT[2]!], ['interface', '可加值']]), rule: 'ref:member:可加值.加值(金額)', why: '兩個操作都放進可點餐，只是把大介面換了一個名稱，手機點餐仍然被迫要會加值。' },
        ],
      },
    ],
  },
};
