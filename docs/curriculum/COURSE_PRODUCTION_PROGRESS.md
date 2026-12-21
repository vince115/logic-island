# 課程生產進度（Course Production Progress）

> 由 `scripts/course-progress.ts` 依目錄（catalog）、課綱內容與 `docs/curriculum/data/course-production.json` 產生，請勿手改。規格見 [COURSE_CONTENT_SPECIFICATION](COURSE_CONTENT_SPECIFICATION.md)。

## 統計

| 項目 | 數量 |
|---|---|
| 已發布課程 | 520 |
| 規劃中課程 | 0 |
| 課程總數 | 520 |
| 整體覆蓋率 | 100.0% |
| 最近一批（第 168 批）完成 | 2 堂（AG25、GEN20） |
| 可完整學完的學習路線 | 12 條（APCS／資訊科學基礎、軟體工程、網路與系統、企業資訊系統、AI 研究、AI 應用工程、前端工程、產品設計、AI 架構、全端部署、AI 基礎設施、雲端與 DevOps 基礎）／12 條 |

## 批次

| 批次 | 日期 | 課程 | Commit | PR | 合併 | 驗證 |
|---|---|---|---|---|---|---|
| 1 | 2026-11-20 | PL01、PL02、PL03、PL04、PL05 | `a73add0` | #30 | `a2bef5a` | 驗證器、發布閘門 85/85、PL 四語程式測試（含 Java）、Vitest 2168、E2E 桌機＋手機 431（旗標關）、P9＋區域世界旗標開 91、洩漏掃描乾淨 |
| 2 | 2026-11-20 | PL06、PL07、PL08、PL09、PL10 | `8257a9b` | #31 | `bd0a035` | 驗證器、發布閘門 90/90、PL06–PL10 四語程式測試 124（含 Java）、Vitest 2292、E2E 桌機＋手機 431（旗標關）、P9＋區域世界旗標開 117、測驗逐題複核 |
| 3 | 2026-11-20 | PL11、PL12、PL13、PL14、PL15 | `3831212` | #34 | `3092455` | 驗證器、發布閘門 95/95、PL11–PL15 四語程式測試 120（含 Java）、Vitest 2412、E2E 桌機＋手機（旗標關、P9＋區域世界旗標開）、測驗 40 題逐題複核、洩漏掃描 |
| 4 | 2026-11-20 | PL16、PL17、PL18、PL19 | `ee75472` | #37 | `fd01b1d` | 驗證器、發布閘門 99/99、PL16–PL19 四語程式測試（含 Java）、Vitest 2508、E2E 桌機＋手機 430（旗標關；候選頁 2 個像素比對失敗為 main 既有回歸，見 #36）、P9＋區域世界旗標開 206、測驗 31 題逐題複核、洩漏掃描 |
| 5 | 2026-11-20 | PL20 | `316f4ec` | #39 | `c66b2e2` | 驗證器、發布閘門 100/100、PL20 四語程式測試 20（含 Java；練習 46 組測資）、Vitest 2528、E2E 桌機＋手機 433（旗標關；候選頁 2 個像素比對失敗為 main 既有回歸，見 #36）、P9＋區域世界旗標開 216、測驗 8 題以參考直譯器逐題複核、洩漏掃描 |
| 6 | 2026-11-22 | CN01、CN02、CN03、CN04、CN05 | `817fb7c` | #47 | `b36c565` | 驗證器、發布閘門 105/105、Vitest 2558（含 Java 程式測試）、E2E 桌機＋手機（旗標關 431＋重跑 123；候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開（216＋重跑 93；P9.5 飛行影格數在高負載下不足，單獨重跑通過）、測驗 40 題逐題複核、洩漏掃描 |
| 7 | 2026-11-22 | CN06、CN07、CN08、CN09、CN10 | `67cf67e` | #48 | `a97a86b` | 驗證器、發布閘門 110/110、Vitest 2583（含 Java 程式測試）、E2E 桌機＋手機旗標關 434（候選頁 D.3-5c、D.3-6d 為 main 既有回歸 #36；手機 D.3-5b 偶發，單獨重跑）、網路預覽＋P9＋區域世界旗標開 251（P9.6 飛行時長在高負載下超出範圍，單獨重跑 2/2 通過）、測驗 40 題逐題複核、洩漏掃描 |
| 8 | 2026-11-22 | CN11、CN12、CN13、CN14、CN15 | `2ec7bee` | #49 | `50a163a` | 驗證器、發布閘門 115/115、Vitest 2631（含 CN11、CN14 四語程式測試，Java 未略過）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、測驗 40 題逐題複核、洩漏掃描 |
| 9 | 2026-11-22 | CN16、CN17、CN18、CN19 | `3a587ae` | #50 | `87bbe95` | 驗證器、發布閘門 119/119、Vitest 2660（含 CN16 四語程式測試與 firewall 練習單元／DOM 測試）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252（含預覽頁的防火牆練習）、測驗 32 題逐題複核、洩漏掃描 |
| 10 | 2026-11-22 | CN20 | `abb6614` | #51 | `61d4a9d` | 驗證器、發布閘門 120/120、Vitest 2684（含 CN20 四語程式測試）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、測驗 8 題逐題複核、洩漏掃描 |
| 11 | 2026-11-22 | AIF01、AIF02、AIF03、AIF04、AIF05 | `8e4e3e5` | #53 | `f6c1aa6` | 驗證器、發布閘門 125/125、Vitest 2718（含 AIF01–AIF05 Python 程式測試與雙雜湊種子輸出比對）、E2E 桌機＋手機旗標關 434（候選頁 2 個像素比對失敗為 main 既有回歸 #36；課綱頁群島分組修正後相關 spec 重跑通過）、網路預覽＋P9＋區域世界旗標開 252、測驗 40 題逐題複核、洩漏掃描 |
| 12 | 2026-11-22 | AIF06、AIF07、AIF08、AIF09、AIF10 | `8b8837c` | #54 | `abbf3cc` | 驗證器、發布閘門 130/130、Vitest 2746（含 AIF06–AIF10 Python 程式測試；雙種子比對改為每支程式一個測試後 63 個全過）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、測驗 39 題逐題複核、洩漏掃描 |
| 13 | 2026-11-22 | AIF11、AIF12、AIF13、AIF14、AIF15 | `dbe08e0` | #55 | `4277805` | 驗證器、發布閘門 135/135、Vitest 2865（含 AIF11–AIF15 Python 程式測試與逐支程式的雙種子比對）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 251＋1（網路預覽鍵盤測試在撰寫者同時執行時失敗一次，單獨重跑兩次皆通過，未放寬）、測驗 40 題逐題複核、洩漏掃描 |
| 14 | 2026-11-22 | AIF16、AIF17、AIF18、AIF19 | `2877687` | #56 | `3fad90d` | 驗證器、發布閘門 139/139、Vitest 2915（含 AIF16–AIF19 Python 程式測試、逐支程式的雙種子比對與 <pre> 換行的回歸測試）、E2E 桌機＋手機旗標關 433（候選頁 2 個像素比對失敗為 main 既有回歸 #36；「所有完整教材」抓到 AIF16 的 hydration 錯誤 React #418，修正 <pre> 的換行顯示後課程相關 spec 121 全過）、網路預覽＋P9＋區域世界旗標開 250，修正後課程、navigation、區域世界重跑 153 全過、測驗 32 題逐題複核、洩漏掃描 |
| 15 | 2026-11-22 | AIF20 | `fbc456a` | #57 | `605e65d` | 驗證器、發布閘門 140/140、Vitest 2927（含 AIF20 Python 程式測試與雙種子比對）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、測驗 8 題逐題複核、洩漏掃描 |
| 16 | 2026-11-22 | LNX01、LNX02、LNX03、LNX04 | `c6a378e` | #59 | `3faca54` | 驗證器、發布閘門 144/144、Vitest 2995（含 E1 引擎 37 個與 terminal 能力測試；每個範例重播到完全相同的輸出、每個練習的參考解答通過且常見錯誤不通過）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、練習主控台在 1280 與 390 寬實際操作（全部通過、無溢位、無錯誤）、測驗 32 題逐題複核、洩漏掃描 |
| 17 | 2026-11-22 | LNX05、LNX06、LNX07 | `343d3d0` | #60 | `5546e10` | 驗證器、發布閘門 147/147、Vitest 3069（含 E2 40 個、E3 34 個引擎測試；每個範例重播到完全相同的輸出、每個練習的參考解答通過且常見錯誤不通過）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、LNX05 管線練習在 1280 與 390 寬實際操作（全部通過、無溢位、無錯誤）、測驗 24 題逐題複核、洩漏掃描 |
| 18 | 2026-11-22 | LNX08、LNX09、LNX10、LNX11 | `adbfde1` | #61 | `f124545` | 驗證器、發布閘門 151/151、Vitest 3146（含 E4 35、E5 16、E6 26 個引擎測試；每個範例重播到完全相同的輸出、每個練習的參考解答通過且常見錯誤不通過）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 251＋1（網路預覽的鍵盤測試在引擎實作同時執行時失敗一次，單獨重跑兩次 8/8 通過，未放寬；這是第二次在高負載下出現）、LNX10 的 systemd 練習在 1280 與 390 寬實際操作（全部通過、無溢位、無錯誤）、測驗 32 題逐題複核、洩漏掃描 |
| 19 | 2026-11-22 | LNX12、LNX13、LNX14 | `9b8d25f` | #62 | `7d6223f` | 驗證器、發布閘門 154/154、Vitest 3210（含 E7 21、E8 25、E9 19 個引擎測試）、E2E 桌機＋手機旗標關 434＋旗標開 251：「所有完整教材」在手機抓到 LNX12 寬 518 px（題目段落裡的 SSH 指紋不能斷行、檔案樹撐寬欄位），修正 CSS 後課程、navigation、sql 125 與旗標開的課程、navigation、區域世界、島嶼互動 161 全過；其餘失敗僅候選頁 2 個像素比對（main 既有回歸 #36）、LNX13 的腳本練習在 1280 與 390 寬實際操作（全部通過、無溢位、無錯誤）、測驗 23 題逐題複核、洩漏掃描 |
| 20 | 2026-11-22 | LNX15 | `81b5427` | #63 | `98f43ce` | 驗證器、發布閘門 155/155、Vitest 3212（含步驟控制的鍵盤焦點 DOM 測試）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252（修正步驟控制的焦點後，網路預覽的鍵盤測試不再失敗）、測驗 8 題逐題複核、洩漏掃描 |
| 21 | 2026-11-22 | SRV01、SRV02、SRV03 | `afde966` | #65 | `e35e87f` | 驗證器、發布閘門 158/158、Vitest 3269（含 E10 18、E11 19、E12 13 個引擎測試與 server-capability 測試）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、SRV03 的 curl 練習在瀏覽器實際操作（全部通過）、測驗 24 題逐題複核、洩漏掃描 |
| 22 | 2026-11-22 | SRV04、SRV05、SRV06 | `733604d` | #66 | `f0202af` | 驗證器、發布閘門 161/161、Vitest 3307（含 E13、E14 引擎測試與 curl 修正）、E2E 桌機＋手機旗標關 435（候選頁 2 個像素比對失敗為 main 既有回歸 #36）、網路預覽＋P9＋區域世界旗標開 252、SRV06 的 nginx 發布練習在 1280 與 390 寬實際操作（全部通過、無溢位、無錯誤）、測驗 24 題逐題複核、洩漏掃描 |
| 23 | 2026-11-22 | SRV07、SRV08、SRV09、SRV10 | `9800551` | #68 | `65d6736` | 合併前的 trials-ci 通過（run 45022383694）；本機檢查的數字當時沒有登錄，未知 |
| 24 | 2026-11-22 | SRV11、SRV12、SRV13 | `e63e54b` | #69 | `383d331` | 合併前的 trials-ci 通過（run 45029120470）；本機檢查的數字當時沒有登錄，未知 |
| 25 | 2026-11-22 | SRV14 | `ee3cd11` | #70 | `093a7ba` | 合併前的 trials-ci 通過（run 45036828061）；本機檢查的數字當時沒有登錄，未知 |
| 26 | 2026-11-23 | WEB01、WEB02、WEB03、WEB04 | `c535b52` | #72 | `228673b` | 驗證器、發布閘門 173/173、TypeScript、ESLint、Vitest 131 檔 3672 passed／9 skipped（含 Chromium：四堂課的每個範例、參考解答、起始內容與常見錯誤）、Production build、E2E 桌機＋手機旗標關 449 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；e2e/webcode-lessons.spec.ts 在課程頁上把 16 個練習各做一遍）、測驗 32 題逐題複核、洩漏掃描 |
| 27 | 2026-11-23 | WEB05、WEB06、WEB07 | `e30e9b7` | #74 | `dc76159` | 驗證器、發布閘門 176/176、TypeScript、ESLint、Vitest 131 檔 3677 passed／9 skipped（含 Chromium：七堂網頁課的每個範例、參考解答、起始內容與常見錯誤）、Production build、E2E 桌機＋手機旗標關 754 項：執行到第 749 項時被中斷，當時只有 main 既有回歸 #36 的兩項失敗；尾端的 webcode-lessons 與 device-tool 兩個規格補跑 34 passed／2 skipped（e2e/webcode-lessons.spec.ts 在課程頁上把 28 個練習各做一遍）、測驗 24 題逐題複核、洩漏掃描 |
| 28 | 2026-11-22 | LLM01、LLM02、LLM03 | `d2571b4` | #73 | `9729450` | 合併前的 trials-ci 通過（run 45055120325）；本機檢查的數字當時沒有登錄，未知 |
| 29 | 2026-11-23 | WEB08、WEB09、WEB10 | `c1fa1dd` | #75 | `946f43b` | 驗證器、發布閘門 182/182（併入 main 的 LLM-1 之後）、TypeScript、ESLint、Vitest 131 檔 3686 passed／9 skipped（含 Chromium：十堂網頁課的每個範例、參考解答、起始內容與常見錯誤，以及虛擬時鐘、載入順序與錯誤行號的測試）、Production build、E2E 桌機＋手機旗標關 461 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；e2e/webcode-lessons.spec.ts 在課程頁上把 40 個練習各做一遍）、測驗 24 題逐題複核、洩漏掃描 |
| 30 | 2026-11-23 | WEB11、WEB12、WEB13 | `c1eb675` | #76 | `9ab9e93` | 驗證器、發布閘門、TypeScript、ESLint、Vitest（併入 main 之前的 WEB-4 樹：131 檔 3694 passed／9 skipped，含 Chromium：十三堂網頁課的每個頁面，以及模擬伺服器、儲存空間、無障礙名稱／角色與 Tab 順序的測試）、Production build、E2E 桌機＋手機旗標關 467 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；課程頁上 52 個練習各做一遍）；併入 main（LLM-1）後重跑 TypeScript、ESLint、完整 Vitest 與 E2E、測驗 24 題逐題複核、洩漏掃描 |
| 31 | 2026-11-23 | WEB14、WEB15 | `68744bd` | #77 | `9fbf05d` | 驗證器、發布閘門、TypeScript、ESLint、Vitest（併入 main 之前的 WEB-5 樹：131 檔 3696 passed／9 skipped，含 Chromium：十五堂網頁課的每個頁面）、Production build、E2E 桌機＋手機旗標關 471 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；課程頁上 61 個練習各做一遍）；併入 main（LLM-1）後重跑 TypeScript、ESLint、完整 Vitest 與 E2E、測驗 16 題逐題複核、洩漏掃描 |
| 32 | 2026-11-23 | GEN01、GEN02 | `066baf0` | #78 | `5e4f35f` | 合併前的 trials-ci 通過（run 45065995718）；本機檢查的數字當時沒有登錄，未知 |
| 33 | 2026-11-23 | RWD01、RWD02、RWD03、RWD04 | `d4b625e` | #79 | `57b977f` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 134 檔 3828 passed／9 skipped（併入 main 的 GEN-1 之後；含 Chromium：23 堂網頁課的每個範例、參考解答、起始內容與常見錯誤，各在一般與傳統捲軸的瀏覽器跑一遍；resize、預覽寬度、捲軸與站台減少動態規則的測試）、Production build、E2E 桌機＋手機旗標關 483 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；課程頁上每個練習各做一遍，含多個寬度的檢查；預覽寬度、實驗頁的課程連結）、測驗 32 題逐題複核、洩漏掃描 |
| 34 | 2026-11-23 | RWD05、RWD06、RWD07、RWD08 | `6822cd7` | #80 | `3e97cbe` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 134 檔 3836 passed／9 skipped（含 Chromium：27 堂網頁課的每個範例、參考解答、起始內容與常見錯誤，各在一般與傳統捲軸的瀏覽器跑一遍）、Production build、E2E 桌機＋手機旗標關 491 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；課程頁上每個練習各做一遍，含 699／700／701px 邊界的檢查；CSS Grid Playground 與 Responsive Layout Simulator 的課程連結）、測驗 32 題逐題複核、洩漏掃描 |
| 35 | 2026-11-23 | RWD09、RWD10、RWD11、RWD12 | `d3fc6a1` | #81 | `1b0705c` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 134 檔 3845 passed／9 skipped（含 Chromium：31 堂網頁課的每個範例、參考解答、起始內容與常見錯誤，各在一般與傳統捲軸的瀏覽器跑一遍；picture 與 sizes 在載入與 resize 之後的量測）、Production build、E2E 桌機＋手機旗標關 499 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；課程頁上每個練習各做一遍，含圖片來源的量測與選單按鈕的鍵盤操作）、RWD10 的圖片練習在裝置像素比 1、1.5、2、3 下結果相同、測驗 32 題逐題複核、洩漏掃描 |
| 36 | 2026-11-23 | MOB01、MOB02、MOB03、MOB04 | `ccc6889` | #82 | `896db3d` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 134 檔 3860 passed／9 skipped（含 Chromium：35 堂網頁課的每個範例、參考解答、起始內容與常見錯誤，各在一般與傳統捲軸的瀏覽器跑一遍；指標步驟與模擬的指標捕捉、box 的至少／至多、按鍵的 code、對話框的 close 與 method=dialog）、Production build、E2E 桌機＋手機旗標關 511 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；課程頁上每個練習各做一遍，含 MOB04 的指標練習；Mobile Navigation Simulator 的課程連結）、測驗 32 題逐題複核、洩漏掃描 |
| 37 | 2026-11-23 | DKR01、DKR02、DKR03、DKR04 | `15164ca` | #83 | `e5da508` | 合併前的 trials-ci 通過（run 45084390528）；本機檢查的數字當時沒有登錄，未知 |
| 38 | 2026-11-23 | MOB05、MOB06、MOB07、MOB08 | `6989a82` | #84 | `cc11e38` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 137 檔 3991 passed／9 skipped（併入 main `e5da508` 之後的完整一輪；含 Chromium：39 堂網頁課的每個範例、參考解答、起始內容與常見錯誤，各在一般與傳統捲軸的瀏覽器跑一遍；練習指定的預覽高度、wait 之後的畫格；highlight 測試改成每 150 支程式一組）、Production build、E2E 桌機＋手機旗標關 521 passed／2 failed／297 skipped（兩個失敗為 main 既有回歸 #36；課程頁上每個練習各做一遍）、測驗 32 題逐題複核、洩漏掃描 |
| 39 | 2026-11-23 | DKR05、DKR06 | `f5ec4fe` | #85 | `7d63b60` | 合併前的 trials-ci 通過（run 45095924964）；本機檢查的數字當時沒有登錄，未知 |
| 40 | 2026-11-23 | MOB09、MOB10、MOB11、MOB12、MOB13 | `8f83539` | #86 | `d64e91a` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 138 檔 4056 passed／9 skipped（併入 main 7d63b60 之後；含 Chromium：44 堂網頁課的每個範例、參考解答、起始內容與常見錯誤，各在一般與傳統捲軸的瀏覽器跑一遍；模擬的 Service Worker：第一次造訪、回訪與等待中的新版本、離線、瀏覽器會強制的規則；預覽面板的 DOM 測試）、Production build、E2E 桌機＋手機旗標關 532 passed／3 failed／297 skipped（兩個失敗為 main 既有回歸 #36，另一個是負載敏感的 D.3-5b，單獨重跑通過；課程頁上每個練習各做一遍；MOB09 的 Service Worker 面板在真實課程頁上操作）、測驗 40 題逐題複核、洩漏掃描 |
| 41 | 2026-11-23 | DKR07、DKR08 | `6ee5d86` | #87 | `7df8a9f` | 合併前的 trials-ci 通過（run 45117444337）；本機檢查的數字當時沒有登錄，未知 |
| 42 | 2026-11-23 | DKR09、DKR10、DKR11 | `e7780ec` | #88 | `bad5bab` | 合併前的 trials-ci 通過（run 45132268349）；本機檢查的數字當時沒有登錄，未知 |
| 43 | 2026-11-23 | DKR12、DKR13、DKR14 | `30ae066` | #89 | `0e67748` | 合併前的 trials-ci 通過（run 45155079741）；本機檢查的數字當時沒有登錄，未知 |
| 44 | 2026-11-23 | DKR15 | `a061844` | #90 | `c57ad6f` | 合併前的 trials-ci 通過（run 45164366005）；本機檢查的數字當時沒有登錄，未知 |
| 45 | 2026-11-23 | CICD01 | `65ffbcd` | #91 | `833e5cf` | 合併前的 trials-ci 通過（run 45183297804）；本機檢查的數字當時沒有登錄，未知 |
| 46 | 2026-11-23 | CICD02 | `ecd6d3c` | #92 | `0b1267e` | 合併前的 trials-ci 通過（run 45200392067）；本機檢查的數字當時沒有登錄，未知 |
| 47 | 2026-11-24 | CICD03、CICD04、CICD05 | `575cf96` | #93 | `c8d9b2a` | 合併前的 trials-ci 通過（run 45224108819）；本機檢查的數字當時沒有登錄，未知 |
| 48 | 2026-11-24 | CICD06、CICD07、CICD08 | `b74d6e7` | #94 | `622ce41` | 合併前的 trials-ci 通過（run 45233973635）；本機檢查的數字當時沒有登錄，未知 |
| 49 | 2026-11-24 | CICD09、CICD10、CICD11 | `351bb34` | #95 | `160e5e8` | 合併前的 trials-ci 通過（run 45246677875）；本機檢查的數字當時沒有登錄，未知 |
| 50 | 2026-11-24 | CICD12、CICD13、CICD14 | `b7e8636` | #96 | `eff4366` | 合併前的 trials-ci 通過（run 45257160456）；本機檢查的數字當時沒有登錄，未知 |
| 51 | 2026-11-24 | CICD15 | `36b3a6b` | #97 | `5550c3e` | 合併前的 trials-ci 通過（run 45266419762）；本機檢查的數字當時沒有登錄，未知 |
| 52 | 2026-11-24 | KUB01、KUB02、KUB03、KUB04 | `d789cbc` | #98 | `c4a42e4` | 合併前的 trials-ci 通過（run 45300020848）；本機檢查的數字當時沒有登錄，未知 |
| 53 | 2026-11-24 | KUB05、KUB06、KUB07 | `a7aad9b` | #100 | `94ac2bf` | 合併前的 trials-ci 通過（run 45320975106）；本機檢查的數字當時沒有登錄，未知 |
| 54 | 2026-11-24 | KUB08、KUB09、KUB10 | `35a1758` | #101 | `d453dcf` | 合併前的 trials-ci 通過（run 45338478168）；本機檢查的數字當時沒有登錄，未知 |
| 55 | 2026-11-24 | KUB11、KUB12、KUB13、KUB14 | `0ae4e5a` | #102 | `06b4225` | 合併前的 trials-ci 通過（run 45350000118）；本機檢查的數字當時沒有登錄，未知 |
| 56 | 2026-11-24 | KUB15 | `1b560a4` | #103 | `7b068e4` | 合併前的 trials-ci 通過（run 45361564954）；本機檢查的數字當時沒有登錄，未知 |
| 57 | 2026-11-23 | FE01、FE02、FE03 | `fe323ce` | #104 | `6228719` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 175 檔 5195 passed／9 skipped（併入 main 7b068e4 之後；含編譯器的型別與語法錯誤、strict、interface／聯集／判別聯集／泛型、ES2020 標準函式庫、Worker 模組的就緒與回答協定與授權、匯入邊界；三堂課的每個範例、參考解答、起始內容與常見錯誤在 Chromium 跑過）、Production build、E2E 桌機＋手機旗標關 549 passed／4 failed／301 skipped（兩個失敗為 main 既有回歸 #36，另兩個是負載敏感的 D.3-5b，單獨重跑通過；新增：沒有 TypeScript 的頁面不載入編譯器與 Worker、FE02 的同源 Worker 與授權、診斷與語法錯誤、封鎖編譯器後的失敗與復原、Worker 被終止後重新啟動、嚴格 CSP 無違規、沒有第三方請求）、各頁初始 JavaScript 與 main 比較、測驗 24 題逐題複核、洩漏掃描（含 .next/static 與歷史） |
| 58 | 2026-12-04 | FE04、FE05、FE06、FE07 | `5a46f84` | #105 | `c8669c3` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 175 檔 5243 passed／9 skipped（含 W12：模組檢查器、Worker 的模組問題與延遲載入的宣告、框架裡的模組登錄表與 React 的計數、14 個 Chromium 案例各跑三次以上；四堂課的每個範例、參考解答、起始內容與常見錯誤在 Chromium 跑過）、Production build、E2E 桌機＋手機旗標關：網頁課 122 passed（修正後：練習迴圈填入模組編輯器、診斷面板讓 React 的長型別名稱換行），全套其餘 551 passed／2 failed（main 既有回歸 #36）／301 skipped、沒有模組的頁面初始 JavaScript 只多 +1.8 KB（brotli +0.6 KB）且文件逐位元相同、測驗 32 題逐題複核、洩漏掃描（含 .next/static 與歷史） |
| 59 | 2026-12-04 | FE08、FE09 | `fe0b1c5` | #106 | `dcb54e7` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 175 檔 5289 passed／9 skipped（含 W13：框架裡的測試執行器、tests 檢查、可取消的 fetch、強制回應對話框的 Escape、無障礙名稱與瀏覽器的無障礙樹比對、對話框裡的 Tab；兩堂課的每個範例、參考解答、起始內容與常見錯誤在 Chromium 跑過）、Production build、E2E 桌機＋手機旗標關 560 passed／5 failed／301 skipped（兩個是 main 既有回歸 #36，另三個是負載敏感的自動旋轉 D.3-5b，單獨重跑 4/4 通過）、另以自寫的 AbortController 解法與錯誤解法獨立驗證 FE08 的競態練習、以自寫的正確與錯誤實作驗證 W13 的結果來自真的執行、測驗 16 題逐題複核、洩漏掃描（含 .next/static 與歷史） |
| 61 | 2026-12-04 | FE10、FE11、FE12、FE13 | `91eec46` | #107 | `07122ad` | 驗證器、發布閘門、TypeScript、ESLint、Vitest 176 檔 5344 passed／9 skipped（含 W14：App Router 模型的路由、版面、動態路由、靜態參數、not-found、Server／Client 邊界與錯誤、渲染分類、串流與建置報告，串流回應；四堂課的每個範例、參考解答、起始內容與常見錯誤在 Chromium 跑過）、Production build、E2E 桌機＋手機旗標關 562 passed／11 failed／301 skipped（3D 相機的時序測試在機器滿載時失敗，單獨以一個 worker 重跑 candidate-integration 與 hex-camera 只剩 main 既有回歸 #36 的兩個）、模型的關鍵規則（params 是 Promise、dynamicParams = false 的 404、force-static 讓 cookies() 回傳空值）與安裝版本的文件逐條核對、測驗 32 題逐題複核、洩漏掃描（含 .next/static 與歷史） |
| 62 | 2026-12-04 | FE14、FE15 | `7405258` | #108 | `8af0c1c` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 176 檔 5357 passed／9 skipped（含 W14b：async Client Component、站內普通 <a> 的整頁載入、每次呼叫不同的回答、for await、串流狀態檢查；FE14、FE15 的每個範例、參考解答、起始內容與常見錯誤在 Chromium 跑過）、Production build、E2E 桌機＋手機旗標關 577 passed／2 failed／301 skipped（只剩 main 既有回歸 #36 的 D.3-5c、D.3-6d）；第一次 E2E 找到 FE15 第五關的參考解答在建置版失敗（兩個框架同時執行會打字的測試、互相搶走焦點），修正為課程頁上執行測試的框架輪流並還回焦點，新增的 E2E 在修正前失敗、修正後通過；洩漏掃描（工作目錄與 origin/main..fe/5-batch-1）乾淨 |
| 63 | 2026-12-04 | SA01、SA02、SA03、SA04、SA05 | `e99a38e` | #109 | `6100c43` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 179 檔 5477 passed／9 skipped（含 case-analysis 的 CA1–CA3：分類、排序、矩陣、決策表、回收期／ROI／NPV 的固定算術與每個常見錯誤違反的規則；答案接受 U+2212 與全形負號；練習板顯示卡片的發言者）、Production build、E2E 桌機＋手機旗標關 591 passed／2 failed／301 skipped（只剩 main 既有回歸 #36 的 D.3-5c、D.3-6d）；新增 e2e/case-analysis.spec.ts：SA01–SA05 的 24 個練習在課程頁上只用鍵盤，起始狀態未通過、參考解答通過、焦點留在「檢查」，375px 沒有水平捲動、主控台沒有錯誤；旗標開（REGIONAL_WORLD）island-interactions 8 passed／2 skipped（修正 FE-5 之後網頁區已沒有規劃中的島）；`/` 與 `/curriculum` 的初始 JavaScript 不變；洩漏掃描乾淨 |
| 64 | 2026-12-04 | MIS01、MIS02、MIS03 | `a71a938` | #110 | `4381cc9` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 180 檔 5557 passed／9 skipped、Production build（預設與兩種旗標開）、E2E 桌機＋手機旗標關 597 passed／2 failed／303 skipped（只剩 main 既有回歸 #36 的 D.3-5c、D.3-6d，單獨重跑仍失敗）；e2e/case-analysis.spec.ts 依資料涵蓋 SA01–SA05 與 MIS01–MIS03，MIS 的 15 個練習在課程頁上只用鍵盤：起始狀態未通過、參考解答通過，375px 沒有水平捲動、主控台沒有錯誤；旗標開 REGIONAL_WORLD（regional-world、island-interactions）50 passed、P9 原型 49 passed；初始 JavaScript：`/`、`/curriculum`、`/regions/cs` 不變；洩漏掃描（工作目錄與 origin/main..mis/1-batch-1）乾淨 |
| 65 | 2026-12-06 | MIS04、MIS05 | `bb3db6d` | #112 | `9bec62b` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 180 檔 5557 passed／9 skipped、Production build（預設與 REGIONAL_WORLD 旗標開）、E2E 桌機＋手機旗標關 600 passed／3 failed／303 skipped（main 既有回歸 #36 的 D.3-5c、D.3-6d 單獨重跑仍失敗；D.3-5b 是負載下的失敗，單獨重跑通過）；e2e/case-analysis.spec.ts 涵蓋 MIS04、MIS05：只用鍵盤、起始狀態未通過、參考解答通過、375px 沒有水平捲動、主控台沒有錯誤；旗標開 REGIONAL_WORLD 50 passed；初始 JavaScript：`/`、`/curriculum`、`/regions/cs` 不變；與 main（UI-0a 的 W15／W16）合併後重跑目標測試；洩漏掃描乾淨 |
| 66 | 2026-12-06 | SA06 | `180bf09` | #114 | `5fae047` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 186 檔 5771 passed／9 skipped（含 MD1：使用案例的規則與斷言、確定的排版、ER 的輸出逐位元不變、編輯器的鍵盤與無障礙名稱）、Production build（預設與 REGIONAL_WORLD 旗標開）、E2E 桌機＋手機旗標關 607 passed／2 failed／303 skipped（只剩 main 既有回歸 #36 的 D.3-5c、D.3-6d，單獨重跑仍失敗）；新增 e2e/model-diagram.spec.ts：每個建模練習只用鍵盤從起始圖建出參考圖、檢查通過、文字版與參考一致、頁面同時有「UML 的規定」與「本課的規則」、375px 沒有水平捲動且選單 16px、只有建模課載入編輯器；個案練習板在手機上的選單與輸入框改為 16px（e2e 斷言）；旗標開 50 passed；初始 JavaScript：`/`、`/curriculum`、`/regions/cs` 不變；洩漏掃描乾淨 |
| 67 | 2026-12-06 | UI01、UI02、UI03、UI04 | `acb80d4` | #115 | `e9fe5eb` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 185 檔 5748 passed／9 skipped（每堂 UI 課的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過，都在 Chromium）、Production build（預設與 REGIONAL_WORLD、P9 旗標開）、E2E 桌機＋手機旗標關 625 passed／4 failed／303 skipped（#36 的兩個，與負載敏感的 D.3-5b 桌機與手機，單獨重跑通過）；新增入門面板練習的鍵盤 E2E（起始不通過、解答通過、產生的 CSS、收合、重設）、375px 版面、深色主題對比、完成進度與載入檢查；初始 JavaScript 不變；合併 main 5fae047（SA-2a）後 Vitest 188 檔 5872 passed／9 skipped，相關 E2E 319 passed／9 skipped |
| 68 | 2026-12-06 | UI05、UI06 | `47a7a07` | #117 | `b3bcb1f` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 188 檔 5876 passed／9 skipped（UI05、UI06 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過，都在 Chromium）、Production build、E2E 桌機＋手機 630 passed／11 failed／303 skipped（單獨重跑後只剩 #36 的 D.3-5c 兩項與 D.3-6d 一項；其餘是負載敏感的 3D 與計時測試，單獨重跑通過）、E2E 新增中階面板的鍵盤走查與 UI05 的預覽寬度，並以故意少設一個控制項證明會失敗、旗標開 REGIONAL_WORLD 50 passed、/、/curriculum、/regions/design 的初始 JavaScript 逐檔相同 |
| 69 | 2026-12-07 | UI07、UI08、UI09 | `6f6801c` | #120 | `0d5427e` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，警告與 main 相同）、Vitest 188 檔 5891 passed／1 failed／9 skipped（唯一的失敗是 KUB12 在高負載下超過 5 秒，單獨重跑通過；UI07–UI09 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過，都在 Chromium）、Production build、E2E 桌機＋手機 645 passed／2 failed／303 skipped（兩項是 #36 的 D.3-5c 與 D.3-6d，單獨重跑仍失敗，與 main 相同）、E2E 的練習迴圈以鍵盤選關鍵字選單，並以故意少設 UI07 的一個關鍵字控制項證明會失敗、旗標開 REGIONAL_WORLD 50 passed／10 skipped、/、/curriculum、/regions/design 的初始 JavaScript 逐檔相同 |
| 70 | 2026-12-07 | UI10、UI11 | `e63b265` | #123 | `0cb10ad` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，12 個警告都在沒有改的檔案，與動工前相同）、Vitest 197 檔 6041 passed／1 failed／9 skipped（唯一的失敗是 world-paths 的 case-analysis 科目還沒加上 ui-design，改正後與 sa-capability、mis-capability 一起重跑 178 項通過；UI10、UI11 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過，都在 Chromium）、Production build（.next/static/chunks 的 96 個 chunk 與動工前逐檔相同）、E2E 指定的六個 spec 桌機＋手機 347 passed／9 skipped／0 failed、完整 E2E 665 passed／2 failed／303 skipped（兩項是 #36 的 D.3-5c 與 D.3-6d，單獨重跑仍失敗，與動工前相同）、個案 E2E 以鍵盤走過 UI10 的色塊表格與對比題（兩種捨入、「:1」、多一位與常見錯誤是「不對」、其他單位是格式錯誤），並以故意把 UI10 粗體註記的等級填成 AA、故意少設 UI11 的 added-stroke 證明兩個迴圈都會失敗、/、/curriculum、/regions/design 的初始 JavaScript 逐檔相同，UI10、UI11 的課程頁與 UI09 是同一組 script、洩題掃描 src 與 docs 乾淨 |
| 71 | 2026-12-07 | UI12、UI13、UI14 | `d9e3b60` | #124 | `9d93b5d` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，12 個警告都在沒有改的檔案，與 UI-3 相同）、Vitest 197 檔 6048 passed／0 failed／9 skipped（UI12–UI14 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過，都在 Chromium）、Production build（.next/static/chunks 的 96 個 chunk 與 UI-3 逐檔相同）、E2E 指定的六個 spec 桌機＋手機 361 passed／9 skipped／2 failed（兩項都是新寫的 UI14 寬度測試以為 600px 時表格仍是 520px；課程的表格 width: 100%、min-width: 520px，600px 時填滿；改正測試的期望後單獨重跑 2 passed）、完整 E2E 680 passed／3 failed／303 skipped（三項是 candidate-integration 的 D.3-5c、D.3-5b、D.3-6d；單獨重跑時 D.3-5b 通過，D.3-5c 與 D.3-6d 是 #36 已知的兩項，與動工前相同）、旗標開（LOGIC_ISLAND_REGIONAL_WORLD=1）的建置與 regional-world、island-interactions 50 passed／10 skipped／0 failed，之後以預設設定重新建置（與第一次的 UI-4 建置逐檔相同）、面板迴圈走過 UI12–UI14 每個中階與進階的練習，並以故意略過 UI12 結帳頁焦點外框的 focus-width 證明迴圈會失敗、UI14 以手寫 CSS 解題、UI12 以鍵盤操作狀態切換器、UI13 以鍵盤按頁面的「深色模式」、UI14 分店比較表的兩種寬度、375px 的 UI01–UI14、/、/curriculum、/regions/design、/learn/color-contrast 的初始 JavaScript 逐檔相同，UI12–UI14 的課程頁與 UI09 是同一組 script、洩題掃描 src 與 docs 乾淨 |
| 72 | 2026-12-07 | UI15 | `fda50c6` | #126 | `4907974` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，12 個警告都在沒有改的檔案，與 UI-4 相同）、Vitest 197 檔 6050 passed／0 failed／9 skipped（UI15 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過，都在 Chromium）、Production build（.next/static/chunks 的 96 個 chunk 與 UI-4 逐檔相同）、E2E 指定的六個 spec 桌機＋手機 369 passed／9 skipped／0 failed、完整 E2E 687 passed／2 failed／303 skipped（兩項是 candidate-integration 的 D.3-5c、D.3-6d，單獨重跑仍然失敗，是 #36 已知、與動工前相同的兩項）、旗標開（LOGIC_ISLAND_REGIONAL_WORLD=1）的建置與 regional-world、island-interactions 50 passed／10 skipped／0 failed，之後以預設設定重新建置（與第一次的 UI-5 建置逐檔相同）、面板迴圈走過 UI15 的五個頁面與五關，並以故意略過第二關的寬版邊界（margin）證明迴圈會失敗、UI15 的五個關卡以鍵盤走過（目標與說明沒有反引號）、UI15 的分類與矩陣以鍵盤走過、375px 的 UI01–UI15、/、/curriculum、/regions/design、/learn/color-contrast 與 UI01–UI14 的初始 JavaScript 逐檔相同，UI15 的課程頁與 UI09 是同一組 script、洩題掃描 src 與 docs 乾淨 |
| 73 | 2026-12-07 | IXD01、IXD02、IXD03 | `50b5a04` | #129 | `b14d434` | 驗證器、發布閘門、TypeScript、ESLint（0 個錯誤，12 個警告都在沒有改的檔案，與 UI-5 相同）、Vitest 199 檔 6153 passed／0 failed／9 skipped、撰寫者的檢查 IXD01、IXD02、IXD03 各 8/8（IXD01 改類別名稱後重跑仍是 8/8）、UI 的建構器（uiFromBlueprint 的每一列與 ui-design 的課）輸出與整合前逐位元組相同、Production build 335 頁（整合前 332），.next/static/chunks 的 108 個 chunk 與整合前逐檔相同、E2E 指定的六個 spec 桌機＋手機第一次 381 passed／9 skipped／4 failed（IXD01 在 375px 水平溢出 14px：個案練習與 IXD 的 375px 測試，兩種專案各一項；改短 IXD01 的兩個類別名稱、重新建置之後）385 passed／9 skipped／0 failed、面板迴圈走過 IXD01、IXD02 的面板練習（IXD01 的加入書單以 W17 強制按下）、375px 的 IXD01–IXD02、個案迴圈以鍵盤走過 IXD01–IXD03 的九個個案練習、/、/curriculum、/regions/design 的初始 JavaScript 逐檔相同，IXD01–IXD03 的課程頁與 UI09 是同一組 script、洩題掃描 src 與 docs 乾淨 |
| 74 | 2026-12-08 | IXD04、IXD05 | `4b4282a` | #132 | `c224d1e` | TypeScript（0 個錯誤，含 e2e 的 spec）、ESLint（0 個錯誤，12 個警告都在沒有改的檔案，與 IXD-1a 相同）、Vitest 指定的 17 檔 973 passed／0 failed（ixd-capability 85 項、curriculum（驗證器、發布閘門）、island-registry、region-overview、route-contract（路由快照只多出 error-prevention-and-messages 與 form-design，預設建置與旗標開各一次）、ui／sa／mis-capability、webcode-capability、webcode-states、world、world-catalog、world-paths、island-interactions、devops／kube／llm-capability）、IXD04、IXD05 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過（curriculum-webcode，Chromium，有與沒有傳統捲軸，4 passed）、IXD04、IXD05 的 W18c 練習在 Chromium 的起始片段 IXD04 [通過, 不通過, 通過, 不通過, 不通過]、IXD05 六項都不通過，參考解答全部通過；完整 Vitest 199 檔 6166 passed／1 failed／9 skipped（失敗的是 world-review 的 P1-37 在 5 秒的限制上逾時，同一台機器同時有瀏覽器測試在跑；單獨重跑這個檔 9／9 passed，本批沒有改它涵蓋的程式）、Production build 337 頁（準備批次 335）、.next/static/chunks 的 108 個檔案與 IXD-1b 準備的建置逐檔相同、/、/curriculum、/regions/design 的初始 JavaScript 與基準相同、UI 的建構器輸出與基準逐位元組相同、E2E 指定的六個 spec（curriculum、webcode-lessons、case-analysis、navigation、island-interactions、case-board-hydration）桌機＋手機 397 passed／9 skipped／0 failed、洩題掃描本批 28 個檔案乾淨 |
| 75 | 2026-12-08 | IXD06、IXD07、IXD08、IXD09、IXD10 | `13b897c` | #133 | `583512c` | TypeScript（0 個錯誤，含 e2e 的 spec）、ESLint（0 個錯誤，12 個警告都在沒有改的檔案，與 IXD-1b 相同；整合時兩個新課程檔的警告，IXD06.ts 沒有用到的 WebControl 匯入與 IXD10.ts 沒有用到的 RIGHT_ORDER，由主導者刪除，教學內容不變）、Vitest 指定的 19 檔 993 passed／0 failed（ixd-capability、curriculum（驗證器、發布閘門）、route-contract（路由快照只多出 loading-empty-and-progress-states、navigation-patterns、accessibility-principles、keyboard-and-screen-reader-use、target-size-and-gestures，預設建置與旗標開各一次）、island-registry、region-overview、ui／sa／mis-capability、webcode-capability、webcode-states、world、world-catalog、world-paths、island-interactions、devops／kube／llm-capability、labs、site-nav）、IXD06–IXD10 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過（curriculum-webcode -t IXD06–IXD10，Chromium，10 passed）、四個 W18c 練習在 Chromium 的起始片段：IXD06 五項都不通過、IXD07 只有第三項（按一下之後 aria-expanded 變成 true）通過、IXD08 五項都不通過、IXD09 五項都不通過，參考解答全部通過；兩個進度文件以 curriculum-queue 與 course-progress 重新產生。主導者在檢查副本（main `c224d1e` 的樹＋本批）執行完整閘門：Vitest 199 檔 6179 passed／0 failed／9 skipped（含 case-board-dom 新增的一項：卡片以純文字命名）、Production build 342 頁（IXD-1b 337）、/、/curriculum、/regions/design 的初始 JavaScript 與 IXD-1b 相同、.next/static/chunks 只有個案課延遲載入的兩個 chunk 不同（個案板與檢查器，cardName）、UI 的建構器輸出與基準逐位元組相同、E2E 六個 spec（curriculum、webcode-lessons、case-analysis、navigation、island-interactions、case-board-hydration）桌機＋手機 419 passed／9 skipped／0 failed（第一次執行 IXD08 的排序題在桌機與手機都失敗：卡片的 `div` 標記讓測試比對的文字帶著反引號，同時暴露個案板的控制項名稱也帶著反引號；修正 cardName 之後全部通過）、洩題掃描本批 36 個檔案乾淨 |
| 76 | 2026-12-08 | IXD11、IXD12、IXD13 | `ee9b431` | #134 | `aac0777` | 整合者在檢查副本執行：TypeScript（0 個錯誤，含 e2e 的 spec）、ESLint（0 個錯誤，12 個警告都在沒有改的檔案）、Vitest 指定的 19 檔 995 passed／0 failed（ixd-capability（加上 IXD-3 的形狀與 IXD11 的 D2 資料契約兩項）、curriculum（驗證器、發布閘門）、route-contract（路由快照只多出 motion-and-reduced-motion、prototype-testing-and-iteration、ux-writing-and-microcopy，預設建置與旗標開各一次）、island-registry、region-overview、ui／sa／mis-capability、webcode-capability、webcode-states、world、world-catalog、world-paths、island-interactions、devops／kube／llm-capability、labs、site-nav）、IXD11–IXD13 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過（curriculum-webcode -t IXD1[123]，Chromium，6 passed）、IXD13 的 W18c 練習在 Chromium 的起始片段六項都不通過，參考解答全部通過；兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認。主導者在檢查副本（IXD-2 的樹＋本批）執行完整閘門：Vitest 199 檔 6186 passed／1 failed／9 skipped（失敗的是 world-review 的 P1-37 在 5 秒限制上逾時，同時有另一組 E2E；單獨重跑 9／9 passed，本批沒有改它涵蓋的程式）、Production build 345 頁（IXD-2 342）、/、/curriculum、/regions/design 的初始 JavaScript 與 IXD-2 相同、.next/static/chunks 的 JavaScript 全部相同，只有一個全站 CSS 檔不同（Tailwind 自動掃描原始碼，把 IXD11 課文裡的 ease-in、ease-in-out 當成 class，多產生兩條沒有用到的 utility，+241 位元組）、UI 的建構器輸出與基準逐位元組相同、E2E 六個 spec 桌機＋手機 437 passed／9 skipped／0 failed（D2 的測試在 reducedMotion no-preference 與 reduce 兩種設定下各一次）、洩題掃描本批 29 個檔案乾淨 |
| 77 | 2026-12-08 | IXD14 | `733e814` | #135 | `486d3a7` | 整合者在檢查副本執行：TypeScript（0 個錯誤，含 e2e 的 spec）、ESLint（0 個錯誤，12 個警告都在沒有改的檔案，與 IXD-3 相同）、Vitest 指定的 20 檔 1013 passed／0 failed（ixd-capability（92 項，加上 IXD-4 的四項：IXD14 的三種模式與練習、D1 挑戰的資料契約、五個關卡只引用已發布的 IXD 課且沒有反引號、個案的部分；全島 14 堂、沒有規劃中的大綱）、curriculum（驗證器、發布閘門）、route-contract（路由快照只多出 interaction-design-capstone，預設建置與旗標開各一次）、island-registry、region-overview、ui／sa／mis-capability、webcode-capability、webcode-states、world、world-catalog、world-paths、island-interactions、devops／kube／llm-capability、labs、site-nav、case-board-dom）、IXD14 的範例成立、參考解答通過、起始狀態與常見錯誤在它說的那一項不通過（curriculum-webcode -t IXD14，Chromium，一般與佔位的捲軸各一次，2 passed）、三個頁面練習在 Chromium 的起始狀態（以 checkWebExercise 探測，暫時的探測檔已刪除）：ixd14-x-form 六項中前兩項（頁面的指令稿標上 aria-invalid、焦點移到手機）通過、ixd14-x-keyboard（W18c）五項都不通過（整合時探測第三項「外框至少 2px」通過：沒有外框時 Chromium 的 outline-width 計算值仍是 3px；主導者修正 scale 檢查之後不通過）、ixd14-x-confirm（挑戰）六項都不通過，參考解答全部通過；兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認。主導者在檢查副本（IXD-3 的樹＋本批＋主導者的 scale 修正）執行完整閘門：TypeScript 0 個錯誤、ESLint 0 個錯誤（12 個警告都在沒有改的檔案）、Vitest 199 檔 6194 passed／0 failed／9 skipped（含 webcode-design 與 webcode-runner 新增的 scale 測試）、Production build 346 頁（IXD-3 345）、/、/curriculum、/regions/design 的初始 JavaScript 與 IXD-3 相同、.next/static/chunks 只有兩個 JavaScript 檔不同（延遲載入的設計檢查器，以及每個課程頁共用、只有其中的檢查器檔名不同的載入 chunk）、UI 的建構器輸出與基準逐位元組相同、E2E 六個 spec（curriculum、webcode-lessons、case-analysis、navigation、island-interactions、case-board-hydration）桌機＋手機 445 passed／9 skipped／0 failed（含 IXD14 的挑戰、綜合專題與 14 堂完成的測試）、洩題掃描本批 35 個檔案乾淨 |
| 78 | 2026-12-08 | MIS06、MIS07、MIS08、MIS09 | `bb6b6e9` | #140 | `c077683` | 主導者在整合副本（main `8eccf5c` 的樹＋本批）執行：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤（12 個警告都在沒有改的檔案，與 IXD-4 相同）、Vitest 199 檔 6194 passed／0 failed／9 skipped、Production build（世界旗標建置，與 Production 相同）355 頁、E2E 七個 spec（curriculum、webcode-lessons、case-analysis、navigation、island-interactions、case-board-hydration、regional-world）桌機＋手機第一次 494 passed／13 skipped／5 failed：MIS06 的兩個（桌機、手機）是測試的定位方式（「檢查」按鈕的部分符合，以及量了 checkbox 的字級），修正後 case-analysis 整份重跑 78 passed；regional-world 的三個是六個 worker 同時跑時 3D 場景超過 30 秒才就緒而逾時（本批沒有改 3D；在沒有本批的 main 上同樣重現，見合併 #137 之後的那一輪），整份以 2 個 worker 重跑 42 passed／8 skipped（MIS06–MIS09 的每個練習起始狀態不通過、只用鍵盤填入參考解答後通過、375 px 不水平捲動，含 MIS07、MIS09 的圖）；合併 #137 之後的樹（main 1b5cd51＋本批）另跑 tsc 0 個錯誤、Vitest 200 檔：與七個 spec 的 E2E 同時跑時 14 項逾時（終端機、Python、CLI 與讀取建置的重測試，都是 5 秒或 30 秒上限，沒有斷言失敗），這 7 個檔單獨重跑 564 passed，合計 6225 passed／9 skipped、世界旗標建置 355 頁、E2E（curriculum、case-analysis、regional-world）213 passed／9 skipped／2 failed，兩項都是 regional-world 的「/world/cs?stress=glb」（桌機、手機，3D 場景 30 秒內沒有穩定）；沒有本批的 main `1b5cd51` 以同一組三個 spec、同樣的 worker 數也是這兩項失敗（205 passed／9 skipped／2 failed），這個測試單獨以 6 個 worker 各重複 6 次兩邊都 12 passed，regional-world 以 2 個 worker 整份重跑 42 passed／8 skipped：是既有的負載逾時，不是本批造成的；兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認；洩題掃描：分支追蹤的 1647 個文字檔乾淨，推送前另掃 origin/main..mis/3-batch-78 的歷史（私有題庫只讀取）。四堂的 32 題觀念測驗逐題核對答案與解說的算式（漏斗、ROAS、加權完整率、CLV、年流失率） |
| 79 | 2026-12-09 | OPS01、OPS02、OPS03、OPS04 | `c8d1998` | #145 | `8278a5b` | 整合者在檢查副本執行：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤；Vitest 完整 201 檔 6251 passed／19 failed／9 skipped，19 項都是逾時（機器負載平均 20–28，其他 Session 的 Playwright 在跑），涉及的 6 檔（curriculum-sql、devops／docker／kube／model-capability 的終端機課重播、trials-ci-bootstrap）單獨重跑：curriculum-sql、model-capability、trials-ci-bootstrap 通過，KUB09–KUB15、CICD13 的重播在負載下仍逾時、以單一 worker 執行 KUB12、KUB15、OPS04 都通過；本批沒有改引擎與終端機模擬器。新增 ops-capability（OPS_SHAPES 與藍圖相符、OPS05／OPS13 等未對應的課一律拒絕、島嶼順序與單元、四堂的能力與活動），更新 curriculum、world、world-catalog、world-paths、island-registry、island-interactions、region-overview、regional-world、ui／python／terminal-capability 的堂數與島嶼順序；route-contract 的快照只多出 ai-engineering-overview、serving-ai-over-http、llm-gateway-and-provider-routing、containers-for-ai-services（預設建置與旗標開各一次）。Production build 354 頁（MIS-3 350）。E2E curriculum、navigation、island-interactions、regional-world 桌機＋手機 131 passed／57 skipped／0 failed（AI 群島的堂數 29／160、AI 工程與 MLOps 島的卡片與 4 堂連結、路線 J 30／66 與 L 55／60）。瀏覽器（next start，port 3125）：OPS04 第三個終端機練習逐行輸入參考解答，「檢查」三項全部通過；OPS01、OPS02、OPS03 在 375px 寬沒有水平捲動、主控台沒有錯誤。洩題掃描：本批 33 個檔案與 .next 5774 段文字都乾淨。兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認。 |
| 80 | 2026-12-09 | DSY01、DSY02、DSY03 | `e4c32ae` | #160 | `2bdebe5` | 主導者在整合副本（#152＋#150＋本批的樹）執行：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤（12 個警告都在沒有改的檔案）；Vitest 完整 202 檔 5944 passed／430 skipped／0 failed（略過的是 Java 與私有題庫的測試：本機沒有 JDK、副本旁沒有題庫）。第一次 27 個失敗：島嶼順序、島數與課數的契約清單尚未加上新島，以及 dsy-capability 驗證整份課綱超過 5 秒；清單逐一補上 DSY01–DSY03，dsy-capability 先跑 validateTerminalLessonsFirst()，沒有放寬斷言或時限。route-contract 的快照只多出 what-is-a-design-system、design-tokens、token-tiers。Production build 預先產生的 HTML 354 → 357；初始 JavaScript 與基準 6bd5710 逐位元組相同（/、/curriculum、/regions/design；static/chunks 的 JS 內容 0 個不同）。E2E（curriculum、navigation、island-interactions、case-analysis、webcode-lessons）桌機＋手機 461 passed／9 skipped／0 failed；新增的 DSY01–DSY03 在 320、375、390 px 的個案板測試（與 IXD04–IXD14 共用）桌機、手機都通過；DSY 的 web-code 10 項沒有 keyboard-not-covered 標註。副本裡另跑：DSY01–DSY03 × 桌機 1440／手機 320、375、390 × 淺色／深色 24 次都是 200、網站錯誤 0、字面 Markdown 0、水平溢出 0；三堂依序完成、重新整理後保留，島的進度 3／3 顯示已完成所有目前開放的課程。兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認；洩題掃描：origin/main..HEAD 62 段文字與 .next 4345 段文字都乾淨。三堂的 23 題觀念測驗逐題核對答案與解說。 |
| 81 | 2026-12-09 | MIS10、MIS11、MIS12、MIS13、MIS14 | `6c301ee` | #158 | `232be98` | 主導者在檢查副本（main `5215c20`，即 MIS-4a 合併後，加上本批）執行：TypeScript 0 個錯誤（含 e2e 的 spec）；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）；Vitest 完整 205 檔 6369 passed／0 failed／9 skipped（第一次執行）；release build（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）364 頁（main 359）；E2E `case-analysis`、`case-board-hydration`、`curriculum`、`sql`、`db-activities`、`model-diagram`、`navigation`、`island-interactions` 桌機＋手機（4 個 worker）253 passed／9 skipped／0 failed；`regional-world`（2 個 worker，旗標）38 passed／8 skipped／4 failed，4 項是 main 自 #145 起的 AI 區斷言（「3 座已開放 · 4 座規劃中」與 AI 工程與 MLOps 島「規劃中」，#150 修正），main 本身同樣 4 項，管理資訊系統島的斷言都通過。以 `next start` 開啟本批的建置：MIS10–MIS14 在 1280 與 375 px 都是 200、主控台沒有錯誤、沒有水平捲動，只有 MIS10 下載探索器的 chunk。較早在 #146 合併前的樹上第一次 E2E 246 passed／9 skipped／3 failed：MIS12 兩項是真的錯（兩張卡片前 24 個字相同，選單的無障礙名稱重複），改了內容並在 `mis-capability` 加上每個情境的卡片名稱互不相同的檢查（舊內容會失敗）；`island-interactions` 一項是負載下的逾時，本分支與基準各重跑 12 次都通過。洩題掃描：本批的檔案、提交與建置的課程頁都乾淨。 |
| 82 | 2026-12-09 | CLD01、CLD02 | `e6628ef` | #156 | `fe632d1` | 主導者在檢查副本執行：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤；Vitest 完整 202 檔 6277 passed／0 failed／9 skipped（合併 MD2 #144 之前的樹）；合併 main 8d5e695（MD2）之後 tsc、ESLint 與 28 檔（curriculum、cloud／sa／mis／ui／ixd／model／devops-capability、model-flow、world*、island-*、region-overview、regional-world、route-contract、case-*）993 passed，3 項是 KUB12「validated on its own」在負載下逾時（機器負載平均 18–28，單一 worker 重跑通過）。新增 cloud-capability（CLD_SHAPES 與藍圖相符、用到還沒建的 E41–E43 與 RTO 的課一律拒絕、島嶼順序與單元、CLD01–CLD02 的能力與活動、每個數字欄位只填數字通過、錯的數字是 value.wrong、加上 次/秒、ms、rps、Mbps、GB、IOPS、機器小時 是 value.format，unit 都屬於 CASE_UNIT）；更新 curriculum、world、world-catalog、world-paths、island-registry、island-interactions、sa／mis／ui／ixd／devops-capability 的堂數、島嶼順序與 case-analysis 的課與島；route-contract 的快照只多出 cloud-computing-fundamentals、regions-zones-and-accounts（預設建置與旗標開各一次）。Production build 356 頁（OPS-1 354）；/、/curriculum、/regions/sys 的初始 JavaScript 與 main 逐位元組相同，CLD01 的課程頁與 MIS01 載入相同的 15 個 script。E2E（next start，port 3125）：curriculum、navigation、island-interactions、regional-world 桌機＋手機全部通過；case-analysis 第一次 CLD02 的 cld02-x-zones 參考解答不通過（照參考解答打入「500 次/秒」，CASE_UNIT 沒有 次/秒 與 ms），改成欄位名稱寫單位、query 不帶 unit、題目寫明只填數字之後 CLD01、CLD02 桌機＋手機與島嶼的測試 8 passed；case-analysis 在桌機另有 375 px 字級（16 px 下限）的間歇失敗，每次是不同的課（讀到 12–13 px），沒有本批的 main aea99f0 以同樣方式建置與執行同樣失敗 5／39，交給 FE Session 另開只改測試的 PR，本批沒有改這個測試與下限；旗標建置（LOGIC_ISLAND_REGIONAL_WORLD=1）regional-world、island-interactions、navigation、world-topology 第一次 6 failed（系統區域的規劃中範例與導覽列、以及 OPS-1 留下的 AI 導覽列 3 座已開放），修正後 106 passed／24 skipped；P9 建置（LOGIC_ISLAND_P9_PROTOTYPE=1）p9-prototype 45 passed／4 failed（3D 飛行的影格數，負載平均 18），這 4 項與規劃中島嶼的測試以單一 worker 重跑全部通過。瀏覽器（next start）：CLD02 的可用區練習打入「500 次/秒」顯示「填一個數字」、錯的方案顯示不對，改正後全部通過、重設清空三個欄位；9 題測驗全對與「我已讀完本課內容」之後重新載入仍是已完成；CLD01 在 375 px 沒有水平捲動、控制項 16 px、主控台沒有錯誤。洩題掃描：分支歷史 44 段與 .next 4358 段文字都乾淨；兩堂沒有真實雲端業者的名稱。兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認。 |
| 83 | 2026-12-09 | SA07 | `381935e` | #154 | `1045150` | 在隔離副本（main `8d5e695` 的樹＋本批，與合併 MD2 之後的樹相同）執行：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤（12 個警告都在沒有改的檔案，與 MD2 相同）；Vitest 完整 203 檔，6 個 worker，第一次 6335 passed／1 failed／9 skipped（tests/world-review.test.tsx 的 release build 測試 5 秒逾時；單獨執行 MD2 的樹 1448 ms、本批 1422 ms，同樣 6 個 worker 的完整執行 MD2 的樹 6336 passed），第二次 6336 passed／9 skipped；Production build（只設 LOGIC_ISLAND_REGIONAL_WORLD=1）360 頁；初始 JavaScript 與 MD2 的建置相同（SA07 的頁面同樣 15 個檔案，延後載入的編輯器 chunk 多 34 位元組），CSS 相同；SA07 的 16 張圖在 Chromium 桌機與 375 px 都沒有超出形狀與容器，手機 scrollWidth 375；E2E（model-diagram、case-analysis、curriculum）桌機＋手機 179 passed／1 skipped（既有：剪貼簿只在桌機測），regional-world 的 CS region 4 passed（第一次 Playwright 的環境沒有設世界旗標，四項被略過，補上後重跑）；兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認；洩題掃描乾淨（私有題庫只讀取）。9 題觀念測驗逐題核對答案與解說。 |
| 84 | 2026-12-10 | 升版：MIS04、MIS08 | `32786bd` | #162 | `a0bca32` | 在隔離副本（SA07 的樹＋本批）執行：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤；受影響的 Vitest 15 個檔案 714 項通過；Vitest 完整執行在沒有其他工作同時執行時 203 個檔案 6,336 項通過（9 項略過；第二次執行的 53 項逾時是我同時在另一個副本跑型別檢查與複製造成的負載，輸出保留）；Production build（只設 LOGIC_ISLAND_REGIONAL_WORLD=1）360 頁，360 頁的初始 JavaScript 都與 SA07 的建置相同；E2E（桌機＋手機 Chromium）183 項通過、1 項跳過（既有：剪貼簿只在桌機測）；洩題掃描乾淨；兩個進度文件以 --check 確認。 |
| 85 | 2026-12-09 | DSY04、DSY05、DSY06 | `44c730c` | #164 | `d4e0a12` | 主導者在隔離副本（DSY-1 分支合併 main 5215c20 之後再加上本批的樹）執行：TypeScript 0 個錯誤；ESLint 0 個錯誤；Vitest 204 檔 6017 passed／1 failed／430 skipped，唯一失敗是 webcode-states 的狀態課清單少了 DSY05，補上後 18 passed；Production build 360 頁，初始 JavaScript 與 DSY-1 head 逐位元組相同；E2E 桌機＋手機 477 passed／9 skipped／0 failed，DSY 30 項沒有 keyboard-not-covered 標註；渲染矩陣 48 次與完成流程通過；洩題掃描 clean。 合併 main a0bca32（DSY-1、CLD-3a、MIS-BPMN）之後的樹 463edb7：TypeScript、ESLint 0 個錯誤；Vitest 210 檔 6113 passed／430 skipped／0 failed；build 373 個 HTML；初始 JS 與 main 相同，static/chunks 的 97 個 JS 檔內容完全相同；E2E（curriculum、navigation、island-interactions、case-analysis、webcode-lessons，桌機與手機）495 passed／9 skipped／0 failed；洩題掃描乾淨。 |
| 87 | 2026-12-09 | CLD03、CLD04、CLD05 | `8915704` | #159 | `0b29645` | 主導者在檢查副本執行：TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤；Vitest 完整 209 檔 6423 passed／9 skipped／0 failed（每一堂終端機課重播不變）；建置 359 頁；E2E 旗標關閉 133 passed，case-analysis CLD01、CLD02、CLD05 桌面與手機 6 passed，旗標開啟 175 passed；瀏覽器檢查 CLD03 終端機練習（典型錯誤失敗、參考解答通過、重設）、CLD03 與 CLD04 的 375 px；初始 JS 首頁、課綱、群島頁與 main 相同，課程頁 +46,068 位元組（gzip +15,984，E41）；洩漏掃描乾淨。network-protocol 控制項在 375 px 是 12–13 px 是既有問題（CN19 相同），另案處理。 |
| 88 | 2026-12-10 | CLD06、CLD07 | `cb36ded` | #161 | `14948f3` | 主導者在檢查副本（main `0b29645` 合併後）執行：TypeScript、ESLint 0 個錯誤；Vitest 209 檔 6438 passed／9 skipped；建置 366 頁；E2E 旗標關 133 passed、case-analysis CLD01／02／05／06 桌面與手機 10 passed、旗標開 175 passed；洩漏掃描乾淨（見 TESTING_STATUS 的 CLD-3a 一節）。 |
| 89 | 2026-12-11 | DSY07、DSY08、DSY09、DSY10 | `1af1950` | #171 | `94cbe9a` | 主導者在隔離副本執行（內容提交 1af1950）：TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告，與 main 相同）；Vitest 210 檔 6123 passed／430 skipped／0 failed；Production build 377 個 HTML，初始 JavaScript 與 main 相同；E2E（curriculum、navigation、island-interactions、case-analysis、webcode-lessons、phone-controls，桌機與手機）539 passed／9 skipped／2 failed，兩個失敗是手機寬度測試的輔助函式以部分名稱找到三個按鈕（7dc1829 修正，斷言不變），修正後 curriculum 97 passed／1 skipped／0 failed；渲染矩陣 80 次與完成流程通過；全課 console 掃描只有預期清單的 4 堂；375 與 320 px 的 4472 個控制項全部不小於 16 px；洩題掃描乾淨。 |
| 90 | 2026-12-11 | DSY11、DSY12 | `76ae560` | #180 | `45e0ef9` | 主導者在隔離副本執行（內容提交 76ae560，從 main 94cbe9a 開始）：TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告，與 main 相同）；Vitest 216 檔 6203 passed／435 skipped／0 failed；Production build 379 個 HTML，初始 JavaScript 與 DSY-3 合併後的樹相同；E2E（curriculum、navigation、island-interactions、case-analysis、webcode-lessons、phone-controls、model-diagram，桌機與手機）563 passed／9 skipped／0 failed；洩題掃描乾淨。合併 main 之前的同一批內容另外跑過渲染矩陣 96 次與完成流程、全課 console 掃描（只有預期清單的 4 堂）、375 與 320 px 的 4565 個控制項（全部不小於 16 px）。#172、#179 合併後併入 main f93ed2f 再跑一次，結果見 docs/handoff/TESTING_STATUS.md 的 DSY-4 一節。 |
| 91 | 2026-12-11 | ML01、ML02、ML03、ML04 | `e174bcd` | #179 | `f93ed2f` | 見 docs/handoff/TESTING_STATUS.md 的 ML-1 一節。 |
| 92 | 2026-12-11 | UX01、UX02、UX03、UX04 | `83c9dd7` | #183 | `3f23f8c` | 見 docs/handoff/TESTING_STATUS.md 的 UX-1 一節。 |
| 93 | 2026-12-11 | SA08、SA09 | `da68f82` | #184 | `43aa305` | 見 docs/handoff/TESTING_STATUS.md 的 SA-2c 一節。 |
| 94 | 2026-12-11 | ML05、ML06、ML07 | `99a25a7` | #188 | `77e3b14` | 見 docs/handoff/TESTING_STATUS.md 的 ML-2 一節。 |
| 95 | 2026-12-11 | ML08、ML09、ML10 | `6cac493` | #192 | `6872868` | 見 docs/handoff/TESTING_STATUS.md 的 ML-3 一節。 |
| 96 | 2026-12-11 | SA10、SA11 | `1ac32f9` | #187 | `ab60ab0` | 見 docs/handoff/TESTING_STATUS.md 的 SA-3a 一節。 |
| 97 | 2026-12-11 | UX05、UX06、UX07、UX08、UX09 | `47766a6` | #189 | `349cc5f` | 見 docs/handoff/TESTING_STATUS.md 的 UX-2 一節。 |
| 98 | 2026-12-12 | ML11、ML12、ML13 | `17f5a37` | #194 | `2161415` | 見 docs/handoff/TESTING_STATUS.md 的 ML-4 一節。 |
| 99 | 2026-12-12 | SA12、SA13、SA14、SA15、SA16 | `56d7bc5` | #196 | `2be3b4a` | 見 docs/handoff/TESTING_STATUS.md 的 ENG-MD6 ＋ SA-4 一節。 |
| 100 | 2026-12-12 | SA17、SA18、SA19、SA20 | `45aa952` | #198 | `cf876a7` | 見 docs/handoff/TESTING_STATUS.md 的 CA6 ＋ SA-5、SA-6 一節。 |
| 101 | 2026-12-12 | ML14 | `79c35d5` | #197 | `e8b0c8c` | 見 docs/handoff/TESTING_STATUS.md 的 ML-4b 一節。 |
| 102 | 2026-12-12 | ML15 | `482b656` | #199 | `2d9e299` | 見 docs/handoff/TESTING_STATUS.md 的 ML-4c 一節。 |
| 103 | 2026-12-12 | MIS15、MIS16 | `9221e22` | #201 | `4b7f49a` | 見 docs/handoff/TESTING_STATUS.md 的 MIS-4a 一節。 |
| 104 | 2026-12-12 | MIS17、MIS18、MIS19 | `8d3add9` | #206 | `16c8c42` | 見 docs/handoff/TESTING_STATUS.md 的 MIS-4b（批次 104）一節。 |
| 105 | 2026-12-12 | ML16 | `e60030d` | #202 | `d221053` | 見 docs/handoff/TESTING_STATUS.md 的 ML-5a 一節。 |
| 106 | 2026-12-12 | ML17 | `675d274` | #203 | `07a2958` | 見 docs/handoff/TESTING_STATUS.md 的 ML-5b 一節。 |
| 107 | 2026-12-12 | ML18 | `b41ba2b` | #205 | `2e28158` | 見 docs/handoff/TESTING_STATUS.md 的 ML-5c 一節。 |
| 108 | 2026-12-12 | MIS20 | `3ccb20c` | #212 | `2ac1bc6` | 見 docs/handoff/TESTING_STATUS.md 的 MIS-5（批次 108）一節。 |
| 109 | 2026-12-12 | ML19 | `3b02498` | #208 | `22aac59` | 見 docs/handoff/TESTING_STATUS.md 的 ML-6a 一節。 |
| 110 | 2026-12-12 | ML20、ML21 | `732bb48` | #211 | `af13498` | 見 docs/handoff/TESTING_STATUS.md 的 ML-6b、ML-6c 兩節。 |
| 111 | 2026-12-12 | ML22、ML23 | `ecba5eb` | #215 | `a979384` | 見 docs/handoff/TESTING_STATUS.md 的 ML-6d、ML-7a 兩節。 |
| 112 | 2026-12-12 | ML24、ML25 | `e2980e9` | #220 | `69d909b` | 見 docs/handoff/TESTING_STATUS.md 的 ML-7b、ML-7c 兩節。 |
| 113 | 2026-12-14 | UX10、UX11、UX12 | `2dd0754` | #226 | `0d3e65e` | 見 docs/handoff/TESTING_STATUS.md 的 UX-3 一節。 |
| 114 | 2026-12-14 | UX13、UX14、UX15 | `4a240c32` | #228 | `57e098f` | 見 docs/handoff/TESTING_STATUS.md 的 UX-4 一節。 |
| 115 | 2026-12-14 | DL01、DL02、DL03 | `9a314b5` | #227 | `97794a2` | 見 docs/handoff/TESTING_STATUS.md 的 DL-1（批次 115）一節。 |
| 116 | 2026-12-14 | DL04、DL05、DL06、DL07 | `98a1971` | #231 | `ea8b0d2` | 見 docs/handoff/TESTING_STATUS.md 的 DL-2（批次 116）一節。 |
| 117 | 2026-12-14 | GEN03、GEN04、GEN05 | `407d29d` | #234 | `06d35c7` | 見 docs/handoff/TESTING_STATUS.md 的 GEN-2（批次 117）一節。 |
| 118 | 2026-12-15 | GEN06、GEN07、GEN08 | `5602e79` | #238 | `6383a4a` | 見 docs/handoff/TESTING_STATUS.md 的 GEN-3（批次 118）一節。 |
| 119 | 2026-12-15 | GEN09、GEN10、GEN11、GEN12 | `dd093ca` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 GEN-4（批次 119）一節。 |
| 120 | 2026-12-15 | GEN13、GEN14 | `7ee3b16` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 GEN-5 一節。 |
| 121 | 2026-12-14 | CLD08 | `8a8e362` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 CLD-3b（批次 121）一節。 |
| 122 | 2026-12-15 | CLD09、CLD10 | `d23a64f` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 CLD-4（二）一節。 |
| 123 | 2026-12-15 | DL08 | `020de3f` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-3 一節。 |
| 124 | 2026-12-15 | OPS05 | `7c161df` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-2 一節。 |
| 125 | 2026-12-15 | GEN15 | `c8a32ff` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 GEN-6 一節。 |
| 126 | 2026-12-15 | DL09、DL10 | `73e1cc0` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-4a 一節。 |
| 127 | 2026-12-15 | DL11、DL12 | `1af8435` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-4b 一節。 |
| 128 | 2026-12-15 | DL13、DL14 | `f842528` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-5a 一節。 |
| 129 | 2026-12-15 | DL15、DL16 | `99ea6d4` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-5b 一節。 |
| 130 | 2026-12-15 | DL17、DL18 | `c4a8502` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-5c 一節。 |
| 131 | 2026-12-15 | CLD11 | `a62aec9` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 CLD-5（三）一節。 |
| 132 | 2026-12-15 | CLD12、CLD13 | `ac3207db` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 CLD-5（四）一節。 |
| 133 | 2026-12-15 | DL19、DL20 | `058d1f9` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-6a 一節。 |
| 134 | 2026-12-16 | DL21、DL22 | `64d4580` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-6b 一節。 |
| 135 | 2026-12-16 | DL23、DL24 | `90d711ea` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-6c 一節。 |
| 136 | 2026-12-16 | CLD14 | `0c875175` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 CLD-6（一）一節。 |
| 137 | 2026-12-16 | OPS06 | `9a3b67f3` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-3 一節。 |
| 138 | 2026-12-16 | DL25 | `40be1408` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 DL-6d 一節。 |
| 139 | 2026-12-16 | OPS07 | `5c8f6524` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-4 一節。 |
| 140 | 2026-12-16 | OPS08 | `9f20482d` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-5 一節。 |
| 141 | 2026-12-16 | LLM04、LLM05 | `038e3c1d` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-2a 一節。 |
| 142 | 2026-12-16 | LLM06、LLM07 | `99d3ac9e` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-2b 一節。 |
| 143 | 2026-12-16 | LLM08、LLM09 | `1494ef7c` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-2c 一節。 |
| 144 | 2026-12-16 | CLD15 | `5232dfad` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 CLD-6（三）一節。 |
| 145 | 2026-12-16 | OPS09 | `aab25229` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-6 一節。 |
| 146 | 2026-12-16 | OPS10 | `7fd42c44` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-7 一節。 |
| 147 | 2026-12-16 | OPS11 | `c50b6cc9` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-8 一節。 |
| 148 | 2026-12-16 | OPS12 | `7e84fe4e` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-9 一節。 |
| 149 | 2026-12-16 | OPS13 | `1c7db68c` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-10 一節。 |
| 150 | 2026-12-16 | OPS14 | `e6e060c6` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-11 一節。 |
| 151 | 2026-12-16 | LLM10、LLM11 | `4f047adc` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-3a 一節。 |
| 152 | 2026-12-16 | LLM12、LLM13 | `f1c9ac24` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-3b 一節。 |
| 153 | 2026-12-16 | LLM14、LLM15 | `4a1d706a` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-3c 一節。 |
| 154 | 2026-12-17 | LLM16、LLM17 | `aaf59cec` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-3d 一節。 |
| 155 | 2026-12-17 | LLM18、LLM19 | `f3c3a5c3` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-3e 一節。 |
| 156 | 2026-12-17 | LLM20 | `7262f526` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-3f 一節。 |
| 157 | 2026-12-21 | GEN16、AG01、AG02 | `c33eedec` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 GEN-7、AG-1 一節。 |
| 158 | 2026-12-21 | OPS15、OPS16、OPS17 | `3246451e` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-12 到 OPS-17 一節。 |
| 159 | 2026-12-21 | OPS18、OPS19、OPS20 | `7892628a` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 OPS-12 到 OPS-17 一節。 |
| 160 | 2026-12-17 | LLM21 | `51b23597` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-4a 一節。 |
| 161 | 2026-12-17 | LLM22、LLM23 | `14bc5665` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-4b 一節。 |
| 162 | 2026-12-17 | LLM24 | `d3701646` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-4c 一節。 |
| 163 | 2026-12-17 | LLM25 | `be2ccfa1` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 LLM-4d 一節。 |
| 164 | 2026-12-21 | AG03、AG04、AG05、AG06、AG07、AG08、AG09 | `293f0892` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 AG-2 一節。 |
| 165 | 2026-12-21 | AG10、AG11、AG12、AG13、AG14 | `79ef2d2c` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 AG-3 一節。 |
| 166 | 2026-12-21 | AG15、AG16、AG17、AG18 | `f31328ca` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 AG-4 一節。 |
| 167 | 2026-12-21 | AG19、AG20、AG21、AG22、AG23、AG24、GEN17、GEN18、GEN19 | `08209783` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 AG-5 一節。 |
| 168 | 2026-12-21 | AG25、GEN20 | `53be7dde` | — | 未合併 | 見 docs/handoff/TESTING_STATUS.md 的 AG-6 一節。 |

