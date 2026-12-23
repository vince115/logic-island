# 跨瀏覽器與無障礙驗收計畫（可重複使用；第一次執行 2026-12-08）

> 用途：課程或共用介面的改動上線前後，用同一份清單確認它在 Chromium 以外的引擎、只用鍵盤、減少動態、不同寬度下都能用。這份文件分清楚**自動化**（Playwright 可以重跑的）與**人工**（真機、輔助科技、作業系統設定）兩種檢查；自動化測試通過**不等於**符合 WCAG，本文件不做這種宣稱。

## 1. 現有的自動化涵蓋

- repository 的 E2E（`playwright.config.ts`）只有兩個專案：`desktop-chromium`（1440×1000）與 `mobile-chromium`（iPhone 13 的裝置描述，以 Chromium 執行）。兩者都固定 `reducedMotion: 'reduce'`。
- CI（`trials-ci`）**不跑 E2E**；E2E 在隔離副本或對 Production 執行（[TESTING_STATUS](../handoff/TESTING_STATUS.md)）。
- web-code 課程頁的範例與練習另外在 Vitest 裡以真實的 headless Chromium 驗證（`tests/curriculum-webcode.test.ts`、`tests/webcode-runner.test.ts`）。
- 沒有 axe 之類的自動無障礙掃描；可及名稱、角色、焦點由各 spec 以 `getByRole`、`toBeFocused`、`aria-*` 斷言逐項檢查。

## 2. 矩陣

| 面向 | 自動化（Playwright） | 人工 |
|---|---|---|
| 引擎 | Chromium（repository 的兩個專案）；Firefox、WebKit（§3 的設定，Playwright 自帶的建置，不是品牌瀏覽器） | 品牌的 Safari、Firefox、Edge；真機的 iOS Safari、Android Chrome |
| 只用鍵盤 | spec 裡以 `keyboard.press` 走過的流程（Tab、Enter、方向鍵、Home／End、Escape）與 `toBeFocused` | 一個人只用鍵盤走完一堂課（課程頁、練習、測驗、完成）、側欄與課綱 |
| 焦點 | `toBeFocused`、對話框的焦點移入與歸還（例：IXD04 的 `showModal()`） | 焦點外框在淺色／深色主題都看得見；焦點順序與視覺順序一致 |
| 可及名稱 | `getByRole(..., { name })`、`aria-describedby`、`role="img"` 的文字版 | VoiceOver（macOS、iOS）、NVDA（Windows）、TalkBack（Android）讀出的內容與順序 |
| 減少動態 | Playwright 的 `reducedMotion: 'reduce'` 模擬；IXD11 的頁面層級模擬 | 作業系統的「減少動態」設定（macOS、iOS、Windows、Android） |
| 響應式 | 320、375、390、768、1440 px 的不溢出檢查（各 spec 的 `noOverflow`）；web-code 的預覽寬度 | 真機的旋轉、軟體鍵盤、瀏覽器縮放 200％／400％ 的重排 |
| 深色主題 | spec 的 `colorScheme: 'dark'` 與對比計算（4.5:1） | 強制色彩（Windows High Contrast）、系統的對比增強 |

## 3. 怎麼執行（Firefox 與 WebKit）

在**隔離副本**執行（不要在工作目錄；Playwright 會寫報告與暫存）。副本裡放一個設定檔（不提交，避免 CI 或其他人誤用）：

```ts
// playwright.xb.config.ts（隔離副本）
import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', fullyParallel: true, retries: 0, workers: 4,
  use: { baseURL: 'https://logic-island-psi.vercel.app', reducedMotion: 'reduce', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    // 專案名稱保留 desktop-／mobile- 前綴：spec 依名稱分桌機與手機
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 1000 } } },
    { name: 'desktop-webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile-webkit', use: { ...devices['iPhone 13'] } },
  ],
});
```

- 瀏覽器：`node node_modules/@playwright/test/cli.js install firefox webkit`（版本跟著 lockfile 的 Playwright）。
- 選擇的 spec：`e2e/webcode-lessons.spec.ts`、`e2e/case-analysis.spec.ts`、`e2e/curriculum.spec.ts`、`e2e/navigation.spec.ts`、`e2e/case-board-hydration.spec.ts`（課程頁、練習、課綱、側欄與導覽；3D 的 spec 依賴 Chromium 的 WebGL 與像素比對，不在這個矩陣）。
- 引擎層級：web-code 的範例與練習可以在 Firefox、WebKit 重跑 `tests/curriculum-webcode.test.ts`，做法是讓 `tests/support/webcode-browser.ts` 以環境變數選引擎（只在副本修改；傳統捲軸的那一組只對 Chromium 有意義）。
- 2026-12-09 起，跨引擎的輸入、WebKit 的引擎訊息與只有 Chromium 才有的測試工具都在 `e2e/browser-input.ts`（§6），**不必再修改 spec**；副本只需要上面的設定檔。
- 每一次執行用自己的輸出目錄（`--output <資料夾>`）：Playwright 每次執行會先清空輸出目錄，接著跑的第二次會刪掉第一次失敗的 trace 與截圖（§6.4 的執行 C 就因此遺失了 trace）。重的 spec 一次只跑一組，並記錄 worker 數。

### 3.1 判讀失敗

先分成兩類，再決定要不要修：

