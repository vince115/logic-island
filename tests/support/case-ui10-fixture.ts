import type { LessonContent, LessonMeta } from '@/content/curriculum/schema';
import planning from '@/content/world/planning-data.json';
import type { CaseExercise, CaseLessonContent, CaseScenario } from '@/lib/case/types';

/*
 * UI-3 (CA4): contrast data worked out by hand (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, "CA4 對比查詢") and a
 * synthetic UI10-shaped lesson (對比與可讀性, case-analysis) that uses every part of CA4: colour tables with swatches, the
 * contrast query's ratio, luminance-text, luminance-background, level and fix measures, as number, table, field and
 * choice exercises. It passes validateContent and the publish gate; no lesson file uses it, it is never in the
 * curriculum, and UI_SHAPES has no UI10 row (the UI10 writer adds it): the metadata is written from the blueprint here.
 *
 * Relative luminance (WCAG 2.x, sRGB with the 0.04045 threshold): channel c → c/255, linear = c/12.92 at or below
 * 0.04045, else ((c + 0.055)/1.055)^2.4; L = 0.2126 R + 0.7152 G + 0.0722 B. Ratio = (L1 + 0.05)/(L2 + 0.05), L1 the
 * lighter. White: L = 1 exactly, so a grey on white is 1.05 ÷ (L + 0.05).
 *   #777777: 119/255 = 0.466667 → (0.521667/1.055)^2.4 = 0.494471^2.4 = 0.184475 (0.1844 down, 0.1845 half up);
 *            1.05 ÷ 0.234475 = 4.478089 (4.47 down, 4.48 half up): just below 4.5, so normal text fails AA.
 *   #767676: L 0.181164; 1.05 ÷ 0.231164 = 4.542225 (4.54 both ways): normal AA, not AAA (7); large AAA (4.5).
 *   #949494: L 0.296138; 1.05 ÷ 0.346138 = 3.033470: large text (24 px, or bold at 18.66 px) AA; 18 px bold is not large.
 *   #e4ecf9 on #172131 (the site's dark theme text on its panel): L 0.833244 and 0.014916; 0.883244 ÷ 0.064916 = 13.605911: AAA.
 *   Candidates for the hint #9e9e9e (HSL lightness 158/255 = 62%, 1.05 ÷ 0.391914 = 2.679156, shown 2.67): A #8a8a8a
 *   (54%, 3.452220), B #808080 (50%, 3.949440), C #767676 (46%, 4.542225), D #555555 (33%, 7.455178). The change from 62%
 *   is 8, 12, 16, 29: A and B change least but fail AA (4.5), so C is the fix; D also passes, with a larger change.
 *   The site's tokens (themes, shown, not asked): #1d2b42 on #ffffff 14.223186, on #f8faff 13.620079; #e4ecf9 on #172131
 *   13.605911, on #101722 15.128077.
 * No ratio here is within 0.005 of 3, 4.5 or 7, and every one worked out from luminances rounded to four decimals
 * (down or half up) gives the same accepted answers (validate-contrast.ts).
 */

/** The colour pairs of an interface, with the text size and weight that decide normal or large text. */
export const pairs = (): CaseScenario => ({
  id: 'pairs', title: '島嶼書店介面的配色', description: '書店網站各處文字的顏色、背景、字級與是否粗體；最後一列是深色主題的內文。',
  tables: [{ id: 'combos', title: '文字與背景的組合', head: ['用途', '文字色', '背景色', '字級（px）', '粗體'], numeric: ['字級（px）'], colors: ['文字色', '背景色'],
    rows: [['內文', '#767676', '#ffffff', '16', '否'], ['提示', '#777777', '#ffffff', '16', '否'], ['大標題', '#949494', '#ffffff', '24', '否'],
      ['粗體小標', '#949494', '#ffffff', '18.66', '是'], ['粗體註記', '#949494', '#ffffff', '18', '是'], ['大型提示', '#767676', '#ffffff', '24', '否'],
      ['深色主題內文', '#e4ecf9', '#172131', '16', '否']] }],
});
/** The site's own text tokens on its panel and page backgrounds, in both themes (src/app/globals.css). */
export const themes = (): CaseScenario => ({
  id: 'themes', title: '網站主題的文字色', description: '淺色與深色主題各自的文字色，放在面板與頁面背景上；兩者都遠高於 AAA 的 7:1。',
  tables: [{ id: 'tokens', title: '主題色票', head: ['主題', '位置', '文字色', '背景色'], colors: ['文字色', '背景色'],
    rows: [['淺色', '面板', '#1d2b42', '#ffffff'], ['淺色', '頁面', '#1d2b42', '#f8faff'], ['深色', '面板', '#e4ecf9', '#172131'], ['深色', '頁面', '#e4ecf9', '#101722']] }],
});
/** Four candidate fixes for a hint that fails AA, with each one's HSL lightness; the change from 62% is hidden (CA7). */
export const fixes = (): CaseScenario => ({
  id: 'fixes', title: '提示文字的修正候選', description: '原本的提示文字 #9e9e9e（HSL 明度 62%）在白色背景上只有 2.67:1。設計師提出四個同色相、只改明度的候選，字級都是 16px、不粗體。',
  tables: [{ id: 'candidates', title: '修正候選', head: ['候選', '文字色', '背景色', '字級（px）', '粗體', '明度（%）'], numeric: ['字級（px）', '明度（%）'], colors: ['文字色', '背景色'],
    rows: [['A', '#8a8a8a', '#ffffff', '16', '否', '54'], ['B', '#808080', '#ffffff', '16', '否', '50'], ['C', '#767676', '#ffffff', '16', '否', '46'], ['D', '#555555', '#ffffff', '16', '否', '33']],
    derive: [
      { name: '明度差（%）', op: 'sub', a: { column: '明度（%）' }, b: { value: '62' }, decimals: 0 },
      { name: '明度改動（%）', op: 'abs', a: { column: '明度差（%）' }, decimals: 0 },
    ] }],
});