## 各區域與島嶼

| 區域 | 島嶼 | 代碼 | 已發布 | 規劃中 | 覆蓋率 |
|---|---|---|---|---|---|
| 程式與資訊群島 | 基礎程式島 | F | 20 | 0 | 100.0% |
| 程式與資訊群島 | 資料結構島 | DS | 20 | 0 | 100.0% |
| 程式與資訊群島 | 演算法島 | AL | 20 | 0 | 100.0% |
| 程式與資訊群島 | 程式語言島 | PL | 20 | 0 | 100.0% |
| 程式與資訊群島 | 資料庫應用島 | DB | 20 | 0 | 100.0% |
| 程式與資訊群島 | 計算機網路島 | CN | 20 | 0 | 100.0% |
| 程式與資訊群島 | 系統分析與設計島 | SA | 20 | 0 | 100.0% |
| 程式與資訊群島 | 管理資訊系統島 | MIS | 20 | 0 | 100.0% |
| AI 人工智慧群島 | AI 基礎島 | AIF | 20 | 0 | 100.0% |
| AI 人工智慧群島 | 機器學習島 | ML | 25 | 0 | 100.0% |
| AI 人工智慧群島 | 深度學習島 | DL | 25 | 0 | 100.0% |
| AI 人工智慧群島 | 大型語言模型島 | LLM | 25 | 0 | 100.0% |
| AI 人工智慧群島 | 生成式 AI 島 | GEN | 20 | 0 | 100.0% |
| AI 人工智慧群島 | AI 代理島 | AG | 25 | 0 | 100.0% |
| AI 人工智慧群島 | AI 工程與 MLOps 島 | OPS | 20 | 0 | 100.0% |
| 數位設計群島 | UI 設計島 | UI | 15 | 0 | 100.0% |
| 數位設計群島 | UX 研究島 | UX | 15 | 0 | 100.0% |
| 數位設計群島 | 互動設計島 | IXD | 14 | 0 | 100.0% |
| 數位設計群島 | 設計系統島 | DSY | 12 | 0 | 100.0% |
| 網頁與應用開發群島 | 網頁基礎島 | WEB | 15 | 0 | 100.0% |
| 網頁與應用開發群島 | 前端開發島 | FE | 15 | 0 | 100.0% |
| 網頁與應用開發群島 | 響應式設計島 | RWD | 12 | 0 | 100.0% |
| 網頁與應用開發群島 | 行動應用島 | MOB | 13 | 0 | 100.0% |
| 系統與雲端工程群島 | Linux 系統島 | LNX | 15 | 0 | 100.0% |
| 系統與雲端工程群島 | Docker 容器島 | DKR | 15 | 0 | 100.0% |
| 系統與雲端工程群島 | 網路與伺服器島 | SRV | 14 | 0 | 100.0% |
| 系統與雲端工程群島 | 雲端基礎設施島 | CLD | 15 | 0 | 100.0% |
| 系統與雲端工程群島 | DevOps 與 CI/CD 島 | CICD | 15 | 0 | 100.0% |
| 系統與雲端工程群島 | Kubernetes 與可靠性工程島 | KUB | 15 | 0 | 100.0% |

