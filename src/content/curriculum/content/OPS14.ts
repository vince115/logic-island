import type { LessonContent } from '../schema';
import { cdfGap, psiParts, psiThousandths, type DriftFeature } from '@/lib/devops/drift';
import { evaluateDrift, percentText, psiText, QUALITY } from '@/lib/devops/drift-check';
import type { DriftExplorer } from '@/lib/devops/types';

/*
 * OPS-11 batch 150 (docs/curriculum/OPS5_ENGINES.md §7): OPS14, drift and quality, on D9. The parcel company of OPS13, sixteen weeks.
 * The counts and grades are authored (示意資料): drawn once around the shares in the comments with a fixed seed, then kept as they
 * are. Every distance, share and week in the text is computed from them; tests/ops14-numbers.test.ts compares the sentences with the
 * engine. What happened is kept apart: the questions change (weeks 4–5), the right answer changes (8–9), the answers change (13–14).
 */
const topic: DriftFeature = { id: 'topic', label: '問題的主題', ordered: false, bins: ['查進度', '改地址', '運費', '退貨', '其他'], reference: [3187, 1423, 1115, 1477, 798],
  windows: [[783, 331, 295, 368, 223], [638, 257, 587, 320, 198], [813, 356, 274, 356, 201], [1226, 229, 197, 226, 122], [1395, 176, 134, 201, 94], [837, 351, 295, 324, 193], [807, 369, 274, 320, 230], [772, 359, 289, 357, 223],
    [818, 375, 251, 355, 201], [785, 364, 270, 361, 220], [776, 348, 295, 355, 226], [811, 383, 255, 360, 191], [804, 363, 261, 361, 211], [797, 338, 294, 359, 212], [768, 342, 305, 397, 188], [840, 359, 274, 331, 196]] };
const length: DriftFeature = { id: 'length', label: '問題的長度', ordered: true, bins: ['1–20 字', '21–50 字', '51–100 字', '101 字以上'], reference: [2751, 3204, 1443, 602],
  windows: [[698, 810, 364, 128], [690, 801, 387, 122], [706, 799, 359, 136], [894, 731, 282, 93], [1017, 678, 222, 83], [699, 808, 356, 137], [712, 794, 361, 133], [695, 820, 351, 134],
    [669, 812, 380, 139], [681, 840, 341, 138], [692, 811, 351, 146], [712, 779, 355, 154], [691, 819, 357, 133], [705, 793, 367, 135], [749, 781, 334, 136], [690, 798, 363, 149]] };
const answer: DriftFeature = { id: 'answer', label: '回答的種類', ordered: false, output: true, bins: ['直接回答', '請客人補資料', '轉給真人'], reference: [5768, 1619, 613],
  windows: [[1455, 390, 155], [1425, 394, 181], [1463, 399, 138], [1448, 400, 152], [1411, 422, 167], [1427, 419, 154], [1447, 418, 135], [1468, 402, 130],
    [1452, 383, 165], [1460, 384, 156], [1437, 391, 172], [1454, 391, 155], [943, 331, 726], [871, 340, 789], [1424, 408, 168], [1452, 393, 155]] };
/** Of the 200 answers that two people grade each week. */
const RIGHT = [184, 186, 182, 185, 183, 181, 184, 157, 154, 183, 188, 187, 152, 149, 185, 183];
const weeks: DriftExplorer = {
  id: 'ops14-weeks', title: '包裹客服的十六週', windowLabel: '週', features: [topic, length, answer], labels: { delay: 1, correct: RIGHT, total: RIGHT.map(() => 200) },
  description: '每週從標籤紀錄裡隨機抽 2,000 次，只有主題、長度與回答種類；另外抽 200 次問答給兩位客服評分，晚一週才有結果。基準是開始監控之前四週的 8,000 次。',
  incidents: [{ id: 'holiday', label: '年節，大家都在查進度', start: 3, end: 5 }, { id: 'rules', label: '退貨期限改了，文件沒有更新', start: 7, end: 9 }, { id: 'prompt', label: '新的提示常常轉給真人', start: 12, end: 14 }],
  rules: [{ id: 'ops14-r-thumb', label: '主題的 PSI 超過 0.1', severity: 'info', series: 'topic', op: '>', threshold: 100, forMinutes: 0 }],
};

