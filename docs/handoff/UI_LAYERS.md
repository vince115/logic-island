# UI 層級規範（UI_LAYERS）

> 建立日期：2026-12-16（Asia/Taipei），`fix/scene-overlay-layering`。適用於所有畫 3D 地圖的頁面：首頁群島、`/islands` 系列、區域地圖（`/world/*`）、世界總覽（`/world`）與 P9 原型（`/p9/*`）。

## 1. 層級，由高到低

數值是現有樣式表裡已經在用的，這份文件只是把它們放在同一處；新增元件時沿用同一層的數值，不另外發明更大的數字。

| 層 | 內容 | `z-index` | 定義處 |
|---|---|---|---|
| 1. Modal／Dialog | 目前網站沒有蓋住整頁的對話框。將來新增時放在這一層，高於手機抽屜 | 保留 70 以上 | — |
| 2a. 手機抽屜 | 2D 區域的側欄在 1023 px 以下變成抽屜，連同它的遮罩 | 60（遮罩 55） | `src/components/nav/nav.module.css` |
| 2b. 略過連結 | 鍵盤聚焦時出現的「跳到主要內容」 | 50 | `src/app/globals.css` |
| 2c. 頁首／全站導覽 | 地圖頁的頁首浮在地圖上方（781 px 以上） | 40 | `src/app/globals.css` `.site-header-over` |
| 2d. 課程頁的載入提示 | 固定在畫面下緣的提示條（側欄之上、手機抽屜之下） | 40 | `src/components/curriculum/curriculum.module.css` `.loadingBar` |
| 3a. 側欄 | 2D 區域的側欄（桌機）；手機的頂列 | 30；20 | `nav.module.css` |
| 3b. 地圖上的面板 | 島嶼清單（右側，`.sideNavigation`）4；科目選單（左下或手機底部，`.subjectsFloating`）3 | 4／3 | `src/components/islands/islands.module.css` |
| 4. 地圖控制 | 地圖標題、羅盤、提示與「返回全景」等按鈕（`.stageCaption`、`.compassRose`、`.stageBottom`） | 1 | `islands.module.css` |
| 5. 地圖上的標示 | 島嶼名牌、地點標示（如「碼頭」）、說明泡泡。由 drei 的 `Html` 依深度給 0–16 | 只在地圖內部比較 | `zIndexRange`（`hex-world-scene.tsx`、`hex-glb-buildings.tsx`、`glb-island-model.tsx`、`island.tsx`） |
| 6. 3D Canvas | WebGL 畫布 | — | — |

第 5、6 層合起來是「地圖」這一層。第 3b、4 層與地圖同在 `.stage` 裡，2a–3a 在頁面的最外層。

## 2. 規則

1. **地圖是一個獨立的堆疊環境。** 每個場景放畫布的元素（`.canvasWrap`，`islands.module.css` 與 `world.module.css` 各一個）都有 `isolation: isolate`。地圖上的標示只在地圖內部排序，蓋在地圖上的東西（面板、清單、按鈕、頁首）不論自己的 `z-index` 多小，都整個蓋住地圖。
2. **新的場景元件把 `<Canvas>` 放進 `styles.canvasWrap`。** 這樣就自動遵守第 1 條。`tests/scene-layers.test.ts` 會檢查。
3. **不要用更大的 `z-index` 讓某個元素「贏」。** 標示的 `zIndexRange` 上限是 16，它表達的是標示之間誰近誰遠，不是標示與面板的高低。面板蓋不住標示時，問題在堆疊環境，不在數字。
4. **標示不攔截上層的點擊。** 地點標示本身 `pointer-events: none`，點擊會落到 3D 場景；島嶼名牌是按鈕，但因為第 1 條，被面板蓋住的部分點不到。
5. **面板是半透明的毛玻璃（`backdrop-filter`）。** 標示在面板底下時，會和地圖一起被模糊，這是原本的設計，不是穿透。
6. **鍵盤焦點跟著同一條規則。** 地點標示是文字，不能聚焦。島嶼名牌與世界總覽的群島名牌是按鈕，Tab 會經過；名牌在面板底下時，焦點框也在面板底下（看不到或被毛玻璃模糊），Enter 仍然有效。同一組島在島嶼清單（`.sideNavigation`，手機是頁首的「清單」）裡都有連結，那裡的焦點框不會被蓋住。這是 2026-12-16 這次修正帶來的改變：修正前，首頁被聚焦的名牌會連同焦點框畫在面板上面（也因此蓋住面板的內容）；區域地圖從 P8.4 起就是現在這樣。要讓被蓋住的名牌不能聚焦，需要每一格判斷重疊，這次沒有做。

