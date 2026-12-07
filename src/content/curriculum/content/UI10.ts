import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { designExample, designExercise } from '@/lib/webcode/controls';
import type { WebControl } from '@/lib/webcode/lesson';
import type { LessonContent } from '../schema';

/*
 * UI10 對比與可讀性：WCAG 對比 (UI-3). The ui-design island's only lesson whose main capability is case-analysis: the
 * contrast query of CA4 (src/lib/case/contrast-query.ts, which calls src/lib/contrast.ts and nothing else) on colour
 * tables of 島嶼書店 (the frontend island's fictional bookshop). Case exercises: two relative luminances and their ratio
 * (table), one ratio just below 4.5 (number), normal or large text and AAA, AA or 未達 AA (table of level blanks) and
 * the candidate that keeps the hue and reaches AA with the smallest HSL lightness change (choice, `fix`, `where` on the
 * hue column, the change a hidden CA7 column). Thresholds are standards (A: WCAG 1.4.3 AA, 1.4.6 AAA); "keep the hue,
 * change the least" is this lesson's rule for the fix (B), written from design guidance (C). The optional (†) part is a
 * web-code page (W15 contrast, W18 panel): one intermediate example (a type size control moves text across the 24px
 * large-text line) and one beginner exercise (a book list's colours fixed to AA, `every` over three rows, the link's
 * hue kept as this exercise's rule, B). Colours, books and prices are illustrative.
 *
 * Every number below was worked out with src/lib/contrast.ts (luminance, contrastRatio, isLargeText) in a probe:
 *   #1e5bb8: channels 30, 91, 184 → 0.117647, 0.356863, 0.721569 → linear 0.012983, 0.104616, 0.479320; weighted
 *            0.002760 + 0.074822 + 0.034607 = 0.112189; on white 1.05 ÷ 0.162189 = 6.473936 (either way round).
 *   channel 10: 0.039216 ≤ 0.04045 → ÷ 12.92 = 0.003035. No 0–255 value lies between 0.03928 and 0.04045 (10/255 =
 *            0.039216, 11/255 = 0.043137), so the older 0.03928 gives the same luminances for #rrggbb colours.
 *   #7a5208 L 0.101897 (0.041376 + 0.060346 + 0.000175; 0.1018 down, 0.1019 half up); #fff4d6 L 0.908164
 *            (0.212600 + 0.647014 + 0.048550; 0.9081 or 0.9082); ratio 0.958164 ÷ 0.151897 = 6.307988 (6.30 or 6.31).
 *            Not linearised: 0.333965 and 0.957540, 2.624037. Unweighted mean: 0.093807 and 0.859035, 6.321195.
 *            Without the 0.05: 8.912575.
 *   #e72623 (HSL about 1° 80% 52%): channels 231, 38, 35 → linear 0.799103, 0.019382, 0.016807; L 0.184965
 *            (0.169889 + 0.013862 + 0.001213); on white 4.468751 (4.46 or 4.47; 4.5 to one decimal); L rounded to 0.18
 *            first: 4.565217; without the 0.05: 5.406428. hsl(1 80% 51%) #e6211e: 4.564335.
 *   #777777 (the sections and quiz, not an exercise): L 0.184475; on white 4.478089; 0.18 first: 4.565217; without the
 *            0.05: 5.420789.
 *   #1e766f on white 5.417794 (24px: large, AAA); #25938a 3.737223 (18.66px bold: large, AA; 18px bold: normal, 未達 AA);
 *   #248f86 3.926522 (24px large: AA).
 *   Fix: the hint #db6057 (HSL 4° 65% 60%) 3.606521. A #d74c42 (L 55) 4.198438, B #d33c31 (51) 4.708024, C #ad2e25
 *            (41) 6.574088, D #5757db (hue 240°, L 60) 5.538822 → among the red ones, B (change 9).
 *   Page: #5b6472 on #ffffff 5.981749, on #e6f2f0 5.219419, on #f1f3f5 5.377566; #6b7480 4.735042 on white but
 *            4.131596 on #e6f2f0; #1c6e67 on #f1f3f5 5.431838; #3fb5a8 2.504074 on white, 2.251152 on #f1f3f5;
 *            #6cc4ba 2.050254; #9aa3ae 2.553477; #a0a8b3 on #f1f3f5 2.158402; #333333 on #f1f3f5 11.358498;
 *            #1d2b42 on white 14.223186. #0000ff: unweighted mean 2.739130, weighted 8.592471.
 * None of the asked ratios is within 0.005 of 3, 4.5 or 7, and each passes validate-contrast.ts's rounding rules.
 */

// ---- case-analysis: scenarios ---------------------------------------------------------------------------------------
const PAIRS_HEAD = ['用途', '文字色', '背景色', '字級（px）', '粗體'];
/** The bookshop's text colours, with the size and weight that decide normal or large text. */
const pairs: CaseScenario = {
  id: 'ui10-pairs', title: '島嶼書店的文字配色',
  description: '島嶼書店網站上幾段文字的顏色、背景、字級與是否粗體。顏色都是不透明的純色，寫成十六進位；色塊只是幫助辨認，數值以十六進位為準。頁面與顏色都是示意資料。',
  tables: [{
    id: 'combos', title: '文字與背景的組合', head: PAIRS_HEAD, numeric: ['字級（px）'], colors: ['文字色', '背景色'],
    rows: [
      ['書卡價格', '#1d2b42', '#ffffff', '16', '是'],
      ['書卡簡介', '#5b6472', '#ffffff', '14', '否'],
      ['免運提示', '#7a5208', '#fff4d6', '16', '否'],
      ['已售完標籤', '#e72623', '#ffffff', '14', '否'],
      ['書單標題', '#1e766f', '#ffffff', '24', '否'],
      ['粗體小標', '#25938a', '#ffffff', '18.66', '是'],
      ['粗體註記', '#25938a', '#ffffff', '18', '是'],
    ],
  }],
};

/** One colour on both sides of a pair, and the two ends of the range. */
const swap: CaseScenario = {
  id: 'ui10-swap', title: '對調前景與背景',
  description: '同一個品牌藍用在兩個地方：連結是藍字白底，「加入購物車」按鈕是白字藍底。表裡另外列出對比率的兩個極端：黑與白，以及文字和背景同色。',
  tables: [{
    id: 'swaps', title: '對調與極端', head: ['用途', '文字色', '背景色'], colors: ['文字色', '背景色'],
    rows: [
      ['連結', '#1e5bb8', '#ffffff'],
      ['加入購物車按鈕', '#ffffff', '#1e5bb8'],
      ['黑字白底', '#000000', '#ffffff'],
      ['白字黑底', '#ffffff', '#000000'],
      ['同色（看不見的字）', '#1e5bb8', '#1e5bb8'],
    ],
  }],
};