// ---------------------------------------------------------------------------------------------------- three services nobody has seen yet
const brief = (id: string, title: string, description: string, features: DriftFeature[], correct: number[]): DriftExplorer => ({ id, title, description, windowLabel: '週', brief: true, features, labels: { delay: 0, correct, total: correct.map(() => 100) } });
const CASES: DriftExplorer[] = [
  brief('ops14-case-library', '甲：圖書館的問答助理', '第 3、4 週是開學，很多新生來問借書證。這六週沒有部署過任何東西，借書的規定也沒有改。', [
    { id: 'asked', label: '問題的主題', ordered: false, bins: ['開放時間', '借還書', '借書證', '座位'], reference: [607, 805, 256, 332], windows: [[150, 202, 57, 91], [160, 198, 58, 84], [96, 138, 221, 45], [119, 130, 199, 52], [159, 181, 66, 94], [152, 204, 61, 83]] },
    { id: 'told', label: '回答的種類', ordered: false, output: true, bins: ['直接回答', '轉給館員'], reference: [1695, 305], windows: [[440, 60], [422, 78], [422, 78], [429, 71], [440, 60], [419, 81]] }], [93, 92, 94, 92, 93, 91]),
  brief('ops14-case-hotel', '乙：訂房網站的問答助理', '第 4 週換了新的提示。訂房與取消的規定都沒有改。', [
    { id: 'asked', label: '問題的主題', ordered: false, bins: ['訂房', '取消', '設施', '交通'], reference: [714, 588, 390, 308], windows: [[172, 132, 115, 81], [174, 142, 107, 77], [184, 137, 94, 85], [181, 140, 98, 81], [223, 111, 94, 72], [178, 146, 100, 76]] },
    { id: 'told', label: '回答的種類', ordered: false, output: true, bins: ['直接回答', '轉給真人'], reference: [1616, 384], windows: [[388, 112], [388, 112], [397, 103], [255, 245], [256, 244], [274, 226]] }], [91, 93, 92, 78, 76, 79]),
  brief('ops14-case-canteen', '丙：校園餐廳的評論分類', '模型把評論分成抱怨、稱讚與詢問。第 3 週餐廳開始提供外送。這六週沒有換過模型。', [
    { id: 'asked', label: '評論提到的事', ordered: false, bins: ['餐點', '價格', '服務', '外送'], reference: [1115, 502, 291, 92], windows: [[256, 132, 81, 31], [266, 126, 76, 32], [164, 86, 44, 206], [183, 92, 33, 192], [188, 87, 49, 176], [172, 96, 40, 192]] },
    { id: 'told', label: '模型的分類', ordered: false, output: true, bins: ['抱怨', '稱讚', '詢問'], reference: [977, 570, 453], windows: [[250, 147, 103], [250, 154, 96], [259, 151, 90], [240, 150, 110], [257, 146, 97], [248, 142, 110]] }], [94, 92, 81, 79, 80, 78]),
];