## 各課程

已發布或製作中的島嶼逐課列出；其餘島嶼的課程全部為規劃中，只列數量（見上表）。

### 程式與資訊群島 · 基礎程式島（F）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| F01 | 程式與演算法入門 | 完成 | 100% | variable-state（已實作） | 通過 | 先前階段 | 已發布 |
| F02 | 變數與資料型別 | 完成 | 100% | variable-state（已實作） | 通過 | 先前階段 | 已發布 |
| F03 | 輸入與輸出 | 完成 | 100% | variable-state（已實作） | 通過 | 先前階段 | 已發布 |
| F04 | 運算子與運算順序 | 完成 | 100% | variable-state（已實作） | 通過 | 先前階段 | 已發布 |
| F05 | 條件判斷 | 完成 | 100% | conditional-branch（已實作） | 通過 | 先前階段 | 已發布 |
| F06 | 多重條件與邏輯運算 | 完成 | 100% | conditional-branch（已實作） | 通過 | 先前階段 | 已發布 |
| F07 | For 迴圈 | 完成 | 100% | loop-execution（已實作） | 通過 | 先前階段 | 已發布 |
| F08 | While 迴圈 | 完成 | 100% | loop-execution（已實作） | 通過 | 先前階段 | 已發布 |
| F09 | 巢狀迴圈 | 完成 | 100% | loop-execution（已實作） | 通過 | 先前階段 | 已發布 |
| F10 | 字串基礎 | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| F11 | 一維陣列 | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| F12 | 二維陣列 | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| F13 | 函式基礎 | 完成 | 100% | function-call（已實作） | 通過 | 先前階段 | 已發布 |
| F14 | 參數與回傳值 | 完成 | 100% | function-call（已實作） | 通過 | 先前階段 | 已發布 |
| F15 | 變數作用域 | 完成 | 100% | function-call（已實作） | 通過 | 先前階段 | 已發布 |
| F16 | 字串與陣列操作 | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| F17 | 基本除錯技巧 | 完成 | 100% | variable-state（已實作） | 通過 | 先前階段 | 已發布 |
| F18 | 遞迴入門 | 完成 | 100% | recursion-trace（已實作） | 通過 | 先前階段 | 已發布 |
| F19 | 時間與空間複雜度入門 | 完成 | 100% | complexity（已實作） | 通過 | 先前階段 | 已發布 |
| F20 | 基礎程式島綜合挑戰 | 完成 | 100% | challenge-stages（已實作） | 通過 | 先前階段 | 已發布 |

