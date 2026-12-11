import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { WebExample } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * DSY08 設計系統文件 (DSY-3). The design-systems island's lesson on documentation, case-analysis first: its DSY_SHAPES row
 * is ['case-analysis', 'web-code'] with stages CA1 and W5, and no webCode.modes (two fixed example pages, no panel and no
 * page exercise; as DSY06). Documentation is taught as the interface teammates use: a newcomer picks the right component,
 * uses it and copies a working example without asking anyone. The subjects are the components the island already
 * specified: DSY05's button (主要／安靜／危險) and DSY06's dialog (title, body, actions, tone).
 * Pages: 潮汐's button page with a checkable heading outline, a table of contents and code as text (W5 headings, role and
 * name), and the same content as a wall of text (a title that is only a big div, h5 then h3 chosen by size, the code in a
 * picture without alt): its faults are stated as facts that hold (count, role, style, attr), since an `observe` must pass.
 * Case part (all CA1): twelve notes sorted into do, don't and "not on this page" (classify); eight drafts of a rule sorted
 * by this lesson's three questions: can it be judged, has it a reason, has it an alternative (classify; the first question
 * a draft fails is its answer, so each has one); nine snippets sorted by the four conditions of an example that can be
 * copied as it is (classify, instead of the audit row's `select`: the learner says which condition fails); the page's
 * seven sections ordered by the reader's questions (order, with two free pairs); and a month of the site's searches (a
 * choice ranked from a table). `<tide-button>` and `<tide-dialog>` are the lesson's public names of the web components:
 * DSY05's `.btn` classes are their inside. The three questions, four conditions and section order are teaching models,
 * said so in the text; the text says what the headings check verifies and claims no WCAG conformance. Sources checked
 * 2026-12-11: GOV.UK Design System (button and radios pages), W3C WAI page-structure tutorial, WebAIM survey 11.
 */

// ---- web-code: two fixed pages (observe only, no panel, so no style.css and no link to one) ---------------------------
const page = (title: string, style: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜潮汐設計系統</title>
  <style>
${style}
  </style>
</head>
<body>
${body}
</body>
</html>`;

const BASE = String.raw`    body { margin: 0; padding: 16px; font-family: sans-serif; font-size: 16px; line-height: 1.6; color: #1d2b42; background-color: #ffffff; }
    main { max-width: 560px; }`;

const DOC_STYLE = String.raw`${BASE}
    h1 { margin: 0 0 8px; font-size: 26px; line-height: 1.3; }
    h2 { margin: 28px 0 8px; padding-top: 12px; border-top: 1px solid #d5dbe3; font-size: 20px; line-height: 1.3; }
    h3 { margin: 16px 0 8px; font-size: 17px; line-height: 1.3; }
    p, ul { margin: 0 0 12px; }
    .toc { padding: 12px 16px; border: 1px solid #d5dbe3; border-radius: 6px; }
    .toc ul { margin: 0; padding-left: 20px; }
    a { color: #1e5bb8; }
    .demo { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px; border: 1px solid #d5dbe3; border-radius: 6px 6px 0 0; }
    .code { margin: 0 0 12px; padding: 12px; border-radius: 0 0 6px 6px; background-color: #1d2b42; color: #ffffff; font-size: 14px; white-space: pre-wrap; overflow-wrap: anywhere; }
    table { border-collapse: collapse; }
    caption { padding-bottom: 4px; text-align: left; font-size: 14px; color: #4a5568; }
    th, td { padding: 4px 8px; border: 1px solid #d5dbe3; text-align: left; vertical-align: top; }
    /* 下面是按鈕元件自己的樣式（DSY05） */
    .btn { padding: 8px 16px; border: 2px solid transparent; border-radius: 6px; font-family: inherit; font-size: 16px; line-height: 24px; }
    .btn--primary { background-color: #1e5bb8; color: #ffffff; }
    .btn--quiet { background-color: #ffffff; color: #1e5bb8; }
    .btn--sm { padding: 4px 12px; font-size: 14px; line-height: 20px; }
    .btn:focus-visible { outline: 3px solid #174a96; outline-offset: 2px; }`;

const DOC_BODY = String.raw`  <main>
    <h1>按鈕 Button</h1>
    <p>讓使用者在原地完成一個動作，例如加入購物車、送出訂單。</p>
    <nav class="toc" aria-label="這一頁的內容">
      <ul>
        <li><a href="#use">什麼時候用</a></li>
        <li><a href="#avoid">什麼時候不要用</a></li>
        <li><a href="#examples">範例</a></li>
        <li><a href="#props">屬性</a></li>
        <li><a href="#a11y">無障礙</a></li>
        <li><a href="#changes">最近的變更</a></li>
      </ul>
    </nav>

    <h2 id="use">什麼時候用</h2>
    <ul>
      <li>畫面上最重要的一個動作：用主要按鈕，一個畫面最多一個。</li>
      <li>可以略過的動作，例如「稍後再看」：用安靜按鈕。</li>
      <li>無法復原的動作，例如「刪除地址」：用危險按鈕，放在確認的對話框裡。</li>
    </ul>

    <h2 id="avoid">什麼時候不要用</h2>
    <ul>
      <li>打開另一頁：改用連結，因為按鈕讓人以為按下去會留在原地。</li>
      <li>只想引人注意：不要用危險按鈕，改用主要按鈕，因為紅色代表無法復原。</li>
    </ul>

    <h2 id="examples">範例</h2>
    <h3>主要與安靜</h3>
    <div class="demo">
      <button class="btn btn--primary" id="demo-cart" type="button">加入購物車</button>
      <button class="btn btn--quiet" type="button">稍後再看</button>
    </div>
    <pre class="code" id="code-cart"><code>&lt;tide-button variant="primary"&gt;加入購物車&lt;/tide-button&gt;
&lt;tide-button variant="quiet"&gt;稍後再看&lt;/tide-button&gt;</code></pre>
    <h3>小尺寸，放在工具列</h3>
    <div class="demo">
      <button class="btn btn--quiet btn--sm" type="button">收藏書評</button>
    </div>
    <pre class="code"><code>&lt;tide-button variant="quiet" size="small"&gt;收藏書評&lt;/tide-button&gt;</code></pre>

    <h2 id="props">屬性</h2>
    <table>
      <caption>按鈕的屬性</caption>
      <tr><th scope="col">名稱</th><th scope="col">可以填的值</th><th scope="col">沒寫時</th></tr>
      <tr><td><code>variant</code></td><td>primary、quiet、danger</td><td>quiet</td></tr>
      <tr><td><code>size</code></td><td>small、medium、large</td><td>medium</td></tr>
      <tr><td><code>disabled</code></td><td>寫上就是停用</td><td>可以按</td></tr>
    </table>

    <h2 id="a11y">無障礙</h2>
    <ul>
      <li>元件已經做好：鍵盤焦點的外框、文字的對比。</li>
      <li>頁面要自己做：文字說出按下去的結果；同一頁有兩個「刪除」時，寫出刪除什麼。</li>
    </ul>

    <h2 id="changes">最近的變更</h2>
    <p>2.1.0：新增小尺寸。更早的變更在「版本」頁。</p>
  </main>`;

const docPage: WebExample = {
  id: 'dsy08-doc-page', title: '潮汐按鈕的文件頁',
  description: '潮汐按鈕的文件頁，也是這一課要學會寫的東西。按目錄的連結，會捲到那一節。預覽裡的按鈕是元件畫出來的樣子，深色方塊裡才是隊友要複製的程式碼：按鈕內部的 class（DSY05 的 `btn btn--primary`）不會出現在裡面，因為使用元件的人只需要標籤與屬性。',
  files: { html: page('按鈕', DOC_STYLE, DOC_BODY) },
  observe: [
    { check: 'headings', label: '標題的大綱完整：一個 h1 在最前面，底下是 h2，範例裡才有 h3，沒有跳級' },
    { check: 'count', selector: 'main h2[id]', count: 6, label: '六節各有一個 h2，而且都有 `id`，可以從別的地方直接連過來' },
    { check: 'role', selector: '.toc', role: 'navigation', label: '目錄是導覽區：role 是 navigation（本站簡化的規則，不是螢幕閱讀器的輸出）' },
    { check: 'name', selector: '.toc', text: '這一頁的內容', label: '目錄有名稱「這一頁的內容」（同一套簡化規則）' },
    { check: 'text', selector: '#avoid', text: '什麼時候不要用', label: '標題就是讀者的問題：「什麼時候不要用」' },
    { check: 'text', selector: '#code-cart', text: '<tide-button variant="primary">加入購物車</tide-button>', match: 'includes', label: '範例的程式碼是文字，寫著 `<tide-button variant="primary">`：可以選取、複製，也搜尋得到' },
    { check: 'name', selector: '#demo-cart', text: '加入購物車', label: '畫面上的示範按鈕名稱是「加入購物車」，和程式碼裡的字一樣（同一套簡化規則）' },
    { check: 'name', selector: 'table', text: '按鈕的屬性', label: '屬性表的名稱來自它的標題列「按鈕的屬性」（同一套簡化規則）' },
  ],
};

/** The code example as a picture (a data: URI, so the page requests nothing): its text can be neither copied nor found. */
const SHOT = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='64'%3E%3Crect width='480' height='64' rx='6' fill='%231d2b42'/%3E"
  + "%3Cg font-family='monospace' font-size='13' fill='%23ffffff'%3E%3Ctext x='12' y='26'%3E%26lt;tide-button variant=%26quot;primary%26quot;%26gt;加入購物車%26lt;/tide-button%26gt;%3C/text%3E"
  + "%3Ctext x='12' y='48'%3E%26lt;tide-button variant=%26quot;quiet%26quot;%26gt;稍後再看%26lt;/tide-button%26gt;%3C/text%3E%3C/g%3E%3C/svg%3E";

const WALL_STYLE = String.raw`${BASE}
    .big { margin: 0 0 8px; font-size: 26px; font-weight: 700; line-height: 1.3; }
    p { margin: 0 0 12px; }
    h5 { margin: 0 0 4px; font-size: 14px; }
    h3 { margin: 0 0 4px; font-size: 17px; }
    img { max-width: 100%; height: auto; }`;

const WALL_BODY = String.raw`  <main>
    <div class="big">按鈕 Button</div>
    <p>按鈕讓使用者在原地完成一個動作，例如加入購物車、送出訂單。畫面上最重要的一個動作用主要按鈕，一個畫面最多一個，可以略過的動作例如「稍後再看」用安靜按鈕，無法復原的動作例如「刪除地址」用危險按鈕，放在確認的對話框裡。打開另一頁要改用連結，因為按鈕讓人以為按下去會留在原地，只想引人注意時也不要用危險按鈕，改用主要按鈕，因為紅色代表無法復原。variant 可以填 primary、quiet、danger，沒寫時是 quiet，size 可以填 small、medium、large，沒寫時是 medium，寫上 disabled 就是停用。</p>
    <h5>注意</h5>
    <p>鍵盤焦點的外框和文字的對比元件已經做好，頁面要自己做的是文字說出按下去的結果，同一頁有兩個「刪除」時要寫出刪除什麼。2.1.0 新增了小尺寸，更早的變更在「版本」頁。</p>
    <h3>範例</h3>
    <img src="${SHOT}" width="480" height="64">
  </main>`;

const wallPage: WebExample = {
  id: 'dsy08-wall', title: '同樣的內容，一整片文字',
  description: '內容和上一頁幾乎相同，只是作者一口氣寫成兩段，標題依「看起來的大小」選：最大的「按鈕 Button」只是放大的文字，「注意」想要小一點，就用了 h5。範例則是一張程式碼的截圖。試著在這一頁找「什麼時候不要用按鈕」，再和上一頁比較。',
  files: { html: page('按鈕（一整片文字）', WALL_STYLE, WALL_BODY) },
  observe: [
    { check: 'style', selector: '.big', property: 'font-size', value: '26px', label: '「按鈕 Button」是畫面上最大的字，和上一頁的 h1 一樣是 26px' },
    { check: 'role', selector: '.big', role: 'generic', label: '但它不是標題：它是一個普通的 `div`，role 是 generic（本站簡化的規則）' },
    { check: 'count', selector: 'h1', count: 0, label: '整頁沒有 h1：依標題跳著讀的人，找不到這一頁的開頭' },
    { check: 'count', selector: 'h1, h2, h3, h4, h5, h6', count: 2, label: '整頁只有兩個標題，上一頁有九個' },
    { check: 'text', selector: 'h1, h2, h3, h4, h5, h6', text: '注意', label: '第一個標題是 h5「注意」：只看標題，猜不出這一頁在講什麼，也看不到「什麼時候用」' },
    { check: 'count', selector: 'pre, code', count: 0, label: '沒有任何一行文字的程式碼：範例是圖片，不能選取、複製，頁內搜尋也找不到' },
    { check: 'attr', selector: 'img', name: 'alt', match: 'absent', label: '截圖沒有替代文字：看不到圖的人，不知道這裡有範例' },
    { check: 'count', selector: 'nav, a', count: 0, label: '沒有目錄，也沒有可以連過來的地方：要請人看某一句話，只能說「第一段中間」' },
  ],
};

// ---- case-analysis: do, don't, or not on this page -------------------------------------------------------------------
const notes: CaseScenario = {
  id: 'dsy08-notes', title: '和按鈕有關的十二則筆記',
  description: '潮汐小組要寫按鈕的文件頁，先從聊天室、設計審查與程式審查裡，收集了十二則和按鈕有關的筆記。有些是產品裡的做法，可以當成「可以」或「不可以」的例子；有些雖然提到按鈕，卻不該寫在這一頁。小組已經寫好按鈕的五條使用指南，也說好了每一種內容放在哪裡。',
  tables: [
    { id: 'guide', title: '按鈕的使用指南', head: ['編號', '規則'], rows: [
      ['G1', '一個畫面最多一個主要按鈕，給使用者最可能要做的那個動作。'],
      ['G2', '安靜按鈕給可以略過的動作；放進工具列時用小尺寸。'],
      ['G3', '危險按鈕只給無法復原的動作，用標準尺寸，放在請使用者再確認一次的對話框裡。'],
      ['G4', '打開另一頁用連結，不用按鈕。'],
      ['G5', '按鈕的文字用動詞說出按下去的結果，例如「加入購物車」。'],
    ] },
    { id: 'homes', title: '每一種內容放在哪裡', head: ['內容', '放在哪裡'], rows: [
      ['按鈕怎麼選、怎麼用', '按鈕的文件頁'],
      ['別的元件怎麼用', '那個元件自己的文件頁'],
      ['每一版改了什麼', '變更紀錄'],
      ['程式為什麼這樣寫', '程式裡的註解'],
      ['標誌與品牌形象', '品牌手冊'],
    ] },
  ],
  cards: [
    { id: 'n-book', text: '書籍頁：「加入購物車」用主要按鈕，旁邊的「稍後再看」用安靜按鈕。' },
    { id: 'n-delete', text: '「刪除這個地址？」的對話框：「刪除地址」用標準尺寸的危險按鈕，「保留地址」用安靜按鈕。' },
    { id: 'n-tools', text: '書評的工具列：「收藏書評」「複製網址」用小尺寸的安靜按鈕。' },
    { id: 'n-order', text: '點餐頁：「送出訂單」是唯一的動作，用安靜按鈕，畫面比較清爽。' },
    { id: 'n-three', text: '活動頁：「立即報名」「加入行事曆」「分享給朋友」都很重要，三個都用主要按鈕。' },
    { id: 'n-clear', text: '搜尋頁：「清除搜尋條件」用危險按鈕，紅色比較醒目；按錯了，再選一次條件就好。' },
    { id: 'n-reviews', text: '書籍頁：「查看全部書評」用安靜按鈕，按下去打開書評頁。' },
    { id: 'n-yesno', text: '「取消這筆訂單？」的對話框：兩個按鈕分別寫「是」與「否」。' },
    { id: 'n-focus', text: '對話框打開時，鍵盤焦點要移進對話框，不要留在打開它的那個按鈕上。' },
    { id: 'n-versions', text: '2.1.0 新增小尺寸、2.2.0 調整按下時的底色、2.2.1 修正停用時的文字對比。' },
    { id: 'n-outline', text: '焦點外框用 `outline` 畫，不用 `border`，因為 `border` 會讓按鈕在取得焦點時跳動；之後改程式的人不要改回去。' },
    { id: 'n-logo', text: '書店的標誌四周至少留 16px 的空白，不要貼著按鈕或文字。' },
  ],
};
const NOTES: Record<string, string> = {
  'n-book': 'do', 'n-delete': 'do', 'n-tools': 'do', 'n-order': 'dont', 'n-three': 'dont', 'n-clear': 'dont', 'n-reviews': 'dont', 'n-yesno': 'dont',
  'n-focus': 'else', 'n-versions': 'else', 'n-outline': 'else', 'n-logo': 'else',
};
const notesExercise: CaseExercise = {
  id: 'dsy08-x-notes', kind: 'classify', scenario: 'dsy08-notes', title: '可以、不可以，還是不寫在這一頁',
  statement: '把十二則筆記歸到「可以」（當成正確用法的例子）、「不可以」（當成錯誤用法的例子），或「不屬於這份文件」。先問：這一則在說按鈕怎麼選、怎麼用嗎？不是的話，它該放在別的地方；是的話，再對照五條使用指南，看它是對是錯。',
  items: ['n-order', 'n-focus', 'n-book', 'n-clear', 'n-versions', 'n-tools', 'n-yesno', 'n-outline', 'n-three', 'n-delete', 'n-logo', 'n-reviews'],
  categories: [{ id: 'do', label: '可以' }, { id: 'dont', label: '不可以' }, { id: 'else', label: '不屬於這份文件' }],
  answer: NOTES,
  hints: [
    '提到「按鈕」兩個字，不代表就是按鈕的用法：找出這一則真正在規定誰、寫給誰看。',
    '筆記裡附的理由（清爽、醒目、都很重要）聽起來都有道理，但要以使用指南為準。',
    '「清除搜尋條件」按錯了，再選一次就好：它算無法復原嗎？',
  ],
  explanation: '可以的三則：書籍頁一個主要、一個安靜（G1、G2）；刪除地址放在確認的對話框裡，用標準尺寸的危險按鈕（G3）；工具列用小尺寸的安靜按鈕（G2）。不可以的五則，每一則寫進文件時，都要接著寫改用什麼：「送出訂單」改用主要按鈕（G2）；活動頁只留「立即報名」是主要按鈕，其他改成安靜（G1）；「清除搜尋條件」改用安靜按鈕（G3）；「查看全部書評」改用連結（G4）；「是」與「否」改成「取消訂單」與「保留訂單」（G5），不然「取消這筆訂單？」底下的「否」，要想一下才知道是取消還是不取消。不屬於這份文件的四則：對話框的焦點寫在對話框的文件頁；三個版本改了什麼寫在變更紀錄，按鈕頁最多留一句最近的變更；`outline` 的理由是寫給改程式的人看的，放在程式的註解，使用按鈕的人不需要知道；標誌的留白寫在品牌手冊。同一件事寫在兩個地方，改的時候就會漏掉一個。',
  mistakes: [
    { answer: { ...NOTES, 'n-order': 'do' }, rule: 'classify.category', why: '「畫面比較清爽」聽起來是好的理由，就當成正確的例子：但安靜按鈕給可以略過的動作（G2），「送出訂單」是這一頁唯一的動作，用了安靜按鈕，顧客可能以為訂單已經送出。' },
    { answer: { ...NOTES, 'n-focus': 'do' }, rule: 'classify.category', why: '這一則說得對，也提到按鈕，就收進來：但它規定的是對話框打開時的行為，查對話框的人不會翻到按鈕這一頁。寫在對話框的文件頁，需要時從這裡連過去。' },
    { answer: { ...NOTES, 'n-clear': 'do' }, rule: 'classify.category', why: '以為危險按鈕就是「醒目的按鈕」：紅色在潮汐的意思是無法復原（G3）。清除條件隨時可以重選，用了紅色，使用者真的遇到危險的動作時，就不會停下來想。' },
    { answer: { ...NOTES, 'n-versions': 'do' }, rule: 'classify.category', why: '三個版本都和按鈕有關，就全部抄進按鈕頁：第一次來的人只想知道怎麼用，不需要歷史；抄一份，變更紀錄更新時這裡就過期了。放變更紀錄，這一頁連過去。' },
  ],
};

// ---- case-analysis: is a rule ready to publish -----------------------------------------------------------------------
const drafts: CaseScenario = {
  id: 'dsy08-drafts', title: '八條規範的草稿',
  description: '潮汐小組分頭寫按鈕的規範，交來八條草稿。發布之前，每一條依序問三個問題。一、看得出對錯嗎：兩個人拿它看同一個畫面，會得到同樣的答案嗎？二、有理由嗎：它說了為什麼嗎？三、有替代做法嗎：它叫人不要做某件事時，說了改用什麼嗎？第一個答「沒有」的問題，就是這條草稿最先要修的地方；三個都答「有」，就可以發布。',
  cards: [
    { id: 'w-primary', text: '一個畫面最多一個主要按鈕，因為兩個都搶眼時，使用者分不出先按哪一個；其他動作改用安靜按鈕。' },
    { id: 'w-link', text: '打開另一頁不要用按鈕，改用連結：用螢幕閱讀器的人聽到「按鈕」，會以為按下去留在原地。' },
    { id: 'w-nice', text: '按鈕要適當使用，維持畫面的美觀與一致。' },
    { id: 'w-many', text: '主要按鈕不要放太多，因為畫面會很亂；盡量改用其他按鈕。' },
    { id: 'w-red', text: '不要用危險按鈕吸引注意；想要更醒目，改用主要按鈕。' },
    { id: 'w-size', text: '工具列一律用小尺寸的安靜按鈕，不用標準尺寸的主要按鈕。' },
    { id: 'w-ok', text: '對話框的按鈕不要只寫「確定」，因為很多人不讀上面的說明，不知道按下去會發生什麼事。' },
    { id: 'w-bar', text: '危險按鈕不要放進工具列，因為那裡的按鈕又小又靠近，很容易誤按。' },
  ],
};
const DRAFTS: Record<string, string> = {
  'w-primary': 'ready', 'w-link': 'ready', 'w-nice': 'vague', 'w-many': 'vague', 'w-red': 'reason', 'w-size': 'reason', 'w-ok': 'instead', 'w-bar': 'instead',
};
const draftsExercise: CaseExercise = {
  id: 'dsy08-x-drafts', kind: 'classify', scenario: 'dsy08-drafts', title: '哪幾條規範可以發布',
  statement: '依序用三個問題檢查八條草稿：看得出對錯嗎、有理由嗎、有替代做法嗎。把每一條歸到它最先要修的地方；三個問題都過關的，歸到「可以發布」。',
  items: ['w-many', 'w-link', 'w-ok', 'w-red', 'w-primary', 'w-nice', 'w-bar', 'w-size'],
  categories: [
    { id: 'ready', label: '可以發布' }, { id: 'vague', label: '先修：看不出對錯' }, { id: 'reason', label: '先修：沒有理由' }, { id: 'instead', label: '先修：沒有替代做法' },
  ],
  answer: DRAFTS,
  hints: [
    '先找沒有數字、也沒有具體情況的字：適當、太多、盡量。拿它看一個有兩個主要按鈕的畫面，算不算違反？',
    '理由常跟在「因為」或冒號後面。只說改用什麼，不算理由。',
    '讀完一條「不要」，問自己：那我現在該怎麼做？答不出來，就是缺替代做法。',
  ],
  explanation: '可以發布的兩條，規則、理由、替代做法都有：一個畫面最多一個主要按鈕；打開另一頁改用連結。其他六條可以這樣修。看不出對錯的：「適當使用」拆成幾條做得到的規則；「不要放太多」把「太多」換成數字，「一個畫面最多一個」，它雖然有理由也有替代做法，但兩個人對「太多」的答案不會一樣，再好的理由也用不上。沒有理由的：「不要用危險按鈕吸引注意」補上「因為紅色代表無法復原，用在別處，真的危險時就沒有人停下來」；工具列那一條補上「因為工具列的動作都可以略過，又要在一行裡放得下」。沒有替代做法的：「不要只寫『確定』」補上「改寫按下去的結果，例如『刪除地址』」；工具列的危險按鈕補上「改放在『更多』選單裡，選了之後再用對話框確認」。有了理由，讀者遇到文件沒寫到的情況，也推得出該怎麼做；有了替代做法，他才不必再去問人。這三個問題是本課整理的教學模型；「可以」的規則沒有叫人不要做什麼，通常只需要前兩個。',
  mistakes: [
    { answer: { ...DRAFTS, 'w-many': 'ready' }, rule: 'classify.category', why: '有「因為」也有「改用」，看起來三樣都齊了：但「太多」是幾個？一個人覺得三個才算多，另一個人覺得兩個就多了，同一個畫面會得到不同的答案。' },
    { answer: { ...DRAFTS, 'w-bar': 'ready' }, rule: 'classify.category', why: '規則清楚、理由也有說服力，就以為可以發布：但讀的人手上正有一個「刪除」要放，這條只說不能放工具列，他還是要去問該放哪裡。' },
    { answer: { ...DRAFTS, 'w-red': 'ready' }, rule: 'classify.category', why: '說了不要做什麼、改用什麼，就以為夠了：沒有理由，讀者會覺得這只是小組的喜好；下一次他想用紅色標示「限時特價」時，也推不出同樣不行。' },
  ],
};

// ---- case-analysis: an example that can be copied as it is -------------------------------------------------------------
const snippets: CaseScenario = {
  id: 'dsy08-snippets', title: '文件草稿裡的九段範例',
  description: '文件草稿裡放了九段給人複製的範例。本課用四個條件判斷一段範例能不能直接複製。完整：貼上就能用，必填的都有，沒有省略。現行：用現在的規格，沒有已經拿掉的屬性。公開：只用規格上的標籤、屬性與插槽，不靠文件站或元件內部的東西。真實：按鈕與標題寫的是真的會出現在產品裡的字。下表是現行規格的摘要；沒有列為必填的，都有預設值，可以不寫。舊版對話框的 `isDanger`、`isWarning`（寫在標籤上是 `is-danger`、`is-warning`）已經由 `tone` 取代。打開對話框的方法寫在文件的另一段，這裡不看。',
  tables: [{
    id: 'spec', title: '現行規格的摘要', head: ['標籤', '屬性', '插槽', '必填'],
    rows: [
      ['`<tide-button>`', '`variant`：primary、quiet、danger；`size`：small、medium、large；`disabled`', '（標籤中間的文字）', '按鈕的文字'],
      ['`<tide-dialog>`', '`tone`：neutral、warning、danger；`size`：small、medium、large', '`title`、`body`、`actions`', '`title`、`body`'],
    ],
  }],
  cards: [
    { id: 'c-cart', text: '範例 1，加入購物車：`<tide-button variant="primary">加入購物車</tide-button>`' },
    { id: 'c-latte', text: '範例 2，拿鐵做好了：`<tide-dialog><h2 slot="title">你的拿鐵做好了</h2><p slot="body">請到 2 號櫃台取餐，取餐號碼 A27。</p></tide-dialog>`' },
    { id: 'c-clear', text: '範例 3，清空購物車：`<tide-dialog is-danger><h2 slot="title">清空購物車？</h2><p slot="body">3 本書會全部移除，無法復原。</p><div slot="actions"><tide-button variant="danger">清空購物車</tide-button></div></tide-dialog>`' },
    { id: 'c-delete', text: '範例 4，刪除地址：`<tide-dialog tone="danger"><h2 slot="title">刪除這個地址？</h2>…其餘和範例 2 相同…</tide-dialog>`' },
    { id: 'c-low', text: '範例 5，品項快賣完：`<tide-dialog tone="warning"><p slot="body">島嶼拿鐵只剩 2 份。</p></tide-dialog>`' },
    { id: 'c-later', text: '範例 6，稍後再看：`<button class="btn btn--quiet"><span class="btn__label">稍後再看</span></button>`' },
    { id: 'c-send', text: '範例 7，送出訂單：`<tide-button variant="primary"><img src="/docs-site/demo/bag.svg" alt="">送出訂單</tide-button>`' },
    { id: 'c-text', text: '範例 8，危險按鈕：`<tide-button variant="danger">按鈕文字</tide-button>`' },
    { id: 'c-save', text: '範例 9，收藏書評：`<tide-button variant="quiet" size="small">收藏書評</tide-button>`' },
  ],
};
const SNIPPETS: Record<string, string> = {
  'c-cart': 'copy', 'c-latte': 'copy', 'c-save': 'copy', 'c-clear': 'old', 'c-delete': 'partial', 'c-low': 'partial', 'c-later': 'inside', 'c-send': 'inside', 'c-text': 'fake',
};
const snippetsExercise: CaseExercise = {
  id: 'dsy08-x-snippets', kind: 'classify', scenario: 'dsy08-snippets', title: '哪幾段範例可以直接複製',
  statement: '一位新成員會把範例原封不動貼進島嶼咖啡的頁面。依四個條件檢查九段範例：四個都符合的，歸到「可以直接複製」；不符合的，歸到它沒做到的那個條件。每一段最多只有一個條件沒做到。',
  items: ['c-latte', 'c-text', 'c-later', 'c-cart', 'c-clear', 'c-low', 'c-send', 'c-save', 'c-delete'],
  categories: [
    { id: 'copy', label: '可以直接複製' }, { id: 'partial', label: '不完整' }, { id: 'old', label: '不是現行的規格' }, { id: 'inside', label: '用了不公開的東西' }, { id: 'fake', label: '內容不真實' },
  ],
  answer: SNIPPETS,
  hints: [
    '先看「必填」欄：對話框一定要有哪兩個插槽？其他沒寫的，都有預設值。',
    '把每一段用到的標籤、屬性與檔案，和規格表對一次：表上沒有的，是舊的，還是別人不該知道的內部名稱？',
    '想像自己在島嶼咖啡的專案裡：範例 7 的圖片路徑，在那裡找得到嗎？',
  ],
  explanation: '可以直接複製的三段：範例 1、範例 2、範例 9。範例 2 沒有按鈕、也沒有寫 `tone`，看起來像沒寫完，但 `actions` 與 `tone` 都不是必填，`title` 與 `body` 都在，貼上就能用；範例不必把每個屬性都寫一遍，只寫這個情況需要的，讀者才看得出重點。不完整的兩段：範例 4 用「其餘相同」省略，必填的內文沒有寫出來，貼的人得自己去另一段找；範例 5 沒有必填的 `title`，對話框就沒有名稱（DSY06）。不是現行的規格：範例 3 的 `is-danger` 已經由 `tone="danger"` 取代，元件不認得它，畫面上只會是一個普通的對話框，也不會出現錯誤訊息，所以最難發現。用了不公開的東西的兩段：範例 6 抄了按鈕內部的 HTML 與 class，現在看起來一樣，但下次元件改了內部的寫法，這個按鈕不會跟著變；範例 7 的圖片放在文件站自己的資料夾，咖啡的專案裡沒有這個檔案。內容不真實：範例 8 的「按鈕文字」會有人忘了改，就這樣上線；它也沒示範怎麼寫出結果，應該用「刪除地址」這樣真的會出現的字。',
  mistakes: [
    { answer: { ...SNIPPETS, 'c-latte': 'partial' }, rule: 'classify.category', why: '沒有按鈕、沒有 `tone`，就以為沒寫完：規格表上必填的只有 `title` 與 `body`，其他都有預設值。完整的意思是貼上就能用，不是把每個屬性都寫出來。' },
    { answer: { ...SNIPPETS, 'c-later': 'copy' }, rule: 'classify.category', why: '貼上去看起來一模一樣，就以為可以複製：它抄的是按鈕內部的 HTML 與 class，規格沒有答應這些名字不會改。元件下一次改版，這個按鈕會停在舊的樣子。' },
    { answer: { ...SNIPPETS, 'c-clear': 'copy' }, rule: 'classify.category', why: '標題、內文都有，文字也真實，就放過了 `is-danger`：它是 DSY06 拿掉的布林屬性，新版元件不認得，清空購物車的對話框會變成普通的樣子，而且沒有任何錯誤訊息。' },
    { answer: { ...SNIPPETS, 'c-text': 'copy' }, rule: 'classify.category', why: '標籤與屬性都對，就以為沒問題：「按鈕文字」是填空用的字，複製的人要記得換掉；忘了的話，使用者會看到一個紅色的「按鈕文字」。' },
  ],
};

// ---- case-analysis: the order of a page's sections ---------------------------------------------------------------------
const sections: CaseScenario = {
  id: 'dsy08-sections', title: '按鈕文件頁的七個章節',
  description: '按鈕文件頁的七個章節都寫好了，但作者照著自己寫的先後排：先交代最近改了什麼，再列出所有屬性。小組觀察了幾位第一次用潮汐的隊友，發現他們的問題有固定的先後，分成四個階段。決定：章節照讀者的問題排，先回答前一個階段的問題，再回答下一個；同一個階段裡的章節，先後都可以，只有「用途」要在「使用時機」之前，因為要先知道它是什麼，才談得上什麼時候用。',
  tables: [{
    id: 'stages', title: '讀者的四個階段', head: ['階段', '讀者在問什麼'],
    rows: [
      ['一、判斷', '這是我要的元件嗎？我的情況該用它，還是該換別的？'],
      ['二、動手', '怎麼放進我的畫面？怎麼用才對、怎麼用算錯？'],
      ['三、查細節', '還有哪些設定？鍵盤與螢幕閱讀器的部分，元件做了什麼、我要做什麼？'],
      ['四、回來看', '上次用過之後，什麼變了？有問題要找誰？'],
    ],
  }],
  cards: [
    { id: 'p-change', text: '變更與支援：最近改了什麼、完整的變更紀錄在哪裡、有問題找誰。' },
    { id: 'p-props', text: '屬性表：每個屬性的名稱、可以填的值與預設值。' },
    { id: 'p-example', text: '範例：最常見的寫法，可以直接複製。' },
    { id: 'p-a11y', text: '無障礙：元件已經做好的事，以及頁面還要做的事。' },
    { id: 'p-dos', text: '可以與不可以：成對的正確與錯誤用法，附上理由。' },
    { id: 'p-purpose', text: '用途：一句話說按鈕是什麼、幫使用者完成什麼。' },
    { id: 'p-when', text: '使用時機：哪些情況用按鈕，哪些情況改用連結或其他元件。' },
  ],
};
const sectionsExercise: CaseExercise = {
  id: 'dsy08-x-sections', kind: 'order', scenario: 'dsy08-sections', title: '把章節排成讀者查得到的順序',
  statement: '現在的順序是作者寫的先後。依讀者的四個階段，用「上移」「下移」把七個章節重新排好。同一個階段的章節先後都可以（只有「用途」要在「使用時機」之前），所以正確的排法不只一種。',
  items: ['p-change', 'p-props', 'p-example', 'p-a11y', 'p-dos', 'p-purpose', 'p-when'],
  before: [
    ['p-purpose', 'p-when'], ['p-when', 'p-example'], ['p-when', 'p-dos'], ['p-example', 'p-props'], ['p-example', 'p-a11y'],
    ['p-dos', 'p-props'], ['p-dos', 'p-a11y'], ['p-props', 'p-change'], ['p-a11y', 'p-change'],
  ],
  hints: [
    '先替每一章找出它回答的是哪一個階段的問題，再照階段排。',
    '第一次來的人，還不知道按鈕是不是他要的元件；這時候最不需要哪一章？',
    '「範例」與「可以與不可以」都在回答怎麼用，誰先誰後都可以；「屬性表」與「無障礙」也是。',
  ],
  explanation: '一種正確的排法：用途、使用時機、範例、可以與不可以、屬性表、無障礙、變更與支援。前兩章回答「是不是我要的」，讓選錯元件的人一開始就轉向，不會複製完才發現該用連結；接著兩章回答「怎麼用」；屬性表與無障礙是動手之後才會回來查的細節；變更與支援只有用過的人需要，放最後。「範例」與「可以與不可以」可以互換，「屬性表」與「無障礙」也可以。無障礙排在後面不代表不重要：和使用者有關的規則，例如「文字要說出結果」，應該已經寫在可以與不可以裡，無障礙那一章收的是鍵盤、朗讀與責任的細節。真實的例子：英國政府的 GOV.UK 設計系統，元件頁的順序是「何時使用」「何時不使用」「怎麼運作」，最後才是研究、最近的變更與求助；它還在最上面放一個範例，讓人一眼看到這個元件長什麼樣子，這和本課的順序不衝突。',
  mistakes: [
    { answer: { order: 'p-purpose,p-when,p-props,p-a11y,p-example,p-dos,p-change' }, rule: 'order.before', why: '先把設定全部列完，再給範例：這是做元件的人的順序。讀者要先有一段能用的範例，才知道自己要查哪一個屬性；讓他從一整張表開始，多半會直接去問人。' },
    { answer: { order: 'p-example,p-purpose,p-when,p-dos,p-props,p-a11y,p-change' }, rule: 'order.before', why: '大家都是來複製的，就把範例放最前面：還沒判斷就複製，正是「查看全部書評」變成按鈕的原因。最上面放一個示意的範例可以，但範例那一章要在使用時機之後。' },
    { answer: { order: 'p-change,p-purpose,p-when,p-example,p-dos,p-props,p-a11y' }, rule: 'order.before', why: '把最新的消息放最前面：只有用過按鈕的人在乎改了什麼；第一次來的人，得先跳過一段看不懂的歷史。' },
  ],
};

// ---- case-analysis: what people searched for ---------------------------------------------------------------------------
const searches: CaseScenario = {
  id: 'dsy08-searches', title: '文件站一個月的搜尋紀錄',
  description: '潮汐文件站的搜尋只比對頁面的標題與別名。下表把一個月的搜尋依「其實要找的東西」整理好；「沒有結果」是搜尋之後一頁也沒找到的次數。「提示框」潮汐還沒有這個元件，文件站也沒有說明。',
  tables: [{
    id: 'log', title: '一個月的搜尋', head: ['其實要找的', '用過的搜尋詞', '搜尋次數', '沒有結果的次數'], numeric: ['搜尋次數', '沒有結果的次數'],
    rows: [
      ['按鈕', '按鈕、Button', '124', '0'],
      ['對話框', '對話框、彈出視窗、modal', '96', '61'],
      ['輸入欄位', '輸入欄位、輸入框', '71', '12'],
      ['提示框', '提示框、tooltip', '38', '38'],
    ],
  }],
};
const searchesExercise: CaseExercise = {
  id: 'dsy08-x-searches', kind: 'choice', scenario: 'dsy08-searches', title: '先修哪一個搜尋',
  statement: '小組這個月只排得出時間做一件事，決定先做能讓最多次「沒有結果」的搜尋找到答案的那一件。依搜尋紀錄，該做哪一件？',
  query: { query: 'rank', table: 'log', by: { column: '沒有結果的次數' }, order: 'desc', label: '其實要找的', position: 1 },
  options: [
    { value: '按鈕', label: '把大家最常搜尋的「按鈕」頁寫得更詳細' },
    { value: '提示框', label: '新增一頁「提示框」，說明潮汐沒有這個元件、該改用什麼' },
    { value: '對話框', label: '替「對話框」頁加上別名「彈出視窗」「modal」' },
    { value: '輸入欄位', label: '替「輸入欄位」頁加上別名「輸入框」' },
  ],
  hints: [
    '看哪一欄？大家搜尋最多次的東西，不一定是找不到的東西。',
    '比較的是次數，不是比例：一件事能讓幾次搜尋找到答案？',
  ],
  explanation: '「對話框」有 61 次沒有結果，最多。頁面明明在，只是大家用的是別的字：從別的公司來的人習慣叫 modal，非設計背景的人說「彈出視窗」。加兩個別名，一行字就讓 61 次搜尋找到答案，不必改寫內容。「按鈕」搜尋最多次，但每一次都找得到，寫得更詳細不會讓任何人更容易找到它。「提示框」每一次都落空，比例最高，但一共只有 38 次；寫一頁「潮汐沒有這個元件，請改用頁面上的說明文字」仍然值得，可以排第二，因為不說清楚，就會有人自己做一個。其他合理的看法：如果 38 次落空都發生在同一個即將上線的專案，先寫提示框也說得通；這一題的原則是次數，換一個原則，答案就可能不同。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: '選了搜尋次數最多的：124 次「按鈕」每一次都找得到頁面。要修的是沒有結果的搜尋，不是最熱門的搜尋。' },
    { answer: { choice: '1' }, rule: 'choice.wrong', why: '看到「提示框」每一次都落空就選它：比例是百分之百，但只有 38 次；「對話框」雖然有些搜尋找得到，落空的有 61 次，修好它幫到更多人。' },
  ],
};

export const DSY08: LessonContent = {
  lessonId: 'DSY08',
  motivation: '島嶼咖啡來了一位新工程師，第一天要在點餐頁加上「送出訂單」。潮汐有做好的按鈕，他卻不知道該用哪一種、程式怎麼寫，只好在聊天室問；這已經是這個月第九個人問同樣的問題。元件做得再好，隊友找不到、看不懂、不敢用，最後還是會自己做一個。這一課替潮汐寫文件：為元件寫出用途、使用時機與禁忌，把規範寫成附理由的「可以與不可以」，提供可以直接複製的範例，再把文件結構排成第一次來的人也查得到的樣子。目標只有一個：讓新成員不需要問任何人，就能正確地用上一個元件。',
  sections: [
    {
      id: 'dsy08-interface', title: '文件是隊友使用設計系統的介面',
      blocks: [
        { type: 'p', text: '元件是使用者操作的介面，文件則是隊友操作設計系統的介面。介面不好用，人就會繞過去：看不懂文件的設計師會自己畫一個按鈕，找不到元件的工程師會自己寫一個對話框，DSY01 看到的「同一個按鈕做了三次」就又回來了。願意問的人則會來問你：潮汐的維護小組只有四個人，每個新成員把同樣的問題問一遍，修元件的時間就被問掉了。' },
        { type: 'p', text: '所以一份元件文件寫得好不好，有一個很具體的標準：一個沒參與過的人，只看這一頁，就能判斷該不該用這個元件、把它放進畫面、複製一段能用的程式，不必問任何人。這種寫給使用元件的人看的說明，叫使用指南（usage guidelines）。它和規格不同：DSY05 與 DSY06 的規格寫給做元件的人，說元件要長什麼樣子；使用指南寫給用元件的人，說什麼時候用、怎麼用。' },
        { type: 'p', text: '會打開這一頁的至少有四種人，各自帶著不同的問題來：' },
        { type: 'table', head: ['誰', '最先問的問題', '在哪裡找到答案'], rows: [
          ['新成員', '潮汐有沒有這種東西？它叫什麼名字？', '搜尋、目錄、用途'],
          ['設計師', '這個畫面該用哪一個變體？', '使用時機、可以與不可以'],
          ['工程師', '程式怎麼寫？有哪些屬性？', '範例、屬性表'],
          ['產品經理', '新功能要的東西，現成的元件夠不夠用？', '用途、使用時機'],
        ] },
        { type: 'p', text: '沒有一種人會從頭讀到尾。好的文件讓每個人花十秒找到自己要的那一段，讀完就走。下面依序寫出這幾段，再把它們排成一頁。' },
      ],
    },
    {
      id: 'dsy08-usage', title: '用途、使用時機與禁忌',
      blocks: [
        { type: 'p', text: '用途是整頁的第一句話，說這個元件幫使用者完成什麼。潮汐按鈕的用途是「讓使用者在原地完成一個動作，例如加入購物車、送出訂單」。「圓角 6px、有三個變體的可按區域」不是用途，那是規格；「一種常見的介面元素」也不是，它套在任何元件上都說得通，讀完仍然不知道該不該用。' },
        { type: 'p', text: '使用時機列出該用它的情況，禁忌列出不該用的情況，而且每一條禁忌都指向另一條路。英國政府的 GOV.UK 設計系統把這兩段放在元件頁的開頭：單選按鈕那一頁先寫「使用者只能選一個時使用」，接著寫「可能要選一個以上時不要用」，並請讀者改用核取方塊。禁忌不是為了禁止，而是讓走錯的人早一點轉彎。' },
        { type: 'table', head: ['', '按鈕', '對話框'], rows: [
          ['用途', '讓使用者在原地完成一個動作', '打斷使用者，請他做一個決定，或告訴他一件不能錯過的事'],
          ['使用時機', '加入購物車、送出訂單、儲存設定', '做無法復原的動作之前；結果需要他馬上知道'],
          ['禁忌與替代', '打開另一頁：改用連結', '不急的通知：改成頁面上的一段訊息，不要打斷他'],
        ] },
        { type: 'p', text: '同樣重要的是決定什麼不寫。和按鈕有關的事很多：每一版改了什麼、程式為什麼這樣寫、旁邊的標誌要留多少空白。全部塞進同一頁，要找用法的人就得先撥開它們；而且同一件事寫在兩個地方，改的時候一定會漏掉一個。每種內容有自己的家，元件頁需要時只放一個連結。下面是潮汐小組收集到的筆記，個案分析練習的第一題，決定哪些寫進按鈕的文件頁。' },
        { type: 'example', id: 'dsy08-notes' },
      ],
    },
    {
      id: 'dsy08-rules', title: '可以與不可以：規則、理由、替代做法',
      blocks: [
        { type: 'p', text: '「可以與不可以」（do and don’t）是使用指南最常見的寫法：一邊是正確的例子，一邊是錯誤的例子。但只寫「不要這樣」，讀者會有兩個反應：為什麼不行？那我該怎麼做？答不出這兩句，他要嘛跑來問你，要嘛當作沒看到。所以一條規範要有三個部分：' },
        { type: 'table', head: ['部分', '它回答的問題', '例子'], rows: [
          ['規則', '怎樣算對，怎樣算錯？', '不要把安靜按鈕用在畫面上唯一的主要動作'],
          ['理由', '為什麼？', '因為它看起來像可以略過，使用者會找不到下一步'],
          ['替代做法', '那我該怎麼做？', '改用主要按鈕'],
        ] },
        { type: 'p', text: '合成一句：「不要把安靜按鈕用在畫面上唯一的主要動作，改用主要按鈕，因為安靜按鈕看起來像可以略過，使用者會找不到下一步。」理由不只是為了說服人：讀者遇到文件沒寫到的情況，例如一個只有「下一步」的畫面，就能從理由推出同樣該用主要按鈕。' },
        { type: 'p', text: '規則還要看得出對錯。「適當使用」「不要太多」「盡量簡潔」聽起來都對，但兩個人拿它看同一個畫面，會得到不同的答案，審查時只能比誰的聲音大。換成數字或具體的情況，例如「一個畫面最多一個主要按鈕」「文字不超過 8 個字」，對錯就不必爭。個案分析練習的第二題，用這三個部分檢查八條草稿。' },
        { type: 'example', id: 'dsy08-drafts' },
        { type: 'callout', tone: 'tip', title: '對錯的圖例，不要只靠顏色', text: '「可以」與「不可以」常各配一張圖，用綠色與紅色的框區分。分不出紅綠的人會把錯誤的例子當成正確的，所以圖旁要直接寫出「可以」「不可以」，再加一句理由。錯誤的例子只放圖、不放可以複製的程式碼：有人會只看到程式碼就拿走。' },
      ],
    },
    {
      id: 'dsy08-examples', title: '可以直接複製的範例',
      blocks: [
        { type: 'p', text: '很多工程師打開文件，第一件事是找一段範例，貼進自己的程式再改。這代表範例是整頁被用得最多的部分，也代表它的錯誤會跟著被複製到每一個頁面。本課用四個條件判斷一段範例能不能直接複製：' },
        { type: 'list', items: [
          '完整：貼上就能用。必填的都有，沒有「其餘相同」這樣的省略。',
          '現行：用現在的規格。元件拿掉的屬性，範例也要跟著拿掉。',
          '公開：只用規格上的標籤、屬性與插槽。文件站自己的圖片路徑、元件內部的 class，別的專案裡沒有，或隨時會變。',
          '真實：寫真的會出現在產品裡的字。「按鈕文字」「標題文字」會有人忘了換，也沒有示範好的文字長什麼樣子。',
        ] },
        { type: 'p', text: '「公開」這一條最容易忽略。DSY05 把按鈕拆開，裡面有 `btn`、`btn__label` 這些 class，那是元件的內部；潮汐的網頁版對外只給一個標籤，`<tide-button variant="primary">`，屬性的名字就是規格表上的名字（DSY06）。範例只用對外的這一層，小組之後改內部的寫法，複製過範例的頁面才不會壞掉。' },
        { type: 'p', text: '範例也不是越長越好。一段範例示範一個情況，只寫這個情況需要的屬性，其他交給預設值；想示範三個變體，就寫三段短的，不要寫一段什麼都有的。個案分析練習的第三題，檢查文件草稿裡的九段範例。' },
        { type: 'example', id: 'dsy08-snippets' },
        { type: 'callout', tone: 'note', title: '讓範例自己告訴你它壞了', text: '範例最常見的問題是過期：寫的時候是對的，元件改了它沒改。比較可靠的做法，是讓文件站用真正的元件把範例畫出來，畫面與程式碼方塊來自同一份檔案。元件拿掉一個屬性時，文件站的範例會先變樣或出錯，小組就會在隊友之前發現。' },
      ],
    },
    {
      id: 'dsy08-structure', title: '文件結構：掃一眼就找到',
      blocks: [
        { type: 'p', text: '內容都有了，接下來決定它們怎麼排。讀者用三種方式在一頁裡找東西：用眼睛掃標題、用瀏覽器的頁內搜尋找一個字、用螢幕閱讀器依標題一個一個跳。三種都靠結構。下面先看潮汐按鈕的文件頁：' },
        { type: 'example', id: 'dsy08-doc-page' },
        { type: 'p', text: '再看同樣的內容，作者一口氣寫完的版本：' },
        { type: 'example', id: 'dsy08-wall' },
        { type: 'p', text: '字幾乎一樣多，讀者能做的事卻差很多：' },
        { type: 'table', head: ['讀者想做的事', '有結構的一頁', '一整片文字'], rows: [
          ['掃一眼，找什麼時候不要用按鈕', '標題就寫著「什麼時候不要用」', '從第一個字讀起，答案在第一段中間'],
          ['頁內搜尋 `tide-button`', '找到範例的程式碼', '沒有結果：程式碼是圖片'],
          ['用螢幕閱讀器依標題跳', '聽到一個 h1、六個 h2、兩個 h3，像一份目錄', '只有 h5「注意」與 h3「範例」，聽不出這一頁在講什麼'],
          ['複製範例', '選取、複製', '照著圖重打一次'],
          ['請隊友看某一段', '傳一個連到 `#avoid` 的網址', '只能說「第一段中間」'],
        ] },
        { type: 'p', text: '標題的層級依內容的從屬決定，不依字的大小：「主要與安靜」是「範例」底下的一個例子，所以是 h3；想讓字小一點，就改樣式，不要改層級。W3C 的無障礙推動組織 WAI 在教學裡建議盡量不要跳級，例如 h2 之後不要直接接 h4，因為容易讓人困惑。這對聽網頁的人影響很大：WebAIM 2026 年的螢幕閱讀器使用者調查（自願填答）裡，67.8% 的受訪者說，在長頁面找資料時最可能先依標題跳。範例頁的檢查只確認一個 h1 在最前面、往下沒有跳級；標題寫得清不清楚、內容對不對，它都不知道。' },
        { type: 'p', text: '章節的先後依讀者的問題決定，不依作者寫的先後。第一次來的人先問「這是我要的嗎」，再問「怎麼用」，然後才查細節；改了什麼，是用過的人才會問的。個案分析練習的第四題，把按鈕文件頁的章節重新排好。' },
        { type: 'example', id: 'dsy08-sections' },
      ],
    },
    {
      id: 'dsy08-findable', title: '找到那一頁：名稱、目錄與搜尋',
      blocks: [
        { type: 'p', text: '一頁寫得再好，找不到等於沒有。隊友是從目錄或搜尋進來的，所以文件站還要照顧三件事：' },
        { type: 'list', items: [
          '一個元件一頁、一個名字：設計工具、程式與文件用同一個名字，標題同時寫中文與程式裡的名稱，例如「按鈕 Button」。',
          '目錄依讀者要做的事分組：動作（按鈕、連結）、輸入（輸入欄位、核取方塊）、打斷與提醒（對話框、訊息）。依製作的團隊或完成的日期分組，只有小組自己看得懂。',
          '搜尋認得別的說法：同一個東西，有人叫對話框，有人叫彈出視窗，有人叫 modal。把這些說法寫成那一頁的別名，搜尋才找得到。',
        ] },
        { type: 'p', text: '還有一個省力的做法：每一頁用同樣的章節、同樣的順序。讀者學會讀按鈕那一頁，就會讀對話框那一頁，知道捲到哪裡有屬性表；寫的人也有一份範本，不會漏掉哪一段。' },
        { type: 'p', text: '哪裡找不到，不必用猜的：看搜尋紀錄。找不到結果的搜尋，每一筆都是一個隊友帶著問題來、空手回去。個案分析練習的第五題，用一個月的搜尋紀錄決定先修哪裡。' },
        { type: 'example', id: 'dsy08-searches' },
      ],
    },
    {
      id: 'dsy08-upkeep', title: '文件要跟著元件一起改',
      blocks: [
        { type: 'p', text: '過期的文件比沒有文件更麻煩：沒有文件，隊友會來問；文件過期，他會照著做，做錯了還不知道。最有效的做法，是把文件當成元件的一部分：改元件的同一次變更裡，屬性表、範例與規範一起改，審查的人一起看，缺了就不合併。每一頁寫上最近的變更與負責的人，讓發現錯誤的隊友知道找誰。版本號與變更紀錄怎麼寫，是 DSY09 的主題。' },
        { type: 'p', text: '寫完之後，用一個沒看過的人驗收。給他三個任務，例如「在點餐頁加上『送出訂單』」「做一個刪除書評前的確認」「找出輸入欄位怎麼顯示錯誤」，請他只看文件，邊做邊說，你在旁邊不回答任何問題。他停下來的地方、開口問的每一句，都是文件少寫的一句話。一份元件文件，至少要讓他找得到這些：' },
        { type: 'list', items: [
          '用途：一句話，說它幫使用者完成什麼。',
          '使用時機與禁忌：什麼情況用，什麼情況改用哪一個元件。',
          '範例：完整、現行、公開、真實，可以直接複製。',
          '可以與不可以：每一條都有規則與理由，「不可以」還有替代做法。',
          '屬性表與無障礙：可以填什麼、預設值，元件做好了什麼、頁面還要做什麼。',
          '變更與支援：最近改了什麼，有問題找誰。',
        ] },
        { type: 'callout', tone: 'note', title: '哪些是本課的模型', text: '規範的三個部分、範例的四個條件、章節的四個階段，都是本課整理的教學模型，不是業界標準；各家設計系統的章節名稱與順序都不太一樣。共通的是背後的想法：先回答讀者的問題，而不是照作者做的順序寫。範例頁的檢查也只驗證列出的那幾件事，不代表文件寫得好，也不代表頁面符合 WCAG；好不好用，要看隊友用不用得起來。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'dsy08-q1', prompt: '潮汐要為「訊息列」寫文件：頁面上方的一條橫條，告訴使用者剛才的動作成功了沒有。哪一句最適合當開頭的「用途」？',
      options: [
        '訊息列是一種常見的介面元素，適合用在各種需要它的畫面',
        '在頁面上方告訴使用者剛才的動作有沒有成功，不打斷他手上的事',
        '訊息列是潮汐 2.2.0 的新元件，由咖啡團隊提案、維護小組花了三週完成',
        '高 48px、有成功與失敗兩種底色，出現五秒後自動收起來的橫條',
      ],
      answer: 1,
      explanation: '用途說的是元件幫使用者完成什麼，讀完就知道該不該用：它報告結果、不打斷人，需要使用者做決定的情況就會去找對話框。「常見的介面元素」套在任何元件上都成立，沒有幫助判斷；誰做的、花了多久是歷史；高度與底色是規格，寫給做元件的人看。',
    },
    {
      id: 'dsy08-q2', prompt: '草稿寫著：「表單的錯誤訊息不要只寫『格式錯誤』，因為使用者不知道哪裡錯了。」發布之前，最該補上什麼？',
      options: [
        '這條規則是誰、在哪一次會議決定的',
        '更強烈的語氣，例如「嚴禁」「一律不得」',
        '更多理由，例如錯誤訊息對品牌形象的影響',
        '替代做法，告訴寫文字的人該寫什麼，例如「電話要填 10 個數字」',
      ],
      answer: 3,
      explanation: '規則看得出對錯，理由也說了，缺的是「那我該怎麼寫」。補上「改成寫出該怎麼改」和一個例子，讀者才動得了手。語氣再重也不會讓人知道該怎麼做；再多理由也一樣；誰決定的可以記在會議紀錄，用元件的人不需要知道。',
    },
    {
      id: 'dsy08-q3', prompt: '下面四條規範，哪一條讓兩個人看同一個畫面時，最可能得到相同的答案？',
      options: [
        '對話框的按鈕最多三個',
        '對話框的按鈕不要太多，以免使用者難以選擇',
        '對話框要簡潔，只放必要的內容與按鈕',
        '重要的對話框要夠明顯，不重要的不要打斷使用者',
      ],
      answer: 0,
      explanation: '「最多三個」數一數就知道有沒有違反。「太多」「簡潔」「必要」「夠明顯」「重要」都沒有說到什麼程度，兩個人會有不同的答案，審查時只能各說各話。數字本身還需要一個理由，但至少對錯不必爭。',
    },
    {
      id: 'dsy08-q4', prompt: '文件裡有一段範例：`<tide-dialog tone="danger"><h2 slot="title">標題文字</h2><p slot="body">內文文字</p></tide-dialog>`。它最主要的問題是什麼？',
      options: [
        '沒有動作插槽，對話框不完整，貼上去不能用',
        '`tone="danger"` 是舊版的寫法，現在應該寫成 `is-danger`',
        '文字不是真的：有人會忘了換，也沒示範怎麼寫',
        '沒有附上對話框內部的 class，別的專案貼上去不會有樣式',
      ],
      answer: 2,
      explanation: '「標題文字」「內文文字」是填空用的字，複製的人可能忘了換，使用者就會看到它；範例也失去了示範好文字的機會，應該寫「刪除這個地址？」這樣真的會出現的內容。動作插槽有預設值，可以不放；`tone` 才是現行的屬性，`is-danger` 是舊的；內部的 class 不該出現在範例裡，標籤自己會帶著樣式。',
    },
    {
      id: 'dsy08-q5', prompt: '文件頁的「已知問題」是「範例」底下的一小段。作者覺得 h3 的字太大，就改用 h5。更好的做法是？',
      options: [
        '改用 h3，留在「範例」底下的層級，字的大小用樣式調',
        '不用標題，改成一個字級 14px 的粗體段落',
        '維持 h5，反正畫面上看起來最剛好',
        '改用 h2，讓它更容易被找到',
      ],
      answer: 0,
      explanation: '層級依內容的從屬：它是「範例」（h2）底下的一段，所以是 h3；字的大小交給樣式。從 h2 直接跳到 h5，用螢幕閱讀器依標題讀的人會以為漏掉了中間的層級；粗體段落根本不是標題，跳不到；改成 h2，它就和「範例」平起平坐，看不出從屬。',
    },
    {
      id: 'dsy08-q6', prompt: '按鈕的文件頁為什麼把「使用時機」放在「屬性表」前面？',
      options: [
        '屬性表比較長，放在前面會讓頁面看起來很擠',
        '設計師比工程師更常看文件，所以先寫給設計師看的部分',
        'WCAG 規定元件的文件要先說明使用時機，再說明屬性',
        '讀者要先判斷該不該用這個元件，確定要用了，才會去查它有哪些屬性',
      ],
      answer: 3,
      explanation: '章節的先後跟著讀者的問題走：第一次來的人先問「這是我要的嗎」，答案如果是「改用連結」，他就不必往下讀了。長短不是理由；四種讀者各看各的段落，順序不是為了某一種人；WCAG 談的是網頁內容的無障礙，沒有規定設計系統文件的章節順序。',
    },
    {
      id: 'dsy08-q7', prompt: '潮汐小組要把按鈕的 `variant="quiet"` 改名為 `variant="subtle"`。文件應該什麼時候改？',
      options: [
        '等所有產品都改用新名字之後，再一次更新文件',
        '在改元件的同一次變更裡，一起改規格、屬性表與範例',
        '發布之後，有人發現範例不能用再改',
        '不必改：新成員複製範例後看到錯誤，就會自己去查變更紀錄',
      ],
      answer: 1,
      explanation: '文件是元件的一部分，在同一次變更裡一起改、一起審查，才不會有一段時間照著文件做會做錯。等所有產品都換完，這段期間的新頁面還在複製舊名字，永遠換不完；等人發現，代表已經有人做錯；而且不認得的屬性值通常不會出現錯誤訊息，複製的人根本不知道要查。改名對使用者的影響與遷移，是 DSY09 的主題。',
    },
    {
      id: 'dsy08-q8', prompt: '按鈕文件頁的標題檢查通過了。下面哪一個說法最恰當？',
      options: [
        '這一頁已經符合 WCAG，可以當成其他元件頁的範本',
        '用螢幕閱讀器的隊友一定能很快找到他要的那一段',
        '標題的層級沒有跳級；寫得清不清楚，還要請人試',
        '文件的內容是正確的，因為結構正確的文件內容也會正確',
      ],
      answer: 2,
      explanation: '檢查只看標題的層級：一個 h1 在最前面，往下沒有跳級。六個標題全部寫成「說明」也會通過，所以它不知道標題寫得清不清楚、內容對不對，更不代表整頁符合 WCAG。文件好不好用，要請一個沒看過的隊友，只看文件做一件事才知道。',
    },
  ],
  webCode: {
    examples: [docPage, wallPage],
    exercises: [],
  },
  cases: {
    scenarios: [notes, drafts, snippets, sections, searches],
    exercises: [notesExercise, draftsExercise, snippetsExercise, sectionsExercise, searchesExercise],
  },
};