| 類別 | 例子 | 處理 |
|---|---|---|
| 測試工具只支援 Chromium | `context.grantPermissions(['clipboard-write'])`（WebKit：Unknown permission）、`newCDPSession`（CDP 只有 Chromium） | 不是產品缺陷；記錄，必要時讓該測試在非 Chromium 專案略過，**不**改產品 |
| 產品在該引擎的行為不同 | 版面溢出、焦點不移動、事件沒有觸發、樣式不支援 | 用最小的頁面重現，修產品，並在 spec 加上能在 Chromium 也抓到的斷言 |

## 4. 第一次執行的結果（2026-12-08，Production `b9aeed6`）

沒有執行的項目在 §5。

### 4.1 Firefox：沒有執行

Playwright 的 Firefox 在本機的沙箱裡啟動失敗（`Could not find profile folder`）。這次沒有關掉沙箱來跑它，所以 Firefox 的結果是**沒有資料**，不是「通過」。下一次在允許 Firefox 建立設定檔的環境重跑 §3。（2026-12-12 的做法與結果見 §7。）

### 4.2 WebKit 的 E2E（`desktop-webkit`、`mobile-webkit`，對 Production）

§3 的五個 spec，442 項：**379 passed／61 failed／2 skipped**（第一次執行，Playwright 1.64.1 自帶的 WebKit）。

副本裡另外做了四項只影響測試、不影響產品的調整，否則失敗會被雜訊淹沒（都沒有提交）：

- console 的守門只對 WebKit 略過三種引擎訊息：導覽時中止的 `?_rsc=` 預先載入、導覽時中止的 `_next/static` chunk（WebKit 都回報成「due to access control checks」），以及 WEB03 沙箱預覽裡的圖片與影片被 CSP 擋下（WebKit 把它記在頁面上，Chromium 記在 `about:srcdoc`）。略過的則數記在每個測試的附註裡。
- `typeKeys` 在 WebKit 對已取得焦點的 `select` 改用 `selectOption`（在 Playwright 的 WebKit 裡，對已取得焦點的選單逐字輸入選項名稱不會選到它）。
- 需要 CDP 的節流與 `clipboard-write` 權限在 WebKit 略過（§3.1 的第一類）。
- 「所有完整教材不水平溢出」在 WebKit 給 900 秒（Chromium 180 秒）：WebKit 走完全部課程頁比較慢，檢查本身不變。

61 項失敗的分類：

| 類別 | 測試（桌機＋手機） | 項數 | 判斷 |
|---|---|---|---|
| **產品缺陷：web-code 的焦點檢查在 WebKit 一律失敗** | `webcode-lessons` 的「每個練習的起始內容未通過，填入參考解答後全部通過」：IXD04、IXD05、IXD08、IXD09、IXD14、WEB13、WEB15、FE01、FE07、FE12、FE13、FE15、RWD11、RWD12、MOB02、MOB05、MOB11；IXD 的進階 HTML 片段與挑戰；FE15 第五關的測試頁 | 40 | 見 §4.4。正確的解答被判為不通過，學習者在 Safari 與所有 iOS 瀏覽器上會被卡住 |
| 產品在 WebKit 的行為不同（待修或待判斷） | RWD10（`sizes` 的練習在改變寬度之後選到的圖片不同） | 2 | 引擎選圖的時機不同；要以最小頁面重現後再決定改練習或改檢查 |
| macOS 的鍵盤慣例 | WEB02（Tab 離開編輯區後的焦點）、D05 與 A11／A12（方向鍵切換步驟）、UI12（方向鍵切換狀態）、IXD14 與 UI15 綜合專題的「重來」 | 12 | WebKit 依 macOS 的預設：從文字欄位按 Tab 會跳過按鈕（要 Option＋Tab），按一下按鈕不會讓它取得焦點（以 `zz-wk-focus` 探測確認）。Safari 使用者開了「按 Tab 鍵以反白顯示網頁上的每個項目」就和 Chromium 相同；不是產品缺陷，但頁面要避免**依賴**「按一下按鈕之後焦點在按鈕上」 |
| 引擎的雜訊 | WEB03（手機）與「所有完整教材不水平溢出」（手機） | 2 | WebKit 自己的媒體控制圖示在沙箱預覽裡載入失敗（`Button failed to load, iconName = pip-placard … blob:null/…`），被 console 守門擋下。重跑溢出檢查時本體全部通過，只有這種訊息；不是版面問題 |
| 測試工具 | SA03（桌機：第一次失敗，重跑 2／2 通過，是測試在練習板水合之前輸入的時序）、練習載入失敗的模擬（`page.route` 沒有攔下已預先載入的 chunk，WebKit 照常水合，所以「失敗時的提醒」沒有出現）。另外，重跑時 SA03 在手機失敗（第一次執行通過）：測試以 `locator.focus()` 而不是點按取得焦點，WebKit 的觸控模擬不接受之後的輸入；改成 `tap()` 之後 2／2 通過 | 3 | 不是產品缺陷；練習載入失敗時 WebKit 的實際行為因此**沒有**驗證 |
| 沒有分類 | MOB04 的指標步驟（只在 `mobile-webkit` 失敗，桌機 WebKit 通過）、MOB09 的 Service Worker 模擬（`mobile-webkit` 逾時） | 2 | 需要重現；先記為未知，不算通過 |

（每一列的項數是桌機與手機分開算：40 ＝ 17 堂課 × 2 ＋ 進階片段、挑戰與 FE15 測試頁各 × 2；合計 40 ＋ 2 ＋ 12 ＋ 2 ＋ 3 ＋ 2 ＝ 61。）