### 程式與資訊群島 · 資料結構島（DS）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| D01 | 資料結構概論 | 完成 | 100% | ds-comparison（已實作） | 通過 | 先前階段 | 已發布 |
| D02 | Array 與 Dynamic Array | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| D03 | String Processing | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| D04 | Linked List | 完成 | 100% | linked-list（已實作） | 通過 | 先前階段 | 已發布 |
| D05 | Stack | 完成 | 100% | stack-queue（已實作） | 通過 | 先前階段 | 已發布 |
| D06 | Queue | 完成 | 100% | stack-queue（已實作） | 通過 | 先前階段 | 已發布 |
| D07 | Deque | 完成 | 100% | stack-queue（已實作） | 通過 | 先前階段 | 已發布 |
| D08 | Set | 完成 | 100% | hash-table（已實作） | 通過 | 先前階段 | 已發布 |
| D09 | Map / Dictionary | 完成 | 100% | hash-table（已實作） | 通過 | 先前階段 | 已發布 |
| D10 | Hash Table | 完成 | 100% | hash-table（已實作） | 通過 | 先前階段 | 已發布 |
| D11 | Tree 基礎 | 完成 | 100% | tree-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| D12 | Binary Tree | 完成 | 100% | tree-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| D13 | Tree Traversal | 完成 | 100% | tree-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| D14 | Binary Search Tree | 完成 | 100% | tree-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| D15 | Heap / Priority Queue | 完成 | 100% | heap（已實作） | 通過 | 先前階段 | 已發布 |
| D16 | Graph 基礎 | 完成 | 100% | graph-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| D17 | Adjacency List / Matrix | 完成 | 100% | graph-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| D18 | Disjoint Set Union | 完成 | 100% | disjoint-set（已實作） | 通過 | 先前階段 | 已發布 |
| D19 | 資料結構選型與複雜度 | 完成 | 100% | ds-comparison（已實作） | 通過 | 先前階段 | 已發布 |
| D20 | 資料結構島綜合挑戰 | 完成 | 100% | challenge-stages（已實作） | 通過 | 先前階段 | 已發布 |