/** Four candidate fixes for a stock label that fails AA; the change from 60% is a hidden derived column (CA7). */
const fixes: CaseScenario = {
  id: 'ui10-fixes', title: '「缺貨」文字的修正候選',
  description: '書單用紅字標出「缺貨」。原本的紅色是 #db6057（HSL 色相 4°、彩度 65%、明度 60%），在白底上只有 3.60:1，16px 的一般文字沒有達到 AA。設計師提出四個候選：A、B、C 保留紅色的色相與彩度，只改明度；D 的明度和原本一樣是 60%，色相換成藍。字級都是 16px、不粗體，背景都是白色。',
  tables: [{
    id: 'candidates', title: '修正候選', head: ['候選', '文字色', '背景色', '字級（px）', '粗體', '色相', '明度（%）'],
    numeric: ['字級（px）', '明度（%）'], colors: ['文字色', '背景色'],
    rows: [
      ['A', '#d74c42', '#ffffff', '16', '否', '紅', '55'],
      ['B', '#d33c31', '#ffffff', '16', '否', '紅', '51'],
      ['C', '#ad2e25', '#ffffff', '16', '否', '紅', '41'],
      ['D', '#5757db', '#ffffff', '16', '否', '藍', '60'],
    ],
    derive: [
      { name: '明度差（%）', op: 'sub', a: { column: '明度（%）' }, b: { value: '60' }, decimals: 0 },
      { name: '明度改動（%）', op: 'abs', a: { column: '明度差（%）' }, decimals: 0 },
    ],
  }],
};

// ---- case-analysis: exercises ---------------------------------------------------------------------------------------
const pair = (use: string) => ({ query: 'contrast' as const, table: 'combos', text: '文字色', background: '背景色', where: [{ column: '用途', op: '==' as const, value: use }] });
const sized = { size: '字級（px）', bold: '粗體' };
const LEVELS = '（AAA、AA 或 未達 AA）';

const luminanceExercise: CaseExercise = {
  id: 'ui10-x-luminance', kind: 'table', scenario: 'ui10-pairs', title: '免運提示的相對亮度與對比率',
  statement: '結帳頁的「免運提示」用深褐字 #7a5208 配奶油色底 #fff4d6。依 WCAG 的公式，算出兩個顏色的相對亮度（四位小數）與它們的對比率（兩位小數）。',
  blanks: [
    { id: 'text', label: '文字色 #7a5208 的相對亮度（四位小數）', query: { ...pair('免運提示'), measure: 'luminance-text' } },
    { id: 'background', label: '背景色 #fff4d6 的相對亮度（四位小數）', query: { ...pair('免運提示'), measure: 'luminance-background' } },
    { id: 'ratio', label: '兩者的對比率（兩位小數）', query: { ...pair('免運提示'), measure: 'ratio' } },
  ],
  hints: [
    '每個色版先除以 255；0.04045 以下的除以 12.92，其他的算 ((c + 0.055) ÷ 1.055) 的 2.4 次方。文字色的藍色版只有 8，落在除以 12.92 的那一段。',
    '線性化之後加權相加：紅 0.2126、綠 0.7152、藍 0.0722。中間的值至少留六位小數，最後才捨入。',
    '對比率是較亮的相對亮度加 0.05，除以較暗的加 0.05。',
  ],
  explanation: '文字色 #7a5208：紅 122 → 0.478431 → 線性化 0.194618；綠 82 → 0.321569 → 0.084376；藍 8 → 0.031373，在 0.04045 以下，除以 12.92 得 0.002428。加權相加 0.041376 ＋ 0.060346 ＋ 0.000175 ＝ 0.101897，寫成四位小數是 0.1018（無條件捨去）或 0.1019（四捨五入）。背景色 #fff4d6：紅 255 → 1；綠 244 → 0.904661；藍 214 → 0.672443；加權相加 0.212600 ＋ 0.647014 ＋ 0.048550 ＝ 0.908164（0.9081 或 0.9082）。對比率 (0.908164 ＋ 0.05) ÷ (0.101897 ＋ 0.05) ＝ 0.958164 ÷ 0.151897 ＝ 6.307988，寫成 6.30 或 6.31。16px 的一般文字達到 WCAG 1.4.3 的 AA（4.5:1），還不到 1.4.6 的 AAA（7:1）。從設計看：兩個顏色的色相很接近（約 39° 與 44°，同一個暖黃褐色系），提示因此保留了「優惠」的溫暖語氣；讀得清楚，靠的幾乎全是一深一淺的明度差。',
  mistakes: [
    { answer: { text: '0.3340', background: '0.9575', ratio: '2.62' }, rule: 'value.wrong', why: '沒有線性化：直接拿 122 ÷ 255 這類數值加權，得到 0.3340 與 0.9575，對比只剩 2.62:1。色版的數值經過伽瑪編碼，要先換回線性的光量才能相加。' },
    { answer: { text: '0.0938', background: '0.8590', ratio: '6.32' }, rule: 'value.wrong', why: '把三個線性化的色版直接平均，沒有乘上權重：眼睛對綠光最敏感、對藍光最不敏感，三個色版不能一樣重。這一組的對比率碰巧接近，相對亮度卻都錯了；換成純藍 #0000ff 對白底，平均法得到 2.73:1，正確是 8.59:1。' },
    { answer: { text: '0.1019', background: '0.9082', ratio: '8.91' }, rule: 'value.wrong', why: '兩個相對亮度都對了，對比率卻直接拿 0.908164 ÷ 0.101897，少了兩邊各加的 0.05。' },
  ],
};

