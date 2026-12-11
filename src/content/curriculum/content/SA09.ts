import type { LessonContent } from '../schema';
import { classes, memberBank, sequence, type Link } from '@/lib/model/build';
import type { ModelDiagram } from '@/lib/model/types';

/**
 * SA09 UML 循序圖. The island's fourth diagram lesson, on model-diagram's MD4 (sequence diagrams: lifelines, messages in
 * order, fragments, scenarios, the class diagram beside; SA0_MODEL_DIAGRAM_CAPABILITY.md §22). It goes on from SA08's
 * design class diagram of the island's library: the worked case is 還書 (from SA06's use case to a sequence diagram, and
 * the operations the class diagram turns out to lack). The exercises are 續借 (the main flow), 借書 (an alt, beside its
 * class diagram) and 預約圖書 (a class diagram's missing operations, beside its sequence diagram), so no example shows an
 * exercise's answer.
 *
 * The product owner's condition (§14.1a, 3): section sa09-rules lists every rule as UML 的規定 or 本課的規則 with what
 * UML itself allows; the engine labels each rule the same way. The diagrams are text rows on a phone, so the prose never
 * asks the reader to look at an arrow.
 */

type Spec = Parameters<typeof sequence>[0];

// ---- 續借: the main flow ----------------------------------------------------------------------------------------
const RENEW_LIFELINES: Spec['nodes'] = [['actor', '讀者'], ['lifeline', '服務', '借閱服務'], ['lifeline', '紀錄', '借閱紀錄'], ['lifeline', '通知', '通知管道']];
const RENEW: Link[] = [
  ['sync', '讀者', '服務', '續借(條碼)'],
  ['sync', '服務', '紀錄', '可否續借()'],
  ['reply', '紀錄', '服務', '可以'],
  ['sync', '服務', '紀錄', '延長到期日()'],
  ['reply', '紀錄', '服務', '新的到期日'],
  ['async', '服務', '通知', '寄出(續借成功)'],
  ['reply', '服務', '讀者', '續借結果'],
];
const renew = (messages: Link[] = RENEW, nodes = RENEW_LIFELINES): ModelDiagram => sequence({ nodes, messages });
/** The reference with the message at a position (from 1) replaced by these, or left out. */
const at = (list: Link[], position: number, ...by: Link[]): Link[] => [...list.slice(0, position - 1), ...by, ...list.slice(position)];

// ---- 借書: an alt, beside the library's class diagram ------------------------------------------------------------
const BORROW_LIFELINES: Spec['nodes'] = [['actor', '館員'], ['lifeline', '服務', '借閱服務'], ['lifeline', '讀者', '讀者'], ['lifeline', '館藏', '館藏'], ['lifeline', '紀錄', '借閱紀錄'], ['lifeline', '通知', '通知管道']];
const BORROW: Link[] = [
  ['sync', '館員', '服務', '借書(證號, 條碼)'],
  ['sync', '服務', '讀者', '可否再借()'],
  ['reply', '讀者', '服務', '可以或不可以'],
  ['sync', '服務', '館藏', '標記借出()'],
  ['reply', '館藏', '服務', '完成'],
  ['create', '服務', '紀錄', '建立(證號, 條碼)'],
  ['async', '服務', '通知', '寄出(不能借的原因)'],
  ['reply', '服務', '館員', '借書結果'],
];
const BORROW_ALT: Spec['fragments'] = [['alt', [['可以再借', 4, 6], ['else', 7, 7]]]];
const borrow = (messages: Link[] = BORROW, fragments: Spec['fragments'] = BORROW_ALT, nodes = BORROW_LIFELINES): ModelDiagram => sequence({ nodes, messages, fragments });

// ---- 預約圖書: what the class diagram lacks ----------------------------------------------------------------------
const RESERVE_LINKS: Parameters<typeof classes>[0]['links'] = [['dependency', '預約服務', '通知管道'], ['navigable', '預約服務', '預約紀錄', ['1', '0..*']], ['association', '書目', '預約紀錄', ['1', '0..*']]];
const RESERVE_START: Record<string, string[]> = { 預約服務: [], 書目: ['-書名：String', '-ISBN：String'], 預約紀錄: ['-預約日期：Date'], 通知管道: ['+寄出(收件人, 內容)'] };
const RESERVE_FULL: Record<string, string[]> = { ...RESERVE_START, 預約服務: ['+預約(證號, ISBN)：String'], 書目: [...RESERVE_START.書目, '+有可借的館藏()：boolean'], 預約紀錄: [...RESERVE_START.預約紀錄, '+排定順位()：int'] };
const reserve = (members: Record<string, string[]> = RESERVE_FULL, prefix = ''): ModelDiagram => classes({
  nodes: Object.entries(members).map(([name, list]) => [name === '通知管道' ? 'interface' : 'class', name, ...list.length ? [list] : []] as [string, string, string[]?]),
  links: RESERVE_LINKS,
}, prefix);