### 程式與資訊群島 · 演算法島（AL）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| A01 | 演算法分析 | 完成 | 100% | complexity（已實作） | 通過 | 先前階段 | 已發布 |
| A02 | Simulation | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| A03 | Linear Search | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| A04 | Binary Search | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| A05 | Bubble / Selection / Insertion Sort | 完成 | 100% | sorting-steps（已實作） | 通過 | 先前階段 | 已發布 |
| A06 | Merge Sort | 完成 | 100% | sorting-steps（已實作） | 通過 | 先前階段 | 已發布 |
| A07 | Quick Sort | 完成 | 100% | sorting-steps（已實作） | 通過 | 先前階段 | 已發布 |
| A08 | Two Pointers | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| A09 | Sliding Window | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| A10 | Prefix Sum | 完成 | 100% | array-index（已實作） | 通過 | 先前階段 | 已發布 |
| A11 | Recursion 與分治 | 完成 | 100% | recursion-tree（已實作） | 通過 | 先前階段 | 已發布 |
| A12 | Backtracking | 完成 | 100% | recursion-tree（已實作） | 通過 | 先前階段 | 已發布 |
| A13 | Greedy | 完成 | 100% | greedy-choice（已實作） | 通過 | 先前階段 | 已發布 |
| A14 | BFS | 完成 | 100% | graph-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| A15 | DFS | 完成 | 100% | graph-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| A16 | Graph Shortest Path | 完成 | 100% | graph-traversal（已實作） | 通過 | 先前階段 | 已發布 |
| A17 | Dynamic Programming 入門 | 完成 | 100% | dp-table（已實作） | 通過 | 先前階段 | 已發布 |
| A18 | Knapsack 基礎 | 完成 | 100% | dp-table（已實作） | 通過 | 先前階段 | 已發布 |
| A19 | APCS 題型分析與解題策略 | 完成 | 100% | challenge-stages（已實作） | 通過 | 先前階段 | 已發布 |
| A20 | 演算法島綜合試煉 | 完成 | 100% | challenge-stages（已實作） | 通過 | 先前階段 | 已發布 |

### 程式與資訊群島 · 程式語言島（PL）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| PL01 | 程式設計典範 | 完成 | 100% | variable-state（已實作） | 通過 | `a73add0` | 已發布 |
| PL02 | 物件導向：封裝、繼承與介面 | 完成 | 100% | function-call（已實作） | 通過 | `a73add0` | 已發布 |
| PL03 | 函數式程式設計 | 完成 | 100% | function-call（已實作） | 通過 | `a73add0` | 已發布 |
| PL04 | 型別系統 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `a73add0` | 已發布 |
| PL05 | 泛型與多型 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `a73add0` | 已發布 |
| PL06 | 名稱綁定、作用域鏈與閉包 | 完成 | 100% | function-call（已實作） | 通過 | `8257a9b` | 已發布 |
| PL07 | 記憶體模型：堆疊與堆積 | 完成 | 100% | function-call（已實作） | 通過 | `8257a9b` | 已發布 |
| PL08 | 記憶體管理與垃圾回收 | 完成 | 100% | graph-traversal（已實作） | 通過 | `8257a9b` | 已發布 |
| PL09 | 錯誤處理模型 | 完成 | 100% | function-call（已實作） | 通過 | `8257a9b` | 已發布 |
| PL10 | 詞法分析：從字元到 Token | 完成 | 100% | variable-state（已實作） | 通過 | `8257a9b` | 已發布 |
| PL11 | 語法分析與抽象語法樹 | 完成 | 100% | tree-traversal（已實作） | 通過 | `3831212` | 已發布 |
| PL12 | 直譯器：走訪 AST 求值 | 完成 | 100% | recursion-trace（已實作） | 通過 | `3831212` | 已發布 |
| PL13 | 並行模型 | 完成 | 100% | variable-state（已實作） | 通過 | `3831212` | 已發布 |
| PL14 | 執行緒與同步 | 完成 | 100% | stack-queue（已實作） | 通過 | `3831212` | 已發布 |
| PL15 | 非同步：Promise、async／await 與事件迴圈 | 完成 | 100% | stack-queue（已實作） | 通過 | `3831212` | 已發布 |
| PL16 | 編譯流程與中間表示 | 完成 | 100% | graph-traversal（已實作） | 通過 | `ee75472` | 已發布 |
| PL17 | 虛擬機、位元組碼與 JIT | 完成 | 100% | stack-queue（已實作） | 通過 | `ee75472` | 已發布 |
| PL18 | 超程式設計與反射 | 完成 | 100% | function-call（已實作） | 通過 | `ee75472` | 已發布 |
| PL19 | 語言設計取捨 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `ee75472` | 已發布 |
| PL20 | 程式語言島綜合挑戰：打造迷你語言 | 完成 | 100% | challenge-stages（已實作） | 通過 | `316f4ec` | 已發布 |

### 程式與資訊群島 · 資料庫應用島（DB）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| DB01 | 資料庫與 DBMS 概念 | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB02 | 關聯式模型：表、鍵與關聯代數 | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB03 | 用 SELECT 查詢資料 | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB04 | 彙總函式與 GROUP BY | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB05 | 多表查詢：JOIN | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB06 | 子查詢、CTE 與視窗函式 | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB07 | 建立與修改資料：DDL、DML 與約束 | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB08 | ER 模型 | 完成 | 100% | 活動 erd-builder | 通過 | 先前階段 | 已發布 |
| DB09 | 從 ER 圖到資料表綱要 | 完成 | 100% | 活動 erd-builder | 通過 | 先前階段 | 已發布 |
| DB10 | 正規化 | 完成 | 100% | 活動 normalization-steps | 通過 | 先前階段 | 已發布 |
| DB11 | 索引與 B+ 樹 | 完成 | 100% | 活動 query-plan | 通過 | 先前階段 | 已發布 |
| DB12 | 查詢計畫與效能調校 | 完成 | 100% | 活動 query-plan | 通過 | 先前階段 | 已發布 |
| DB13 | 檢視表、預存程序與觸發器 | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB14 | 交易與 ACID | 完成 | 100% | 活動 transaction-timeline | 通過 | 先前階段 | 已發布 |
| DB15 | 隔離等級與並行控制 | 完成 | 100% | 活動 transaction-timeline | 通過 | 先前階段 | 已發布 |
| DB16 | 程式串接資料庫與 ORM | 完成 | 100% | 活動 protocol-sequence | 通過 | 先前階段 | 已發布 |
| DB17 | SQL Injection 與資料庫安全 | 完成 | 100% | 活動 sql-playground | 通過 | 先前階段 | 已發布 |
| DB18 | NoSQL 資料模型 | 完成 | 100% | 活動 ds-comparison | 通過 | 先前階段 | 已發布 |
| DB19 | 備份、複寫與擴展 | 完成 | 100% | 活動 architecture-diagram | 通過 | 先前階段 | 已發布 |
| DB20 | 資料庫應用島綜合挑戰：設計並實作資料庫系統 | 完成 | 100% | 活動 challenge-stages | 通過 | 先前階段 | 已發布 |

### 程式與資訊群島 · 計算機網路島（CN）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| CN01 | 網路分層模型 | 完成 | 100% | 活動 packet-journey | 通過 | `817fb7c` | 已發布 |
| CN02 | 實體層與網路效能：頻寬、延遲與吞吐量 | 完成 | 100% | 活動 packet-journey | 通過 | `817fb7c` | 已發布 |
| CN03 | 資料鏈結層、Ethernet 與交換器 | 完成 | 100% | 活動 packet-journey | 通過 | `817fb7c` | 已發布 |
| CN04 | Wi-Fi 與行動網路基礎 | 完成 | 100% | 活動 network-sequence | 通過 | `817fb7c` | 已發布 |
| CN05 | IP 位址與子網路 | 完成 | 100% | 活動 packet-journey | 通過 | `817fb7c` | 已發布 |
| CN06 | ARP、DHCP 與 NAT | 完成 | 100% | 活動 network-sequence | 通過 | `67cf67e` | 已發布 |
| CN07 | 路由與轉送 | 完成 | 100% | 活動 packet-journey | 通過 | `67cf67e` | 已發布 |
| CN08 | 路由協定：距離向量與鏈路狀態 | 完成 | 100% | 活動 packet-journey | 通過 | `67cf67e` | 已發布 |
| CN09 | TCP 與 UDP | 完成 | 100% | 活動 network-sequence | 通過 | `67cf67e` | 已發布 |
| CN10 | TCP 可靠傳輸、流量控制與壅塞控制 | 完成 | 100% | 活動 network-sequence | 通過 | `67cf67e` | 已發布 |
| CN11 | Socket 網路程式設計 | 完成 | 100% | stack-queue（已實作） | 通過 | `2ec7bee` | 已發布 |
| CN12 | DNS 與 HTTP | 完成 | 100% | 活動 packet-journey | 通過 | `2ec7bee` | 已發布 |
| CN13 | HTTPS 與 TLS | 完成 | 100% | 活動 network-sequence | 通過 | `2ec7bee` | 已發布 |
| CN14 | REST API 與 JSON | 完成 | 100% | variable-state（已實作） | 通過 | `2ec7bee` | 已發布 |
| CN15 | 快取、CDN 與 HTTP/2、HTTP/3 | 完成 | 100% | 活動 packet-journey | 通過 | `2ec7bee` | 已發布 |
| CN16 | WebSocket 與即時通訊 | 完成 | 100% | variable-state（已實作） | 通過 | `3a587ae` | 已發布 |
| CN17 | 網路除錯工具 | 完成 | 100% | 活動 packet-journey | 通過 | `3a587ae` | 已發布 |
| CN18 | 網路安全基礎 | 完成 | 100% | 活動 packet-journey | 通過 | `3a587ae` | 已發布 |
| CN19 | 防火牆、VPN 與零信任 | 完成 | 100% | 活動 packet-journey | 通過 | `3a587ae` | 已發布 |
| CN20 | 計算機網路島綜合挑戰：追蹤並打造一個網路服務 | 完成 | 100% | challenge-stages（已實作） | 通過 | `abb6614` | 已發布 |

### 程式與資訊群島 · 系統分析與設計島（SA）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| SA01 | 系統開發生命週期 | 完成 | 100% | 活動 case-analysis | 通過 | `e99a38e` | 已發布 |
| SA02 | 開發方法論：瀑布、迭代與敏捷 | 完成 | 100% | 活動 case-analysis | 通過 | `e99a38e` | 已發布 |
| SA03 | 可行性分析與系統提案 | 完成 | 100% | 活動 case-analysis | 通過 | `e99a38e` | 已發布 |
| SA04 | 需求擷取 | 完成 | 100% | 活動 requirements-board | 通過 | `e99a38e` | 已發布 |
| SA05 | 需求規格與使用者故事 | 完成 | 100% | 活動 requirements-board | 通過 | `e99a38e` | 已發布 |
| SA06 | 使用案例建模 | 完成 | 100% | 活動 uml-designer | 通過 | `180bf09` | 已發布 |
| SA07 | 流程建模：DFD 與 BPMN | 完成 | 100% | 活動 process-model | 通過 | `381935e` | 已發布 |
| SA08 | UML 類別圖 | 完成 | 100% | 活動 uml-designer | 通過 | `da68f82` | 已發布 |
| SA09 | UML 循序圖 | 完成 | 100% | 活動 uml-designer | 通過 | `da68f82` | 已發布 |
| SA10 | UML 活動圖與狀態圖 | 完成 | 100% | 活動 uml-designer | 通過 | `1ac32f9` | 已發布 |
| SA11 | 物件導向設計原則 | 完成 | 100% | 活動 uml-designer | 通過 | `1ac32f9` | 已發布 |
| SA12 | 軟體架構風格 | 完成 | 100% | 活動 uml-designer | 通過 | `56d7bc5` | 已發布 |
| SA13 | 設計模式概覽 | 完成 | 100% | 活動 uml-designer | 通過 | `56d7bc5` | 已發布 |
| SA14 | 使用者介面與體驗設計 | 完成 | 100% | 活動 case-analysis | 通過 | `56d7bc5` | 已發布 |
| SA15 | 設計文件與設計審查 | 完成 | 100% | 活動 uml-designer | 通過 | `56d7bc5` | 已發布 |
| SA16 | 測試策略 | 完成 | 100% | 活動 case-analysis | 通過 | `56d7bc5` | 已發布 |
| SA17 | 專案規劃、估算與風險管理 | 完成 | 100% | 活動 case-analysis | 通過 | `45aa952` | 已發布 |
| SA18 | 系統建置、版本管理與上線轉換 | 完成 | 100% | 活動 case-analysis | 通過 | `45aa952` | 已發布 |
| SA19 | 軟體維護與演進 | 完成 | 100% | 活動 case-analysis | 通過 | `45aa952` | 已發布 |
| SA20 | 系統分析與設計島綜合專題 | 完成 | 100% | 活動 challenge-stages | 通過 | `45aa952` | 已發布 |