const ratioExercise: CaseExercise = {
  id: 'ui10-x-ratio', kind: 'number', scenario: 'ui10-pairs', title: '已售完標籤的對比率',
  statement: '書卡上的「已售完」標籤是 14px 的紅字 #e72623，放在白底上。它看起來很醒目。算出它的對比率（兩位小數），再想一想它是否達到一般文字的 AA。',
  blank: { id: 'value', label: '「已售完標籤」的對比率（兩位小數）', query: { ...pair('已售完標籤'), measure: 'ratio' } },
  hints: [
    '先算 #e72623 的相對亮度：每個色版除以 255、線性化，再乘上 0.2126、0.7152、0.0722 相加。白色的相對亮度是 1。',
    '對比率是 (較亮的 ＋ 0.05) ÷ (較暗的 ＋ 0.05)。相對亮度至少留六位小數，最後才把對比率捨入到兩位。',
  ],
  explanation: '#e72623：紅 231 → 0.905882 → 線性化 0.799103、綠 38 → 0.149020 → 0.019382、藍 35 → 0.137255 → 0.016807，加權相加 0.169889 ＋ 0.013862 ＋ 0.001213 ＝ 0.184965。白色是 1，所以對比率是 1.05 ÷ (0.184965 ＋ 0.05) ＝ 1.05 ÷ 0.234965 ＝ 4.468751，寫成 4.46（無條件捨去）或 4.47（四捨五入）。14px 的標籤是一般文字，WCAG 1.4.3 的 AA 要 4.5:1：差了 0.03，仍是未達 AA。紅字看起來醒目，是因為它的彩度高、色相和周圍的文字不同；可讀性看的卻是明暗的差。差一點點的配色，修正也只要一點點：保留色相與彩度，把 HSL 明度從約 52% 降到 51%（#e6211e），對比就是 4.56:1。',
  mistakes: [
    { answer: { value: '4.50' }, rule: 'value.wrong', why: '把 4.4688 四捨五入到一位小數得到 4.5，再寫成 4.50：看起來剛好達標，其實還差 0.03。門檻比較的是精確的對比率，捨入不能改變結論。' },
    { answer: { value: '5.41' }, rule: 'value.wrong', why: '直接拿 1 ÷ 0.184965，少了兩邊各加的 0.05，結果偏高，看起來還以為通過了。' },
    { answer: { value: '4.57' }, rule: 'value.wrong', why: '中途先把相對亮度捨入成 0.18，再算 1.05 ÷ 0.23 ≈ 4.57：兩位小數的誤差就把「未達 AA」變成「通過」。中間的值至少留六位小數。' },
  ],
};

const levelsExercise: CaseExercise = {
  id: 'ui10-x-levels', kind: 'table', scenario: 'ui10-pairs', title: '一般文字、大型文字與等級',
  statement: '「書單標題」「粗體小標」「粗體註記」三段文字都在白底上，字級與粗細各不相同。先判斷每一段是一般文字還是大型文字，再依精確的對比率寫出它達到的等級：AAA、AA 或 未達 AA。',
  blanks: [
    { id: 'heading', label: `「書單標題」（24px、不粗體）的等級${LEVELS}`, query: { ...pair('書單標題'), ...sized, measure: 'level' } },
    { id: 'subhead', label: `「粗體小標」（18.66px、粗體）的等級${LEVELS}`, query: { ...pair('粗體小標'), ...sized, measure: 'level' } },
    { id: 'note', label: `「粗體註記」（18px、粗體）的等級${LEVELS}`, query: { ...pair('粗體註記'), ...sized, measure: 'level' } },
  ],
  hints: [
    '大型文字是 24px 以上，或 18.66px（14pt）以上的粗體；其他都是一般文字。',
    '一般文字：AA 4.5:1、AAA 7:1；大型文字：AA 3:1、AAA 4.5:1。「粗體小標」與「粗體註記」顏色相同，對比率也相同。',
  ],
  explanation: '「書單標題」#1e766f 在白底上是 5.41（四捨五入 5.42）:1，24px 是大型文字：AA 要 3:1，AAA 要 4.5:1（WCAG 1.4.6），所以是 AAA；同一個顏色用在 16px 的內文就只有 AA。「粗體小標」與「粗體註記」都是 #25938a，3.73（或 3.74）:1。18.66px 的粗體是大型文字，3:1 就達到 AA；18px 的粗體還不到 14pt（約 18.66px），是一般文字，要 4.5:1，所以未達 AA。只差 0.66px，門檻就從 3:1 變成 4.5:1。從設計看：次要的小標常用 18px 粗體，以為「夠大了」；想用這個比較淺的青綠色，字級就要到 18.66px 以上，否則就把顏色調深，例如改用書單標題的 #1e766f（5.41:1，一般文字也有 AA）。',
  mistakes: [
    { answer: { heading: 'AA', subhead: '未達 AA', note: '未達 AA' }, rule: 'value.wrong', why: '三段都當成一般文字：24px 的書單標題與 18.66px 的粗體小標都是大型文字，門檻比一般文字低。' },
    { answer: { heading: 'AAA', subhead: 'AA', note: 'AA' }, rule: 'value.wrong', why: '把 18px 的粗體當成大型文字：粗體要 18.66px（14pt）以上才算，18px 的粗體註記仍要 4.5:1。' },
    { answer: { heading: 'AA', subhead: 'AA', note: '未達 AA' }, rule: 'value.wrong', why: '以為 AAA 一律要 7:1：大型文字的 AAA 門檻是 4.5:1（WCAG 1.4.6），5.41:1 的 24px 標題已經達到。' },
  ],
};

const fixExercise: CaseExercise = {
  id: 'ui10-x-fix', kind: 'choice', scenario: 'ui10-fixes', title: '保留色相、改動最小的合格修正',
  statement: '依本課的修正規則選出「缺貨」的新顏色：先保留原本的紅色色相（「色相」欄是「紅」），再從達到 AA 的候選中，選出明度改動最小的一個。明度改動是候選的明度與原本 60% 相差的百分點。',
  query: { query: 'contrast', table: 'candidates', text: '文字色', background: '背景色', where: [{ column: '色相', op: '==', value: '紅' }], measure: 'fix', ...sized, label: '候選', change: '明度改動（%）' },
  options: [
    { value: 'A', label: 'A #d74c42' },
    { value: 'B', label: 'B #d33c31' },
    { value: 'C', label: 'C #ad2e25' },
    { value: 'D', label: 'D #5757db' },
  ],
  hints: [
    '先看「色相」欄：本題要保留紅色，D 不列入比較。',
    '再算 A、B、C 在白底上的對比率，留下達到 AA（16px 一般文字，4.5:1）的候選。',
    '最後比較明度改動：60% 減去候選的明度，取絕對值。',
  ],
  explanation: '先篩選：D 把色相換成藍色，HSL 明度一樣是 60%，相對亮度卻低得多（UI08 說過，明度相同的顏色亮度不一定相同），所以有 5.53:1；但本題要保留紅色，D 不列入。三個紅色候選在白底上：A #d74c42 是 4.19:1，沒有達到一般文字的 4.5:1；B #d33c31 是 4.70:1，C #ad2e25 是 6.57:1，都達到 AA。B 的明度只改了 9 個百分點（60% → 51%），C 改了 19 個，所以答案是 B。為什麼保留色相、只改明度：紅色在書單上代表缺貨，換成藍色雖然讀得到，卻失去這個意義，也容易和藍色的連結混在一起；改動最小，讓「缺貨」維持原本的份量，不會比書名還搶眼。這兩點是設計指引（C）；本題把它寫成「保留色相、達標而改動最小」的規則，是本課為了讓修正可以檢查而訂的（B），不是 WCAG 的要求：WCAG 只要求至少 4.5:1，所以 C 也合格，團隊若想讓狀態文字更醒目，選 C 也合理。',
  mistakes: [
    { answer: { choice: '0' }, rule: 'choice.wrong', why: 'A 的明度只改了 5 個百分點，是紅色候選裡改動最小的，但 4.19:1 還不到一般文字的 4.5:1。要先篩選達到 AA 的候選，才比較改動。' },
    { answer: { choice: '3' }, rule: 'choice.wrong', why: 'D 的明度沒有改，對比也有 5.53:1，但它把紅色換成了藍色：「缺貨」失去了警示的顏色，也會和藍色的連結混淆。本題先保留色相，再找改動最小的。' },
    { answer: { choice: '2' }, rule: 'choice.wrong', why: 'C 達到 AA，但明度改了 19 個百分點，是 B 的兩倍多：深紅的「缺貨」變得比書名還重，打亂了書單的主次。' },
  ],
};

