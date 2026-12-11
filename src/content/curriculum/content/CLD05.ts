import type { LessonContent } from '../schema';
import type { CaseOption, CaseScenario } from '@/lib/case/types';

/**
 * CLD05 IAM 身分與權限. A case-analysis lesson (CA1 a matrix, CA2 a decision table and a lookup, CA9 rules over an
 * inventory) on 「燈塔書房」 and the made-up cloud provider 「白鷺雲」 (CLD01–CLD02's). The provider's IAM is this
 * course's teaching model: a policy is JSON statements (Effect, Action, Resource, Condition), shown as a table and
 * explained; learners read policies, they never write one. Scenarios: the editors' group policy (three statements) with
 * the evaluation-order decision table — R1 Deny 有 → 明確拒絕; R2 沒有 Deny × 沒有條件的 Allow → 允許; R3 沒有 Deny × 只有
 * 要求 MFA 的 Allow × MFA 是 → 允許; R4 the same × MFA 否 → 預設拒絕; R5 沒有 Deny × 沒有 Allow → 預設拒絕 (12
 * combinations, complete, no contradiction). The exercise blanks R3 and R4; the text's worked lookups land on R2 and R5,
 * the choice (delete a published cover with MFA: ManageCovers and KeepPublished both match) on R1. Five identities of
 * the production account × seven actions (the least-privilege matrix; count and cell rules only). Eleven access keys as
 * of 2026-12-01 and a rule library of six rules — values the explanations quote are the engine's (src/lib/case/quality.ts):
 * 建立 90 天以內 → EGK02 (376 days), EGK03 (122), EGK04 (266), EGK05 (153), EGK06 (1021), EGK08 (183); EGK10 is exactly
 * 90 and passes; 只有白鷺雲外部的系統 → EGK03, EGK04, EGK05, EGK06, EGK07, EGK09, EGK11; 擁有者有效 → EGK05, EGK11;
 * 根使用者 → EGK06; 至少用過一次 → EGK07 (blank, skipped by 45 天內用過); 45 天內用過 → EGK05 (72), EGK08 (62); EGK01
 * and EGK10 pass every rule (2); the revocation rules catch EGK05, EGK06, EGK07, EGK08 and EGK11. The text's worked
 * keys are EGK01 and EGK02.
 */

/** Sections 2–3: the editors' group policy (three statements), the storage actions, and the evaluation decision table. */
const policy: CaseScenario = {
  id: 'cld05-policy', title: '商品編輯群組的政策',
  description: '燈塔書房把三位商品編輯放在「商品編輯」群組，群組上附著政策 `lighthouse-editors-covers`，下表是它的三條陳述（本課虛構的寫法，把 JSON 整理成表格）。封面放在物件儲存「鷺倉」的儲存桶 `lighthouse-covers`：已上架的封面在 `published/` 底下，還在修改的草稿在 `drafts/` 底下。Action 與 Resource 裡的 `*` 代表任意長度的任意字元（包括 `/`）。白鷺雲評估一個請求的規則（本課的教學模型）：先只看 Action 與 Resource，找出和請求符合的陳述；只要有一條符合的 Deny，結果就是明確拒絕，不論有幾條 Allow；沒有 Deny 時，有一條沒有條件的 Allow 符合就允許；要求 MFA 的 Allow，只有這次登入用了 MFA 才生效，沒有生效就當它不存在；沒有任何生效的 Allow，結果是預設拒絕。決策表中的「？」要在練習中補完。',
  tables: [
    {
      id: 'statements', title: '政策 lighthouse-editors-covers 的三條陳述',
      head: ['陳述（Sid）', 'Effect', 'Action', 'Resource', 'Condition'],
      rows: [
        ['ReadCovers', 'Allow', 'storage:ReadObject', 'egret:storage:lighthouse-prod:lighthouse-covers/*', '（沒有）'],
        ['ManageCovers', 'Allow', 'storage:*', 'egret:storage:lighthouse-prod:lighthouse-covers/*', '這次登入用了 MFA'],
        ['KeepPublished', 'Deny', 'storage:DeleteObject', 'egret:storage:lighthouse-prod:lighthouse-covers/published/*', '（沒有）'],
      ],
    },
    {
      id: 'actions', title: '鷺倉的動作（本課用到的四個）', head: ['動作', '意思'],
      rows: [
        ['storage:ReadObject', '讀取一個物件（下載一張圖片）'],
        ['storage:WriteObject', '上傳新物件，或以同一個名稱覆蓋舊的物件'],
        ['storage:DeleteObject', '刪除一個物件'],
        ['storage:ListObjects', '列出儲存桶裡有哪些物件'],
      ],
    },
  ],
  decisionTables: [{
    id: 'eval', title: '請求的評估順序（本課的教學模型）',
    conditions: [
      { id: 'deny', label: '符合的 Deny 陳述', values: ['有', '沒有'] },
      { id: 'allow', label: '符合的 Allow 陳述', values: ['有沒有條件的', '只有要求 MFA 的', '沒有'] },
      { id: 'mfa', label: '這次登入用了 MFA', values: ['是', '否'] },
    ],
    actions: [{ id: 'permit', label: '允許' }, { id: 'explicit', label: '拒絕（明確拒絕）' }, { id: 'implicit', label: '拒絕（預設拒絕）' }],
    rules: [
      { id: 'R1', when: { deny: '有' }, then: ['explicit'] },
      { id: 'R2', when: { deny: '沒有', allow: '有沒有條件的' }, then: ['permit'] },
      { id: 'R3', when: { deny: '沒有', allow: '只有要求 MFA 的', mfa: '是' }, then: ['permit'] },
      { id: 'R4', when: { deny: '沒有', allow: '只有要求 MFA 的', mfa: '否' }, then: ['implicit'] },
      { id: 'R5', when: { deny: '沒有', allow: '沒有' }, then: ['implicit'] },
    ],
  }],
};

/** Section 4: five identities of the production account; the identity × action matrix is the exercise. */
const identities: CaseScenario = {
  id: 'cld05-identities', title: '正式帳號裡的五個身分',
  description: '下面是燈塔書房正式帳號 `lighthouse-prod` 裡的五個身分，要替它們分配七個動作的權限。燈塔書房的權限原則：一、最小權限，每個身分只拿到工作需要的動作；二、人登入正式帳號時，每一個權限都要求 MFA；三、程式（書店網站、部署流程）用角色的暫時憑證，沒有人在旁邊輸入驗證碼，所以給程式的權限不加 MFA 條件；四、只有帳號管理員能修改 IAM，而且要用 MFA；五、資料庫備份依保存期限自動到期，任何身分都不能手動刪除，被盜用的憑證也刪不掉；六、訂單與會員資料只給需要它的書店網站；七、新版本只由部署流程部署。',
  cards: [
    { id: 'r-web', text: '書店網站：在鷺機上執行的程式，扮演附在主機上的執行角色。顧客瀏覽時要讀取封面圖片，結帳時要讀寫訂單與會員資料（鷺庫）。封面由編輯上傳，網站本身不改圖片。' },
    { id: 'r-editor', text: '商品編輯（群組，三位）：在後台上傳新書的封面、更新舊的封面，也要看得到目前的圖片。不處理訂單，也不管主機。' },
    { id: 'r-ops', text: '值班的維運工程師（群組）：網站出問題時查看設定、監控與紀錄，找出原因；修正經由部署流程上線，平常不直接修改任何東西。' },
    { id: 'r-pipe', text: '部署流程（角色）：程式合併並測試通過後，把新版本部署到正式帳號的鷺機。它是自動執行的程式，沒有人在旁邊輸入 MFA 的驗證碼。' },
    { id: 'r-admin', text: '帳號管理員（一位）：建立使用者與角色、調整政策，也要查看設定與紀錄，確認變更已經生效。能修改 IAM 的人可以替自己加上任何權限，這是整個帳號最大的權限。' },
  ],
};