### 程式與資訊群島 · 管理資訊系統島（MIS）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| MIS01 | 資訊系統與組織 | 完成 | 100% | 活動 case-analysis | 通過 | `a71a938` | 已發布 |
| MIS02 | 資訊系統的類型 | 完成 | 100% | 活動 case-analysis | 通過 | `a71a938` | 已發布 |
| MIS03 | 資訊系統策略與競爭優勢 | 完成 | 100% | 活動 case-analysis | 通過 | `a71a938` | 已發布 |
| MIS04 | 業務流程管理與改善 | 完成 | 100% | 活動 case-analysis | 通過 | `bb3db6d` | 已發布 |
| MIS05 | IT 基礎建設與雲端服務 | 完成 | 100% | 活動 case-analysis | 通過 | `bb3db6d` | 已發布 |
| MIS06 | 資料治理與資料品質 | 完成 | 100% | 活動 case-analysis | 通過 | `bb6b6e9` | 已發布 |
| MIS07 | 電子商務與數位平台 | 完成 | 100% | 活動 kpi-dashboard | 通過 | `bb6b6e9` | 已發布 |
| MIS08 | 企業資源規劃 ERP | 完成 | 100% | 活動 case-analysis | 通過 | `bb6b6e9` | 已發布 |
| MIS09 | 顧客關係管理 CRM | 完成 | 100% | 活動 kpi-dashboard | 通過 | `bb6b6e9` | 已發布 |
| MIS10 | 供應鏈管理 SCM | 完成 | 100% | 活動 case-analysis | 通過 | `6c301ee` | 已發布 |
| MIS11 | 資料倉儲與 OLAP | 完成 | 100% | 活動 sql-playground | 通過 | `6c301ee` | 已發布 |
| MIS12 | 商業智慧 | 完成 | 100% | 活動 kpi-dashboard | 通過 | `6c301ee` | 已發布 |
| MIS13 | 決策支援系統 | 完成 | 100% | 活動 case-analysis | 通過 | `6c301ee` | 已發布 |
| MIS14 | IT 治理 | 完成 | 100% | 活動 case-analysis | 通過 | `6c301ee` | 已發布 |
| MIS15 | 資訊安全管理與風險 | 完成 | 100% | 活動 case-analysis | 通過 | `9221e22` | 已發布 |
| MIS16 | 資訊倫理、隱私與法規 | 完成 | 100% | 活動 case-analysis | 通過 | `9221e22` | 已發布 |
| MIS17 | IT 專案組合與投資評估 | 完成 | 100% | 活動 case-analysis | 通過 | `8d3add9` | 已發布 |
| MIS18 | 數位轉型 | 完成 | 100% | 活動 case-analysis | 通過 | `8d3add9` | 已發布 |
| MIS19 | 資訊系統成敗個案分析 | 完成 | 100% | 活動 case-analysis | 通過 | `8d3add9` | 已發布 |
| MIS20 | 管理資訊系統島綜合專題 | 完成 | 100% | 活動 challenge-stages | 通過 | `3ccb20c` | 已發布 |

### AI 人工智慧群島 · AI 基礎島（AIF）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| AIF01 | AI 是什麼 | 完成 | 100% | conditional-branch（已實作） | 通過 | `8e4e3e5` | 已發布 |
| AIF02 | AI 的發展史與主要方法 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `8e4e3e5` | 已發布 |
| AIF03 | 智慧代理人 | 完成 | 100% | array-index（已實作） | 通過 | `8e4e3e5` | 已發布 |
| AIF04 | 問題形式化與無資訊搜尋 | 完成 | 100% | tree-traversal（已實作） | 通過 | `8e4e3e5` | 已發布 |
| AIF05 | 啟發式搜尋與 A* | 完成 | 100% | graph-traversal（已實作） | 通過 | `8e4e3e5` | 已發布 |
| AIF06 | 區域搜尋與最佳化 | 完成 | 100% | array-index（已實作） | 通過 | `8b8837c` | 已發布 |
| AIF07 | 對抗搜尋與 Minimax | 完成 | 100% | recursion-tree（已實作） | 通過 | `8b8837c` | 已發布 |
| AIF08 | Alpha-Beta 剪枝與遊戲 AI | 完成 | 100% | recursion-tree（已實作） | 通過 | `8b8837c` | 已發布 |
| AIF09 | 限制滿足問題 | 完成 | 100% | recursion-tree（已實作） | 通過 | `8b8837c` | 已發布 |
| AIF10 | 知識表示 | 完成 | 100% | graph-traversal（已實作） | 通過 | `8b8837c` | 已發布 |
| AIF11 | 命題邏輯與推論 | 完成 | 100% | dp-table（已實作） | 通過 | `dbe08e0` | 已發布 |
| AIF12 | 一階邏輯 | 完成 | 100% | variable-state（已實作） | 通過 | `dbe08e0` | 已發布 |
| AIF13 | AI 的機率基礎 | 完成 | 100% | dp-table（已實作） | 通過 | `dbe08e0` | 已發布 |
| AIF14 | 貝氏定理與機率推論 | 完成 | 100% | variable-state（已實作） | 通過 | `dbe08e0` | 已發布 |
| AIF15 | 貝氏網路 | 完成 | 100% | recursion-tree（已實作） | 通過 | `dbe08e0` | 已發布 |
| AIF16 | 馬可夫鏈與隱馬可夫模型 | 完成 | 100% | dp-table（已實作） | 通過 | `2877687` | 已發布 |
| AIF17 | 決策理論與效用 | 完成 | 100% | variable-state（已實作） | 通過 | `2877687` | 已發布 |
| AIF18 | 馬可夫決策過程入門 | 完成 | 100% | dp-table（已實作） | 通過 | `2877687` | 已發布 |
| AIF19 | 負責任的 AI | 完成 | 100% | dp-table（已實作） | 通過 | `2877687` | 已發布 |
| AIF20 | AI 基礎島綜合專題 | 完成 | 100% | challenge-stages（已實作） | 通過 | `fbc456a` | 已發布 |

### AI 人工智慧群島 · 機器學習島（ML）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| ML01 | 機器學習工作流程 | 完成 | 100% | 活動 data-explorer | 通過 | `e174bcd` | 已發布 |
| ML02 | NumPy 與 pandas 資料處理 | 完成 | 100% | 活動 data-explorer | 通過 | `e174bcd` | 已發布 |
| ML03 | 探索式資料分析 EDA | 完成 | 100% | 活動 data-explorer | 通過 | `e174bcd` | 已發布 |
| ML04 | 資料前處理與資料切分 | 完成 | 100% | 活動 data-explorer | 通過 | `e174bcd` | 已發布 |
| ML05 | 線性迴歸 | 完成 | 100% | 活動 regression-explorer | 通過 | `99a25a7` | 已發布 |
| ML06 | 過擬合與欠擬合 | 完成 | 100% | 活動 regression-explorer | 通過 | `99a25a7` | 已發布 |
| ML07 | 正則化：Ridge 與 Lasso | 完成 | 100% | 活動 regression-explorer | 通過 | `99a25a7` | 已發布 |
| ML08 | k-NN 最近鄰分類 | 完成 | 100% | 活動 classification-explorer | 通過 | `6cac493` | 已發布 |
| ML09 | 邏輯迴歸 | 完成 | 100% | 活動 classification-explorer | 通過 | `6cac493` | 已發布 |
| ML10 | 單純貝氏分類器 | 完成 | 100% | 活動 classification-explorer | 通過 | `6cac493` | 已發布 |
| ML11 | 決策樹 | 完成 | 100% | 活動 decision-tree-explorer | 通過 | `17f5a37` | 已發布 |
| ML12 | 集成學習：Bagging 與隨機森林 | 完成 | 100% | 活動 decision-tree-explorer | 通過 | `17f5a37` | 已發布 |
| ML13 | 梯度提升 | 完成 | 100% | 活動 decision-tree-explorer | 通過 | `17f5a37` | 已發布 |
| ML14 | 支援向量機 SVM | 完成 | 100% | 活動 classification-explorer | 通過 | `79c35d5` | 已發布 |
| ML15 | 特徵工程 | 完成 | 100% | 活動 data-explorer | 通過 | `482b656` | 已發布 |
| ML16 | k-means 分群 | 完成 | 100% | 活動 clustering-explorer | 通過 | `e60030d` | 已發布 |
| ML17 | 階層式分群與 DBSCAN | 完成 | 100% | 活動 clustering-explorer | 通過 | `675d274` | 已發布 |
| ML18 | 主成分分析 PCA | 完成 | 100% | 活動 data-explorer | 通過 | `b41ba2b` | 已發布 |
| ML19 | 模型評估指標 | 完成 | 100% | 活動 metric-explorer | 通過 | `3b02498` | 已發布 |
| ML20 | 交叉驗證 | 完成 | 100% | 活動 metric-explorer | 通過 | `732bb48` | 已發布 |
| ML21 | 不平衡資料處理 | 完成 | 100% | 活動 metric-explorer | 通過 | `732bb48` | 已發布 |
| ML22 | 超參數調整 | 完成 | 100% | 活動 metric-explorer | 通過 | `ecba5eb` | 已發布 |
| ML23 | scikit-learn Pipeline 與模型組合 | 完成 | 100% | 活動 metric-explorer | 通過 | `ecba5eb` | 已發布 |
| ML24 | 模型可解釋性 | 完成 | 100% | 活動 classification-explorer | 通過 | `e2980e9` | 已發布 |
| ML25 | 機器學習島綜合專題 | 完成 | 100% | 活動 challenge-stages | 通過 | `e2980e9` | 已發布 |

### AI 人工智慧群島 · 深度學習島（DL）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| DL01 | 神經網路基礎 | 完成 | 100% | 活動 nn-forward | 通過 | `9a314b5` | 已發布 |
| DL02 | 激活函數與損失函數 | 完成 | 100% | 活動 nn-forward | 通過 | `9a314b5` | 已發布 |
| DL03 | 梯度下降 | 完成 | 100% | 活動 gradient-descent | 通過 | `9a314b5` | 已發布 |
| DL04 | 計算圖與連鎖律 | 完成 | 100% | 活動 backprop-graph | 通過 | `98a1971` | 已發布 |
| DL05 | 反向傳播 | 完成 | 100% | 活動 backprop-graph | 通過 | `98a1971` | 已發布 |
| DL06 | 從零實作多層感知器 | 完成 | 100% | 活動 training-curves | 通過 | `98a1971` | 已發布 |
| DL07 | 權重初始化與梯度消失 | 完成 | 100% | 活動 training-curves | 通過 | `98a1971` | 已發布 |
| DL08 | PyTorch 入門 | 完成 | 100% | 活動 backprop-graph | 通過 | `020de3f` | 已完成（待合併） |
| DL09 | PyTorch 模型與訓練迴圈 | 完成 | 100% | 活動 training-curves | 通過 | `73e1cc0` | 已完成（待合併） |
| DL10 | PyTorch 資料集與 DataLoader | 完成 | 100% | 無（表格與逐步說明） | 通過 | `73e1cc0` | 已完成（待合併） |
| DL11 | 最佳化器：SGD、Momentum 與 Adam | 完成 | 100% | 活動 gradient-descent | 通過 | `1af8435` | 已完成（待合併） |
| DL12 | 深度學習正則化：Dropout 與 Batch Norm | 完成 | 100% | 活動 training-curves | 通過 | `1af8435` | 已完成（待合併） |
| DL13 | 卷積神經網路 CNN | 完成 | 100% | 活動 conv-visualizer | 通過 | `f842528` | 已完成（待合併） |
| DL14 | CNN 經典架構與殘差網路 | 完成 | 100% | 活動 conv-visualizer | 通過 | `f842528` | 已完成（待合併） |
| DL15 | 循環神經網路：RNN、LSTM 與 GRU | 完成 | 100% | 活動 sequence-model | 通過 | `99ea6d4` | 已完成（待合併） |
| DL16 | 注意力機制 | 完成 | 100% | 活動 attention-explorer | 通過 | `99ea6d4` | 已完成（待合併） |
| DL17 | 多頭注意力與位置編碼 | 完成 | 100% | 活動 attention-explorer | 通過 | `c4a8502` | 已完成（待合併） |
| DL18 | Transformer 架構 | 完成 | 100% | 活動 attention-explorer | 通過 | `c4a8502` | 已完成（待合併） |
| DL19 | 遷移學習與微調 | 完成 | 100% | 活動 training-curves | 通過 | `058d1f9` | 已完成（待合併） |
| DL20 | 序列建模實務 | 完成 | 100% | 活動 sequence-model | 通過 | `058d1f9` | 已完成（待合併） |
| DL21 | 深度學習訓練管線 | 完成 | 100% | 活動 training-curves | 通過 | `64d4580` | 已完成（待合併） |
| DL22 | 訓練除錯與視覺化 | 完成 | 100% | 活動 training-curves | 通過 | `64d4580` | 已完成（待合併） |
| DL23 | 神經網路可解釋性 | 完成 | 100% | 活動 conv-visualizer | 通過 | `90d711ea` | 已完成（待合併） |
| DL24 | 模型匯出與推論準備 | 完成 | 100% | 活動 inference-queue | 通過 | `90d711ea` | 已完成（待合併） |
| DL25 | 深度學習島綜合專題 | 完成 | 100% | 活動 challenge-stages | 通過 | `40be1408` | 已完成（待合併） |

### AI 人工智慧群島 · 大型語言模型島（LLM）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| LLM01 | 大型語言模型概觀 | 完成 | 100% | 活動 sampling-explorer | 通過 | `d2571b4` | 已發布 |
| LLM02 | Tokenization 斷詞 | 完成 | 100% | 活動 token-explorer | 通過 | `d2571b4` | 已發布 |
| LLM03 | 嵌入向量 | 完成 | 100% | 活動 embedding-space | 通過 | `d2571b4` | 已發布 |
| LLM04 | 用 Transformer 做語言模型 | 完成 | 100% | 活動 attention-explorer | 通過 | `038e3c1d` | 已完成（待合併） |
| LLM05 | 預訓練目標與資料 | 完成 | 100% | 活動 token-explorer | 通過 | `038e3c1d` | 已完成（待合併） |
| LLM06 | 規模法則與運算預算 | 完成 | 100% | 活動 scaling-budget | 通過 | `99d3ac9e` | 已完成（待合併） |
| LLM07 | 解碼策略與取樣 | 完成 | 100% | 活動 sampling-explorer | 通過 | `99d3ac9e` | 已完成（待合併） |
| LLM08 | 指令微調與聊天模型 | 完成 | 100% | 活動 prompt-lab | 通過 | `1494ef7c` | 已完成（待合併） |
| LLM09 | 使用 LLM API | 完成 | 100% | 活動 prompt-lab | 通過 | `1494ef7c` | 已完成（待合併） |
| LLM10 | 提示工程 | 完成 | 100% | 活動 prompt-lab | 通過 | `4f047adc` | 已完成（待合併） |
| LLM11 | 上下文與對話管理 | 完成 | 100% | 活動 token-explorer | 通過 | `4f047adc` | 已完成（待合併） |
| LLM12 | 結構化輸出 | 完成 | 100% | 活動 prompt-lab | 通過 | `f1c9ac24` | 已完成（待合併） |
| LLM13 | 函式呼叫基礎 | 完成 | 100% | 活動 tool-call-trace | 通過 | `f1c9ac24` | 已完成（待合併） |
| LLM14 | RAG 檢索增強生成 | 完成 | 100% | 活動 rag-explorer | 通過 | `4a1d706a` | 已完成（待合併） |
| LLM15 | 向量檢索 | 完成 | 100% | 活動 embedding-space | 通過 | `4a1d706a` | 已完成（待合併） |
| LLM16 | 文件切塊與索引 | 完成 | 100% | 活動 rag-explorer | 通過 | `aaf59cec` | 已完成（待合併） |
| LLM17 | 混合檢索與重排序 | 完成 | 100% | 活動 rag-explorer | 通過 | `aaf59cec` | 已完成（待合併） |
| LLM18 | 幻覺與安全 | 完成 | 100% | 活動 guardrail-sim | 通過 | `f3c3a5c3` | 已完成（待合併） |
| LLM19 | 偏好對齊：RLHF 與 DPO | 完成 | 100% | 活動 preference-lab | 通過 | `f3c3a5c3` | 已完成（待合併） |
| LLM20 | LLM 評估 | 完成 | 100% | 活動 eval-dashboard | 通過 | `7262f526` | 已完成（待合併） |
| LLM21 | 微調與 LoRA | 完成 | 100% | 活動 adapter-lab | 通過 | `51b23597` | 已完成（待合併） |
| LLM22 | 推論與 KV Cache | 完成 | 100% | 活動 inference-lab | 通過 | `14bc5665` | 已完成（待合併） |
| LLM23 | 模型量化 | 完成 | 100% | 活動 quantization-lab | 通過 | `14bc5665` | 已完成（待合併） |
| LLM24 | LLM 應用評估 | 完成 | 100% | 活動 eval-dashboard | 通過 | `d3701646` | 已完成（待合併） |
| LLM25 | 大型語言模型島綜合專題 | 完成 | 100% | 活動 challenge-stages | 通過 | `be2ccfa1` | 已完成（待合併） |

