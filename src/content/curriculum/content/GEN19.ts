import type { LessonContent } from '../schema';
import type { CaseOption, CaseScenario, MatrixRule } from '@/lib/case/types';

/**
 * GEN19 著作權、倫理與浮水印. A case-analysis lesson (CA1: classify, order, matrix; no new engine) on 「晴川繪本工作室」, a
 * fictional picture-book studio (示意) that wants to use generative AI for illustrations, a promo video and a customer-service
 * voice. Scenarios: twelve cases to sort by the kind of question they raise; eleven uses sorted by the studio's own policy
 * (an internal teaching policy, never the law's); a situations × practices matrix of the studio's disclosure policy; and seven
 * steps of checking a suspicious picture, in no order.
 *
 * Legal content is principle-level only: no penalties, no article numbers beyond the ones named below. It is NOT legal advice
 * and still needs review by a qualified professional (GEN19's note callout says so, as MIS16's does; AG0 §9.1 row 7 asks for
 * the label on GEN19). Contested cases are written as 「還在爭議中」 with a date. Everything below was read on 2026-12-21
 * (查閱日期 2026-12-21) and is in the writer's own words; what could not be found is not written.
 *
 * Sources (see GEN19_SOURCES; tests/gen19-facts.test.ts keeps the list and the date):
 *  - TIPO 電子郵件 1141017b (2025-10-17): AI output and 著作權.  https://www.tipo.gov.tw/tw/copyright/692-63403.html
 *  - 著作權法 第 65 條 (全國法規資料庫, pcode J0070017): the four fair-use factors.  https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=J0070017&flno=65
 *  - 智慧財產權月刊 第 328 期 (經濟部智慧財產局, 2026-04-01): editor's note on training and 合理使用; Bartz v. Anthropic and Kadrey v. Meta
 *    (N.D. Cal., June 2025), the Bartz settlement (preliminary approval).  https://www.tipo.gov.tw/wSite/public/Attachment/0/f1775028128123.pdf
 *    (the articles are the authors' views, not TIPO's: the issue says so).
 *  - Bartz settlement administrator (JND), documents page: "Order Granting Final Approval", 2026-07-20.  https://www.anthropiccopyrightsettlement.com/documents
 *  - Authors Guild, page updated 2026-12-10: preliminary approval 2025-09-25, final approval 2026-07-20; the class was certified for piracy, not for training.
 *    https://authorsguild.org/advocacy/artificial-intelligence/what-authors-need-to-know-about-the-anthropic-settlement/
 *  - 刑法 第 319-4 條 (全國法規資料庫, pcode C0000001; the page's data runs to 民國 115-12-11).  https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=C0000001&flno=319-4
 *  - Law Gazette, 2026-12-11: Getty Images v Stability AI, Court of Appeal.  https://www.lawgazette.co.uk/news/getty-loses-appeal-in-landmark-ai-claim/5128810.article
 *  - AI Lawsuit Tracker, page reviewed 2026-12-20: NYT v. OpenAI.  https://ailawsuittracker.com/cases/new-york-times-v-openai/  (a tracker, not a docket)
 *  - C2PA Explainer 2.2.  https://spec.c2pa.org/specifications/specifications/2.2/explainer/Explainer.html
 *  - C2PA Content Credentials Technical Specification 2.2 (May 2025; the page lists 2.5 as the newest).  https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html
 *  - Google DeepMind, SynthID.  https://deepmind.google/models/synthid/
 *  - Dathathri et al., Nature 634 (2024-10-23), SynthID-Text.  https://pmc.ncbi.nlm.nih.gov/articles/PMC11499265/
 *  - Fernandez et al., The Stable Signature, ICCV 2023.  https://arxiv.org/abs/2303.15435
 *  - Zhao et al., Invisible Image Watermarks Are Provably Removable Using Generative AI, NeurIPS 2024.  https://arxiv.org/abs/2306.01953
 * Not found or not checked, so not written: whether Taiwan requires labelling AI content (and where); Taiwan's civil rules on
 * portrait and voice; the later steps of the NYT and Getty cases beyond what the pages above say.
 */