// ---- web-code (†): the page example and exercise ---------------------------------------------------------------------
/** A page of the bookshop: its own styles first, then style.css (the panel's CSS applies last). */
const page = (title: string, style: string, body: string) => `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <title>${title}｜島嶼書店</title>
  <style>
${style}
  </style>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>`;

const BASE = '    body { margin: 0; padding: 16px; font-family: sans-serif; color: #1d2b42; background: #ffffff; }';
const BOOK = '潮間帶觀察手記';
const color = (id: string, label: string, selector: string): WebControl => ({ id, label, target: { selector, property: 'color' }, input: 'color' });

const cardPage = page(BOOK, `${BASE}
    .card { max-width: 340px; padding: 16px; border: 1px solid #d5dbe3; }
    .title { margin: 0 0 8px; font-size: 24px; font-weight: 400; line-height: 1.3; color: #248f86; }
    .price { margin: 0 0 8px; font-size: 16px; font-weight: 700; color: #1d2b42; }
    .desc { margin: 0; font-size: 14px; line-height: 1.6; color: #5b6472; }`, `  <article class="card">
    <h2 class="title">${BOOK}</h2>
    <p class="price">NT$ 380</p>
    <p class="desc">跟著退潮走進礁岩，認識四十種常見的海岸生物。</p>
  </article>`);
const sizes = designExample({
  id: 'ui10-sizes', title: '同一個顏色，跨過大型文字的界線',
  description: '島嶼書店的書卡有三種文字：24px、一般字重的書名，16px 粗體的價格，14px 的簡介。這個範例是中階模式：旁邊產生的 CSS 裡，每一條宣告上面都註明它來自哪一個控制項。把「書名的字級」從 24 拉到 23，再看第一項檢查：顏色沒變，書名卻從大型文字變成一般文字，門檻從 3:1 變成 4.5:1。也可以把簡介的顏色調淺，看看在哪一個顏色開始不通過。',
  files: { html: cardPage },
  design: {
    mode: 'intermediate',
    controls: [
      { id: 'title-size', label: '書名的字級', target: { selector: '.title', property: 'font-size' }, input: 'length', unit: 'px', min: 16, max: 32, step: 1 },
      color('title-color', '書名的顏色', '.title'),
      color('price-color', '價格的顏色', '.price'),
      color('desc-color', '簡介的顏色', '.desc'),
    ],
    initial: { 'title-size': 24, 'title-color': '#248f86', 'price-color': '#1d2b42', 'desc-color': '#5b6472' },
  },
  observe: [
    { check: 'contrast', category: 'A', selector: '.title', label: '書名是 24px 的大型文字：#248f86 在白底上 3.92:1，達到 WCAG 1.4.3 的 AA（大型文字 3:1）' },
    { check: 'contrast', category: 'A', selector: '.price', level: 'AAA', label: '價格 #1d2b42 是 14.22:1，達到 WCAG 1.4.6 的 AAA（16px 粗體仍是一般文字，需要 7:1）' },
    { check: 'contrast', category: 'A', selector: '.desc', label: '簡介 #5b6472 是 5.98:1，達到 WCAG 1.4.3 的 AA（14px 一般文字，需要 4.5:1）' },
  ],
});

const listPage = page('本週新書', `${BASE}
    .list { max-width: 360px; border: 1px solid #d5dbe3; }
    .list-title { margin: 0; padding: 12px 16px; font-size: 24px; font-weight: 400; line-height: 1.3; color: #6cc4ba; }
    .books { margin: 0; padding: 0; list-style: none; }
    .book { padding: 8px 16px; border-top: 1px solid #e3e7ec; }
    .pick { background: #e6f2f0; }
    .name { margin: 0; font-size: 16px; font-weight: 700; line-height: 1.5; }
    .meta { margin: 2px 0 0; font-size: 14px; line-height: 1.5; color: #9aa3ae; }
    .foot { padding: 12px 16px; background: #f1f3f5; }
    .note { margin: 0 0 8px; font-size: 14px; line-height: 1.5; color: #a0a8b3; }
    .more { font-size: 16px; color: #3fb5a8; }`, `  <section class="list">
    <h2 class="list-title">本週新書</h2>
    <ul class="books">
      <li class="book"><p class="name">${BOOK}</p><p class="meta">林岸 著・島嶼出版・NT$ 380</p></li>
      <li class="book pick"><p class="name">海風與燈塔（店長推薦）</p><p class="meta">許潮 著・燈塔文化・NT$ 360</p></li>
      <li class="book"><p class="name">島嶼植物圖鑑</p><p class="meta">陳芸 著・島嶼出版・NT$ 450</p></li>
    </ul>
    <div class="foot">
      <p class="note">價格含稅；滿 NT$ 500 免運費。</p>
      <a class="more" href="#all">看全部新書</a>
    </div>
  </section>`);