/** Section 6: the access-key inventory as of 2026-12-01, the roster of current identities and the key rules. */
const keys: CaseScenario = {
  id: 'cld05-keys', title: '燈塔書房的存取金鑰清單',
  description: '安全小組在 2026-12-01 匯出正式帳號 `lighthouse-prod` 的所有存取金鑰。金鑰 ID 是本課虛構的短代號：真正的金鑰 ID 是一長串隨機字元，祕密字串更不會出現在任何清單裡。最後使用日空白，表示建立後從沒用過。「目前有效的身分」是名冊上還在的人與服務：周明哲已在 10 月離職，匯入程式 `svc-import` 已經下線，兩者都已從名冊移除。規則庫是燈塔書房的金鑰規則，天數都是本課的教學數字：建立超過 90 天要輪替；從沒用過或 45 天以上沒用過的要停用；擁有者要是目前有效的身分；根使用者不可以有存取金鑰；只有白鷺雲外部的系統可以使用存取金鑰，鷺機上的程式改用執行角色，員工改用 SSO 登入取得的暫時憑證。',
  tables: [
    {
      id: 'keys', title: '存取金鑰清單（2026-12-01）', key: '金鑰 ID',
      head: ['金鑰 ID', '擁有者', '身分類型', '用在哪裡', '建立日期', '最後使用日'],
      rows: [
        ['EGK01', 'svc-logistics', '服務帳號', '白鷺雲外部的系統', '2026-10-15', '2026-11-30'],
        ['EGK02', 'svc-logistics', '服務帳號', '白鷺雲外部的系統', '2025-11-20', '2026-11-30'],
        ['EGK03', '陳柏翰', '使用者', '員工的筆電', '2026-08-01', '2026-11-28'],
        ['EGK04', 'svc-shop', '服務帳號', '鷺機上的程式', '2026-03-10', '2026-12-01'],
        ['EGK05', '周明哲', '使用者', '員工的筆電', '2026-07-01', '2026-09-20'],
        ['EGK06', 'root', '根使用者', '員工的筆電', '2024-02-14', '2026-11-25'],
        ['EGK07', '張雅筑', '使用者', '員工的筆電', '2026-11-10', ''],
        ['EGK08', 'svc-report', '服務帳號', '白鷺雲外部的系統', '2026-06-01', '2026-09-30'],
        ['EGK09', '黃冠宇', '使用者', '員工的筆電', '2026-10-20', '2026-11-29'],
        ['EGK10', 'svc-backup', '服務帳號', '白鷺雲外部的系統', '2026-09-02', '2026-12-01'],
        ['EGK11', 'svc-import', '服務帳號', '鷺機上的程式', '2026-09-10', '2026-10-30'],
      ],
    },
    {
      id: 'roster', title: '目前有效的身分（名冊）', head: ['名稱', '身分類型', '說明'],
      rows: [
        ['root', '根使用者', '建立帳號時就有的身分；只在少數必要的操作時登入'],
        ['林書妍', '使用者', '帳號管理員'],
        ['陳柏翰', '使用者', '工程師'],
        ['黃冠宇', '使用者', '工程師'],
        ['張雅筑', '使用者', '商品編輯'],
        ['svc-logistics', '服務帳號', '物流公司的出貨系統，呼叫燈塔書房的訂單 API'],
        ['svc-shop', '服務帳號', '書店網站的舊設定（網站在鷺機上執行）'],
        ['svc-report', '服務帳號', '辦公室伺服器上的每月報表程式'],
        ['svc-backup', '服務帳號', '辦公室的異地備份程式，把備份複製回公司'],
      ],
    },
  ],
  rules: [
    { id: 'k-rotate', label: '建立 90 天以內（定期輪替）', dimension: '輪替', table: 'keys', column: '建立日期', check: 'not-older', days: 90, asOf: '2026-12-01' },
    { id: 'k-never', label: '至少用過一次', dimension: '閒置', table: 'keys', column: '最後使用日', check: 'required' },
    { id: 'k-idle', label: '45 天內用過', dimension: '閒置', table: 'keys', column: '最後使用日', check: 'not-older', days: 45, asOf: '2026-12-01' },
    { id: 'k-owner', label: '擁有者是目前有效的身分', dimension: '擁有者', table: 'keys', column: '擁有者', check: 'in', ref: { table: 'roster', column: '名稱' } },
    { id: 'k-root', label: '根使用者沒有存取金鑰', dimension: '擁有者', table: 'keys', column: '身分類型', check: 'one-of', values: ['使用者', '服務帳號'] },
    { id: 'k-where', label: '只有白鷺雲外部的系統使用存取金鑰', dimension: '用途', table: 'keys', column: '用在哪裡', check: 'one-of', values: ['白鷺雲外部的系統'] },
  ],
};

const GRANT: CaseOption[] = [{ id: 'A', label: '允許' }, { id: 'M', label: '允許，但要求 MFA' }];
/** One matrix that keeps every rule (others pass too: the rules only fix what the principles say). */
const GRANTS: Record<string, string> = {
  'r-web|c-read': 'A', 'r-web|c-orders': 'A',
  'r-editor|c-read': 'M', 'r-editor|c-write': 'M',
  'r-ops|c-logs': 'M',
  'r-pipe|c-deploy': 'A',
  'r-admin|c-logs': 'M', 'r-admin|c-iam': 'M',
};

const EVAL_IDS = ['permit', 'explicit', 'implicit'];
/** One rule of the decision-table exercise as a learner fills it: its three conditions and the one action it gives. */
const fill = (rule: string, deny: string, allow: string, mfa: string, action: string): Record<string, string> => ({
  [`${rule}.deny`]: deny, [`${rule}.allow`]: allow, [`${rule}.mfa`]: mfa,
  ...Object.fromEntries(EVAL_IDS.map(a => [`${rule}.${a}`, a === action ? 'yes' : 'no'])),
});
const R3 = fill('R3', '沒有', '只有要求 MFA 的', '是', 'permit');
const R4 = fill('R4', '沒有', '只有要求 MFA 的', '否', 'implicit');

const ALL_RULES = ['k-rotate', 'k-never', 'k-idle', 'k-owner', 'k-root', 'k-where'];
const violations = (rules: string[]) => ({ query: 'violations' as const, table: 'keys', rules, metric: 'rows' as const });
/** The inventory exercise's values, as a learner types them (the reference is computed by the engine). */
const KEYS = { rotate: 'EGK02、EGK03、EGK04、EGK05、EGK06、EGK08', where: 'EGK03、EGK04、EGK05、EGK06、EGK07、EGK09、EGK11', passing: '2' };
const pick = (...ids: string[]): Record<string, string> => Object.fromEntries(ids.map(id => [id, 'yes']));