### AI 人工智慧群島 · 生成式 AI 島（GEN）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| GEN01 | 生成模型概觀 | 完成 | 100% | 活動 sampling-explorer | 通過 | `066baf0` | 已發布 |
| GEN02 | 自回歸生成模型 | 完成 | 100% | 活動 sampling-explorer | 通過 | `066baf0` | 已發布 |
| GEN03 | 自編碼器與 VAE | 完成 | 100% | 活動 latent-space | 通過 | `407d29d` | 已發布 |
| GEN04 | GAN 生成對抗網路 | 完成 | 100% | 活動 training-curves | 通過 | `407d29d` | 已發布 |
| GEN05 | 擴散模型 | 完成 | 100% | 活動 diffusion-steps | 通過 | `407d29d` | 已發布 |
| GEN06 | 流模型與 Flow Matching | 完成 | 100% | 活動 diffusion-steps | 通過 | `5602e79` | 已發布 |
| GEN07 | 擴散取樣器與排程 | 完成 | 100% | 活動 diffusion-steps | 通過 | `5602e79` | 已發布 |
| GEN08 | CLIP 與圖文對齊 | 完成 | 100% | 活動 embedding-space | 通過 | `5602e79` | 已發布 |
| GEN09 | 文字生成圖像：潛在擴散 | 完成 | 100% | 活動 multimodal-pipeline | 通過 | `dd093ca` | 已完成（待合併） |
| GEN10 | 條件生成與 Classifier-Free Guidance | 完成 | 100% | 活動 diffusion-steps | 通過 | `dd093ca` | 已完成（待合併） |
| GEN11 | ControlNet 與結構控制 | 完成 | 100% | 活動 multimodal-pipeline | 通過 | `dd093ca` | 已完成（待合併） |
| GEN12 | 圖像編輯與修補 | 完成 | 100% | 活動 diffusion-steps | 通過 | `dd093ca` | 已完成（待合併） |
| GEN13 | 影片生成 | 完成 | 100% | 活動 diffusion-steps | 通過 | `7ee3b16` | 已完成（待合併） |
| GEN14 | 語音合成 TTS | 完成 | 100% | 活動 multimodal-pipeline | 通過 | `7ee3b16` | 已完成（待合併） |
| GEN15 | 音樂與音訊生成 | 完成 | 100% | 活動 sequence-model | 通過 | `c8a32ff` | 已完成（待合併） |
| GEN16 | 視覺語言模型 | 完成 | 100% | 活動 multimodal-pipeline | 通過 | `c33eedec` | 已完成（待合併） |
| GEN17 | 生成結果評估 | 完成 | 100% | 活動 eval-dashboard | 通過 | `08209783` | 已完成（待合併） |
| GEN18 | 生成式創作工作流程 | 完成 | 100% | 活動 pipeline-diagram | 通過 | `08209783` | 已完成（待合併） |
| GEN19 | 著作權、倫理與浮水印 | 完成 | 100% | 活動 case-analysis | 通過 | `08209783` | 已完成（待合併） |
| GEN20 | 生成式 AI 島綜合專題 | 完成 | 100% | 活動 challenge-stages | 通過 | `53be7dde` | 已完成（待合併） |

### AI 人工智慧群島 · AI 代理島（AG）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| AG01 | Agent 架構 | 完成 | 100% | 活動 agent-workflow | 通過 | `c33eedec` | 已完成（待合併） |
| AG02 | LLM 作為推理核心 | 完成 | 100% | 活動 prompt-lab | 通過 | `c33eedec` | 已完成（待合併） |
| AG03 | 工具呼叫 | 完成 | 100% | 活動 tool-call-trace | 通過 | `293f0892` | 已完成（待合併） |
| AG04 | 工具介面設計 | 完成 | 100% | 活動 tool-call-trace | 通過 | `293f0892` | 已完成（待合併） |
| AG05 | ReAct：推理與行動交錯 | 完成 | 100% | 活動 agent-workflow | 通過 | `293f0892` | 已完成（待合併） |
| AG06 | Agent 迴圈 | 完成 | 100% | 活動 agent-workflow | 通過 | `293f0892` | 已完成（待合併） |
| AG07 | 規劃與執行 | 完成 | 100% | 活動 agent-workflow | 通過 | `293f0892` | 已完成（待合併） |
| AG08 | 上下文工程與短期記憶 | 完成 | 100% | 活動 memory-inspector | 通過 | `293f0892` | 已完成（待合併） |
| AG09 | 長期記憶 | 完成 | 100% | 活動 memory-inspector | 通過 | `293f0892` | 已完成（待合併） |
| AG10 | Agentic RAG | 完成 | 100% | 活動 rag-explorer | 通過 | `79ef2d2c` | 已完成（待合併） |
| AG11 | 工作流程模式 | 完成 | 100% | 活動 agent-workflow | 通過 | `79ef2d2c` | 已完成（待合併） |
| AG12 | MCP 模型上下文協定 | 完成 | 100% | 活動 network-sequence | 通過 | `79ef2d2c` | 已完成（待合併） |
| AG13 | 實作 MCP 伺服器 | 完成 | 100% | 活動 tool-call-trace | 通過 | `79ef2d2c` | 已完成（待合併） |
| AG14 | 以圖與狀態機編排 Agent | 完成 | 100% | 活動 agent-workflow | 通過 | `79ef2d2c` | 已完成（待合併） |
| AG15 | 多 Agent 系統 | 完成 | 100% | 活動 multi-agent-board | 通過 | `f31328ca` | 已完成（待合併） |
| AG16 | 人機協作與審批 | 完成 | 100% | 活動 agent-workflow | 通過 | `f31328ca` | 已完成（待合併） |
| AG17 | Agent 護欄 | 完成 | 100% | 活動 guardrail-sim | 通過 | `f31328ca` | 已完成（待合併） |
| AG18 | 提示注入與防禦 | 完成 | 100% | 活動 guardrail-sim | 通過 | `f31328ca` | 已完成（待合併） |
| AG19 | 沙箱與權限：程式與電腦操作 Agent | 完成 | 100% | 活動 guardrail-sim | 通過 | `08209783` | 已完成（待合併） |
| AG20 | Agent 評估 | 完成 | 100% | 活動 eval-dashboard | 通過 | `08209783` | 已完成（待合併） |
| AG21 | Agent 基準測試 | 完成 | 100% | 活動 eval-dashboard | 通過 | `08209783` | 已完成（待合併） |
| AG22 | Agent 可靠性：重試與冪等 | 完成 | 100% | 活動 tool-call-trace | 通過 | `08209783` | 已完成（待合併） |
| AG23 | Agent 成本與延遲 | 完成 | 100% | 活動 cost-calculator | 通過 | `08209783` | 已完成（待合併） |
| AG24 | Agent 追蹤與除錯 | 完成 | 100% | 活動 tool-call-trace | 通過 | `08209783` | 已完成（待合併） |
| AG25 | AI 代理島綜合專題：上線一個 Agent | 完成 | 100% | 活動 challenge-stages | 通過 | `53be7dde` | 已完成（待合併） |

### AI 人工智慧群島 · AI 工程與 MLOps 島（OPS）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| OPS01 | AI 工程與 MLOps 概觀 | 完成 | 100% | 活動 network-sequence | 通過 | `c8d1998` | 已發布 |
| OPS02 | 以 API 提供 AI 服務 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `c8d1998` | 已發布 |
| OPS03 | 模型閘道與供應商整合 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `c8d1998` | 已發布 |
| OPS04 | 容器與 Docker | 完成 | 100% | 活動 terminal-sim | 通過 | `c8d1998` | 已發布 |
| OPS05 | 模型產出物打包 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `7c161df` | 已完成（待合併） |
| OPS06 | 部署模式 | 完成 | 100% | 活動 deployment-simulator | 通過 | `9a3b67f3` | 已完成（待合併） |
| OPS07 | GPU 推論與批次處理 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `5c8f6524` | 已完成（待合併） |
| OPS08 | 自動擴展與負載管理 | 完成 | 100% | 活動 deployment-simulator | 通過 | `9f20482d` | 已完成（待合併） |
| OPS09 | 模型註冊與版本管理 | 完成 | 100% | 活動 pipeline-diagram | 通過 | `aab25229` | 已完成（待合併） |
| OPS10 | 資料與特徵管線 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `7fd42c44` | 已完成（待合併） |
| OPS11 | AI 系統的 CI／CD | 完成 | 100% | 活動 pipeline-diagram | 通過 | `c50b6cc9` | 已完成（待合併） |
| OPS12 | 持續訓練與再訓練 | 完成 | 100% | 活動 pipeline-diagram | 通過 | `7e84fe4e` | 已完成（待合併） |
| OPS13 | AI 系統可觀測性 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `1c7db68c` | 已完成（待合併） |
| OPS14 | 資料漂移與品質監控 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `e6e060c6` | 已完成（待合併） |
| OPS15 | 上線後評估管線 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `3246451e` | 已完成（待合併） |
| OPS16 | AI 成本最佳化 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `3246451e` | 已完成（待合併） |
| OPS17 | AI 系統安全與法規遵循 | 完成 | 100% | 無（表格與逐步說明） | 通過 | `3246451e` | 已完成（待合併） |
| OPS18 | AI 系統事故應變 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `7892628a` | 已完成（待合併） |
| OPS19 | SLO 與容量規劃 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `7892628a` | 已完成（待合併） |
| OPS20 | AI 工程島綜合專題：上線一個 AI 系統 | 完成 | 100% | 活動 challenge-stages | 通過 | `7892628a` | 已完成（待合併） |

### 數位設計群島 · UI 設計島（UI）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| UI01 | 介面設計是什麼：好介面的判準 | 完成 | 100% | 活動 dom-explorer | 通過 | `acb80d4` | 已發布 |
| UI02 | 視覺層級：大小、對比、位置 | 完成 | 100% | 活動 visual-hierarchy | 通過 | `acb80d4` | 已發布 |
| UI03 | 格式塔原則與分組 | 完成 | 100% | 活動 visual-hierarchy | 通過 | `acb80d4` | 已發布 |
| UI04 | 間距與節奏：4／8 pt 系統 | 完成 | 100% | 活動 dom-explorer | 通過 | `acb80d4` | 已發布 |
| UI05 | 版面格線與對齊 | 完成 | 100% | 活動 dom-explorer | 通過 | `47a7a07` | 已發布 |
| UI06 | 字體排印：字級、行高、行長 | 完成 | 100% | 活動 dom-explorer | 通過 | `47a7a07` | 已發布 |
| UI07 | 中文與多語排版 | 完成 | 100% | 活動 dom-explorer | 通過 | `6f6801c` | 已發布 |
| UI08 | 色彩基礎：色相、明度、彩度 | 完成 | 100% | 活動 dom-explorer | 通過 | `6f6801c` | 已發布 |
| UI09 | 色彩系統與語意色 | 完成 | 100% | 活動 dom-explorer | 通過 | `6f6801c` | 已發布 |
| UI10 | 對比與可讀性：WCAG 對比 | 完成 | 100% | 活動 case-analysis | 通過 | `e63b265` | 已發布 |
| UI11 | 圖示與圖像 | 完成 | 100% | 活動 dom-explorer | 通過 | `e63b265` | 已發布 |
| UI12 | 元件狀態：懸停、焦點、停用、錯誤 | 完成 | 100% | 活動 dom-explorer | 通過 | `d9e3b60` | 已發布 |
| UI13 | 深色模式與主題 | 完成 | 100% | 活動 dom-explorer | 通過 | `d9e3b60` | 已發布 |
| UI14 | 資料密集介面：表格與儀表板 | 完成 | 100% | 活動 dom-explorer | 通過 | `d9e3b60` | 已發布 |
| UI15 | UI 設計島綜合專題：重新設計一個畫面 | 完成 | 100% | 活動 challenge-stages | 通過 | `fda50c6` | 已發布 |

### 數位設計群島 · UX 研究島（UX）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| UX01 | 使用者體驗與可用性 | 完成 | 100% | 活動 case-analysis | 通過 | `83c9dd7` | 已發布 |
| UX02 | 以使用者為中心的設計流程 | 完成 | 100% | 活動 case-analysis | 通過 | `83c9dd7` | 已發布 |
| UX03 | 研究問題、研究計畫與研究倫理 | 完成 | 100% | 活動 case-analysis | 通過 | `83c9dd7` | 已發布 |
| UX04 | 使用者訪談 | 完成 | 100% | 活動 case-analysis | 通過 | `83c9dd7` | 已發布 |
| UX05 | 問卷與量化研究 | 完成 | 100% | 活動 case-analysis | 通過 | `47766a6` | 已發布 |
| UX06 | 觀察與情境研究 | 完成 | 100% | 活動 case-analysis | 通過 | `47766a6` | 已發布 |
| UX07 | 研究資料整理：親和圖 | 完成 | 100% | 活動 case-analysis | 通過 | `47766a6` | 已發布 |
| UX08 | 人物誌與待完成工作（JTBD） | 完成 | 100% | 活動 case-analysis | 通過 | `47766a6` | 已發布 |
| UX09 | 使用者旅程地圖 | 完成 | 100% | 活動 case-analysis | 通過 | `47766a6` | 已發布 |
| UX10 | 資訊架構：分類、標籤、導覽 | 完成 | 100% | 活動 case-analysis | 通過 | `2dd0754` | 已發布 |
| UX11 | 卡片分類與樹狀測試 | 完成 | 100% | 活動 case-analysis | 通過 | `2dd0754` | 已發布 |
| UX12 | User Flow 與任務流程 | 完成 | 100% | 活動 case-analysis | 通過 | `2dd0754` | 已發布 |
| UX13 | Wireframe：從低擬真到中擬真 | 完成 | 100% | 活動 case-analysis | 通過 | `4a240c32` | 已發布 |
| UX14 | 可用性測試與嚴重度評估 | 完成 | 100% | 活動 case-analysis | 通過 | `4a240c32` | 已發布 |
| UX15 | UX 研究島綜合專題：一個功能的研究報告 | 完成 | 100% | 活動 challenge-stages | 通過 | `4a240c32` | 已發布 |

### 數位設計群島 · 互動設計島（IXD）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| IXD01 | 可供性、訊號與回饋 | 完成 | 100% | 活動 dom-explorer | 通過 | `50b5a04` | 已發布 |
| IXD02 | 心智模型與一致性 | 完成 | 100% | 活動 dom-explorer | 通過 | `50b5a04` | 已發布 |
| IXD03 | 原型：低擬真與高擬真 | 完成 | 100% | 活動 case-analysis | 通過 | `50b5a04` | 已發布 |
| IXD04 | 錯誤預防與錯誤訊息 | 完成 | 100% | 活動 dom-explorer | 通過 | `4b4282a` | 已發布 |
| IXD05 | 表單設計 | 完成 | 100% | 活動 dom-explorer | 通過 | `4b4282a` | 已發布 |
| IXD06 | 載入、空狀態與進度 | 完成 | 100% | 活動 dom-explorer | 通過 | `13b897c` | 已發布 |
| IXD07 | 導覽模式 | 完成 | 100% | 活動 dom-explorer | 通過 | `13b897c` | 已發布 |
| IXD08 | 無障礙原則：POUR 與 WCAG | 完成 | 100% | 活動 case-analysis | 通過 | `13b897c` | 已發布 |
| IXD09 | 鍵盤與螢幕閱讀器的使用情境 | 完成 | 100% | 活動 dom-explorer | 通過 | `13b897c` | 已發布 |
| IXD10 | 目標尺寸、Fitts 定律與手勢設計 | 完成 | 100% | 活動 dom-explorer | 通過 | `13b897c` | 已發布 |
| IXD11 | 動效：時間、緩動與減少動態 | 完成 | 100% | 活動 dom-explorer | 通過 | `ee9b431` | 已發布 |
| IXD12 | 原型測試與迭代 | 完成 | 100% | 活動 case-analysis | 通過 | `ee9b431` | 已發布 |
| IXD13 | 介面文案與微文案 | 完成 | 100% | 活動 case-analysis | 通過 | `ee9b431` | 已發布 |
| IXD14 | 互動設計島綜合專題：可存取的互動原型 | 完成 | 100% | 活動 challenge-stages | 通過 | `733e814` | 已發布 |

### 數位設計群島 · 設計系統島（DSY）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| DSY01 | 什麼是設計系統 | 完成 | 100% | 活動 case-analysis | 通過 | `e4c32ae` | 已發布 |
| DSY02 | Design Tokens：色彩、字體、間距 | 完成 | 100% | 活動 dom-explorer | 通過 | `e4c32ae` | 已發布 |
| DSY03 | Token 分層：基礎、語意、元件 | 完成 | 100% | 活動 dom-explorer | 通過 | `e4c32ae` | 已發布 |
| DSY04 | 主題與多品牌 | 完成 | 100% | 活動 dom-explorer | 通過 | `44c730c` | 已發布 |
| DSY05 | 元件解剖：結構、變體、狀態 | 完成 | 100% | 活動 dom-explorer | 通過 | `44c730c` | 已發布 |
| DSY06 | 元件 API 規格：屬性與組合 | 完成 | 100% | 活動 case-analysis | 通過 | `44c730c` | 已發布 |
| DSY07 | 把無障礙內建到元件 | 完成 | 100% | 活動 dom-explorer | 通過 | `1af1950` | 已發布 |
| DSY08 | 設計系統文件 | 完成 | 100% | 活動 case-analysis | 通過 | `1af1950` | 已發布 |
| DSY09 | 版本、變更紀錄與廢棄 | 完成 | 100% | 活動 case-analysis | 通過 | `1af1950` | 已發布 |
| DSY10 | 設計到程式：Token 輸出管線 | 完成 | 100% | 活動 dom-explorer | 通過 | `1af1950` | 已發布 |
| DSY11 | 治理與貢獻流程 | 完成 | 100% | 活動 process-model | 通過 | `76ae560` | 已發布 |
| DSY12 | 設計系統島綜合專題：一個迷你設計系統 | 完成 | 100% | 活動 challenge-stages | 通過 | `76ae560` | 已發布 |

### 網頁與應用開發群島 · 網頁基礎島（WEB）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| WEB01 | 網頁如何運作：瀏覽器、HTML、CSS、JS | 完成 | 100% | 活動 dom-explorer | 通過 | `c535b52` | 已發布 |
| WEB02 | HTML 文件結構與語意元素 | 完成 | 100% | 活動 dom-explorer | 通過 | `c535b52` | 已發布 |
| WEB03 | 文字、連結、圖片與媒體 | 完成 | 100% | 活動 dom-explorer | 通過 | `c535b52` | 已發布 |
| WEB04 | 表單元素與原生驗證 | 完成 | 100% | 活動 dom-explorer | 通過 | `c535b52` | 已發布 |
| WEB05 | CSS 選擇器、串接與特異性 | 完成 | 100% | 活動 dom-explorer | 通過 | `e30e9b7` | 已發布 |
| WEB06 | 盒模型與一般排版流 | 完成 | 100% | 活動 dom-explorer | 通過 | `e30e9b7` | 已發布 |
| WEB07 | 定位與堆疊順序 | 完成 | 100% | 活動 dom-explorer | 通過 | `e30e9b7` | 已發布 |
| WEB08 | JavaScript 與 DOM：選取與修改 | 完成 | 100% | 活動 dom-explorer | 通過 | `c1fa1dd` | 已發布 |
| WEB09 | 事件與事件委派 | 完成 | 100% | 活動 dom-explorer | 通過 | `c1fa1dd` | 已發布 |
| WEB10 | 非同步 JavaScript：Promise 與 async／await | 完成 | 100% | 活動 dom-explorer | 通過 | `c1fa1dd` | 已發布 |
| WEB11 | fetch、JSON 與 API | 完成 | 100% | 活動 dom-explorer | 通過 | `c1eb675` | 已發布 |
| WEB12 | 瀏覽器儲存：localStorage 與 Cookie | 完成 | 100% | 活動 dom-explorer | 通過 | `c1eb675` | 已發布 |
| WEB13 | 語意 HTML 與 ARIA 的無障礙實作 | 完成 | 100% | 活動 dom-explorer | 通過 | `c1eb675` | 已發布 |
| WEB14 | 網頁效能基礎：載入與 Core Web Vitals | 完成 | 100% | 活動 dom-explorer | 通過 | `68744bd` | 已發布 |
| WEB15 | 網頁基礎島綜合專題：無框架的小型網站 | 完成 | 100% | 活動 challenge-stages | 通過 | `68744bd` | 已發布 |