// ---------------------------------------------------------------------------------------------------- numbers for the text
/** A feature's distance in a week (from 1), as it is written. */
const far = (f: DriftFeature, week: number) => psiText(psiThousandths(f.reference, f.windows[week - 1]));
const share = (counts: readonly number[], i: number) => `${(counts[i] / counts.reduce((a, b) => a + b, 0) * 100).toFixed(1)}%`;
const score = (week: number) => percentText(RIGHT[week - 1] * 5);
const EVEN = [25, 25, 25, 25], MOVED = [10, 20, 30, 40], hand = psiParts(EVEN, MOVED), fresh = psiParts([100, 0], [90, 10])[1].part, signed = (x: number, d: number) => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(d)}`;
const calm = RIGHT.filter((_, i) => ![8, 9, 13, 14].includes(i + 1)), within = (xs: number[]) => `${percentText(Math.min(...xs) * 5)} 到 ${percentText(Math.max(...xs) * 5)}`;
/** How much of a week's distance comes from one bin, 0–1. */
const part = (f: DriftFeature, week: number, bin: number) => { const parts = psiParts(f.reference, f.windows[week - 1]).map(p => p.part); return parts[bin] / parts.reduce((a, b) => a + b, 0); };
const quiet = (f: DriftFeature, except: number[]) => psiText(Math.max(...f.windows.map((w, i) => except.includes(i + 1) ? 0 : psiThousandths(f.reference, w))));
const thumb = evaluateDrift(weeks, weeks.rules![0], weeks.incidents!.map(i => i.id));
/** The 200 graded answers of two weeks, by topic: [graded, right]. */
export const BY_TOPIC: Record<7 | 8, [graded: number, right: number][]> = { 7: [[80, 75], [36, 33], [28, 26], [36, 33], [20, 17]], 8: [[80, 75], [36, 33], [27, 25], [37, 7], [20, 17]] };

export const OPS14: LessonContent = {
  lessonId: 'OPS14',
  motivation: '包裹客服的問答助理上線幾個月了。回答的時間正常，失敗的比例也正常，儀表板上每一條線都是平的。可是客服主管說，最近常常要幫它善後：它告訴客人「十四天內都可以退」，公司其實早就改成七天。上一課的指標看不出這種事。本課學會多看三樣東西：客人問的事變了沒有、助理回答的方式變了沒有、答對的比例掉了沒有，再決定要調查、回滾，還是再訓練。',
  sections: [
    {
      id: 'ops14-s-kinds', title: '變的是問題、答案，還是回答的方式',
      blocks: [
        { type: 'p', text: '模型和提示是照著某一段時間的資料做出來的。之後世界會變，自己也會改東西，答得好不好就跟著變。變的地方有三種，處理的方法完全不同：' },
        { type: 'table', head: ['名稱', '什麼變了', '包裹客服的例子', '只看輸入，看得出來嗎'], rows: [
          ['資料漂移（data drift）', '進來的問題和以前不一樣', '年節到了，大家都在問包裹到哪裡', '看得出來'],
          ['概念漂移（concept drift）', '同樣的問題，正確答案變了', '退貨期限從 14 天改成 7 天', '看不出來'],
          ['預測分布改變（prediction drift）', '模型給出的答案，各種類的比例變了，例如直接回答、請客人補資料、轉給真人', '換了提示之後，常常轉給真人', '問題沒變時看不出來，要看輸出'],
        ] },
        { type: 'p', text: '資料漂移不一定是壞事：變多的那一種問題，也許本來就答得好。概念漂移最難發現，因為客人問的和以前一模一樣，只有拿回答去對照現在的規定，才知道錯了。' },
        { type: 'callout', tone: 'note', title: '本課的資料', text: '公司、服務與數字都是虛構的示意資料。分析的是每週抽樣的紀錄，不是全部的問答。' },
      ],
    },
    {
      id: 'ops14-s-psi', title: '「不一樣」有多不一樣：PSI',
      blocks: [
        { type: 'p', text: '要看出問題變了，先把問題分成幾格，例如五種主題，再比較兩組比例：一組是基準，也就是一切正常的那段時間；一組是這一週。母體穩定度指標（population stability index，PSI）把每一格的差別加成一個數字。每一格算的是：' },
        { type: 'p', text: '`(目前的比例 − 基準的比例) × ln(目前的比例 ÷ 基準的比例)`' },
        { type: 'p', text: '`ln` 是自然對數。比例變多時，「差」和 `ln` 都是正的；變少時，兩個都是負的，相乘還是正的。所以每一格都不會是負數，加起來也不會互相抵消。兩組完全相同時，PSI 是 0。用四格各 25% 的基準算一次：' },
        { type: 'table', head: ['格', '基準', '目前', '差', 'ln（目前 ÷ 基準）', '貢獻'], rows: hand.map((p, i) => [`第 ${i + 1} 格`, '25%', `${MOVED[i]}%`, signed(p.current - p.reference, 2), signed(p.part / (p.current - p.reference), 3), p.part.toFixed(3)]) },
        { type: 'p', text: `四格加起來是 ${psiText(psiThousandths(EVEN, MOVED))}。第 1 格和第 4 格都差了 15 個百分點，貢獻卻不同：用倍數看，25% 是 10% 的 2.5 倍，40% 只是 25% 的 1.6 倍，所以第 1 格變得比較多。` },
        { type: 'p', text: `長度這種有順序的格子，還可以看另一個數字：從最短的一格開始累加比例，兩組最多差幾個百分點。上面的例子是 ${(cdfGap(EVEN, MOVED) * 100).toFixed(0)} 個百分點。它只能用在有順序的格子；主題沒有先後，換個順序答案就變了。` },
        { type: 'list', ordered: false, items: [
          `某一格是 0% 的時候，除法或對數會算不出來。本課把 0% 當成 0.01%，所以冒出全新的種類時，貢獻會特別大：占 10% 的新種類，光這一格就有 ${fresh.toFixed(2)}。`,
          '分成幾格、怎麼分，會影響答案。基準和每一週一定要用同一種分法。',
          '每一週的題數要夠多。只有幾十題時，運氣就能讓比例差很多。',
        ] },
        { type: 'callout', tone: 'warning', title: '0.1 與 0.25 是經驗值，不是標準', text: '很多文章說：PSI 小於 0.1 沒事，0.1 到 0.25 要注意，超過 0.25 就是大改變。這是信用評分這一行留下來的習慣，最早可以追到 Lewis（1994）。後來研究 PSI 的人指出，這兩個數字沒有統計上的依據，也沒有考慮題數：在一個模擬裡，什麼都沒變，只有 50 筆資料、分成 10 格，仍有約 24% 的機會超過 0.25。所以先用自己平常的資料看看 PSI 有多大，再決定門檻。來源：Yurdakul 與 Naranjo（2020，Journal of Risk Model Validation 14(4)，本課依據它的摘要）；Potgieter 等人（arXiv 2307.11878 v4）。查閱日期 2026-12-16。' },
        { type: 'p', text: '也有人用統計檢定，算出「如果什麼都沒變，看到這麼大的差別，機會有多小」。題數很多的時候，很小、沒有影響的差別也會被判成「顯著」，因為檢定回答的是「有沒有變」，不是「變了多少」。每週有兩千題，本課想知道的是後者，所以看 PSI 這種表示「差多少」的數字。' },
      ],
    },
    {
      id: 'ops14-s-weeks', title: '第一次通知：變了，但沒有變差',
      blocks: [
        { type: 'p', text: '上一課決定預設不記問題的內容，這裡也一樣。收到問題的當下，一個小程式替它標上主題與長度，回答之後再標上種類，只有這三個標籤會留下來。每週從裡面隨機抽 2,000 次來比較。另外抽出來評分的 200 次，後面會說。' },
        { type: 'p', text: `平常的星期，主題的 PSI 最大只有 ${quiet(topic, [2, 4, 5])}。有兩段時間明顯不同：第 2 週是 ${far(topic, 2)}，第 4、5 週是 ${far(topic, 4)} 與 ${far(topic, 5)}。先把圖停在第 5 週，看看是哪一格變了：` },
        { type: 'example', id: 'ops14-weeks' },
        { type: 'p', text: `第 5 週「查進度」從 ${share(topic.reference, 0)} 變成 ${share(topic.windows[4], 0)}。換成「問題的長度」，1–20 字的也從 ${share(length.reference, 0)} 變成 ${share(length.windows[4], 0)}：大家只寫一句「到哪了？」。從最短的一格開始累加，最多差 ${(cdfGap(length.reference, length.windows[4]) * 100).toFixed(1)} 個百分點，就在第一格。那兩週是年節，寄的人多、送得慢，問的事自然集中。這是資料漂移。其他四種主題的比例都變少，是因為加起來一定是 100%，不代表問的人真的變少了。` },
        { type: 'p', text: `第 2 週則是運費優惠，問運費的人從 ${share(topic.reference, 2)} 變成 ${share(topic.windows[1], 2)}，一週就結束。它是自己公司辦的活動，事先就知道。` },
        { type: 'p', text: `接下來要問：有沒有變差？答案不能從這張圖看出來，要看正確率。第 4、5 週是 ${score(4)} 與 ${score(5)}，和平常一樣，因為查進度本來就答得好。所以結論是調查後不處理，把原因記下來，明年這時候就不必再查一次。` },
        { type: 'callout', tone: 'tip', title: '「不處理」的根據是品質沒有掉', text: `不是因為「年節都這樣」。第 4 週結束時，手上最新的是第 3 週的分數，還不知道第 4 週答得好不好。當下能做的是從留下來評分的題目裡，先抽十幾題自己看，或等下一週的分數。十幾題只看得出很明顯的錯，不能當成正確率。到第 6 週結束，兩週的分數都出來了，才能放心地說不處理。` },
      ],
    },
    {
      id: 'ops14-s-quality', title: '問題都一樣，答案卻過期了',
      blocks: [
        { type: 'p', text: '答對多少，要有人看過才知道。這間公司討論之後，決定每週留下 200 次問答的內容，先遮蔽姓名、電話、地址與包裹編號，再由兩位客服照現在的規定評分。遮蔽不保證乾淨，所以還要限制誰看得到、評完多久刪除。看完要一週，所以每週的分數都晚一週才出來。' },
        { type: 'p', text: `只抽 200 題，分數本來就會上下跳。正確率 92% 時，標準誤大約是 1.9 個百分點（「AI 系統的 CI／CD」OPS11 教過怎麼算），所以平常在 ${within(calm)} 之間，不代表有事。第 8、9 週是 ${score(8)} 與 ${score(9)}，掉了超過 13 個百分點，不可能只是運氣。` },
        { type: 'p', text: `可是把圖停在第 8 週，主題的 PSI 是 ${far(topic, 8)}，長度是 ${far(length, 8)}，回答的種類是 ${far(answer, 8)}，三種分布都沒有變。把評分的結果照主題分開，才看得出問題在哪裡：` },
        { type: 'table', head: ['主題', '第 7 週答對', '第 8 週答對'], rows: topic.bins.map((b, i) => [b, ...([7, 8] as const).map(w => `${BY_TOPIC[w][i][0]} 題中 ${BY_TOPIC[w][i][1]} 題`)]) },
        { type: 'p', text: '只有退貨變差。第 8 週起公司把退貨期限從 14 天改成 7 天，助理查到的說明文件卻還寫著 14 天。問題沒變，正確答案變了：這是概念漂移。模型沒有壞，提示也沒有壞，要更新的是文件。第 10 週換上新的文件，分數就回來了。' },
        { type: 'callout', tone: 'warning', title: '還沒評分，不等於沒問題', text: `第 8 週結束時，最新的分數是第 7 週的 ${score(7)}，看起來一切正常。真正的 ${score(8)} 要到第 9 週結束才看得到。還沒有分數的星期，圖上標成「?」，表格寫「尚未評分」，不能畫成 0，也不能接著畫一條平的線。` },
      ],
    },
    {
      id: 'ops14-s-output', title: '問題一樣，助理卻變了',
      blocks: [
        { type: 'p', text: `第 13 週又掉了一次，${score(13)}，下一週是 ${score(14)}。這次主題的 PSI 還是只有 ${far(topic, 13)}，但把分布換成「回答的種類」，PSI 一下子到了 ${far(answer, 13)}：轉給真人的從 ${share(answer.reference, 2)} 變成 ${share(answer.windows[12], 2)}。` },
        { type: 'p', text: '看得到的輸入沒變，輸出卻變了，多半是自己這一邊改了東西。查一下部署紀錄：第 13 週換了第 5 版提示，裡面多了一句「不確定就轉給真人」。助理變得太小心，明明答得出來的問題也轉出去，評分的人把這種算答錯；本來就該由真人處理的，轉出去算答對。' },
        { type: 'p', text: '這種情況先回滾，再慢慢改。輸出的分布還有一個好處：不用等人評分，第 13 週結束就看得到。可是這一次沒有人在看它，等到第 14 週結束，第 13 週的分數出來才發現，所以第 15 週才換回第 4 版提示，分數就恢復了。' },
        { type: 'p', text: '把四件事放在一起看，每一件的原因都不同。兩次變差之間隔了三週正常的分數，才能確定第一次真的修好了，第二次是新的問題：' },
        { type: 'table', head: ['第幾週', '那時候改了什麼', '什麼跟著變', '正確率', '做了什麼'], rows: [
          ['2', '運費優惠一週', '主題', score(2), '不處理，事先就知道'],
          ['4–5', '沒有人改東西，遇到年節', '主題與長度', `${score(4)}、${score(5)}`, '調查後不處理，記下原因'],
          ['8–9', '退貨期限改成 7 天，文件沒更新', '三種分布都沒變', `${score(8)}、${score(9)}`, '第 9 週結束才知道，第 10 週更新文件'],
          ['10–12', '第 10 週換上新的文件', '沒有', `${score(10)}、${score(11)}、${score(12)}`, '確認已經恢復'],
          ['13–14', '換上第 5 版提示', '回答的種類', `${score(13)}、${score(14)}`, '第 14 週結束才知道，第 15 週回滾到第 4 版'],
        ] },
      ],
    },
    {
      id: 'ops14-s-decide', title: '收到通知之後，先問三個問題',
      blocks: [
        { type: 'list', ordered: true, items: [
          '品質掉了沒有？還不知道的話，先抽幾題自己看。',
          '從什麼時候開始？要看回答的那一週，不是知道的那一週。',
          '那時候改了什麼？部署、提示、文件、公司的規定、外面的世界，都要查。',
        ] },
        { type: 'p', text: '答完之後，大部分的情況都在這張表裡：' },
        { type: 'table', head: ['變的是什麼', '品質', '先做什麼'], rows: [
          ['輸入（資料漂移）', '沒有掉', '調查後不處理，繼續看'],
          ['輸入（資料漂移）', '掉了', '蒐集新的例子，再訓練；問答助理則是補文件、補範例'],
          ['只有輸出（預測分布改變）', '掉了', '查部署紀錄與實際回答的模型版本，先回滾'],
          ['分布都沒變', '掉了', '先查規定有沒有改、文件是不是過期（概念漂移），過期就更新文件；都不是，再查部署紀錄與模型版本'],
        ] },
        { type: 'p', text: '第二列這十六週沒有遇到。想像公司開始送冷藏包裹：出現一種從來沒看過的主題，助理又答不好。這時候回滾沒有用，因為舊的版本也沒看過；要蒐集冷藏包裹的問題與答案，加進文件、評估題目或訓練資料。' },
        { type: 'p', text: '所以看到漂移不能直接按下「再訓練」。年節那兩週再訓練，會讓模型以為平常也有六、七成的人在查進度；文件過期時再訓練，是用舊的答案再教一次。「持續訓練與再訓練」（OPS12）用分數低於門檻當觸發條件，這一課補上的是：觸發之後，先看原因對不對。' },
      ],
    },
    {
      id: 'ops14-s-alert', title: '兩種規則，各看各的',
      blocks: [
        { type: 'p', text: `十六週的圖一開始的規則是「主題的 PSI 超過 0.1 就通知」，也就是常見的經驗值。它通知了 ${thumb.notifications} 次，其中 ${thumb.falseAlerts} 次是第 2 週的運費優惠；另外兩件真的變差的事，它一件都沒有發現。` },
        { type: 'p', text: '除非門檻低到平常也一直通知，不然看主題的規則抓不到那兩次，因為主題根本沒有變。所以要有兩種規則：' },
        { type: 'list', ordered: false, items: [
          '看分布的規則：主題和回答的種類各寫一條。當週就會通知，第 13 週的新提示，看回答的種類馬上抓得到。缺點是很多次都不必處理。',
          '看正確率的規則：晚一週才通知，但是第 8 週那種分布都沒變的問題，只有它抓得到。',
        ] },
        { type: 'p', text: '兩種的門檻要分開想：' },
        { type: 'list', ordered: false, items: [
          '看分布的門檻：先找出平常最大是多少，門檻放在上面。自己辦的活動事先就知道，可以先登記，那一週不通知；沒有登記的話，門檻要比它高，或等連續兩週都超過才通知。',
          '看正確率的門檻：至少離平常好幾個標準誤，才不會被抽樣的運氣觸發。',
          '那一週沒有分數時，規則要等，不能當成正常，也不能當成 0。評分的人請假了，要另外提醒。',
          '這兩種都不用半夜叫醒人。上班時間再發通知就好，指定一個人去問上面的三個問題。',
        ] },
        { type: 'p', text: '回到十六週的圖，把規則換成看正確率，試試不同的門檻。表格最右邊一欄會寫出每一週的狀態。' },
      ],
    },
    {
      id: 'ops14-s-cases', title: '三個沒看過的服務',
      blocks: [
        { type: 'p', text: '下面是另外三個服務的六週。每一個都只有一張表：兩種分布的 PSI，和每週抽 100 題的正確率，分數都已經補齊。讀完說明，用上面的三個問題判斷，再到練習 5 填答案。這三個服務平常的 PSI 都不到 0.05，所以先約定：超過 0.25 算變了，正確率低於 85% 算掉了。' },
        ...CASES.map(c => ({ type: 'example' as const, id: c.id })),
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ops14-q-concept', prompt: '公司把保固從兩年改成一年。客人問的問題、長度與回答的種類都和以前一樣，答對的比例卻掉了。這是哪一種改變？',
      options: ['資料漂移，因為公司的規定也是一種資料', '預測分布改變，因為答對的比例也變了', '概念漂移，同樣的問題換了正確答案', '沒有改變，因為三種分布都和以前一樣'],
      answer: 2, explanation: '問題沒變，正確答案變了，就是概念漂移。資料漂移說的是進來的問題變了；預測分布說的是各種回答的比例，這裡也沒變。只看分布會以為一切正常，所以一定要另外評分。',
    },
    {
      id: 'ops14-q-part', prompt: '一種主題從 50% 變成 60%，另一種從 10% 變成 20%，都多了 10 個百分點。哪一種對 PSI 的貢獻比較大？',
      options: ['10% 變成 20% 的，它變成原來的兩倍', '50% 變成 60% 的，因為它的題數比較多', '一樣大，兩種都多了 10 個百分點', '都沒有貢獻，因為變少的主題才會算進去'],
      answer: 0, explanation: '每一格的貢獻是差乘上 ln（目前 ÷ 基準）。差一樣是 0.1，但 ln(2) 約 0.69，ln(1.2) 只有約 0.18，所以變成兩倍的那一格貢獻大得多。變多與變少的格子都會算進去。',
    },
    {
      id: 'ops14-q-few', prompt: '一個很少人用的服務，這一週只有 50 題，分成 10 種主題，和基準比的 PSI 是 0.3。最合理的下一步是什麼？',
      options: ['馬上再訓練，因為已經超過 0.25 這個標準', '把門檻改成 0.35，以後就不會再通知', '放心不管，因為題數少的 PSI 都不準', '先累積更多題數，再看平常會有多大'],
      answer: 3, explanation: '題數少、格子多的時候，什麼都沒變也可能超過 0.25，所以這個數字還說明不了什麼。0.25 是經驗值，不是標準。只改門檻，是讓通知不再響，完全不管則會錯過真正的改變。',
    },
    {
      id: 'ops14-q-late', prompt: '分數晚一週才知道。第 12 週結束時，圖上最後一個分數是第 11 週的 94%。關於第 12 週，現在可以說什麼？',
      options: ['第 12 週也大約是 94%，因為最近都很穩定', '還不知道，想早點知道可以先抽幾題來看', '第 12 週是 0%，因為還沒有人評過分', '第 12 週沒有問題，否則告警早就通知了'],
      answer: 1, explanation: '還沒評分就是不知道。接著畫平的線、當成 0 或當成正常，都是在沒有資料的地方下結論。看正確率的告警也只看得到已經評過的星期，沒有通知不代表這一週沒事。',
    },
    {
      id: 'ops14-q-holiday', prompt: '連續假期那週，主題的 PSI 是 0.4。下一週評分出來，正確率和平常一樣。應該怎麼做？',
      options: ['再訓練一次，讓模型學會假期的問題', '把原因記下來，不必改動模型或提示', '回滾到上一版提示，等假期過了再換回來', '把主題的監控關掉，它只會製造誤會'],
      answer: 1, explanation: '問題變了，但一樣答得好，所以不需要改任何東西；記下原因，下次就認得出來。用假期的資料再訓練，反而會讓模型偏向平常少見的情況；品質沒有掉，也就沒有東西需要回滾；關掉監控會錯過下一次真的改變。',
    },
    {
      id: 'ops14-q-output', prompt: '問題的主題與長度都沒變，「轉給真人」的比例卻從 8% 變成 36%。最先該查什麼？',
      options: ['最近有沒有換過模型、提示或設定', '客人最近是不是比較喜歡和真人說話', '說明文件裡有沒有過期的公司規定', '基準是不是太舊，要不要換成這一週'],
      answer: 0, explanation: '輸入一樣，輸出卻變了，多半是自己這一邊改了東西，所以先查部署紀錄；找到了就先回滾。客人的問題沒有變；文件過期會讓答案錯，通常不會讓助理一直轉出去；把這一週當成新的基準，只是讓問題從圖上消失。',
    },
    {
      id: 'ops14-q-noise', prompt: '每週抽 200 題，正確率平常約 92%。這週是 90.5%，有人要開會檢討。比較好的回應是什麼？',
      options: ['同意，正確率掉了就要馬上找出是誰造成的', '把這一週的分數拿掉，重抽到高於 92% 為止', '改成每週只抽 50 題，數字就會比較穩定', '先看下一週，這點差距可能只是運氣'],
      answer: 3, explanation: '200 題、92% 的標準誤約 1.9 個百分點，差 1.5 個百分點很常見。重抽到滿意為止就不是抽樣了；題數變少，標準誤只會更大。連續幾週都偏低，或一次掉很多，才值得開會。',
    },
    {
      id: 'ops14-q-missing', prompt: '評分的兩位客服都請假，這一週沒有分數。看正確率的告警規則應該怎麼處理這一週？',
      options: ['當成 0%，讓它立刻通知，提醒大家注意', '當成上一週的分數，讓圖可以繼續畫下去', '標成還沒有分數，不判斷，並提醒去補評', '當成正常，因為沒有人回報任何問題'],
      answer: 2, explanation: '沒有分數不是好也不是壞。當成 0 會誤報，當成上一週或當成正常則會把真正的問題藏起來。規則先不判斷，同時另外提醒「這一週沒有評分」，因為沒有人在看本身就是一個問題。',
    },
  ],
  devops: {
    drifts: [weeks, ...CASES],
    exercises: [
      {
        id: 'ops14-x-read', kind: 'table', title: '讀懂第 14 週',
        statement: '在「包裹客服的十六週」選「回答的種類」，停在第 14 週，填這四格。',
        blanks: [
          { id: 'psi', label: '第 14 週回答的種類的 PSI（三位小數）', query: { task: 'drift', drift: 'ops14-weeks', metric: 'distance', feature: 'answer', window: 14 } },
          { id: 'bin', label: '對 PSI 貢獻最大的種類', query: { task: 'drift', drift: 'ops14-weeks', metric: 'top-bin', feature: 'answer', window: 14 } },
          { id: 'before', label: '那個種類在基準裡占幾 %（一位小數）', query: { task: 'drift', drift: 'ops14-weeks', metric: 'share', feature: 'answer', bin: '轉給真人' } },
          { id: 'after', label: '那個種類在第 14 週占幾 %（一位小數）', query: { task: 'drift', drift: 'ops14-weeks', metric: 'share', feature: 'answer', bin: '轉給真人', window: 14 } },
        ],
        hints: ['圖上方的說明就寫著 PSI 與貢獻最大的一格。', '「貢獻」在表格最右邊一欄，找那一欄最大的數字；占最多的種類，貢獻不一定最大。'],
        explanation: `PSI 是 ${far(answer, 14)}，將近 ${Math.ceil(part(answer, 14, 2) * 100)}% 來自「轉給真人」這一格：它從 ${share(answer.reference, 2)} 變成 ${share(answer.windows[13], 2)}，是原來的 5 倍多。「直接回答」還是占最多，比例也掉了將近 30 個百分點，但是還有原來的六成，貢獻小得多。`,
        mistakes: [
          { answer: { psi: far(answer, 13), bin: '轉給真人', before: share(answer.reference, 2), after: share(answer.windows[12], 2) }, why: '停在第 13 週，差了一週' },
          { answer: { psi: far(answer, 14), bin: '直接回答', before: share(answer.reference, 0), after: share(answer.windows[13], 0) }, why: '填成占最多的種類，不是貢獻最大的' },
          { answer: { psi: far(answer, 14), bin: '轉給真人', before: share(answer.windows[13], 2), after: share(answer.reference, 2) }, why: '基準和這一週填反了' },
        ],
      },
      {
        id: 'ops14-x-when', kind: 'table', title: '什麼時候開始，什麼時候知道',
        statement: '在同一張圖找出三個時間。「低於 85%」看的是回答的那一週，不是分數出來的那一週。',
        blanks: [
          { id: 'drift', label: '主題的 PSI 第一次超過 0.25，是第幾週', query: { task: 'drift', drift: 'ops14-weeks', metric: 'first-over', feature: 'topic', over: 250 } },
          { id: 'worse', label: '正確率第一次低於 85%，是第幾週', query: { task: 'drift', drift: 'ops14-weeks', metric: 'first-below', below: 850 } },
          { id: 'known', label: '最早在第幾週結束時，才知道它低於 85%', query: { task: 'drift', drift: 'ops14-weeks', metric: 'known-below', below: 850 } },
        ],
        hints: ['用下面的表格，一列一列往下找。', '把圖往前退，停在你找到的那一週結束時，看看那一週的分數寫什麼。'],
        explanation: '主題在第 5 週超過 0.25，那時候品質沒有問題。品質從第 8 週開始掉，分數晚一週，所以第 9 週結束時才知道。這兩件事前後差了三週，原因也完全不同；只看到「有通知」就把它們當成同一件事，會找錯方向。',
        mistakes: [
          { answer: { drift: '5', worse: '9', known: '9' }, why: '把知道的那一週當成變差的那一週' },
          { answer: { drift: '4', worse: '8', known: '9' }, why: '第 4 週只有 0.189，還沒超過 0.25' },
          { answer: { drift: '5', worse: '8', known: '8' }, why: '忘了分數晚一週才出來' },
        ],
      },
      {
        id: 'ops14-x-drift-rule', kind: 'alert-rule', title: '替年節寫一條看分布的規則',
        statement: '年節那兩週主題變了很多，希望有人去看一下；第 2 週的運費優惠是自己辦的活動，不要通知。寫一條做得到的規則。',
        plan: { drift: 'ops14-weeks', incidents: ['holiday'], constraints: { detectWithin: 1, maxFalseAlerts: 0 }, reference: { series: 'topic', op: '>', threshold: 170, forMinutes: 0 } },
        hints: [`運費優惠那週的 PSI 是 ${far(topic, 2)}，年節的第一週是 ${far(topic, 4)}。`, '「再持續 1 週才通知」的意思是：連續兩週都成立，在第二週通知。'],
        explanation: `一種做法是「超過 0.17 就通知」：比運費優惠的 ${far(topic, 2)} 高，比年節第一週的 ${far(topic, 4)} 低，第 4 週當週就通知。另一種是「超過 0.1，再持續 1 週」：優惠只有一週，不會通知；年節有兩週，第 5 週通知。看「問題的長度」也可以，優惠那一週它沒有變。常見的 0.1 立刻通知，會多通知一次；0.25 也過關，但要到第 5 週才通知。`,
        mistakes: [
          { answer: { series: 'topic', op: '>', threshold: '0.05', for: '0' }, why: '太敏感：運費優惠那一週也會通知' },
          { answer: { series: 'topic', op: '>', threshold: '0.17', for: '2' }, why: '太遲鈍：要連續三週才通知，年節只有兩週，整段都沒有通知' },
          { answer: { series: 'topic', op: '>', threshold: '0.1', for: '0' }, why: '照抄經驗值，運費優惠那一週也超過 0.1' },
          { answer: { series: QUALITY, op: '<', threshold: '85', for: '0' }, why: '年節的正確率沒有掉，所以抓不到；它在第 9、14 週的通知，說的是別的事' },
        ],
      },
      {
        id: 'ops14-x-quality-rule', kind: 'alert-rule', title: '替正確率寫一條規則',
        statement: '兩次真的變差都要抓到，平常的上下跳動與年節都不能通知。分數晚一週才出來，所以最快也要在開始後 1 週才會通知。',
        plan: { drift: 'ops14-weeks', incidents: ['rules', 'prompt'], constraints: { detectWithin: 1, maxFalseAlerts: 0 }, reference: { series: QUALITY, op: '<', threshold: 850, forMinutes: 0 } },
        hints: ['先試練習 3 的規則，看看它抓到幾次。', `平常的分數在 ${within(calm)} 之間，標準誤約 1.9 個百分點。`],
        explanation: `一種做法是「正確率低於 85% 就通知」，第 9 週與第 14 週各通知一次。平常大約 92%，離 85% 有 7 個百分點，超過 3 個標準誤，運氣不好也不容易碰到。門檻訂在 91% 就會被平常的跳動觸發。練習 3 的規則在這裡一次都抓不到：兩次變差的時候，主題都沒有變。`,
        mistakes: [
          { answer: { series: QUALITY, op: '<', threshold: '91', for: '0' }, why: '太敏感：第 6 週的 90.5% 只是平常的跳動，也會通知' },
          { answer: { series: QUALITY, op: '<', threshold: '85', for: '2' }, why: '太遲鈍：要連續三週才通知，兩次都只有兩週，全部漏掉' },
          { answer: { series: QUALITY, op: '<', threshold: '85', for: '1' }, why: '分數已經晚一週，再等一週就晚了兩週' },
          { answer: { series: 'topic', op: '>', threshold: '0.17', for: '0' }, why: '看主題抓不到：這兩次的主題都沒有變' },
        ],
      },
      {
        id: 'ops14-x-cases', kind: 'table', title: '三個服務，各是哪一種，先做什麼',
        statement: '哪一種改變，從「資料漂移」「概念漂移」「預測分布改變」選一個填；先做什麼，從「調查後不處理」「更新文件」「回滾」「再訓練」選一個填。同樣的答案可以用不只一次。',
        blanks: CASES.flatMap((c, i) => [
          { id: `kind${i + 1}`, label: `${c.title}：哪一種改變`, query: { task: 'drift' as const, drift: c.id, metric: 'kind' as const, over: 250, below: 850 } },
          { id: `do${i + 1}`, label: `${c.title}：先做什麼`, query: { task: 'drift' as const, drift: c.id, metric: 'action' as const, over: 250, below: 850 } }]),
        hints: ['先看正確率有沒有低於 85%，再看是哪一種分布超過 0.25。', '輸入變了的服務不只一個；比一比它們的正確率，做法不一定相同。'],
        explanation: '甲是開學，問借書證的人變多，但一樣答得好，所以不處理。乙的問題沒變，換提示之後一直轉給真人，正確率也掉了，先回滾。丙的評論多了沒看過的外送，模型分不好，要蒐集外送的評論再訓練；這六週沒有換過模型，回滾沒有用。甲和丙都是資料漂移，做的事卻不同，差別在品質。',
        mistakes: [
          { answer: { kind1: '資料漂移', do1: '再訓練', kind2: '預測分布改變', do2: '回滾', kind3: '資料漂移', do3: '再訓練' }, why: '看到漂移就再訓練：甲的正確率沒有掉' },
          { answer: { kind1: '資料漂移', do1: '調查後不處理', kind2: '概念漂移', do2: '更新文件', kind3: '資料漂移', do3: '再訓練' }, why: '乙的規定沒有改，變的是回答的種類' },
          { answer: { kind1: '資料漂移', do1: '調查後不處理', kind2: '預測分布改變', do2: '回滾', kind3: '資料漂移', do3: '回滾' }, why: '丙沒有換過模型，舊的版本也沒看過外送，回滾沒有用' },
        ],
      },
    ],
  },
};