export const CLD05: LessonContent = {
  lessonId: 'CLD05',
  motivation: '上一課把燈塔書房的環境分成四個帳號，但帳號只是外牆：正式帳號裡的書店網站、三位商品編輯、值班工程師、部署流程與帳號管理員各自能做什麼，要靠身分與存取管理（Identity and Access Management，IAM）決定。權限給得太寬，一把外流的金鑰就能刪光封面、讀走會員資料；給得太窄，顧客結帳會失敗。本課先分清使用者、群組與角色，讀懂一份 JSON 政策到底允許了什麼，用決策表走一次「明確拒絕、允許、預設拒絕」的評估順序與 MFA 條件；再用身分 × 動作的矩陣依最小權限分配權限，最後盤點存取金鑰清單，找出該輪替、該停用，或該改用角色與暫時憑證的長期金鑰。',
  sections: [
    {
      id: 'cld05-identity', title: '身分與憑證：誰在呼叫白鷺雲',
      blocks: [
        { type: 'p', text: '雲端上的每一個操作，不論是在主控台按一個按鈕、在終端機下一道指令，還是程式呼叫 API，最後都是一個送到白鷺雲的請求。白鷺雲對每個請求問兩個問題：你是誰（驗證，authentication），你可以做這件事嗎（授權，authorization）。IAM 管的就是這兩件事。本課白鷺雲的 IAM 是依常見做法整理的教學模型，不代表任何真實的供應商；各家的名詞、政策寫法與細節都不同，實際使用時要查該供應商的文件。' },
        { type: 'table', head: ['身分', '是什麼', '燈塔書房的例子'], rows: [
          ['根使用者（root user）', '建立帳號時就有的身分，擁有帳號的一切權限，政策限制不了它', '只在少數必要的操作（例如關閉帳號）時登入，平常把密碼與 MFA 裝置鎖起來'],
          ['使用者（user）', '代表一個人或一個程式的長期身分，可以有密碼與存取金鑰；給程式用的使用者常稱為服務帳號', '帳號管理員林書妍；物流串接用的 `svc-logistics`'],
          ['群組（group）', '使用者的集合；政策附在群組上，加入群組就得到它的權限。群組本身不能登入', '「商品編輯」群組有三位編輯'],
          ['角色（role）', '沒有密碼、也沒有長期金鑰的身分；被允許的使用者或服務可以扮演（assume）它，拿到有時限的暫時憑證', '鷺機上的書店網站扮演執行角色；部署流程扮演部署角色'],
        ] },
        { type: 'p', text: '憑證（credential）是證明身分的東西。人登入主控台用密碼，再加上多因素驗證（multi-factor authentication，MFA）：手機 App 每 30 秒換一次的驗證碼，或實體的安全金鑰；密碼被偷了，沒有那支手機或那把安全金鑰仍然登入不了。程式呼叫 API 用存取金鑰（access key）：一個金鑰 ID 加上一段祕密字串，建立之後一直有效，直到有人停用或刪除它。扮演角色拿到的是暫時憑證（temporary credentials）：一樣有金鑰 ID 與祕密字串，另外多一個工作階段權杖，過了期限（例如一小時）就失效。' },
        { type: 'callout', tone: 'warning', title: '「群組和角色都是一包權限，用哪個都一樣」', text: '不一樣。群組是「人」的集合：把三位編輯放進群組，是為了不必替每個人各附一次政策，登入時拿著憑證的仍是每一位使用者，紀錄上也看得出是誰做的。角色不屬於任何人：被允許扮演它的人或服務，在一段時間內拿到它的權限，拿到的憑證會自己過期。所以「一群人做相同的工作」用群組；「一個程式，或一件臨時的工作需要權限」用角色。' },
      ],
    },
    {
      id: 'cld05-policy-section', title: '政策：讀懂一份 JSON 政策允許了什麼',
      blocks: [
        { type: 'p', text: '權限寫在政策（policy）裡：一份 JSON 文件，附在使用者、群組或角色上。政策由一條條陳述（statement）組成，每條陳述回答幾個問題：' },
        { type: 'table', head: ['JSON 的鍵', '意思', '例子'], rows: [
          ['`Effect`', '這條陳述是允許（`Allow`）還是拒絕（`Deny`）', '`"Allow"`'],
          ['`Action`', '哪些動作，寫成「服務:動作」；`*` 代表任意字元', '`"storage:ReadObject"`、`"storage:*"`'],
          ['`Resource`', '作用在哪些資源；白鷺雲的資源名稱寫成「egret:服務:帳號:路徑」', '`"egret:storage:lighthouse-prod:lighthouse-covers/*"`'],
          ['`Condition`', '額外的條件，成立時這條陳述才生效；沒寫就是沒有條件', '`{"Bool": {"egret:MultiFactorAuth": "true"}}`'],
          ['`Sid`', '陳述的名稱，給人看的，不影響判斷', '`"KeepPublished"`'],
        ] },
        { type: 'p', text: '下面的情境是商品編輯群組的政策 `lighthouse-editors-covers`（本課虛構的寫法），三條陳述整理成了表格。寫成 JSON 時，第三條陳述是這樣：`{"Sid": "KeepPublished", "Effect": "Deny", "Action": "storage:DeleteObject", "Resource": "egret:storage:lighthouse-prod:lighthouse-covers/published/*"}`。本課不要求自己寫 JSON，但要讀得出每一條允許或拒絕了什麼。讀的時候注意三件事：' },
        { type: 'list', items: [
          '`Action` 與 `Resource` 要一起看：兩者都和請求符合，這條陳述才和這個請求有關。',
          '`*` 是萬用字元：`storage:*` 包含鷺倉的每一個動作，包括刪除；`lighthouse-covers/*` 包含這個儲存桶裡每一個物件，`published/` 與 `drafts/` 底下的都算。',
          '`Condition` 不是備註：寫了 MFA 條件，這條 Allow 只在這次登入用了 MFA 時才生效。',
        ] },
        { type: 'example', id: 'cld05-policy' },
        { type: 'p', text: '先查兩個請求。一位編輯只用密碼登入（沒有用 MFA），打開後台看已上架的封面 `lighthouse-covers/published/9789860000123.jpg`：動作是 `storage:ReadObject`，`ReadCovers` 符合而且沒有條件；`ManageCovers` 的 `storage:*` 也符合，但它要求 MFA；`KeepPublished` 只管刪除，不符合。沒有符合的 Deny、有沒有條件的 Allow，落在 R2：允許。另一個請求是同一位編輯想讀資料庫的備份 `lighthouse-backups/orders-2026-11-30.dump`：三條陳述的 Resource 都只到 `lighthouse-covers/`，一條也不符合，落在 R5：預設拒絕。政策沒有寫到的事，就是不允許。' },
      ],
    },
    {
      id: 'cld05-eval', title: '評估順序：明確拒絕、允許、預設拒絕',
      blocks: [
        { type: 'p', text: '一個身分常常同時有好幾份政策：自己的、每一個所屬群組的；一個請求也可能同時符合好幾條陳述，有的允許、有的拒絕。白鷺雲用固定的順序得出結果（多數雲端的 IAM 也是這個精神，細節各家不同）：' },
        { type: 'list', ordered: true, items: [
          '一開始的答案是拒絕：什麼都沒寫，就不允許。',
          '收集這個身分所有政策中，動作與資源都和請求符合的陳述。',
          '只要其中有一條 Deny，結果就是拒絕，稱為明確拒絕（explicit deny），有幾條 Allow 都一樣。',
          '沒有 Deny 時，有一條生效的 Allow，結果是允許。',
          '連一條生效的 Allow 都沒有，結果仍是第一步的拒絕，稱為預設拒絕（implicit deny）。',
        ] },
        { type: 'p', text: '明確拒絕與預設拒絕的結果都是「不行」，差別在能不能補救：預設拒絕只是還沒有人允許，加一條 Allow 就可以；明確拒絕是有人刻意擋下，再加多少條 Allow 都蓋不過去。所以 Deny 適合用來畫「誰都不能越過」的線，例如已上架的封面不能刪、備份不能手動刪；日常的權限則用 Allow 一條一條給。' },
        { type: 'p', text: 'MFA 條件寫在 Allow 上。要求 MFA 的 Allow，在這次登入沒有用 MFA 時不生效，就像這條陳述不存在；其他沒有條件的 Allow 不受影響。情境裡的決策表把這些規則整理成條件與動作，表中的 R3、R4 留白，要在練習中依評估規則補完。' },
        { type: 'callout', tone: 'warning', title: '「我有一條 Allow，所以一定做得到」', text: '要看這個身分的全部政策。編輯群組的 `ManageCovers` 寫著 `storage:*`，看起來什麼都能做，但只要有一條符合的 Deny（例如 `KeepPublished`），結果就是拒絕。反過來，查不出原因的「權限不足」常常是預設拒絕：不是被誰擋下，而是沒有任何一條生效的 Allow，例如 `Resource` 少寫了結尾的 `/*`，只指到儲存桶本身而不是裡面的物件。' },
      ],
    },
    {
      id: 'cld05-least', title: '最小權限：縮小過寬的權限',
      blocks: [
        { type: 'p', text: '最小權限（least privilege）：每個身分只拿到完成工作需要的動作與資源，不多給。權限過寬的代價不在平常，而在出事的時候：外流的憑證、寫錯的腳本或被入侵的主機，能造成的損害就是那個身分被允許的全部。' },
        { type: 'p', text: '縮小過寬的權限，可以從三個方向收緊。舉一個例子：每月報表程式原本附著 `{"Effect": "Allow", "Action": "*", "Resource": "*"}`，能對帳號裡的一切做任何事。查過最近 90 天的存取紀錄，它只用過 `storage:ReadObject`，而且只讀 `lighthouse-reports/` 底下的檔案。' },
        { type: 'table', head: ['收緊的方向', '做法', '報表程式的例子'], rows: [
          ['動作', '只列出用得到的動作，不用 `*`', '`"Action": "storage:ReadObject"`'],
          ['資源', '只到需要的儲存桶或路徑', '`"Resource": "egret:storage:lighthouse-prod:lighthouse-reports/*"`'],
          ['條件', '給人的權限加上 MFA 條件；也可以限制來源網路', '報表程式是程式，不加 MFA 條件，改用角色的暫時憑證'],
        ] },
        { type: 'p', text: '收緊之後要觀察一段時間：存取紀錄裡若出現被拒絕的請求，確認那是真的需要的工作，再補上那一個動作，而不是改回 `*`。燈塔書房把正式帳號的權限原則寫在下面的情境裡。練習要把五個身分 × 七個動作填成矩陣：留白表示不給；「允許」與「允許，但要求 MFA」的差別在於登入時要不要用 MFA。' },
        { type: 'example', id: 'cld05-identities' },
        { type: 'callout', tone: 'warning', title: '「管理員就該什麼都能做」', text: '帳號管理員的權限越大，管理員的帳號被盜用時損失就越大。管理員要能修改 IAM，但日常不需要部署程式、讀寫訂單或刪除備份；這些交給負責的身分，真的需要時走有時限、留下紀錄的緊急存取（上一課的 break-glass）。也要記得，能修改 IAM 的人可以替自己加上任何權限，所以這個權限本身要最嚴格：只給必要的人，而且要求 MFA。' },
      ],
    },
    {
      id: 'cld05-roles', title: '角色與暫時憑證：不把長期金鑰放進程式',
      blocks: [
        { type: 'p', text: '書店網站跑在鷺機上，要讀鷺倉的封面、寫鷺庫的訂單，它需要憑證。最直接的做法是建立一組存取金鑰，寫進設定檔或環境變數；問題是這組金鑰一直有效，會跟著設定檔被複製到備份、映像檔、工程師的筆電，甚至被誤推上公開的程式碼儲存庫，外流了也沒有人知道。' },
        { type: 'p', text: '改用角色：替網站建立一個執行角色，附上它需要的政策，再把角色附在鷺機主機上。主機上的程式向白鷺雲要憑證，拿到的是這個角色的暫時憑證，到期前自動換新，程式碼與設定檔裡沒有任何金鑰。人也一樣：工程師用公司的單一登入（single sign-on，SSO）加上 MFA 登入，終端機工具拿到一小時有效的暫時憑證，筆電上不必存長期金鑰。' },
        { type: 'table', head: ['比較', '長期存取金鑰', '角色的暫時憑證'], rows: [
          ['有效期間', '直到有人停用或刪除', '到期自動失效（例如 1 小時）'],
          ['存放在哪裡', '設定檔、環境變數、筆電', '不存放；需要時再向白鷺雲取得'],
          ['外流的影響', '攻擊者可以一直用，直到被發現', '最多用到過期為止'],
          ['輪替', '要有人記得定期換新，並更新每一個用到它的地方', '白鷺雲自動換新'],
        ] },
        { type: 'p', text: '什麼時候還需要長期金鑰？白鷺雲外部的系統，例如物流公司的出貨系統要呼叫燈塔書房的 API，又沒辦法扮演角色的時候。這種金鑰要當成密碼看待：只給一個專用的服務帳號、權限最小、定期輪替，不用了就停用。有些平台支援讓外部系統以自己的身分換取暫時憑證（常稱為工作負載身分聯合），能用就優先用。' },
        { type: 'callout', tone: 'note', title: '程式不能輸入 MFA', text: 'MFA 驗證的是「拿著手機或安全金鑰的那個人」。書店網站、部署流程這類自動執行的程式，沒有人在旁邊輸入驗證碼，所以給它們的權限不加 MFA 條件，否則請求永遠不會生效。保護程式的方法是另外三件事：用角色（憑證短效、不存放）、限制誰可以扮演這個角色，以及最小權限。' },
      ],
    },
    {
      id: 'cld05-keys-section', title: '盤點存取金鑰：輪替、閒置與該換成角色的金鑰',
      blocks: [
        { type: 'p', text: '金鑰建立很容易，清理卻沒有人記得，所以安全小組每季匯出帳號裡所有的存取金鑰，用規則逐把檢查。燈塔書房的規則（天數是本課的教學數字）：' },
        { type: 'list', items: [
          '輪替：建立超過 90 天要換新。步驟是先建立新金鑰、更新使用它的系統、確認舊金鑰不再被使用，最後停用並刪除舊的；所以輪替的過程中，同一個服務帳號會短暫有兩把金鑰。',
          '閒置：從沒用過，或 45 天以上沒用過的金鑰，沒有人需要它，直接停用。',
          '擁有者：擁有者已經離職，或服務已經下線，金鑰就沒有人負責，直接停用；根使用者不該有存取金鑰，它的少數操作由人用密碼加 MFA 登入主控台完成。',
          '用途：用在白鷺雲裡面（鷺機上的程式）或員工筆電上的金鑰，改用執行角色或 SSO 的暫時憑證。',
        ] },
        { type: 'p', text: '停用和刪除不同：停用的金鑰立刻不能用，但還留著，萬一發現某個系統因此壞了，可以重新啟用；確認沒有影響後再刪除。所以「停用」是安全的第一步。仍在使用的金鑰則要先安排替代，直接停用會讓那個系統中斷。' },
        { type: 'example', id: 'cld05-keys' },
        { type: 'p', text: '先看兩把（以 2026-12-01 為準）。`EGK01` 屬於物流串接的服務帳號 `svc-logistics`，建立 47 天、昨天才用過、用在白鷺雲外部的系統，六條規則都通過。`EGK02` 是同一個服務帳號的舊金鑰，建立 376 天，違反輪替；它昨天也還在用，表示物流系統還沒換成新的 `EGK01`，輪替只做了一半。這時該做的是請物流公司改用新金鑰、確認舊的已經沒有請求，再停用它，而不是立刻停用、讓出貨中斷。' },
        { type: 'callout', tone: 'warning', title: '「金鑰外流了，把程式碼裡那一行刪掉就好」', text: '不夠。推上公開儲存庫的內容可能早已被複製，常有自動化的程式在幾分鐘內掃描新推上的金鑰；刪掉那一行，金鑰仍然有效。要立刻停用這把金鑰、換上新的，從稽核紀錄查它外流之後被用來做了什麼，最後追究程式裡為什麼會有長期金鑰：能改用角色，就改用角色。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'cld05-q-group', prompt: '燈塔書房新來了兩位商品編輯。帳號管理員該怎麼給兩人權限？',
      options: [
        '替兩人各建立一組存取金鑰，把編輯政策直接附在金鑰上，讓兩人用金鑰登入後台',
        '建立一個「新編輯」角色，把角色的密碼告訴兩人，讓兩人輪流登入使用',
        '替兩人各建立使用者並設定 MFA，再加入已附上編輯政策的「商品編輯」群組',
        '先把兩人加入「帳號管理員」群組，等熟悉工作之後，再移到商品編輯群組',
      ],
      answer: 2, explanation: '每個人各有自己的使用者，紀錄才看得出是誰做的；加入已附上政策的群組，就不必替每個人各附一次政策；人登入正式帳號要用 MFA。第一個選項不對，政策附在身分（使用者、群組、角色）上，不是附在金鑰上，而且人用長期金鑰登入正好是本課要避免的；第二個選項不對，角色沒有密碼，共用一組登入也分不出是誰做的；第四個選項給了遠超過工作需要的權限，違反最小權限。',
    },
    {
      id: 'cld05-q-read', prompt: '某條陳述是：Effect `Allow`、Action `storage:ReadObject`、Resource `egret:storage:lighthouse-prod:lighthouse-covers/published/*`，沒有 Condition。只看這一條，它允許下列哪一個請求？',
      options: [
        '讀取 `lighthouse-covers/published/9789860000123.jpg`',
        '以同一個名稱上傳新檔，覆蓋 `lighthouse-covers/published/9789860000123.jpg`',
        '讀取還沒上架的草稿 `lighthouse-covers/drafts/new-cover.jpg`',
        '讀取 `lighthouse-backups/orders.dump`，因為讀取比寫入安全，會自動放寬',
      ],
      answer: 0, explanation: '動作是 `storage:ReadObject`、資源在 `lighthouse-covers/published/` 底下，兩者都符合。第二個選項的動作是 `storage:WriteObject`，這條陳述只列了讀取；第三個選項的路徑在 `drafts/` 底下，不在 `published/*` 的範圍；第四個選項是另一個儲存桶，政策不會因為動作看起來比較安全就自動放寬，沒寫到的就是預設拒絕。',
    },
    {
      id: 'cld05-q-deny', prompt: '值班工程師同時在兩個群組：「維運」群組的政策允許 `storage:*` 作用在 `lighthouse-backups/*`；「全公司」群組的政策有一條 Deny，`storage:DeleteObject` 作用在 `lighthouse-backups/*`。值班工程師用 MFA 登入後要刪除一份備份，結果是什麼？',
      options: [
        '允許：維運群組的陳述寫得比較具體，具體的陳述優先',
        '允許：這次用了 MFA，有 MFA 的請求可以蓋過 Deny',
        '預設拒絕：兩個群組的政策互相抵消，等於什麼都沒寫',
        '明確拒絕：有一條符合的 Deny，Allow 再多也蓋不過',
      ],
      answer: 3, explanation: '兩條陳述都符合這個請求，只要其中有一條 Deny，結果就是明確拒絕。第一個選項不對，評估不比較哪一條比較具體，有 Deny 就拒絕；第二個選項不對，MFA 只決定要求 MFA 的 Allow 會不會生效，蓋不過 Deny；第三個選項不對，Allow 與 Deny 不會互相抵消，而且結果是被 Deny 擋下的明確拒絕，不是預設拒絕：再加任何 Allow 都刪不掉，這正是用 Deny 保護備份的目的。',
    },
    {
      id: 'cld05-q-implicit', prompt: '新的報表程式扮演一個剛建立、還沒附上任何政策的角色，讀取 `lighthouse-reports/2026-11.csv` 時被拒絕。下列哪一個敘述正確？',
      options: [
        '這是明確拒絕，要先找出是哪一條 Deny 擋下的，刪掉它才能讀',
        '這是預設拒絕；替角色附上允許讀取那個路徑的政策，就能讀取',
        '角色一定要搭配一組長期存取金鑰才能讀鷺倉，改用金鑰就好',
        '新的角色要等滿一個輪替週期才會生效，到時候自然就能讀取',
      ],
      answer: 1, explanation: '角色沒有任何政策，就沒有任何生效的 Allow，結果是預設拒絕；補上一條允許 `storage:ReadObject` 作用在 `lighthouse-reports/*` 的政策就好。第一個選項把預設拒絕當成明確拒絕，根本沒有 Deny 可以找；第三個選項正好相反，角色拿到的暫時憑證就能呼叫 API，改用長期金鑰只會多一把要保護的金鑰；第四個選項不對，輪替是金鑰的事，和角色什麼時候生效無關。',
    },
    {
      id: 'cld05-q-narrow', prompt: '每月報表程式附著 Action `*`、Resource `*` 的政策。存取紀錄顯示過去 90 天它只用過 `storage:ReadObject`，而且只讀 `lighthouse-reports/` 底下的檔案。依最小權限，最恰當的做法是？',
      options: [
        '維持原樣：程式一直正常執行，代表權限沒有問題，改了反而可能出錯',
        '把 Action 改成 `storage:*`、Resource 維持 `*`，這樣至少碰不到鷺庫',
        '只允許 `storage:ReadObject`，Resource 限定為 `lighthouse-reports/*`',
        '加上 MFA 條件就好，Action 與 Resource 都不改，有 MFA 就夠安全了',
      ],
      answer: 2, explanation: '動作與資源都收緊到紀錄裡真的用到的範圍，報表程式就只能讀報表。第一個選項不對，權限過寬的代價在出事時才出現，程式正常不代表權限合適；第二個選項只收緊了一半，它仍然能刪除、覆蓋帳號裡每一個儲存桶的物件；第四個選項不對，報表程式是自動執行的程式，加上 MFA 條件只會讓它的請求全部失敗，而且動作與資源仍然過寬。',
    },
    {
      id: 'cld05-q-role', prompt: '書店網站跑在鷺機上，要讀鷺倉的封面。工程師提出四種給它憑證的做法，哪一種最好？',
      options: [
        '把執行角色附在主機上，程式執行時取得自動換新的暫時憑證',
        '建立存取金鑰寫進設定檔，設定檔加密之後再推上程式碼儲存庫',
        '建立存取金鑰放在主機的環境變數裡，每年記得輪替一次',
        '讓網站使用帳號管理員的金鑰，因為管理員的權限一定夠用',
      ],
      answer: 0, explanation: '網站在白鷺雲裡面執行，用附在主機上的執行角色，憑證短效、自動換新，程式碼與設定檔裡都沒有金鑰。第二、第三個選項仍是長期金鑰，加密的設定檔還要另外保管解密的金鑰，環境變數會出現在映像檔與除錯輸出裡，一年輪替一次也太久；第四個選項讓網站拿到整個帳號最大的權限，網站一旦被入侵，攻擊者可以替自己開任何權限。',
    },
    {
      id: 'cld05-q-leak', prompt: '工程師發現自己的存取金鑰在三小時前被推上公開的程式碼儲存庫。第一步應該做什麼？',
      options: [
        '刪掉含有金鑰的那個 commit 並強制推送，讓儲存庫裡找不到它',
        '把儲存庫改成私有，這樣其他人就看不到那把金鑰了',
        '先觀察一週的帳單，沒有異常的費用就表示沒有被盜用',
        '立刻停用這把金鑰，再查稽核紀錄看它被拿去做了什麼',
      ],
      answer: 3, explanation: '金鑰在公開的三小時內可能已經被複製，只有停用才能讓它失效；接著換上新金鑰，從稽核紀錄查它被用來做了什麼。第一、第二個選項只是讓之後的人看不到，已經被複製的金鑰仍然有效；第三個選項等於讓攻擊者再用一週，而且讀走會員資料這類事不一定會反映在帳單上。',
    },
    {
      id: 'cld05-q-mfa', prompt: '燈塔書房把「正式帳號的每一個權限都要求 MFA」也套到部署流程上，結果部署全部失敗。下列哪一個理解正確？',
      options: [
        '部署流程應該改用帳號管理員的使用者執行，由管理員每次輸入驗證碼',
        'MFA 驗證的是人；部署流程是程式，改用角色並限制誰可以扮演它',
        '把 MFA 條件改寫成 Deny，部署流程就會因為預設拒絕而順利執行',
        '把部署流程的 Action 改成 `*`，就不必再處理 MFA 條件的問題',
      ],
      answer: 1, explanation: '部署流程是自動執行的程式，沒有人在旁邊輸入驗證碼，要求 MFA 的 Allow 永遠不會生效，所以請求落入預設拒絕；給程式的權限不加 MFA 條件，改用角色的暫時憑證、限制誰可以扮演，並維持最小權限。第一個選項讓管理員的最大權限被部署流程使用，而且自動化變成要人守在旁邊；第三個選項不對，Deny 只會擋下請求，預設拒絕也是拒絕；第四個選項只是放大權限，MFA 條件仍在，問題沒有解決。',
    },
    {
      id: 'cld05-q-temp', prompt: '扮演角色拿到的暫時憑證外流了，和一把長期存取金鑰外流相比，下列哪一個敘述正確？',
      options: [
        '一樣危險：暫時憑證也是金鑰 ID 加祕密字串，攻擊者可以永遠使用',
        '比較危險：暫時憑證的權限通常比長期金鑰大，所以損失比較大',
        '影響較小：到期就失效，但在期限內攻擊者仍然能用',
        '沒有影響：暫時憑證只能在主控台使用，攻擊者拿到也用不了',
      ],
      answer: 2, explanation: '暫時憑證有期限，到期後攻擊者就不能再用，這是角色比長期金鑰安全的主要原因；但期限內它和那個角色的權限一樣大，仍要處理。第一個選項忽略了期限；第二個選項不對，權限大小由附在角色上的政策決定，和憑證是不是暫時的無關；第四個選項不對，暫時憑證正是給程式與終端機工具呼叫 API 用的。',
    },
  ],
  cases: {
    scenarios: [policy, identities, keys],
    exercises: [
      {
        id: 'cld05-x-delete', kind: 'choice', scenario: 'cld05-policy', title: '編輯能刪掉已上架的封面嗎',
        statement: '商品編輯張雅筑用密碼加上 MFA 登入後台，想先刪掉一張已上架的舊封面 `lighthouse-covers/published/9789860000017.jpg`，再上傳新的。依「商品編輯群組的政策」，先判斷決策表三個條件的值（符合的 Deny 陳述、符合的 Allow 陳述、這次登入用了 MFA），再查決策表，選出結果。',
        query: { query: 'rule', table: 'eval', when: { deny: '有', allow: '只有要求 MFA 的', mfa: '是' } },
        options: [
          { value: 'implicit', label: '拒絕（預設拒絕）' },
          { value: 'permit', label: '允許' },
          { value: 'explicit', label: '拒絕（明確拒絕）' },
        ],
        hints: [
          '這個請求的動作是 `storage:DeleteObject`。`storage:*` 包含它嗎？`lighthouse-covers/*` 包含 `published/` 底下的檔案嗎？',
          '把三條陳述逐一對過之後，先看有沒有符合的 Deny。',
        ],
        explanation: '`ReadCovers` 只允許讀取，和刪除不符合；`ManageCovers` 的 `storage:*` 包含刪除、`lighthouse-covers/*` 包含 `published/` 底下的檔案，所以符合，它要求 MFA，而張雅筑這次用了 MFA；`KeepPublished` 是 Deny，`storage:DeleteObject` 與 `published/*` 都符合。三個條件是：符合的 Deny「有」、符合的 Allow「只有要求 MFA 的」、MFA「是」，落在 R1：明確拒絕。這正是燈塔書房要的結果：已上架的封面不能刪，要換封面就以同一個名稱上傳新檔覆蓋（`storage:WriteObject`，`ManageCovers` 允許、`KeepPublished` 不管）。只看到 `storage:*` 與 MFA 就以為允許，是最常見的誤讀；以為沒有一條 Allow 明寫 `DeleteObject` 所以是預設拒絕也不對：`*` 包含刪除，這裡是 Deny 擋下的明確拒絕，再加任何 Allow 都刪不掉。',
        mistakes: [
          { answer: { choice: '1' }, rule: 'choice.wrong', why: '看到 `ManageCovers` 的 `storage:*` 包含刪除、又用了 MFA，就以為允許；同時符合的 `KeepPublished` 是 Deny，明確拒絕優先。' },
          { answer: { choice: '0' }, rule: 'choice.wrong', why: '以為沒有一條 Allow 明寫 `storage:DeleteObject` 就是預設拒絕；`storage:*` 包含刪除，擋下請求的是 Deny，屬於明確拒絕。' },
        ],
      },
      {
        id: 'cld05-x-eval', kind: 'decision-table', scenario: 'cld05-policy', table: 'eval', title: '補完評估順序的決策表',
        statement: '「請求的評估順序」決策表只寫好了 R1、R2、R5。依情境說明裡白鷺雲評估請求的規則，補完 R3 與 R4 的條件與動作（條件選「－」表示不論這個條件是什麼），讓表涵蓋每一種條件組合、沒有矛盾，而且每種組合的結果都符合評估規則。',
        blanks: [{ rule: 'R3' }, { rule: 'R4' }],
        hints: [
          'R1 已經處理了「有 Deny」的所有情況，R2 處理了有沒有條件的 Allow，R5 處理了沒有任何 Allow。還剩下哪一種 Allow？',
          '要求 MFA 的 Allow，用了 MFA 與沒用 MFA 各是什麼結果？沒有任何生效的 Allow 時，結果叫什麼？',
          '填完後自己展開：Deny 兩種、Allow 三種、MFA 兩種，共 12 種組合，每一種都要恰好落在動作一致的規則裡。',
        ],
        explanation: 'R3 是「沒有 Deny、只有要求 MFA 的 Allow、用了 MFA」→ 允許；R4 是「沒有 Deny、只有要求 MFA 的 Allow、沒用 MFA」→ 拒絕（預設拒絕）。展開後，R1 涵蓋有 Deny 的 6 種組合，R2、R5 各 2 種，R3、R4 各 1 種，合起來剛好 12 種。R4 是預設拒絕而不是明確拒絕：沒有任何陳述擋下這個請求，只是要求 MFA 的那條 Allow 沒有生效，結果回到「一開始的答案是拒絕」，編輯改用 MFA 重新登入就做得到。R3 與 R4 的 Deny 都要選「沒有」：寫成「－」會和 R1 重疊，在「有 Deny、用了 MFA」的組合上一條說允許、一條說明確拒絕，等於說 MFA 能蓋過 Deny。另一個常見的錯誤是把 R4 的 Allow 寫成「－」，也就是「沒用 MFA 一律拒絕」：這和 R2 矛盾，`ReadCovers` 這種沒有條件的 Allow 不看 MFA，編輯只用密碼登入也看得到封面。',
        mistakes: [
          { answer: { ...R3, ...fill('R4', '沒有', '只有要求 MFA 的', '否', 'explicit') }, rule: 'decision.differs', why: '把沒用 MFA 當成明確拒絕；沒有任何陳述擋下這個請求，只是要求 MFA 的 Allow 沒有生效，所以是預設拒絕，改用 MFA 登入就可以。' },
          { answer: { ...fill('R3', '-', '只有要求 MFA 的', '是', 'permit'), ...R4 }, rule: 'decision.contradiction', why: 'R3 的 Deny 寫成「－」，和 R1 在「有 Deny、用了 MFA」的組合上矛盾：MFA 蓋不過 Deny。' },
          { answer: { ...R3, ...fill('R4', '沒有', '-', '否', 'implicit') }, rule: 'decision.contradiction', why: '以為沒用 MFA 就一律拒絕；這和 R2 矛盾，沒有條件的 Allow（例如 `ReadCovers`）不看 MFA。' },
          { answer: { ...R3 }, rule: 'decision.missing', why: '只填了 R3，整條 R4 還沒有填。' },
        ],
      },
      {
        id: 'cld05-x-grants', kind: 'matrix', scenario: 'cld05-identities', title: '身分 × 動作的最小權限矩陣',
        statement: '依「正式帳號裡的五個身分」與燈塔書房的權限原則，替五個身分在七個動作各填一個值：允許、允許但要求 MFA，或留白（不給）。下面的規則是權限原則的條列；規則沒有限制的格子，依最小權限判斷要不要給。',
        rows: [
          { id: 'r-web', label: '書店網站（執行角色）' }, { id: 'r-editor', label: '商品編輯（群組）' }, { id: 'r-ops', label: '值班的維運工程師' },
          { id: 'r-pipe', label: '部署流程（角色）' }, { id: 'r-admin', label: '帳號管理員' },
        ],
        columns: [
          { id: 'c-read', label: '讀取封面圖片' }, { id: 'c-write', label: '上傳與更新封面' }, { id: 'c-orders', label: '讀寫訂單與會員資料' },
          { id: 'c-logs', label: '查看設定、監控與紀錄' }, { id: 'c-deploy', label: '部署新版本' }, { id: 'c-iam', label: '修改 IAM' },
          { id: 'c-delbak', label: '刪除資料庫備份' },
        ],
        values: GRANT,
        rules: [
          { rule: 'count', label: '每個身分至少有一個權限', per: 'row', value: ['A', 'M'], min: 1 },
          { rule: 'count', label: '程式（書店網站、部署流程）的權限不加 MFA 條件', per: 'row', value: 'M', max: 0, lines: ['r-web', 'r-pipe'] },
          { rule: 'count', label: '人（編輯、值班工程師、管理員）的每一個權限都要求 MFA', per: 'row', value: 'A', max: 0, lines: ['r-editor', 'r-ops', 'r-admin'] },
          { rule: 'count', label: '只有一個身分能修改 IAM', per: 'column', value: ['A', 'M'], max: 1, lines: ['c-iam'] },
          { rule: 'cell', label: '帳號管理員修改 IAM，要求 MFA', row: 'r-admin', column: 'c-iam', value: 'M', must: true },
          { rule: 'count', label: '任何身分都不能手動刪除資料庫備份', per: 'column', value: ['A', 'M'], max: 0, lines: ['c-delbak'] },
          { rule: 'count', label: '訂單與會員資料只給一個身分', per: 'column', value: ['A', 'M'], max: 1, lines: ['c-orders'] },
          { rule: 'cell', label: '書店網站要能讀寫訂單與會員資料', row: 'r-web', column: 'c-orders', value: 'A', must: true },
          { rule: 'count', label: '新版本只由一個身分部署', per: 'column', value: ['A', 'M'], max: 1, lines: ['c-deploy'] },
          { rule: 'cell', label: '部署流程要能部署新版本', row: 'r-pipe', column: 'c-deploy', value: 'A', must: true },
          { rule: 'count', label: '書店網站不改封面圖片', per: 'row', value: ['A', 'M'], max: 0, lines: ['r-web'], of: ['c-write'] },
          { rule: 'cell', label: '商品編輯做得到卡片上寫的工作，也符合人登入正式帳號的原則', row: 'r-editor', column: 'c-write', value: 'M', must: true },
          { rule: 'cell', label: '值班的維運工程師做得到卡片上寫的工作，也符合人登入正式帳號的原則', row: 'r-ops', column: 'c-logs', value: 'M', must: true },
        ],
        reference: GRANTS,
        hints: [
          '先把五個身分分成人與程式：程式那兩列不能出現「要求 MFA」，人那三列不能出現沒有 MFA 的「允許」。',
          '再看「修改 IAM」「讀寫訂單」「部署新版本」「刪除備份」四欄：每一欄最多幾個身分？是誰？',
          '剩下的格子問自己：這個身分的工作真的需要它嗎？例如網站要讀封面，值班工程師要不要讀封面？',
        ],
        explanation: '一種填法：書店網站讀取封面與讀寫訂單都是「允許」；商品編輯讀取與上傳封面都是「允許，但要求 MFA」；值班工程師只有查看設定與紀錄（要求 MFA）；部署流程只有部署新版本（允許）；帳號管理員修改 IAM 與查看紀錄（都要求 MFA）；刪除備份這一欄全部留白。檢查的規則只管權限原則一定要成立的事：程式不加 MFA、人一律要求 MFA，以及 IAM、訂單、部署、備份這四欄各由誰負責。書店網站要不要讀封面、編輯要不要能讀封面、管理員要不要查看紀錄，規則沒有限制；依最小權限，工作需要的才給。值班工程師沒有任何修改權限，出事時修正經由部署流程上線，真的要人工操作時走緊急存取。這張表也說明了 MFA 是給人的：程式那兩列寫成「要求 MFA」，請求永遠不會生效；保護程式靠的是角色的暫時憑證與最小權限。',
        mistakes: [
          { answer: { ...GRANTS, 'r-ops|c-logs': 'A' }, rule: 'matrix.count', why: '讓值班工程師查看紀錄時不必用 MFA；人登入正式帳號的每一個權限都要求 MFA，值班時的帳號同樣可能被盜用。' },
          { answer: { ...GRANTS, 'r-pipe|c-deploy': 'M' }, rule: 'matrix.count', why: '替部署流程加上 MFA 條件；它是自動執行的程式，沒有人輸入驗證碼，這條 Allow 永遠不會生效，部署會全部失敗。' },
          { answer: { ...GRANTS, 'r-admin|c-delbak': 'M' }, rule: 'matrix.count', why: '以為管理員就該什麼都能做；備份依保存期限自動到期，任何身分都不能手動刪除，管理員的帳號被盜用時備份才保得住。' },
          { answer: { ...GRANTS, 'r-web|c-write': 'A' }, rule: 'matrix.count', why: '讓書店網站也能改封面；網站只需要讀取，網站被入侵時，多給的寫入權限就能把封面換成惡意的圖片。' },
          { answer: { ...GRANTS, 'r-ops|c-iam': 'M' }, rule: 'matrix.count', why: '讓值班工程師順便能修改權限；能修改 IAM 的人可以替自己加上任何權限，只給帳號管理員一個人。' },
          { answer: { ...GRANTS, 'r-admin|c-iam': '' }, rule: 'matrix.cell', why: '把修改 IAM 也收走了；帳號裡總要有一個身分能建立使用者與調整政策，那是帳號管理員，而且要求 MFA。' },
        ],
      },
      {
        id: 'cld05-x-inventory', kind: 'table', scenario: 'cld05-keys', title: '要輪替與要改用角色的金鑰',
        statement: '依「燈塔書房的存取金鑰清單」與規則庫（以 2026-12-01 為準），列出違反「建立 90 天以內（定期輪替）」的金鑰、違反「只有白鷺雲外部的系統使用存取金鑰」的金鑰（填金鑰 ID，以頓號或逗號分隔，順序不拘），再數出六條規則全部通過的金鑰有幾個。數字欄位只填數字（可以加「個」）。',
        blanks: [
          { id: 'rotate', label: '要輪替的金鑰（違反「建立 90 天以內」）', query: violations(['k-rotate']) },
          { id: 'where', label: '要改用角色或暫時憑證的金鑰（違反「只有白鷺雲外部的系統使用存取金鑰」）', query: violations(['k-where']) },
          { id: 'passing', label: '六條規則全部通過的金鑰（個）', query: { query: 'violations', table: 'keys', rules: ALL_RULES, metric: 'passing', unit: '個' } },
        ],
        hints: [
          '輪替看「建立日期」，不是「最後使用日」：從建立日期數到 2026-12-01，超過 90 天才算違反，剛好 90 天不算。',
          '「用在哪裡」不是「白鷺雲外部的系統」的都違反用途規則，不論擁有者是人還是程式，也不論這把金鑰有沒有用過。',
          '全部通過要六條規則都不違反；最後使用日空白的金鑰，會被「至少用過一次」抓到。',
        ],
        explanation: '要輪替的是 EGK02（376 天）、EGK03（122 天）、EGK04（266 天）、EGK05（153 天）、EGK06（1021 天）、EGK08（183 天）。EGK10 建立於 2026-09-02，到 2026-12-01 剛好 90 天，還在期限內；EGK11 是 82 天。要改用角色或暫時憑證的有七把：EGK03、EGK05、EGK06、EGK07、EGK09 在員工的筆電上，應改用 SSO 登入取得的暫時憑證；EGK04、EGK11 在鷺機上的程式裡，應改用主機的執行角色。六條規則全部通過的只有 EGK01 與 EGK10 兩個：都是白鷺雲外部系統的服務帳號、建立不到 90 天、最近用過。十一把金鑰只有兩把沒有問題，這在實務上很常見；比起每季清一次，更好的方向是讓需要盤點的金鑰越來越少，能改用角色的都改掉。',
        mistakes: [
          { answer: { ...KEYS, rotate: 'EGK02、EGK03、EGK04、EGK05、EGK06、EGK08、EGK10' }, rule: 'value.wrong', why: '把剛好 90 天的 EGK10 也算進去；規則是超過 90 天才違反，EGK10 到 2026-12-01 剛好 90 天。' },
          { answer: { ...KEYS, where: 'EGK03、EGK05、EGK06、EGK07、EGK09' }, rule: 'value.wrong', why: '以為只有員工筆電上的金鑰要換；鷺機上的程式（EGK04、EGK11）更該改用主機的執行角色。' },
          { answer: { ...KEYS, passing: '6' }, rule: 'value.wrong', why: '數的是「不必現在停用」的金鑰；全部通過要六條規則都不違反，太舊或用錯地方的金鑰仍有問題。' },
        ],
      },
      {
        id: 'cld05-x-revoke', kind: 'rules', scenario: 'cld05-keys', table: 'keys', title: '選出「現在就可以停用」的規則',
        statement: '安全小組這週先處理現在就可以停用的金鑰：擁有者不是目前有效的身分、屬於根使用者、從沒用過，或 45 天以上沒用過。仍在使用、只是太舊或用錯地方的金鑰，要先安排輪替或改用角色，直接停用會讓系統中斷，這週不處理。從規則庫選出最多四條規則，讓它們抓到的金鑰恰好是現在就可以停用的金鑰：一把都不漏，也不誤抓仍在使用的金鑰。',
        bank: ALL_RULES,
        reference: ['k-owner', 'k-root', 'k-never', 'k-idle'], max: 4,
        hints: [
          '把「現在就可以停用」拆成四種情況，每一種各找一條規則。',
          '「45 天內用過」遇到空白的最後使用日會跳過；從沒用過的金鑰要靠另一條規則。',
        ],
        explanation: '參考的規則是擁有者是目前有效的身分、根使用者沒有存取金鑰、至少用過一次、45 天內用過，抓到 EGK05、EGK06、EGK07、EGK08、EGK11 五把：EGK05 的擁有者周明哲已經離職（它也 72 天沒用過）；EGK06 屬於根使用者，即使最近還在用也要停用，根使用者的少數操作改由人用密碼加 MFA 登入主控台；EGK07 建立後從沒用過；EGK08 的報表程式 62 天沒用過；EGK11 的 `svc-import` 已經下線、不在名冊上，雖然 32 天前還用過，也已經沒有人負責。只選「45 天內用過」會漏掉 EGK07，因為這條規則跳過空白；少了「根使用者」會放過 EGK06，因為它最近還在用；少了「擁有者」會放過 EGK11。選了「建立 90 天以內」會多抓 EGK02、EGK03、EGK04：它們太舊要輪替，但仍在使用，直接停用會讓物流串接、工程師與書店網站同時中斷。',
        mistakes: [
          { answer: pick('k-owner', 'k-root', 'k-idle'), rule: 'rules.missed', why: '以為「45 天內用過」也會抓到從沒用過的金鑰；最後使用日空白時這條規則會跳過，EGK07 要靠「至少用過一次」。' },
          { answer: pick('k-owner', 'k-never', 'k-idle'), rule: 'rules.missed', why: '以為根使用者的金鑰還在用就不能停；根使用者不該有存取金鑰，EGK06 要停用，它的操作改由人加 MFA 登入完成。' },
          { answer: pick('k-owner', 'k-root', 'k-never', 'k-rotate'), rule: 'rules.extra', why: '以為太舊的金鑰就直接停用；EGK02、EGK03、EGK04 仍在使用，要先輪替或改用角色，直接停用會讓系統中斷。' },
          { answer: pick('k-owner', 'k-root', 'k-never', 'k-idle', 'k-where'), rule: 'rules.too-many', why: '把用途規則也選進來；它會抓到仍在使用的金鑰，而且超過四條的上限。' },
        ],
      },
    ],
  },
};