### 4.3 WebKit 的引擎層級（`tests/curriculum-webcode.test.ts`）

讓 `tests/support/webcode-browser.ts` 以環境變數改用 WebKit（只在副本），全部範例與練習：**147 passed／22 failed**。

- 20 項是 §4.4 的焦點問題：例子或參考解答的檢查回報「目前沒有元素取得焦點」（UI12、UI14、IXD04、IXD05、IXD08、IXD09、IXD14、WEB04、WEB13、WEB15、FE01、FE07 等）。
- UI07 的常見錯誤（`keep-all` 讓中文不能換行）在 WebKit **通過**：WebKit 在這個寬度的換行結果和 Chromium 不同，這個常見錯誤在 WebKit 沒有被抓到。
- WEB13 的常見錯誤（`keydown` 沒有檢查 `event.key`）在 WebKit 通過：同一個焦點問題讓「按 Tab 經過會切換」的步驟沒有發生。

### 4.4 焦點缺陷的原因與修法

（**2026-12-12 已修正**，FIX-FOCUS，照下面最後一段的方向；結果見 §8。）

web-code 的檢查在一個看不見的沙箱 iframe 裡執行（`src/lib/webcode/frame.ts` 的 `runFrameJob`，`sandbox="allow-scripts allow-forms"`，沒有 `allow-same-origin`，所以是不透明來源）。檢查步驟以 `element.focus()` 模擬 Tab、點按與輸入，再讀 `document.activeElement`。

在副本以最小頁面探測（`zz-wk-frame-focus` 系列）：

- WebKit 不讓不透明來源的沙箱 iframe 在**沒有使用者手勢**時以 `focus()` 取得焦點；同樣的頁面在 Chromium 可以。
- 在真正的點按之後約 1 秒內（同步與 300 ms）`focus()` 有效，1.5 秒之後無效。檢查在學習者按下「檢查」之後非同步地建立 iframe、等它回報就緒，常常超過這個時限。
- 父頁面先呼叫 `frame.focus()` 沒有幫助（試過，副本的 Vitest 仍是 22 項失敗，已放棄，沒有進 repository）。

修法要在**不放寬沙箱**的前提下做：在檢查的執行環境裡維護一個「虛擬焦點」（harness 自己記錄 Tab、點按與輸入讓哪個元素取得焦點，`focus` 檢查讀這個值；瀏覽器真的給了焦點時兩者一致），只在 `document.activeElement` 沒有跟上時用它。這會改 web-code 的檢查引擎（`src/lib/webcode/harness.ts`），所以另開一個任務處理，並在 WebKit 重跑 §4.2 與 §4.3 確認；在那之前列為 [KNOWN_ISSUES](../handoff/KNOWN_ISSUES.md) 的 P1。


## 5. 沒有執行、不能宣稱的項目

- 真機（iOS Safari、Android Chrome）：本環境沒有真機。UI 島的設計面板、IXD 的對話框與指標操作都**沒有**在真機驗證（[KNOWN_ISSUES](../handoff/KNOWN_ISSUES.md) P2）。
- 輔助科技：VoiceOver、NVDA、TalkBack 都沒有測；可及名稱只以 DOM 斷言檢查。
- 作業系統設定：減少動態、強制色彩、文字放大只以 Playwright 模擬或完全沒有測。
- 品牌瀏覽器：Playwright 的 Firefox、WebKit 是它自己的建置，不等於使用者安裝的 Firefox、Safari。
- WCAG：以上任何結果都**不構成** WCAG 2.x 符合性的聲明；需要人工稽核（含輔助科技）才能做這種聲明。

## 6. 跨瀏覽器的輸入轉接與第二次執行（2026-12-09，`test/browser-neutral-input`）

§4.2 在副本裡做的測試調整，現在改成提交的程式 `e2e/browser-input.ts`，五個 spec（`webcode-lessons`、`case-analysis`、`curriculum`、`navigation`、`case-board-hydration`）都用它。**Chromium 的行為不變**：同樣的按鍵事件（DevTools protocol）、沒有任何過濾、沒有略過（§6.4 的執行 A、C 都沒有任何轉接的附註）。`playwright.config.ts` 仍只有 Chromium 的兩個專案，CI 不跑 E2E。

和 §4.2 的副本調整不同的地方：

- `select` 的逐字選取：美式鍵盤上的字元在 WebKit 也送真的按鍵；只有中文、全形括號這類字元才改用 `selectOption`，並在測試上記 `keyboard-not-covered`（§4.2 是 WebKit 一律 `selectOption`、沒有記錄）。
- 導覽中止的三種訊息只在頁面**正在導覽**時才不算（§6.2）；§4.2 是不論何時都略過。
- 「所有完整教材不水平溢出」在 Chromium 以外給 600 秒（§4.2 給 900 秒）；依據是 §6.4 的量測。

### 6.1 每個工具在各引擎做什麼

