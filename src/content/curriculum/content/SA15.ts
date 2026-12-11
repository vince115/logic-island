import type { LessonContent } from '../schema';
import { architecture } from '@/lib/model/build';
import type { ModelDiagram, ModelTerm } from '@/lib/model/types';

/**
 * SA15 設計文件與設計審查. C4's context and container diagrams on model-diagram's MD6 (a container diagram is checked
 * against the context diagram it opens), with case-analysis (CA1) for the rest: an architecture decision record's parts
 * and its life, a review's comments, and which design answers which requirement. The examples are the library's; the
 * exercises are a campus bicycle system's, so no example shows an exercise's answer.
 *
 * What is whose rule (§14.1a, 3): section sa15-rules tells C4's own words, the lesson's rules and common practice apart
 * (C4 itself does not ask that the two diagrams agree line by line; Nygard's record has no part for alternatives).
 */

type Spec = Parameters<typeof architecture>[0];
type Links = NonNullable<Spec['links']>;
const terms = (kinds: string[], ...names: string[]): ModelTerm[] => names.map(name => ({ name, kinds }));

// ---- the library: the examples ------------------------------------------------------------------------------------
const LIBRARY = '圖書館系統';
const LIB_OUTSIDE: Spec['nodes'] = [['person', '讀者'], ['person', '館員'], ['external-system', '校務系統'], ['external-system', '郵件服務']];
const LIB_REFINES = { diagram: 'sa15-d-context', node: 'an1' };

// ---- the campus bicycles: the exercises ----------------------------------------------------------------------------
const BIKES = '校園單車系統', FIXED = 'sa15-bike-context';
const BIKE_OUTSIDE: Spec['nodes'] = [['person', '騎士'], ['person', '維修員'], ['external-system', '付款平台'], ['external-system', '車鎖雲端']];
const CONTEXT_LINKS: Links = [
  ['use', '騎士', BIKES, '租車與還車'], ['use', '維修員', BIKES, '查看待修的車'], ['call', BIKES, '付款平台', '收租金'], ['call', BIKES, '車鎖雲端', '開鎖'], ['call', '車鎖雲端', BIKES, '回報還車'],
];
const context = (links: Links = CONTEXT_LINKS, nodes: Spec['nodes'] = [['system', BIKES], ...BIKE_OUTSIDE], prefix = ''): ModelDiagram => architecture({ view: 'context', nodes, links }, prefix);
const INSIDE: Spec['nodes'] = [['container', '騎士 App', BIKES], ['container', '維修網頁', BIKES], ['container', '租借服務', BIKES], ['database', '租借資料庫', BIKES]];
const CONTAINER_LINKS: Links = [
  ['use', '騎士', '騎士 App'], ['use', '維修員', '維修網頁'], ['call', '騎士 App', '租借服務'], ['call', '維修網頁', '租借服務'], ['read', '租借服務', '租借資料庫'], ['write', '租借服務', '租借資料庫'],
  ['call', '租借服務', '付款平台'], ['call', '租借服務', '車鎖雲端'], ['call', '車鎖雲端', '租借服務'],
];
const containers = (links: Links = CONTAINER_LINKS, nodes: Spec['nodes'] = [...BIKE_OUTSIDE, ...INSIDE]): ModelDiagram =>
  architecture({ view: 'container', refines: { diagram: FIXED, node: 'fn1' }, boundary: BIKES, nodes, links });
/** A list of relationships without one (by its kind and ends), and with others. */
const relink = (list: Links, drop: string, ...more: Links): Links => [...list.filter(([kind, a, b]) => `${kind} ${a} ${b}` !== drop), ...more];

const ADR_ANSWER = { c1: 'context', c2: 'context', c3: 'decision', c4: 'option', c5: 'option', c6: 'result', c7: 'result', c8: 'result' };
const REVIEW_ANSWER = { v1: 'trace', v2: 'agree', v3: 'agree', v4: 'reason', v5: 'quality', v6: 'trace', v7: 'quality', v8: 'reason' };
const TRACE = { 'R1|D1': 'x', 'R1|D3': 'x', 'R2|D3': 'x', 'R2|A2': 'x', 'R3|A1': 'x', 'R4|D2': 'x', 'R5|A3': 'x' };
const without = (answer: Record<string, string>, key: string) => Object.fromEntries(Object.entries(answer).filter(([k]) => k !== key));

