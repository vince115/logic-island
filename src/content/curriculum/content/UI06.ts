import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI06 typography: size, line height and measure (UI-2). A beginner lesson of the UI 設計島 taught with the design
 * control panel (W18, mode beginner): the learner moves labelled controls, the generated CSS is shown and collapsible,
 * and no CSS is written by hand. The pages are articles and a book list of the made-up 島嶼書店. The type scale 14, 16,
 * 20, 24, 32 is this lesson's constraint (B, W16 `scale` with `values`), built from a base of 16px and a ratio of 1.25
 * and rounded; line heights are multiples of the font size in this course's ranges (body 1.5–1.8, headings 1.2–1.4: B,
 * `scale` with `per: 'em'`); the measure is the text column's width in em on a `--measure` token (B, `scale` of `:width`
 * per em, 20–35em: a full-width CJK character is about 1em wide, measured ≈1.02em in Chromium, so the character counts
 * in the text are approximate and the range is far from any solution's edge). Hierarchy by size and weight is guidance
 * (C, W16 `rank`); one colour for headings and body text is an exercise's constraint (B, W16 `same`). No check is a
 * standard (A): WCAG is related in the text only (1.4.1, 1.4.4, 1.4.8, 1.4.12), never claimed by a check. The measure
 * page and example use a 1024px viewport with preview widths (W7's `widths`, and a `resize` in the example) so that the
 * preview shows the same line lengths the check measures. Each page's own styles come first and link style.css after
 * them; each control's selector is as specific as the page's rule it overrides.
 */

/** This lesson's type scale (a choice for the course, not a standard). */
const SCALE = [14, 16, 20, 24, 32];

const page = (title: string, css: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${css}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

const BASE = '    body { margin: 0; font-family: sans-serif; color: #1d2b42; background: #ffffff; }';
const px = (id: string, label: string, selector: string, min: number, max: number): WebControl =>
  ({ id, label, target: { selector, property: 'font-size' }, input: 'length', unit: 'px', min, max, step: 1 });
const leading = (id: string, label: string, selector: string): WebControl =>
  ({ id, label, target: { selector, property: 'line-height' }, input: 'number', min: 1, max: 2.4, step: 0.05 });
const measure: WebControl = { id: 'measure', label: '文章欄的最大寬度（--measure）', target: { variable: '--measure' }, input: 'length', unit: 'em', min: 16, max: 64, step: 1 };

// ---- examples -----------------------------------------------------------------------------------------------------
/** A modular scale computed from a base of 16px and a ratio (a token), beside this lesson's rounded scale. */
const RATIO = page('字級尺度', `${BASE}
    .cols { display: flex; flex-wrap: wrap; gap: 16px 24px; padding: 16px; }
    .col { flex: 1 1 220px; }
    .tag { margin: 0 0 12px; font-size: 14px; font-weight: 700; line-height: 1.4; color: #4a5568; }
    .computed > p, .rounded > p { margin: 0 0 8px; line-height: 1.3; }
    .note { font-size: 14px; color: #4a5568; }
    .computed .up3 { font-size: calc(16px * var(--ratio) * var(--ratio) * var(--ratio)); }
    .computed .up2 { font-size: calc(16px * var(--ratio) * var(--ratio)); }
    .computed .up1 { font-size: calc(16px * var(--ratio)); }
    .computed .base { font-size: 16px; }
    .computed .down1 { font-size: calc(16px / var(--ratio)); }
    .r32 { font-size: 32px; }
    .r24 { font-size: 24px; }
    .r20 { font-size: 20px; }
    .r16 { font-size: 16px; }
    .r14 { font-size: 14px; }`, `  <main class="cols">
    <section class="col">
      <h2 class="tag">由比例算出來的五級</h2>
      <div class="computed">
        <p class="up3">文章標題 <span class="note">16 × r³</span></p>
        <p class="up2">小標 <span class="note">16 × r²</span></p>
        <p class="up1">引言 <span class="note">16 × r</span></p>
        <p class="base">內文 <span class="note">16</span></p>
        <p class="down1">圖說 <span class="note">16 ÷ r</span></p>
      </div>
    </section>
    <section class="col">
      <h2 class="tag">本課的字級尺度</h2>
      <div class="rounded">
        <p class="r32">文章標題 <span class="note">32px</span></p>
        <p class="r24">小標 <span class="note">24px</span></p>
        <p class="r20">引言 <span class="note">20px</span></p>
        <p class="r16">內文 <span class="note">16px</span></p>
        <p class="r14">圖說 <span class="note">14px</span></p>
      </div>
    </section>
  </main>`);
const ratio = designExample({
  id: 'ui06-ratio', title: '由一個比例長出字級尺度',
  description: '左邊的五個字級都由內文的 16px 算出來：每往上一級乘一次比例 r，往下一級除一次。拉動「比例」，看五個字級一起改變；右邊是本課取整數之後的字級尺度，不會跟著變。',
  files: { html: RATIO },
  design: { mode: 'beginner', controls: [{ id: 'ratio', label: '比例（--ratio）', target: { variable: '--ratio' }, input: 'number', min: 1.1, max: 1.6, step: 0.05 }], initial: { ratio: 1.25 } },
  observe: [
    { check: 'style', selector: '.computed .up1', property: 'font-size', value: '20px', label: '左邊，比例 1.25：內文的上一級是 16 × 1.25 = 20px' },
    { check: 'style', selector: '.computed .up3', property: 'font-size', value: '31.25px', label: '左邊：再往上兩級是 16 × 1.25³ = 31.25px，不是整數' },
    { check: 'style', selector: '.computed .down1', property: 'font-size', value: '12.8px', label: '左邊：往下一級是 16 ÷ 1.25 = 12.8px' },
    { check: 'scale', category: 'B', selector: '.rounded > p', properties: ['font-size'], values: SCALE, label: '右邊：本課的尺度把它們取成好用的 14、16、20、24、32' },
  ],
});

/** A title that wraps to two lines and two paragraphs: the line height of each as a multiple of its size. */
const LEADING = page('海風與燈塔', `${BASE}
    .article { max-width: 480px; padding: 16px; }
    .title { margin: 0 0 16px; font-size: 32px; font-weight: 700; }
    .body { margin: 0 0 16px; font-size: 16px; font-weight: 400; }`, `  <article class="article">
    <h1 class="title">海風與燈塔：守燈人老陳與他的最後一個夏天</h1>
    <p class="body">一座只有兩百人的小島，一位守了三十年燈塔的老人，和一個暑假來島上打工的高中生。兩個人每天傍晚爬上燈塔，一起擦亮那面巨大的透鏡，再看著第一道光掃過海面。</p>
    <p class="body">書裡沒有驚險的情節，只有潮汐、天氣與一次次的交班。作者用很慢的節奏，寫出一個地方怎麼被一盞燈照亮，也寫出一個人怎麼學會把一件事做好。</p>
  </article>`);
const leadingExample = designExample({
  id: 'ui06-leading', title: '標題與內文的行高',
  description: '書籍介紹的標題 32px、換成兩行，內文 16px。兩個控制項都是「字級的倍數」：1.5 表示行高是字級的 1.5 倍。試著把內文調到 1.2，再把標題調到 1.75，比較兩種文字各自需要多少行距。',
  files: { html: LEADING },
  design: { mode: 'beginner', controls: [leading('title-line', '標題的行高（字級的倍數）', '.title'), leading('body-line', '內文的行高（字級的倍數）', '.body')], initial: { 'title-line': 1.25, 'body-line': 1.75 } },
  observe: [
    { check: 'scale', category: 'B', selector: '.title', properties: ['line-height'], per: 'em', min: 1.2, max: 1.4, label: '標題的行高是字級的 1.25 倍（40px），在本課程標題的範圍 1.2–1.4 倍之內' },
    { check: 'scale', category: 'B', selector: '.body', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: '內文的行高是字級的 1.75 倍，在本課程內文的範圍 1.5–1.8 倍之內' },
    { check: 'style', selector: '.body', property: 'line-height', value: '28px', label: '以倍數寫的行高，瀏覽器算出來仍是像素：16 × 1.75 = 28px' },
  ],
});

/** The same column on a desktop and a phone: the token limits the measure on the first, the screen on the second. */
const MEASURE = page('島嶼植物圖鑑', `${BASE}
    .page { padding: 24px 16px; }
    .article { max-width: var(--measure); margin: 0 auto; font-size: 16px; }
    .title { margin: 0 0 16px; font-size: 24px; font-weight: 700; line-height: 1.3; }
    .body { margin: 0 0 16px; font-size: 16px; }`, `  <main class="page">
    <article class="article">
      <h1 class="title">島嶼植物圖鑑：港口邊的十二種野花</h1>
      <p class="body">從書店走到港口只要十分鐘，路邊的石牆、田埂與防風林裡，一年四季都有花開。這本圖鑑收錄十二種最常見的野花，每一種都附上手繪的葉形、花期與容易混淆的相似種。</p>
      <p class="body">作者是島上的國小老師，書裡的觀察筆記多半來自和學生一起散步的下午。每一頁的角落都留了一塊空白，讓你記下自己在哪裡、在哪一天遇見它。</p>
      <p class="body">適合放進背包帶出門，也適合在雨天的午後慢慢翻。書末有一張小島的步道地圖，標出每一種花最容易看見的地點。</p>
    </article>
  </main>`);
const measureExample = designExample({
  id: 'ui06-measure', title: '同一欄文字，在桌機與手機上的行長',
  description: '圖鑑的介紹頁，文章欄的最大寬度由「--measure」決定，單位是 em（1em 等於文字的字級）。一開始是 1024px 寬的桌機畫面，按預覽上方的 360px 換成手機。試著把欄寬拉到 50em 以上，再把內文的行高調到 1.3，讀讀看要怎麼找到下一行的開頭。',
  files: { html: MEASURE },
  design: { mode: 'beginner', controls: [measure, leading('body-line', '內文的行高（字級的倍數）', '.body')], initial: { measure: 32, 'body-line': 1.75 } },
  viewport: { width: 1024, height: 640 },
  widths: [1024, 360],
  observe: [
    { check: 'scale', category: 'B', selector: '.body', properties: [':width'], per: 'em', min: 20, max: 35, label: '1024px 寬：欄寬是 32em（512px），在本課程的範圍 20–35 倍之內，中文大約一行 30 個字' },
    { check: 'scale', category: 'B', selector: '.body', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: '內文的行高是字級的 1.75 倍：一行 30 個字左右，行與行之間留了足夠的空隙' },
    { do: 'resize', width: 360 },
    { check: 'scale', category: 'B', selector: '.body', properties: [':width'], per: 'em', min: 20, max: 35, label: '360px 寬：畫面扣掉兩側 16px 的留白只剩 328px，欄寬變成字級的 20.5 倍，大約一行 20 個字' },
  ],
});

/** The same column twice: subheads set apart by colour alone, and by size and weight; a grayscale preview over both. */
const COLOR_ONLY = page('只靠顏色的層級', `${BASE}
    .cols { display: flex; flex-wrap: wrap; gap: 16px 24px; padding: 16px; filter: grayscale(var(--gray)); }
    .col { flex: 1 1 200px; }
    .tag { margin: 0 0 12px; font-size: 14px; line-height: 1.4; color: #4a5568; }
    .subhead { margin: 0 0 4px; line-height: 1.3; }
    .body { margin: 0 0 16px; font-size: 16px; font-weight: 400; line-height: 1.7; color: #1d2b42; }
    .by-color .subhead { font-size: 16px; font-weight: 400; color: #7a1f2b; }
    .by-size .subhead { font-size: 20px; color: #1d2b42; }`, `  <main class="cols">
    <section class="col by-color">
      <p class="tag">只靠顏色</p>
      <h2 class="subhead">出發之前</h2>
      <p class="body">先查好潮汐時間，在最低潮前一小時到達。穿一雙包住腳趾、鞋底不滑的鞋子。</p>
      <h2 class="subhead">在礁岩上</h2>
      <p class="body">蹲下來慢慢看石縫與水窪。觀察完把翻開的石頭放回原位，不帶走任何生物。</p>
    </section>
    <section class="col by-size">
      <p class="tag">靠字級與字重</p>
      <h2 class="subhead">出發之前</h2>
      <p class="body">先查好潮汐時間，在最低潮前一小時到達。穿一雙包住腳趾、鞋底不滑的鞋子。</p>
      <h2 class="subhead">在礁岩上</h2>
      <p class="body">蹲下來慢慢看石縫與水窪。觀察完把翻開的石頭放回原位，不帶走任何生物。</p>
    </section>
  </main>`);
const colorOnly = designExample({
  id: 'ui06-color-only', title: '只靠顏色的小標',
  description: '左右兩欄是同一段專欄。左邊的小標只換成磚紅色，字級與字重都和內文一樣；右邊的小標和內文同一個顏色，改用大一級的字級與粗體。把「黑白預覽」拉到 1，像印成黑白或在只顯示灰階的螢幕上看；再把右邊小標的字重改成 400 比較。',
  files: { html: COLOR_ONLY },
  design: {
    mode: 'beginner',
    controls: [
      { id: 'gray', label: '黑白預覽（--gray，0 彩色、1 全灰）', target: { variable: '--gray' }, input: 'number', min: 0, max: 1, step: 0.25 },
      { id: 'size-weight', label: '右邊：小標的字重', target: { selector: '.by-size .subhead', property: 'font-weight' }, input: 'weight', values: [400, 700] },
    ],
    initial: { gray: 0, 'size-weight': 700 },
  },
  observe: [
    { check: 'style', selector: '.by-color .subhead', property: 'font-size', value: '16px', every: true, label: '左邊：小標和內文一樣是 16px' },
    { check: 'style', selector: '.by-color .subhead', property: 'font-weight', value: '400', every: true, label: '左邊：小標也是一般字重（400），和內文只差在顏色' },
    { check: 'rank', category: 'C', selectors: ['.by-size .subhead', '.by-size .body'], by: 'font-size', label: '右邊：小標（20px）比內文（16px）大' },
    { check: 'rank', category: 'C', selectors: ['.by-size .subhead', '.by-size .body'], by: 'font-weight', label: '右邊：小標是粗體（700），內文是一般字重（400）' },
    { check: 'same', category: 'B', selector: '.by-size .subhead, .by-size .body', properties: ['color'], label: '右邊：小標與內文是同一個顏色，層級全由字級與字重建立' },
  ],
});

// ---- exercises ----------------------------------------------------------------------------------------------------
const COLUMN = page('潮間帶散步', `${BASE}
    .article { max-width: 560px; padding: 16px; }
    .article > * { margin: 0 0 12px; }
    .title { font-weight: 700; line-height: 1.25; }
    .lead { font-weight: 400; line-height: 1.6; }
    .subhead { margin-top: 24px; font-weight: 700; line-height: 1.3; }
    .body { font-weight: 400; line-height: 1.7; }
    .photo { height: 96px; margin-bottom: 8px; background: #cfe3f5; }
    .caption { font-weight: 400; line-height: 1.5; color: #4a5568; }`, `  <article class="article">
    <h1 class="title">潮間帶散步：退潮後的兩個小時</h1>
    <p class="lead">每個月大潮的時候，店長都會關店一個下午，帶著一本圖鑑走到港口旁的礁岩。這篇專欄寫給第一次去潮間帶的人。</p>
    <h2 class="subhead">出發之前</h2>
    <p class="body">先查好當天的潮汐時間，在最低潮前一個小時到達，最低潮後一個小時離開。穿一雙包住腳趾、鞋底不滑的鞋子，礁岩上的藻類比看起來還滑。</p>
    <h2 class="subhead">在礁岩上</h2>
    <p class="body">蹲下來慢慢看：石縫裡的寄居蟹、岩壁上的笠螺、水窪裡張開觸手的海葵。觀察完把翻開的石頭放回原位，不帶走任何生物。</p>
    <div class="photo" role="img" aria-label="退潮後的礁岩水窪"></div>
    <p class="caption">退潮後的礁岩水窪，可以看到海葵與小魚。</p>
  </article>`);
const HEADINGS_ON_SCALE = '文章標題與小標的字級取自本課的字級尺度';
const TEXT_ON_SCALE = '引言、內文與圖說的字級取自本課的字級尺度';
const ROLES_IN_ORDER = '文章標題、小標、引言、內文、圖說的字級由大到小';
const exScale = designExercise({
  id: 'ui06-x-scale', title: '把專欄的字級放回尺度上',
  statement: '「潮間帶散步」這篇專欄的五種文字（文章標題、小標、引言、內文、圖說）用了 30、21、18、15、13px，每個數字都是當時順手決定的。用控制項把它們改成本課字級尺度（14、16、20、24、32）上的值，並保持由大到小的層級。不需要寫 CSS。',
  hints: [
    '先排順序：文章標題、小標、引言、內文、圖說，再從尺度最大的一格往下分配，一種文字用一格。',
    '不要每個值都找最接近的一格：21 和 18 最接近的都是 20，小標和引言會變成一樣大。',
    '內文是基準，先定 16px，再往上、往下分配其他文字。',
  ],
  explanation: '參考解答：文章標題 32px、小標 24px、引言 20px、內文 16px、圖說 14px，五種文字各用尺度上的一格。原本的 30、21、18、15、13 單看都說得過去，但它們彼此沒有關係：21 和 18 只差 3px，小標和引言很難一眼分開，換一篇文章又會冒出 22、17 這些新數字。照尺度分配之後，相鄰的層級至少差一格，而且字越大差距越大（16 到 20 差 4px，24 到 32 差 8px），眼睛才分得出是不同的層級。先決定角色的順序再選格子，四捨五入合併層級的問題就不會發生。這一題的層級是標題、小標、引言、內文、圖說；別的版面也可以讓引言和內文一樣大、改用粗體區分，那就是另一份規格。兩項尺度檢查是本課的設計限制（B），不是業界一律的標準；字級的先後是設計指引（C），以照片為主的專欄也可能讓圖說更醒目。',
  fixed: { html: COLUMN },
  design: {
    mode: 'beginner',
    controls: [
      px('title-size', '文章標題的字級', '.title', 10, 40),
      px('subhead-size', '小標的字級', '.subhead', 10, 40),
      px('lead-size', '引言的字級', '.lead', 10, 40),
      px('body-size', '內文的字級', '.body', 10, 40),
      px('caption-size', '圖說的字級', '.caption', 10, 40),
    ],
    initial: { 'title-size': 30, 'subhead-size': 21, 'lead-size': 18, 'body-size': 15, 'caption-size': 13 },
  },
  solution: { 'title-size': 32, 'subhead-size': 24, 'lead-size': 20, 'body-size': 16, 'caption-size': 14 },
  steps: [
    { check: 'scale', category: 'B', selector: '.title, .subhead', properties: ['font-size'], values: SCALE, label: HEADINGS_ON_SCALE },
    { check: 'scale', category: 'B', selector: '.lead, .body, .caption', properties: ['font-size'], values: SCALE, label: TEXT_ON_SCALE },
    { check: 'rank', category: 'C', selectors: ['.title', '.subhead', '.lead', '.body', '.caption'], by: 'font-size', label: ROLES_IN_ORDER },
  ],
  mistakes: [
    { state: { 'title-size': 32, 'subhead-size': 20, 'lead-size': 20, 'body-size': 16, 'caption-size': 14 }, why: '每個值都改成最接近的一格：數字都在尺度上了，但 21 和 18 都變成 20，小標和引言一樣大，兩個層級合成了一個。', fails: ROLES_IN_ORDER },
    { state: { 'title-size': 28, 'subhead-size': 24, 'lead-size': 20, 'body-size': 16, 'caption-size': 14 }, why: '文章標題用了 28px：看起來剛好介於 24 和 32 之間，卻不在本課的尺度上，下一篇文章就會有人用 30 或 26。', fails: HEADINGS_ON_SCALE },
    { state: { 'title-size': 32, 'subhead-size': 24, 'lead-size': 20, 'body-size': 16, 'caption-size': 12 }, why: '圖說縮到 12px，想讓它更退後：12 不在本課的尺度上，筆畫多的中文字在這麼小的字級也容易糊在一起。要讓圖說更退後，可以用較淡、但仍讀得清楚的灰，而不是一直縮小。', fails: TEXT_ON_SCALE },
  ],
});

const LIGHTHOUSE = page('一座燈塔的三十年', `${BASE}
    .article { max-width: 480px; padding: 16px; }
    .title { margin: 0 0 16px; font-size: 32px; font-weight: 700; }
    .subhead { margin: 24px 0 8px; font-size: 24px; font-weight: 700; }
    .body { margin: 0 0 16px; font-size: 16px; font-weight: 400; }`, `  <article class="article">
    <h1 class="title">一座燈塔的三十年：守燈人老陳的最後一個夏天</h1>
    <p class="body">港口北邊的白色燈塔，是島上最老的建築。老陳在這裡守了三十年燈，今年夏天退休。我們在他最後一次交班的傍晚，跟著他爬上一百二十階的螺旋樓梯。</p>
    <h2 class="subhead">為什麼燈塔的透鏡要每天擦，而且只能用軟布擦？</h2>
    <p class="body">透鏡上一層薄薄的鹽霧，就能讓光弱上好幾成。老陳說，粗布會在玻璃上留下細細的刮痕，刮痕會把光打散，所以三十年來他只用同一種軟布，每天傍晚擦一遍。</p>
    <p class="body">擦完透鏡，他會在日誌寫下天氣、風向與點燈的時間。那幾十本日誌，現在放在書店二樓的展示櫃裡。</p>
  </article>`);
const TITLE_LINE = '文章標題的行高是字級的 1.2–1.4 倍（本課程的標題範圍）';
const SUBHEAD_LINE = '小標的行高是字級的 1.2–1.4 倍（本課程的標題範圍）';
const BODY_LINE = '內文的行高是字級的 1.5–1.8 倍（本課程的內文範圍）';
const exLeading = designExercise({
  id: 'ui06-x-leading', title: '標題緊一點，內文鬆一點',
  statement: '這篇燈塔專欄整頁共用同一個行高：字級的 1.5 倍。用三個控制項分別設定文章標題、小標與內文的行高（都是字級的倍數），讓標題換行時兩行讀起來是一個整體，內文一行接一行讀起來不擠。本課程的範圍：標題 1.2–1.4 倍、內文 1.5–1.8 倍。不需要寫 CSS。',
  hints: [
    '控制項的數字是字級的倍數：32px 的標題用 1.5 倍，行高就是 48px，兩行標題之間會空出 16px。',
    '標題字大、句子短，用 1.2–1.4 倍；內文要一行接一行地讀，用 1.5–1.8 倍。',
    '看兩行的標題與兩行的小標：行高太大，像兩個分開的標題；太小，上下兩行的字會擠在一起。',
  ],
  explanation: '參考解答：文章標題 1.25 倍（40px）、小標 1.3 倍（31.2px）、內文 1.7 倍（27.2px）。原本整頁共用 1.5 倍，對 16px 的內文剛好，但 32px 的標題變成一行 48px，換行的兩行之間空出 16px，看起來像兩個標題。標題短、字大，字本身已經佔了大部分的高度，收到 1.2–1.4 倍，兩行才會黏成一個整體；內文長、要一行接一行地讀，1.5–1.8 倍讓視線從行尾回來時容易找到下一行。內文的 1.5 本來就在範圍內，參考解答調到 1.7，是因為中文字幾乎填滿整個方格、一行比西文密，多一點行距比較輕鬆；1.5、1.6、1.8 也都通過，欄越寬越適合取高一點。行高寫成倍數，之後改了字級，行高會等比例跟著變。1.2–1.4 與 1.5–1.8 是本課程的範圍（B），換一種字型或版面，合適的數字也可能不同。',
  fixed: { html: LIGHTHOUSE },
  design: {
    mode: 'beginner',
    controls: [leading('title-line', '文章標題的行高（字級的倍數）', '.title'), leading('subhead-line', '小標的行高（字級的倍數）', '.subhead'), leading('body-line', '內文的行高（字級的倍數）', '.body')],
    initial: { 'title-line': 1.5, 'subhead-line': 1.5, 'body-line': 1.5 },
  },
  solution: { 'title-line': 1.25, 'subhead-line': 1.3, 'body-line': 1.7 },
  steps: [
    { check: 'scale', category: 'B', selector: '.title', properties: ['line-height'], per: 'em', min: 1.2, max: 1.4, label: TITLE_LINE },
    { check: 'scale', category: 'B', selector: '.subhead', properties: ['line-height'], per: 'em', min: 1.2, max: 1.4, label: SUBHEAD_LINE },
    { check: 'scale', category: 'B', selector: '.body', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: BODY_LINE },
  ],
  mistakes: [
    { state: { 'title-line': 1.25, 'subhead-line': 1.3, 'body-line': 1.2 }, why: '把全部都收緊了：標題對了，但內文 1.2 倍只有 19.2px，行與行擠在一起，讀完一行容易跳到錯的那一行。', fails: BODY_LINE },
    { state: { 'title-line': 1, 'subhead-line': 1.3, 'body-line': 1.7 }, why: '標題收到 1 倍，行高等於字級：換行的兩行之間幾乎沒有空隙，上一行的筆畫快要碰到下一行。', fails: TITLE_LINE },
    { state: { 'title-line': 1.25, 'subhead-line': 1.3, 'body-line': 2 }, why: '內文放到 2 倍：越鬆不一定越好讀，行與行離得太遠，一段文字散成一行行分開的句子。', fails: BODY_LINE },
  ],
});

const FAIR = page('第一次逛書展', `${BASE}
    .page { padding: 32px 16px; }
    .article { max-width: var(--measure); margin: 0 auto; font-size: 16px; }
    .title { margin: 0 0 16px; font-size: 32px; font-weight: 700; line-height: 1.25; }
    .lead { margin: 0 0 24px; font-size: 20px; font-weight: 400; line-height: 1.6; }
    .body { margin: 0 0 16px; font-size: 16px; font-weight: 400; }`, `  <main class="page">
    <article class="article">
      <h1 class="title">寫給第一次逛書展的人</h1>
      <p class="lead">島嶼書店的週末書展有三十個攤位、上千本書。第一次來的人常常走完一圈還不知道該買哪一本，這篇專欄分享三個店長自己用的方法。</p>
      <p class="body">第一，先逛完一圈再買。書展的攤位排得很密，看到喜歡的書先記下攤位的號碼，繞完一圈之後，再回頭看哪幾本還在心裡。這樣可以避免一進門就把預算花在第一個攤位上。</p>
      <p class="body">第二，翻一頁中間的內文，而不是只看封面與書腰。隨便翻開一頁讀三行，如果讀得下去，這本書大概適合你；如果三行都讀不進去，再漂亮的封面也不值得帶回家。</p>
      <p class="body">第三，問攤主一個問題。賣書的人多半也愛讀書，問他「這一攤你自己最喜歡哪一本」，常常會得到意想不到的推薦，也會聽到那本書背後的故事。</p>
    </article>
  </main>`);
const BODY_MEASURE = '內文的行長是字級的 20–35 倍（本課程的範圍，中文大約一行 20 到 34 個字）';
const LEAD_MEASURE = '引言的行長也在字級的 20–35 倍之內（引言的字比較大，同一欄放的字比較少）';
const FAIR_LINE = '內文的行高是字級的 1.5–1.8 倍（行長定好之後，行高也要跟上）';
const exMeasure = designExercise({
  id: 'ui06-x-measure', title: '文章欄的行長與行高',
  statement: '書展專欄在桌機上一行塞了大約 50 個字，內文的行高又只有字級的 1.3 倍，讀完一行很難找到下一行。用控制項調整文章欄的最大寬度（--measure，以字級為單位）與內文的行高：內文與 20px 的引言，一行的長度都要在字級的 20–35 倍之間，內文的行高在 1.5–1.8 倍之間。檢查在 1024px 寬的畫面進行；預覽可以切換到 360px，看看手機上的樣子。不需要寫 CSS。',
  hints: [
    '內文 16px，20–35 倍就是 320–560px 寬；目前 52em 是 832px，一行大約 50 個字。',
    '引言是 20px，同一欄裡它的倍數是「欄寬 ÷ 20」：欄縮得太窄，引言會先跌出範圍。',
    '欄寬定好之後再調內文的行高：要在字級的 1.5–1.8 倍之間。',
  ],
  explanation: '參考解答：文章欄的最大寬度 32em（512px），內文的行高 1.7 倍。原本 52em 時，16px 的內文一行大約 50 個字，視線從行尾回到下一行的開頭要走很遠，行高又只有 1.3 倍，很容易讀錯行。欄寬在 25–35em 之間都會通過，兩端各由一種文字決定：上限來自內文（35 倍，大約一行 34 個字），下限來自 20px 的引言（欄寬的像素 ÷ 20 至少要 20 倍，所以欄寬至少 25em）。同一欄裡字越大，一行放的字越少，所以訂欄寬時要看欄裡每一種會換行的文字，不只看內文。行長與行高要一起決定：一行 30 字左右的欄，行高取 1.6–1.8 倍讀起來比較輕鬆；手機上一行只有 20 字左右，1.5–1.6 倍也很舒服。欄寬用 em 寫，整篇文章的基準字級改大時，欄寬會跟著變寬，一行的字數維持差不多。20–35 倍與 1.5–1.8 倍都是本課程的範圍（B），中文的字數是約略的估計。',
  fixed: { html: FAIR },
  design: { mode: 'beginner', controls: [measure, leading('body-line', '內文的行高（字級的倍數）', '.body')], initial: { measure: 52, 'body-line': 1.3 } },
  solution: { measure: 32, 'body-line': 1.7 },
  viewport: { width: 1024, height: 640 },
  widths: [1024, 360],
  steps: [
    { check: 'scale', category: 'B', selector: '.body', properties: [':width'], per: 'em', min: 20, max: 35, label: BODY_MEASURE },
    { check: 'scale', category: 'B', selector: '.lead', properties: [':width'], per: 'em', min: 20, max: 35, label: LEAD_MEASURE },
    { check: 'scale', category: 'B', selector: '.body', properties: ['line-height'], per: 'em', min: 1.5, max: 1.8, label: FAIR_LINE },
  ],
  mistakes: [
    { state: { measure: 32 }, why: '欄寬改對了，行高仍是 1.3 倍：一行 30 字左右的段落，行與行太擠，視線回到下一行時容易對錯行。', fails: FAIR_LINE },
    { state: { measure: 48, 'body-line': 1.8 }, why: '想用很大的行高補救很寬的欄：48em 一行仍有 47 個字左右，同一欄的引言也超出範圍；行高可以讓長行好讀一點，但不能取代合適的行長。', fails: BODY_MEASURE },
    { state: { measure: 22, 'body-line': 1.7 }, why: '欄縮到 22em：內文一行約 21 字還在範圍內，但 20px 的引言在同一欄裡只剩字級的 17.6 倍，一行約 17 字，斷行太頻繁。', fails: LEAD_MEASURE },
  ],
});

const PICKS = page('本週選書', `${BASE}
    .list { max-width: 400px; padding: 16px; }
    .heading { margin: 0 0 16px; font-size: 24px; font-weight: 700; line-height: 1.3; }
    .book { margin: 0 0 24px; }
    .book-title { margin: 0 0 4px; line-height: 1.3; }
    .author { margin: 0 0 4px; font-size: 14px; font-weight: 400; line-height: 1.5; color: #4a5568; }
    .desc { margin: 0; font-size: 16px; font-weight: 400; line-height: 1.7; color: #1d2b42; }`, `  <section class="list">
    <h1 class="heading">本週選書</h1>
    <article class="book">
      <h2 class="book-title">海風與燈塔</h2>
      <p class="author">林小島 著</p>
      <p class="desc">一位守燈人與一個高中生的夏天，寫一個地方怎麼被一盞燈照亮。</p>
    </article>
    <article class="book">
      <h2 class="book-title">島嶼植物圖鑑</h2>
      <p class="author">陳青苔 著</p>
      <p class="desc">港口邊十二種常見的野花，附手繪的葉形、花期與步道地圖。</p>
    </article>
    <article class="book">
      <h2 class="book-title">潮間帶散步</h2>
      <p class="author">王小潮 著</p>
      <p class="desc">退潮後的兩個小時，認識礁岩上四十種常見的海岸生物。</p>
    </article>
  </section>`);
const PICK_SIZES = '「本週選書」、書名、簡介的字級由大到小';
const PICK_WEIGHTS = '書名的字重比簡介重';
const PICK_COLOR = '書名與簡介是同一個文字顏色（本練習的限制：層級不靠顏色）';
const PICK_SCALE = '書名的字級取自本課的字級尺度';
const exPicks = designExercise({
  id: 'ui06-x-picks', title: '書單的層級：字級與字重，不靠顏色',
  statement: '「本週選書」的書名只靠藍色和簡介區分：字級、字重都和簡介一樣是 16px、一般字重。用控制項改成以字級與字重建立層級：書名比簡介大、比頁面標題「本週選書」（24px）小，字級取自本課的尺度，字重比簡介重；書名的顏色改成和簡介相同的 #1d2b42。不需要寫 CSS。',
  hints: [
    '想像整頁印成黑白：書名靠什麼和簡介分開？字級與字重在灰階裡不會消失，顏色會。',
    '頁面標題是 24px、簡介是 16px，書名要在兩者之間，而且是本課尺度（14、16、20、24、32）上的一格。',
    '有些中文字型只有一般與粗體兩種字重，選 500 不一定看得出差別；要明顯的對比就用 700。',
  ],
  explanation: '參考解答：書名 20px、粗體（700），顏色改成和簡介相同的 #1d2b42。原本的書名只靠藍色和簡介區分：黑白列印、色覺和多數人不同的讀者、強光下的手機，都可能看不出差別；藍色的字也很像連結，讀者可能以為點了會跳到別的頁面。改成大一級並加粗之後，就算整頁變成灰階，書名仍是每本書最先被看見的一行。書名選 20 而不是 24，是因為頁面標題「本週選書」已經是 24px：書名一樣大，這一頁就少了一個標題，三本書的書名會和它搶成一排主角。字重選 700 而不是 500：有些系統的中文字型只有一般與粗體兩種，500 常常顯示成一般字重。顏色不是不能用：字級與字重分出層級之後，可以再給書名一個不像連結的品牌色當作額外的提示。字級與字重的先後是設計指引（C）；「同一個顏色」是本練習為了練習不靠顏色而設的限制（B），不是說標題永遠不能有顏色。',
  fixed: { html: PICKS },
  design: {
    mode: 'beginner',
    controls: [
      px('title-size', '書名的字級', '.book-title', 12, 32),
      { id: 'title-weight', label: '書名的字重', target: { selector: '.book-title', property: 'font-weight' }, input: 'weight', values: [400, 500, 700] },
      { id: 'title-color', label: '書名的文字顏色', target: { selector: '.book-title', property: 'color' }, input: 'color' },
    ],
    initial: { 'title-size': 16, 'title-weight': 400, 'title-color': '#1e5bb8' },
  },
  solution: { 'title-size': 20, 'title-weight': 700, 'title-color': '#1d2b42' },
  steps: [
    { check: 'rank', category: 'C', selectors: ['.heading', '.book-title', '.desc'], by: 'font-size', label: PICK_SIZES },
    { check: 'rank', category: 'C', selectors: ['.book-title', '.desc'], by: 'font-weight', label: PICK_WEIGHTS },
    { check: 'same', category: 'B', selector: '.book-title, .desc', properties: ['color'], label: PICK_COLOR },
    { check: 'scale', category: 'B', selector: '.book-title', properties: ['font-size'], values: SCALE, label: PICK_SCALE },
  ],
  mistakes: [
    { state: { 'title-weight': 700, 'title-color': '#1d2b42' }, why: '只加粗、沒有放大：書名和簡介一樣是 16px。在一行一本的密集書單裡只用粗體也可以，但這份書單每本書有三行，本題要求字級與字重兩個訊號都拉開，讓每本書有明顯的起點。', fails: PICK_SIZES },
    { state: { 'title-size': 24, 'title-weight': 700, 'title-color': '#1d2b42' }, why: '書名放到 24px，和頁面標題「本週選書」一樣大：三個書名和頁面標題搶成一排主角，這一頁就少了一個標題。', fails: PICK_SIZES },
    { state: { 'title-size': 20, 'title-weight': 700 }, why: '字級與字重都拉開了，顏色仍是藍色：藍色的字很像連結，而且本題要練習的是不靠顏色也看得出層級。', fails: PICK_COLOR },
    { state: { 'title-size': 18, 'title-weight': 700, 'title-color': '#1d2b42' }, why: '書名用了 18px：層級是對的，但 18 不在本課的尺度上，書單和文章頁的書名就會用不同的字級。', fails: PICK_SCALE },
  ],
});

export const UI06: LessonContent = {
  lessonId: 'UI06',
  motivation: '島嶼書店的「店長專欄」每週更新一篇文章，讀者卻常常讀不完：標題 30px、小標 21px、內文 15px，每個數字都是當時順手決定的；整頁共用同一個行高，換行的標題看起來像兩個標題；桌機上一行塞了 50 個字，讀完一行很難找到下一行；小標只換了顏色，印成黑白就和內文混在一起。這一課用字級尺度（type scale）、行高（line height）與行長（measure）重新排這一頁，再用字級與字重，而不只靠顏色，建立層級。學完之後，你能替一篇文章頁訂出易讀的字級、行高與行長，也說得出每個數字的理由。這一課只用控制項作答，不需要寫 CSS。',
  sections: [
    {
      id: 'ui06-scale', title: '字級尺度：先決定只用哪幾個字級',
      blocks: [
        { type: 'p', text: '字體排印（typography）是安排文字的方式：用多大的字、多粗的筆畫、行與行之間留多少空隙、一行放多長，讓文字讀起來舒服，也看得出哪裡是標題、哪裡是內文。這一課以島嶼書店的專欄文章頁為例，決定四件事：字級（font size）、字重（font weight）、行高（line height）與行長（measure）。字體的選擇與中英混排留到下一課。' },
        { type: 'p', text: '沒有規則時，字級會越長越多：這裡 15px、那裡 17px、標題 26px、另一篇 30px。單看每一個都說得過去，放在一起卻有兩個問題。第一，17 和 18、13 和 15 這種相鄰的值差得太少，眼睛分不出是兩個層級，只是多出來的決定；第二，每一篇文章都要重新決定一次，同樣的角色在不同的頁面大小不一。字級尺度（type scale）的做法是先約定少數幾個字級，頁面上的每一段文字都只從裡面選；讀過 UI04 的話，這和間距尺度是同一個想法。' },
        { type: 'p', text: '建立尺度的一種方法，是從內文的字級出發，這個起點稱為基準字級（base size），這一課是 16px。每往上一級乘一次比例（ratio），往下一級除一次，這樣得到的一組數字稱為模組化尺度（modular scale）。下面左邊的五個字級就是這樣算出來的，比例由控制項設定（--ratio）。' },
        { type: 'example', id: 'ui06-ratio' },
        { type: 'p', text: '比例 1.25 得到 12.8、16、20、25、31.25px：每一級都比下一級大四分之一，相鄰的層級分得開，又不會跳得太遠。把比例調到 1.1，五級擠在 14.5 到 21.3px 之間，標題和內文差不多大；調到 1.5，就變成 10.7、16、24、36、54px，標題很有份量，但 54px 的標題在手機上一行只放得下五、六個字。比例小適合層級多、篇幅長的文章與介面；比例大適合層級少、需要大標題的活動頁。沒有一個比例是正確答案，要看頁面需要幾個層級、螢幕有多大。' },
        { type: 'p', text: '算出來的數字常有小數，31.25px 不好記，也不好和工程師溝通。本課把它們取成 14、16、20、24、32：往上的三級取最接近的 4 的倍數，最小的一級用 14 而不是 12.8，因為筆畫多的中文字在 12、13px 時，像「讀」「灣」這樣的字在一般密度的螢幕上容易糊成一團。比例是建立尺度的一種方法，不是唯一的方法；很多團隊的尺度是先算出來，再依實際的字型與畫面一格一格調整。' },
        { type: 'table', head: ['格', '字級', '這一課的用法（例子，不是規定）'], rows: [
          ['1', '32px', '文章標題：一頁只有一個'],
          ['2', '24px', '小標、頁面標題'],
          ['3', '20px', '引言、書卡上的書名'],
          ['4', '16px', '內文（基準字級）'],
          ['5', '14px', '圖說、作者、日期這類輔助資訊'],
        ] },
        { type: 'callout', tone: 'note', title: '字級尺度是團隊的選擇', text: '本課的字級尺度 14、16、20、24、32 是這一課的設計限制，檢查上標成【本課規範】（B），不是業界一律的標準。其他團隊可能用 1.2 的比例、六、七個層級，或以 18px 當內文的基準。同一個產品裡大家用同一組字級，比選哪一組更重要。' },
      ],
    },
    {
      id: 'ui06-roles', title: '把字級分給每一種文字',
      blocks: [
        { type: 'p', text: '有了尺度，下一步是把格子分給頁面上的每一種文字。專欄文章頁有五種角色：文章標題、小標（subheading，每一段的標題）、引言（lead，文章開頭的一兩句導讀）、內文、圖說（caption，照片下的說明）。和 UI02 一樣，先排出主次，再由尺度最大的一格往下分配，一種角色用一格。' },
        { type: 'list', ordered: true, items: [
          '先定內文的字級：內文是讀者讀最久的文字，也決定了之後的行高與行長。這一課是 16px。',
          '列出頁面上有哪幾種文字，排出主次：誰是標題、誰是輔助。',
          '由尺度分配：一種角色一格，相鄰的角色自然至少差一格。',
          '層級比格子多時，先合併角色（例如作者與日期都用 14px），而不是在兩格之間塞進 17px、22px。',
        ] },
        { type: 'p', text: '為什麼內文不用 14px，好讓一行多放幾個字？內文是要長時間閱讀的文字，在手機上讀 14px 的中文段落常常比較吃力；14px 適合圖說、作者這種一兩行就讀完的輔助資訊。想讓一行多放幾個字，該調的是欄寬（後面的行長），不是把內文縮小。' },
        { type: 'callout', tone: 'warning', title: '四捨五入會把兩個層級合成一個', text: '整理一個字級零亂的頁面時，最順手的做法是把每個值改成最接近的一格：小標 21px 變 20、引言 18px 也變 20。數字都在尺度上了，小標和引言卻變得一樣大，兩個層級合成一個。先排出角色的順序，再分配格子：小標 24、引言 20。第一個設計練習就是這個情況。' },
        { type: 'callout', tone: 'note', title: '最小字級不是標準規定的', text: 'WCAG 沒有規定文字最小要幾 px。它在 1.4.4（調整文字大小，AA 等級）要求的是：使用者可以把文字放大到 200%，內容與功能都不會遺失。本課以 14px 當最小的一格，是本課的設計限制（B）；實作時讓文字可以隨使用者的設定放大，在網頁與應用開發群島的 RWD 島教。' },
      ],
    },
    {
      id: 'ui06-line-height', title: '行高：用字級的倍數來想',
      blocks: [
        { type: 'p', text: '行高（line height）是一行文字所佔的高度。扣掉字本身的高度，上下多出來的空隙就是行距（leading），這個名字來自鉛字排版時夾在兩行之間的鉛條。行距太小，行與行擠在一起，讀完一行容易跳到錯的那一行；太大，行與行像是分開的句子，一段文字散成一條條橫線。' },
        { type: 'p', text: '行高最好用字級的倍數來想：1.5 表示行高是字級的 1.5 倍。同一個倍數，在 16px 的內文是 24px，在 32px 的標題是 48px；用倍數寫，之後改了字級，行高也會等比例跟著變。這一課對兩種文字有不同的範圍：' },
        { type: 'table', head: ['文字', '本課程的範圍', '為什麼'], rows: [
          ['內文、引言（多行、要連續閱讀）', '字級的 1.5–1.8 倍', '讀完一行，視線要回到下一行的開頭：空隙夠，才找得到；欄越寬，越需要靠近上限'],
          ['文章標題、小標（短、一兩行）', '字級的 1.2–1.4 倍', '字大，字本身就佔了大部分高度；倍數太大，換行的兩行看起來像兩個標題'],
        ] },
        { type: 'p', text: '中文為什麼常需要比西文多一點行距？西文的小寫字母大多只佔中間那一段高度（x 高度，x-height），只有少數字母往上或往下突出，行與行之間本來就有不少空白；中文字是全形字（full-width character），每一個都幾乎填滿整個方格，一行的筆畫比較密。所以同樣 16px，中文段落用 1.7 倍常常比 1.5 倍讀起來輕鬆。下面的書籍介紹，標題 32px、換成兩行，內文 16px。' },
        { type: 'example', id: 'ui06-leading' },
        { type: 'p', text: '把內文調到 1.2 倍：行與行擠在一起，第二段讀起來很吃力。再把標題調到 1.75 倍：兩行標題之間空出一大段，像是兩個標題。兩種文字需要的倍數不同，所以不要整頁共用一個行高。另外，CSS 的 line-height 預設是 normal，實際多高依字型而定，常見的西文字型大約 1.2 倍，中文字型常常更高；本課的檢查要求寫出明確的值，normal 不會通過。UI04 把行高放在 4 的倍數上，這一課用字級的倍數來想，兩者可以並用：16px × 1.75 = 28px，同時符合兩種要求。' },
        { type: 'callout', tone: 'warning', title: '「WCAG 規定行高要 1.5 倍」是常見的誤會', text: 'WCAG 的 1.4.12（文字間距，AA 等級）要求的是：使用者自己把行高改成字級的 1.5 倍、段落後的間距改成 2 倍、字距與字詞間距加大時，內容不會被截掉或重疊。它檢查頁面能不能接受使用者的調整（例如容器不要寫死高度），沒有規定設計者預設要用哪個行高。1.4.8（視覺呈現，AAA 等級）另外要求提供一種方式，讓使用者能把段落的行距調到至少 1.5 倍。本課的 1.5–1.8 倍與 1.2–1.4 倍是本課程的範圍，標成【本課規範】（B）。' },
      ],
    },
    {
      id: 'ui06-line-length', title: '行長：一行放幾個字',
      blocks: [
        { type: 'p', text: '行長（measure，也叫 line length）是一行文字的長度。太長，視線從行尾回到下一行的開頭要走很遠，容易讀錯行，整頁看起來像一面字牆；太短，一兩句就要換行，詞語常被拆在兩行，閱讀的節奏斷斷續續。' },
        { type: 'p', text: '行長用 em 來量最方便。1em 等於文字的字級：16px 的文字，1em 就是 16px。中文的全形字大約一個字級寬，所以行長是字級的幾倍，就大約是一行幾個字。這只是約略的估計：實際的字寬依字型而定，常常略寬一點，標點與避頭尾（kinsoku，句號、逗號不放在行首）也會讓一行少一兩個字。西文字母比較窄，同樣的寬度大約放得下兩倍左右的字母（依字型而定），所以用 em 訂行長，中英文都能用同一個數字粗估。用 em 而不是 px 還有一個好處：字級改大時，欄寬跟著變寬，一行的字數維持差不多。' },
        { type: 'p', text: '本課程把內文的行長訂在字級的 20–35 倍（20–35em），中文大約一行 20 到 34 個字（B）。上限是為了讓視線回得來；下限大約就是手機的寬度：360px 寬的手機，扣掉兩側 16px 的留白，16px 的內文一行是 20.5em，大約 20 個字。下面的圖鑑介紹頁，文章欄的最大寬度由一個 token 決定。' },
        { type: 'example', id: 'ui06-measure' },
        { type: 'p', text: '在桌機上，限制行長的是欄寬的 token：畫面有 1024px，文章欄只用 512px，兩側留白，一行大約 30 個字。換到手機，限制行長的變成畫面本身：欄寬放不下 32em，就縮成畫面的寬度。所以欄寬要寫成「最大寬度」，在大畫面上停住、在小畫面上跟著縮小。行長與行高也要一起看：把欄寬拉到 50em 以上，再把行高降到 1.3 倍，最難的就是找到下一行的開頭；欄越寬，行高越該取範圍的上半。' },
        { type: 'p', text: '同一欄裡，字越大，一行放的字越少。512px 的欄，16px 的內文是 32em，20px 的引言只有 25.6em。訂欄寬時要看欄裡每一種會換行的文字：欄縮得太窄，最先變得太短的是字最大的那一段。第三個設計練習會遇到這件事。' },
        { type: 'callout', tone: 'note', title: '與 WCAG 1.4.8 的關係', text: 'WCAG 的 1.4.8（視覺呈現，AAA 等級）要求提供一種方式，讓使用者能把段落調成一行不超過 80 個字元，中日韓文字不超過 40 個。本課的上限 35em（大約 34 個中文字）比它更保守，但本課的行長檢查仍是本課程的設計限制（B）：AAA 要求的是讓使用者可以調整，不是規定每一頁的預設寬度。' },
      ],
    },
    {
      id: 'ui06-hierarchy', title: '層級靠字級與字重，不只靠顏色',
      blocks: [
        { type: 'p', text: 'UI02 介紹過視覺權重的五個來源：大小、粗細、對比、顏色與位置。替文字分層級時，字級與字重是最穩定的兩個訊號；只靠顏色的層級很脆弱：' },
        { type: 'list', items: [
          '色覺差異（color vision deficiency）：有些人不容易分辨某些色相，例如紅與綠，換了顏色的小標對他們可能和內文一樣。',
          '環境：黑白列印、只顯示灰階的電子紙、強光下的手機螢幕、夜間的濾藍光模式，都會讓顏色的差別變小。',
          '誤會：內文裡的彩色文字常被讀成連結，尤其是藍色；讀者點了小標，什麼事都沒發生。',
          '改版：品牌色會換，文章的結構不應該跟著消失。',
        ] },
        { type: 'p', text: '下面同一段專欄排了兩次，左邊只靠顏色，右邊靠字級與字重。上方的「黑白預覽」會把兩欄一起變成灰階（grayscale）。' },
        { type: 'example', id: 'ui06-color-only' },
        { type: 'p', text: '拉到 1，左邊的磚紅色變成深灰，小標幾乎和內文混在一起，看不出段落從哪裡開始；右邊的小標大一級又是粗體，在灰階裡照樣清楚。再把右邊小標的字重改成 400：只剩 4px 的字級差，層級弱了很多，可見字級與字重是互相補強的。顏色不是不能用：先用字級與字重建立層級，再給小標一個品牌色，顏色就是額外的提示，而不是唯一的訊號。' },
        { type: 'p', text: '使用中文字重時有兩個要注意的地方。第一，有些系統的中文字型只有一般與粗體兩種字重；依 CSS 選字型的規則，這時 500 會顯示成一般字重，600 會顯示成粗體，所以 400 和 500 的差別可能完全看不到，檢查量到的卻是 500 比 400 重。第二，中文字筆畫多，14px 以下的粗體容易糊在一起；粗體適合標題與小標，小字的輔助資訊用一般字重、較淡（仍要讀得清楚）的灰色退後即可。' },
        { type: 'p', text: '這和無障礙有關。WCAG 的 1.4.1（使用顏色）要求顏色不是傳達資訊、指出動作、提示回應或區分視覺元素的唯一視覺方式，常見的例子是只靠顏色和內文區分的連結、只用紅色標出的錯誤欄位。另外，標題要用 HTML 的標題元素（h1、h2…）標記，螢幕閱讀器才知道哪裡是標題。本課不以檢查判定是否符合 1.4.1：「層級靠字級與字重」是設計指引（C），第四個設計練習的「書名與簡介同一個顏色」是那一題為了練習而設的限制（B）。' },
        { type: 'callout', tone: 'warning', title: '藍色的小標會被當成連結', text: '把小標或書名改成品牌的藍色，是常見的「只靠顏色」：字級、字重都和內文一樣，讀者只能從顏色判斷它是標題，而藍色的字又是網頁上常見的連結樣式（瀏覽器預設的連結就是藍色）。結果是有人看不出層級，有人點了以為會跳頁。要強調標題，先放大一級、加粗；真的要用顏色，避開和連結相同的顏色。' },
      ],
    },
    {
      id: 'ui06-spec', title: '替文章頁訂一份字體規格',
      blocks: [
        { type: 'p', text: '把這一課的決定寫成一張表，就是一份字體規格（type spec）：每一種文字的字級、字重、行高，加上文章欄的寬度。設計稿與程式都照這張表做，換一篇文章、換一個人，結果也一樣。下面是「潮間帶散步」這一頁的一種規格（例子，不是唯一的答案）：' },
        { type: 'table', head: ['角色', '字級', '字重', '行高（字級的倍數）'], rows: [
          ['文章標題', '32px', '700', '1.25'],
          ['小標', '24px', '700', '1.3'],
          ['引言', '20px', '400', '1.6'],
          ['內文', '16px', '400', '1.7（欄寬 32em）'],
          ['圖說', '14px', '400', '1.5'],
        ] },
        { type: 'list', ordered: true, items: [
          '先定內文：字級（這一課 16px）與欄寬（行長，20–35em）。',
          '依行長定內文的行高：欄越寬，越靠近 1.8 倍。',
          '由字級尺度分配其他角色，一種角色一格，由大到小。',
          '標題與小標收緊行高（1.2–1.4 倍），用字重和內文拉開。',
          '把頁面變成灰階再看一次：拿掉顏色之後，層級還在嗎？',
          '最後用檢查確認可以量測的部分。',
        ] },
        { type: 'p', text: '這一課的設計練習用控制項作答，不需要寫 CSS；旁邊產生的 CSS 只是讓你看到設計決定最後變成哪些值，可以收合。要讓字級隨畫面寬度平滑變化的 CSS 寫法，在網頁與應用開發群島的 RWD09 教，那是實作；這一課只決定數值。每一項設計檢查前面標了分類：' },
        { type: 'table', head: ['分類', '意思', '這一課的例子'], rows: [
          ['A 標準', '客觀標準或可量測的要求', '這一課沒有：WCAG 沒有規定字級、行高或行長的預設值'],
          ['B 本課規範', '本課為練習設定的限制，換一個團隊可能不同', '字級只用 14、16、20、24、32；行高與行長的範圍；書單練習的「同一個顏色」'],
          ['C 設計指引', '常見的經驗法則，提醒用，不代表唯一正確的設計', '標題、小標、引言、內文、圖說由大到小；書名比簡介重'],
        ] },
        { type: 'callout', tone: 'tip', title: '通過檢查是必要條件，不是證明', text: '所有字級都在尺度上、行高與行長都在範圍內，頁面仍可能不好讀：例如欄寬取到上限 35em、行高卻取下限 1.5 倍，兩個數字都通過，讀起來卻很吃力；或字型的筆畫太細，在低解析度的螢幕上發虛。檢查確認的是可以量的部分，最後仍要用眼睛讀一段：眯眼看層級、在灰階裡看層級、在手機的寬度讀一段內文。' },
        { type: 'callout', tone: 'tip', title: '動手試：量一篇你常讀的文章', text: '打開一篇你常讀的網路文章，數一數桌機上一行大約幾個字、手機上幾個字；再看標題換行時兩行之間的距離，以及小標是靠什麼和內文區分的。用這一課的範圍對照，想一想哪裡讀起來舒服、哪裡不舒服，原因是哪一個數字。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui06-q-scale', prompt: '島嶼書店的文章頁原本用了 13、15、17、18、21、26、30px 七種字級，團隊改成只用 14、16、20、24、32 五種。這樣做最主要的好處是什麼？',
      options: [
        '字級越少，頁面一定越好看',
        '每一種文字固定用一格，相鄰的層級差得夠多、看得出來，換一篇文章也用同一組值，少做很多決定',
        '這五個數字是無障礙標準規定的字級',
        '瀏覽器只能正確顯示偶數的字級',
      ],
      answer: 1,
      explanation: '字級尺度的價值在一致與可分辨：17 和 18、13 和 15 這種相鄰的值差得太少，看不出是兩個層級，只是多出來的決定。五格的尺度讓每種文字固定用一格，層級清楚，也好溝通。它不是標準，WCAG 沒有規定字級要取哪些值；瀏覽器能畫任何字級；字級少也不保證好看，仍要依內容分配。',
    },
    {
      id: 'ui06-q-ratio', prompt: '以 16px 為基準字級、比例 1.5 建立字級尺度。往上兩級的字級是多少？',
      options: ['24px', '32px', '36px', '48px'],
      answer: 2,
      explanation: '每往上一級乘一次比例：16 × 1.5 = 24px，再乘一次是 24 × 1.5 = 36px。24px 只往上了一級；32px 是每級加 8px 的算法，不是比例；48px 是 16 × 3。比例 1.5 的級距很大，再往上就是 54px、81px，適合層級少、需要大標題的頁面；層級多的文章頁常用比較小的比例。',
    },
    {
      id: 'ui06-q-round', prompt: '一篇文章的小標是 21px、引言是 18px。改用本課的尺度（14、16、20、24、32）時，設計者把每個值都改成最接近的一格。會發生什麼問題？',
      options: [
        '小標和引言都變成 20px，兩個原本不同的層級合成一個，看不出哪一個是小標',
        '沒有問題：四捨五入後所有值都在尺度上，層級一定正確',
        '20px 不在尺度上，所以尺度的檢查不會通過',
        '引言會變得比小標大',
      ],
      answer: 0,
      explanation: '21 和 18 最接近的格子都是 20，兩個層級被壓成同一個字級：數字整齊了，層級卻消失了。正確的做法是先排出角色的順序（小標在引言之上），再由尺度分配，例如小標 24、引言 20。20 在尺度上，所以尺度的檢查會通過，問題出在層級；引言也不會比小標大，而是一樣大。',
    },
    {
      id: 'ui06-q-heading-line', prompt: '文章頁整頁共用一個行高：字級的 1.6 倍。32px 的文章標題換行成兩行後，看起來像兩個分開的標題。依本課程的範圍，最合理的調整是什麼？',
      options: [
        '把整頁的行高都改成 1.2 倍，讓標題與內文一致',
        '把標題的字級縮小到 24px，行高就不會太大',
        '不用調整：行高越大，越容易閱讀',
        '只把標題與小標的行高收緊到 1.2–1.4 倍，內文維持 1.5–1.8 倍',
      ],
      answer: 3,
      explanation: '32px × 1.6 = 51.2px，兩行標題之間空出將近 20px，看起來各自獨立。標題短、字大，用 1.2–1.4 倍讓兩行黏成一個整體；內文要一行接一行地讀，仍需要 1.5–1.8 倍。整頁改成 1.2 會讓內文太擠；縮小標題改變的是層級，沒有解決行距的問題；行高也不是越大越好，太大時段落會散開。',
    },
    {
      id: 'ui06-q-cjk', prompt: '同樣是 16px 的內文，中文段落通常需要比英文段落多一點行距。最主要的原因是什麼？',
      options: [
        '中文字幾乎填滿整個方格，一行的筆畫比較密；英文的小寫字母多數只佔中間的高度，行與行之間本來就有比較多空白',
        '中文字在畫面上比英文字小，所以行高要放大來補',
        'WCAG 依語言規定中文的行高要比英文大',
        '中文網頁的字型一律比較細，需要更多空間',
      ],
      answer: 0,
      explanation: '西文的小寫字母大多只佔中間那一段高度（x 高度），只有少數字母往上或往下突出，行與行之間看起來有比較多空白；中文的全形字幾乎填滿整個方格，一行的筆畫比較密，多一點行距才不擠。WCAG 沒有依語言規定行高；同樣字級的中文字並不比較小；字型的粗細依字型而定，不是一律比較細。',
    },
    {
      id: 'ui06-q-measure', prompt: '文章欄寬 480px，內文 16px。這一欄的行長是字級的幾倍？中文大約一行幾個字？',
      options: [
        '16 倍，大約一行 16 個字',
        '48 倍，大約一行 48 個字',
        '30 倍，大約一行 29 到 30 個字',
        '20 倍，大約一行 40 個字',
      ],
      answer: 2,
      explanation: '480 ÷ 16 = 30，行長是字級的 30 倍（30em）。中文的全形字大約一個字級寬，所以大約一行 30 個字；實際的字寬依字型而定、常常略寬一點，標點與避頭尾也會讓一行少一兩個字，所以是 29 到 30 字左右的估計。這在本課程的範圍 20–35 倍之內。若字級改成 20px，同一欄只剩 24 倍，一行的字也跟著變少。',
    },
    {
      id: 'ui06-q-wcag', prompt: '同事說：「WCAG 規定內文的行高必須是 1.5 倍，所以本課的 1.5–1.8 倍是標準。」哪一句說明最正確？',
      options: [
        '對，行高低於 1.5 倍的頁面一律不符合 WCAG',
        '對，而且標題的行高也必須至少 1.5 倍',
        'WCAG 對行高沒有任何相關的要求',
        'WCAG 的 1.4.12（AA）要求使用者把行高調成 1.5 倍等設定時內容仍然完整；它沒有規定設計者預設要用哪個行高，本課的範圍是課程的設計限制',
      ],
      answer: 3,
      explanation: '1.4.12 文字間距檢查的是使用者自己調整時頁面會不會壞掉：行高改成 1.5 倍、段落後的間距 2 倍、字距 0.12 倍、字詞間距 0.16 倍時，內容不能被截掉或重疊。所以說 WCAG 對行高沒有相關要求並不對；但它也不規定設計者預設要用 1.5 倍，更沒有要求標題至少 1.5 倍。本課的範圍標成【本課規範】（B）。',
    },
    {
      id: 'ui06-q-color', prompt: '島嶼書店的書單把書名改成藍色來和簡介區分，字級與字重都和簡介一樣。下面哪一種改法最能讓層級不只靠顏色？',
      options: [
        '把藍色調得更鮮豔，讓顏色的差異更大',
        '書名改成大一級的字級並加粗；顏色可以和簡介相同，或只當作額外的提示',
        '把簡介改成很淡的淺灰色，讓書名相對突出',
        '在每個書名後面加上「（書名）」兩個字',
      ],
      answer: 1,
      explanation: '只靠顏色的層級在黑白列印、色覺差異、強光下的螢幕都可能消失，藍色的字還容易被當成連結。字級與字重在灰階裡仍然看得出來，所以先用它們建立層級，顏色再當額外的提示。更鮮豔的藍仍然只是顏色；把簡介調淡還是只靠明暗區分，淡到一定程度還會讀不清楚；加上文字說明讓畫面變得囉嗦，不是排版的解法。',
    },
  ],
  webCode: {
    modes: ['beginner'],
    examples: [ratio, leadingExample, measureExample, colorOnly],
    exercises: [exScale, exLeading, exMeasure, exPicks],
  },
};