| 工具 | Chromium | WebKit、Firefox | 測試報告 |
|---|---|---|---|
| `typeKeys(page, text)`：對取得焦點的元素逐字送出按鍵 | 每個字元一個 DevTools protocol 的按鍵事件（任何字元，含中文） | Playwright 自己的鍵盤：只有美式鍵盤上的字元會送出真的按鍵事件（keydown、keypress、input）；其他字元 Playwright 只會插入文字、沒有按鍵事件，`select` 不理會。所以文字裡有這種字元時**什麼都不送**並回傳 `false`，由呼叫的地方決定 | — |
| `pickByTyping(page, select, typed, value)`：以逐字輸入（type-ahead）選選項 | 同上，必定是鍵盤 | 美式鍵盤的字元：真的鍵盤輸入；其他（中文選項名稱、全形括號）：改用 `selectOption`，並在測試上記一筆 `keyboard-not-covered`。WebKit 另有一種情況也這樣做：只輸入空白之前的字會停在別的選項（例如從「請選擇」輸入「Cloud Run functions」，會停在「Cloud DNS」）。WebKit 的空白鍵不算逐字輸入的一部分，macOS 上是打開系統的選單，Playwright 的按鍵送不到那裡；使用者接著用方向鍵與 Return 就能選到（2026-12-14 以系統的 WebKit 確認，TESTING_STATUS〈CLD-3b〉） | 附註 `keyboard-not-covered` |
| `notKeyboard`、`notCovered` | 不會用到 | 記錄沒有用鍵盤做的步驟、沒有檢查的項目與原因 | 附註 `keyboard-not-covered`、`not-covered` |
| `chromiumOnly(page, tool)`：測試需要只有 Chromium 才有的工具 | 照常執行 | 以理由略過整個測試：CPU 節流（`Emulation.setCPUThrottlingRate`）、`page.route` 攔下已預先載入的 chunk（WebKit 攔不到，§4.2） | 略過，理由寫在報告 |
| `trackNavigation(page)`：記錄頁面是否正在導覽 | 照常呼叫，沒有作用（Chromium 沒有引擎訊息規則） | 從主框架的導覽請求到新頁面的 `load` 事件之間算「正在導覽」；沒有呼叫它的頁面，§6.2 第 1–3 條永遠不適用 | — |
| `isSiteConsoleError`、`isSitePageError`：console 守門 | 與之前相同（只排除預覽頁自己的訊息：`about:srcdoc`；2026-12-15 起 WebKit 的預覽頁網址是 `data:text/html`，一樣排除） | 另外排除 §6.2 列出的 WebKit 訊息，每一則都記在測試上 | 附註 `engine-noise` |

**`selectOption` 不是鍵盤覆蓋。** 標了 `keyboard-not-covered` 的步驟，在那個引擎只驗證了「選到這個值之後」的行為；逐字選取在那個引擎沒有驗證。鍵盤的覆蓋仍以 Chromium 為準。

### 6.2 WebKit 的引擎訊息（逐字比對）

以 Playwright 1.64.1 的 WebKit 對 Production 量到的五種訊息，比對文字、種類（console 或未捕捉的錯誤）與來源網址；其他訊息仍然讓測試失敗：

1. **導覽中止的 RSC 預先載入**（未捕捉的錯誤）：`Fetch API cannot load https://<同一個網域>/…?_rsc=… due to access control checks.`。WebKit 把被中止的同網域 fetch 回報成存取控制失敗。Playwright 的 WebKit 在 `https:` 的冒號切開這則訊息（`name` 是前半），所以比對 `name: message`。**只在正在導覽時**。
2. **導覽中止的 script chunk**（console，沒有來源網址）：`Cannot load https://<同一個網域>/_next/static/immutable/chunks/<名稱>.js due to access control checks.`。**只在正在導覽時**。
3. **導覽中止的 worker script**（未捕捉的錯誤）：`Cannot load https://<同一個網域>/_next/static/immutable/chunks/turbopack-worker-<名稱>.js due to access control checks.`。**只在正在導覽時**。
4. **web-code 預覽自己的 CSP 擋下範例圖片與媒體**（console，沒有來源網址）：`Refused to load https://<同一個網域>/… because it does not appear in the img-src|media-src directive of the Content Security Policy.`。Chromium 記成來自 `about:srcdoc`，本來就不算。
5. **WebKit 自己的媒體控制圖示**（console，沒有來源網址）：`Button failed to load, iconName = <名稱>-placard, … src = blob:null/…`，出現在沙箱預覽的 `<video>`。

**靜態站的網址（2026-12-16 補上）**：正式站改為靜態輸出（Cloudflare）之後，同樣的中止有兩個地方不同。其餘條件不變：同一個網域、只在正在導覽時、整則訊息逐字比對。

- **先問頁面本身**：靜態輸出的預先載入，會先用 `HEAD` 請求連結的頁面，網址沒有 `?_rsc=`：`Fetch API cannot load http(s)://<同一個網域>/<頁面> due to access control checks.`。`<頁面>` 只限量到的四種：`/curriculum/<課>`、`/regions/<群島>`、`/learn/<實驗>`、`/?island=<島>`。
- **程式檔的目錄**：`/_next/static/chunks/`，沒有 `immutable/`；第 2、3 條兩種都比對。

規則在 `e2e/engine-noise.ts`。`tests/engine-noise.test.ts` 證明別的網域、不在導覽時的失敗、404、網站自己的 JavaScript 錯誤與其他網址仍然讓測試失敗，Chromium 與 Firefox 沒有這些規則。

第 1–3 條限定在導覽中的依據（2026-12-09，桌機 1440×1000 與 iPhone 13 各走一次全部 318 堂完整教材，一個 worker、沒有其他測試在跑）：