const META_EVERY = '每一本書的作者、出版社與價格都達到 WCAG 1.4.3 的 AA（14px 一般文字，需要 4.5:1；店長推薦那一列的底色也算）';
const NOTE_AA = '頁尾灰底上的說明達到 WCAG 1.4.3 的 AA（14px 一般文字，需要 4.5:1）';
const MORE_AA = '「看全部新書」連結在頁尾的灰底上達到 WCAG 1.4.3 的 AA（16px 一般文字，需要 4.5:1）';
const MORE_HUE = '連結仍是島嶼書店的青綠色（本題的限制：色相 165°–185°、彩度 35% 以上）';
const TITLE_AA = '書單標題是 24px 的大型文字，達到 WCAG 1.4.3 的 AA（大型文字 3:1）';
const SOLVED = { 'meta-color': '#5b6472', 'note-color': '#5b6472', 'more-color': '#1c6e67', 'title-color': '#25938a' };
const exList = designExercise({
  id: 'ui10-x-list', title: '把本週新書的配色修到 AA',
  statement: '「本週新書」書單的文字都用了很淡的顏色：作者與出版社、頁尾的說明、「看全部新書」連結與書單標題，都讀不清楚。用四個顏色控制項把每一段文字修到 WCAG 1.4.3 的 AA。注意每段文字放在哪一種背景上：店長推薦那一列是淺青綠底，頁尾是淺灰底。連結要保留島嶼書店的青綠色。不需要寫 CSS。',
  hints: [
    '先找每段文字的背景：作者那一行有一列是淺青綠底 #e6f2f0，頁尾是淺灰底 #f1f3f5，都比白色深一點，同一個灰放上去對比會變低。',
    '書單標題 24px 是大型文字，3:1 就夠；作者、說明與連結都是一般文字，要 4.5:1。',
    '連結保留青綠色：色相不動，只把明度調低，例如 #1c6e67。',
  ],
  explanation: '參考解答：作者那一行與頁尾說明都用 #5b6472（白底 5.98:1、店長推薦的淺青綠底 5.21:1、頁尾灰底 5.37:1），連結 #1c6e67（灰底上 5.43:1），書單標題 #25938a（白底 3.73:1，24px 的大型文字達到 3:1）。設計的理由有三個。第一，次要的文字仍然比書名淡：書名 #1d2b42 是 14.22:1，作者與說明 5.98:1，主次還在，只是淡到讀得到為止。第二，同一個顏色要在它出現的每一種背景上都達標：#6b7480 在白底上有 4.73:1，到了店長推薦那一列只剩 4.13:1，所以檢查逐一量三列。第三，連結與標題保留青綠色、只調明度，書店的辨識度與「這是連結」的線索都留著；保留色相是本題的限制（B），四段文字達到 AA 是標準（A）。標題可以比內文淡，是因為大型文字的筆畫粗，WCAG 的門檻是 3:1；想要更穩妥，可以調到 4.5:1，連 1.4.6 的大型文字 AAA 也達到。其他顏色也會通過，例如作者用 #4e5765、連結用 #1d726b。',
  fixed: { html: listPage },
  design: {
    mode: 'beginner',
    controls: [
      color('meta-color', '作者與出版社的顏色', '.meta'),
      color('note-color', '頁尾說明的顏色', '.note'),
      color('more-color', '「看全部新書」連結的顏色', '.more'),
      color('title-color', '書單標題的顏色', '.list-title'),
    ],
    initial: { 'meta-color': '#9aa3ae', 'note-color': '#a0a8b3', 'more-color': '#3fb5a8', 'title-color': '#6cc4ba' },
  },
  solution: SOLVED,
  steps: [
    { check: 'contrast', category: 'A', selector: '.meta', every: true, label: META_EVERY },
    { check: 'contrast', category: 'A', selector: '.note', label: NOTE_AA },
    { check: 'contrast', category: 'A', selector: '.more', label: MORE_AA },
    { check: 'color', category: 'B', selector: '.more', hue: [165, 185], saturation: [35, 100], label: MORE_HUE },
    { check: 'contrast', category: 'A', selector: '.list-title', label: TITLE_AA },
  ],
  mistakes: [
    { state: { ...SOLVED, 'meta-color': '#6b7480' }, why: '#6b7480 在白底上有 4.73:1，看起來已經合格；但店長推薦那一列的淺青綠底比較深，同一個灰只剩 4.13:1。同一個文字色放在幾種背景上，就要每一種都量。', fails: META_EVERY },
    { state: { ...SOLVED, 'more-color': '#333333' }, why: '連結改成深灰 #333333，對比 11.35:1 很夠，卻失去了島嶼書店的青綠色：書單上的連結和其他頁面不一致。保留色相、只把明度調低，例如 #1c6e67（5.43:1），可讀與品牌就能兼顧。', fails: MORE_HUE },
    { state: { ...SOLVED, 'title-color': '#3fb5a8' }, why: '書單標題是大型文字，只要 3:1，但 #3fb5a8 在白底上只有 2.50:1，連大型文字的門檻也不到。大型文字的門檻比較低，不代表可以不量。', fails: TITLE_AA },
  ],
});