### 網頁與應用開發群島 · 前端開發島（FE）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| FE01 | 為什麼需要框架與元件 | 完成 | 100% | 活動 dom-explorer | 通過 | `fe323ce` | 已發布 |
| FE02 | TypeScript 基礎型別 | 完成 | 100% | 活動 dom-explorer | 通過 | `fe323ce` | 已發布 |
| FE03 | TypeScript 介面、聯集與泛型 | 完成 | 100% | 活動 dom-explorer | 通過 | `fe323ce` | 已發布 |
| FE04 | 模組與建置工具 | 完成 | 100% | 活動 dom-explorer | 通過 | `5a46f84` | 已發布 |
| FE05 | React 元件與 JSX | 完成 | 100% | 活動 dom-explorer | 通過 | `5a46f84` | 已發布 |
| FE06 | Props 與 State | 完成 | 100% | 活動 dom-explorer | 通過 | `5a46f84` | 已發布 |
| FE07 | 事件、表單與受控元件 | 完成 | 100% | 活動 dom-explorer | 通過 | `5a46f84` | 已發布 |
| FE08 | Effect 與資料取得 | 完成 | 100% | 活動 dom-explorer | 通過 | `fe0b1c5` | 已發布 |
| FE09 | 狀態管理與資料流 | 完成 | 100% | 活動 dom-explorer | 通過 | `fe0b1c5` | 已發布 |
| FE10 | Next.js App Router：路由與版面 | 完成 | 100% | 活動 dom-explorer | 通過 | `91eec46` | 已發布 |
| FE11 | Server／Client Components 與渲染策略 | 完成 | 100% | 活動 dom-explorer | 通過 | `91eec46` | 已發布 |
| FE12 | 前端測試：單元與元件測試 | 完成 | 100% | 活動 dom-explorer | 通過 | `91eec46` | 已發布 |
| FE13 | 可存取的元件實作 | 完成 | 100% | 活動 dom-explorer | 通過 | `91eec46` | 已發布 |
| FE14 | 串流 UI 與 AI 介面 | 完成 | 100% | 活動 dom-explorer | 通過 | `7405258` | 已發布 |
| FE15 | 前端開發島綜合專題：Next.js 應用 | 完成 | 100% | 活動 challenge-stages | 通過 | `7405258` | 已發布 |

### 網頁與應用開發群島 · 響應式設計島（RWD）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| RWD01 | 響應式原則與行動優先 | 完成 | 100% | 活動 dom-explorer | 通過 | `d4b625e` | 已發布 |
| RWD02 | viewport 與相對單位 | 完成 | 100% | 活動 dom-explorer | 通過 | `d4b625e` | 已發布 |
| RWD03 | Flexbox 基礎：主軸與交錯軸 | 完成 | 100% | 活動 dom-explorer | 通過 | `d4b625e` | 已發布 |
| RWD04 | Flexbox 進階：伸縮、換行與對齊 | 完成 | 100% | 活動 dom-explorer | 通過 | `d4b625e` | 已發布 |
| RWD05 | CSS Grid 基礎 | 完成 | 100% | 活動 dom-explorer | 通過 | `6822cd7` | 已發布 |
| RWD06 | CSS Grid 進階：區域與自動排列 | 完成 | 100% | 活動 dom-explorer | 通過 | `6822cd7` | 已發布 |
| RWD07 | Media Query 與斷點策略 | 完成 | 100% | 活動 dom-explorer | 通過 | `6822cd7` | 已發布 |
| RWD08 | Container Query | 完成 | 100% | 活動 dom-explorer | 通過 | `6822cd7` | 已發布 |
| RWD09 | 流體字級與 clamp() | 完成 | 100% | 活動 dom-explorer | 通過 | `d3fc6a1` | 已發布 |
| RWD10 | 響應式圖片與媒體 | 完成 | 100% | 活動 dom-explorer | 通過 | `d3fc6a1` | 已發布 |
| RWD11 | 響應式導覽與表格 | 完成 | 100% | 活動 dom-explorer | 通過 | `d3fc6a1` | 已發布 |
| RWD12 | 響應式設計島綜合專題：一頁跨裝置版面 | 完成 | 100% | 活動 challenge-stages | 通過 | `d3fc6a1` | 已發布 |

### 網頁與應用開發群島 · 行動應用島（MOB）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| MOB01 | 行動情境與限制 | 完成 | 100% | 活動 dom-explorer | 通過 | `ccc6889` | 已發布 |
| MOB02 | 行動 UI 模式：Tab bar、Drawer、Bottom sheet | 完成 | 100% | 活動 dom-explorer | 通過 | `ccc6889` | 已發布 |
| MOB03 | 觸控目標與手勢的實作 | 完成 | 100% | 活動 dom-explorer | 通過 | `ccc6889` | 已發布 |
| MOB04 | Pointer Events 與觸控事件 | 完成 | 100% | 活動 dom-explorer | 通過 | `ccc6889` | 已發布 |
| MOB05 | 行動表單與虛擬鍵盤 | 完成 | 100% | 活動 dom-explorer | 通過 | `6989a82` | 已發布 |
| MOB06 | 安全區域、方向與動態視窗高度 | 完成 | 100% | 活動 dom-explorer | 通過 | `6989a82` | 已發布 |
| MOB07 | 原生、跨平台與 PWA 的選擇 | 完成 | 100% | 活動 dom-explorer | 通過 | `6989a82` | 已發布 |
| MOB08 | PWA 基礎：Manifest 與安裝 | 完成 | 100% | 活動 dom-explorer | 通過 | `6989a82` | 已發布 |
| MOB09 | Service Worker 與離線 | 完成 | 100% | 活動 dom-explorer | 通過 | `8f83539` | 已發布 |
| MOB10 | 行動效能與省電 | 完成 | 100% | 活動 dom-explorer | 通過 | `8f83539` | 已發布 |
| MOB11 | 行動無障礙：螢幕閱讀器與縮放 | 完成 | 100% | 活動 dom-explorer | 通過 | `8f83539` | 已發布 |
| MOB12 | 行動裝置測試：模擬器與真機 | 完成 | 100% | 活動 dom-explorer | 通過 | `8f83539` | 已發布 |
| MOB13 | 行動應用島綜合專題：一個可離線的 PWA | 完成 | 100% | 活動 challenge-stages | 通過 | `8f83539` | 已發布 |

### 系統與雲端工程群島 · Linux 系統島（LNX）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| LNX01 | Linux 概論與發行版 | 完成 | 100% | 活動 terminal-sim | 通過 | `c6a378e` | 已發布 |
| LNX02 | 終端機與 Shell 基礎 | 完成 | 100% | 活動 terminal-sim | 通過 | `c6a378e` | 已發布 |
| LNX03 | Linux 檔案系統階層 | 完成 | 100% | 活動 terminal-sim | 通過 | `c6a378e` | 已發布 |
| LNX04 | 檔案與目錄操作 | 完成 | 100% | 活動 terminal-sim | 通過 | `c6a378e` | 已發布 |
| LNX05 | 文字處理、管線與重新導向 | 完成 | 100% | 活動 terminal-sim | 通過 | `343d3d0` | 已發布 |
| LNX06 | 使用者與群組 | 完成 | 100% | 活動 terminal-sim | 通過 | `343d3d0` | 已發布 |
| LNX07 | Linux 權限與 chmod | 完成 | 100% | 活動 terminal-sim | 通過 | `343d3d0` | 已發布 |
| LNX08 | Process 管理與訊號 | 完成 | 100% | 活動 terminal-sim | 通過 | `adbfde1` | 已發布 |
| LNX09 | 套件管理 | 完成 | 100% | 活動 terminal-sim | 通過 | `adbfde1` | 已發布 |
| LNX10 | systemd 與服務管理 | 完成 | 100% | 活動 terminal-sim | 通過 | `adbfde1` | 已發布 |
| LNX11 | 日誌與 journalctl | 完成 | 100% | 活動 terminal-sim | 通過 | `adbfde1` | 已發布 |
| LNX12 | SSH 遠端連線與金鑰 | 完成 | 100% | 活動 network-sequence | 通過 | `9b8d25f` | 已發布 |
| LNX13 | Bash Script 撰寫 | 完成 | 100% | 活動 terminal-sim | 通過 | `9b8d25f` | 已發布 |
| LNX14 | 排程：cron 與 systemd timer | 完成 | 100% | 活動 terminal-sim | 通過 | `9b8d25f` | 已發布 |
| LNX15 | Linux 系統島綜合專題：維護一台伺服器 | 完成 | 100% | 活動 challenge-stages | 通過 | `81b5427` | 已發布 |

### 系統與雲端工程群島 · Docker 容器島（DKR）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| DKR01 | 容器概念：與虛擬機的差異 | 完成 | 100% | 活動 network-sequence | 通過 | `15164ca` | 已發布 |
| DKR02 | Docker 架構：Client、Daemon 與 Registry | 完成 | 100% | 活動 network-sequence | 通過 | `15164ca` | 已發布 |
| DKR03 | Image 與 Container 的生命週期 | 完成 | 100% | 活動 terminal-sim | 通過 | `15164ca` | 已發布 |
| DKR04 | Docker CLI 常用指令 | 完成 | 100% | 活動 terminal-sim | 通過 | `15164ca` | 已發布 |
| DKR05 | 撰寫 Dockerfile | 完成 | 100% | 活動 terminal-sim | 通過 | `f5ec4fe` | 已發布 |
| DKR06 | Image 分層與建置快取 | 完成 | 100% | 活動 terminal-sim | 通過 | `f5ec4fe` | 已發布 |
| DKR07 | Volume 與資料保存 | 完成 | 100% | 活動 terminal-sim | 通過 | `6ee5d86` | 已發布 |
| DKR08 | 容器網路 | 完成 | 100% | 活動 terminal-sim | 通過 | `6ee5d86` | 已發布 |
| DKR09 | Docker Compose 多容器應用 | 完成 | 100% | 活動 terminal-sim | 通過 | `e7780ec` | 已發布 |
| DKR10 | 多階段建置 | 完成 | 100% | 活動 terminal-sim | 通過 | `e7780ec` | 已發布 |
| DKR11 | Container Registry 與版本標籤 | 完成 | 100% | 活動 network-sequence | 通過 | `e7780ec` | 已發布 |
| DKR12 | 容器安全 | 完成 | 100% | 活動 terminal-sim | 通過 | `30ae066` | 已發布 |
| DKR13 | 容器除錯 | 完成 | 100% | 活動 terminal-sim | 通過 | `30ae066` | 已發布 |
| DKR14 | 健康檢查、資源限制與優雅關閉 | 完成 | 100% | 活動 terminal-sim | 通過 | `30ae066` | 已發布 |
| DKR15 | Docker 容器島綜合專題：容器化並準備上線 | 完成 | 100% | 活動 challenge-stages | 通過 | `a061844` | 已發布 |

### 系統與雲端工程群島 · 網路與伺服器島（SRV）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| SRV01 | 伺服器端的網路基礎：IP、Port 與 Socket | 完成 | 100% | 活動 terminal-sim | 通過 | `afde966` | 已發布 |
| SRV02 | 網域與 DNS 記錄管理 | 完成 | 100% | 活動 network-sequence | 通過 | `afde966` | 已發布 |
| SRV03 | 用 curl 觀察 HTTP 請求與回應 | 完成 | 100% | 活動 network-sequence | 通過 | `afde966` | 已發布 |
| SRV04 | TLS 憑證實務：申請、安裝與更新 | 完成 | 100% | 活動 network-sequence | 通過 | `733604d` | 已發布 |
| SRV05 | 網頁伺服器架構 | 完成 | 100% | 活動 network-sequence | 通過 | `733604d` | 已發布 |
| SRV06 | Nginx 設定入門 | 完成 | 100% | 活動 network-sequence | 通過 | `733604d` | 已發布 |
| SRV07 | 反向代理 | 完成 | 100% | 活動 network-sequence | 通過 | `9800551` | 已發布 |
| SRV08 | 負載平衡 | 完成 | 100% | 活動 network-sequence | 通過 | `9800551` | 已發布 |
| SRV09 | 伺服器防火牆：ufw 與 nftables | 完成 | 100% | 活動 terminal-sim | 通過 | `9800551` | 已發布 |
| SRV10 | SSH 通道與跳板機 | 完成 | 100% | 活動 network-sequence | 通過 | `9800551` | 已發布 |
| SRV11 | CDN 與快取設定 | 完成 | 100% | 活動 network-sequence | 通過 | `e63e54b` | 已發布 |
| SRV12 | 網路診斷工具 | 完成 | 100% | 活動 terminal-sim | 通過 | `e63e54b` | 已發布 |
| SRV13 | 伺服器故障排除方法 | 完成 | 100% | 活動 terminal-sim | 通過 | `e63e54b` | 已發布 |
| SRV14 | 網路與伺服器島綜合專題：架設 HTTPS 網站並追蹤請求 | 完成 | 100% | 活動 challenge-stages | 通過 | `ee3cd11` | 已發布 |

### 系統與雲端工程群島 · 雲端基礎設施島（CLD）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| CLD01 | 雲端運算概論與服務模型 | 完成 | 100% | 活動 case-analysis | 通過 | `e6628ef` | 已發布 |
| CLD02 | 區域、可用區與帳號結構 | 完成 | 100% | 活動 case-analysis | 通過 | `e6628ef` | 已發布 |
| CLD03 | 雲端虛擬機 | 完成 | 100% | 活動 terminal-sim | 通過 | `8915704` | 已發布 |
| CLD04 | VPC 與雲端網路 | 完成 | 100% | 活動 packet-journey | 通過 | `8915704` | 已發布 |
| CLD05 | IAM 身分與權限 | 完成 | 100% | 活動 case-analysis | 通過 | `8915704` | 已發布 |
| CLD06 | 物件儲存 | 完成 | 100% | 活動 case-analysis | 通過 | `cb36ded` | 已發布 |
| CLD07 | 託管資料庫 | 完成 | 100% | 活動 architecture-diagram | 通過 | `cb36ded` | 已發布 |
| CLD08 | AWS 與 GCP 服務對照 | 完成 | 100% | 活動 case-analysis | 通過 | `8a8e362` | 已完成（待合併） |
| CLD09 | 基礎設施即程式碼 | 完成 | 100% | 活動 terminal-sim | 通過 | `d23a64f` | 已完成（待合併） |
| CLD10 | Terraform 入門 | 完成 | 100% | 活動 terminal-sim | 通過 | `d23a64f` | 已完成（待合併） |
| CLD11 | Terraform State 與模組 | 完成 | 100% | 活動 terminal-sim | 通過 | `a62aec9` | 已完成（待合併） |
| CLD12 | 雲端安全基礎 | 完成 | 100% | 活動 case-analysis | 通過 | `ac3207db` | 已完成（待合併） |
| CLD13 | 雲端成本管理 | 完成 | 100% | 活動 kpi-dashboard | 通過 | `ac3207db` | 已完成（待合併） |
| CLD14 | 備份與災難復原 | 完成 | 100% | 活動 architecture-diagram | 通過 | `0c875175` | 已完成（待合併） |
| CLD15 | 雲端基礎設施島綜合專題：設計一套雲端架構 | 完成 | 100% | 活動 challenge-stages | 通過 | `5232dfad` | 已完成（待合併） |

### 系統與雲端工程群島 · DevOps 與 CI/CD 島（CICD）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| CICD01 | DevOps 概念與文化 | 完成 | 100% | 活動 deployment-simulator | 通過 | `65ffbcd` | 已發布 |
| CICD02 | 團隊 Git 工作流程 | 完成 | 100% | 活動 terminal-sim | 通過 | `ecd6d3c` | 已發布 |
| CICD03 | 持續整合 | 完成 | 100% | 活動 terminal-sim | 通過 | `575cf96` | 已發布 |
| CICD04 | GitHub Actions 入門 | 完成 | 100% | 活動 terminal-sim | 通過 | `575cf96` | 已發布 |
| CICD05 | 管線中的自動化測試 | 完成 | 100% | 活動 terminal-sim | 通過 | `575cf96` | 已發布 |
| CICD06 | 建置管線與產出物 | 完成 | 100% | 活動 terminal-sim | 通過 | `b74d6e7` | 已發布 |
| CICD07 | 環境變數與設定管理 | 完成 | 100% | 活動 terminal-sim | 通過 | `b74d6e7` | 已發布 |
| CICD08 | 機密管理 | 完成 | 100% | 活動 terminal-sim | 通過 | `b74d6e7` | 已發布 |
| CICD09 | 部署管線 | 完成 | 100% | 活動 terminal-sim | 通過 | `351bb34` | 已發布 |
| CICD10 | 部署策略：滾動、藍綠與金絲雀 | 完成 | 100% | 活動 deployment-simulator | 通過 | `351bb34` | 已發布 |
| CICD11 | 監控與告警 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `351bb34` | 已發布 |
| CICD12 | 集中式日誌 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `b7e8636` | 已發布 |
| CICD13 | 回滾與發布安全 | 完成 | 100% | 活動 terminal-sim | 通過 | `b7e8636` | 已發布 |
| CICD14 | 事故應變與事後檢討 | 完成 | 100% | 活動 terminal-sim | 通過 | `b7e8636` | 已發布 |
| CICD15 | DevOps 與 CI/CD 島綜合專題：從 commit 到上線 | 完成 | 100% | 活動 challenge-stages | 通過 | `36b3a6b` | 已發布 |

### 系統與雲端工程群島 · Kubernetes 與可靠性工程島（KUB）

| 課程 | 名稱 | 製作狀態 | 教材完成度 | 互動 | 測試（發布閘門） | Commit | 發布狀態 |
|---|---|---|---|---|---|---|---|
| KUB01 | 容器編排概念 | 完成 | 100% | 活動 terminal-sim | 通過 | `d789cbc` | 已發布 |
| KUB02 | Kubernetes 架構 | 完成 | 100% | 活動 network-sequence | 通過 | `d789cbc` | 已發布 |
| KUB03 | Pod | 完成 | 100% | 活動 terminal-sim | 通過 | `d789cbc` | 已發布 |
| KUB04 | Deployment 與 ReplicaSet | 完成 | 100% | 活動 terminal-sim | 通過 | `d789cbc` | 已發布 |
| KUB05 | Service 與服務發現 | 完成 | 100% | 活動 terminal-sim | 通過 | `a7aad9b` | 已發布 |
| KUB06 | ConfigMap 與 Secret | 完成 | 100% | 活動 terminal-sim | 通過 | `a7aad9b` | 已發布 |
| KUB07 | Ingress 與 Gateway API | 完成 | 100% | 活動 network-sequence | 通過 | `a7aad9b` | 已發布 |
| KUB08 | Persistent Volume 與有狀態應用 | 完成 | 100% | 活動 terminal-sim | 通過 | `35a1758` | 已發布 |
| KUB09 | Helm 套件管理 | 完成 | 100% | 活動 terminal-sim | 通過 | `35a1758` | 已發布 |
| KUB10 | 自動擴展 | 完成 | 100% | 活動 terminal-sim | 通過 | `35a1758` | 已發布 |
| KUB11 | 滾動更新與回滾 | 完成 | 100% | 活動 terminal-sim | 通過 | `0ae4e5a` | 已發布 |
| KUB12 | 叢集監控 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `0ae4e5a` | 已發布 |
| KUB13 | 可觀測性：指標、日誌與追蹤 | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `0ae4e5a` | 已發布 |
| KUB14 | SLI、SLO 與 SLA | 完成 | 100% | 活動 monitoring-dashboard | 通過 | `0ae4e5a` | 已發布 |
| KUB15 | Kubernetes 與可靠性工程島綜合專題：SRE 實務演練 | 完成 | 100% | 活動 challenge-stages | 通過 | `1b560a4` | 已發布 |