- 5,996 則 RSC 中止、14 則 chunk 中止、3 則 worker 中止，**全部**出現在下一個 `page.goto` 開始後 1–692 ms、`goto` 回傳之前。
- 同一段時間所有失敗的 `_next/static` 請求（桌機 21、手機 27）錯誤都是 `cancelled`，沒有其他原因。
- 第 4、5 條的訊息全部出現在頁面停住之後（來自沙箱預覽），所以不限定。

同樣的文字如果出現在頁面停住的時候（例如練習的程式真的載入失敗，MIS-3a 處理的情況），守門照樣失敗。

### 6.3 沒有辦法、所以記為不支援的互動

- WebKit、Firefox 對 `select` 以中文逐字選取：Playwright 的公開 API 送不出這種按鍵事件（只有 Chromium 的 DevTools protocol 可以）。真正的 Safari 使用者以輸入法在 `select` 上逐字選取的行為**沒有**驗證。
- macOS 上對收合的 `select` 按方向鍵：三種引擎都不改變選項（macOS 的慣例是打開選單），所以不能拿方向鍵代替逐字選取。
- 剪貼簿讀回：Playwright 只在 Chromium 給剪貼簿權限；WebKit 仍按「複製」並檢查狀態訊息，讀回內容記為 `not-covered`。
- 練習的程式載入很慢或失敗時的行為：故障注入需要 Chromium（CPU 節流、`page.route`），在 WebKit 略過，**沒有**驗證。
- Firefox：本機沙箱裡無法啟動（§4.1），沒有資料。（之後已能執行，見 §7。）

### 6.4 第二次執行的結果

五個 spec 共 454 項（比 §4.2 多 12 項，是之後發布的課），Playwright 1.64.1，4 個 worker，世界旗標的環境變數不設（Production 是旗標關的建置），一次只跑一組。Production 是 main `c077683`；執行 C、D 時已部署只改文件的 `0765e42`。

| 執行 | 引擎 | 轉接的版本 | passed／failed／skipped | 附註 |
|---|---|---|---|---|
| A | Chromium（桌機＋手機） | 第一版 | 451／0／3 | 沒有轉接的附註 |
| B | WebKit（桌機＋手機） | 第一版（不限定導覽、沒有 chunk 規則、溢出檢查 180 秒） | 388／59／7 | `keyboard-not-covered` 1,366 則（70 個測試）、`engine-noise` 6,037 則、`not-covered` 3 則 |
| C | Chromium | 最終版 | 449／2／3 | 沒有轉接的附註 |
| D | WebKit | 最終版 | **390／57／7** | `keyboard-not-covered` 1,366 則（70 個測試）、`engine-noise` 4,708 則（RSC 4,645、chunk 9、CSP 30、圖示 24；worker 0）、`not-covered` 3 則 |

「所有完整教材不水平溢出」的時限：這個測試逐頁走完 318 堂，時限是整個迴圈的時間，不是速度檢查（沒有任何斷言量頁面多快）。
- 執行 A：Chromium 75–80 秒。
- 執行 B：WebKit 在 180 秒時桌機剛走完（之後被 chunk 中止的訊息擋下）、手機還差幾堂就逾時。
- §6.2 的單獨走一次（1 個 worker）：WebKit 桌機 80 秒（每頁中位數 229 ms）、iPhone 13 300 秒（每頁中位數 989 ms）。
- 所以 Chromium 維持 180 秒，其他引擎給 600 秒（最慢一次的兩倍）。這是 Playwright 的 WebKit 在 macOS 上模擬 iPhone 的速度，**不代表** iOS Safari 的速度。

執行 D 的 57 項失敗，對照 §4.2 的 61 項：

| 類別 | §4.2 | D | 說明 |
|---|---|---|---|
| 產品缺陷 P1-40：web-code 的焦點檢查在 WebKit 一律失敗 | 40 | 40 | 同樣的 20 個測試 × 2。其中 WEB15、FE01 在手機這次停在更前面一步（起始內容的「檢查」沒有結果），原因是下面「水合之前的操作」；之後的步驟仍會遇到 P1-40 |
| 產品在 WebKit 的行為不同：RWD10 | 2 | 2 | 不變 |
| macOS 的鍵盤慣例 | 12 | 12 | 不變（WEB02、D05、A11／A12、UI12、兩個綜合專題的「重來」） |
| 引擎的雜訊 | 2 | 0 | 改由 §6.2 的規則記錄，不再讓測試失敗 |
| 測試工具 | 3 | 0 | SA03：測試在練習板的控制項啟用之前輸入（探測：檢查鈕出現時欄位停用 16／16；不等待時輸入遺失 8／8，等待啟用後保留 8／8），改成先等欄位啟用，沒有刪掉斷言。練習載入失敗的模擬：改成明確略過（`chromiumOnly`，2 項） |
| 沒有分類 | 2 | 1 | MOB09（手機逾時）。MOB04 這次通過，但 §4.2 與執行 B 都失敗，仍記為**沒有分類**，不算修好 |
| **新的**：水合之前的操作遺失（產品缺口） | — | 1 | A08–A10（手機）：測試在水合之前填入「資料」，水合之後欄位回到預設值，只有後填的「目標」留下（預設資料加上目標 11 正好得到失敗訊息裡的「1 4」）。見 §6.5 |
| **新的**：一次網路傳輸停頓（不是產品程式） | — | 1 | 「無障礙」測試（桌機）超過 30 秒 0.2 秒：其中 `/curriculum/recursion-basics` 一頁的 HTML 第一個位元組 31 ms 就到，內容卻花了 12.3 秒才收完（CDN `HIT`、壓縮後 40 KB）；同一個測試的其他 28 頁中位數 37 ms、最長 139 ms，事後單獨取這一頁 0.16 秒。測試的時限沒有改 |

