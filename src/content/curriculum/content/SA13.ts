import type { LessonContent } from '../schema';
import { classes, memberBank, type ClassLink } from '@/lib/model/build';
import type { ModelDiagram, ModelTerm } from '@/lib/model/types';

const code = String.raw;

/**
 * SA13 設計模式概覽. A program lesson with class diagrams (program-code beside model-diagram's MD3, as SA08 and SA11;
 * SA0_MODEL_DIAGRAM_CAPABILITY.md §14.1a item 1): what a pattern is, the three groups, Strategy, Observer, Factory
 * Method and Adapter with a class diagram and a program each, how the four languages write them, and over-design. It
 * builds on SA11 (dependency inversion, when not to abstract) and does not teach SOLID again. The examples use the
 * island's library; the exercises are one online shop's payments (ways to pay with an adapted old system, who hears of
 * a payment, the monthly statement), so no example shows an exercise's answer.
 *
 * What is whose rule (§14.1a, 3): section sa13-rules tells UML's rules, the lesson's own and the patterns apart. Some
 * checks follow what a change affects through the class diagram (MD6's impact).
 */

type Nodes = Parameters<typeof classes>[0]['nodes'];
const noun = (name: string): ModelTerm => ({ name, kinds: ['class'] });
/** A name the learner draws as an interface, an abstract class or (a mistake) a class. */
const face = (name: string): ModelTerm => ({ name, kinds: ['interface', 'abstract', 'class'] });
/** A list of relationships with one replaced (by its ends), or left out. */
const changed = (list: ClassLink[], from: string, to: string, ...by: ClassLink[]): ClassLink[] => list.flatMap(l => l[1] === from && l[2] === to ? by : [l]);

// ---- ways to pay: Strategy, with an adapter for the old wallet ---------------------------------------------------
const PAY_NODES: Nodes = [['class', '結帳服務', ['結帳(訂單)']], ['class', '信用卡付款'], ['class', '銀行轉帳'], ['class', '舊錢包系統', ['扣角(角數)：int']]];
const PAY_FACES: Nodes = [['interface', '付款方式', ['付款(金額)：boolean']], ['class', '錢包轉接器']];
const PAY_LINKS: ClassLink[] = [
  ['dependency', '結帳服務', '付款方式'], ['realization', '信用卡付款', '付款方式'], ['realization', '銀行轉帳', '付款方式'], ['realization', '錢包轉接器', '付款方式'],
  ['navigable', '錢包轉接器', '舊錢包系統', ['0..1', '1']],
];
const pay = (links: ClassLink[] = PAY_LINKS, faces: Nodes = PAY_FACES): ModelDiagram => classes({ nodes: [...PAY_NODES, ...faces], links });

// ---- who hears of a payment: Observer -----------------------------------------------------------------------------
const HEAR_DESK: Nodes[number] = ['class', '付款流程', ['付款(訂單)', '登記(觀察者)', '取消登記(觀察者)']];
const HEARERS: Nodes = [['class', '寄信通知'], ['class', '點數累計']];
const HEAR_FACE: Nodes[number] = ['interface', '付款觀察者', ['付款成功(訂單)']];
const HEAR_LINKS: ClassLink[] = [['navigable', '付款流程', '付款觀察者', ['1', '0..*']], ['realization', '寄信通知', '付款觀察者'], ['realization', '點數累計', '付款觀察者']];
const hear = (links: ClassLink[] = HEAR_LINKS, desk: Nodes[number] = HEAR_DESK, face_: Nodes[number] = HEAR_FACE): ModelDiagram => classes({ nodes: [desk, ...HEARERS, face_], links });

// ---- the monthly statement: Factory Method ------------------------------------------------------------------------
const BILL_JOB: Nodes[number] = ['abstract', '帳單工作', ['製作帳單(月份)', '建立文件()：文件 {abstract}']];
const BILL_REST: Nodes = [['class', '紙本帳單工作'], ['class', '網頁帳單工作'], ['interface', '文件', ['加上一行(文字)']], ['class', '紙本文件'], ['class', '網頁文件']];
const BILL_LINKS: ClassLink[] = [
  ['generalization', '紙本帳單工作', '帳單工作'], ['generalization', '網頁帳單工作', '帳單工作'], ['dependency', '帳單工作', '文件'],
  ['dependency', '紙本帳單工作', '紙本文件'], ['dependency', '網頁帳單工作', '網頁文件'], ['realization', '紙本文件', '文件'], ['realization', '網頁文件', '文件'],
];
const bill = (links: ClassLink[] = BILL_LINKS, job: Nodes[number] = BILL_JOB, rest: Nodes = BILL_REST): ModelDiagram => classes({ nodes: [job, ...rest], links });

