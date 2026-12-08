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

### 3.1 判讀失敗

先分成兩類，再決定要不要修：

| 類別 | 例子 | 處理 |
|---|---|---|
| 測試工具只支援 Chromium | `context.grantPermissions(['clipboard-write'])`（WebKit：Unknown permission）、`newCDPSession`（CDP 只有 Chromium） | 不是產品缺陷；記錄，必要時讓該測試在非 Chromium 專案略過，**不**改產品 |
| 產品在該引擎的行為不同 | 版面溢出、焦點不移動、事件沒有觸發、樣式不支援 | 用最小的頁面重現，修產品，並在 spec 加上能在 Chromium 也抓到的斷言 |

## 4. 第一次執行的結果（2026-12-08，Production `b9aeed6`）

沒有執行的項目在 §5。

### 4.1 Firefox：沒有執行

Playwright 的 Firefox 在本機的沙箱裡啟動失敗（`Could not find profile folder`）。這次沒有關掉沙箱來跑它，所以 Firefox 的結果是**沒有資料**，不是「通過」。下一次在允許 Firefox 建立設定檔的環境重跑 §3。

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