（合計 40 ＋ 2 ＋ 12 ＋ 1 ＋ 1 ＋ 1 ＝ 57。）

執行 C 的 2 項失敗（Chromium，桌機與手機各 1）：`navigation.spec` 的「AI 群島入口」，在首頁按「AI 人工智慧群島」之後 5 秒內網址沒有變成 `/regions/ai`。執行 A 通過，這段的程式在兩次執行之間沒有改（轉接只動了同一個檔案裡的剪貼簿步驟）。執行 C 的 trace 被接著開始的執行 D 清掉（§3），所以另外以 Chromium 探測：

- 桌機 34 次中有 5 次，從按下到網址改變花了 3.7–4.5 秒；手機 6 次都在 0.2 秒內。
- 慢的那幾次，`/regions/ai` 的請求都在按下後約 90 ms 內送出並收到回應（第一個位元組 ≤ 48 ms，CDN `HIT`）；主執行緒沒有忙（按下後一個 0 ms 計時器只晚 1–4 ms）。
- 慢的那兩次（有記錄的）按下時，首頁自己的 7 個 script chunk 還在載入。推測導覽在等其中某個 chunk，**還沒有確認**是哪一個。

這是 Production 既有的延遲，不是這次的改動造成的；測試的等待時間沒有加長（加長就看不到它了）。見 §6.5。

### 6.5 要另外處理的發現（這次沒有修）

1. **水合之前的操作會遺失**（產品缺口，[KNOWN_ISSUES](../handoff/KNOWN_ISSUES.md) P2）。視覺化的「自己試試」欄位與 web-code 練習的「檢查」鈕在水合之前就可以操作：
   - A08 在水合之前填入的資料被預設值蓋掉。
   - FE01 在手機 WebKit 的 5 次探測（每次全新的 context）中，有 2 次載入後立刻按「檢查」，15 秒內沒有結果。
   - 個案練習板已經用 MIS-3a 的做法處理（載入前停用並說明原因），這兩種元件還沒有。
   - 測試沒有改成等待水合，否則會蓋住這個缺口。
2. **首頁到 `/regions/ai` 的導覽偶爾要 3.7–4.5 秒**（Chromium 桌機 5／34，KNOWN_ISSUES P2）。要找出導覽在等哪個 chunk。
3. MOB09（手機逾時）、MOB04（時好時壞）仍待重現與分類。
4. P1-40（焦點）與 RWD10 不變，仍在 KNOWN_ISSUES。

### 6.6 不能宣稱的事

- 這次的結果**不代表** WebKit 相容：57 項失敗中 40 項是學習者會遇到的產品缺陷（P1-40）。
- 標了 `keyboard-not-covered` 的 1,366 個步驟只驗證了選到值之後的行為，不算鍵盤覆蓋。
- §5 的項目（真機、輔助科技、作業系統設定、品牌瀏覽器、WCAG）仍然沒有執行。

## 7. 第三次執行：Firefox 的第一份結果，與新的課程和引擎（2026-12-12）

只補 §4、§6 之後新增的部分：機器學習島的探索器、系統分析島的建模編輯器（MD2–MD5）、個案練習板的新課，加上世界地圖（旗標開）與導覽。判讀規則照 §3.1、§6.2。**這次沒有重跑** `webcode-lessons`、`curriculum`、`case-board-hydration`，所以 §6.4 的 57 項仍是那時候的結果；UX 島的互動只涵蓋到個案練習板與 UX02 的建圖。

只做評估：沒有改 `playwright.config.ts`、CI、repository 裡的測試或任何斷言。

### 7.1 執行方式

- 對**本機**的 Production build（旗標 `LOGIC_ISLAND_REGIONAL_WORLD=1`），不是 Vercel Production；Playwright 1.64.1、3 個 worker、`reducedMotion: 'reduce'`。
- 機器學習課程用分支 `ml/7-decision-trees`（`17f5a37`，ML01–ML13）的 build；其餘用 main `ab60ab0`（#187 之後）的 build。
- Firefox（1440×1000）、WebKit（桌機 1440×1000 與 iPhone 13 的裝置描述），Chromium 桌機與手機跑同樣的 spec 作對照。
- Firefox 的啟動：把它的 `HOME` 與 `CFFIXED_USER_HOME` 指到一個空的暫存資料夾、`PLAYWRIGHT_BROWSERS_PATH` 指回原本的安裝位置，就不再出現 §4.1 的 `Could not find profile folder`。沙箱沒有關，也沒有下載任何東西。

### 7.2 結果（repository 的測試，原樣）

每格是 passed／failed／skipped 與秒數。

| spec | Firefox 桌機 | WebKit 桌機 | WebKit 手機尺寸 |
|---|---|---|---|
| `ml-lessons`、`phone-controls`（ML 的項目） | 48／0／0，29 秒 | 48／0／0，30 秒 | 48／0／0，36 秒 |
| `case-analysis` | 65／0／0，61 秒 | 64／**1**／0，73 秒 | 64／**1**／0，76 秒 |
| `model-diagram` | 1／**12**／0，20 秒 | 1／**12**／0，15 秒 | 1／**12**／0，16 秒 |
| `regional-world` | 21／0／4，17 秒 | 19／**2**／4，15 秒 | 19／**2**／4，14 秒 |
| `home-databases` | 7／0／0，10 秒 | 7／0／0，14 秒 | 6／0／1，5 秒 |
| `navigation` | 16／0／0，65 秒 | 16／0／0，78 秒 | 14／0／2，6 秒 |
| `island-interactions` | 4／0／1，5 秒 | 4／0／1，4 秒 | 4／0／1，4 秒 |