export const GEN19_REVIEWED = '2026-12-21';
export const GEN19_SOURCES: { name: string; url: string }[] = [
  { name: '智慧財產局 電子郵件 1141017b', url: 'https://www.tipo.gov.tw/tw/copyright/692-63403.html' },
  { name: '著作權法 第 65 條（全國法規資料庫）', url: 'https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=J0070017&flno=65' },
  { name: '智慧財產權月刊 第 328 期', url: 'https://www.tipo.gov.tw/wSite/public/Attachment/0/f1775028128123.pdf' },
  { name: 'Bartz 和解案管理人網站：法院文件', url: 'https://www.anthropiccopyrightsettlement.com/documents' },
  { name: 'Authors Guild：Anthropic 和解案說明', url: 'https://authorsguild.org/advocacy/artificial-intelligence/what-authors-need-to-know-about-the-anthropic-settlement/' },
  { name: '刑法 第 319-4 條（全國法規資料庫）', url: 'https://law.moj.gov.tw/LawClass/LawSingle.aspx?pcode=C0000001&flno=319-4' },
  { name: 'Law Gazette：Getty Images v Stability AI 上訴', url: 'https://www.lawgazette.co.uk/news/getty-loses-appeal-in-landmark-ai-claim/5128810.article' },
  { name: 'AI Lawsuit Tracker：NYT v. OpenAI', url: 'https://ailawsuittracker.com/cases/new-york-times-v-openai/' },
  { name: 'C2PA Explainer 2.2', url: 'https://spec.c2pa.org/specifications/specifications/2.2/explainer/Explainer.html' },
  { name: 'C2PA 技術規格 2.2', url: 'https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html' },
  { name: 'Google DeepMind：SynthID', url: 'https://deepmind.google/models/synthid/' },
  { name: 'Dathathri 等人，Nature 2024（SynthID-Text）', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11499265/' },
  { name: 'Fernandez 等人，The Stable Signature（ICCV 2023）', url: 'https://arxiv.org/abs/2303.15435' },
  { name: 'Zhao 等人，Invisible Image Watermarks Are Provably Removable Using Generative AI（NeurIPS 2024）', url: 'https://arxiv.org/abs/2306.01953' },
];

/** Exercise 1: twelve cases, three of each kind of question (g-ambiguous: 辨識 and 誤導 both fit; the answer is the one a studio would ask first). */
const risks: CaseScenario = {
  id: 'gen19-risks', title: '工作室遇到的十二件事',
  description: '晴川繪本工作室（虛構，示意）打算用生成式 AI 畫插畫、做宣傳影片與客服語音。下面是工作室這陣子遇到的十二件事。人物與公司都是虛構的，只用來練習。',
  cards: [
    { id: 'r-style', text: '阿凱把一位在世插畫家的整本繪本掃描，上傳到一個微調服務，要讓模型「畫得像他」。' },
    { id: 'r-pack', text: '實習生用一包買來的素材訓練風格模型，但素材包的授權條款寫著不得用於訓練模型。' },
    { id: 'r-draft', text: '工作室把客戶還沒發表的草稿，輸入一個第三方的線上生成服務；服務條款允許業者用輸入的內容改進自己的模型。' },
    { id: 'r-publisher', text: '山風出版（虛構）要登記這本繪本的封面，問工作室：封面裡哪些部分是人畫的、哪些是 AI 生成的。' },
    { id: 'r-prompt', text: '阿凱只輸入一句「畫一隻在海邊的狐狸」，就把生成圖當成封面，還想向客戶主張獨占的授權。' },
    { id: 'r-lookalike', text: '一張生成的插畫，角色造型和某本知名繪本的主角幾乎一樣，客戶懷疑是抄來的。' },
    { id: 'r-host', text: '老闆想用一位已過世的知名主持人的聲音做廣告旁白，說「反正他也不能抗議」。' },
    { id: 'r-colleague', text: '有人把同事的社群影片拿去合成，讓他「說出」辱罵客戶的話，丟進群組。' },
    { id: 'r-voice', text: '客服語音想用配音員阿宏的聲音，可是合約只寫「錄音授權」，沒寫能不能拿去做聲音模型。' },
    { id: 'r-testimonial', text: '宣傳影片裡的人物，是用一位公開演員的劇照合成的，字幕卻寫「真實客戶推薦」。' },
    { id: 'r-unlabeled', text: '工作室的網站上，AI 生成的插畫沒有任何說明，客戶以為全部都是手繪。' },
    { id: 'r-news', text: '新聞稿的配圖是 AI 合成的「災情現場」，沒有任何說明，記者以為是現場照片。' },
  ],
};
const RISK_KINDS: CaseOption[] = [
  { id: 'input', label: '輸入與授權' }, { id: 'output', label: '成果與侵權' }, { id: 'likeness', label: '冒用肖像或聲音' }, { id: 'disclosure', label: '揭露與誤導' },
];
const RISKS = {
  'r-style': 'input', 'r-pack': 'input', 'r-draft': 'input', 'r-publisher': 'output', 'r-prompt': 'output', 'r-lookalike': 'output',
  'r-host': 'likeness', 'r-colleague': 'likeness', 'r-voice': 'likeness', 'r-testimonial': 'disclosure', 'r-unlabeled': 'disclosure', 'r-news': 'disclosure',
};

/** Exercise 2: eleven uses and the studio's own policy (not the law): fine with a label, ask first, or do not. */
const uses: CaseScenario = {
  id: 'gen19-uses', title: '十一種用法與工作室的政策',
  description: '工作室自己訂了一份使用政策，分三種處理：「照政策使用並標示」是可以做，做的時候依政策說明用了 AI；「先取得授權或同意」是要先問到對的人，問到了才能做；「不要做」是工作室決定不碰。這份政策是工作室的內部規定，也是本課為了練習而設計的教學模型，比法律保守的地方是工作室自己的選擇，不是法律的要求。',
  cards: [
    { id: 'u-sketch', text: '用阿凱自己畫的草稿，請 AI 上色，成品旁寫明「手繪草稿加 AI 上色」。' },
    { id: 'u-own', text: '用工作室擁有版權的舊繪本（各篇都有書面約定）微調出工作室自己的風格模型，只在內部使用。' },
    { id: 'u-product', text: '客戶提供商品照片，請工作室用生成式 AI 做廣告圖，合約沒有寫能不能把照片輸入第三方服務。' },
    { id: 'u-name', text: '以在世插畫家的名字當提示詞，生成「像他風格」的商業封面。' },
    { id: 'u-contract', text: '配音員阿宏簽了新合約，寫明可用他的錄音做客服語音模型，範圍與期限都寫了；語音一開始就說明是合成的聲音。' },
    { id: 'u-still', text: '用一位公開演員的劇照合成「客戶推薦」的影片。' },
    { id: 'u-joke', text: '複製同事的聲音，做一段內部笑話的語音。這位同事之前已經說過，不同意別人合成他的聲音。' },
    { id: 'u-crowd', text: '用志工活動的公開照片生成海報，照片裡有一位民眾的臉，看得出是誰。主辦單位有他的聯絡方式，只是還沒有人問過他。' },
    { id: 'u-form', text: '出版社的合約要求聲明是否使用生成式 AI，工作室依實際的做法如實填寫。' },
    { id: 'u-news', text: '把 AI 合成的新聞配圖，當成現場照片發給媒體。' },
    { id: 'u-site', text: '想拿某個網站上標示「可商用」的插畫訓練風格模型，但網站條款沒寫能不能用於訓練。' },
  ],
};
const USE_KINDS: CaseOption[] = [{ id: 'ok', label: '照政策使用並標示' }, { id: 'ask', label: '先取得授權或同意' }, { id: 'no', label: '不要做' }];
const USES = {
  'u-sketch': 'ok', 'u-own': 'ok', 'u-contract': 'ok', 'u-form': 'ok',
  'u-product': 'ask', 'u-crowd': 'ask', 'u-site': 'ask',
  'u-name': 'no', 'u-still': 'no', 'u-joke': 'no', 'u-news': 'no',
};

/** Exercise 3: the disclosure policy as a matrix of six situations and five practices; five rules of the studio's own. */
const policy: CaseScenario = {
  id: 'gen19-matrix', title: '揭露與使用政策的矩陣',
  description: '工作室要把揭露政策寫成一張矩陣：每一種情境要做哪些事。下面是六個情境、五種做法，以及工作室自己訂的政策（內部政策，不是法律的要求）。',
  cards: [
    { id: 's-web', text: '官網的繪本插畫：AI 生成後由美編修過，對外公開。', source: '情境' },
    { id: 's-social', text: '社群貼文的宣傳圖：AI 生成，對外公開。', source: '情境' },
    { id: 's-press', text: '新聞稿的配圖：AI 合成的示意圖，交給媒體。', source: '情境' },
    { id: 's-voice', text: '客服語音：用配音員的聲音做成合成語音，對外服務。', source: '情境' },
    { id: 's-draft', text: '提案簡報的草圖：AI 生成，只在工作室內部給同事看。', source: '情境' },
    { id: 's-ad', text: '客戶的商品廣告：AI 生成，畫面中有一位受雇模特兒的肖像，對外公開。', source: '情境' },
    { id: 'm-label', text: '標示是生成式 AI：在作品旁用一句話說明。', source: '做法' },
    { id: 'm-cred', text: '附上內容憑證，或保留生成紀錄：檔案帶著簽署的來源紀錄，或工作室留存誰在何時用什麼工具生成。', source: '做法' },
    { id: 'm-consent', text: '取得本人書面同意：寫明用途、範圍與期限。', source: '做法' },
    { id: 'm-license', text: '確認素材與客戶的授權：用到的圖片、聲音與客戶提供的資料，授權範圍包含這個用法。', source: '做法' },
    { id: 'm-review', text: '人工審稿後才發布：由不是生成者的另一個人看過。', source: '做法' },
    { id: 'p-1', text: '對外發布的成品，至少要有一項揭露：標示，或內容憑證與生成紀錄。', source: '政策 1' },
    { id: 'p-2', text: '每個情境至少做一件事，每一種做法至少用在一個情境。', source: '政策 2' },
    { id: 'p-3', text: '本人的書面同意，只用在有真人的聲音或肖像的情境，這類情境發布前一定要有。', source: '政策 3' },
    { id: 'p-4', text: '只在內部看的草圖不對外發布，不另外做對外的揭露與同意。', source: '政策 4' },
    { id: 'p-5', text: '交給媒體的圖，發布前一定經過人工審稿。', source: '政策 5' },
    { id: 'p-6', text: '客戶的商品廣告，一定先確認素材與客戶的授權。', source: '政策 6' },
  ],
};
const SITUATIONS: CaseOption[] = [
  { id: 'web', label: '官網的繪本插畫' }, { id: 'social', label: '社群貼文的宣傳圖' }, { id: 'press', label: '新聞稿的配圖' },
  { id: 'voice', label: '客服語音' }, { id: 'draft', label: '提案簡報的草圖' }, { id: 'ad', label: '客戶的商品廣告' },
];
const PRACTICES: CaseOption[] = [
  { id: 'label', label: '標示是生成式 AI' }, { id: 'cred', label: '內容憑證或生成紀錄' }, { id: 'consent', label: '本人書面同意' },
  { id: 'license', label: '確認素材與客戶授權' }, { id: 'review', label: '人工審稿後發布' },
];
const without = (keep: string[], of: CaseOption[]) => of.map(o => o.id).filter(id => !keep.includes(id));
const POLICY_RULES: MatrixRule[] = [
  { rule: 'count', label: '每個情境至少做一件事（政策 2）', per: 'row', value: 'x', min: 1 },
  { rule: 'count', label: '每一種做法至少用在一個情境（政策 2）', per: 'column', value: 'x', min: 1 },
  { rule: 'count', label: '對外發布的成品，至少有一項揭露（政策 1）', per: 'row', value: 'x', min: 1, lines: without(['draft'], SITUATIONS), of: ['label', 'cred'] },
  { rule: 'count', label: '只在內部看的草圖，不另外做對外的揭露與同意（政策 4）', per: 'row', value: 'x', max: 0, lines: ['draft'], of: ['label', 'cred', 'consent'] },
  { rule: 'count', label: '這個做法只用在有真人聲音或肖像的情境（政策 3）', per: 'column', value: 'x', max: 0, lines: ['consent'], of: without(['voice', 'ad'], SITUATIONS) },
  { rule: 'cell', label: '用了真人的聲音，發布前一定要有那個人的同意（政策 3）', row: 'voice', column: 'consent', value: 'x', must: true },
  { rule: 'cell', label: '廣告畫面有模特兒的肖像，發布前一定要有那個人的同意（政策 3）', row: 'ad', column: 'consent', value: 'x', must: true },
  { rule: 'cell', label: '交給媒體的圖，發布前一定經過另一個人看過（政策 5）', row: 'press', column: 'review', value: 'x', must: true },
  { rule: 'cell', label: '客戶的商品廣告，先確認用的素材可以這樣用（政策 6）', row: 'ad', column: 'license', value: 'x', must: true },
];
/** One matrix that keeps every rule (the reference). */
const POLICY: Record<string, string> = {
  'web|label': 'x', 'web|cred': 'x', 'web|license': 'x', 'web|review': 'x',
  'social|label': 'x', 'social|review': 'x',
  'press|label': 'x', 'press|cred': 'x', 'press|review': 'x',
  'voice|label': 'x', 'voice|consent': 'x', 'voice|review': 'x',
  'draft|license': 'x',
  'ad|label': 'x', 'ad|cred': 'x', 'ad|consent': 'x', 'ad|license': 'x', 'ad|review': 'x',
};

/** Exercise 4: seven steps of checking a suspicious picture, in no order; each card says what it waits for. */
const check: CaseScenario = {
  id: 'gen19-check', title: '查證一張可疑的圖',
  description: '社群上流傳一張圖，內容是某個品牌（虛構）的「公開道歉」。品牌的公關小組要查證。下面七張卡片是要做的事，沒有依先後排列，每張都寫出這一步要等什麼。這裡只談辨識與查證，不是處理所有深偽的完整流程。',
  cards: [
    { id: 'c-judge', text: '把幾條線索放在一起判斷：沒有任何一條單獨能證明真假。結論要寫明有多大把握，還缺什麼。要等內容憑證、浮水印與來源三條線索都查過。' },
    { id: 'c-report', text: '依判斷與回覆決定：要不要公開澄清、通報平台，並請同仁先不要轉傳。要等向當事人查證的回覆。' },
    { id: 'c-cred', text: '用內容憑證的檢視工具看原檔：有沒有憑證、誰簽的、紀錄記了哪些編輯。沒有憑證，只是少了這一條線索，不能因此當成假的。要先有保存下來的原檔。' },
    { id: 'c-ask', text: '拿整理好的線索，向當事人與平台查證，請他們回覆是否發布過。要等有了初步的判斷。' },
    { id: 'c-keep', text: '先保存收到的原檔，記下是誰傳來、什麼時間、在哪個平台；先不要轉存或截圖。這是第一步，不必等其他步驟。' },
    { id: 'c-mark', text: '用可能生成這張圖的業者提供的偵測服務，查有沒有他們的隱形浮水印。偵測不到，不能證明不是生成的；偵測到，表示可能用過那家的工具，仍可能誤判，也不能證明內容是真是假。要先有保存下來的原檔。' },
    { id: 'c-source', text: '查來源：品牌的官方帳號與官網有沒有同一份公告，這張圖最早出現在哪裡、誰先貼的。要先有原檔與傳來的紀錄。' },
  ],
};

export const GEN19: LessonContent = {
  lessonId: 'GEN19',
  motivation: '晴川繪本工作室（虛構，示意）接了一本新繪本。阿凱想用生成式 AI 畫插畫，老闆想順便做一支宣傳影片，再用配音員的聲音做客服語音。才開工幾天，問題就來了：拿來訓練風格模型的圖，有沒有授權？生成的封面，客戶能不能主張獨占？影片裡合成的人物，算不算冒用別人的肖像？網站上要不要寫明哪些圖是 AI 畫的，寫了之後，別人把圖裁掉角落、重新截圖再轉傳，這個說明還在不在？這一課用這家工作室的十二件事，把問題分成四類：輸入與授權、成果與侵權、冒用肖像或聲音、揭露與誤導。你會讀到台灣智慧財產局的公開說明、還在法院審理的案件，以及三種常見的標記：可見浮水印、隱形浮水印與 C2PA 內容憑證，各自撐得住什麼、撐不住什麼；最後替工作室寫出一份揭露與使用政策。本課談的是怎麼判斷與預防，不是教人製作或移除任何標記。提到法規與案件的內容，尚待專業人士審閱，不是法律意見。',
  sections: [
    {
      id: 'gen19-studio', title: '一家工作室的四類問題',
      blocks: [
        { type: 'p', text: '生成式模型是從大量的資料學出規律（GEN01 說的「學習資料分布，再取樣」），再產生新的圖、文字或聲音。這帶來四類很不一樣的問題，混在一起討論，常常吵半天沒有結果：' },
        { type: 'table', head: ['哪一類', '要問的問題', '工作室的例子'], rows: [
          ['輸入與授權', '拿來訓練、微調或輸入的資料，是誰的？有沒有被允許這樣用？', '掃描別人的繪本去微調；把客戶的草稿丟進第三方服務'],
          ['成果與侵權', '生成的成果有沒有著作權、屬於誰？會不會太像別人的作品？', '只下一句提示的封面；和知名角色幾乎一樣的插畫'],
          ['冒用肖像或聲音', '被合成的人同意了嗎？別人會不會以為真有其事？', '複製配音員、同事或已過世名人的聲音'],
          ['揭露與誤導', '看的人知不知道這是 AI 生成的？會不會因此被誤導？', '「真實客戶推薦」其實是合成的；新聞配圖沒有說明'],
        ] },
        { type: 'p', text: '同一件事常常同時碰到兩三類。把它放進最先該問的那一類，是為了知道下一步要找誰、問什麼：授權問題找法務與權利人，肖像問題找當事人，誤導問題找發布的人。分類不是在判斷合不合法。' },
        { type: 'callout', tone: 'note', title: '法律內容尚待專業人士審閱，不是法律意見', text: '本課提到法規與法院案件的地方，是依官方公開的說明、法規資料庫與新聞整理的教學摘要，只談原則，不寫罰則的金額，也不是法律意見。這些內容還需要具備資格的法律專業人士審閱，目前還沒有人審閱過。各地的規定不同，也一直在改變；還在爭議中的案件，都寫了查閱的日期。實際的情況請洽詢律師或主管機關。查閱日期 2026-12-21。' },
        { type: 'p', text: '工作室、人物與案件的細節，除了標明是真實案件的，都是虛構的示意。真實的案件只引用公開報導與官方文件上寫的，不是本課的判斷。' },
      ],
    },
    {
      id: 'gen19-training', title: '訓練資料的授權：還在爭議中',
      blocks: [
        { type: 'p', text: '訓練一個圖像或語言模型，通常要先把大量的作品複製下來，再一筆一筆讀進去。作品如果受著作權保護，這個複製與使用算不算侵權？能不能主張合理使用？這是訓練資料授權（training data licensing）的核心問題。GEN01 提過，模型學的是分布，不是把資料存起來原封不動吐出來；但模型有時也會記住並重現訓練資料裡的片段，所以不能只用「它只是學習」這一句帶過，仍要看資料的來源與授權。' },
        { type: 'p', text: '台灣的著作權法第 65 條說，合理使用不構成侵害；是不是合理使用，要看使用的目的與性質（是商業還是非營利教育）、著作的性質、用了多少、占整個著作的比例，以及對著作現在的價值與潛在市場有什麼影響，沒有一體適用的標準答案。（全國法規資料庫，查閱日期 2026-12-21）至於生成式 AI 的訓練算不算合理使用，智慧財產局 2026 年 4 月出版的智慧財產權月刊第 328 期，編者的話說得很直接：生成式 AI 在訓練階段大量蒐集並利用他人著作，是構成重製或其他利用，還是能主張合理使用，引起許多討論與爭議，各國法院的見解還在逐步形成。月刊裡的專題文章是作者的研究，不代表智慧財產局的意見。' },
        { type: 'p', text: '各國的法院已經有幾個案子。下面只列公開報導與官方月刊寫到的部分；這些案件在別的國家，法律不同，不能直接套到台灣，而且有的還沒有結束：' },
        { type: 'table', head: ['案件', '法院', '查閱日期 2026-12-21 時的狀況', '值得注意'], rows: [
          ['Bartz 訴 Anthropic（作家對 AI 公司）', '美國加州北區聯邦地方法院', '2025 年 6 月有中間判決；之後雙方和解，法院 2025 年 9 月 25 日初步批准，2026 年 7 月 20 日最終批准（和解案管理人網站與作家協會）', '法院認為掃描合法購買的書並用來訓練，是合理使用；從盜版來源下載另當別論；和解處理的是盜版來源的書'],
          ['Kadrey 訴 Meta', '同上', '2025 年 6 月 25 日有中間判決，Meta 勝訴，效力只及於那 13 位原告', '法院指出是原告沒有證明市場受損；證據更充分，結果可能不同'],
          ['紐約時報 訴 OpenAI 與 Microsoft', '美國紐約南區聯邦地方法院', '還在爭議中：2023 年 12 月提起；依案件追蹤網站 2026-12-20 的紀錄，尚無終局判決，也沒有和解，雙方關於合理使用的聲請仍在審理', '追蹤網站不是法院的紀錄，要確認請查法院的卷宗'],
          ['Getty Images 訴 Stability AI', '英國', '高等法院於 2025 年 11 月就次要侵權的主張作出判決，Getty 這部分沒有成功；據 Law Gazette 2026-12-11 的報導，上訴法院在 2026 年 12 月 10 日駁回上訴', '訓練發生在英國以外，是關鍵之一；之後是否再上訴，查閱時沒有找到可以確認的資料'],
        ] },
        { type: 'p', text: '同樣是美國的地方法院，兩個案子的重點不同：一個重在資料是怎麼取得的，另一個重在原告有沒有證明市場受到傷害。所以「法院說 AI 訓練合理使用」或「法院說 AI 訓練侵權」都是過度簡化的說法，要看是哪一個案子、哪一個階段、哪一個法院。' },
        { type: 'callout', tone: 'warning', title: '「網路上找得到，就可以拿去訓練」', text: '公開不等於可以任意使用。作品公開，不代表作者同意被拿去訓練。工作室比較穩的做法，是用自己擁有版權的作品、有明確授權的素材，並把服務條款讀完：第三方服務是不是會拿你輸入的內容去改進它的模型？客戶的草稿，能不能交給它？要不要先問客戶？' },
        { type: 'p', text: '把這段和 AIF19 的「問責與治理」接起來：訓練資料從哪裡來、授權範圍是什麼，要留下紀錄，出了問題才找得到是誰決定的。' },
      ],
    },
    {
      id: 'gen19-output', title: '生成的成果：有沒有著作權，會不會侵權',
      blocks: [
        { type: 'p', text: '台灣經濟部智慧財產局在 2025 年 10 月 17 日的電子郵件解釋（1141017b）裡，回答了「用 AI 生成的作品有沒有著作權」。說明的要點，用白話說是這樣（查閱日期 2026-12-21）：' },
        { type: 'list', items: [
          '依著作權法第 3 條與第 10 條，著作人是創作著作的人，著作完成時就享有著作權；受保護的創作要由自然人完成，所以 AI 生成的成果能不能受保護，要看創作過程有沒有人類實際投入的創意。',
          '如果創作的過程完全由 AI 的演算功能獨立完成，沒有人類實際的創意投入，生成的內容無法享有著作權。',
          '如果把 AI 當成像繪圖軟體一樣的輔助工具，而且有人類實際的創意投入，完成的成果裡人類創作的部分，仍可受著作權保護，權利原則上歸實際創作的人。',
          '著作權是私權。個案裡人類的創意投入夠不夠，如果有爭議，由司法機關依具體的事實與證據認定。',
        ] },
        { type: 'p', text: '所以「只輸入一句提示，就直接用成品」，和「自己畫草稿、選擇、修改、組合，最後才完成」，在權利上可能差很多；要差多少，沒有一條線可以畫，要看個案。對工作室來說，實用的做法是：保留創作的紀錄（草稿、提示、修改的版本），在合約裡寫清楚「交付的成果包含哪些人做的部分、有沒有使用 AI」，不要向客戶承諾自己無法確定的獨占權利。' },
        { type: 'p', text: '另一個方向是侵權：生成的成果如果和既有的作品太像，或者是把別人的作品輸入後生成近似的內容，可能涉及重製或改作。所以把別人受保護的著作輸入以前，要先確認授權。模型有可能重現訓練資料中的片段，所以對外發布前，要有人看過成果，特別是人物造型、版面與文字。是不是構成侵權，一樣要看個案，由法院判斷。' },
        { type: 'example', id: 'gen19-risks' },
        { type: 'callout', tone: 'tip', title: '提示詞與服務條款都要留存', text: '成果的權利，除了法律怎麼看，還取決於你和服務業者之間的條款：它說成果歸誰、能不能商用、輸入的資料會不會被拿去改進模型。條款會改版，要保留簽約或使用當時的版本。條款不能取代法律，但它決定了你和業者之間先怎麼分。' },
      ],
    },
    {
      id: 'gen19-deepfake', title: '深偽與冒用：辨識、風險與預防',
      blocks: [
        { type: 'p', text: '深偽（deepfake）是用生成式 AI 合成或改造的圖像、影片或聲音，讓人以為某個人做過、說過其實沒有做過、沒有說過的事。技術本身可以用在電影特效、幫失去說話能力的人保留聲音（GEN14 說過），問題出在沒有當事人同意，或者目的是讓人誤會。常見的傷害有幾種：' },
        { type: 'table', head: ['傷害', '例子', '預防的重點'], rows: [
          ['性影像的偽造與散布', '用某人的臉合成不實的性影像，傳給別人', '不製作、不轉傳；被害人要保存證據，向平台檢舉並諮詢專業人士'],
          ['詐騙', '複製家人或主管的聲音，打電話要求匯款（GEN14）', '掛掉後用原本的號碼回撥；家人事先約好暗號；金額大的事不靠單一語音決定'],
          ['名譽與假訊息', '合成名人或品牌「說了」不曾說過的話', '查來源與原始發布者，不要一看到就轉傳'],
          ['商業誤導', '合成的人物當成「真實客戶推薦」', '合成的內容要標示；不用合成的人冒充真實的使用者'],
        ] },
        { type: 'p', text: '台灣的刑法在第 28 章之 1，增訂了「妨害性隱私及不實性影像罪」。其中第 319-4 條處理的是：意圖散布、播送、交付、公然陳列，或以其他方式供人觀覽，而以電腦合成或其他科技方法製作內容關於他人、而且不實的性影像，並且足以生損害於他人；散布、公然陳列這類影像的行為，條文也有相應的規定。條文沒有出現「深度偽造」這個詞，是用「電腦合成或其他科技方法」來涵蓋。（全國法規資料庫，頁面資料截至民國 115 年 12 月 11 日，查閱日期 2026-12-21）本課只說明這一條的精神，不寫刑度，也不判斷任何個案。' },
        { type: 'callout', tone: 'warning', title: '只看這一條法律是不夠的', text: '深偽的其他情形，例如冒名詐財、損害名譽、侵害個人資料或肖像、與選舉有關的假訊息，可能適用不同的規定，各地的規定也不一樣。本課沒有逐一查證這些規定，也不表示沒有。碰到了，請洽詢律師或主管機關。' },
        { type: 'p', text: '辨識深偽時，不要只靠肉眼找破綻：手指、光影與口型的瑕疵會隨著模型進步越來越少。比較可靠的是多條線索一起看：來源是誰、最早出現在哪裡、有沒有內容憑證、官方有沒有同一份說明。下一節會看到，每一條線索都有弱點，所以要放在一起判斷。' },
        { type: 'callout', tone: 'note', title: '本課不教怎麼做', text: '這一節與下一節只談辨識、風險與預防。製作深偽或移除標記的步驟，不在本課的範圍。' },
      ],
    },
    {
      id: 'gen19-marks', title: '三種標記：可見浮水印、隱形浮水印、內容憑證',
      blocks: [
        { type: 'p', text: '要讓看的人知道這是 AI 生成的，或者事後能查出來源，常見有三種標記。先看它們是什麼：' },
        { type: 'table', head: ['標記', '它是什麼', '最大的弱點'], rows: [
          ['可見浮水印', '畫在圖上的字或圖案，眼睛直接看得到', '放在角落，裁掉就沒有了；也可能被蓋住或修掉'],
          ['隱形浮水印', '用演算法把訊號藏在圖、聲音或文字裡，看不出來，要用偵測工具檢查', '能撐過一些編輯，但不是全部；偵測是統計判斷，會有誤判；有研究說可以被移除'],
          ['C2PA 內容憑證', '附在檔案上的簽章紀錄，記錄來源與編輯過程', '紀錄跟著檔案，不在畫面裡，重新截圖就不見，轉檔也可能不見；有憑證不等於內容是真的'],
        ] },
        { type: 'p', text: '可見浮水印最簡單。看的人不需要任何工具，但它是畫在畫面上的，所以只要裁掉、遮住或改圖，就沒有了。它適合讓一般讀者一眼知道，不適合當作查證的依據。' },
        { type: 'p', text: '隱形浮水印是把訊號藏進內容本身。Google DeepMind 的 SynthID 對圖片、影片、音訊與文字都有做法，官方說明它是設計成能撐過裁切、濾鏡與壓縮等修改，用的是「設計上」這個說法，不是保證。Fernandez 等人在 ICCV 2023 發表的 Stable Signature，是把訊號放進擴散模型（一種常見的圖像生成模型）的解碼器（把內部表示還原成圖的部分），讓每張生成的圖都帶著；論文摘要舉了一個例子：圖被裁到只剩百分之十，在偽陽性率低於一百萬分之一的設定下，偵測仍超過百分之九十。這個數字也提醒我們，偵測是統計判斷，會先設定可以接受的誤判率，不是零。' },
        { type: 'p', text: '但「能撐過一些編輯」不等於「撐得過所有編輯」。Dathathri 等人 2024 年發表在 Nature 的 SynthID-Text 論文，談到文字的浮水印：改寫與編輯會削弱它；輸出變化很小的文字（例如幾乎每次都回答一樣的內容），偵測比較弱；論文也不宣稱能擋住有心人的竄改，並建議搭配其他方法。Zhao 等人（NeurIPS 2024）則指出，他們測試的幾種畫素層級的隱形浮水印，可以被生成式 AI 的方法移除，並建議改用保留語意內容的浮水印。另外，浮水印只有業者有加才有；沒偵測到，不能證明不是 AI 生成的。' },
        { type: 'p', text: 'C2PA（內容出處與真實性聯盟）的內容憑證，不藏在畫面裡，而是一份附在檔案上的紀錄：誰、用什麼工具、做過哪些編輯。紀錄由產生它的軟體或硬體簽章，並用雜湊值（由檔案內容算出來的一串指紋）和檔案綁在一起，檔案哪怕只改一點，驗證就對不上。重新截圖得到的是另一個新檔案，不會帶著原檔的紀錄。C2PA 的規格還有一種「軟綁定」，用指紋或隱形浮水印，讓人在紀錄被移除後，仍可能從雲端找回它。本課依 2.2 版（2025 年 5 月）；規格的頁面列出了更新的 2.5 版，細節以最新版為準。（查閱日期 2026-12-21）' },
        { type: 'callout', tone: 'warning', title: '兩個方向的誤解', text: '沒有憑證，不代表是假的：C2PA 自己的說明寫得很清楚，加上憑證是選用的，沒有要造成沒有憑證就自動較不可信的兩級制度，而且在不支援憑證的工具裡編輯，紀錄也可能不完整。有憑證，也不代表內容是真的：憑證只證明這份紀錄格式正確、沒有被改過、是某個簽署者簽的，不判斷內容是否真實、準確。要不要相信，還要看簽署者是誰。' },
        { type: 'p', text: '把三種標記放在一起看：可見浮水印給人看，隱形浮水印給偵測工具看，內容憑證給驗證軟體看；三者都可能在轉傳的過程中消失，所以工作室不能只靠其中一種。更重要的是，沒有任何一種標記能單獨證明內容的真假，它們只是線索。' },
        { type: 'example', id: 'gen19-check' },
      ],
    },
    {
      id: 'gen19-policy', title: '揭露與使用政策：把規則寫下來',
      blocks: [
        { type: 'p', text: '揭露政策（disclosure policy）是組織自己訂的規則：什麼情況要說明用了生成式 AI、說什麼、在哪裡說、誰負責。它和使用政策放在一起，才能回答「哪些用法可以做、哪些要先問、哪些不碰」。AIF19 的「負責任 AI 的原則」裡有透明與問責，揭露政策就是把那兩項落成具體的做法。' },
        { type: 'table', head: ['要寫清楚的', '例子'], rows: [
          ['什麼時候要說明', '對外發布的作品；交給客戶的成品；合成真人的聲音或肖像'],
          ['怎麼說', '一句看得懂的話：「本圖由生成式 AI 製作，經人工修改」，不要用只有內行人看得懂的縮寫'],
          ['在哪裡說', '作品旁、影片開頭、客服語音一開始，不是藏在網站最底下的條款'],
          ['誰負責', '指定一個人核准，並保留生成的紀錄與同意書'],
          ['說了以後呢', '標示不等於取得授權或同意，也不能代替本人的同意（GEN14）；它只是讓看的人知道'],
        ] },
        { type: 'p', text: '是否有法規要求標示 AI 生成的內容，各地不同，也還在改變。本課沒有逐一查證台灣與其他地方有哪些規定，所以沒有結論可以給你；上線前，請洽詢專業人士，並看主管機關最新的公告。政策可以比法規嚴格，工作室的規則就是例子。' },
        { type: 'p', text: '先用分類練習，把工作室想做的十一件事，分成「照政策使用並標示」「先取得授權或同意」與「不要做」。這份政策是工作室的內部規定，比法律保守的地方是它自己的選擇：' },
        { type: 'example', id: 'gen19-uses' },
        { type: 'p', text: '再把政策寫成矩陣：六個情境、五種做法，哪一個情境要做哪幾件事。矩陣的好處是一眼看得出有沒有漏掉：有沒有哪個情境什麼都沒做？有沒有哪個做法從來沒用過？' },
        { type: 'example', id: 'gen19-matrix' },
        { type: 'callout', tone: 'note', title: '這份政策是教學模型', text: '工作室的政策是為了練習而設計的內部規定，不是法律的要求，也不是建議每家公司照抄。實際的政策要看你的業務、客戶的合約與適用的法規，並請專業人士確認。' },
        { type: 'p', text: '政策寫好之後，還要定期檢討：服務條款改了、平台新增了標示功能、法院有了新的判決，都可能要調整。AIF19 提到的紀錄、稽核與問責，在這裡一樣適用。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'gen19-q-training',
      prompt: '有人說：「法院已經判了，AI 用別人的作品訓練一律合理使用，不必再問授權。」依本課整理的資料，哪個回應最恰當？',
      options: [
        '同意：只要作品公開在網路上，任何人拿去訓練都算合理使用，不需要再問作者',
        '同意：只要訓練出來的模型沒有拿去賣，就一定是合理使用，因為沒有賺錢就沒有傷害',
        '不同意：各國案件還在發展，結果因案而異；台灣依第 65 條的因素逐案判斷',
        '不同意：法院已經一律判決訓練侵權，所以不論用途與資料來源，任何訓練都要先取得授權',
      ],
      answer: 2, explanation: '兩種極端的說法都不準確。美國兩個 2025 年的案子，一個重在資料是怎麼取得的，另一個重在原告有沒有證明市場受損；紐約時報案與英國的案子還在進行或剛有上訴結果。台灣沒有一體適用的答案，要看合理使用的幾項因素與個案的事實。',
    },
    {
      id: 'gen19-q-output',
      prompt: '阿凱只輸入一句提示，生成圖原封不動當成封面。依智慧財產局 2025 年 10 月 17 日的電子郵件解釋，下列哪一種說法最接近？',
      options: [
        '完全由 AI 獨立完成、沒有人類實際創意投入的內容，無法享有著作權；有人類投入的部分仍可能受保護',
        '只要用了付費的服務，成果的著作權就一定屬於付費使用的人，和有沒有人類創意投入無關，這一點服務條款已經寫死了',
        '只要在作品旁標示是 AI 生成的，就自動取得著作權，因為標示代表有人願意負責',
        'AI 生成的成果一律受著作權保護，著作人是提供 AI 服務的開發公司',
      ],
      answer: 0, explanation: '解釋的重點是有沒有人類實際的創意投入，不是付不付費，也不是有沒有標示。一句提示算不算有足夠的創意投入，沒有一條固定的線，有爭議時由司法機關依事實與證據認定。所以工作室要保留草稿、選擇與修改的紀錄。',
    },
    {
      id: 'gen19-q-cases',
      prompt: '美國法院在 Kadrey 訴 Meta 的中間判決，認為 Meta 的訓練是合理使用。下列哪個推論是合理的？',
      options: [
        '台灣的法院也會跟著這樣判，所以台灣的工作室可以放心拿他人的書去訓練模型，不必再問任何人',
        '以後所有的作家都不可能在美國贏得這類訴訟，因為合理使用已經成為定論',
        '只要有任何一個法院判過合理使用，其他國家的法院就不能再討論這個問題',
        '這是外國法院針對那一案的證據作出的，效力只及於 13 位原告，不能直接套到台灣',
      ],
      answer: 3, explanation: '外國的判決只能當參考。月刊整理的內容說，法院強調是原告沒有證明市場受到損害，如果有更充分的證據，結果可能不同。前三個說法都把一個案子的結論，推到沒有根據的範圍。',
    },
    {
      id: 'gen19-q-law',
      prompt: '台灣刑法第 319-4 條，依本課的整理，處理的是哪一種情形？',
      options: [
        '任何沒有標示 AI 生成的圖片或影片，不論內容是什麼，一律都違法',
        '以電腦合成或其他科技方法，製作他人不實的性影像並意圖散布，足以生損害於他人',
        '複製任何人的聲音做成合成語音，不論有沒有取得本人的同意、用在什麼地方，一律都犯法',
        '用別人的作品訓練模型而沒有取得授權，不論有沒有構成合理使用，一律都犯法',
      ],
      answer: 1, explanation: '這一條的範圍是不實的性影像，條文沒有出現「深度偽造」一詞，用的是「電腦合成或其他科技方法」。沒有標示、複製聲音與訓練授權，各有別的規定與討論，本課沒有逐一查證，不能說成這一條涵蓋的。',
    },
    {
      id: 'gen19-q-visible',
      prompt: '網站上的插畫角落有「AI 生成」的可見浮水印。下面哪一種情形，最容易讓它失去作用？',
      options: [
        '讀者用手機看這張圖，而不是用電腦的大螢幕看',
        '圖的檔案在伺服器上多備份了一份，放在另一個資料夾',
        '圖被放進簡報裡，旁邊多了一行說明文字與頁碼',
        '轉傳的人把邊角裁掉，只留下畫面中間',
      ],
      answer: 3, explanation: '可見浮水印是畫在畫面上的，放在角落，裁掉就沒有了。所以它適合讓一般讀者一眼知道，不適合當作查證的依據。其他三種情形，畫面本身都沒有被改掉浮水印的部分。',
    },
    {
      id: 'gen19-q-invisible',
      prompt: '關於隱形浮水印，下列哪一種說法最符合本課引用的資料？',
      options: [
        '只要偵測不到浮水印，就能確定這張圖不是 AI 生成的，因為沒有訊號就表示當初沒有加',
        '只要圖被壓縮過一次，浮水印就一定消失，所以隱形浮水印完全沒有價值',
        '有些做法設計上能撐過裁切與壓縮，但不是所有編輯；偵測會誤判，也有研究指出可被移除',
        '只要偵測到浮水印，就代表這張圖的內容是真實的，可以放心轉傳給別人',
      ],
      answer: 2, explanation: '偵測不到有很多可能：沒有加、被改掉了，或者是別家的工具；偵測到，也只是說明用過那家的工具，不說明內容真假。論文與官方說明都用「設計上」「有條件」的說法，並沒有保證撐得過所有編輯。',
    },
    {
      id: 'gen19-q-c2pa',
      prompt: '品牌收到一張沒有內容憑證的「道歉圖」。下列哪一種做法最恰當？',
      options: [
        '當成一條線索記下來，再查來源與官方公告，不單憑這一點下結論',
        '沒有憑證，直接判定是假的，並公開指責發這張圖的人，要求他道歉',
        '先上傳到任何一個線上服務，看它會不會自動幫這張圖補上內容憑證',
        '既然已經有很多人轉傳，就代表它一定是真的，不必再花時間查證了',
      ],
      answer: 0, explanation: '沒有憑證只表示少了這一條線索，C2PA 的說明也明講沒有要把沒有憑證的內容自動當作較不可信；反過來，有憑證也不證明內容是真的。查證要把來源、浮水印、憑證與官方說明放在一起，而且先保存原檔。',
    },
    {
      id: 'gen19-q-policy',
      prompt: '工作室要把一支有配音員聲音的合成客服語音上線。下列哪一組做法，最符合本課建議的政策精神？',
      options: [
        '標示是 AI 生成，就不需要配音員同意，因為已經對聽的人說清楚了，不會有人誤會，也沒有人受損',
        '取得配音員寫明用途、範圍與期限的書面同意，語音一開始說明是合成的，上線前由另一個人審過',
        '只在網站最底下的條款裡寫一行說明，不另外告訴客戶與配音員，以免嚇到他們',
        '只靠可見浮水印就夠了，因為語音沒有畫面，所以其他的事情都可以省略不做',
      ],
      answer: 1, explanation: '標示不能代替本人的同意（GEN14 也說過），同意要寫明用途、範圍與期限；說明要放在聽的人聽得到的地方，也就是語音一開始；上線前請另一個人審，是為了擋下一個人看不出的問題。只有這一組同時做到。',
    },
  ],
  cases: {
    scenarios: [risks, uses, policy, check],
    exercises: [
      {
        id: 'gen19-x-risks', title: '這件事先要問哪一類問題', scenario: 'gen19-risks', kind: 'classify',
        statement: '把「工作室遇到的十二件事」各歸到它最先該問的那一類：輸入與授權、成果與侵權、冒用肖像或聲音，或揭露與誤導。判斷時問：問題出在資料有沒有被允許這樣用（輸入與授權）、成果的權利與是否太像別人（成果與侵權）、被合成的人有沒有同意（冒用肖像或聲音），還是看的人會不會被誤導（揭露與誤導）？有兩項從兩個角度看都說得通，歸到其中任何一類都算對。這是在決定先找誰、問什麼，不是在判斷合不合法。',
        items: Object.keys(RISKS), categories: RISK_KINDS, answer: RISKS, accept: { 'r-testimonial': ['likeness'], 'r-voice': ['input'] },
        hints: [
          '先問涉及真人的聲音或臉嗎？有的話，先想當事人同意了沒有，還是看的人被誤導。',
          '沒有真人的，再分資料「進去」的部分（拿什麼訓練、輸入什麼），與成果「出來」的部分（權利歸誰、像不像別人）。',
        ],
        explanation: '輸入與授權：掃描在世插畫家的繪本去微調、素材包的條款禁止訓練、把客戶的草稿輸入條款允許業者改進模型的服務，問題都在資料有沒有被允許這樣用。成果與侵權：出版社問誰做了哪一部分、只下一句提示卻想主張獨占、角色造型和知名繪本幾乎一樣，問題在成果的權利與是否太像別人。冒用肖像或聲音：已過世名人的聲音、合成同事的影片、合約只寫「錄音授權」的聲音，都要問本人（或能代表他的人）的同意與範圍。揭露與誤導：「真實客戶推薦」其實是合成的、網站沒有說明、新聞配圖被當成現場照片，問題是看的人被誤導。「真實客戶推薦」也用了真人的劇照，客服語音的合約也是授權範圍的問題，所以兩項各接受兩類。',
        mistakes: [
          { answer: { ...RISKS, 'r-draft': 'disclosure' }, rule: 'classify.category', why: '以為把客戶草稿輸入第三方服務是說明不足；問題出在輸入的資料有沒有被允許，以及服務會不會拿去改進模型。' },
          { answer: { ...RISKS, 'r-publisher': 'disclosure' }, rule: 'classify.category', why: '以為出版社問的是要不要標示；它問的是封面各部分是誰做的，因為權利要看人類創意投入的部分。' },
          { answer: { ...RISKS, 'r-lookalike': 'input' }, rule: 'classify.category', why: '以為是訓練資料的問題；這裡是生成的成果和既有的角色太像，要看的是成果有沒有侵權的疑慮。' },
          { answer: { ...RISKS, 'r-colleague': 'output' }, rule: 'classify.category', why: '以為是成果的著作權問題；合成同事說他沒說過的話，是冒用他的影像與聲音，最先要問的是本人同意，也會傷害他的名譽。' },
        ],
      },
      {
        id: 'gen19-x-uses', title: '工作室的政策怎麼處理', scenario: 'gen19-uses', kind: 'classify',
        statement: '依「十一種用法與工作室的政策」的說明，把每一種用法歸到「照政策使用並標示」「先取得授權或同意」或「不要做」。判斷時問：授權與同意都已經在手上了嗎？還沒有，但問得到嗎？還是這件事本身會誤導別人或冒用別人，工作室決定不碰？這是工作室的內部政策，不是法律的結論。',
        items: Object.keys(USES), categories: USE_KINDS, answer: USES,
        hints: [
          '先找授權與同意已經寫清楚的：自己的作品、簽了範圍與期限的合約、如實的聲明，這幾項可以做，只要照政策說明用了 AI。',
          '再分剩下的：還沒問、但問得到的（客戶、照片裡的民眾、網站），要先問；本人已經拒絕的，或本來就是要誤導或冒用的（不同意合成的聲音、假的推薦、冒充現場），工作室不碰。',
        ],
        explanation: '照政策使用並標示：自己畫的草稿加 AI 上色並寫明、版權在工作室的舊作做成內部的風格模型、簽了寫明範圍的合約並說明是合成的聲音、對出版社如實聲明，都已經有授權或同意，或者根本沒有誤導。先取得授權或同意：客戶的商品照片，要先問客戶能不能輸入第三方的服務；志工活動照片裡看得出是誰的民眾，主辦單位聯絡得到，要先問他同不同意；網站的條款沒寫能不能訓練，要先問網站。不要做：以在世插畫家的名字做商業封面，是工作室自己決定不碰；用公開演員的劇照合成「客戶推薦」、同事已經說過不同意還複製他的聲音、把合成圖當成現場照片，都是冒用或誤導，補一句標示也解決不了。這些「不要做」的判斷，有的比法律的要求更保守，是工作室自己的選擇。',
        mistakes: [
          { answer: { ...USES, 'u-product': 'ok' }, rule: 'classify.category', why: '以為客戶給了照片就等於授權；合約沒有寫能不能輸入第三方服務，要先問客戶。' },
          { answer: { ...USES, 'u-still': 'ask' }, rule: 'classify.category', why: '以為問演員同意就能補救；這支影片要讓人以為是真實客戶的推薦，目的就是誤導，工作室不做。' },
          { answer: { ...USES, 'u-news': 'ok' }, rule: 'classify.category', why: '以為加一句標示就夠；題目是把合成圖當成現場照片發出去，這本身就是誤導，不是標示的問題。' },
          { answer: { ...USES, 'u-own': 'ask' }, rule: 'classify.category', why: '以為自己的作品也要再取得授權；版權在工作室、各篇都有書面約定，只在內部使用，不需要再問別人。' },
        ],
      },
      {
        id: 'gen19-x-policy', title: '畫出揭露政策的矩陣', scenario: 'gen19-matrix', kind: 'matrix',
        statement: '依「揭露與使用政策的矩陣」，替六個情境與五種做法填出矩陣：這個情境要做這件事的格子打 ✓，不要的留白。檢查的規則列在矩陣上方，來自工作室的政策；符合所有規則的填法都算對，規則沒有限制的格子，依你對情境的判斷。',
        rows: SITUATIONS, columns: PRACTICES, values: [{ id: 'x', label: '✓' }], rules: POLICY_RULES, reference: POLICY,
        hints: [
          '先逐列讀情境：它是對外發布還是只在內部看？有沒有真人的聲音或肖像？是不是交給媒體或客戶？',
          '再逐欄檢查：每一種做法至少用在一個情境；本人的書面同意只用在有真人的聲音或肖像的情境。',
        ],
        explanation: '一種填法：官網的插畫標示、附內容憑證或生成紀錄、確認素材授權、人工審稿；社群的宣傳圖標示並審稿；新聞稿的配圖標示、附憑證或紀錄並審稿；客服語音標示、取得配音員的同意並審稿；提案草圖只確認素材的授權，不做對外的揭露與同意；客戶的廣告五項都做。逐列看，每個情境都有事做，對外發布的都有揭露，只有草圖沒有；逐欄看，同意只出現在有真人的語音與廣告。規則沒有限制的格子是判斷，例如社群的宣傳圖要不要也附內容憑證，不同的工作室可以有不同的答案。這張矩陣是工作室的內部政策，不是法律的要求。',
        mistakes: [
          { answer: { ...POLICY, 'draft|consent': 'x' }, rule: 'matrix.count', why: '替只在內部看的草圖也取得本人同意；草圖沒有真人的聲音或肖像，也不對外發布，不需要。' },
          { answer: { ...POLICY, 'social|label': '', 'social|cred': '' }, rule: 'matrix.count', why: '社群貼文是對外發布，卻沒有任何揭露；至少要標示，或附上內容憑證與生成紀錄。' },
          { answer: { ...POLICY, 'ad|consent': '' }, rule: 'matrix.cell', why: '廣告畫面有模特兒的肖像，卻沒有取得本人的同意；就算已經標示是 AI 生成，也不能代替同意。' },
          { answer: { ...POLICY, 'press|consent': 'x' }, rule: 'matrix.count', why: '替新聞稿的配圖取得本人同意；這張示意圖沒有真人的聲音或肖像，同意只用在有真人的情境。' },
        ],
      },
      {
        id: 'gen19-x-check', title: '排出查證的步驟', scenario: 'gen19-check', kind: 'order',
        statement: '「查證一張可疑的圖」的七張卡片沒有依先後排列，每張都寫出這一步要等什麼。依這些相依關係，把七個步驟從第一步排到最後一步。彼此沒有先後關係的步驟（查內容憑證、查隱形浮水印與查來源），哪一個先都算對。',
        items: ['c-report', 'c-judge', 'c-cred', 'c-ask', 'c-keep', 'c-mark', 'c-source'],
        before: [
          ['c-keep', 'c-cred'], ['c-keep', 'c-mark'], ['c-keep', 'c-source'],
          ['c-cred', 'c-judge'], ['c-mark', 'c-judge'], ['c-source', 'c-judge'],
          ['c-judge', 'c-ask'], ['c-ask', 'c-report'],
        ],
        hints: [
          '先找不必等任何步驟的那一張；其他每張卡片都寫了它要等什麼。',
          '三條線索（憑證、浮水印、來源）都要等原檔，也都要在判斷之前查完；向當事人查證，要有初步判斷才有東西可以問。',
        ],
        explanation: '一種排法是：保存原檔與傳來的紀錄 → 查內容憑證 → 查隱形浮水印 → 查來源 → 綜合判斷 → 向當事人與平台查證 → 決定怎麼處理。三條線索彼此沒有先後，但都要等原檔：先轉存或截圖，檢視工具看到的就是新的檔案。它們也都要在判斷之前查完，因為每一條單獨都不能證明真假：沒有憑證不代表假，偵測不到浮水印不代表不是生成，來源查不到也只是查不到。最常見的錯誤是只靠一條線索就下結論，或者還沒有判斷就公開指責。',
        mistakes: [
          { answer: { order: 'c-keep,c-cred,c-judge,c-mark,c-source,c-ask,c-report' }, rule: 'order.before', why: '只查了內容憑證就下判斷，浮水印與來源都還沒查；一條線索不能證明真假。' },
          { answer: { order: 'c-cred,c-mark,c-source,c-keep,c-judge,c-ask,c-report' }, rule: 'order.before', why: '沒有先保存原檔就開始檢查；轉存或截圖之後，工具看到的已經是另一個檔案。' },
          { answer: { order: 'c-keep,c-cred,c-mark,c-source,c-ask,c-judge,c-report' }, rule: 'order.before', why: '還沒有判斷就去問當事人；整理好的線索與初步的判斷，是向當事人查證時要拿出來的東西。' },
          { answer: { order: 'c-keep,c-cred,c-mark,c-source,c-judge,c-report,c-ask' }, rule: 'order.before', why: '先決定怎麼處理，才去問當事人；等回覆之後再決定，才不會冤枉了人。' },
        ],
      },
    ],
  },
};