## 3. 這條規則的由來（2026-12-16）

- **現象**：首頁 `/?island=foundations` 展開左側科目選單時，地點標示「碼頭」清楚地畫在選單上面；手機上連「互動實驗島」的名牌（可以按的按鈕）也在底部選單上面。
- **根因**：drei 的 `Html` 把每個標示放在畫布旁邊，並依離鏡頭的距離給它 `z-index`（基礎程式島的地點是 12–13，島嶼名牌 13–14）。首頁的地圖容器 `.canvasWrap` 不是堆疊環境，這些 `z-index` 就一路「漏」到 `.explorerBody` 那一層，和科目選單（3）、島嶼清單（4）、地圖按鈕（1）直接比大小，標示贏。
- **為什麼以前沒有全面修**：P8.4 在區域地圖遇到同一件事（圖釘畫在科目面板上），當時加了一個要各頁自己打開的 `ownLayer` 選項，只有區域地圖與 P9 區域頁打開。首頁、`/islands` 系列與世界總覽沒有打開。
- **修正**：把 `isolation: isolate` 寫進 `.canvasWrap` 的樣式，所有場景一律適用；`ownLayer` 選項移除。沒有改任何 `z-index`，沒有改選單、場景或課程內容。
- **移除 `ownLayer` 之後，區域地圖靠什麼**：`ownLayer` 原本是在同一個元素（`className={styles.canvasWrap}` 的那個 `div`）上加行內的 `isolation: isolate`。現在這個屬性來自 `.canvasWrap` 的樣式，區域地圖與 P9 區域頁用的是同一個元素、同一個 class，計算後的樣式不變。P9 共用畫布時，區域頁的畫布由 `shared-stage.tsx` 送進同一個 `.canvasWrap`（`canvas-slot.ts`），也在這一層裡。`tests/scene-layers.test.ts` 檢查這兩份樣式與每個 `<Canvas>` 的容器；`e2e/scene-layers.spec.ts` 帶旗標的項目在瀏覽器裡檢查 `/world/*` 與 `/p9/*`。
- **對照圖**（同一個 viewport、同一組鏡頭操作，標示的座標逐點相同）：[選單展開](evidence/ui-layers/desktop-1-menu-open.jpg)、[右側清單](evidence/ui-layers/desktop-2-right-list.jpg)、[選單關閉](evidence/ui-layers/desktop-3-menu-closed.jpg)、[手機選單展開](evidence/ui-layers/phone-1-menu-open.jpg)、[手機選單關閉](evidence/ui-layers/phone-3-menu-closed.jpg)。左邊是修正前（正式站 `0bea53ae`），右邊是修正後。

## 4. 測試

- `e2e/scene-layers.spec.ts`：不讀 `z-index`。用幾何找出標示與面板重疊的位置，再用瀏覽器自己的 hit-testing（`document.elementFromPoint`）判斷誰在上面：一次讓地圖裡的東西都接收指標（看誰畫在上面），一次照頁面原樣（看點擊落在誰身上），最後真的按下去確認。首頁六種尺寸（1440×900、1280×800、1024×768、390×844、375×812、320×568），含旋轉與縮放鏡頭、關閉選單後標示恢復、「返回全景」與改選其他島。其他地圖頁各一項；區域地圖與 P9 的項目要用對應的旗標建置才會執行。
- `tests/scene-layers.test.ts`：每次 PR 都會跑的兩項結構檢查（規則 1、2）與 `zIndexRange` 上限（規則 3）。
- P8.4 當時沒有為「圖釘不在科目面板上」留下直接的測試；區域地圖現在由 `e2e/scene-layers.spec.ts` 帶旗標的項目檢查。

## 5. 沒有涵蓋的事

- 被面板蓋住的名牌仍在 Tab 順序裡，焦點框看不到（規則 6）。沒有為它寫自動測試，也沒有處理。
- 淺色與深色用的是同一組層級與同一份樣式，沒有另外為深色跑一遍。
- 真機（iPhone／Android）沒有測；手機尺寸是瀏覽器模擬。
- Modal 層目前沒有元件可測。
- 2D 區域的手機抽屜不會和 3D 地圖同時出現（地圖頁沒有側欄），所以沒有「抽屜蓋住標示」的實測；地圖頁在手機上蓋住地圖的是底部的科目選單，已測。