export const SA15: LessonContent = {
  lessonId: 'SA15',
  motivation: '圖書館系統上線一年，當初設計的人轉到別的單位。新來的工程師打開程式碼，看得出「通知是經過佇列寄出去的」，卻不知道為什麼：是為了快，還是有什麼不得已的原因？可以改回直接寄嗎？程式碼說得清楚「做了什麼」，說不出「為什麼這樣做」和「考慮過什麼」。這些要靠設計文件。可是沒有人想讀一百頁的文件，更沒有人想寫。這一課學三件剛好夠用的事：用兩張不同遠近的圖說明系統長什麼樣子，用一頁紙記下一個重要的決定，再用一份檢查清單，在動手之前請別人幫忙看。',
  sections: [
    {
      id: 'sa15-why', title: '設計文件寫給誰看',
      blocks: [
        { type: 'p', text: '寫文件之前先問：誰會在什麼時候打開它，想知道什麼？設計文件最常見的讀者有四種，問的問題都不一樣。' },
        { type: 'table', head: ['讀者', '想知道', '看哪裡'], rows: [
          ['館長、承辦單位', '這個系統和哪些單位、哪些別的系統有關？', '一張脈絡圖'],
          ['新加入的工程師', '有哪些程式在跑？要從哪裡看起？', '一張容器圖'],
          ['半年後的自己', '當初為什麼選這個做法？能不能改？', '架構決策紀錄（ADR）'],
          ['審查設計的人', '需求都照顧到了嗎？哪裡可能出問題？', '追溯矩陣、待解問題'],
        ] },
        { type: 'p', text: '所以一份系統設計文件（system design document）不必很長，但要能回答這些問題。下面是一個夠用的目錄，大部分的內容前面都學過，標成「這一課」的三項接下來會學。' },
        { type: 'table', head: ['章節', '寫什麼', '在哪一課'], rows: [
          ['目標與範圍', '要解決什麼問題，以及明確不做什麼', 'SA03'],
          ['需求與品質屬性', '最重要的幾條，尤其是可以量測的非功能需求', 'SA05、SA12'],
          ['整體的樣子', '脈絡圖與容器圖', '這一課'],
          ['重要的決定', '一個決定一份 ADR', '這一課'],
          ['細節', '只畫難懂的部分：類別圖、循序圖、狀態圖', 'SA08–SA10'],
          ['風險與待解問題', '還沒想清楚的事、誰負責、什麼時候要有答案', '這一課'],
        ] },
        { type: 'p', text: '寫多少才夠？一個簡單的標準是：會讓人誤解、而且改起來很貴的，才寫。按鈕的顏色不必寫，改一下就好；為什麼不用微服務，一定要寫，因為下一個人八成會再問一次。從程式碼一眼就看得出來的，也不要寫，因為程式一改，文件就變成錯的。' },
      ],
    },
    {
      id: 'sa15-context', title: 'C4 模型：像地圖一樣，由遠到近',
      blocks: [
        { type: 'p', text: '畫系統的圖，最常見的毛病是把所有東西擠在一張：使用者、資料庫、類別、通訊協定全部混在一起，誰也看不懂。地圖不會這樣畫。看全國的地圖只有城市與高速公路，放大之後才有街道。Simon Brown 提出的 C4 模型就是這個想法，用四種遠近的圖說明同一個系統，四個名稱的英文都是 C 開頭。' },
        { type: 'table', head: ['層級', '一個方塊是', '看得到什麼', '誰看'], rows: [
          ['1 脈絡（Context）', '整個系統', '誰在用它、它和哪些外部系統往來', '所有人'],
          ['2 容器（Container）', '一個可以單獨執行或存放資料的東西', '網頁、App、後端服務、資料庫、佇列', '開發與維運的人'],
          ['3 元件（Component）', '容器裡的一個部分', '例如 SA12 分層架構圖裡的借閱管理、罰款規則', '開發這個容器的人'],
          ['4 程式碼（Code）', '一個類別', 'SA08 的類別圖', '通常不畫，需要時由工具產生'],
        ] },
        { type: 'p', text: '大多數的系統，畫前兩張就夠了，而且它們最不容易過時：類別天天在改，「我們和校務系統有往來」可能五年都不會變。先看圖書館的第一張。' },
        { type: 'example', id: 'sa15-d-context' },
        { type: 'p', text: '脈絡圖上，我們的系統只是一個方塊，裡面有什麼都不說。它要回答的只有一個問題：系統的外面有誰？箭頭從發起的一方指出去：讀者使用系統；系統向校務系統查學籍，所以箭頭從系統指向校務系統。每條線上寫幾個字，說明做什麼。這張圖和 SA07 的環境圖很像，差別是環境圖的線是資料流，脈絡圖的線是「誰找誰做事」。' },
      ],
    },
    {
      id: 'sa15-containers', title: '容器圖：把系統打開來',
      blocks: [
        { type: 'p', text: '接著走近一步，把那個方塊打開，看裡面有哪些可以單獨執行的程式、資料存在哪裡。圖中的框就是系統邊界，框裡是我們負責的，框外是別人的。' },
        { type: 'example', id: 'sa15-d-containers' },
        { type: 'p', text: '一張圖就說清楚了很多事：讀者和館員用的是不同的程式，但都透過同一個圖書館服務；資料庫只有圖書館服務碰得到；寄信的是另一個程式，中間隔著佇列，所以郵件服務停了也不會影響還書。想換一家郵件服務？照 SA12 的方法沿著箭頭倒著找，只有通知程式要檢查。' },
        { type: 'callout', tone: 'warning', title: 'C4 的容器，不是 Docker 的容器', text: 'C4 用「容器」這個詞的時候，Docker 還沒有流行。C4 的容器是「可以單獨執行，或單獨存放資料的東西」，例如一支手機 App、一個網頁、一個資料庫，不管它裝在哪裡。Docker 的容器（DKR01）是一種打包與執行程式的技術。手機 App 是 C4 的容器，但不會是 Docker 容器；一個 C4 的容器，也可能同時跑在五個 Docker 容器裡。' },
        { type: 'p', text: '兩張圖說的是同一個系統，所以要對得起來。脈絡圖上有的對象，容器圖上都要有，而且要接到某一個容器；容器圖也不能憑空多出新的對象。下面這張圖是某次改版之後畫的，對照脈絡圖，找找看哪裡不一致。' },
        { type: 'example', id: 'sa15-d-mismatch' },
        { type: 'p', text: '校務系統不見了：是真的不查學籍了，還是忘了畫？簡訊公司是新來的：脈絡圖要不要補上？館長知道要多付一筆簡訊費嗎？圖不一致，通常不是畫錯這麼簡單，而是有一個決定沒有告訴所有人。' },
      ],
    },
    {
      id: 'sa15-adr', title: 'ADR：把一個決定記在一頁裡',
      blocks: [
        { type: 'p', text: '圖說明系統是什麼樣子，說不出為什麼。SA12 說過，架構的決定很難回頭，所以每做一個，就寫一份架構決策紀錄（Architecture Decision Record，ADR）。一份 ADR 只寫一個決定，一頁寫完。下面是圖書館的第三份。' },
        { type: 'table', head: ['部分', '內容'], rows: [
          ['標題', 'ADR-003：還書的通知改用佇列'],
          ['狀態', '已接受'],
          ['脈絡', '還書時，櫃台會等郵件服務寄完通知才結束。上個月郵件服務停了兩次，每次櫃台都不能還書。資訊組只有三個人。'],
          ['決策', '我們決定：還書時只把事件放進佇列就結束，由另一個通知程式負責寄信。'],
          ['替代方案', '一、寄信失敗就略過：最簡單，但讀者會收不到通知，還不知道。二、把通知做成獨立的服務，有自己的資料庫：更有彈性，但三個人維護不來。'],
          ['後果', '好的：郵件服務停了，照樣可以還書。壞的：多一個佇列要維護；通知可能晚幾分鐘；寄失敗的信要有人處理。'],
        ] },
        { type: 'p', text: '寫的時候，四個部分各有一個容易犯的錯：' },
        { type: 'list', items: [
          '脈絡只寫事實與限制，不要把結論藏在裡面。「因為佇列比較好」不是脈絡，「郵件服務停了兩次」才是。',
          '決策用肯定的一句話，說「我們決定……」，不要寫「可以考慮」。',
          '替代方案要認真寫。只列一個明顯很差的方案來襯托，讀的人一看就知道。',
          '後果要寫壞的。任何決定都有代價，後果那一欄只有優點，表示還沒想清楚。',
        ] },
        { type: 'p', text: 'ADR 寫完就不再修改內容。情況改變、決定不同了，就寫一份新的，把舊的狀態改成「已被 ADR-009 取代」。聽起來麻煩，但舊的那一份說明了「當時為什麼那樣想」，這正是半年後的人最想知道的。直接改掉，歷史就不見了。' },
        { type: 'p', text: '練習會用到校園單車系統的一份 ADR。下面先是它的句子，再是它從提出到退場的六件事，順序都打亂了。' },
        { type: 'example', id: 'sa15-bike-adr' },
        { type: 'example', id: 'sa15-bike-life' },
      ],
    },
    {
      id: 'sa15-as-code', title: '文件即程式碼：讓文件跟得上',
      blocks: [
        { type: 'p', text: '文件最大的敵人不是沒有人寫，而是寫完就沒有人更新。過時的文件比沒有更糟，因為大家會相信它。原因很簡單：程式在一個地方，文件在另一個地方，改程式的人根本沒有想到要去改文件。' },
        { type: 'p', text: '文件即程式碼（docs as code）的做法，是用對待程式碼的方式對待文件：' },
        { type: 'list', items: [
          '寫成純文字，例如 Markdown，圖也盡量用文字描述、由工具畫出來；這樣看得出每次改了哪幾行。',
          '和程式放在同一個 Git 儲存庫，例如 `docs/adr/0003-notify-by-queue.md`。',
          '和程式一起改、一起審查：同一個 Pull Request（CICD02）裡既改程式也改文件，審查的人一眼就看得出文件有沒有漏掉。',
          '用工具自動檢查，例如連結有沒有失效、每份 ADR 有沒有寫狀態。',
        ] },
        { type: 'p', text: '它解決的是「忘了更新」，解決不了「寫得不清楚」。寫完請一個沒參與的人讀一遍，問他三個問題，答得出來才算寫好。' },
      ],
    },
    {
      id: 'sa15-review', title: '設計審查：動手之前，請別人看一遍',
      blocks: [
        { type: 'p', text: '設計審查（design review）是在寫程式之前，請幾個人讀設計文件、提出問題。改一段文字只要五分鐘；同樣的問題等程式寫完才發現，可能要兩個星期。參加的人不必多，但角度要不同：一個熟悉需求的、一個會維護它的、一個懂資訊安全的，比五個想法相同的人有用。' },
        { type: 'p', text: '沒有清單的審查，大家只會看自己有興趣的地方。下面是本課的檢查清單：' },
        { type: 'table', head: ['檢查什麼', '問的問題'], rows: [
          ['需求都有著落', '每條需求由哪一部分負責？有沒有哪一部分，沒有任何需求提到它？'],
          ['前後一致', '脈絡圖與容器圖對得起來嗎？文字說的和圖上畫的一樣嗎？同一個東西，名稱都相同嗎？'],
          ['品質屬性', '「快」「安全」有沒有寫成可以量測的句子？某個部分壞掉時會怎麼樣？'],
          ['決定有理由', '為什麼選這個？比較過什麼？代價是什麼？'],
        ] },
        { type: 'p', text: '提意見要對事不對人，而且要具體，讓人知道下一步該做什麼。「這個設計有問題」沒有人能回答；「需求 R7 要求沒有網路也能還車，我在容器圖上找不到由誰負責」就可以查。不確定的時候用問的：「車鎖雲端停機一個小時，會發生什麼事？」有時候對方早就想過了，只是沒寫。' },
        { type: 'p', text: '審查不是考試，結果不是及格或不及格，而是一份待解問題的清單。每個問題都要有人負責、有期限，不然開完會就沒有人記得。' },
        { type: 'table', head: ['編號', '待解問題', '負責人', '期限', '狀態'], rows: [
          ['Q1', '佇列滿了會怎麼樣？', '小林', '週三', '已回答：容量夠放三天的事件'],
          ['Q2', '通知程式停機時，誰會知道？', '小陳', '週五', '處理中'],
        ] },
        { type: 'p', text: '練習換成校園單車系統的設計審查。下面是審查的人寫下的八個意見。' },
        { type: 'example', id: 'sa15-bike-review' },
      ],
    },
    {
      id: 'sa15-trace', title: '維持追溯：哪一份設計回答了哪一條需求',
      blocks: [
        { type: 'p', text: 'SA05 用追溯矩陣把需求連到設計與測試。到了設計的階段，矩陣的欄變得更具體：容器圖上的每一個容器，和每一份 ADR。容器說明「由誰做」，ADR 說明「用什麼方法做到」，尤其是非功能需求，往往不是某一個容器負責，而是某一個決定的結果。例如「郵件服務停機時照樣能還書」這條需求，就是由 ADR-003 回答的。' },
        { type: 'p', text: '讀矩陣的方法和 SA05 一樣：空的列，是沒有人負責的需求；空的欄，是沒有人要求的設計。審查之前自己先填一遍，可以省下大家很多時間。下面是校園單車系統的需求與設計，練習會請你填出它們的追溯矩陣。' },
        { type: 'example', id: 'sa15-bike-docs' },
      ],
    },
    {
      id: 'sa15-rules', title: 'C4 的規定、本課的規則與慣例',
      blocks: [
        { type: 'p', text: '網站檢查時，會標出每條規則的來源。ADR 與審查清單沒有國際標準，各團隊的格式都不同，用哪一種不要緊，重要的是整個團隊用同一種。' },
        { type: 'table', head: ['項目', '屬於', '說明'], rows: [
          ['脈絡圖只有一個系統，不畫裡面的東西', 'C4 的規定', '要看裡面，就畫容器圖'],
          ['容器圖要畫出系統邊界', '本課的規則', 'C4 建議畫，沒有規定一定要'],
          ['容器圖與脈絡圖往來的對象與方向都相同', '本課的規則', 'C4 沒有規定要逐條對應；一條關係可以拆成幾條'],
          ['方塊與線的形狀、顏色', '都沒有規定', 'C4 只要求圖上有說明，看得懂就好'],
          ['ADR 的替代方案自成一個部分', '常見的做法', 'Michael Nygard 在 2011 年提出的格式沒有這一部分，寫在脈絡裡；後來很多團隊把它獨立出來'],
        ] },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'sa15-q-reader', prompt: '新任的館長想知道：「這個系統停機的話，會影響到哪些別的單位？」給他看哪一張圖最適合？',
      options: ['類別圖，因為它最詳細', '脈絡圖，因為它只畫出系統與外面的人、外面的系統', '容器圖，因為它畫出所有的程式與資料庫', '循序圖，因為它說明了先後順序'],
      answer: 1, explanation: '館長問的是系統外面有誰，正是脈絡圖回答的問題，而且沒有任何技術名詞。容器圖也看得到外面的對象，但裡面的程式與資料庫對館長沒有幫助，反而難讀。類別圖與循序圖說的都是內部的細節。',
    },
    {
      id: 'sa15-q-container', prompt: '依 C4 模型，下列哪一個不是「容器」？',
      options: ['讀者手機上的 App', '存放借閱紀錄的資料庫', '負責計算罰款的一個 Java 類別', '每天半夜執行、寄出通知的程式'],
      answer: 2, explanation: '容器是可以單獨執行或存放資料的東西。一個類別沒辦法單獨執行，它住在某個容器的裡面，是第三、四層才畫的。App、資料庫、每晚執行的程式都是容器，和有沒有用 Docker 沒有關係。',
    },
    {
      id: 'sa15-q-match', prompt: '脈絡圖上有「付款平台」，容器圖上卻找不到。最恰當的處理是什麼？',
      options: ['先問清楚：是容器圖漏畫了，還是已經不用付款平台？再把兩張圖改成一致', '把脈絡圖上的付款平台刪掉，兩張圖就一致了', '不必處理，容器圖本來就比較詳細，兩張圖不同很正常', '在容器圖的邊界裡加上付款平台'],
      answer: 0, explanation: '不一致表示有一件事大家的認知不同，要先知道事實是什麼。直接刪掉，可能刪掉了一個真的存在的外部系統；放著不管，讀圖的人不知道該相信哪一張；付款平台是別人的系統，要畫在邊界的外面。',
    },
    {
      id: 'sa15-q-context', prompt: '下面四句話都出自同一份 ADR。哪一句屬於「脈絡」？',
      options: ['我們決定把圖片存在雲端的物件儲存服務', '圖片占了資料庫九成的空間，備份一次要六個小時', '每個月多付一筆儲存費，程式也要處理連不上雲端的情況', '我們考慮過把圖片壓縮，但只能省下三成'],
      answer: 1, explanation: '脈絡是做決定之前的事實與限制：現在有什麼問題。「我們決定」是決策；多付的錢與要處理的情況，是做了決定之後的後果；壓縮是考慮過但沒有採用的替代方案。',
    },
    {
      id: 'sa15-q-changed', prompt: '兩年前的 ADR-005 決定「照片存在自己的伺服器」。現在要改存在雲端，應該怎麼做？',
      options: ['打開 ADR-005，把內容改成存在雲端', '刪掉 ADR-005，避免有人看到錯誤的資訊', '不必寫，反正程式碼看得出來', '寫一份新的 ADR，並把 ADR-005 標成「已被取代」'],
      answer: 3, explanation: '新的 ADR 說明情況怎麼變、為什麼換；舊的留著，讓人知道當初的理由，也不會有人把同樣的討論再來一遍。改寫或刪除，歷史就不見了；程式碼只看得出現在存在哪裡，看不出為什麼。',
    },
    {
      id: 'sa15-q-code', prompt: '「文件即程式碼」主要解決什麼問題？',
      options: ['文件寫得太短，看不懂', '工程師不會寫作，所以改由程式自動寫出文件', '程式改了，文件卻忘了跟著改', '文件太佔空間'],
      answer: 2, explanation: '把文件放在同一個儲存庫、同一個 Pull Request 裡審查，改程式的人與審查的人都會看到文件該改了。寫得清不清楚，還是要靠人；它不是讓程式自動寫文件，程式碼說不出「為什麼」。',
    },
    {
      id: 'sa15-q-comment', prompt: '審查同事的設計時，哪一則意見最有幫助？',
      options: ['「我覺得怪怪的，你再想想。」', '「需求 R4 要兩秒內回應，但這個設計每次都要呼叫三個服務。你估算過要多久嗎？」', '「如果是我，我不會這樣設計。」', '「很好，沒有問題！」'],
      answer: 1, explanation: '它指出哪一條需求、設計的哪個地方、為什麼擔心，並且問了一個可以回答的問題。「怪怪的」「不會這樣設計」都沒有說出問題在哪裡；「沒有問題」如果沒有照清單看過，只是客氣。',
    },
    {
      id: 'sa15-q-open', prompt: '設計審查結束，列出六個待解問題。三個星期後，一個都沒有解決。最可能的原因是什麼？',
      options: ['問題太少，大家覺得不重要', '審查太早做，應該等程式寫完再審查', '沒有把問題寫進 ADR', '沒有寫下每個問題由誰負責、什麼時候要有答案'],
      answer: 3, explanation: '「大家一起處理」往往等於沒有人處理。每個問題都要有一個負責人與期限，並在下次會議追蹤。等程式寫完才審查，改起來更貴；問題有了答案、變成一個決定，才需要寫成 ADR。',
    },
    {
      id: 'sa15-q-enough', prompt: '兩個人要花三個星期，做一個只有校內使用的小工具。設計文件應該寫到什麼程度？',
      options: ['一張脈絡圖，加上一兩份重要決定的 ADR', '完整的文件，包含四個層級的圖與每一個類別的說明', '完全不必寫，兩個人用說的就好', '先寫完程式，再由工具產生文件'],
      answer: 0, explanation: '會讓人誤解、改起來又貴的才寫：系統外面有誰，以及少數難以回頭的決定，半天就寫得完。完整的四層圖，大部分很快就過時；只用說的，三個月後自己也會忘記理由；工具能畫出類別，寫不出為什麼。',
    },
  ],
  cases: {
    scenarios: [
      {
        id: 'sa15-bike-adr', title: '校園單車系統的 ADR-002',
        description: '校園單車系統讓騎士用手機租車。車鎖是另一家公司的產品，車鎖的狀態由那家公司的「車鎖雲端」管理。下面的句子出自 ADR-002「怎麼知道車子還了」。',
        cards: [
          { id: 'c1', text: '騎士鎖上車之後，要在五秒內停止計費；現在我們每 60 秒向車鎖雲端查詢一次，常常多收錢。' },
          { id: 'c2', text: '尖峰時有 800 輛車在外面，查詢的次數已經接近車鎖雲端允許的上限。' },
          { id: 'c3', text: '我們決定：騎士鎖上車時，由車鎖雲端主動通知租借服務，不再定時查詢。' },
          { id: 'c4', text: '改成每 5 秒查詢一次：程式幾乎不必改，但查詢的次數會變成 12 倍，超過上限。' },
          { id: 'c5', text: '請騎士自己在 App 按「還車」：最簡單，但忘了按的人會一直被計費。' },
          { id: 'c6', text: '停止計費的時間縮短到兩秒左右，也不會再碰到查詢次數的上限。' },
          { id: 'c7', text: '租借服務必須開放一個網址讓外面呼叫，要多做一道檢查，確認真的是車鎖雲端。' },
          { id: 'c8', text: '萬一漏掉一次通知，那輛車會一直計費，所以每天半夜還要核對一次。' },
        ],
      },
      {
        id: 'sa15-bike-life', title: '一份 ADR 的一生',
        description: 'ADR-002 從提出到退場，經過下面六件事。',
        cards: [
          { id: 'o1', text: '情況變了：換了一家車鎖，不提供主動通知。' },
          { id: 'o2', text: '小林寫好草稿，狀態是「提議中」。' },
          { id: 'o3', text: '寫一份新的 ADR-007，說明新的情況與新的決定，並且通過審查。' },
          { id: 'o4', text: '大家同意採用，狀態改成「已接受」，和程式放進同一個儲存庫。' },
          { id: 'o5', text: 'ADR-002 的狀態改成「已被 ADR-007 取代」，內容一個字也不改。' },
          { id: 'o6', text: '請維護的人與懂資訊安全的人審查草稿，補上漏掉的替代方案。' },
        ],
      },
      {
        id: 'sa15-bike-review', title: '校園單車系統的設計審查',
        description: '審查的人讀了設計文件的初稿，寫下八個意見。',
        cards: [
          { id: 'v1', text: '需求 R5 說車鎖沒有網路時也要能還車，設計裡找不到哪一部分負責。' },
          { id: 'v2', text: '脈絡圖上有付款平台，容器圖上沒有。' },
          { id: 'v3', text: '文字說「App 透過租借服務查詢」，圖上卻是 App 直接連到資料庫。' },
          { id: 'v4', text: '只寫「採用微服務」，沒有說比較過哪些做法。' },
          { id: 'v5', text: '車鎖雲端停機一個小時，正在騎車的人會怎麼樣？' },
          { id: 'v6', text: '設計裡有一個「騎乘排行榜」，沒有任何需求提到它。' },
          { id: 'v7', text: '文件寫「開鎖的速度要夠快」，沒有說幾秒算快。' },
          { id: 'v8', text: 'ADR-001 選了一家付款平台，後果的部分只寫「沒有缺點」。' },
        ],
      },
      {
        id: 'sa15-bike-docs', title: '校園單車系統的需求與設計',
        description: '設計的六個部分：三個容器（D）與三份 ADR（A）。每一個部分的說明，寫出了它照顧到哪些需求。',
        tables: [
          { id: 'needs', title: '需求', head: ['編號', '需求'], rows: [
            ['R1', '騎士可以用手機租車與還車'], ['R2', '鎖上車之後，五秒內停止計費'], ['R3', '信用卡的號碼不會存在我們的系統裡'], ['R4', '維修員看得到哪些車待修'], ['R5', '車鎖沒有網路時，也能還車'],
          ] },
          { id: 'parts', title: '設計', head: ['編號', '設計', '說明'], rows: [
            ['D1', '騎士 App', '騎士在這裡租車、還車（R1）'],
            ['D2', '維修網頁', '列出被回報故障的車，修好之後按「完成」'],
            ['D3', '租借服務', '記錄租車與還車（R1）；收到還車的通知，立刻停止計費（R2）'],
            ['A1', 'ADR-001 付款轉到付款平台', '騎士在付款平台的頁面輸入卡號，我們只收到成功或失敗'],
            ['A2', 'ADR-002 由車鎖雲端主動通知', '不再每 60 秒查詢一次，兩秒左右就知道車子還了'],
            ['A3', 'ADR-003 車鎖先記下時間', '車鎖連不上網路時，先把還車的時間記在鎖裡，連上之後再補傳'],
          ] },
        ],
      },
    ],
    exercises: [
      {
        id: 'sa15-x-adr', kind: 'classify', scenario: 'sa15-bike-adr', title: '這句話屬於 ADR 的哪一部分？',
        statement: '把 ADR-002 的八個句子，歸到脈絡、決策、替代方案與後果。',
        items: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'],
        categories: [{ id: 'context', label: '脈絡' }, { id: 'decision', label: '決策' }, { id: 'option', label: '替代方案' }, { id: 'result', label: '後果' }],
        answer: ADR_ANSWER,
        hints: ['先找決策：只有一句說「我們決定」。', '剩下的句子，說的是決定之前就存在的事、考慮過但沒採用的做法，還是決定之後才會發生的事？', '後果有好的，也有壞的。'],
        explanation: '前兩句是做決定之前的事實：多收錢、快碰到上限，是脈絡。每 5 秒查詢、請騎士自己按，都是考慮過但沒有採用的做法，各自寫出優點與不採用的理由，是替代方案。時間縮短是好的後果；要開放網址、要多做檢查、半夜要核對，是壞的後果，都是採用這個決定之後才會有的事。寫下壞的後果，接手的人才知道半夜那支核對的程式為什麼不能刪掉。',
        mistakes: [
          { answer: { ...ADR_ANSWER, c7: 'context' }, rule: 'classify.category', why: '開放網址不是原本就有的限制，是決定「由對方通知」之後，才需要做的事。' },
          { answer: { ...ADR_ANSWER, c4: 'decision' }, rule: 'classify.category', why: '每 5 秒查詢一次是考慮過、但會超過上限而放棄的做法。一份 ADR 只有一個決策。' },
          { answer: { ...ADR_ANSWER, c8: 'option' }, rule: 'classify.category', why: '半夜核對不是另一種選擇，是採用這個決定之後，為了補它的缺點而多做的事。' },
        ],
      },
      {
        id: 'sa15-x-life', kind: 'order', scenario: 'sa15-bike-life', title: '排出一份 ADR 的一生',
        statement: '把六件事依發生的先後排好。',
        items: ['o1', 'o2', 'o3', 'o4', 'o5', 'o6'],
        before: [['o2', 'o6'], ['o6', 'o4'], ['o4', 'o1'], ['o1', 'o3'], ['o3', 'o5']],
        hints: ['審查在採用之前，還是之後？', '舊的 ADR 要標成「已被 ADR-007 取代」，這時候 ADR-007 已經存在了嗎？'],
        explanation: '先寫草稿，再審查，同意之後才改成已接受。情況改變了，先寫新的 ADR 並通過審查，確定要換，才把舊的標成被取代。舊的內容不改，後來的人才看得到當初為什麼那樣決定。',
        mistakes: [
          { answer: { order: 'o2,o4,o6,o1,o3,o5' }, rule: 'order.before', why: '先採用才審查：替代方案漏掉了什麼，等到採用之後才發現就太晚了。' },
          { answer: { order: 'o2,o6,o4,o1,o5,o3' }, rule: 'order.before', why: '先把舊的標成被取代，新的卻還沒寫好、沒審查過：萬一新的沒通過，就沒有任何有效的決定了。' },
          { answer: { order: 'o1,o2,o6,o4,o3,o5' }, rule: 'order.before', why: '換車鎖是採用 ADR-002 之後才發生的事，它讓原本的理由不再成立。' },
        ],
      },
      {
        id: 'sa15-x-review', kind: 'classify', scenario: 'sa15-bike-review', title: '審查意見對應到清單的哪一項？',
        statement: '把八個審查意見，歸到本課檢查清單的四項。',
        items: ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8'],
        categories: [{ id: 'trace', label: '需求都有著落' }, { id: 'agree', label: '前後一致' }, { id: 'quality', label: '品質屬性' }, { id: 'reason', label: '決定有理由' }],
        answer: REVIEW_ANSWER,
        hints: ['哪幾個意見提到「需求」？一個是需求沒有人負責，另一個剛好相反。', '「停機會怎麼樣」「幾秒算快」問的是系統做得多好，不是做什麼。'],
        explanation: '沒有人負責的 R5，和沒有人要求的排行榜，是追溯矩陣上的空列與空欄。付款平台在一張圖上有、另一張沒有，文字與圖說得不一樣，都是前後不一致。停機時的反應是可用性，「夠快」要寫成可以量測的句子，都是品質屬性。沒有比較過別的做法、後果只寫沒有缺點，都是決定的理由沒有說清楚。',
        mistakes: [
          { answer: { ...REVIEW_ANSWER, v6: 'reason' }, rule: 'classify.category', why: '排行榜的問題不是理由寫得不好，而是根本沒有需求要它，這是追溯矩陣上的空欄。' },
          { answer: { ...REVIEW_ANSWER, v7: 'agree' }, rule: 'classify.category', why: '「夠快」並沒有和別的地方矛盾，它是沒有辦法量測、也就沒有辦法驗證。' },
          { answer: { ...REVIEW_ANSWER, v8: 'quality' }, rule: 'classify.category', why: '「沒有缺點」說的是 ADR 的後果沒有寫清楚，屬於決定的理由與代價。' },
        ],
      },
      {
        id: 'sa15-x-trace', kind: 'matrix', scenario: 'sa15-bike-docs', title: '校園單車系統的追溯矩陣',
        statement: '依設計的說明填出追溯矩陣：某個設計照顧到某條需求，就在那一格打 ✓。有些說明寫了需求的編號，有些沒有寫，要從內容判斷。',
        rows: [{ id: 'R1', label: 'R1 手機租還車' }, { id: 'R2', label: 'R2 五秒內停止計費' }, { id: 'R3', label: 'R3 不存卡號' }, { id: 'R4', label: 'R4 看得到待修' }, { id: 'R5', label: 'R5 沒網路也能還' }],
        columns: [{ id: 'D1', label: 'D1 騎士 App' }, { id: 'D2', label: 'D2 維修網頁' }, { id: 'D3', label: 'D3 租借服務' }, { id: 'A1', label: 'A1 付款轉出' }, { id: 'A2', label: 'A2 主動通知' }, { id: 'A3', label: 'A3 先記時間' }],
        values: [{ id: 'x', label: '✓' }],
        rules: [
          { rule: 'count', label: '每條需求至少有一個設計負責', per: 'row', value: 'x', min: 1 },
          { rule: 'count', label: '每個設計都追溯到某條需求', per: 'column', value: 'x', min: 1 },
          { rule: 'count', label: '團隊的約定：每份 ADR 只回答一條需求', per: 'column', value: 'x', max: 1, lines: ['A1', 'A2', 'A3'] },
          ...Object.keys(TRACE).map(key => ({ rule: 'cell' as const, label: '設計的說明提到的需求，都要打勾', row: key.split('|')[0], column: key.split('|')[1], value: 'x', must: true })),
          ...['R2|D1', 'R3|D1', 'R4|D1', 'R5|D1', 'R1|D2', 'R2|D2', 'R3|D2', 'R5|D2', 'R3|D3', 'R4|D3', 'R5|D3'].map(key => ({ rule: 'cell' as const, label: '設計的說明沒有提到的需求，不要打勾', row: key.split('|')[0], column: key.split('|')[1], value: 'x', must: false })),
        ],
        reference: TRACE,
        hints: ['先把寫了編號的說明照抄進去。', '三份 ADR 都沒有寫編號：看它解決的是什麼問題，再找是哪一條需求。', '填完之後，看看有沒有空的列或空的欄。'],
        explanation: '寫了編號的照抄：D1 對應 R1，D3 對應 R1 與 R2。維修網頁列出故障的車，對應 R4。付款轉到付款平台，卡號就不會經過我們，對應 R3。主動通知讓停止計費從一分鐘縮短到兩秒，對應 R2。車鎖先記下時間，對應 R5。R3 與 R5 沒有任何容器負責，全靠兩份 ADR 回答：如果只看容器圖，會以為這兩條需求被忘記了。',
        mistakes: [
          { answer: without(TRACE, 'R5|A3'), rule: 'matrix.count', why: '漏了 ADR-003：R5 變成沒有人負責的需求，ADR-003 也變成沒有人要求的設計。' },
          { answer: { ...TRACE, 'R2|A3': 'x' }, rule: 'matrix.count', why: 'ADR-003 讓車子在沒有網路時也能還，但那時候還沒有人知道車還了，五秒內停止計費不是它做到的。' },
          { answer: { ...TRACE, 'R3|D3': 'x' }, rule: 'matrix.cell', why: '租借服務的說明沒有提到卡號；不存卡號，是靠 ADR-001 把付款轉出去做到的。' },
        ],
      },
    ],
  },
  models: {
    diagrams: [
      {
        id: 'sa15-d-context', title: '圖書館系統的脈絡圖',
        description: '中間是圖書館系統。讀者用它查書與預約，館員用它借還書；它向校務系統查學籍，請郵件服務寄通知。',
        diagram: architecture({
          view: 'context', nodes: [['system', LIBRARY], ...LIB_OUTSIDE],
          links: [['use', '讀者', LIBRARY, '查書與預約'], ['use', '館員', LIBRARY, '借書與還書'], ['call', LIBRARY, '校務系統', '查學籍'], ['call', LIBRARY, '郵件服務', '寄通知']],
        }, 'a'),
      },
      {
        id: 'sa15-d-containers', title: '圖書館系統的容器圖',
        description: '系統邊界裡有讀者網頁、櫃台程式、圖書館服務、圖書館資料庫、還書佇列與通知程式。讀者使用讀者網頁，館員使用櫃台程式，兩者都呼叫圖書館服務；圖書館服務讀寫資料庫、向校務系統查學籍，並把還書的事件發布到佇列；通知程式訂閱佇列，請郵件服務寄信。',
        diagram: architecture({
          view: 'container', refines: LIB_REFINES, boundary: LIBRARY,
          nodes: [...LIB_OUTSIDE, ['container', '讀者網頁', LIBRARY], ['container', '櫃台程式', LIBRARY], ['container', '圖書館服務', LIBRARY], ['database', '圖書館資料庫', LIBRARY], ['queue', '還書佇列', LIBRARY], ['container', '通知程式', LIBRARY]],
          links: [['use', '讀者', '讀者網頁'], ['use', '館員', '櫃台程式'], ['call', '讀者網頁', '圖書館服務'], ['call', '櫃台程式', '圖書館服務'], ['read', '圖書館服務', '圖書館資料庫'], ['write', '圖書館服務', '圖書館資料庫'],
            ['call', '圖書館服務', '校務系統', '查學籍'], ['publish', '圖書館服務', '還書佇列', '書已歸還'], ['subscribe', '通知程式', '還書佇列', '書已歸還'], ['call', '通知程式', '郵件服務', '寄通知']],
        }, 'b'),
        impact: ['郵件服務', '圖書館資料庫'],
      },
      {
        id: 'sa15-d-mismatch', title: '和脈絡圖對不起來的容器圖',
        description: '改版後的容器圖：圖書館服務請郵件服務寄信，也請簡訊公司傳簡訊；圖上沒有校務系統。脈絡圖有校務系統，沒有簡訊公司。',
        diagram: architecture({
          view: 'container', refines: LIB_REFINES, boundary: LIBRARY,
          nodes: [['person', '讀者'], ['person', '館員'], ['external-system', '郵件服務'], ['external-system', '簡訊公司'], ['container', '讀者網頁', LIBRARY], ['container', '櫃台程式', LIBRARY], ['container', '圖書館服務', LIBRARY], ['database', '圖書館資料庫', LIBRARY]],
          links: [['use', '讀者', '讀者網頁'], ['use', '館員', '櫃台程式'], ['call', '讀者網頁', '圖書館服務'], ['call', '櫃台程式', '圖書館服務'], ['read', '圖書館服務', '圖書館資料庫'], ['write', '圖書館服務', '圖書館資料庫'],
            ['call', '圖書館服務', '郵件服務', '寄通知'], ['call', '圖書館服務', '簡訊公司', '傳簡訊']],
        }, 'm'),
        shows: ['c4.refine'],
      },
    ],
    exercises: [
      {
        id: 'sa15-x-context', kind: 'build', title: '畫出校園單車系統的脈絡圖',
        statement: '替「校園單車系統」畫脈絡圖。騎士用這個系統租車與還車，維修員用它查看待修的車。收租金的時候，系統呼叫「付款平台」。車鎖由另一家公司的「車鎖雲端」管理：騎士租車時，系統呼叫它開鎖；騎士鎖上車時，由車鎖雲端主動呼叫系統，回報還車。系統裡面有一個 App、一個資料庫，這些都不畫在脈絡圖上。線上的說明從清單裡選。',
        hints: ['人物連到系統用「使用」，系統之間用「呼叫」。', '箭頭從發起的一方指出去：開鎖是誰找誰？回報還車呢？', '系統與車鎖雲端之間，有兩條方向相反的線。'],
        explanation: '脈絡圖只有一個系統，周圍是兩種人與兩個外部系統。系統與車鎖雲端之間有兩條線，因為兩邊都會主動找對方：租車時我們找它，還車時它找我們。這兩個方向差很多：我們呼叫別人，對方停機時我們會失敗；別人呼叫我們，表示我們要開放一個網址讓外面呼叫，要多想一層安全。',
        terms: [...terms(['system', 'boundary'], BIKES), ...terms(['person', 'external-system'], '騎士', '維修員'), ...terms(['external-system', 'person'], '付款平台', '車鎖雲端'), ...terms(['container'], '騎士 App'), ...terms(['database'], '租借資料庫')],
        labels: ['租車與還車', '查看待修的車', '收租金', '開鎖', '回報還車'],
        starter: context([], [['system', BIKES]]),
        solution: context(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：收租金時，由系統主動找付款平台', check: 'edge', kind: 'call', from: BIKES, to: '付款平台' },
          { id: 'R2', label: '需求 R2：租車時，由系統主動找車鎖雲端', check: 'edge', kind: 'call', from: BIKES, to: '車鎖雲端' },
          { id: 'R3', label: '需求 R3：還車時，由車鎖雲端主動找系統', check: 'edge', kind: 'call', from: '車鎖雲端', to: BIKES },
        ],
        mistakes: [
          { diagram: context(relink(CONTEXT_LINKS, `call 車鎖雲端 ${BIKES}`)), rule: 'R3', why: '少了回報還車：系統只會開鎖，不會知道車子還了，就會一直計費。' },
          { diagram: context([...CONTEXT_LINKS, ['write', BIKES, '租借資料庫']], [['system', BIKES], ...BIKE_OUTSIDE, ['database', '租借資料庫']]), rule: 'c4.context', why: '資料庫是系統裡面的東西，脈絡圖上看不到它。' },
          { diagram: context(relink(CONTEXT_LINKS, `call ${BIKES} 付款平台`, ['call', '付款平台', BIKES, '收租金'])), rule: 'R1', why: '方向反了：收租金是我們找付款平台，不是它來找我們。' },
          { diagram: context(relink(CONTEXT_LINKS, `use 騎士 ${BIKES}`, ['use', '騎士', '騎士 App', '租車與還車'], ['call', '騎士 App', BIKES]), [['system', BIKES], ...BIKE_OUTSIDE, ['container', '騎士 App']]), rule: 'c4.context', why: 'App 是系統的一部分，到容器圖才打開來看。' },
          { diagram: context(relink(CONTEXT_LINKS, `use 騎士 ${BIKES}`, ['use', '騎士', '車鎖雲端', '租車與還車'])), rule: `ref:edge:use:騎士>${BIKES}`, why: '騎士摸得到車鎖，但他操作的是我們的系統；車鎖雲端是我們在背後呼叫的。' },
        ],
      },
      {
        id: 'sa15-x-containers', kind: 'build', title: '打開來：校園單車系統的容器圖',
        statement: '左邊是校園單車系統的脈絡圖。請把系統打開，畫出容器圖，而且要和脈絡圖一致。系統裡有四個容器：騎士用的「騎士 App」、維修員用的「維修網頁」、後端的「租借服務」，以及「租借資料庫」。騎士 App 與維修網頁都呼叫租借服務，不會自己碰資料庫；租借資料庫只由租借服務讀取與寫入。和付款平台、車鎖雲端的往來，全部由租借服務負責。線上不必寫說明。',
        hints: ['四個容器都要放在系統邊界裡；人物與外部系統在外面。', '脈絡圖上有五條線，每一條在容器圖上都要找得到：外面的對象相同、方向也相同。', '租借服務與資料庫之間要畫兩條：讀取與寫入。'],
        explanation: '脈絡圖上接到系統的五條線，現在各自接到某一個容器：騎士接到 App，維修員接到網頁，另外三條都接到租借服務。付款與開鎖集中在租借服務，是因為 App 裝在別人的手機上，把付款的金鑰或資料庫的密碼放進 App，等於交給任何拆開它的人。',
        terms: [...terms(['boundary', 'system'], BIKES), ...terms(['person'], '騎士', '維修員'), ...terms(['external-system', 'container'], '付款平台', '車鎖雲端'), ...terms(['container', 'component'], '騎士 App', '維修網頁', '租借服務'), ...terms(['database', 'queue'], '租借資料庫'), ...terms(['component'], '計費規則')],
        fixed: [{ id: FIXED, title: '校園單車系統的脈絡圖', diagram: context(CONTEXT_LINKS, undefined, 'f') }],
        starter: containers([], BIKE_OUTSIDE),
        solution: containers(),
        fromReference: true,
        checks: [
          { id: 'R1', label: '需求 R1：騎士 App 不會自己碰資料庫', check: 'no-path', from: '騎士 App', to: '租借資料庫', avoid: '租借服務' },
          { id: 'R2', label: '需求 R2：維修網頁不會自己碰資料庫', check: 'no-path', from: '維修網頁', to: '租借資料庫', avoid: '租借服務' },
          { id: 'R3', label: '需求 R3：收租金由租借服務負責', check: 'edge', kind: 'call', from: '租借服務', to: '付款平台' },
          { id: 'R4', label: '需求 R4：還車的通知由租借服務接', check: 'edge', kind: 'call', from: '車鎖雲端', to: '租借服務' },
        ],
        mistakes: [
          { diagram: containers(relink(CONTAINER_LINKS, 'call 車鎖雲端 租借服務')), rule: 'c4.refine', why: '脈絡圖上有「車鎖雲端回報還車」，打開之後卻沒有任何容器接這個通知。' },
          { diagram: containers([...CONTAINER_LINKS, ['read', '騎士 App', '租借資料庫']]), rule: 'R1', why: 'App 直接讀資料庫：資料庫的密碼就得放在每個人的手機裡。' },
          { diagram: containers(relink(CONTAINER_LINKS, 'call 租借服務 付款平台', ['call', '騎士 App', '付款平台'])), rule: 'R3', why: '由 App 呼叫付款平台：和脈絡圖沒有矛盾，卻把收錢的動作交給了別人手上的程式。' },
          { diagram: containers(CONTAINER_LINKS, [...BIKE_OUTSIDE.filter(n => n[1] !== '付款平台'), ['external-system', '付款平台', BIKES], ...INSIDE]), rule: 'c4.container', why: '付款平台是別的公司的系統，要放在邊界外面。' },
          { diagram: containers([...CONTAINER_LINKS, ['call', '租借服務', '計費規則']], [...BIKE_OUTSIDE, ...INSIDE, ['component', '計費規則', BIKES]]), rule: 'c4.container', why: '計費規則是租借服務裡面的一個部分，不能單獨執行，到下一層的元件圖才畫。' },
        ],
      },
    ],
  },
};