export const SA13: LessonContent = {
  lessonId: 'SA13',
  motivation: '圖書館的查詢結果要能依書名、依出版年、依借閱次數排序；一本書還回來，預約的人、大廳的看板都要知道；催還通知有人要電子郵件，有人要簡訊；新接上的國家圖書館系統，呼叫的方法和我們的完全不同。這四個問題看起來沒有關係，但每一個都有很多系統遇過，而且解法早就有人整理好，還取了名字：Strategy、Observer、Factory Method、Adapter。這些有名字的解法稱為設計模式。這一課學怎麼看出問題屬於哪一個模式、怎麼用類別圖與程式寫出來、四種語言各有什麼更簡單的寫法，以及同樣重要的：什麼時候不要用。',
  sections: [
    {
      id: 'sa13-pattern', title: '什麼是設計模式',
      blocks: [
        { type: 'p', text: 'SA11 的原則告訴你設計要往哪個方向走：讓變更只動一個地方，規則不要認得細節。但知道方向，不等於知道路怎麼走。設計模式（design pattern）就是前人走出來的路：在某一種情況下反覆出現的問題，以及經過驗證的解法。最有名的整理是 1994 年出版的《Design Patterns》，四位作者 Gamma、Helm、Johnson、Vlissides 常被合稱為四人幫（Gang of Four，GoF），書中收了 23 個模式。' },
        { type: 'p', text: '模式不是可以複製貼上的程式碼，也不是程式庫。同一個模式在兩個系統裡，類別的名稱、數量與寫法都可能不同，相同的是它安排類別的方式。讀一個模式，看四件事：' },
        { type: 'table', head: ['看什麼', '意思', '以 Strategy 為例'], rows: [
          ['名稱', '大家共同的詞彙', '說「這裡用 Strategy」，同事就知道大概的結構'],
          ['問題', '什麼情況下會需要它', '同一件事有好幾種做法，要能替換'],
          ['解法', '有哪些角色、誰認得誰', '做法寫在介面後面，使用的一方只認得介面'],
          ['後果', '換到什麼、付出什麼', '加一種做法不必改舊程式；多了介面與好幾個小類別'],
        ] },
        { type: 'p', text: '四件事裡，最容易被跳過的是「問題」。背下 23 張類別圖沒有用處，因為不同的模式，圖可能長得幾乎一樣；決定用哪一個的，是你遇到了什麼問題。這一課的四個模式，都先講問題，再講解法。' },
        { type: 'callout', tone: 'note', title: '你已經用過好幾個了', text: 'SA11 把罰款的規則做成可以替換的物件，那是 Strategy。用 `for` 走過一個串列而不必知道它裡面怎麼存，背後是 Iterator。在瀏覽器裡用 `addEventListener` 登記按鈕的事件，是 Observer。許多模式已經變成語言與程式庫的一部分，認得出來，就看得懂它們為什麼那樣設計。' },
      ],
    },
    {
      id: 'sa13-groups', title: '三類模式：建立、結構、行為',
      blocks: [
        { type: 'p', text: 'GoF 依模式處理的問題，把它們分成三類。遇到問題時先問「麻煩出在哪裡」，就能先縮小範圍。' },
        { type: 'table', head: ['類別', '麻煩出在哪裡', '例子'], rows: [
          ['建立型（creational），5 個', '物件怎麼產生：不想到處寫死要建立哪一種', 'Factory Method、Abstract Factory、Builder、Prototype、Singleton'],
          ['結構型（structural），7 個', '物件怎麼組合：介面對不上，或要一層一層包起來', 'Adapter、Decorator、Facade、Composite、Proxy、Bridge、Flyweight'],
          ['行為型（behavioral），11 個', '物件怎麼分工與溝通：做法要能換，或有人要被通知', 'Strategy、Observer、Iterator、State、Template Method、Command 等'],
        ] },
        { type: 'p', text: '分類只是幫助尋找，不必為某個模式算哪一類爭論。真實的程式裡，幾個模式也常常一起出現：用一個工廠建立策略，再用轉接器把外面的系統包成其中一種策略，這一課的練習就會遇到。' },
        { type: 'p', text: '23 個模式裡，這一課仔細看四個，涵蓋三類，也是日常最常遇到的：行為型的 Strategy 與 Observer，建立型的 Factory Method，結構型的 Adapter。' },
      ],
    },
    {
      id: 'sa13-strategy', title: 'Strategy：同一件事，好幾種做法',
      blocks: [
        { type: 'p', text: '問題：查詢結果要能依書名、出版年或借閱次數排序，以後還會有別的。如果在查詢結果裡寫一串 if，每多一種排序就要回來改它；如果報表也要排序，又得再寫一串一樣的。' },
        { type: 'p', text: '解法：把「怎麼排」抽成介面，每種排法寫成一個類別。查詢結果只認得介面，由呼叫的人決定要交給它哪一種。' },
        { type: 'example', id: 'sa13-d-strategy' },
        { type: 'p', text: '三種角色各有名稱：使用做法的一方稱為情境（context），這裡是查詢結果；介面稱為策略（strategy）；三個類別是具體策略。查詢結果每次列印才收到一種排序方式，所以畫成相依；如果它把排序方式存成屬性，就會畫成單向關聯，兩種寫法都是 Strategy。' },
        { type: 'p', text: '程式寫起來常常比圖簡單得多。「排序方式」只有一個操作，所以不必真的寫三個類別：四種語言的標準程式庫，都允許把比較的方法直接傳給排序。下面的程式與上面的圖是同一個設計。' },
        { type: 'example', id: 'sa13-c-strategy' },
        { type: 'p', text: '後果：新增一種排序，只要多寫一個做法，`SearchResult` 一個字也不用改；每種做法也可以單獨測試。代價是呼叫的人得知道有哪些做法可以選，而且讀程式時，不能只看 `print` 就知道會怎麼排。' },
      ],
    },
    {
      id: 'sa13-observer', title: 'Observer：一個改變，通知很多人',
      blocks: [
        { type: 'p', text: '問題：一本書還回來，要寄信給預約的人，也要更新大廳的看板，以後可能還有別的。如果由還書櫃台一個一個呼叫，它就要認得每一個想知道的人，多一個、少一個都要改。' },
        { type: 'p', text: '解法：還書櫃台（被觀察的對象，subject）只保存一份名單，名單上的都實作同一個介面。想知道的人自己來登記，不想知道了就取消登記；書還回來時，櫃台把名單走一遍，逐一通知。' },
        { type: 'example', id: 'sa13-d-observer' },
        { type: 'example', id: 'sa13-c-observer' },
        { type: 'p', text: '第二本書還回來時看板已經取消登記，所以只有預約的人收到通知；`ReturnDesk` 從頭到尾不知道有「看板」這種東西。SA12 的事件驅動是同一個想法，放大到系統之間。兩者的差別要分清楚：' },
        { type: 'table', head: ['', 'Observer 模式', '事件驅動（SA12）'], rows: [
          ['範圍', '同一個程式裡的物件', '不同的服務，中間隔著佇列'],
          ['什麼時候通知', '當場逐一呼叫，全部做完才繼續', '放進佇列就繼續，對方之後再處理'],
          ['對方出錯或很慢', '通知的一方會一起等，也可能一起出錯', '事件留在佇列裡，不受影響'],
        ] },
        { type: 'p', text: '三個常見的錯誤：忘了取消登記，物件明明不用了，名單上還記著它，記憶體就放不掉（在 C++ 更糟：物件已經消滅，名單上還留著它的位址）；把「誰先收到」當成保證，換個登記的順序程式就壞了；在被通知的時候又去改同一份資料，結果通知引起通知，停不下來。' },
      ],
    },
    {
      id: 'sa13-factory', title: 'Factory Method：流程固定，材料由子類別決定',
      blocks: [
        { type: 'p', text: '問題：催還讀者的流程都一樣，建立一則訊息、加上稱呼、加上逾期幾天，再送出。但訊息有電子郵件與簡訊兩種。流程裡總有一行要建立訊息，只要寫成 `new EmailMessage()`，這個流程就只能寄電子郵件了。' },
        { type: 'p', text: '解法：把「建立訊息」那一行抽成一個操作，父類別只宣告它，由子類別決定要建立哪一種。這個負責建立物件的操作，就是工廠方法（factory method）。' },
        { type: 'example', id: 'sa13-d-factory' },
        { type: 'p', text: '看圖上誰認得誰：催還工作只認得訊息這個介面，完全不知道有郵件與簡訊；認得具體訊息的，只有對應的子類別。以後要多一種「應用程式推播」，新增一個子類別與一種訊息就好。' },
        { type: 'example', id: 'sa13-c-factory' },
        { type: 'p', text: 'C++ 與 Java 的寫法和圖一樣。Python 與 JavaScript 的類別或函式可以直接當成參數傳進去，所以不必為了「建立哪一種」特地寫一層子類別：把建立的方法當成參數就好。這時候它看起來就像一個專門負責建立的 Strategy。' },
        { type: 'callout', tone: 'warning', title: '「工廠」有好幾種，不要混用', text: '一個函式收到 "email" 就建立郵件訊息、收到 "sms" 就建立簡訊訊息，許多人也叫它工廠，這通常稱為簡單工廠（simple factory），不在 GoF 的 23 個模式裡。它把 if 集中到一個地方，已經很有用；但多一種訊息時，還是要回來改那個函式。Factory Method 靠的是子類別覆寫，不必改舊的程式。Abstract Factory 又是另一個：一次建立一整組互相搭配的物件。和別人討論時，說清楚是哪一種。' },
      ],
    },
    {
      id: 'sa13-adapter', title: 'Adapter：介面對不上，中間加一個轉接頭',
      blocks: [
        { type: 'p', text: '問題：查書畫面需要一個「書目來源」，用書號查出書名與年份。國家圖書館提供查詢的系統，但它只收沒有連字號的數字，回傳的是用分號隔開的一串文字，而且不是我們寫的，不能改。' },
        { type: 'p', text: '出國時插座的形狀不同，你不會去改牆壁，也不會剪掉電器的插頭，而是在中間加一個轉接頭。Adapter 就是這個轉接頭：寫一個類別，對內實作我們要的介面，對外呼叫那個不能改的系統，把兩邊的說法互相翻譯。' },
        { type: 'example', id: 'sa13-d-adapter' },
        { type: 'example', id: 'sa13-c-adapter' },
        { type: 'p', text: '後果：國家圖書館的系統改版，只有轉接器要改；改用別家的資料，就再寫一個轉接器。注意轉接器只負責翻譯，不要順便加上「查過的先記下來」「一天只能查一百次」之類的功能。和它容易混淆的還有兩個，都是把東西包起來，目的不同：' },
        { type: 'table', head: ['模式', '包起來之後', '目的'], rows: [
          ['Adapter', '介面變了，做的事一樣', '讓介面對不上的東西可以一起用'],
          ['Decorator', '介面一樣，多做了一些事', '在不改原本類別的情況下加功能，例如加上紀錄'],
          ['Facade', '很多個物件，變成一個簡單的介面', '讓複雜的系統容易使用'],
        ] },
      ],
    },
    {
      id: 'sa13-languages', title: '四種語言的慣用寫法',
      blocks: [
        { type: 'p', text: 'GoF 的書用 C++ 與 Smalltalk 寫成，那個年代的 C++ 還沒有 lambda，所以很多模式都要用類別與繼承才做得到。現在的語言可以把函式當成值傳來傳去，有些模式只剩下一行。照著書上的類別圖，用 Python 寫出五個類別，反而是不懂這個語言。' },
        { type: 'table', head: ['模式', 'C++', 'Java', 'Python、JavaScript'], rows: [
          ['Strategy', '抽象類別，或 `std::function` 與 lambda', '只有一個操作的介面，用 lambda 實作，例如 `Comparator`', '直接傳函式，例如 `sorted` 的 `key`、`sort` 的比較函式'],
          ['Observer', '存指標的串列，要注意物件還在不在', '存介面的串列（listener）', '存函式的串列；瀏覽器有 `addEventListener`'],
          ['Factory Method', '抽象操作，傳回 `std::unique_ptr`', '抽象操作，或傳入 `Supplier`', '類別或函式本身就能傳進去，由對方呼叫'],
          ['Adapter', '繼承介面，裡面存一個參考', '實作介面，裡面存一個物件', '不必宣告介面，只要有對方會呼叫的方法'],
        ] },
        { type: 'p', text: '最後一格是因為 Python 與 JavaScript 採用鴨子型別（duck typing）：不檢查物件是哪一種類別，只要呼叫的方法存在就能用。方便的另一面是，少寫一個方法要到執行時才會發現，C++ 與 Java 則在編譯時就會擋下來。' },
        { type: 'callout', tone: 'tip', title: '介面只有一個操作，就想想函式', text: '策略的介面、觀察者的介面、工廠方法，常常都只有一個操作。只有一個操作、又不需要記住任何資料的物件，其實就是一個函式。如果要記住資料（例如折扣的百分比），或是有兩個以上的操作要一起換，類別就比較清楚。' },
      ],
    },
    {
      id: 'sa13-choose', title: '選一個模式，或者不要用',
      blocks: [
        { type: 'p', text: '選模式的順序是：先說出問題，再找模式，最後確認後果划不划算。下表是這一課的四個模式。' },
        { type: 'table', head: ['你說出的問題', '考慮的模式'], rows: [
          ['同一件事有好幾種做法，要能替換', 'Strategy'],
          ['一件事發生之後，好幾個對象要知道，而且名單會變', 'Observer'],
          ['流程固定，但其中要建立的物件有好幾種', 'Factory Method'],
          ['有現成的東西可以用，但呼叫的方法和我們要的不同', 'Adapter'],
        ] },
        { type: 'p', text: '學會模式之後最常犯的錯，是到處都想用。下面這張圖是某人設計的「計算罰款」：有策略、有工廠、也有介面，合乎 UML，也符合相依反轉。可是圖書館的罰款只有一種算法，一天五元。' },
        { type: 'example', id: 'sa13-d-overdone' },
        { type: 'p', text: '為了一個乘法，多出四個類別與介面。想知道罰款怎麼算，要一路打開四個檔案才找得到；想改成一天六元，也沒有比較容易。這稱為過度設計（over-engineering）：為了想像中的變化，現在就付出複雜的代價。常見的徵兆有：' },
        { type: 'list', items: [
          '一個介面只有一個實作，也說不出第二個會是什麼。',
          '類別的名稱說不出它做什麼，例如 AbstractStrategyFactoryManager。',
          '加一個欄位，要改六個檔案，其中五個只是把它往下傳。',
          '問「為什麼這裡要用這個模式」，答案是「這樣比較有彈性」，卻說不出是對哪一種變化有彈性。',
        ] },
        { type: 'p', text: 'SA11 的建議在這裡同樣適用：先寫最直接的程式，等第二種、第三種做法真的出現，再重構成模式。反過來，改的時候如果每次都痛在同一個地方，就是模式該出場的時候。' },
        { type: 'callout', tone: 'warning', title: 'Singleton 要特別小心', text: 'Singleton 保證一個類別只有一個物件，而且到處都拿得到。因為簡單，它往往是初學者最先學會、也最常誤用的模式。「到處都拿得到」就是全域變數：任何地方都可能改它，測試時也換不掉。大多數的時候，在程式的進入點建立一個物件，再傳給需要的人就夠了。' },
      ],
    },
    {
      id: 'sa13-rules', title: 'UML 的規定、本課的規則與模式',
      blocks: [
        { type: 'p', text: '本課的類別圖沿用 SA08 與 SA11 的子集。GoF 的書比 UML 早出版，書上用的是另一種記法（OMT），所以在別的地方看到的圖，符號可能不同。網站檢查時，標成「UML 的規定」的在任何地方都成立，標成「本課的規則」的是本站加上的限制，寫在「需求」裡的則是題目要的設計。' },
        { type: 'table', head: ['檢查的項目', '屬於', '說明'], rows: [
          ['類別到介面用實作，類別到父類別用繼承', 'UML 的規定', '介面不能反過來實作類別'],
          ['抽象的操作只放在抽象類別或介面裡', 'UML 的規定', '工廠方法在父類別裡是抽象的'],
          ['介面與抽象的操作，實作或覆寫的類別不必重複畫', '本課的規則', 'UML 允許畫出來；範例為了對照會畫，練習不必畫'],
          ['建立物件畫成相依', '本課的規則', 'UML 還可以在相依上標「create」，本課不標'],
          ['用了哪一個模式', '題目的需求', 'UML 沒有規定模式，圖上也不會寫出模式的名稱'],
        ] },
        { type: 'p', text: '有些需求的說法是「換掉甲時，乙不受影響」。網站會沿著圖上的依賴往回找：繼承、實作、相依與單向關聯，都是箭頭的起點依賴終點，所以從甲倒著走，走得到的類別就是可能受影響的。這是從圖推出來的，說的是應該檢查，不是一定要改。' },
      ],
    },
  ],
  examples: [
    {
      id: 'sa13-c-strategy', title: 'Strategy：把排序的方式傳進去', description: '三本書依書名（title）、出版年由新到舊（newest）與借閱次數由多到少（popular）排列。查詢結果（SearchResult）收到什麼排序方式，就用什麼方式排。',
      output: 'title: Algorithms Compilers Databases\nnewest: Databases Algorithms Compilers\npopular: Algorithms Databases Compilers',
      code: {
        'C++': code`#include <algorithm>
#include <functional>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

struct Book {
    std::string title;
    int year, loans;
};

// 策略：a 要不要排在 b 的前面。只有一個操作，所以用函式，不必寫抽象類別
using SortOrder = std::function<bool(const Book&, const Book&)>;

class SearchResult {
public:
    explicit SearchResult(std::vector<Book> books) : books_(std::move(books)) {}

    void print(const std::string& name, const SortOrder& before) const {
        std::vector<Book> sorted = books_;
        std::sort(sorted.begin(), sorted.end(), before);  // 不知道、也不必知道怎麼排
        std::cout << name << ":";
        for (const Book& b : sorted) std::cout << " " << b.title;
        std::cout << "\n";
    }

private:
    std::vector<Book> books_;
};

int main() {
    const SearchResult result({{"Databases", 2019, 25}, {"Algorithms", 2011, 40}, {"Compilers", 2006, 12}});
    result.print("title", [](const Book& a, const Book& b) { return a.title < b.title; });
    result.print("newest", [](const Book& a, const Book& b) { return a.year > b.year; });
    result.print("popular", [](const Book& a, const Book& b) { return a.loans > b.loans; });
    return 0;
}`,
        Java: code`import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

record Book(String title, int year, int loans) {}

class SearchResult {
    private final List<Book> books;

    SearchResult(List<Book> books) {
        this.books = books;
    }

    void print(String name, Comparator<Book> order) {  // Comparator 就是程式庫準備好的策略介面
        List<Book> sorted = new ArrayList<>(books);
        sorted.sort(order);  // 不知道、也不必知道怎麼排
        StringBuilder line = new StringBuilder(name + ":");
        for (Book b : sorted) line.append(" ").append(b.title());
        System.out.println(line);
    }
}

public class Main {
    public static void main(String[] args) {
        SearchResult result = new SearchResult(List.of(
            new Book("Databases", 2019, 25), new Book("Algorithms", 2011, 40), new Book("Compilers", 2006, 12)));
        result.print("title", Comparator.comparing(Book::title));
        result.print("newest", (a, b) -> b.year() - a.year());
        result.print("popular", (a, b) -> b.loans() - a.loans());
    }
}`,
        Python: code`class Book:
    def __init__(self, title, year, loans):
        self.title = title
        self.year = year
        self.loans = loans


class SearchResult:
    def __init__(self, books):
        self.books = books

    def print(self, name, order):  # order 是函式：收到一本書，傳回排序的依據
        titles = [book.title for book in sorted(self.books, key=order)]
        print(f"{name}:", *titles)


# 三種策略：三個函式
def by_title(book):
    return book.title


def newest(book):
    return -book.year


def popular(book):
    return -book.loans


result = SearchResult([Book("Databases", 2019, 25), Book("Algorithms", 2011, 40), Book("Compilers", 2006, 12)])
result.print("title", by_title)
result.print("newest", newest)
result.print("popular", popular)`,
        JavaScript: code`class SearchResult {
  constructor(books) {
    this.books = books;
  }

  print(name, order) {  // order 是函式：傳回負數表示 a 排在前面
    const titles = [...this.books].sort(order).map(book => book.title);
    console.log(name + ": " + titles.join(" "));
  }
}

// 三種策略：三個函式
const byTitle = (a, b) => (a.title < b.title ? -1 : 1);
const newest = (a, b) => b.year - a.year;
const popular = (a, b) => b.loans - a.loans;

const result = new SearchResult([
  { title: "Databases", year: 2019, loans: 25 },
  { title: "Algorithms", year: 2011, loans: 40 },
  { title: "Compilers", year: 2006, loans: 12 },
]);
result.print("title", byTitle);
result.print("newest", newest);
result.print("popular", popular);`,
      },
    },
    {
      id: 'sa13-c-observer', title: 'Observer：登記、通知、取消登記', description: '預約通知（notice）與大廳看板（screen）向還書櫃台（ReturnDesk）登記。第一本書 B7 還回來，兩個都收到；看板取消登記之後，第二本書 B9 只有預約通知收到。',
      output: 'notice: B7 is back\nscreen: B7 is on the shelf\nnotice: B9 is back',
      code: {
        'C++': code`#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

class ReturnObserver {  // 介面：想知道有書歸還的人
public:
    virtual ~ReturnObserver() = default;
    virtual void onReturned(const std::string& barcode) = 0;
};

class ReturnDesk {  // 被觀察的對象：只認得介面
public:
    void attach(ReturnObserver* o) { observers_.push_back(o); }
    void detach(ReturnObserver* o) {
        observers_.erase(std::remove(observers_.begin(), observers_.end(), o), observers_.end());
    }
    void returned(const std::string& barcode) {
        for (ReturnObserver* o : observers_) o->onReturned(barcode);
    }

private:
    std::vector<ReturnObserver*> observers_;  // 只記住位址：物件消滅之前，一定要先取消登記
};

class ReservationNotice : public ReturnObserver {
public:
    void onReturned(const std::string& barcode) override { std::cout << "notice: " << barcode << " is back\n"; }
};
class LobbyScreen : public ReturnObserver {
public:
    void onReturned(const std::string& barcode) override { std::cout << "screen: " << barcode << " is on the shelf\n"; }
};

int main() {
    ReturnDesk desk;
    ReservationNotice notice;
    LobbyScreen screen;
    desk.attach(&notice);
    desk.attach(&screen);
    desk.returned("B7");
    desk.detach(&screen);  // 大廳關燈了
    desk.returned("B9");
    return 0;
}`,
        Java: code`import java.util.ArrayList;
import java.util.List;

interface ReturnObserver {  // 介面：想知道有書歸還的人
    void onReturned(String barcode);
}

class ReturnDesk {  // 被觀察的對象：只認得介面
    private final List<ReturnObserver> observers = new ArrayList<>();

    void attach(ReturnObserver o) { observers.add(o); }
    void detach(ReturnObserver o) { observers.remove(o); }
    void returned(String barcode) {
        for (ReturnObserver o : observers) o.onReturned(barcode);
    }
}

class ReservationNotice implements ReturnObserver {
    @Override public void onReturned(String barcode) { System.out.println("notice: " + barcode + " is back"); }
}

class LobbyScreen implements ReturnObserver {
    @Override public void onReturned(String barcode) { System.out.println("screen: " + barcode + " is on the shelf"); }
}

public class Main {
    public static void main(String[] args) {
        ReturnDesk desk = new ReturnDesk();
        ReturnObserver notice = new ReservationNotice();
        ReturnObserver screen = new LobbyScreen();
        desk.attach(notice);
        desk.attach(screen);
        desk.returned("B7");
        desk.detach(screen);  // 大廳關燈了
        desk.returned("B9");
    }
}`,
        Python: code`class ReturnDesk:  # 被觀察的對象：名單上都是函式
    def __init__(self):
        self.observers = []

    def attach(self, observer):
        self.observers.append(observer)

    def detach(self, observer):
        self.observers.remove(observer)

    def returned(self, barcode):
        for observer in self.observers:
            observer(barcode)


def reservation_notice(barcode):
    print(f"notice: {barcode} is back")


def lobby_screen(barcode):
    print(f"screen: {barcode} is on the shelf")


desk = ReturnDesk()
desk.attach(reservation_notice)
desk.attach(lobby_screen)
desk.returned("B7")
desk.detach(lobby_screen)  # 大廳關燈了
desk.returned("B9")`,
        JavaScript: code`class ReturnDesk {  // 被觀察的對象：名單上都是函式
  constructor() {
    this.observers = [];
  }
  attach(observer) {
    this.observers.push(observer);
  }
  detach(observer) {
    this.observers = this.observers.filter(o => o !== observer);
  }
  returned(barcode) {
    for (const observer of this.observers) observer(barcode);
  }
}

const reservationNotice = barcode => console.log("notice: " + barcode + " is back");
const lobbyScreen = barcode => console.log("screen: " + barcode + " is on the shelf");

const desk = new ReturnDesk();
desk.attach(reservationNotice);
desk.attach(lobbyScreen);
desk.returned("B7");
desk.detach(lobbyScreen);  // 要交同一個函式，才找得到它
desk.returned("B9");`,
      },
    },
    {
      id: 'sa13-c-factory', title: 'Factory Method：由子類別決定建立哪一種訊息', description: '催還的流程（run）只寫一次：建立訊息、加上稱呼、加上逾期天數、印出來。電子郵件與簡訊各自決定要建立哪一種訊息。',
      output: 'email: Subject: Overdue / Hi lin / 5 days late\nsms: Hi lin; 5 days late',
      code: {
        'C++': code`#include <iostream>
#include <memory>
#include <string>

class Message {  // 介面：要被建立的東西
public:
    virtual ~Message() = default;
    virtual void add(const std::string& line) = 0;
    virtual std::string text() const = 0;
};
class EmailMessage : public Message {
public:
    void add(const std::string& line) override { body_ += " / " + line; }
    std::string text() const override { return "email: Subject: Overdue" + body_; }

private:
    std::string body_;
};
class SmsMessage : public Message {
public:
    void add(const std::string& line) override { body_ += (body_.empty() ? "" : "; ") + line; }
    std::string text() const override { return "sms: " + body_; }

private:
    std::string body_;
};

class OverdueJob {  // 流程固定，建立哪一種訊息由子類別決定
public:
    virtual ~OverdueJob() = default;
    void run(const std::string& reader, int days) const {
        const std::unique_ptr<Message> message = createMessage();
        message->add("Hi " + reader);
        message->add(std::to_string(days) + " days late");
        std::cout << message->text() << "\n";
    }

protected:
    virtual std::unique_ptr<Message> createMessage() const = 0;  // 工廠方法
};
class EmailJob : public OverdueJob {
protected:
    std::unique_ptr<Message> createMessage() const override { return std::make_unique<EmailMessage>(); }
};
class SmsJob : public OverdueJob {
protected:
    std::unique_ptr<Message> createMessage() const override { return std::make_unique<SmsMessage>(); }
};

int main() {
    EmailJob().run("lin", 5);
    SmsJob().run("lin", 5);
    return 0;
}`,
        Java: code`interface Message {  // 介面：要被建立的東西
    void add(String line);
    String text();
}

class EmailMessage implements Message {
    private String body = "";
    @Override public void add(String line) { body += " / " + line; }
    @Override public String text() { return "email: Subject: Overdue" + body; }
}

class SmsMessage implements Message {
    private String body = "";
    @Override public void add(String line) { body += (body.isEmpty() ? "" : "; ") + line; }
    @Override public String text() { return "sms: " + body; }
}

abstract class OverdueJob {  // 流程固定，建立哪一種訊息由子類別決定
    void run(String reader, int days) {
        Message message = createMessage();
        message.add("Hi " + reader);
        message.add(days + " days late");
        System.out.println(message.text());
    }

    protected abstract Message createMessage();  // 工廠方法
}

class EmailJob extends OverdueJob {
    @Override protected Message createMessage() { return new EmailMessage(); }
}

class SmsJob extends OverdueJob {
    @Override protected Message createMessage() { return new SmsMessage(); }
}

public class Main {
    public static void main(String[] args) {
        new EmailJob().run("lin", 5);
        new SmsJob().run("lin", 5);
    }
}`,
        Python: code`class EmailMessage:
    def __init__(self):
        self.lines = ["Subject: Overdue"]

    def add(self, line):
        self.lines.append(line)

    def text(self):
        return "email: " + " / ".join(self.lines)


class SmsMessage:
    def __init__(self):
        self.lines = []

    def add(self, line):
        self.lines.append(line)

    def text(self):
        return "sms: " + "; ".join(self.lines)


# 類別本身就能當參數：呼叫它就會建立物件，不必為了建立寫子類別
def overdue_job(create_message, reader, days):
    message = create_message()
    message.add(f"Hi {reader}")
    message.add(f"{days} days late")
    print(message.text())


overdue_job(EmailMessage, "lin", 5)
overdue_job(SmsMessage, "lin", 5)`,
        JavaScript: code`class EmailMessage {
  constructor() {
    this.lines = ["Subject: Overdue"];
  }
  add(line) {
    this.lines.push(line);
  }
  text() {
    return "email: " + this.lines.join(" / ");
  }
}

class SmsMessage {
  constructor() {
    this.lines = [];
  }
  add(line) {
    this.lines.push(line);
  }
  text() {
    return "sms: " + this.lines.join("; ");
  }
}

// 把「怎麼建立」當成函式傳進來，不必為了建立寫子類別
function overdueJob(createMessage, reader, days) {
  const message = createMessage();
  message.add("Hi " + reader);
  message.add(days + " days late");
  console.log(message.text());
}

overdueJob(() => new EmailMessage(), "lin", 5);
overdueJob(() => new SmsMessage(), "lin", 5);`,
      },
    },
    {
      id: 'sa13-c-adapter', title: 'Adapter：把國家圖書館的系統接進來', description: '國家圖書館（NationalLibrary）只收沒有連字號的數字，找到時回傳「書名;年份」，找不到時回傳空字串。轉接器把它變成我們要的樣子（find）：收有連字號的書號，回傳「書名 (年份)」或 not found。',
      output: '11-122: Compilers (2006)\n99-000: not found',
      code: {
        'C++': code`#include <iostream>
#include <string>

class NationalLibrary {  // 別人寫的，不能改
public:
    std::string query(const std::string& digits) const { return digits == "11122" ? "Compilers;2006" : ""; }
};

class BookSource {  // 介面：我們的程式要的樣子
public:
    virtual ~BookSource() = default;
    virtual std::string find(const std::string& number) const = 0;
};

class NationalLibraryAdapter : public BookSource {  // 轉接器：只負責翻譯
public:
    explicit NationalLibraryAdapter(const NationalLibrary& library) : library_(library) {}

    std::string find(const std::string& number) const override {
        std::string digits;
        for (char c : number) if (c != '-') digits += c;
        const std::string row = library_.query(digits);
        if (row.empty()) return "not found";
        const std::size_t cut = row.find(';');
        return row.substr(0, cut) + " (" + row.substr(cut + 1) + ")";
    }

private:
    const NationalLibrary& library_;
};

void show(const BookSource& source, const std::string& number) {  // 只認得我們的介面
    std::cout << number << ": " << source.find(number) << "\n";
}

int main() {
    const NationalLibrary library;
    const NationalLibraryAdapter source(library);
    show(source, "11-122");
    show(source, "99-000");
    return 0;
}`,
        Java: code`class NationalLibrary {  // 別人寫的，不能改
    String query(String digits) { return digits.equals("11122") ? "Compilers;2006" : ""; }
}

interface BookSource {  // 介面：我們的程式要的樣子
    String find(String number);
}

class NationalLibraryAdapter implements BookSource {  // 轉接器：只負責翻譯
    private final NationalLibrary library;

    NationalLibraryAdapter(NationalLibrary library) {
        this.library = library;
    }

    @Override public String find(String number) {
        String row = library.query(number.replace("-", ""));
        if (row.isEmpty()) return "not found";
        String[] parts = row.split(";");
        return parts[0] + " (" + parts[1] + ")";
    }
}

public class Main {
    static void show(BookSource source, String number) {  // 只認得我們的介面
        System.out.println(number + ": " + source.find(number));
    }

    public static void main(String[] args) {
        BookSource source = new NationalLibraryAdapter(new NationalLibrary());
        show(source, "11-122");
        show(source, "99-000");
    }
}`,
        Python: code`class NationalLibrary:  # 別人寫的，不能改
    def query(self, digits):
        return "Compilers;2006" if digits == "11122" else ""


class NationalLibraryAdapter:  # 轉接器：只負責翻譯。不必宣告介面，有 find 就能用
    def __init__(self, library):
        self.library = library

    def find(self, number):
        row = self.library.query(number.replace("-", ""))
        if row == "":
            return "not found"
        title, year = row.split(";")
        return f"{title} ({year})"


def show(source, number):  # 只要 source 有 find 就好
    print(f"{number}: {source.find(number)}")


source = NationalLibraryAdapter(NationalLibrary())
show(source, "11-122")
show(source, "99-000")`,
        JavaScript: code`class NationalLibrary {  // 別人寫的，不能改
  query(digits) {
    return digits === "11122" ? "Compilers;2006" : "";
  }
}

class NationalLibraryAdapter {  // 轉接器：只負責翻譯。不必宣告介面，有 find 就能用
  constructor(library) {
    this.library = library;
  }
  find(number) {
    const row = this.library.query(number.replaceAll("-", ""));
    if (row === "") return "not found";
    const [title, year] = row.split(";");
    return title + " (" + year + ")";
  }
}

function show(source, number) {  // 只要 source 有 find 就好
  console.log(number + ": " + source.find(number));
}

const source = new NationalLibraryAdapter(new NationalLibrary());
show(source, "11-122");
show(source, "99-000");`,
      },
    },
  ],
  quiz: [
    {
      id: 'sa13-q-what', prompt: '同事說：「這裡用 Observer。」關於設計模式，下列哪一個說法正確？',
      options: ['他的意思是匯入一個叫做 Observer 的程式庫', '他用一個名稱，說明了一種安排物件的方式，程式碼還是要依情況自己寫', '照著書上的類別圖一字不差地寫，才算用了這個模式', '用了模式的程式一定比沒有用的好，所以不必再討論'],
      answer: 1, explanation: '模式是有名字的解法，最大的用處之一就是讓大家用一個詞說清楚一種設計。它不是程式庫，雖然有些程式庫裡看得到它；類別的名稱、數量與寫法可以不同，換一種語言甚至只剩一個函式；每個模式都有代價，用之前要說得出是為了哪一個問題。',
    },
    {
      id: 'sa13-q-groups', prompt: '產生報表的程式有三個地方寫著 `new PdfFile()`。現在要支援另外兩種檔案，希望不要在流程裡寫死要產生哪一種。這是哪一類模式處理的問題？',
      options: ['行為型，因為產生報表是一種行為', '結構型，因為報表裡有標題、表格等結構', '三類都不是，這只是要多寫幾個 if', '建立型，因為麻煩出在物件由誰、怎麼建立'],
      answer: 3, explanation: '問題是「要建立哪一種物件」不想寫死在流程裡，正是建立型模式（例如 Factory Method）處理的。分類看的是麻煩出在哪裡，不是字面：每一段程式都有行為，也都有結構。多寫 if 可以暫時解決，但三個地方都要改，以後每多一種再改三處。',
    },
    {
      id: 'sa13-q-strategy', prompt: '運費的類別裡，`fee`、`days` 與 `label` 三個方法都有下面這樣的判斷。之後還會增加「冷藏」與「海外」。最適合的改法是什麼？',
      code: { language: 'Java', text: code`int fee(int weight) {
    if (mode.equals("post")) return 60 + weight * 5;
    if (mode.equals("courier")) return 120;
    return 0;  // 自取
}` },
      options: ['每種運送方式寫成一個類別，實作同一個有三個操作的介面', '把三個方法合併成一個，只判斷一次，用陣列傳回三個結果', '用 Observer，讓每種運送方式登記之後接收通知', '在三個方法的最後都加上一行註解，提醒後面的人記得一起改'],
      answer: 0, explanation: '同一件事（運送）有好幾種做法，而且會增加，是 Strategy。費用、天數與標籤要一起換，所以介面有三個操作，每種運送方式自己負責三件事，加一種就多一個類別。合併成一個方法只是把三串 if 變成一串更長的；沒有任何事需要「通知很多人」；註解擋不住漏改。',
    },
    {
      id: 'sa13-q-direction', prompt: '畫成類別圖時，Strategy 的哪一個角色「不應該」認得哪一個角色？',
      options: ['具體策略不應該認得策略的介面', '策略的介面不應該有任何操作', '使用做法的情境，不應該認得具體策略', '呼叫的人不應該知道有哪些具體策略'],
      answer: 2, explanation: '情境只認得介面，加一種做法時才不必改它：這就是這個模式的重點。具體策略要實作介面，當然認得它；介面至少要有一個操作，情境才有東西可以呼叫；總要有人選擇要用哪一種，呼叫的人知道有哪些策略是正常的。',
    },
    {
      id: 'sa13-q-detach', prompt: '本課的 JavaScript 版 `ReturnDesk` 執行下面的程式，會印出什麼？',
      code: { language: 'JavaScript', text: code`const desk = new ReturnDesk();
desk.attach(code => console.log("A " + code));
desk.detach(code => console.log("A " + code));
desk.returned("B7");` },
      options: ['什麼都不印，因為登記之後又取消了', '印出 A B7，因為兩個箭頭函式是不同的物件，取消登記找不到它', '印出兩次 A B7，因為 `detach` 又多登記了一個', '發生錯誤，因為不能取消登記一個箭頭函式'],
      answer: 1, explanation: '`detach` 用 `!==` 比較，內容一樣的兩個箭頭函式仍然是兩個不同的物件，所以名單上的那一個沒有被移除。要取消登記，就要先把函式存進變數，登記與取消都交同一個；瀏覽器的 `removeEventListener` 也是這樣。`filter` 找不到時不會出錯，也不會加東西，這種忘了移除的錯誤因此很難發現。',
    },
    {
      id: 'sa13-q-observer-cost', prompt: '付款成功後，用本課的 Observer 通知三個觀察者，其中「寄信通知」要花五秒才寄完。會發生什麼事？',
      options: ['付款流程要等它寄完，才能通知下一個並繼續', '付款流程馬上繼續，信在背景慢慢寄', '其他兩個觀察者會先收到，最慢的自動排到最後', '五秒之內沒有寄完，這個觀察者會自動取消登記'],
      answer: 0, explanation: 'Observer 是同一個程式裡的普通呼叫，一個做完才做下一個，所以付款流程會被拖住五秒。要讓它馬上繼續，得另外想辦法，例如 SA12 的佇列。名單照登記的順序走，不會依快慢排序；也沒有人替你計時或移除。',
    },
    {
      id: 'sa13-q-factory', prompt: '下面的 Python 函式，算不算 GoF 的 Factory Method？',
      code: { language: 'Python', text: code`def create_message(kind):
    if kind == "email":
        return EmailMessage()
    return SmsMessage()` },
      options: ['算，只要會建立物件的函式都是 Factory Method', '算，因為它把建立的程式集中到一個地方', '不算，它是簡單工廠；Factory Method 由子類別覆寫來決定建立哪一種', '不算，因為 Python 沒有介面，不能使用設計模式'],
      answer: 2, explanation: '這個函式依參數選擇要建立哪一種，通常稱為簡單工廠：它很實用，但多一種訊息時要回來改它。Factory Method 把建立的動作留給子類別覆寫，舊的程式不必動。只因為「會建立物件」或「集中到一個地方」就叫 Factory Method，會讓人誤以為加一種不用改。Python 照樣可以用模式，只是寫法常常更短。',
    },
    {
      id: 'sa13-q-wrap', prompt: '下列四個類別都把另一個物件包在裡面。哪一個是 Adapter？',
      options: ['`LoggedSource`：介面和書目來源一樣，多了把每次查詢記下來', '`LibraryDesk`：把查書、借書、通知三個物件包成一個簡單的 `borrow`', '`CachedSource`：介面和書目來源一樣，查過的直接從記憶體回答', '`MapService`：把外國地圖系統的英里與英文欄位，轉成我們的介面要的公里與中文欄位'],
      answer: 3, explanation: 'Adapter 的目的是翻譯：做的事不變，把對不上的介面轉成我們要的。`LoggedSource` 介面不變、多做一件事，是 Decorator；`CachedSource` 介面不變、替原本的物件擋下一些呼叫，常稱為 Proxy；`LibraryDesk` 把好幾個物件變成一個簡單的介面，是 Facade。',
    },
    {
      id: 'sa13-q-idiom', prompt: '用 Python 寫「依不同的方式排序」，有人寫了一個抽象類別 `SortStrategy` 與三個只有一個方法的子類別。最好的建議是什麼？',
      options: ['這樣才是正確的 Strategy，GoF 的書就是這樣寫的', '改成三個函式，直接傳給 `sorted` 的 `key`，這仍然是 Strategy', '改成一個函式，裡面用 if 判斷要用哪一種排序', '三個子類別改成 Singleton，避免建立太多物件'],
      answer: 1, explanation: '只有一個操作、又不必記住資料的物件，在 Python 裡用函式就夠了，做法依然可以替換，所以仍然是 Strategy。GoF 的寫法受限於當時的語言，照抄反而囉嗦。改成 if 又回到每加一種就要改的老問題。Singleton 和這個問題無關，也沒有建立太多物件。',
    },
    {
      id: 'sa13-q-overdone', prompt: '學校的小程式要把攝氏換成華氏，只有一條公式，沒有人提過別的需求。同事建議：「用 Strategy，以後要換公式才有彈性。」你怎麼回答？',
      options: ['同意，愈早加上模式，以後愈省事', '同意，不過用 Factory Method 更好，連物件也不必自己建立', '不同意，設計模式只能用在大型的系統', '不同意，公式不會有第二種，直接寫成一個函式，真的需要時再改'],
      answer: 3, explanation: '說不出會有哪一種變化，多一個介面只是多一層要讀的程式，這就是過度設計。寫成函式，呼叫的人本來就只認得函式的名稱，哪天公式真的要換也只改一處。換一個模式還是一樣沒有必要；要不要用看的是問題，不是系統的大小，小程式遇到會替換的做法時，一樣可以用。',
    },
  ],
  exercises: [
    {
      id: 'sa13-e-payment', title: '線上商店的付款程式',
      statement: '替線上商店寫付款的程式，把這一課的三個模式用在一起。（一）付款方式有三種，各有自己的算法，以後還會增加，請用 Strategy：card 是信用卡，手續費是金額的 2%，不足一元捨去，實付金額是金額加手續費；transfer 是銀行轉帳，實付金額是金額加 15 元；wallet 是電子錢包，沒有手續費，實付金額等於金額。（二）電子錢包要用舊的系統 `OldWallet` 扣款，起始程式碼裡已經寫好，不能修改。它以「角」為單位（1 元是 10 角），一開始有 10000 角；扣款成功傳回 0，餘額不足傳回 1，而且一角也不扣。請寫一個 Adapter，把它變成和另外兩種一樣的付款方式。（三）付款成功之後，有登記的觀察者都要收到通知，請用 Observer：mail 印出編號與實付金額；points 印出編號與點數，實付金額每滿 100 元一點。付款的流程裡，不應該出現 card、wallet、mail、points 這些字。測資只看得出結果對不對，看不出有沒有用模式；寫完請自己檢查：多一種付款方式、多一種觀察者時，付款的流程要不要改？',
      inputFormat: '第一行是指令的數量 n；接著 n 行，每行是下面三種指令之一：`pay 編號 方式 金額`、`watch 觀察者`（登記）、`unwatch 觀察者`（取消登記）。觀察者只會是 mail 或 points。已經登記的再登記一次、沒有登記的取消登記，都不會改變任何事。',
      outputFormat: '每個 pay 指令，成功時先輸出 `編號 paid 實付金額`，再依登記的順序輸出每個觀察者的通知：`mail 編號 實付金額` 或 `points 編號 點數`。方式不認得時輸出 `編號 rejected: unknown method`，錢包餘額不足時輸出 `編號 rejected: not enough`；被拒絕時不通知任何人。watch 與 unwatch 不輸出。',
      constraints: ['1 ≤ n ≤ 1000', '金額是 1 到 100000 的整數', '編號與方式是 1–10 個英文字母或數字'],
      samples: [
        { kind: 'normal', input: '6\nwatch mail\npay A1 card 150\nwatch points\npay A2 wallet 250\npay A3 cash 90\npay A4 wallet 800', output: 'A1 paid 153\nmail A1 153\nA2 paid 250\nmail A2 250\npoints A2 2\nA3 rejected: unknown method\nA4 rejected: not enough', note: 'A1 的手續費是 3 元；錢包一開始有 1000 元，A2 用掉 250 元，剩下的 750 元不夠付 A4' },
        { kind: 'normal', input: '5\nwatch points\nwatch mail\npay B1 transfer 85\nunwatch points\npay B2 card 49', output: 'B1 paid 100\npoints B1 1\nmail B1 100\nB2 paid 49\nmail B2 49', note: 'points 先登記，所以先通知；B2 的手續費 0.98 元捨去成 0 元' },
      ],
      tests: [
        { kind: 'normal', input: '6\nwatch mail\npay A1 card 150\nwatch points\npay A2 wallet 250\npay A3 cash 90\npay A4 wallet 800', output: 'A1 paid 153\nmail A1 153\nA2 paid 250\nmail A2 250\npoints A2 2\nA3 rejected: unknown method\nA4 rejected: not enough', note: '範例一' },
        { kind: 'normal', input: '5\nwatch points\nwatch mail\npay B1 transfer 85\nunwatch points\npay B2 card 49', output: 'B1 paid 100\npoints B1 1\nmail B1 100\nB2 paid 49\nmail B2 49', note: '範例二' },
        { kind: 'edge', input: '5\nwatch points\npay C1 wallet 999\npay C2 wallet 2\npay C3 wallet 1\npay C4 wallet 1', output: 'C1 paid 999\npoints C1 9\nC2 rejected: not enough\nC3 paid 1\npoints C3 0\nC4 rejected: not enough', note: '付不成時一角也不扣，所以 C3 剛好付完；點數可以是 0' },
        { kind: 'edge', input: '7\nwatch mail\nwatch points\nwatch mail\npay D1 card 100000\nunwatch mail\nwatch mail\npay D2 transfer 1', output: 'D1 paid 102000\nmail D1 102000\npoints D1 1020\nD2 paid 16\npoints D2 0\nmail D2 16', note: '重複登記不會收到兩次；取消之後再登記，排到最後' },
        { kind: 'error', input: '4\nunwatch mail\npay E1 Card 100\npay E2 wallet 1001\npay E3 gold 1', output: 'E1 rejected: unknown method\nE2 rejected: not enough\nE3 rejected: unknown method', note: '大寫的 Card 不是 card；取消一個沒有登記的觀察者' },
        { kind: 'error', input: '3\nwatch mail\nwatch points\npay F1 wallet 5000', output: 'F1 rejected: not enough', note: '被拒絕時，誰都不通知' },
      ],
      hints: [
        '付款方式的介面只需要一個操作：收金額，傳回實付金額。付不成要怎麼表示？C++ 用 `std::optional`，Java 用 `OptionalInt`，Python 用 `None`，JavaScript 用 `null`。',
        '轉接器裡面存一個 `OldWallet`：元換成角再扣款，再把 0 與 1 換成「成功」與「付不成」。',
        '用一張對照表從名稱找到付款方式，找不到就是 unknown method。觀察者也一樣，名稱與物件的對照放在程式的進入點。',
        '登記之前先看名單上有沒有；通知時從頭到尾走一遍名單。',
      ],
      starter: {
        'C++': code`#include <iostream>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <utility>

class OldWallet {  // 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
public:
    int deduct(int dimes) {  // 成功傳回 0；餘額不足傳回 1，一角也不扣
        if (dimes > balance_) return 1;
        balance_ -= dimes;
        return 0;
    }

private:
    int balance_ = 10000;
};

class PaymentMethod {  // 策略的介面：傳回實付金額，付不成就沒有值
public:
    virtual ~PaymentMethod() = default;
    virtual std::optional<int> pay(int amount) = 0;
};
class CardPayment : public PaymentMethod {
public:
    std::optional<int> pay(int amount) override { return amount + amount * 2 / 100; }
};
// 待完成：銀行轉帳，以及把 OldWallet 變成付款方式的轉接器

// 待完成：觀察者的介面，以及 mail 與 points 兩種觀察者

class Checkout {  // 付款的流程
public:
    explicit Checkout(std::map<std::string, std::unique_ptr<PaymentMethod>> methods) : methods_(std::move(methods)) {}

    // 待完成：登記與取消登記觀察者

    void pay(const std::string& id, const std::string& method, int amount) {
        const auto found = methods_.find(method);
        if (found == methods_.end()) {
            std::cout << id << " rejected: unknown method\n";
            return;
        }
        const std::optional<int> total = found->second->pay(amount);
        // 待完成：付不成時要拒絕
        std::cout << id << " paid " << total.value_or(0) << "\n";
        // 待完成：通知觀察者
    }

private:
    std::map<std::string, std::unique_ptr<PaymentMethod>> methods_;
};

int main() {
    std::map<std::string, std::unique_ptr<PaymentMethod>> methods;
    methods["card"] = std::make_unique<CardPayment>();
    Checkout checkout(std::move(methods));

    int n;
    std::cin >> n;
    while (n-- > 0) {
        std::string command, name;
        std::cin >> command >> name;
        if (command == "pay") {
            std::string method;
            int amount;
            std::cin >> method >> amount;
            checkout.pay(name, method, amount);
        }
        // 待完成：watch 與 unwatch
    }
    return 0;
}`,
        Java: code`import java.util.HashMap;
import java.util.Map;
import java.util.OptionalInt;
import java.util.Scanner;

class OldWallet {  // 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
    private int balance = 10000;

    int deduct(int dimes) {  // 成功傳回 0；餘額不足傳回 1，一角也不扣
        if (dimes > balance) return 1;
        balance -= dimes;
        return 0;
    }
}

interface PaymentMethod {  // 策略的介面：傳回實付金額，付不成就沒有值
    OptionalInt pay(int amount);
}

class CardPayment implements PaymentMethod {
    @Override public OptionalInt pay(int amount) { return OptionalInt.of(amount + amount * 2 / 100); }
}
// 待完成：銀行轉帳，以及把 OldWallet 變成付款方式的轉接器

// 待完成：觀察者的介面，以及 mail 與 points 兩種觀察者

class Checkout {  // 付款的流程
    private final Map<String, PaymentMethod> methods;

    Checkout(Map<String, PaymentMethod> methods) {
        this.methods = methods;
    }

    // 待完成：登記與取消登記觀察者

    void pay(String id, String method, int amount) {
        PaymentMethod found = methods.get(method);
        if (found == null) {
            System.out.println(id + " rejected: unknown method");
            return;
        }
        OptionalInt total = found.pay(amount);
        // 待完成：付不成時要拒絕
        System.out.println(id + " paid " + total.orElse(0));
        // 待完成：通知觀察者
    }
}

public class Main {
    public static void main(String[] args) {
        Map<String, PaymentMethod> methods = new HashMap<>();
        methods.put("card", new CardPayment());
        Checkout checkout = new Checkout(methods);

        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        for (int i = 0; i < n; i++) {
            String command = sc.next(), name = sc.next();
            if (command.equals("pay")) checkout.pay(name, sc.next(), sc.nextInt());
            // 待完成：watch 與 unwatch
        }
    }
}`,
        Python: code`class OldWallet:  # 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
    def __init__(self):
        self.balance = 10000

    def deduct(self, dimes):  # 成功傳回 0；餘額不足傳回 1，一角也不扣
        if dimes > self.balance:
            return 1
        self.balance -= dimes
        return 0


# 策略：收金額，傳回實付金額；付不成就傳回 None
def card(amount):
    return amount + amount * 2 // 100

# 待完成：銀行轉帳，以及把 OldWallet 變成付款方式的轉接器

# 待完成：mail 與 points 兩種觀察者


class Checkout:  # 付款的流程
    def __init__(self, methods):
        self.methods = methods

    # 待完成：登記與取消登記觀察者

    def pay(self, order_id, method, amount):
        if method not in self.methods:
            print(f"{order_id} rejected: unknown method")
            return
        total = self.methods[method](amount)
        # 待完成：付不成時要拒絕
        print(f"{order_id} paid {total}")
        # 待完成：通知觀察者


def main():
    checkout = Checkout({"card": card})
    for _ in range(int(input())):
        command, name, *rest = input().split()
        if command == "pay":
            checkout.pay(name, rest[0], int(rest[1]))
        # 待完成：watch 與 unwatch


main()`,
        JavaScript: code`class OldWallet {  // 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
  constructor() {
    this.balance = 10000;
  }
  deduct(dimes) {  // 成功傳回 0；餘額不足傳回 1，一角也不扣
    if (dimes > this.balance) return 1;
    this.balance -= dimes;
    return 0;
  }
}

// 策略：收金額，傳回實付金額；付不成就傳回 null
const card = amount => amount + Math.floor(amount * 2 / 100);
// 待完成：銀行轉帳，以及把 OldWallet 變成付款方式的轉接器

// 待完成：mail 與 points 兩種觀察者

class Checkout {  // 付款的流程
  constructor(methods) {
    this.methods = methods;
  }

  // 待完成：登記與取消登記觀察者

  pay(id, method, amount) {
    if (!this.methods.has(method)) {
      console.log(id + " rejected: unknown method");
      return;
    }
    const total = this.methods.get(method)(amount);
    // 待完成：付不成時要拒絕
    console.log(id + " paid " + total);
    // 待完成：通知觀察者
  }
}

const checkout = new Checkout(new Map([["card", card]]));
const lines = require("fs").readFileSync(0, "utf8").trim().split("\n");
for (const line of lines.slice(1, 1 + Number(lines[0]))) {
  const [command, name, method, amount] = line.trim().split(/\s+/);
  if (command === "pay") checkout.pay(name, method, Number(amount));
  // 待完成：watch 與 unwatch
}`,
      },
      solution: {
        'C++': code`#include <algorithm>
#include <iostream>
#include <map>
#include <memory>
#include <optional>
#include <string>
#include <utility>
#include <vector>

class OldWallet {  // 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
public:
    int deduct(int dimes) {  // 成功傳回 0；餘額不足傳回 1，一角也不扣
        if (dimes > balance_) return 1;
        balance_ -= dimes;
        return 0;
    }

private:
    int balance_ = 10000;
};

class PaymentMethod {  // 策略的介面：傳回實付金額，付不成就沒有值
public:
    virtual ~PaymentMethod() = default;
    virtual std::optional<int> pay(int amount) = 0;
};
class CardPayment : public PaymentMethod {
public:
    std::optional<int> pay(int amount) override { return amount + amount * 2 / 100; }
};
class TransferPayment : public PaymentMethod {
public:
    std::optional<int> pay(int amount) override { return amount + 15; }
};
class WalletAdapter : public PaymentMethod {  // 轉接器：元換成角，0 與 1 換成有值與沒有值
public:
    explicit WalletAdapter(OldWallet& wallet) : wallet_(wallet) {}
    std::optional<int> pay(int amount) override {
        if (wallet_.deduct(amount * 10) != 0) return std::nullopt;
        return amount;
    }

private:
    OldWallet& wallet_;
};

class PaymentObserver {  // 觀察者的介面
public:
    virtual ~PaymentObserver() = default;
    virtual void paid(const std::string& id, int total) = 0;
};
class MailObserver : public PaymentObserver {
public:
    void paid(const std::string& id, int total) override { std::cout << "mail " << id << " " << total << "\n"; }
};
class PointsObserver : public PaymentObserver {
public:
    void paid(const std::string& id, int total) override { std::cout << "points " << id << " " << total / 100 << "\n"; }
};

class Checkout {  // 付款的流程：只認得兩個介面
public:
    explicit Checkout(std::map<std::string, std::unique_ptr<PaymentMethod>> methods) : methods_(std::move(methods)) {}

    void watch(PaymentObserver* o) {
        if (std::find(observers_.begin(), observers_.end(), o) == observers_.end()) observers_.push_back(o);
    }
    void unwatch(PaymentObserver* o) {
        observers_.erase(std::remove(observers_.begin(), observers_.end(), o), observers_.end());
    }
    void pay(const std::string& id, const std::string& method, int amount) {
        const auto found = methods_.find(method);
        if (found == methods_.end()) {
            std::cout << id << " rejected: unknown method\n";
            return;
        }
        const std::optional<int> total = found->second->pay(amount);
        if (!total) {
            std::cout << id << " rejected: not enough\n";
            return;
        }
        std::cout << id << " paid " << *total << "\n";
        for (PaymentObserver* o : observers_) o->paid(id, *total);
    }

private:
    std::map<std::string, std::unique_ptr<PaymentMethod>> methods_;
    std::vector<PaymentObserver*> observers_;
};

int main() {  // 進入點：挑選具體的類別，名稱也只出現在這裡
    OldWallet wallet;
    std::map<std::string, std::unique_ptr<PaymentMethod>> methods;
    methods["card"] = std::make_unique<CardPayment>();
    methods["transfer"] = std::make_unique<TransferPayment>();
    methods["wallet"] = std::make_unique<WalletAdapter>(wallet);
    MailObserver mail;
    PointsObserver points;
    const std::map<std::string, PaymentObserver*> observers = {{"mail", &mail}, {"points", &points}};
    Checkout checkout(std::move(methods));

    int n;
    std::cin >> n;
    while (n-- > 0) {
        std::string command, name;
        std::cin >> command >> name;
        if (command == "watch") {
            checkout.watch(observers.at(name));
        } else if (command == "unwatch") {
            checkout.unwatch(observers.at(name));
        } else {
            std::string method;
            int amount;
            std::cin >> method >> amount;
            checkout.pay(name, method, amount);
        }
    }
    return 0;
}`,
        Java: code`import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalInt;
import java.util.Scanner;

class OldWallet {  // 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
    private int balance = 10000;

    int deduct(int dimes) {  // 成功傳回 0；餘額不足傳回 1，一角也不扣
        if (dimes > balance) return 1;
        balance -= dimes;
        return 0;
    }
}

interface PaymentMethod {  // 策略的介面：傳回實付金額，付不成就沒有值
    OptionalInt pay(int amount);
}

class CardPayment implements PaymentMethod {
    @Override public OptionalInt pay(int amount) { return OptionalInt.of(amount + amount * 2 / 100); }
}

class TransferPayment implements PaymentMethod {
    @Override public OptionalInt pay(int amount) { return OptionalInt.of(amount + 15); }
}

class WalletAdapter implements PaymentMethod {  // 轉接器：元換成角，0 與 1 換成有值與沒有值
    private final OldWallet wallet;

    WalletAdapter(OldWallet wallet) {
        this.wallet = wallet;
    }

    @Override public OptionalInt pay(int amount) {
        return wallet.deduct(amount * 10) == 0 ? OptionalInt.of(amount) : OptionalInt.empty();
    }
}

interface PaymentObserver {  // 觀察者的介面
    void paid(String id, int total);
}

class MailObserver implements PaymentObserver {
    @Override public void paid(String id, int total) { System.out.println("mail " + id + " " + total); }
}

class PointsObserver implements PaymentObserver {
    @Override public void paid(String id, int total) { System.out.println("points " + id + " " + total / 100); }
}

class Checkout {  // 付款的流程：只認得兩個介面
    private final Map<String, PaymentMethod> methods;
    private final List<PaymentObserver> observers = new ArrayList<>();

    Checkout(Map<String, PaymentMethod> methods) {
        this.methods = methods;
    }

    void watch(PaymentObserver o) {
        if (!observers.contains(o)) observers.add(o);
    }

    void unwatch(PaymentObserver o) {
        observers.remove(o);
    }

    void pay(String id, String method, int amount) {
        PaymentMethod found = methods.get(method);
        if (found == null) {
            System.out.println(id + " rejected: unknown method");
            return;
        }
        OptionalInt total = found.pay(amount);
        if (total.isEmpty()) {
            System.out.println(id + " rejected: not enough");
            return;
        }
        System.out.println(id + " paid " + total.getAsInt());
        for (PaymentObserver o : observers) o.paid(id, total.getAsInt());
    }
}

public class Main {  // 進入點：挑選具體的類別，名稱也只出現在這裡
    public static void main(String[] args) {
        Map<String, PaymentMethod> methods = new HashMap<>();
        methods.put("card", new CardPayment());
        methods.put("transfer", new TransferPayment());
        methods.put("wallet", new WalletAdapter(new OldWallet()));
        Map<String, PaymentObserver> observers = Map.of("mail", new MailObserver(), "points", new PointsObserver());
        Checkout checkout = new Checkout(methods);

        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        for (int i = 0; i < n; i++) {
            String command = sc.next(), name = sc.next();
            switch (command) {
                case "watch" -> checkout.watch(observers.get(name));
                case "unwatch" -> checkout.unwatch(observers.get(name));
                default -> checkout.pay(name, sc.next(), sc.nextInt());
            }
        }
    }
}`,
        Python: code`class OldWallet:  # 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
    def __init__(self):
        self.balance = 10000

    def deduct(self, dimes):  # 成功傳回 0；餘額不足傳回 1，一角也不扣
        if dimes > self.balance:
            return 1
        self.balance -= dimes
        return 0


# 策略：收金額，傳回實付金額；付不成就傳回 None
def card(amount):
    return amount + amount * 2 // 100


def transfer(amount):
    return amount + 15


class WalletAdapter:  # 轉接器：元換成角，0 與 1 換成金額與 None
    def __init__(self, wallet):
        self.wallet = wallet

    def pay(self, amount):
        return amount if self.wallet.deduct(amount * 10) == 0 else None


# 觀察者：收編號與實付金額
def mail(order_id, total):
    print("mail", order_id, total)


def points(order_id, total):
    print("points", order_id, total // 100)


class Checkout:  # 付款的流程：不認得任何一種付款方式與觀察者
    def __init__(self, methods):
        self.methods = methods
        self.observers = []

    def watch(self, observer):
        if observer not in self.observers:
            self.observers.append(observer)

    def unwatch(self, observer):
        if observer in self.observers:
            self.observers.remove(observer)

    def pay(self, order_id, method, amount):
        if method not in self.methods:
            print(f"{order_id} rejected: unknown method")
            return
        total = self.methods[method](amount)
        if total is None:
            print(f"{order_id} rejected: not enough")
            return
        print(f"{order_id} paid {total}")
        for observer in self.observers:
            observer(order_id, total)


def main():  # 進入點：名稱只出現在這裡
    checkout = Checkout({"card": card, "transfer": transfer, "wallet": WalletAdapter(OldWallet()).pay})
    observers = {"mail": mail, "points": points}
    for _ in range(int(input())):
        command, name, *rest = input().split()
        if command == "watch":
            checkout.watch(observers[name])
        elif command == "unwatch":
            checkout.unwatch(observers[name])
        else:
            checkout.pay(name, rest[0], int(rest[1]))


main()`,
        JavaScript: code`class OldWallet {  // 舊的電子錢包系統：以「角」為單位（1 元是 10 角）。不能修改
  constructor() {
    this.balance = 10000;
  }
  deduct(dimes) {  // 成功傳回 0；餘額不足傳回 1，一角也不扣
    if (dimes > this.balance) return 1;
    this.balance -= dimes;
    return 0;
  }
}

// 策略：收金額，傳回實付金額；付不成就傳回 null
const card = amount => amount + Math.floor(amount * 2 / 100);
const transfer = amount => amount + 15;
// 轉接器：元換成角，0 與 1 換成金額與 null
const walletAdapter = wallet => amount => (wallet.deduct(amount * 10) === 0 ? amount : null);

// 觀察者：收編號與實付金額
const mail = (id, total) => console.log("mail " + id + " " + total);
const points = (id, total) => console.log("points " + id + " " + Math.floor(total / 100));

class Checkout {  // 付款的流程：不認得任何一種付款方式與觀察者
  constructor(methods) {
    this.methods = methods;
    this.observers = [];
  }
  watch(observer) {
    if (!this.observers.includes(observer)) this.observers.push(observer);
  }
  unwatch(observer) {
    this.observers = this.observers.filter(o => o !== observer);
  }
  pay(id, method, amount) {
    if (!this.methods.has(method)) {
      console.log(id + " rejected: unknown method");
      return;
    }
    const total = this.methods.get(method)(amount);
    if (total === null) {
      console.log(id + " rejected: not enough");
      return;
    }
    console.log(id + " paid " + total);
    for (const observer of this.observers) observer(id, total);
  }
}

// 進入點：名稱只出現在這裡
const checkout = new Checkout(new Map([["card", card], ["transfer", transfer], ["wallet", walletAdapter(new OldWallet())]]));
const observers = new Map([["mail", mail], ["points", points]]);
const lines = require("fs").readFileSync(0, "utf8").trim().split("\n");
for (const line of lines.slice(1, 1 + Number(lines[0]))) {
  const [command, name, method, amount] = line.trim().split(/\s+/);
  if (command === "watch") checkout.watch(observers.get(name));
  else if (command === "unwatch") checkout.unwatch(observers.get(name));
  else checkout.pay(name, method, Number(amount));
}`,
      },
      judge: 'none',
    },
  ],
  models: {
    diagrams: [
      {
        id: 'sa13-d-strategy', title: 'Strategy：查詢結果的排序方式',
        description: '查詢結果只相依於介面「排序方式」。依書名、依出版年與依借閱次數都實作它，查詢結果不認得這三個類別。',
        diagram: classes({
          nodes: [['class', '查詢結果', ['+列印(排序方式)']], ['interface', '排序方式', ['+比較(甲, 乙)：int']], ['class', '依書名'], ['class', '依出版年'], ['class', '依借閱次數']],
          links: [['dependency', '查詢結果', '排序方式'], ['realization', '依書名', '排序方式'], ['realization', '依出版年', '排序方式'], ['realization', '依借閱次數', '排序方式']],
        }, 'a'),
        at: { an1: [0, 0], an2: [1, 0], an3: [0, 1], an4: [1, 1], an5: [2, 1] },
      },
      {
        id: 'sa13-d-observer', title: 'Observer：書還回來，通知登記過的人',
        description: '還書櫃台記住 0 到多個還書觀察者，有登記與取消登記兩個操作。預約通知與大廳看板都實作這個介面；還書櫃台不認得它們。',
        diagram: classes({
          nodes: [['class', '還書櫃台', ['+登記(觀察者)', '+取消登記(觀察者)', '+歸還(條碼)']], ['interface', '還書觀察者', ['+書已歸還(條碼)']], ['class', '預約通知'], ['class', '大廳看板']],
          links: [['navigable', '還書櫃台', '還書觀察者', ['1', '0..*']], ['realization', '預約通知', '還書觀察者'], ['realization', '大廳看板', '還書觀察者']],
        }, 'b'),
        at: { bn1: [0, 0], bn2: [1, 0], bn3: [1, 1], bn4: [2, 1] },
      },
      {
        id: 'sa13-d-factory', title: 'Factory Method：催還工作與訊息',
        description: '抽象類別「催還工作」有固定的流程「執行」，與抽象的工廠方法「建立訊息」，只相依於介面「訊息」。郵件催還覆寫它、建立郵件訊息，簡訊催還覆寫它、建立簡訊訊息。',
        diagram: classes({
          nodes: [['abstract', '催還工作', ['+執行(讀者, 天數)', '#建立訊息()：訊息 {abstract}']], ['class', '郵件催還', ['#建立訊息()：訊息']], ['class', '簡訊催還', ['#建立訊息()：訊息']], ['interface', '訊息', ['+加上(文字)', '+內容()：String']], ['class', '郵件訊息'], ['class', '簡訊訊息']],
          links: [['generalization', '郵件催還', '催還工作'], ['generalization', '簡訊催還', '催還工作'], ['dependency', '催還工作', '訊息'], ['dependency', '郵件催還', '郵件訊息'], ['dependency', '簡訊催還', '簡訊訊息'], ['realization', '郵件訊息', '訊息'], ['realization', '簡訊訊息', '訊息']],
        }, 'c'),
        at: { cn1: [0, 1], cn2: [0, 0], cn3: [0, 2], cn4: [1, 1], cn5: [1, 0], cn6: [1, 2] },
      },
      {
        id: 'sa13-d-adapter', title: 'Adapter：把國圖系統變成書目來源',
        description: '查書畫面只相依於介面「書目來源」。國圖轉接器實作這個介面，裡面存著國圖系統，把查書的要求翻譯成它的 query。國圖系統不認得我們的任何類別。',
        diagram: classes({
          nodes: [['class', '查書畫面'], ['interface', '書目來源', ['+查書(書號)：String']], ['class', '國圖轉接器'], ['class', '國圖系統', ['+query(digits)：String']]],
          links: [['dependency', '查書畫面', '書目來源'], ['realization', '國圖轉接器', '書目來源'], ['navigable', '國圖轉接器', '國圖系統', ['0..1', '1']]],
        }, 'd'),
        at: { dn1: [0, 0], dn2: [1, 0], dn3: [1, 1], dn4: [2, 1] },
      },
      {
        id: 'sa13-d-overdone', title: '過度設計：一天五元的罰款',
        description: '借閱服務相依於抽象類別「罰款工廠」與介面「罰款策略」；一般罰款工廠繼承罰款工廠、建立一般罰款，一般罰款實作罰款策略。每個抽象的下面都只有一個實作。',
        diagram: classes({
          nodes: [['class', '借閱服務'], ['abstract', '罰款工廠', ['+建立策略()：罰款策略 {abstract}']], ['interface', '罰款策略', ['+計算(天數)：int']], ['class', '一般罰款工廠', ['+建立策略()：罰款策略']], ['class', '一般罰款']],
          links: [['dependency', '借閱服務', '罰款工廠'], ['dependency', '借閱服務', '罰款策略'], ['dependency', '罰款工廠', '罰款策略'], ['generalization', '一般罰款工廠', '罰款工廠'], ['dependency', '一般罰款工廠', '一般罰款'], ['realization', '一般罰款', '罰款策略']],
        }, 'e'),
        at: { en1: [0, 0], en2: [0, 1], en3: [1, 1], en4: [0, 2], en5: [1, 2] },
      },
    ],
    exercises: [
      {
        id: 'sa13-x-methods', kind: 'build', title: '付款方式：換得掉，也接得上舊系統',
        statement: '線上商店的結帳服務，現在直接相依於信用卡付款、銀行轉帳與舊錢包系統三個類別，每多一種付款方式都要改它。舊錢包系統是別的公司寫的，只有一個操作「扣角(角數)：int」，以角為單位，不能修改，也不能要它實作我們的介面。請重新設計：新增介面「付款方式」，只規定一個操作「付款(金額)：boolean」，結帳服務只相依於它。信用卡付款與銀行轉帳都實作它。再新增類別「錢包轉接器」，也實作付款方式，並以單向關聯找得到它包住的舊錢包系統：每個轉接器包住一個舊錢包系統，一個舊錢包系統最多被一個轉接器包住。實作介面的類別，不必重複畫出介面的操作。',
        hints: ['先把結帳服務連到三個具體類別的線刪掉。', '舊錢包系統不能修改，所以從它出發的線，一條都不能有。', '關聯兩端的多重性：站在一個轉接器的角度，它包住幾個舊錢包系統？反過來呢？'],
        explanation: '結帳服務只認得付款方式，三種付款方式都能互相替換，這是 Strategy。舊錢包系統的操作對不上，又不能修改，所以由錢包轉接器實作我們的介面，把元換成角，再呼叫舊錢包系統，這是 Adapter。從圖上看得出來：舊錢包系統改版時，可能受影響的只有轉接器。一張圖裡同時有兩個模式很平常，轉接器就是其中一種策略。',
        terms: [noun('結帳服務'), noun('信用卡付款'), noun('銀行轉帳'), noun('舊錢包系統'), face('付款方式'), noun('錢包轉接器'), noun('付款方式工廠')],
        members: memberBank(['結帳(訂單)', '付款(金額)：boolean', '扣角(角數)：int']),
        multiplicities: ['1', '0..1', '0..*', '1..*'],
        starter: classes({ nodes: PAY_NODES, links: [['dependency', '結帳服務', '信用卡付款'], ['dependency', '結帳服務', '銀行轉帳'], ['dependency', '結帳服務', '舊錢包系統']] }),
        solution: pay(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：換掉信用卡公司或銀行時，結帳服務不受影響', check: 'impact', of: '信用卡付款', spares: ['結帳服務'] },
          { id: 'R2', label: '需求 R2：舊錢包系統改版時，受影響的只有錢包轉接器', check: 'impact', of: '舊錢包系統', is: ['錢包轉接器'] },
          { id: 'R3', label: '需求 R3：結帳服務只用到付款方式', check: 'edge', kind: 'dependency', from: '結帳服務', to: '付款方式' },
          { id: 'R4', label: '需求 R4：電子錢包也是一種付款方式', check: 'edge', kind: 'realization', from: '錢包轉接器', to: '付款方式' },
        ],
        mistakes: [
          { diagram: pay([...PAY_LINKS, ['dependency', '結帳服務', '信用卡付款']]), rule: 'R1', why: '介面加上去了，原本的線卻沒有刪完：結帳服務還是認得信用卡付款。' },
          { diagram: pay(PAY_LINKS.filter(l => l[1] !== '錢包轉接器').concat([['realization', '舊錢包系統', '付款方式']]), [PAY_FACES[0]]), rule: 'R4', why: '讓舊錢包系統自己實作付款方式：它是別的公司寫的，不能修改。' },
          { diagram: pay(changed(PAY_LINKS, '錢包轉接器', '舊錢包系統', ['generalization', '錢包轉接器', '舊錢包系統'])), rule: 'ref:edge:navigable:錢包轉接器>舊錢包系統', why: '用繼承代替包住：UML 允許，GoF 也有這種寫法，但轉接器會多出「扣角」這個別人不該呼叫的操作，題目要的是單向關聯。' },
          { diagram: pay(changed(PAY_LINKS, '錢包轉接器', '舊錢包系統', ['navigable', '舊錢包系統', '錢包轉接器', ['1', '0..1']])), rule: 'R2', why: '方向反了：變成舊錢包系統認得轉接器，這要修改別人的系統才做得到。' },
          { diagram: pay([...PAY_LINKS, ['dependency', '結帳服務', '舊錢包系統']]), rule: 'R2', why: '已經有轉接器，結帳服務卻還是自己呼叫舊錢包系統，改版時兩個地方都要改。' },
          { diagram: pay(PAY_LINKS, [['interface', '付款方式', ['扣角(角數)：int']], PAY_FACES[1]]), rule: 'ref:member:付款方式.付款(金額)', why: '介面照著舊錢包系統的樣子寫，信用卡與銀行就得配合它用角計算；介面要由結帳服務的需要決定。' },
        ],
      },
      {
        id: 'sa13-x-observers', kind: 'build', title: '付款成功之後，誰想知道',
        statement: '付款成功之後，要寄信給顧客，也要累計點數。現在付款流程直接相依於寄信通知與點數累計兩個類別。行銷部門說以後還會加上簡訊、推薦商品與別的，而且有些顧客會關掉其中幾種。請改用 Observer：新增介面「付款觀察者」，只規定一個操作「付款成功(訂單)」，寄信通知與點數累計都實作它。付款流程以單向關聯記住登記過的觀察者：一個付款流程可以有 0 到多個觀察者，每個觀察者只登記在一個付款流程。付款流程除了原本的「付款(訂單)」，再加上「登記(觀察者)」與「取消登記(觀察者)」兩個操作。觀察者收到通知時就會拿到訂單，所以不必回頭認得付款流程。',
        hints: ['名單由誰保存？登記與取消登記就放在那裡。', '名單上的都是介面，不是具體的類別，這條線要連到誰？', '一個付款流程有幾個觀察者，這個數字寫在觀察者那一端。'],
        explanation: '付款流程保存名單，只認得介面，所以寄信通知與點數累計怎麼改、多幾個或少幾個，都不影響它。「付款成功(訂單)」把訂單一起交出去，觀察者就不必回頭向付款流程要資料。名單可以是空的，所以觀察者那一端是 0..*：沒有人登記，付款也照樣完成。',
        terms: [noun('付款流程'), noun('寄信通知'), noun('點數累計'), face('付款觀察者'), noun('通知管理員')],
        members: memberBank(['付款(訂單)', '登記(觀察者)', '取消登記(觀察者)', '付款成功(訂單)', '寄信(訂單)']),
        multiplicities: ['1', '0..1', '0..*', '1..*'],
        starter: classes({ nodes: [['class', '付款流程', ['付款(訂單)']], ...HEARERS], links: [['dependency', '付款流程', '寄信通知'], ['dependency', '付款流程', '點數累計']] }),
        solution: hear(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：寄信通知怎麼改，別的類別都不受影響', check: 'impact', of: '寄信通知', is: [] },
          { id: 'R2', label: '需求 R2：點數累計怎麼改，別的類別都不受影響', check: 'impact', of: '點數累計', is: [] },
          { id: 'R3', label: '需求 R3：保存名單的付款流程，讓觀察者登記', check: 'member', of: '付款流程', member: 'operation', name: '登記', params: '觀察者' },
          { id: 'R4', label: '需求 R4：觀察者不必認得付款流程，付款流程改了也不影響它們', check: 'impact', of: '付款流程', is: [] },
        ],
        mistakes: [
          { diagram: hear([...HEAR_LINKS, ['dependency', '付款流程', '寄信通知']]), rule: 'R1', why: '名單做好了，付款流程卻還留著原本的線，直接認得寄信通知。' },
          { diagram: hear(changed(HEAR_LINKS, '付款流程', '付款觀察者', ['navigable', '付款觀察者', '付款流程', ['0..*', '1']])), rule: 'R4', why: '方向反了：變成觀察者認得付款流程，付款流程卻找不到任何觀察者，沒辦法通知。' },
          { diagram: hear(HEAR_LINKS, ['class', '付款流程', ['付款(訂單)']], ['interface', '付款觀察者', ['付款成功(訂單)', '登記(觀察者)', '取消登記(觀察者)']]), rule: 'R3', why: '登記放到了觀察者的介面上：名單在付款流程手裡，要向它登記才有用。' },
          { diagram: hear(changed(HEAR_LINKS, '付款流程', '付款觀察者', ['navigable', '付款流程', '付款觀察者', ['1', '1']])), rule: 'ref:edge:navigable:付款流程>付款觀察者', why: '觀察者那一端寫成 1：變成剛好只能有一個觀察者，寄信與點數只能選一個。' },
          { diagram: hear(HEAR_LINKS, HEAR_DESK, ['interface', '付款觀察者', ['寄信(訂單)']]), rule: 'ref:member:付款觀察者.付款成功(訂單)', why: '介面照著寄信通知的樣子寫，點數累計就不知道該做什麼了；介面說的是發生了什麼事，不是要做什麼。' },
          { diagram: hear([HEAR_LINKS[0], ['realization', '寄信通知', '付款觀察者'], ['generalization', '點數累計', '寄信通知']]), rule: 'R1', why: '點數累計繼承了寄信通知：它不是一種寄信，寄信改了它也跟著受影響。' },
        ],
      },
      {
        id: 'sa13-x-statement', kind: 'build', title: '月結帳單：流程一樣，文件不同',
        statement: '線上商店每個月替顧客製作帳單，流程固定：建立一份文件，再一行一行加上消費紀錄。文件有紙本與網頁兩種，原本的帳單工作直接相依於紙本文件與網頁文件。請改用 Factory Method。帳單工作改成抽象類別，有兩個操作：「製作帳單(月份)」是固定的流程；「建立文件()：文件」是抽象的工廠方法，由子類別覆寫。新增兩個子類別：紙本帳單工作覆寫建立文件，相依於它建立的紙本文件；網頁帳單工作也覆寫建立文件，相依於它建立的網頁文件。和實作介面時一樣，覆寫的操作不必在子類別重複畫出來。新增介面「文件」，規定「加上一行(文字)」，紙本文件與網頁文件都實作它。帳單工作只相依於文件這個介面。',
        hints: ['帳單工作原本是一般的類別，要改成抽象類別，才能有抽象的操作。', '「帳單工作」決定要有建立文件這件事，兩個子類別決定建立哪一種。操作畫在哪一個類別？', '誰建立紙本文件，誰就相依於它。'],
        explanation: '製作帳單的流程只寫在帳單工作裡，它只認得文件這個介面；要建立哪一種文件，由子類別的「建立文件」決定。以後要多一種電子郵件帳單，新增一個子類別與一種文件就好，帳單工作不必改。紙本文件改版時，可能受影響的只有建立它的紙本帳單工作。',
        terms: [face('帳單工作'), noun('紙本帳單工作'), noun('網頁帳單工作'), face('文件'), noun('紙本文件'), noun('網頁文件'), noun('文件管理員')],
        members: memberBank(['製作帳單(月份)', '建立文件()：文件 {abstract}', '加上一行(文字)', '寄出(信箱)']),
        starter: classes({ nodes: [['class', '帳單工作', ['製作帳單(月份)']], ['class', '紙本文件'], ['class', '網頁文件']], links: [['dependency', '帳單工作', '紙本文件'], ['dependency', '帳單工作', '網頁文件']] }),
        solution: bill(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：紙本文件改版時，受影響的只有建立它的工作', check: 'impact', of: '紙本文件', is: ['紙本帳單工作'] },
          { id: 'R2', label: '需求 R2：網頁文件改版時，受影響的只有建立它的工作', check: 'impact', of: '網頁文件', is: ['網頁帳單工作'] },
          { id: 'R3', label: '需求 R3：固定的流程只認得文件這個介面', check: 'edge', kind: 'dependency', from: '帳單工作', to: '文件' },
          { id: 'R4', label: '需求 R4：帳單工作決定要有「建立文件」這個操作', check: 'member', of: '帳單工作', member: 'operation', name: '建立文件' },
        ],
        mistakes: [
          { diagram: bill([...BILL_LINKS, ['dependency', '帳單工作', '紙本文件']]), rule: 'R1', why: '子類別都有了，帳單工作卻還留著原本的線，流程裡仍然認得紙本文件。' },
          { diagram: bill(BILL_LINKS, ['class', '帳單工作', BILL_JOB[2]!]), rule: 'class.abstract-operation', why: '帳單工作還是一般的類別，卻有抽象的操作：有一個操作沒有內容，就不能直接建立它的物件。' },
          { diagram: bill(BILL_LINKS.map((l): ClassLink => l[0] === 'generalization' ? ['generalization', l[2], l[1]] : l)), rule: 'R1', why: '繼承的方向畫反了：變成帳單工作繼承兩個子類別，紙本文件一改，帳單工作也受影響。' },
          { diagram: bill(changed(changed(BILL_LINKS, '紙本帳單工作', '紙本文件'), '網頁帳單工作', '網頁文件', ['dependency', '文件', '紙本文件'], ['dependency', '文件', '網頁文件'])), rule: 'R1', why: '讓文件這個介面去認得兩種具體的文件：介面反過來相依於細節，每多一種文件都要改它。' },
          { diagram: bill(BILL_LINKS, ['abstract', '帳單工作', ['製作帳單(月份)']]), rule: 'R4', why: '少了工廠方法：帳單工作的流程要建立文件時，沒有操作可以呼叫。' },
        ],
      },
    ],
  },
};
