# 前端開發島（Frontend Island）

> 2026-11-23 開始分批撰寫（自主課程生產，見 [AUTONOMOUS_CURRICULUM_PROGRESS](../planning/AUTONOMOUS_CURRICULUM_PROGRESS.md)）。大綱（標題、目標、概念、先修）取自藍圖，由 `lessons.ts` 的 `frontendFromBlueprint` 讀入。能力的設計與分階段計畫見 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md)。

教學方式是 `web-code` 能力（[WEB0_WEB_CODE_CAPABILITY](WEB0_WEB_CODE_CAPABILITY.md)），和網頁基礎島、響應式設計島、行動應用島相同：範例是可以修改再執行的小頁面，練習以瀏覽器建立的結果檢查。這座島從引擎階段 W11 起多了 TypeScript 頁面：

- **script.ts**：頁面的指令稿可以是 TypeScript。它先由專案安裝的 TypeScript 編譯器以 `strict` 檢查，再轉譯成 script.js，頁面載入的是 script.js。有型別錯誤時頁面照樣執行，預覽列出編譯器的診斷（行、欄、`TS` 代碼與英文原文）。
- **`types` 檢查**：由編譯器回答，不看頁面：`clean`（沒有任何診斷）、`error`（有某個代碼的診斷，可指定行）、`accepts`／`rejects`（把一段程式接在學習者的檔案後面檢查，用來確認型別寫得夠緊，`any` 混不過去）。
- **編譯器只在需要時載入**：只有帶 TypeScript 檔案的課程頁，在學習者第一次執行範例或按「檢查」時，才啟動 Worker 並載入編譯器（本站 build 產生的同源 chunk，不靠第三方 CDN，也沒有伺服器端的編譯 API）；其他頁面不下載編譯器、也不啟動 Worker。

藍圖裡的 `case-study-board`、`type-checker`、`react-state-flow` 等尚未建立的互動，在這座島一律以頁面教（`dom-explorer`）。這座島延續的範例網站是「島嶼書店」（書、購物車、訂單、書評）。

## 已撰寫的課

| ID | 課程 | 難度 | 時間 | 先修 | 內容 | 狀態 |
|---|---|---|---|---|---|---|
| FE01 | 為什麼需要框架與元件<br>`why-frameworks-and-components` | 入門 | 45 分 | WEB09 | 5 段、5 個範例（移除之後數字對不上的命令式購物車、一個 state 一個 render 的宣告式購物車、整塊重畫弄丟焦點與沒存起來的文字、以回呼回報事件並用 textContent 防止注入的書評元件、判斷五個頁面需不需要框架的規則表）、4 個練習（讓購物車的每個數字對得上、把篩選頁面改寫成 render(state)、抽出 BookRow 元件用在兩份清單、把規則表寫成函式並說出理由）、8 題 | **完整 v1.0.0** |
| FE02 | TypeScript 基礎型別<br>`typescript-basic-types` | 入門 | 55 分 | WEB08 | 6 段、6 個範例（同一個錯誤編譯器先說了、型別註記、型別推論、一次三個錯誤、找不到的書與 unknown、型別乾淨結果卻是 NaN）、4 個練習（加上型別抓出運費的錯、修好三種不同的型別錯誤、處理找不到書的 undefined、把 any 換成真正的型別）、8 題 | **完整 v1.0.0** |
| FE03 | TypeScript 介面、聯集與泛型<br>`typescript-interfaces-unions-generics` | 中級 | 60 分 | FE02 | 5 段、5 個範例（替書的資料取名字、聯集與四種窄化、一袋可選屬性與判別聯集、泛型函式與約束、從 API 回應的型別到畫面）、4 個練習（用介面描述書的資料、把訂單查詢改成判別聯集、以 never 窮舉檢查補上新的狀態、泛型的 findById）、8 題 | **完整 v1.0.0** |

## 單元

| 單元 | 課程 |
|---|---|
| 為什麼需要框架與元件 | FE01 |
| TypeScript | FE02–FE03 |

## 預覽、檢查與真實專案的差異（課文已說明或避開）

- script.ts 的型別檢查只有 ES2020 的語言函式庫加上 `console`，沒有 DOM 的型別：script.ts 放資料與邏輯，畫面由固定的 index.html 裡一小段 JavaScript 呼叫它來畫。真實專案通常也載入 DOM 的型別，這是課程頁面的簡化。
- script.ts 是指令稿不是模組（沒有 `import`／`export`），不用 `enum`、`namespace`、裝飾器與 JSX；模組在 FE04 才教。
- 診斷訊息是編譯器的英文原文，課文只照實際輸出引用並以中文解釋；不寫 TypeScript 的版本號，strict 模式只說明最重要的兩件事（不允許隱含的 `any`、檢查 `null`／`undefined`）。
- 檢查看不到「學習者有沒有寫出回傳型別」：推論出的型別相同時也接受（FE02 的練習敘述要求寫，檢查不強制）；FE03 的 `never` 窮舉練習也無法檢查函式內部是否保留了 `never` 檢查（敘述要求保留）。
- 檢查裡的輸入一次設定整個值，不是一個字一個字打：FE01「打完第一個字就失去焦點」以課文與預覽說明，檢查以頁面自己的主控台紀錄與 `focus` 判定。
- FE01 的「何時需要框架」規則表是本課程的教學模型（和行動應用島 MOB07 的路線規則表相同的做法），不是業界標準；框架的成本只以性質描述，不提任何框架的大小、版本或市占。

## 批次

FE-0＋FE-1（2026-11-23）帶入引擎階段 W11（TypeScript 頁面、`types` 檢查、Worker 裡的編譯器與診斷面板、TypeScript 語法上色），發布 FE01–FE03，前端開發島從規劃中變成部分開放。接下來依 [FE0_FRONTEND_CAPABILITY](FE0_FRONTEND_CAPABILITY.md) 的階段：FE-2（W12：React 執行環境、TSX、模組；FE04–FE07）、FE-3（W13：測試執行器；FE08、FE09、FE12、FE13）、FE-4（W14：以明說的模型教 Next.js；FE10、FE11、FE14、FE15）。

課程狀態與 3D 地景分離：前端開發島的 `mapState` 仍是 `'planned'`。