const pair = (use: string) => ({ query: 'contrast' as const, table: 'combos', text: '文字色', background: '背景色', where: [{ column: '用途', op: '==' as const, value: use }] });
const sized = { size: '字級（px）', bold: '粗體' };
const common = (id: string, title: string, scenario: string) => ({ id, title, scenario, statement: `${title}：依情境的資料與 WCAG 的公式作答。`,
  hints: ['相對亮度先把每個色版線性化（0.04045 以下除以 12.92），中間的值至少留六位小數。', '對比率是較亮的相對亮度加 0.05，除以較暗的加 0.05。'],
  explanation: '答案由情境的顏色與 WCAG 2.x 的公式算出；是否達標以精確的對比率判斷。' });

export const ui10Exercises = (): CaseExercise[] => [
  { ...common('c-ratio', '提示文字的對比率', 'pairs'), kind: 'number',
    blank: { id: 'value', label: '「提示」的對比率（兩位小數）', query: { ...pair('提示'), measure: 'ratio' } },
    mistakes: [
      { answer: { value: '4.50' }, rule: 'value.wrong', why: '4.478 不論怎麼捨入都不是 4.50；把它當成剛好達標是常見的誤會。' },
      { answer: { value: '5.42' }, rule: 'value.wrong', why: '直接拿相對亮度相除（1 ÷ 0.1845），少了兩邊各加的 0.05。' },
    ] },
  { ...common('c-luminance', '提示文字的相對亮度與對比率', 'pairs'), kind: 'table', blanks: [
      { id: 'text', label: '文字色 #777777 的相對亮度（四位小數）', query: { ...pair('提示'), measure: 'luminance-text' } },
      { id: 'background', label: '背景色 #ffffff 的相對亮度（四位小數）', query: { ...pair('提示'), measure: 'luminance-background' } },
      { id: 'ratio', label: '兩者的對比率（兩位小數）', query: { ...pair('提示'), measure: 'ratio' } },
    ],
    mistakes: [{ answer: { text: '0.4667', background: '1.0000', ratio: '4.48' }, rule: 'value.wrong', why: '119 ÷ 255 ＝ 0.4667 還沒有線性化。' }] },
  { ...common('c-level', '粗體小標的等級', 'pairs'), kind: 'choice',
    query: { ...pair('粗體小標'), ...sized, measure: 'level' },
    options: [{ value: 'AAA', label: 'AAA' }, { value: 'AA', label: 'AA' }, { value: '未達 AA', label: '未達 AA' }],
    mistakes: [{ answer: { choice: '2' }, rule: 'choice.wrong', why: '18.66px 的粗體是大型文字，AA 的門檻是 3:1，不是 4.5:1。' }] },
  { ...common('c-large', '大型提示的等級', 'pairs'), kind: 'field',
    blank: { id: 'value', label: '「大型提示」達到的等級（AAA、AA 或 未達 AA）', query: { ...pair('大型提示'), ...sized, measure: 'level' } },
    mistakes: [{ answer: { value: 'AA' }, rule: 'value.wrong', why: '24px 是大型文字，AAA 的門檻是 4.5:1，4.54 已經達到。' }] },
  { ...common('c-fix', '改動最小的合格修正', 'fixes'), kind: 'choice',
    query: { query: 'contrast', table: 'candidates', text: '文字色', background: '背景色', measure: 'fix', ...sized, label: '候選', change: '明度改動（%）' },
    options: [{ value: 'A', label: 'A #8a8a8a' }, { value: 'B', label: 'B #808080' }, { value: 'C', label: 'C #767676' }, { value: 'D', label: 'D #555555' }],
    mistakes: [
      { answer: { choice: '0' }, rule: 'choice.wrong', why: 'A 的明度改動最小，但對比只有 3.45:1，沒有達到 AA。' },
      { answer: { choice: '3' }, rule: 'choice.wrong', why: 'D 達到 AAA，但明度改了 29 個百分點，比需要的多。' },
    ] },
];