Chromium 對照：`ml-lessons`、`phone-controls` 的 ML 項目桌機與手機各 48／0／0；其餘六個 spec 桌機 126／0／5、手機 123／0／8。

### 7.3 失敗的分類

| 類別 | 失敗 | 判斷 |
|---|---|---|
| **產品在 WebKit 的行為不同** | `case-analysis`「供應鏈的逐週探索器」：下拉選單 35 px，應該至少 44 px（桌機、手機尺寸） | 見 §7.4，會影響許多頁面 |
| 測試工具只支援 Chromium | `model-diagram` 12 項（三個專案都一樣）：`newCDPSession` | 這個 spec 用自己的 `typeKeys`，沒有用 `e2e/browser-input.ts`。見 §7.5 |
| 引擎的雜訊 | `regional-world` 2 項：導覽中止的 `_rsc` 預先載入 | 符合 §6.2 第 1 條；這個 spec 的守門（`world-helpers.ts`）沒有用 `browser-input.ts` |

### 7.4 WebKit 的下拉選單不理會 `min-height`

`select` 只要有自訂的字級、框線或背景，Playwright 的 WebKit 就不套用 `min-height`（最小頁面重現：`min-height: 44px; font-size: 16px` 的選單在 Chromium、Firefox 是 44 px，在 WebKit 是 23 px）。加上 `height: 44px` 或 `appearance: none` 就回到 44 px。390 px 寬量到的實際高度：

| 頁面 | Chromium、Firefox | WebKit |
|---|---|---|
| SA09（建模編輯器） | 44 | 23 |
| SA06（建模編輯器） | 44 | 27 |
| UX01、MIS07（個案練習板） | 44 | 35 |
| ML09、ML13（探索器） | 40 | 35 |

按鈕與文字欄位在三種引擎的高度相同。iOS Safari 是否一樣**沒有**驗證（§5）。這次沒有修；由 UX 線處理。

### 7.5 建模編輯器：在副本裡換成 `browser-input.ts` 的輸入

在副本把 `model-diagram` 的選取改成 `pickByTyping`、三個檔案的 console 守門改成 `isSiteConsoleError`、`isSitePageError` 與 `trackNavigation`（§6.2 的 chunk 規則另外接受本機 build 的 `_next/static/chunks/` 路徑），斷言不變，沒有提交：

| | Firefox 桌機 | WebKit 桌機 | WebKit 手機尺寸 | Chromium 桌機 |
|---|---|---|---|---|
| `model-diagram` | 13／0，45 秒 | 12／**1**，39 秒 | 12／**1**，41 秒 | 13／0，29 秒 |
| `regional-world`、`home-databases` | — | 28／0／4 跳過，22 秒 | 27／0／5 跳過，17 秒 | — |

- 剩下的 1 項是 SA08：選多重性「1」時選單停在「（不寫）」。原因是**測試打字太快**：WebKit 把同一個選單在約 1 秒內收到的按鍵接成一個字串，而這個選單剛被前一條關係用過。在副本裡每次選取前等 1.1 秒，桌機 WebKit 就通過（33 秒；手機尺寸沒有重跑）。
- **不算鍵盤覆蓋**：Firefox 1,003 個、WebKit 各 908 個步驟因為選項是中文而改用 `selectOption`（`keyboard-not-covered`，§6.1）。

### 7.6 機器學習引擎在三種瀏覽器的數字

引擎只用加減乘除與開根號（見 [ML0](../curriculum/ML0_MACHINE_LEARNING_CAPABILITY.md)），這次直接比對：ML01–ML13 共 99 個檢視，頁面的文字與 SVG 座標在 Firefox、WebKit、Chromium 的**預設設定**下逐字相同。改過設定之後的數字沒有比對。

### 7.7 後續與不能宣稱的事

- 下拉選單的高度（§7.4）：UX 線。`model-diagram.spec.ts` 改用 `browser-input.ts`（§7.5）：SA 線。
- Firefox 可以每週或發布前手動跑一次；不建議現在加進必要的 CI 檢查。
- 這次的 WebKit 是 Playwright 在 macOS 上的建置，**不是** Safari，「手機尺寸」也**不是** iPhone；Firefox 同理。§5 的真機、輔助科技與 WCAG 仍然沒有執行。P1-40（web-code 的焦點檢查）這次沒有重跑。

## 8. 第四次執行：焦點修正（FIX-FOCUS）前後的 WebKit 與 Firefox（2026-12-12，`fix/focus`）

P1-40 的修正照 §4.4 的方向做，範圍比原本大：焦點整個留在框架裡，所以預覽也不再拿走學習者的焦點（KNOWN_ISSUES）。這一節比較兩個本機的 Production build：修正前是 #204 的程式（`112b3e7`，388 堂），修正後是 `fix/focus`。執行方式照 §7.1；沒有改 `playwright.config.ts` 與 CI。

### 8.1 引擎層級：每一堂 web-code 課的檢查

`tests/curriculum-webcode.test.ts` 的「examples hold…」（94 堂：範例的檢查成立、起始內容不通過、參考解答通過、常見錯誤被抓到），只在副本換瀏覽器。