export const UI10: LessonContent = {
  lessonId: 'UI10',
  motivation: '島嶼書店的「已售完」紅字看起來很醒目，算出來的對比卻比一般文字需要的 4.5:1 差一點點；書單上 18px 的粗體小標，設計師以為夠大，其實還不算大型文字。眼睛的感覺和「讀不讀得到」常常不一樣，所以 WCAG 把它寫成可以計算的公式。這一課從相對亮度一步一步算出對比率，判斷一般文字與大型文字是否達到 AA 或 AAA，再在保留色相的候選中找出改動最小的合格修正，最後用控制項把一頁書單的配色修到 AA。',
  sections: [
    {
      id: 'ui10-luminance', title: '相對亮度：把顏色換成一個亮度數字',
      blocks: [
        { type: 'p', text: 'UI08 說過，HSL 的明度不是眼睛感受到的亮度：明度同樣是 50% 的黃與藍，一個接近白、一個接近黑。WCAG 用另一個數字描述亮度，稱為相對亮度（relative luminance）：0 是黑，1 是白。算法分三步，每個顏色的紅、綠、藍三個色版各算一次。' },
        { type: 'list', ordered: true, items: [
          '把 0–255 的色版值除以 255，得到 0 到 1 之間的數。',
          '線性化（linearization）：0.04045 以下的值除以 12.92；其他的值算 ((c + 0.055) ÷ 1.055) 的 2.4 次方。螢幕儲存的色版值經過伽瑪編碼（gamma encoding），讓數值的間隔更接近眼睛感受的間隔；要算光量，得先把它換回線性的值。',
          '加權相加：相對亮度 ＝ 0.2126 × 紅 ＋ 0.7152 × 綠 ＋ 0.0722 × 藍。眼睛對綠光最敏感、紅光其次、藍光最不敏感，所以綠色的權重最大。',
        ] },
        { type: 'p', text: '以島嶼書店的品牌藍 #1e5bb8 為例（中間的值都留六位小數）：' },
        { type: 'table', head: ['色版', '0–255', '÷ 255', '線性化', '權重', '加權後'], rows: [
          ['紅', '30', '0.117647', '0.012983', '0.2126', '0.002760'],
          ['綠', '91', '0.356863', '0.104616', '0.7152', '0.074822'],
          ['藍', '184', '0.721569', '0.479320', '0.0722', '0.034607'],
          ['相對亮度', '', '', '', '', '0.112189'],
        ] },
        { type: 'p', text: '很暗的色版落在另一段：色版值 10 除以 255 是 0.039216，在 0.04045 以下，所以直接除以 12.92，得到 0.003035。較早的文件把這個界線寫成 0.03928；對 0–255 的色版沒有差別，因為 10 ÷ 255 ＝ 0.039216 在兩個界線之下，11 ÷ 255 ＝ 0.043137 在兩個界線之上，結果完全相同。' },
        { type: 'callout', tone: 'note', title: '中間的值至少留六位小數', text: '相對亮度、線性化的色版這些中間值，至少留六位小數，只在最後把答案捨入。這一課的練習要求相對亮度寫到四位小數、對比率寫到兩位小數；兩種寫法都接受：無條件捨去（色彩實驗室與頁面檢查顯示的方式），或四捨五入（手算的習慣）。' },
        { type: 'p', text: '這一課的情境是島嶼書店網站上的幾組文字配色。表裡每一列有文字色、背景色、字級與是否粗體：前兩個決定對比率，後兩個決定它是一般文字還是大型文字。下面三節與個案練習都用這張表。' },
        { type: 'example', id: 'ui10-pairs' },
      ],
    },
    {
      id: 'ui10-ratio', title: '對比率：兩個相對亮度的比',
      blocks: [
        { type: 'p', text: '有了兩個顏色的相對亮度，對比率（contrast ratio）是：(L1 ＋ 0.05) ÷ (L2 ＋ 0.05)，L1 是較亮那個顏色的相對亮度，L2 是較暗的。品牌藍 #1e5bb8 配白色：(1 ＋ 0.05) ÷ (0.112189 ＋ 0.05) ＝ 1.05 ÷ 0.162189 ＝ 6.473936，寫成 6.47:1。' },
        { type: 'p', text: '兩邊各加的 0.05 代表螢幕上的環境光反射：現實裡沒有完全不發光的黑。它也讓純黑的分母不是 0，所以對比率有上限：黑與白是 (1 ＋ 0.05) ÷ (0 ＋ 0.05) ＝ 21:1，是最大值；兩個相同的顏色是 1:1，是最小值。公式永遠拿較亮的除以較暗的，所以哪一個顏色當文字、哪一個當背景，結果都一樣。' },
        { type: 'example', id: 'ui10-swap' },
        { type: 'p', text: '連結的藍字白底與按鈕的白字藍底，都是 6.47:1；黑字白底與白字黑底都是 21:1；同色的字是 1:1，完全看不見。對調前景與背景不會改變對比率，但會改變畫面的份量：實心的藍色按鈕比藍字連結重得多，這是 UI02 的視覺層級問題，不是對比率能回答的。' },
        { type: 'callout', tone: 'note', title: '四個常見的計算錯誤', text: '沒有線性化（直接拿 122 ÷ 255 加權）、沒有乘上權重（三個色版平均）、少了兩邊的 0.05（直接拿亮度相除），以及中途就把相對亮度捨入。前三個會算出完全不同的數字；最後一個最隱蔽，常常只差一點點，卻剛好跨過門檻。' },
      ],
    },
    {
      id: 'ui10-levels', title: 'WCAG AA／AAA 與大型文字',
      blocks: [
        { type: 'p', text: 'WCAG 用兩條準則規定文字的對比，各自分一般文字（normal text）與大型文字（large text）：' },
        { type: 'table', head: ['準則', '等級', '一般文字', '大型文字'], rows: [
          ['1.4.3 對比（最低）', 'AA', '4.5:1', '3:1'],
          ['1.4.6 對比（加強）', 'AAA', '7:1', '4.5:1'],
        ] },
        { type: 'p', text: '大型文字是 18pt（約 24px）以上，或 14pt（約 18.66px）以上的粗體。這個網站用 px 判斷：24px 以上，或粗體而且 18.66px 以上，就是大型文字。所以 23.9px 的一般字重、18px 的粗體都還是一般文字。大型文字的筆畫比較粗、比較容易辨認，所以門檻比較低；注意大型文字的 AAA 門檻 4.5:1，正好等於一般文字的 AA。判斷等級的順序是：先決定一般或大型，再拿精確的對比率和那一列的門檻比。' },
        { type: 'callout', tone: 'warning', title: '4.478 不是 4.5', text: '常見的提示灰 #777777 在白底上是 4.478089:1。四捨五入到一位小數是 4.5，看起來剛好達標，其實 16px 的一般文字差了 0.02，未達 AA。門檻一律比較精確的對比率；這個網站顯示對比率時無條件捨去（寫成 4.47），所以未通過的配色永遠不會顯示成 4.50。中途捨入一樣危險：把它的相對亮度 0.184475 先捨入成 0.18，算出 1.05 ÷ 0.23 ≈ 4.57，「未達 AA」就被算成「通過」。' },
        { type: 'p', text: '頁面上的檢查用的是同一份公式。下面的書卡把字級與顏色接到控制項上，三項檢查分別量書名、價格與簡介。' },
        { type: 'example', id: 'ui10-sizes' },
        { type: 'p', text: '書名的 3.92:1 在 24px 時達到 AA，字級拉到 23px 就不夠了：顏色沒變，改變的是它屬於哪一種文字。價格 14.22:1 連 1.4.6 的 AAA（7:1）也達到。AA 是常見的基準；AAA 更嚴格，常用在需要長時間閱讀的文字，但 WCAG 本身也提醒，不是每一種內容都能全面做到 AAA。' },
      ],
    },
    {
      id: 'ui10-fix', title: '修正配色：保留色相，只調明度',
      blocks: [
        { type: 'p', text: '一組配色沒有達到門檻時，有好幾種改法：把文字調深、把背景調淺、換一個色相、把字放大成大型文字。每一種都能讓數字過關，代價卻不同。換色相會改變顏色的意義：紅色的「缺貨」換成藍色，讀得到，卻不再像警示。把字放大會改變版面與主次：註記放大到 24px，就和標題一樣重。把文字調到純黑最保險，但次要的文字也會和書名一樣重。' },
        { type: 'p', text: '所以常見的做法是：保留色相與彩度，只調整明度，而且只調到剛好達標再多一點。色相保住了品牌與狀態的意義，最小的明度改動保住了原本的主次。這是設計指引（C），不是唯一正確的做法：有時團隊本來就想讓某段文字更醒目，多改一些也合理。' },
        { type: 'p', text: '為了讓修正可以檢查，本課把它寫成一條規則（B）：在保留色相的候選中，先算出每個候選的對比率，篩掉沒有達到 AA 的，再選明度改動最小的。這是本課為練習訂的規則；WCAG 只要求對比至少達到門檻，沒有規定要怎麼改。下面的情境是書單上「缺貨」紅字的四個候選。' },
        { type: 'example', id: 'ui10-fixes' },
        { type: 'p', text: '候選表的「明度（%）」是 HSL 的明度。D 的明度和原本一樣，色相卻換成藍色；UI08 說過，明度相同的顏色，相對亮度可能差很多，所以只換色相，對比率也可能大幅改變。這正是需要先決定「保留色相」的原因：只看數字，最省事的改法可能剛好是換掉顏色的意義。個案練習的最後一題請你依這條規則選出修正色。' },
        { type: 'callout', tone: 'tip', title: '調色的手感', text: '計算告訴你一組顏色是否達標，調色的手感要靠多試。互動實驗島的「色彩與無障礙實驗室」可以自由挑兩個顏色，即時看到對比率與 AA／AAA 的結果；它的對比率也是無條件捨去顯示。' },
      ],
    },
    {
      id: 'ui10-limits', title: '這些計算涵蓋不到的地方',
      blocks: [
        { type: 'p', text: '這一課的計算只處理一件事：兩個不透明的純色，一個當文字、一個當背景，依 WCAG 1.4.3 與 1.4.6 判斷文字的對比。下面這些情況不在計算之內，要另外處理：' },
        { type: 'list', items: [
          '非文字對比（non-text contrast，WCAG 1.4.11）：輸入框的邊框、圖示、焦點框與相鄰顏色至少 3:1。這一課的個案練習不算它；頁面的檢查另有量邊框與焦點框的項目，UI09 與 UI12 用它們檢查輸入框的邊框與鍵盤焦點。',
          '半透明（transparency）：半透明的文字或底色，實際看到的是它和背後顏色混合出來的顏色。要先決定疊出來的純色，再拿那個顏色計算。',
          '漸層（gradient）：每個位置的背景都不同，要找出文字底下對比最低的地方。',
          '文字疊在圖片上：每個像素都可能不同，計算無法判定。常見的做法是在文字後面加一塊純色或半透明的底，再量那塊底（先決定疊出來的顏色）。',
          '字型本身：很細的字型、很小的字，就算對比達標也可能難讀；這一課只區分是否粗體。',
        ] },
        { type: 'callout', tone: 'warning', title: '一組配色通過，不代表整頁無障礙', text: '算出一組文字配色達到 AA，只說明這一組文字在這兩個顏色上的對比夠。同一頁還有其他文字、其他背景、滑過與焦點的狀態，也還有不只靠顏色傳達資訊（WCAG 1.4.1）、非文字對比（1.4.11）、鍵盤操作、替代文字等許多準則。這一課的計算全部通過，不代表頁面符合 WCAG；不要用一組配色的結果替整頁背書。' },
        { type: 'p', text: '同樣的，計算告訴你的是「可以讀」的下限，不是「好讀」的保證：段落的行高、行長、字距，還有使用者的螢幕、光線與視力，都會影響實際的閱讀。對比是可以量的那一部分，所以先把它做對。' },
      ],
    },
    {
      id: 'ui10-workflow', title: '檢查配色的步驟與檢查的分類',
      blocks: [
        { type: 'p', text: '把這一課串起來，檢查並修正一頁的文字配色可以照這個順序：' },
        { type: 'list', ordered: true, items: [
          '列出每一段文字和它底下的背景；同一個文字色出現在幾種背景上（例如白底、推薦列的淺色底、頁尾的灰底），就列幾組。',
          '依字級與粗細判斷一般文字或大型文字。',
          '算出相對亮度與對比率，中間的值留六位小數。',
          '用精確的對比率和門檻比：至少 1.4.3 的 AA，需要時看 1.4.6 的 AAA。',
          '不合格的配色，保留色相，只調明度，調到剛好達標再多一點；調完再量一次它出現的每一種背景。',
          '非文字對比、半透明、漸層與圖片上的文字另外處理。',
        ] },
        { type: 'p', text: '設計練習把這個流程用在一頁書單上：用控制項修正四段文字的顏色，不需要寫 CSS；旁邊產生的 CSS 只是讓你看到設定最後變成哪些值，可以收合。每一項檢查前面標了分類：' },
        { type: 'table', head: ['分類', '意思', '這一課的例子'], rows: [
          ['A 標準', 'WCAG 的可量測要求，沒有達到就是有人讀不到', '一般文字 4.5:1、大型文字 3:1（1.4.3 的 AA）；一般文字 7:1、大型文字 4.5:1（1.4.6 的 AAA）；相對亮度與對比率的公式'],
          ['B 本課規範', '本課或本題為練習設定的限制，換一個團隊可能有不同的設定', '修正候選要保留色相、選達標而改動最小的；書單的連結保留青綠色'],
          ['C 設計指引', '常見的經驗法則，用來提醒，不代表唯一正確的設計', '保留色相以保留意義，次要的文字修正後仍然比主要的淡'],
        ] },
        { type: 'p', text: 'A 的檢查沒有通過，就是有人讀不到，不能用品牌或風格當理由；B 的檢查沒有通過，表示和這一課的約定不同。調整配色時兩者常常一起出現：品牌色要保留（B），文字要讀得到（A），而好的修正同時滿足兩者。' },
        { type: 'callout', tone: 'tip', title: '動手試：量你常用的畫面', text: '找一個你常用的網站，挑三段看起來最淡的文字（說明、註記、停用的按鈕以外的灰字），用瀏覽器的開發者工具查出文字色與背景色，自己算一次對比率，再和色彩實驗室的結果比對。注意它們是一般文字還是大型文字。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ui10-q-swap', prompt: '島嶼書店的連結是品牌藍字 #1e5bb8 配白底，「加入購物車」按鈕是白字配 #1e5bb8 底。兩者的對比率是？',
      options: [
        '連結比較高，因為深色的字在淺色的底上比較好讀',
        '按鈕比較高，因為白字比較亮',
        '一樣，都是 6.47:1：公式永遠拿較亮的相對亮度除以較暗的，和哪一個當文字無關',
        '要先知道字級才能算對比率',
      ],
      answer: 2,
      explanation: '對比率是 (L1 ＋ 0.05) ÷ (L2 ＋ 0.05)，L1 一律是較亮的那一個，所以對調前景與背景，結果不變：白色 1、品牌藍 0.112189，1.05 ÷ 0.162189 ＝ 6.47:1。字級不影響對比率，只影響要和哪一個門檻比較。對調會改變的是畫面的份量：實心的按鈕比連結重。',
    },
    {
      id: 'ui10-q-rounding', prompt: '提示文字的灰 #777777 的相對亮度是 0.184475，配白底。下面哪一種做法，最可能把「未達 AA」誤判成「通過」？',
      options: [
        '中途先把相對亮度捨入成兩位小數 0.18，再算對比率',
        '中間的值保留六位小數，最後才把對比率捨入到兩位',
        '紅、綠、藍三個色版都先線性化再加權',
        '把文字色和背景色對調之後再算',
      ],
      answer: 0,
      explanation: '用 0.18 算，1.05 ÷ 0.23 ≈ 4.57，看起來超過 4.5；精確的值是 1.05 ÷ 0.234475 ＝ 4.4781，差了 0.02，一般文字未達 AA。中間的值至少留六位小數、最後才捨入，就不會這樣。線性化是正確的步驟；對調前景與背景不會改變對比率。',
    },
    {
      id: 'ui10-q-large', prompt: '依 WCAG 對大型文字的定義，下面哪一段文字是大型文字（large text）？',
      options: [
        '18px、粗體的小標',
        '20px、一般字重的標題',
        '23px、一般字重的標題',
        '19px、粗體的小標',
      ],
      answer: 3,
      explanation: '大型文字是 24px（18pt）以上，或 18.66px（14pt）以上的粗體。19px 的粗體超過 18.66px，是大型文字；18px 的粗體還差 0.66px，20px 與 23px 的一般字重都還不到 24px，三者都是一般文字，AA 要 4.5:1。設計時，把小標訂在 18px 粗體，常常就是差在這一點點。',
    },
    {
      id: 'ui10-q-fix', prompt: '書單上「缺貨」的紅字 #db6057 在白底上只有 3.60:1。下面哪一個修正最符合本課的做法？',
      options: [
        '改成同樣 HSL 明度的藍色：藍色的相對亮度低，對比就達到 AA 了',
        '保留紅色的色相與彩度，把明度降到剛好達到 AA 再多一點：紅色仍代表缺貨，書單的主次也幾乎不變',
        '直接改成純黑 #000000，對比最高最保險',
        '把「缺貨」放大到 24px，大型文字只要 3:1',
      ],
      answer: 1,
      explanation: '保留色相、只調明度，紅色的警示意義留著，最小的改動也讓「缺貨」維持原本的份量（設計指引 C；本課把它寫成練習的規則 B）。換成藍色雖然達標，卻失去意義，也容易和連結混淆；純黑讓狀態文字和書名一樣重，也少了顏色的線索；放大到 24px 會打亂版面與主次。這些改法都能通過 WCAG，差別在設計的代價。',
    },
    {
      id: 'ui10-q-display', prompt: '你手算 #777777 配白底得到 4.4781，四捨五入到一位小數是 4.5；色彩實驗室顯示 4.47:1。這段文字是 14px 的一般字重，它達到 AA 嗎？',
      options: [
        '沒有：門檻比較的是精確的對比率，4.4781 小於 4.5；網站的顯示無條件捨去，所以未通過的配色不會顯示成 4.50',
        '有：四捨五入到一位小數就是 4.5',
        '有：只要和門檻相差不到 0.05，就算通過',
        '要看螢幕的亮度設定才能決定',
      ],
      answer: 0,
      explanation: 'WCAG 的門檻是「至少 4.5:1」，比較的是精確的對比率，沒有「四捨五入後達標」的寬限。這個網站顯示對比率時一律無條件捨去，4.4781 顯示成 4.47，所以畫面上看到 4.50 的配色一定真的達到 4.5。螢幕亮度會影響實際的觀看，但不改變公式算出的等級。',
    },
    {
      id: 'ui10-q-flare', prompt: '對比率的公式為什麼要在兩個相對亮度各加 0.05？',
      options: [
        '為了讓結果剛好落在 0 到 1 之間',
        '因為綠色的權重最大，要補償紅色與藍色',
        '它代表螢幕上的環境光反射，現實裡沒有完全不發光的黑；也讓純黑的分母不是 0，所以最大值是 21:1',
        '為了讓深色主題的對比比較高',
      ],
      answer: 2,
      explanation: '加上 0.05 是把觀看時的環境光算進去：即使是純黑的畫面，也會反射一點光。它也讓分母不會是 0：黑與白是 (1 ＋ 0.05) ÷ (0 ＋ 0.05) ＝ 21，所以對比率的範圍是 1:1 到 21:1。如果漏了 0.05，提示的灰 #777777 會算成 1 ÷ 0.184475 ≈ 5.42:1，被誤判成通過。',
    },
    {
      id: 'ui10-q-limits', prompt: '註冊表單的提示文字用了半透明的灰色，放在漸層的背景上。要判斷它是否達到 AA，下面哪一個說法正確？',
      options: [
        '直接拿半透明顏色裡的紅、綠、藍三個數字計算就好',
        '漸層取最亮的那一端算一次就夠',
        '半透明的文字一律視為大型文字，只要 3:1',
        '先決定實際疊出來的顏色：半透明要和背後的顏色混合，漸層的每個位置都不同，要找出文字底下對比最低的地方；本課的計算只量兩個不透明的純色',
      ],
      answer: 3,
      explanation: '半透明的文字看起來是它和背景混合後的顏色，直接用它自己的數字會算錯；漸層上每個位置的背景都不同，要看最差的位置，不是最好的。是否為大型文字只看字級與粗細，和透明度無關。本課的計算與色彩實驗室都只量不透明的純色；遇到這些情況，要先決定疊出來的純色，或在文字後面加一塊純色的底。',
    },
    {
      id: 'ui10-q-page', prompt: '設計師把結帳頁上每一組文字與背景都算過，全部達到 AA。可以說這一頁符合 WCAG 了嗎？',
      options: [
        '可以：對比是 WCAG 唯一和視覺有關的要求',
        '不可以：文字對比只是其中幾條準則，還有輸入框邊框與圖示的非文字對比（1.4.11）、不只靠顏色傳達資訊（1.4.1）、鍵盤操作、替代文字等要另外檢查',
        '可以，只要每一組也都達到 AAA',
        '不可以，因為 AA 只適用於大型文字',
      ],
      answer: 1,
      explanation: '一組或幾組文字配色達標，只說明那些文字的對比夠。WCAG 還有非文字對比、色彩的使用、鍵盤操作、焦點、替代文字、表單標籤等許多準則，滑過與焦點的狀態也要另外量。即使全部達到 AAA，也只是對比這一部分；AA 同時適用一般文字（4.5:1）與大型文字（3:1）。',
    },
  ],
  webCode: {
    modes: ['beginner', 'intermediate'],
    examples: [sizes],
    exercises: [exList],
  },
  cases: { scenarios: [pairs, swap, fixes], exercises: [luminanceExercise, ratioExercise, levelsExercise, fixExercise] },
};