export const ui10Content = (): CaseLessonContent => ({ scenarios: [pairs(), fixes(), themes()], exercises: ui10Exercises() });
const show = (id: string) => ({ type: 'example' as const, id });

/** A synthetic UI10 (對比與可讀性) lesson with every CA4 part; passes validateContent and the publish gate. */
export const ui10Lesson = (): LessonContent => ({
  lessonId: 'UI10', motivation: '同一個灰色，在白底上可能剛好讀得到，也可能差一點點就不合格；用 WCAG 的公式算出對比率，才能確定每段文字都讀得清楚。',
  sections: [
    { id: 'luminance', title: '相對亮度與對比率', blocks: [
      { type: 'p', text: 'WCAG 2.x 的相對亮度把每個色版線性化後加權相加：紅 0.2126、綠 0.7152、藍 0.0722。對比率是較亮的相對亮度加 0.05，除以較暗的加 0.05，從 1:1 到 21:1；哪個顏色是文字都一樣。' },
      show('pairs') ] },
    { id: 'levels', title: 'AA、AAA 與大型文字', blocks: [
      { type: 'p', text: '一般文字 AA 要 4.5:1、AAA 要 7:1；大型文字（24px 以上，或 18.66px 以上的粗體）AA 要 3:1、AAA 要 4.5:1。比較用精確的對比率：4.478 顯示成 4.47，未達 4.5。修正時優先選達標而改動最小的顏色。' },
      show('fixes') ] },
    { id: 'theme-tokens', title: '主題與色票', blocks: [
      { type: 'p', text: '淺色與深色主題要分別檢查：同一個文字色換到另一個背景，對比率就不同。色票表的每一格都是不透明的 #rrggbb；半透明、漸層或圖片背景要先決定實際疊出的顏色，才能這樣計算。' },
      show('themes') ] },
  ],
  examples: [],
  quiz: [
    { id: 'q1', prompt: '一般文字達到 WCAG AA 需要多少對比率？', options: ['4.5:1', '3:1', '7:1'], answer: 0, explanation: 'WCAG 1.4.3：一般文字至少 4.5:1，大型文字至少 3:1；7:1 是一般文字的 AAA。' },
    { id: 'q2', prompt: '18.66px 的粗體字算哪一種文字？', options: ['大型文字', '一般文字', '看字型而定'], answer: 0, explanation: '大型文字是 24px 以上，或 18.66px（14pt）以上的粗體，所以它的 AA 門檻是 3:1。' },
    { id: 'q3', prompt: '對比率 4.497 的一般文字達到 AA 嗎？', options: ['沒有，比較用精確值', '有，四捨五入是 4.50', '看顯示的位數'], answer: 0, explanation: '門檻比較用精確的對比率：4.497 小於 4.5，四捨五入寫成 4.50 也不會變成達標。' },
    { id: 'q4', prompt: '白色的相對亮度是多少？', options: ['1', '0', '0.5'], answer: 0, explanation: '白色三個色版都是 255，線性化後都是 1，加權相加 0.2126 ＋ 0.7152 ＋ 0.0722 ＝ 1。' },
  ],
  exercises: [],
  cases: ui10Content(),
});

/** UI10's metadata from the blueprint (no UI_SHAPES row: the UI10 writer adds it), on case-analysis as §2.1 maps it. */
export function ui10Meta(): LessonMeta {
  const b = planning.plannedLessons.find(l => l.lessonId === 'UI10')!;
  return { lessonId: 'UI10', islandId: 'ui-design', slug: b.slug, title: b.title, summary: '以示意的配色計算相對亮度、對比率與 WCAG 等級，找出改動最小的合格修正（測試用大綱）。',
    learningObjectives: b.learningObjectives, difficulty: b.difficulty as LessonMeta['difficulty'], estimatedMinutes: 50, prerequisites: b.prerequisites as LessonMeta['prerequisites'],
    concepts: b.concepts, apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0',
    capabilities: ['case-analysis'], activity: 'case-analysis' };
}