export const SA09: LessonContent = {
  lessonId: 'SA09',
  motivation: '類別圖說明了系統裡有哪些類別、各有哪些操作，卻看不出事情按什麼順序發生：還書時先算罰款還是先改書的狀態？由誰通知下一位預約的人？如果每個人心裡想的順序不同，寫出來的程式就接不起來；更常見的是，大家都以為「某個類別會處理」，其實沒有任何類別有那個操作。循序圖把一個使用案例的過程畫成物件之間一則一則的訊息，誰先誰後、誰呼叫誰、不同情況走哪一段，都攤開來看。學完後，你能把「借書」的使用案例轉成循序圖，並拿它回頭檢查類別圖，補上缺少的操作。',
  sections: [
    {
      id: 'sa09-what', title: '循序圖畫什麼：物件之間怎麼合作',
      blocks: [
        { type: 'p', text: '循序圖（sequence diagram）描述一件事發生的過程：哪些物件參與、彼此送了哪些訊息、先後順序是什麼。上一課的類別圖是靜態的，像一張組織圖，說明有哪些部門、各自負責什麼；循序圖是動態的，像一次會議的紀錄，說明這一次誰先開口、誰回答了什麼。兩張圖描述同一個系統，缺一不可。' },
        { type: 'p', text: '參與的物件從左到右排開，每一個往下畫一條虛線，稱為生命線（lifeline）；時間由上往下走，越下面的訊息越晚發生。水平的距離沒有意義，垂直的距離也只表示先後，不表示隔了多久。下面是最簡單的例子：讀者向館藏目錄查詢一本書。' },
        { type: 'example', id: 'sa09-d-first' },
        { type: 'p', text: '生命線上方寫「名稱:類別」，例如「目錄:館藏目錄」：冒號前面是這個物件在圖裡的名字，後面是它的類別。生命線是物件，不是類別，所以同一個類別可以在一張圖裡出現好幾條生命線，例如舊的讀者證與新的讀者證。參與者（actor）畫成人形，通常在最左邊，是啟動這件事的人或外部系統，和使用案例圖的參與者是同一個。' },
        { type: 'callout', tone: 'note', title: '一張圖只畫一個情境', text: '一張循序圖通常對應一個使用案例，從參與者送出第一則訊息開始，到收到結果為止。想把借書、還書、預約全畫在同一張圖裡，線會多到沒有人看得懂；想知道全部有哪些事，看使用案例圖就好。' },
      ],
    },
    {
      id: 'sa09-messages', title: '生命線、訊息與啟動條',
      blocks: [
        { type: 'p', text: '物件之間只靠訊息（message）溝通。一則訊息從送出者指向接收者，寫上名稱與參數，例如「查詢(書名)」。在程式裡，送一則訊息通常就是呼叫接收者的方法。本課使用四種訊息：' },
        { type: 'table', head: ['訊息', '意思', '畫法', '程式裡像什麼'], rows: [
          ['同步呼叫', '請對方做一件事，等它做完才繼續', '實線、實心三角形箭頭', '一般的方法呼叫'],
          ['回覆', '做完了，把結果送回給呼叫者', '虛線、開放箭頭', 'return'],
          ['非同步訊息', '通知對方，不等它做完就繼續自己的事', '實線、開放箭頭', '放進佇列、寄出電子郵件'],
          ['建立訊息', '建立一個新的物件', '虛線、開放箭頭，指向新生命線的頭', 'new、建構子'],
        ] },
        { type: 'p', text: '生命線上直立的長條是啟動條（activation bar），表示這個物件正在做事：從收到同步呼叫開始，到送出回覆結束。啟動條讓人一眼看出「服務在等紀錄回答的時候，自己的工作還沒結束」。物件也可以呼叫自己，例如目錄查到結果之後自己排序，這時啟動條上會再疊一條短的。' },
        { type: 'example', id: 'sa09-d-messages' },
        { type: 'p', text: '上圖是補發讀者證的過程。停用舊證是同步呼叫：一定要確定舊證停用了，才能發新證，所以辦證服務會等它回覆。寄出通知是非同步訊息：電子郵件幾分鐘後才寄到也沒關係，服務不必等。新證在建立訊息之前還不存在，所以它的生命線從那裡才開始。' },
        { type: 'callout', tone: 'tip', title: '同步還是非同步？', text: '問一句話：「如果對方很慢，我需要等嗎？」接下來的步驟要用到對方的結果（查資格、扣庫存），就用同步；只是告知一聲，成不成功都不影響眼前這件事（寄通知、寫統計），就用非同步。把寄信畫成同步，郵件主機一慢，櫃台前的讀者就要跟著等。' },
      ],
    },
    {
      id: 'sa09-control', title: '控制權：現在輪到誰做事',
      blocks: [
        { type: 'p', text: '讀循序圖時，心裡要一直記著「現在控制權在誰手上」。一開始在送出第一則訊息的參與者；同步呼叫把控制權交給接收者，送出者停下來等；回覆再把控制權交還給呼叫者。所以任何時候只有一個物件在做事，下一則訊息必須由它送出。非同步訊息與建立訊息不交出控制權，送完就繼續。' },
        { type: 'list', ordered: true, items: [
          '館員呼叫服務：控制權到了服務，館員在等。',
          '服務呼叫紀錄：控制權到了紀錄，服務也在等。現在有兩個呼叫還沒有回覆。',
          '紀錄回覆：一定是回覆給服務，因為服務是最近呼叫它的人。控制權回到服務。',
          '服務回覆館員：所有的呼叫都回覆了，這件事做完。',
        ] },
        { type: 'p', text: '回覆的順序和呼叫相反，後呼叫的先回覆，和程式的函式呼叫一樣：函式 A 呼叫 B、B 呼叫 C，一定是 C 先 return。寫程式時不可能違反這個順序，畫圖時卻很容易畫錯，下面這張圖就有兩個錯誤。' },
        { type: 'example', id: 'sa09-d-control-wrong' },
        { type: 'p', text: '第一，館員呼叫服務之後應該在等，控制權在服務手上，停用舊證卻由館員送出；館員也不該認識舊證這個物件，只和服務打交道。第二，服務從頭到尾沒有回覆館員，館員不知道補發成功了沒有。' },
        { type: 'callout', tone: 'note', title: '真實的系統可以同時做很多事', text: '控制權一次只在一個物件手上，是本課為了讓圖容易檢查而加上的限制。UML 允許多條生命線同時工作，例如收到非同步訊息的通知服務，可以一邊寄信，一邊讓借閱服務繼續往下做。遇到這種情況，本課的圖只畫送出訊息的那一邊。' },
      ],
    },
    {
      id: 'sa09-fragments', title: '組合片段：alt、opt 與 loop',
      blocks: [
        { type: 'p', text: '事情不會每次都一樣：研討室有空檔就預約成功，沒有空檔就排候補。循序圖用組合片段（combined fragment）表示，畫一個方框圍住一段訊息，左上角寫種類，方括號裡寫條件，稱為守衛（guard）。' },
        { type: 'table', head: ['片段', '意思', '程式裡像什麼', '例子'], rows: [
          ['alt', '幾種情況選一種，中間用虛線隔開；最後一種可以寫 [else]', 'if … else …', '[有空檔] 預約；[else] 排候補'],
          ['opt', '條件成立才做，不成立就跳過', '沒有 else 的 if', '[逾期] 計算罰款'],
          ['loop', '重複做', 'for、while', '[每一本書] 登記歸還'],
        ] },
        { type: 'example', id: 'sa09-d-alt' },
        { type: 'p', text: '「依情境展開」可以選擇條件成不成立，一則一則看實際送出的訊息。[有空檔] 成立時，建立研討室預約；不成立時，走 [else] 那一段，加入候補名單。不論走哪一段，最後服務都會把結果回覆給讀者，所以那則回覆畫在片段外面，只畫一次。' },
        { type: 'p', text: '片段可以巢狀：一個片段整個放進另一個片段的某一段裡。下面的催還通知，外層是 loop，每一筆借出的書做一次；裡面是 opt，逾期才寄通知。片段不能交錯，也就是一個片段的一半在外、一半在內，就像程式的大括號一樣要成對。' },
        { type: 'example', id: 'sa09-d-loop' },
        { type: 'p', text: '還有一種常見的畫法：呼叫在片段外面，每一種情況各自回覆。UML 允許這樣畫，意思也清楚。但本課要求呼叫與它的回覆在同一段裡，或都在片段外面，這樣不論走哪一種情況，片段結束時控制權都和開始時一樣。下面這張圖不符合本課的規則；改法是把回覆移到片段後面，只畫一則「結果」。' },
        { type: 'example', id: 'sa09-d-balance-wrong' },
        { type: 'callout', tone: 'warning', title: '不要把程式的每個 if 都畫出來', text: '片段一多，圖就變成難讀的程式碼。只畫會影響「誰和誰溝通」的分支：有空檔與沒空檔，會找不同的物件，值得畫；服務內部判斷書名有沒有大寫，和其他物件無關，就不必畫。巢狀超過兩層時，多半該拆成兩張圖。' },
      ],
    },
    {
      id: 'sa09-usecase', title: '從使用案例推導循序圖',
      blocks: [
        { type: 'p', text: '使用案例描述已經寫好了「參與者做什麼、系統做什麼」，循序圖要做的是把「系統」打開，看裡面是哪些物件在合作。以 SA06 的還書為例，主要流程是：館員掃描歸還的書；系統找出借閱紀錄，登記歸還；系統把書的狀態改為可借閱。擴充是逾期時計算罰款；替代流程是有人預約時通知他。推導分成四步：' },
        { type: 'list', ordered: true, items: [
          '找出參與者與第一則訊息：館員把條碼交給系統，所以是館員送出「還書(條碼)」。接收的是借閱服務，它負責協調，自己不保存資料。',
          '主要流程的每一步，問「誰有資料做這件事？」：登記歸還要改借閱紀錄，所以送給紀錄；書的狀態在館藏，所以送給館藏。',
          '每一則同步呼叫都想好回覆什麼：紀錄結案之後，回覆逾期了幾天；館藏標記歸還之後，回覆有沒有人預約。',
          '把替代流程與擴充加成片段：逾期才計算罰款，是 opt；有人預約才通知，也是 opt。',
        ] },
        { type: 'example', id: 'sa09-d-return' },
        { type: 'table', head: ['使用案例的步驟', '循序圖的訊息', '為什麼送給它'], rows: [
          ['館員掃描歸還的書', '館員 → 服務：還書(條碼)', '參與者只和負責協調的服務往來'],
          ['系統登記歸還', '服務 → 紀錄：結案(今天)', '借出日期與到期日在借閱紀錄裡'],
          ['（擴充）逾期時計算罰款', 'opt [逾期] 服務 → 紀錄：計算罰款()', '算罰款要用到逾期天數，紀錄自己就有'],
          ['系統把書改為可借閱', '服務 → 館藏：標記歸還()', '書的狀態是館藏的屬性'],
          ['（替代）有人預約時通知', 'opt [有人預約] 服務 → 通知：寄出(到書通知)', '寄通知不影響還書，用非同步訊息'],
        ] },
        { type: 'p', text: '第二步最重要，也最容易偷懶。最省事的畫法是讓服務包辦一切：服務向紀錄要到期日、自己算逾期天數、自己算罰款，其他物件都只負責交出資料。這樣圖照樣畫得出來，但規則全擠在服務裡，它會越長越大，改一條罰款規則就要翻遍整個類別。上一課的原則在這裡派上用場：操作放在擁有所需資料的類別。' },
        { type: 'callout', tone: 'tip', title: '例外流程要不要畫？', text: '先畫主要流程，確定順暢之後再加。會改變「找誰做事」的例外值得畫（例如借書時讀者有罰款沒繳，要改成寄通知）；只是顯示一則錯誤訊息就結束的，寫在使用案例描述裡就夠了。' },
      ],
    },
    {
      id: 'sa09-consistency', title: '循序圖與類別圖要一致',
      blocks: [
        { type: 'p', text: '循序圖上送給某個物件的每一則同步或非同步訊息，都是在呼叫它的類別的一個操作。所以兩張圖可以互相檢查：訊息送給「紀錄:借閱紀錄」，內容是「結案(今天)」，類別圖上的借閱紀錄就要有「結案」這個操作，自己的或從父類別繼承來的都可以，而且要是公開的。如果沒有，不是循序圖找錯了對象，就是類別圖漏畫了。' },
        { type: 'p', text: '拿上一課圖書館的設計類別圖來對照還書的循序圖，一則一則檢查：' },
        { type: 'table', head: ['訊息', '接收者的類別', '類別圖上有嗎？', '怎麼處理'], rows: [
          ['還書(條碼)', '借閱服務', '有', '不必改'],
          ['結案(今天)', '借閱紀錄', '沒有，只有計算逾期天數', '補上，它還要記下歸還日期'],
          ['計算罰款()', '借閱紀錄', '沒有', '補上'],
          ['標記歸還()', '館藏', '沒有，只有標記借出', '補上'],
          ['寄出(到書通知)', '通知管道', '有（介面的操作）', '不必改'],
        ] },
        { type: 'p', text: '五則訊息就找出三個漏掉的操作，這正是畫循序圖最大的收穫：只看類別圖時，很容易覺得「應該都齊了」，真的走一遍流程，才發現有借沒有還。補齊之後的類別圖如下。' },
        { type: 'example', id: 'sa09-d-return-classes' },
        { type: 'p', text: '反過來也要看：類別圖上的操作，如果在所有的循序圖裡都沒有人呼叫，可能是多畫的，也可能是某個使用案例還沒畫。另外，物件要先「找得到」對方才能送訊息：服務要送訊息給紀錄，類別圖上的借閱服務就應該有一條路通往借閱紀錄，例如一條關聯；只在一次操作中用到、不保存的，則是相依。' },
        { type: 'callout', tone: 'note', title: '建立訊息與回覆不必對照', text: '建立訊息呼叫的是建構子，類別圖通常不畫；回覆是呼叫的結果，對應的是操作「：」後面的回傳型別，也不是另一個操作。要對照的是同步呼叫與非同步訊息。' },
      ],
    },
    {
      id: 'sa09-rules', title: '本課的子集：UML 的規定與本課的規則',
      blocks: [
        { type: 'p', text: '本課教的是 UML 循序圖的一個子集：參與者、生命線、四種訊息，以及 alt、opt、loop 三種片段。UML 還有平行（par）、中斷（break）、參照另一張圖（ref）等片段，也有時間限制與刪除物件的符號，本課都不教。網站檢查時，把每一條標成「UML 的規定」或「本課的規則」；本課的規則比 UML 嚴格，這一課特別多，因為要讓網站能確定地指出錯在哪裡。' },
        { type: 'table', head: ['檢查的項目', '屬於', '說明'], rows: [
          ['訊息連接的元素種類合乎記法', 'UML 的規定', '本課的子集裡，參與者只收非同步訊息與回覆'],
          ['同一張圖裡同名的生命線只畫一條', 'UML 的規定', '同名就是同一個物件'],
          ['回覆送回給呼叫它的那一方，先回覆最內層的呼叫', 'UML 的規定', '和程式的 return 一樣'],
          ['建立訊息是被建立的生命線收到的第一則訊息', 'UML 的規定', '還沒建立的物件不能收訊息'],
          ['opt 與 loop 只有一段；每一段是連續的訊息；片段不交錯', 'UML 的規定', 'alt 才能有好幾段'],
          ['訊息由握有控制權的那一方送出', '本課的規則', 'UML 允許好幾條生命線同時做事'],
          ['每個同步呼叫都畫出回覆', '本課的規則', 'UML 可以省略回覆，以啟動條的結束表示做完了；呼叫自己時本課也不要求'],
          ['alt 至少兩段，else 寫在最後', '本課的規則', 'UML 沒有規定；只有一種情況時用 opt 就好'],
          ['呼叫與它的回覆在同一段裡，或都在片段外面', '本課的規則', 'UML 允許每一種情況各自回覆'],
          ['生命線的類別與訊息的操作，都在類別圖上（練習開啟時才檢查）', 'UML 的規定', '同一個模型裡的兩張圖不能互相矛盾'],
        ] },
        { type: 'p', text: '練習的編輯器可以新增生命線、依序新增訊息並上下移動，再選擇片段從第幾則包到第幾則。生命線的類別已經寫在詞庫的詞裡，不必另外選。編輯器下方也有「依情境展開」，可以拿自己畫到一半的圖一則一則走一遍，看看控制權到了誰手上。' },
        { type: 'callout', tone: 'warning', title: '省略回覆的圖不算錯', text: '在課本或工作上看到沒有畫回覆的循序圖，或每一種情況各自回覆的 alt，都是合法的 UML。本課要求都畫出來、畫在一起，是為了練習時看得清楚控制權怎麼交接。' },
      ],
    },
    {
      id: 'sa09-when', title: '什麼時候畫、畫到多細',
      blocks: [
        { type: 'p', text: '不是每個使用案例都值得畫循序圖。新增、修改、刪除一筆資料這種單純的功能，大家想的都一樣，畫了也沒有新發現。最值得畫的是：參與的物件多、順序錯了會出事（先扣款還是先確認庫存）、要和外部系統溝通，或團隊對「誰該負責」意見不同的地方。' },
        { type: 'list', items: [
          '分析階段：只畫參與者與「系統」一條生命線，確認使用者要輸入什麼、看到什麼，這種圖稱為系統循序圖。',
          '設計階段：把系統打開，畫出服務與各個物件，決定操作要放在哪個類別；本課畫的是這一種。',
          '維護階段：把現有的程式畫成圖，找出慢在哪裡、呼叫了幾次資料庫。在迴圈裡一筆一筆查資料庫，在循序圖上特別明顯。',
        ] },
        { type: 'p', text: '畫完之後用三個問題檢查。第一，參與者最後有沒有收到結果？第二，有沒有一個物件忙到底、其他都只是回答問題？有的話，想想能不能把一些工作交給有資料的物件。第三，每一則訊息，類別圖上都找得到對應的操作嗎？' },
        { type: 'callout', tone: 'note', title: '接下來的活動圖', text: '循序圖擅長說明「誰和誰溝通」，不擅長說明複雜的判斷與迴圈。一件事有七、八種分支時，下一課的活動圖會更清楚；想知道一個物件一生會經過哪些狀態（在架、借出、修補中），則用狀態圖。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'sa09-q-time', prompt: '循序圖上，訊息甲畫在訊息乙的上方。這表示什麼？',
      options: ['甲比乙重要', '甲比乙先發生', '甲執行的時間比乙短', '甲和乙一定由同一個物件送出'],
      answer: 1, explanation: '循序圖的垂直方向是時間，由上往下，所以上面的訊息先發生。垂直的距離不表示花了多少時間，也和重要性無關；上下相鄰的兩則訊息可以由不同的物件送出。',
    },
    {
      id: 'sa09-q-async', prompt: '借書成功後，系統把到期日寄到讀者的信箱。郵件主機有時很慢，但不應該讓櫃台前的讀者等。寄信應該畫成哪一種訊息？',
      options: ['同步呼叫，因為一定要寄出去', '非同步訊息，送出後不等對方做完', '回覆，因為是把結果交給讀者', '建立訊息，因為建立了一封信'],
      answer: 1, explanation: '不需要等結果的通知，用非同步訊息：送出之後就繼續做自己的事。畫成同步呼叫，借閱服務就要等寄信完成才能回覆館員。回覆是對某個同步呼叫的回答；這裡也不是要表示一個新物件的誕生。',
    },
    {
      id: 'sa09-q-reply', prompt: '館員呼叫服務，服務接著呼叫紀錄，兩個呼叫都還沒有回覆。下一則回覆應該是哪一個？',
      options: ['服務回覆館員', '紀錄回覆館員', '紀錄回覆服務', '服務回覆紀錄'],
      answer: 2, explanation: '後呼叫的先回覆：現在控制權在紀錄手上，它做完之後回覆給呼叫它的服務，服務再回覆館員。館員沒有直接呼叫紀錄，所以紀錄不會回覆館員；服務是呼叫者，不會回覆給紀錄。',
    },
    {
      id: 'sa09-q-lifeline', prompt: '補發讀者證的循序圖上有「舊證:讀者證」與「新證:讀者證」兩條生命線。這樣畫對嗎？',
      options: ['不對，同一個類別在一張圖裡只能畫一條生命線', '不對，生命線上只能寫類別，不能寫名稱', '對，生命線代表物件，同一個類別可以有好幾個物件參與', '對，但兩條生命線之間一定要互送訊息'],
      answer: 2, explanation: '生命線代表參與這件事的物件，冒號前是它的名稱，冒號後是它的類別。舊證與新證是兩個不同的物件，剛好屬於同一個類別。它們之間不一定要有訊息。',
    },
    {
      id: 'sa09-q-fragment', prompt: '「還書時，如果逾期就計算罰款；沒有逾期就什麼都不做。」這一段最適合用哪一種片段？',
      options: ['alt，分成 [逾期] 與 [沒有逾期] 兩段', 'opt，守衛寫 [逾期]', 'loop，守衛寫 [逾期]', '不用片段，直接畫出計算罰款'],
      answer: 1, explanation: '條件成立才做、不成立就跳過，用 opt。alt 用在兩種情況都有事要做的時候，這裡「沒有逾期」那一段是空的。loop 是重複做；不加片段，就表示每次還書都要計算罰款。',
    },
    {
      id: 'sa09-q-loop', prompt: '一張圖上有 loop [每一本書]，裡面有一個 opt [逾期]，opt 裡有一則「計算罰款()」。館員一次還 3 本書，其中 1 本逾期。「計算罰款()」總共送出幾次？',
      options: ['0 次', '1 次', '3 次', '4 次'],
      answer: 1, explanation: 'loop 會走 3 次，但每一次都要看 opt 的守衛：只有逾期的那一本成立，所以「計算罰款()」只送出 1 次。',
    },
    {
      id: 'sa09-q-consistency', prompt: '循序圖上，服務送「標記歸還()」給「館藏:館藏」，但類別圖的館藏只有「標記借出()」這個操作。最合理的下一步是什麼？',
      options: ['把循序圖的訊息改成「標記借出()」，讓兩張圖一致', '在類別圖的館藏補上「標記歸還()」這個操作', '把館藏從類別圖刪除', '不用處理，兩張圖畫的是不同的東西'],
      answer: 1, explanation: '還書的確需要把書標記為歸還，是類別圖漏了這個操作，補上就好。改成標記借出，意思完全相反；兩張圖描述同一個系統，送給一個物件的訊息，就應該是它的類別的操作。',
    },
    {
      id: 'sa09-q-owner', prompt: '計算罰款需要知道逾期了幾天，逾期天數由借閱紀錄的到期日算出。「計算罰款()」最適合送給哪一個物件？',
      options: ['館員，因為罰款由館員收取', '服務，所有的規則都集中在服務比較好找', '借閱紀錄，因為計算需要的資料在它那裡', '館藏，因為是這本書逾期了'],
      answer: 2, explanation: '操作放在擁有所需資料的類別：到期日在借閱紀錄，由它計算，其他物件就不必取出它的資料。全部集中在服務，服務會越長越大；館員是參與者，不是系統裡的物件；館藏記住書的狀態，不知道哪一次借閱何時到期。',
    },
    {
      id: 'sa09-q-standard', prompt: '下列哪一項是本課的規則，而不是 UML 的規定？',
      options: ['回覆要送回給呼叫它的那一方', '每個同步呼叫都要畫出回覆', '還沒建立的物件不能收訊息', 'opt 只有一段'],
      answer: 1, explanation: 'UML 可以省略回覆，用啟動條的結束表示做完了；本課要求畫出來，才看得出控制權什麼時候交回去。其他三項在任何地方畫循序圖都成立。',
    },
    {
      id: 'sa09-q-when', prompt: '下列哪一個最值得畫成循序圖？',
      options: ['修改一筆讀者的電話號碼', '列出圖書館有哪些功能', '線上付款：書店、金流公司與倉庫之間先後傳遞哪些訊息、付款失敗時怎麼辦', '讀者與借閱紀錄之間是一對多還是多對多'],
      answer: 2, explanation: '多個物件與外部系統往來、順序錯了會出事的流程，最值得畫循序圖。修改一個欄位太單純；系統有哪些功能看使用案例圖；一對多還是多對多是類別圖的多重性。',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'sa09-d-first', title: '查詢一本書',
        description: '讀者請館藏目錄查詢書名；目錄自己排序之後，把書目清單回覆給讀者。',
        diagram: sequence({
          nodes: [['actor', '讀者'], ['lifeline', '目錄', '館藏目錄']],
          messages: [['sync', '讀者', '目錄', '查詢(書名)'], ['sync', '目錄', '目錄', '依書名排序()'], ['reply', '目錄', '讀者', '書目清單']],
        }, 'a'),
      },
      {
        id: 'sa09-d-messages', title: '補發讀者證：四種訊息',
        description: '辦證服務先停用舊證並等它回覆（同步），再建立新證，然後寄出通知、不等寄完（非同步），最後把新證號回覆給館員。',
        diagram: sequence({
          nodes: [['actor', '館員'], ['lifeline', '服務', '辦證服務'], ['lifeline', '舊證', '讀者證'], ['lifeline', '新證', '讀者證'], ['lifeline', '通知', '通知管道']],
          messages: [['sync', '館員', '服務', '補發(證號)'], ['sync', '服務', '舊證', '停用()'], ['reply', '舊證', '服務', '已停用'], ['create', '服務', '新證', '建立(讀者)'],
            ['async', '服務', '通知', '寄出(新證號)'], ['reply', '服務', '館員', '新證號']],
        }, 'm'),
      },
      {
        id: 'sa09-d-control-wrong', title: '控制權畫錯了：館員自己去停用舊證',
        description: '館員呼叫服務之後應該等它回覆，卻自己送出停用舊證的訊息；服務也沒有回覆館員。兩個錯誤都違反本課的規則。',
        diagram: sequence({
          nodes: [['actor', '館員'], ['lifeline', '服務', '辦證服務'], ['lifeline', '舊證', '讀者證']],
          messages: [['sync', '館員', '服務', '補發(證號)'], ['sync', '館員', '舊證', '停用()'], ['reply', '舊證', '館員', '已停用']],
        }, 'x'),
        shows: ['seq.control', 'seq.unanswered'],
      },
      {
        id: 'sa09-d-alt', title: '預約研討室：有空檔就預約，沒有就候補',
        description: '服務問研討室有沒有空檔。有空檔時建立研討室預約；否則把讀者加入候補名單。不論哪一種情況，最後都把結果回覆給讀者。',
        diagram: sequence({
          nodes: [['actor', '讀者'], ['lifeline', '服務', '研討室服務'], ['lifeline', '研討室', '研討室'], ['lifeline', '預約', '研討室預約'], ['lifeline', '候補', '候補名單']],
          messages: [['sync', '讀者', '服務', '預約(時段)'], ['sync', '服務', '研討室', '查空檔(時段)'], ['reply', '研討室', '服務', '有或沒有'], ['create', '服務', '預約', '建立(讀者, 時段)'],
            ['sync', '服務', '候補', '加入(讀者)'], ['reply', '候補', '服務', '候補順位'], ['reply', '服務', '讀者', '預約結果']],
          fragments: [['alt', [['有空檔', 4, 4], ['else', 5, 6]]]],
        }, 'r'),
        play: true,
      },
      {
        id: 'sa09-d-loop', title: '催還通知：loop 裡有 opt',
        description: '對每一筆借出的書，服務請紀錄算出逾期天數；天數大於 0 才寄出催還通知。全部做完後，把筆數回覆給館員。',
        diagram: sequence({
          nodes: [['actor', '館員'], ['lifeline', '服務', '催還服務'], ['lifeline', '紀錄', '借閱紀錄'], ['lifeline', '通知', '通知管道']],
          messages: [['sync', '館員', '服務', '催還()'], ['sync', '服務', '紀錄', '計算逾期天數(今天)'], ['reply', '紀錄', '服務', '天數'], ['async', '服務', '通知', '寄出(催還內容)'],
            ['reply', '服務', '館員', '通知的筆數']],
          fragments: [['loop', [['每一筆借出的書', 2, 4]]], ['opt', [['天數大於 0', 4, 4]]]],
        }, 'l'),
        play: true,
      },
      {
        id: 'sa09-d-balance-wrong', title: '每一種情況各自回覆',
        description: '讀者的呼叫在片段外面，[有空檔] 與 [else] 各畫一則回覆。UML 允許，但違反本課的規則「呼叫與它的回覆在同一段裡」。',
        diagram: sequence({
          nodes: [['actor', '讀者'], ['lifeline', '服務', '研討室服務']],
          messages: [['sync', '讀者', '服務', '預約(時段)'], ['reply', '服務', '讀者', '預約成功'], ['reply', '服務', '讀者', '已經額滿']],
          fragments: [['alt', [['有空檔', 2, 2], ['else', 3, 3]]]],
        }, 'b'),
        shows: ['seq.balance'],
      },
      {
        id: 'sa09-d-return', title: '還書：從使用案例推導的循序圖',
        description: '借閱服務請紀錄結案；逾期時請紀錄計算罰款。接著請館藏標記歸還，有人預約時寄出到書通知，最後回覆館員。',
        diagram: sequence({
          nodes: [['actor', '館員'], ['lifeline', '服務', '借閱服務'], ['lifeline', '紀錄', '借閱紀錄'], ['lifeline', '館藏', '館藏'], ['lifeline', '通知', '通知管道']],
          messages: [['sync', '館員', '服務', '還書(條碼)'], ['sync', '服務', '紀錄', '結案(今天)'], ['reply', '紀錄', '服務', '逾期天數'], ['sync', '服務', '紀錄', '計算罰款()'],
            ['reply', '紀錄', '服務', '罰款'], ['sync', '服務', '館藏', '標記歸還()'], ['reply', '館藏', '服務', '有沒有人預約'], ['async', '服務', '通知', '寄出(到書通知)'], ['reply', '服務', '館員', '還書結果']],
          fragments: [['opt', [['逾期', 4, 5]]], ['opt', [['有人預約', 8, 8]]]],
        }, 'k'),
        play: true,
      },
      {
        id: 'sa09-d-return-classes', title: '補齊操作之後的類別圖',
        description: '對照還書的循序圖，借閱紀錄補上「結案」與「計算罰款」，館藏補上「標記歸還」；每一則訊息現在都找得到對應的操作。',
        diagram: classes({
          nodes: [['class', '借閱服務', ['+借書(證號, 條碼)：boolean', '+還書(條碼)：boolean']], ['interface', '通知管道', ['+寄出(收件人, 內容)']],
            ['class', '借閱紀錄', ['-到期日：Date', '-歸還日期：Date', '+計算逾期天數(今天)：int', '+結案(今天)：int', '+計算罰款()：int']],
            ['class', '館藏', ['-狀態：館藏狀態', '+標記借出()', '+標記歸還()：boolean']]],
          links: [['dependency', '借閱服務', '通知管道'], ['navigable', '借閱服務', '借閱紀錄', ['1', '0..*']], ['navigable', '借閱紀錄', '館藏', ['0..*', '1']]],
        }, 'c'),
      },
    ],
    exercises: [
      {
        id: 'sa09-x-renew', kind: 'build', title: '畫出「續借」的循序圖',
        statement: '畫出讀者在網路上續借一本書、一切順利時的過程。讀者向借閱服務送出「續借(條碼)」。服務先問借閱紀錄「可否續借()」，紀錄回覆「可以」；服務再請紀錄「延長到期日()」，紀錄回覆「新的到期日」。接著服務請通知管道「寄出(續借成功)」，寄信不必等它做完。最後服務把「續借結果」回覆給讀者。讀者只和服務往來，不直接碰借閱紀錄。',
        hints: ['先新增四條生命線，再依敘述的順序一則一則加訊息。', '每一則同步呼叫都要有一則方向相反的回覆。', '「不必等它做完」是哪一種訊息？'],
        explanation: '服務是協調者：它握有控制權的期間，兩次呼叫紀錄，各等一次回覆；寄通知用非同步訊息，送出後立刻回覆讀者，讀者不必等信寄完。',
        terms: [{ name: '讀者', kinds: ['actor'] }, { name: '服務', kinds: ['lifeline'], type: '借閱服務' }, { name: '紀錄', kinds: ['lifeline'], type: '借閱紀錄' }, { name: '通知', kinds: ['lifeline'], type: '通知管道' },
          { name: '館員', kinds: ['actor'] }, { name: '目錄', kinds: ['lifeline'], type: '館藏目錄' }],
        labels: ['續借(條碼)', '可否續借()', '可以', '延長到期日()', '新的到期日', '寄出(續借成功)', '續借結果', '還書(條碼)', '已寄出'],
        starter: renew([], RENEW_LIFELINES.slice(0, 2)),
        solution: renew(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：確認可以續借之後，才延長到期日', check: 'order', messages: ['可否續借()', '可以', '延長到期日()'] },
          { id: 'R2', label: '需求 R2：寄出通知時不必等它做完', check: 'edge', kind: 'async', from: '服務', to: '通知', edgeLabel: '寄出(續借成功)' },
          { id: 'R3', label: '需求 R3：讀者不直接碰借閱紀錄', check: 'no-edge', from: '讀者', to: '紀錄' },
        ],
        mistakes: [
          { diagram: renew([...RENEW.slice(0, 1), ...RENEW.slice(3, 5), ...RENEW.slice(1, 3), ...RENEW.slice(5)]), rule: 'R1', why: '先延長到期日才問可不可以續借，不能續借的書也被延長了。' },
          { diagram: renew(at(RENEW, 6, ['sync', '服務', '通知', '寄出(續借成功)'])), rule: 'R2', why: '寄通知畫成同步呼叫，讀者要等信寄完才看得到結果。' },
          { diagram: renew(at(RENEW, 4, ['sync', '讀者', '紀錄', '延長到期日()'])), rule: 'seq.control', why: '讀者還在等服務回覆，卻自己去呼叫紀錄。' },
          { diagram: renew(at(RENEW, 3, ['reply', '服務', '紀錄', '可以'])), rule: 'seq.reply', why: '回覆的方向畫反了：回答問題的是紀錄。' },
          { diagram: renew(at(RENEW, 3)), rule: 'seq.control', why: '「可否續借()」沒有回覆，控制權還在紀錄手上，服務不知道答案就繼續往下做。' },
          { diagram: renew(at(RENEW, 7)), rule: 'seq.unanswered', why: '服務沒有把結果回覆給讀者，讀者不知道續借成功了沒有。' },
        ],
      },
      {
        id: 'sa09-x-borrow', kind: 'build', title: '把「借書」的使用案例轉成循序圖',
        statement: '上方是圖書館的類別圖。把「借書」畫成循序圖（一次借一本）：館員在櫃台掃描讀者證與書，向借閱服務送出「借書(證號, 條碼)」。服務問讀者「可否再借()」，讀者物件檢查停用、罰款與冊數之後，回覆「可以或不可以」。可以再借時，服務請館藏「標記借出()」，館藏回覆「完成」，服務再建立一筆借閱紀錄「建立(證號, 條碼)」。否則（else）服務請通知管道「寄出(不能借的原因)」給讀者，不必等它寄完。不論是哪一種情況，服務最後都把「借書結果」回覆給館員。每一則訊息都要是類別圖上有的操作。',
        hints: ['兩種情況都有事要做，用 alt：第一段的守衛是「可以再借」，第二段是 else。', '先把八則訊息依序加完，再加片段，選它從第幾則包到第幾則。', '最後回覆館員的那一則，兩種情況都會發生，畫在片段外面。', '借閱紀錄原本不存在，用哪一種訊息？'],
        explanation: 'alt 的第一段包住標記借出、它的回覆與建立借閱紀錄；第二段只有寄出通知。前三則訊息與最後的回覆在片段外面，因為不論結果如何都會發生。「還能不能借」由讀者物件自己回答，因為停用、罰款與冊數都是它的資料。',
        terms: [{ name: '館員', kinds: ['actor'] }, { name: '服務', kinds: ['lifeline'], type: '借閱服務' }, { name: '讀者', kinds: ['lifeline'], type: '讀者' }, { name: '館藏', kinds: ['lifeline'], type: '館藏' },
          { name: '紀錄', kinds: ['lifeline'], type: '借閱紀錄' }, { name: '通知', kinds: ['lifeline'], type: '通知管道' }, { name: '書目', kinds: ['lifeline'], type: '書目' }],
        labels: ['借書(證號, 條碼)', '可否再借()', '可以或不可以', '標記借出()', '完成', '建立(證號, 條碼)', '寄出(不能借的原因)', '借書結果', '查詢罰款()', '標記歸還()'],
        guards: ['可以再借', '逾期', '有人預約'],
        fixed: [{ id: 'sa09-f-library', title: '圖書館的類別圖', diagram: classes({
          nodes: [['class', '借閱服務', ['+借書(證號, 條碼)：boolean', '+還書(條碼)：boolean']], ['class', '讀者', ['-證號：String', '-停用：boolean', '+可否再借()：boolean']], ['interface', '通知管道', ['+寄出(收件人, 內容)']],
            ['class', '借閱紀錄', ['-借出日期：Date', '-到期日：Date']], ['class', '館藏', ['-條碼：String', '-狀態：館藏狀態', '+標記借出()', '+標記歸還()：boolean']]],
          links: [['dependency', '借閱服務', '通知管道'], ['navigable', '借閱服務', '借閱紀錄', ['1', '0..*']], ['association', '讀者', '借閱紀錄', ['1', '0..*']], ['navigable', '借閱紀錄', '館藏', ['0..*', '1']]],
        }, 'f') }],
        starter: borrow([], [], BORROW_LIFELINES.slice(0, 2)),
        solution: borrow(),
        rules: ['seq.unknown-type', 'seq.unknown-operation'],
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：可以再借時，標記借出並建立借閱紀錄，最後回覆館員', check: 'order', exact: true, given: { holds: ['可以再借'] },
            messages: ['借書(證號, 條碼)', '可否再借()', '可以或不可以', '標記借出()', '完成', '建立(證號, 條碼)', '借書結果'] },
          { id: 'R2', label: '需求 R2：不能再借時，只寄出原因，不建立借閱紀錄', check: 'order', exact: true, given: { holds: [] },
            messages: ['借書(證號, 條碼)', '可否再借()', '可以或不可以', '寄出(不能借的原因)', '借書結果'] },
        ],
        mistakes: [
          { diagram: borrow(BORROW, []), rule: 'R2', why: '沒有畫片段：不管能不能借，都標記借出，也都寄出不能借的原因。' },
          { diagram: borrow(BORROW, [['opt', [['可以再借', 4, 6]]]]), rule: 'R1', why: '只用 opt 包住第一種情況，可以借的時候也會寄出不能借的原因。' },
          { diagram: borrow(BORROW, [['alt', [['可以再借', 4, 5], ['else', 6, 7]]]]), rule: 'R2', why: '建立借閱紀錄放到了 else 那一段，不能借的人反而有了借閱紀錄。' },
          { diagram: borrow(at(BORROW, 4, ['sync', '服務', '讀者', '標記借出()']).map(m => m[3] === '完成' ? ['reply', '讀者', '服務', '完成'] as Link : m)), rule: 'seq.unknown-operation', why: '「標記借出()」送給了讀者，但類別圖上這是館藏的操作。' },
          { diagram: borrow(at(BORROW, 4, ['sync', '館員', '館藏', '標記借出()']).map(m => m[3] === '完成' ? ['reply', '館藏', '館員', '完成'] as Link : m)), rule: 'seq.control', why: '館員還在等服務回覆，標記借出應該由服務送出。' },
          { diagram: borrow(at(BORROW, 8, ['reply', '服務', '館員', '借書結果']), [['alt', [['可以再借', 4, 6], ['else', 7, 8]]]]), rule: 'seq.balance', why: '回覆館員放進了 else 那一段，可以借的時候館員就收不到結果。' },
        ],
      },
      {
        id: 'sa09-x-reserve', kind: 'build', title: '補齊類別圖缺少的操作',
        statement: '上方是「預約圖書」的循序圖，下面的類別圖已經有四個元素與它們的關係，但少了幾個操作。逐一檢查循序圖上的每一則同步呼叫與非同步訊息，把缺少的操作從成員庫加進接收者的類別。操作一律公開（+）；已經有的不要重複加，用不到的也不要加。',
        hints: ['每一則同步呼叫與非同步訊息，看它送給哪一條生命線，冒號後面就是要有這個操作的類別。', '建立訊息是建構子，不必加；回覆不是操作，也不必加。', '通知管道是介面，它的操作已經在圖上了。'],
        explanation: '三則訊息在類別圖上找不到操作：「預約(證號, ISBN)」送給預約服務，「有可借的館藏()」送給書目，「排定順位()」送給預約紀錄。「寄出」已經是通知管道的操作；「建立」是建構子，不畫在類別圖上。',
        terms: [{ name: '預約服務', kinds: ['class'] }, { name: '書目', kinds: ['class'] }, { name: '預約紀錄', kinds: ['class'] }, { name: '通知管道', kinds: ['interface', 'class'] }, { name: '預約順位', kinds: ['class'] }],
        members: memberBank(['書名：String', 'ISBN：String', '預約日期：Date', '預約(證號, ISBN)：String', '有可借的館藏()：boolean', '排定順位()：int', '寄出(收件人, 內容)', '建立(證號, ISBN)', '標記借出()']),
        multiplicities: ['1', '0..1', '0..*', '1..*'],
        fixed: [{ id: 'sa09-f-reserve', title: '「預約圖書」的循序圖', diagram: sequence({
          nodes: [['actor', '讀者'], ['lifeline', '服務', '預約服務'], ['lifeline', '書目', '書目'], ['lifeline', '預約', '預約紀錄'], ['lifeline', '通知', '通知管道']],
          messages: [['sync', '讀者', '服務', '預約(證號, ISBN)'], ['sync', '服務', '書目', '有可借的館藏()'], ['reply', '書目', '服務', '目前沒有'], ['create', '服務', '預約', '建立(證號, ISBN)'],
            ['sync', '服務', '預約', '排定順位()'], ['reply', '預約', '服務', '順位'], ['async', '服務', '通知', '寄出(預約順位)'], ['reply', '服務', '讀者', '預約成功']],
        }, 'q') }],
        starter: reserve(RESERVE_START),
        solution: reserve(),
        rules: ['class.message-operation'],
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：書目能說出有沒有可借的館藏', check: 'member', of: '書目', member: 'operation', name: '有可借的館藏', visibility: '+' },
          { id: 'R2', label: '需求 R2：預約紀錄能排定自己的順位', check: 'member', of: '預約紀錄', member: 'operation', name: '排定順位', visibility: '+' },
        ],
        mistakes: [
          { diagram: reserve({ ...RESERVE_FULL, 預約紀錄: RESERVE_START.預約紀錄 }), rule: 'class.message-operation', why: '漏了「排定順位()」：循序圖上有這則訊息，預約紀錄卻沒有這個操作。' },
          { diagram: reserve({ ...RESERVE_FULL, 書目: RESERVE_START.書目, 預約服務: [...RESERVE_FULL.預約服務, '+有可借的館藏()：boolean'] }), rule: 'R1', why: '「有可借的館藏()」是服務送給書目的，操作要放在接收者書目，不是送出者。' },
          { diagram: reserve({ ...RESERVE_FULL, 預約紀錄: [...RESERVE_START.預約紀錄, '-排定順位()：int'] }), rule: 'R2', why: '「排定順位()」畫成私有，服務就不能呼叫它。' },
          { diagram: reserve({ ...RESERVE_FULL, 預約紀錄: [...RESERVE_FULL.預約紀錄, '+建立(證號, ISBN)'] }), rule: 'distractor:member:建立(證號, ISBN)', why: '建立訊息是建構子，類別圖上通常不畫成操作。' },
        ],
      },
    ],
  },
};