| | 修正前失敗 | 修正後失敗 | 剩下的 |
|---|---|---|---|
| WebKit | 24 | **2** | RWD10、UI07（§4.2、§4.3 的既有差異，和焦點無關） |
| Firefox | 17 | **4** | MOB06、RWD07、RWD09、RWD11（KNOWN_ISSUES；修正前同樣失敗，和焦點無關） |

Firefox 的焦點問題以前沒有記錄：修正前 DSY07、FE12、FE13、IXD04、IXD08、IXD09、IXD14、MOB02、MOB05、MOB11、UI12、UI14、WEB13 也會失敗。

### 8.2 課程頁：`webcode-lessons` 與 `preview-focus`

| | `webcode-lessons`（134 項）修正後 | `preview-focus`（7 項）修正前 | `preview-focus` 修正後 |
|---|---|---|---|
| Chromium 桌機＋手機 | 全部通過 | 12／14 失敗 | 28／28（重複 2 次） |
| Firefox 桌機 | 2 失敗 | 5／6 失敗（1 略過） | 18／18（重複 3 次，另略過 3） |
| WebKit 桌機 | 7 失敗 | 通過（見下） | 12／12（重複 2 次，另略過 2） |
| WebKit 手機尺寸 | 9 失敗 | 通過（見下） | 12／12（重複 2 次，另略過 2） |

- 略過的是 CPU 降速（只有 Chromium 有）。`preview-focus` 的控制組是修正前的建置：Chromium 與 Firefox 開啟 FE12、FE15 時預覽拿走焦點並捲動頁面（Firefox 10,401、20,736 px）。WebKit 修正前也通過，因為沒有使用者手勢時它本來就不讓沙箱框架取得焦點（§4.4）；它的問題是 8.1 的檢查。
- WebKit 修正前的課程頁只跑到 116／134（桌機）就停止，那時已有 20 項失敗：18 項是「每個練習的起始內容未通過，填入參考解答後全部通過」（含既有的 RWD10），另外是 WEB02 與 FE15 的測試頁。手機尺寸的修正前沒有跑。

修正後仍失敗的，逐項對過錯誤訊息：

| 失敗 | 專案 | 判斷 |
|---|---|---|
| WEB02、IXD14、DSY12、UI15、UI12 | WebKit 兩個尺寸 | macOS 的鍵盤慣例（§4.2）：Tab 跳過按鈕、按一下按鈕不取得焦點 |
| RWD10 | WebKit 兩個尺寸 | 既有（§4.2） |
| FE15 第五關的測試頁 | WebKit 兩個尺寸 | **檢查已經通過**（修正前在這一步就失敗）；之後旁邊的預覽在畫面外，WebKit 放慢它的計時器，5 個測試中 1 個超過 2 秒。兩個建置都一樣；捲進畫面後修正後 8／8 次是 5 個通過，修正前仍有 1 個失敗（焦點）。KNOWN_ISSUES |
| MOB09 的預覽 | WebKit 手機尺寸 | 既有：手機列蓋住要點的按鈕，測試點不到。兩個建置各 6／6 失敗 |
| MOB09 的練習 | WebKit 手機尺寸 | 13 次中 1 次（修正後的建置；修正前的 6 次都通過）。從錄影查出：點按的同一刻，上方的預覽還在長高，頁面移動 84 px，點到旁邊的編輯器，檢查沒有開始。不是焦點；載入時的版面位移（KNOWN_ISSUES，第二個 PR） |
| WEB03 | Firefox | 既有：Firefox 自己的安全訊息（沙箱預覽的字幕檔），兩個建置都有 |
| RWD11 | Firefox | 既有：改變寬度之後媒體查詢晚一步，參考解答不通過（KNOWN_ISSUES） |

### 8.3 Playwright 的 Firefox 要注意的兩件事

- 視窗與框架不會收到 `focus`／`blur` 事件，只有文件與元素會。只看視窗 `blur` 的測試在 Firefox 會「通過」而沒有檢查到東西；`preview-focus` 因此每個畫面另外看 `document.activeElement`。
- 頁面上有元素取得焦點時，第一下點進框架只選到框架，第二下才選到裡面的欄位（離開框架也一樣）。只有一個欄位和一個框架的空白頁就會這樣，和本站的程式無關。

### 8.4 結論與不能宣稱的事

- **P1-40 在 Playwright 的 WebKit 已經解決**：焦點相關的練習與範例，參考解答都通過、常見錯誤都抓得到，WEB13 以前抓不到的那一個也是。
- 沒有驗證：真正的 Safari、iPhone、安裝版的 Firefox、螢幕閱讀器。§5 不變。

## 9. 第五次執行：整套測試在桌機 WebKit 與 Firefox（2026-12-23，main `3d49385a`）

整套測試 2,220 項，不是選出的測試檔。結果、每一項失敗的根因與處理，見 [TESTING_STATUS](../handoff/TESTING_STATUS.md)「ENGINE-NEUTRAL」。

- **怎麼重跑**：先做正式建置，再執行 `node node_modules/@playwright/test/cli.js test -c playwright.engines.config.ts --project=desktop-webkit --workers=3`（Firefox 換成 `desktop-firefox`）。CI 不跑這一份。
- **寫新測試時**：按 Tab 用 `tabKey(page)`；拖曳地圖時每次移動之後呼叫 `moveDrawn(page)`；不要假設顯示卡是軟體算圖。
