# 測試與品質狀態

> 盤點日期：2026-10-29，Asia/Taipei。以當日檔案與隔離檢查為準；本輪僅新增交接文件，未修復功能、變更資產或部署。

## 本輪執行邊界

所有應用程式檢查都在完整來源與依賴的隔離副本執行：`/private/tmp/logiclab-handoff-20261029-4t4fgojd/isolated`，而非原始專案。來源逐檔複製、node_modules 以 macOS clone copy 複製，不是可寫連回原資料的 symlink；未執行 install 來修改正式專案。

Next.js build 會產生 `.next`、型別與可能的設定輸出；Vitest／ESLint／Playwright 也可能寫 cache／報告，所以未在原工作目錄跑。原 `.next` 不被清除或沿用。獨立資產測試本輪僅重新跑 Khronos bytes validation，JSON 寫入 `/private/tmp` 再作為文件證據複製，不重寫模型／GLB。

第一份暫存副本直接呼叫 pnpm 時，pnpm 12 的依賴驗證自動嘗試 install，因 snapshot store／網路限制失敗，甚至暫存 node_modules 被重整；**那不是 lint／unit 的產品測試結果**。後續建立第二份完整副本，直接呼叫 node CLI，避免自動 install。原專案的依賴與 lockfile 不變。未下載新工具或安裝 JDK；本輪不將 wrapper 網路失敗冒充應用錯誤。

## 側欄只列目前的島或群島（V1.0.1，2026-12-24，`fix/contextual-sidebar`，從 main `a8406dd8` 開始，520 堂，+0）

問題、修正與已知限制見 KNOWN_ISSUES P1-63。島名、課名與課數都從登錄表讀，測試裡沒有寫死的清單。

| 檢查 | 結果 |
|---|---|
| `tests/contextual-sidebar.test.tsx`：真的側欄加上真的課程樹 | 43 項通過。29 座島各檢查課程頁與島嶼入口：島名、封面、進度、課程和登錄表相同，沒有別的島或群島；5 個群島；520 堂課的所屬島、群島與難度 |
| `e2e/contextual-sidebar.spec.ts`，Chromium 桌面與手機 | 連跑兩輪，138 項通過、2 項略過（平板與收合的測試自己設定視窗，只在桌面設定跑）。每座島都照學習者的路走一遍：課程 → 群島 → 島嶼入口 → 課程；另有直接開啟、重新整理、上一頁與下一頁、跨難度的下一課、鍵盤、平板抽屜與收合後的圖示列 |
| 同一份，WebKit 手機與桌面、Firefox 桌面 | 104 項通過、1 項略過（同上） |
| 受影響的既有測試（導覽、先取、課綱收合、課程清單、頁首、大字、終端機鍵盤、課程頁），Chromium 兩種尺寸 | 1,519 項通過、11 項略過、0 失敗 |
| TypeScript、ESLint、正式建置、洩漏掃描 | 通過 |
| Vitest 完整執行 | 12,407 項通過、996 項略過、2 項失敗，兩項單獨重跑都通過：一項是 CI 設定的守門測試（設定檔的改動已撤回），一項在電腦忙碌時超過 30 秒 |

- `navigation.spec.ts` 有三處改成新的行為：課程頁與群島頁不再有別的群島；原本在 `/regions/sys` 側欄檢查的 Docker、DevOps 與 Kubernetes 課程，改在完整課綱的側欄檢查，項目沒有減少。
- 頁面怎麼知道網址的 `#` 改變，各瀏覽器不同，所以改 `src/components/nav/use-hash.ts` 時也要在 WebKit 與 Firefox 跑一次。CI 的隔離工作沒有加入這一份，因為 Firefox 那一組已經用到 20 分鐘上限中的 17 分鐘。
- **沒有測**：實體手機與平板、正式版的 Safari、Firefox 與 Edge、螢幕報讀器。

## 縮放頁面時，網頁練習的判分和 100% 一樣（PAGE-ZOOM-SIZES，2026-12-23，`fix/zoomed-sizes`，從 main `86c42082` 開始，520 堂，+0）

問題、修正與沒有涵蓋的範圍見 KNOWN_ISSUES P1-57。檢查的要求、誤差範圍與時間上限都沒有改。

| 檢查 | 結果 |
|---|---|
| 95 堂網頁課的全部範例、參考解答與常見錯誤，完整的 Chromium，6 種縮放或螢幕比例 | 0 個問題 |
| 同上，Firefox 90%、125% | 剩 1 項與 3 項範例，在 100%、修正前也一樣，和縮放無關 |
| 原本會出錯的 12 個練習，Chromium 13 種、Firefox 5 種條件，正確答案與常見錯誤 | 都正確 |
| 隔離與縮放測試（`playwright.isolation.config.ts`），不重試 | WebKit 73、Firefox 85、完整的 Chromium 51，共 209 項通過、0 略過 |
| 把修正關掉，新的縮放測試 | 12 項全部失敗，所以測試抓得到這個問題 |
| TypeScript、ESLint | 通過 |
| Vitest | 完整執行：12,365 項通過、996 項略過、1 項失敗。失敗的是登記檔案的守門測試（新檔案沒有列入 `scripts/preview-heights/marks.ts`），補上之後那份測試單獨通過，PR #375 的 CI 全部成功 |
| Chromium 完整 E2E（GitHub，執行 51322837018） | 4,103 項通過、0 失敗、0 不穩定、359 項略過；比之前多的 20 項是新的隔離測試 |
| 正式站 `f90a8531` 的縮放測試（`page-zoom.spec.ts`，Chromium 與 Firefox），不重試 | 24 項通過；檢查腳本 36 個要求都正確 |

- `page-zoom.spec.ts` 原本寫明 Firefox 90% 有兩題不通過（`rwd07-ex-three-tiers`、`rwd11-ex-reflow`），這個例外已經拿掉。
- 檢查用的頁面多了一層框架，所以隔離測試多測一種放法 `scaled`，三種瀏覽器都通過：讀不到課程頁的資料、離不開框架，也送不出請求。
- **沒有測**：Safari 縮放頁面、Windows 與 Android 實機。螢幕比例是用瀏覽器的設定模擬的。

## 1.0 的最後一次完整檢查（RELEASE-1.0，2026-12-23，`release/1.0-acceptance`，520 堂，+0）

對象是 main `2341e56c` 加上 `parse5` 的 lockfile 更新。網站的程式和正式站 `3f54d627` 相同。

| 檢查 | 在哪裡跑 | 結果 |
|---|---|---|
| TypeScript、ESLint | 本機 | 通過 |
| Vitest | 本機 | 12,348 項通過、996 項略過、0 失敗 |
| 靜態輸出、一般建置 | 本機 | 都成功（45 秒、47 秒） |
| 靜態輸出的內建檢查、題庫洩漏掃描三處、`trials:preflight --build` | 本機 | 都通過；`preflight` 略過一項（對執行中的伺服器探測路由） |
| Chromium 完整 E2E，桌機與手機尺寸 | GitHub，執行 51286360632（`2341e56c`） | 4,083 項通過、0 失敗、0 不穩定、359 項略過 |
| 預覽隔離：WebKit 63、Firefox 69、完整的 Chromium 45 | 同上 | 177 項通過、0 略過 |
| 網頁練習的答案，完整的 Chromium | 同上 | 成功 |
| 桌機 WebKit 完整 E2E，5 個工作行程、不重試 | 本機，網站程式同 `3f54d627` | 2,011 項通過、209 項略過、1 項失敗，19.5 分 |
| 桌機 Firefox 完整 E2E，5 個工作行程、不重試 | 同上 | 2,011 項通過、209 項略過、1 項失敗，16.2 分 |
| 正式站的檢查腳本 | 正式站 `3f54d627` | 36 個要求都正確 |
| 網站地圖的每一頁 | 正式站 `3f54d627` | 541 頁都回 200，其中 520 頁是課程 |

- 359 項略過的原因逐項從報告讀出：新版 3D 世界 225（P9 122、區域世界 103）、試煉 52、網路協定預覽 6、只適用一種裝置或跑一次就夠 76。
- WebKit 與 Firefox 各略過 209 項：143 項要特別的建置（新版世界 114、試煉 26、網路協定 3），66 項是手機、觸控或只有 Chromium 才有的工具。
- **WebKit 的失敗**：`scene-layers.spec.ts` 的「首頁基礎程式島 1280×800」，拖曳之後沒有標示到過島嶼清單底下。和 `3d49385a` 那一輪的地圖俯角是同一個原因，但當時沒有改到這份測試。單獨重複 8 次失敗 1 次；拖曳的每一步加上 `moveDrawn` 之後，重複 24 次與 12 次都通過，同一份測試在 Chromium 18 項通過。要求與時間上限沒有改。
- **Firefox 的失敗**：`case-analysis.spec.ts:416`，主控台多了一行 `Failed to read data from the ReadableStream: “TypeError: Error in input stream”`。單獨重複 15 次都通過。用和本站無關的空白頁對照：把資料串流包成 `Response` 再讀（Next 讀頁面資料的做法），讀到一半換頁，10 次都印出同一行；讀完才換頁，0 次。伺服器中途斷線也印同一行，所以沒有加進 `engine-noise.ts` 的忽略清單，以後仍可能偶爾出現。
- **第一次跑 Firefox 無效，不計入**：2,065 項都停在瀏覽器無法啟動（`Could not find profile folder`）。macOS 不讓執行測試的程式讀使用者自己的 `~/Library/Application Support/Firefox`，而測試用的 Firefox 啟動時會去看那裡。改用空的家目錄（`CFFIXED_USER_HOME=<空資料夾>`）之後正常，沒有更動系統權限。
- **沒有做**：實機、正式版的 Safari、Firefox 與 Edge、螢幕報讀器。

## 在 iPhone 編輯圖形時，選單不再自己打開（EDITOR-MENU，2026-12-23，`fix/editor-menu-opens`，從 main `3dabefcb` 開始，520 堂，+0）

問題與修正見 KNOWN_ISSUES P1-62。桌面引擎不會因為選單取得焦點就打開它，所以自動測試守的是「焦點到哪裡」，選單有沒有打開只能在模擬器或實機看。

- **DOM**：新的 `tests/model-editor-touch-dom.test.tsx` 8 項。觸控按下後焦點在那一列、播報不變、捲到那一列、鍵盤與滑鼠照舊；另外把每一個已發布的建模練習都開成參考圖，確認每個會取得焦點的選單都在有名稱的列或表單裡。原有的焦點測試沒有改。
- **E2E**：`e2e/model-diagram.spec.ts` 加 1 項（SA07：新增 2 次、刪除 1 次，再用鍵盤新增 1 次），原有的都沒有改。修正前的建置，手機 Chromium 失敗、桌機通過；修正後都通過。Playwright 的 Firefox 即使設定觸控，也回報沒有觸控螢幕，所以那裡驗證的是滑鼠的行為。
- **結果**（隔離副本，5 個工作行程，不重試）：Vitest 567 檔、12,348 項通過、996 項略過（這個副本沒有私有題庫等條件）；`model-diagram`、`exercise-hydration`、`select-height` 在桌機與手機尺寸的 Chromium、WebKit、Firefox 共 204 項通過、12 項略過（既有，只在 Chromium 執行）、0 項失敗。TypeScript 與改到的檔案的 ESLint 通過。
- **iOS 模擬器**（iPhone 17e、iOS 27.3、本機建置）：見 IOS_SIMULATOR_RUNBOOK §5。第一版在 UX10 不會捲到新的那一列，和正式站對照才發現，已補上並重測 SA07 與 UX10；SA08 用的是第一版。
- **沒有做**：完整 E2E；iPhone 實機、VoiceOver、iPad 接鍵盤與 Android。

## 桌機 WebKit 與 Firefox 的完整 E2E，以及測試的引擎假設（ENGINE-NEUTRAL，2026-12-23，`test/webkit-firefox-contracts`，520 堂，+0）

main `3d49385a` 的正式建置，3 個工作行程、不重試，期間沒有別的測試程序：

| 瀏覽器（Playwright，1440×1000） | 通過 | 略過 | 失敗 | 時間 |
|---|---|---|---|---|
| 桌機 WebKit | 1,994 | 209 | 17 | 36.2 分 |
| 桌機 Firefox | 2,008 | 209 | 3 | 29.0 分 |

20 項失敗各單獨重跑一次，都再次失敗。WebKit 略過的 209 項中，142 項要特別的建置，其餘是手機、觸控或只有 Chromium 才有的工具；略過的不算驗證過。

| 失敗 | 根因 | 處理 |
|---|---|---|
| WebKit 9 項：Tab 到不了連結或按鈕 | macOS 的 WebKit 按 Tab 會跳過它們，要 Option＋Tab | 五份測試改用 `tabKey` |
| WebKit 3 項：KUB14 超過 30 秒 | 這頁約 17,300 個元素，trace 每一步前後都拍整頁快照，各約 1.5 秒；關掉後三項都通過 | 新的 `playwright.engines.config.ts` 不拍快照，時間上限不變 |
| WebKit 1 項：地圖俯角 28.8°，不是 28° | 見下 | `moveDrawn`：每次移動之後等畫面畫過；角度的要求不變 |
| WebKit 1 項：`p9-prototype` 的 console 守門 | WebKit 自己的訊息：換頁時中止的預先載入 | `world-helpers.ts` 套用既有的規則（`engine-noise.ts`） |
| WebKit 1 項、Firefox 2 項：`device-tool` | 測試假設一定是軟體算圖、名字一定是 Chrome 或 Safari | 名字要和引擎相同；有沒有標「軟體算圖」要和頁面自己讀到的顯示卡一致 |
| Firefox 1 項：供應鏈探索器的高度 43.99998 px | 單精度浮點數 | 取到百分之一 px 再和 44 比 |
| WebKit 2 項：D05、A11／A12 的方向鍵 | 產品缺口 | 另一個 PR 修正（KNOWN_ISSUES P1-61，`fix/safari-step-keys`）；這裡不改測試 |

- **地圖俯角**：探測 10 次，每次都是 28.800°，1.5 秒後也不變。五次 `pointermove` 都送到，座標正確，但 WebKit 在 3 ms 內送完（Chromium 每次隔約 55 ms）。`camera-controls` 每個畫格只處理一次移動，放開時丟掉還沒處理的，所以只轉了五分之一。每次隔 4 ms 以上就每次都是 28.000°。以接近手拖的速度（每 8 ms 一次）拖 40 px，Chromium 與 Firefox 8 次都沒有誤差，WebKit 8 次有 3 次差 0.6°，所以沒有改產品。
- **針對性驗證**：改到的 8 份測試，WebKit、Firefox 各 189 項通過、29 項略過；加上用同一個守門的 4 份，桌機 Chromium 193 項通過、106 項略過。地圖俯角重複 10 次都通過。沒有新增略過、重試，也沒有調高時間上限。
- **沒有做**：修正之後沒有重跑完整 E2E。Playwright 的 WebKit 不是真正的 Safari；實機與螢幕報讀器沒有測。

## 網頁課在完整的 Chromium 也由 CI 檢查，瀏覽器測試改成 12 組（WHOLE-CHROMIUM，2026-12-22，`ci/whole-chromium`，520 堂，+0）

- **更正 PREVIEW-START**：當時寫 GitHub 的 `isolation` 工作用完整的 Chromium 跑 `preview-start.spec.ts`，其實沒有。`whole-chromium` 專案沒有指定 `channel`，Playwright 就用 headless shell（#366 那一輪的紀錄有下載它），那 3 項在 CI 上抓不到 P1-58。`link-hints` 與 `page-zoom` 自己開完整的 Chromium，不受影響；PREVIEW-START 在本機的驗收用另一份有指定 `channel` 的設定，結果仍然有效。
- **修正**：專案指定 `channel: 'chromium'`，而且這個工作不安裝 headless shell（`--no-shell`）。之後如果又用錯瀏覽器，測試會因為找不到瀏覽器而失敗，不會悄悄通過。
- **`isolation (whole-chromium)` 多跑 `preview-heights.spec.ts`**：下限 16 → 45。
- **新的工作 `exercises (whole-chromium)`**：`curriculum-webcode.test.ts` 的 191 項（每一課的正確答案都通過、常見錯誤都不通過，各跑兩種捲軸），用 `WEB_CODE_CHROMIUM=whole` 選瀏覽器，也不裝 headless shell，不必建置網站。少跑或略過都算失敗。上限 20 分鐘，和其他工作平行，不是 PR 的必要檢查。
- **分組**：2026-12-22 的 rest-4 遇到慢的機器，45 分鐘只跑完 519 項中的 431 項。rest 從 9 組改成 10 組，加上 large-text 2 組共 12 組；上限不變。用 `--list --shard` 取得實際分組，再用三輪完整紀錄（`ec0489a2`、`35f53430`、`ff4cd8bf`）的每項時間計算，取三輪中最長的，加 4 分鐘準備：

| 最慢的一組 | 平常 | 機器慢 1.5 倍 |
|---|---|---|
| 9 組（以前） | 33.9 分 | 50.9 分 |
| 10 組（現在） | 28.3 分 | 42.4 分 |
| 把 `webcode-lessons` 另外分成 2 組、其餘 10 組 | 28.3 分 | 42.4 分 |

- 第三種做法多用兩台機器，沒有比較快，所以不採用。4,440 項在新的分組裡每項剛好一次。
- **本機驗證（只有完整的 Chromium，沒有 headless shell）**：

| | 有 P1-58 的修正 | 沒有修正 |
|---|---|---|
| `exercises` 的指令 | 191 項通過，6.7 分 | 3 項失敗（MOB04 兩項、FE15 一項） |
| `isolation` 的 `whole-chromium` | 45 項通過，4.9 分 | 只跑 `preview-start`：3 項中 2 項失敗 |

- 不設 `WEB_CODE_CHROMIUM` 時，`exercises` 因為找不到 headless shell 而失敗。
- **FE15 那一項也是 P1-58**：沒有修正時，練習的測試用 `user.type` 打的字有時會不見。同一個錯誤答案在 6 個瀏覽器同時重複跑：沒有修正時 228 次有 52 次結果不對，其中 8 次讓錯誤答案通過；有修正時 180 次全部正確。
- **還沒有的數字**：GitHub 上每一組的實際時間，等這個 PR 的完整 E2E 跑完再補在 PR 上。

## 網頁預覽一開始就有正確的大小（PREVIEW-START，2026-12-22，`fix/preview-zero-size`，520 堂，+0）

- **問題**：在一般的 Chrome，預覽一開始是 0×0。MOB04 範例的滑桿 10 次有 9 次完全不能動，很多預覽的高度也不對（KNOWN_ISSUES P1-58）。平常的 E2E 用 headless shell，看不到。
- **修正**：`frame.ts` 與 `webcode-lesson.tsx`。先放空的框架、排好版，再給內容。沙盒、CSP、標頭、nonce 與訊息檢查都沒有改，MOB04 的課文與程式也沒有改。

| | 沒有修正 | 有修正 |
|---|---|---|
| 718 個預覽的高度，安裝的 Chrome 159，和 headless shell 比 | 233 個不對 | 0 個不同；完整的 Chromium 也是 0 個 |
| MOB04 滑桿完全不能動 | 10 次有 9 次 | Chrome 250 次、完整的 Chromium 125 次，0 次；真的 Chrome 視窗 20 次，0 次 |
| `curriculum-webcode.test.ts` 用完整的 Chromium | MOB04 2 項失敗 | 191 項全部通過 |
| `preview-heights.spec.ts` 用完整的 Chromium | 11 項失敗 | 29 項全部通過 |

- **WebKit 與 Firefox**：718 個高度，WebKit 修正前後相同；Firefox 有 2 個不同，是修正前偶爾先回報 0，現在正確。真的 Chrome 視窗有 37 個和 headless 不同，原因是捲軸佔 15 px 與一個會隨時間變高的預覽，不是錯誤。
- **框架放進頁面時就已經關好**：`tests/support/webcode-isolation.ts`、`tests/webcode-lesson-dom.test.tsx` 與 `e2e/preview-isolation.spec.ts` 都檢查：`sandbox` 先設好；空的框架不是同源，課程頁讀不到、也不能在裡面執行程式。沒有修正時這些測試失敗。上一頁、重新整理與連續執行 3 次後按上一頁，四種瀏覽器都照常。
- **2 項「對照」測試改由真的本機伺服器計數**（`e2e/preview-outside.ts`）：以前在完整的 Chromium 看不到請求。用 Playwright 代填的網頁，Chrome 會當成公開網站，另外擋掉它連到本機，所以改成整條都走真的網路。`link-hints.spec.ts` 加兩項：拿掉標頭就會先連線、正式的樣子不會。
- **網頁課回歸**：13 份 E2E，每種設定 295 項。桌機 Chromium 與完整的 Chromium 各 294 項通過、1 項略過；WebKit 兩種尺寸與 Firefox 各 289 項通過、6 項略過，沒有失敗；P1-43 的 6 項測試在 WebKit 也通過了。安裝的 Chrome 293 項通過、1 項失敗（下一條）。手機 Chromium 295 項全部通過。
- **安裝的 Chrome 失敗的 1 項是測試按太快**：滑桿沒有動，但當時滑桿是好的（寬度 406 px，按方向鍵就動）。頁面剛捲動完就按，Chrome 沒有把「按下」送進框架，200 次有 1 次。測試改成先確認游標在滑塊上才按，斷言沒有改；之後就是上表的 250 次與 125 次。
- **GitHub 的 `isolation` 工作**：完整的 Chromium 多跑 `preview-start.spec.ts`，下限改成 WebKit 63、Firefox 69、完整的 Chromium 16。（更正：在 CI 上其實用 headless shell 跑，見 WHOLE-CHROMIUM。）
- **其他檢查**：完整單元測試 12,335 項通過、996 項略過、0 失敗；TypeScript 0 錯誤。95 課的預覽高度重新量過，都一樣，只更新標記。
- **和 STEADY-HOME（`abf080b3`）合併之後再跑**：真的 Chrome 159 視窗，隔離、連線與 `preview-start` 48 項；`isolation` 工作的設定，WebKit 63 項、Firefox 69 項、完整的 Chromium 16 項。全部通過，沒有略過。95 課的高度也再量一次，都一樣。
- **沒有涵蓋**：Windows、真機。

## 請求清單按 Home 一定回到最上面（STEADY-HOME，2026-12-22，`fix/steady-home`，接在 #365 的 `c469bab1` 之後，520 堂，+0）

- **問題**：#365 的完整 E2E 有 1 項失敗（手機 Chromium，`e2e/steady-requests.spec.ts`，按 Home 之後停在 25 px）。是既有的產品錯誤，不是 P1-56 造成的：這項測試不按「檢查」，P1-56 改的檢查框架沒有執行；兩個版本都重現得出來（KNOWN_ISSUES P1-59）。
- **修正**：只改 `webcode-lesson.tsx` 的 `Requests`。往上捲的第一格不再當成「在底部」；瀏覽器還在捲的時候不寫位置，等 `scrollend` 再到最新一筆（沒有這個事件的瀏覽器，例如 26.2 以前的 Safari，照舊立刻寫）；按 End 之後 0.3 秒瀏覽器都沒有捲，就自己到最新一筆。

| 按 Home 沒有回到最上面（手機 Chromium） | `ec0489a2` | `c469bab1` | 有修正 |
|---|---|---|---|
| 原來的測試，各 20 次 | 0 次 | 0 次 | 0 次 |
| CPU 放慢 6 倍，每 500 ms 一筆 | 120 次有 2 次 | 120 次有 1 次 | 240 次 0 次 |

- **測試**：`tests/webcode-lesson-dom.test.tsx` 同一串步驟跑兩種瀏覽器（有、沒有 `scrollend`），舊規則兩種都失敗。`e2e/steady-requests.spec.ts` 加一項：每 50 ms 一筆，連續 10 輪 Home、End、PageUp，讓偶然的時機一定會發生；舊版 2 次都失敗，有修正時手機 Chromium 12 次、WebKit 與 Firefox 各 3 次、桌機 Chromium 與完整的 Chromium 各 1 次都通過。原來那項的斷言與等待時間沒有改。
- **完整的 Chromium 有一次失敗，是測試量得太早**：「MOB01：兩次輪詢之後下面的內容沒有移動」，頁面最下面移動 74 px。不是 P1-58：預覽的高度沒有變，多出來的是 `mob01-ex-retry` 的主控台（這個範例故意示範連線失敗），在測試量完「之前」的位置 2 到 40 ms 後才出現。沒有 P1-58 的修正時 72 次有 41 次這樣，有修正時 72 次 0 次，只是載入的順序剛好不同。測試改成頁面安靜 1 秒之後才量，輪詢之後的斷言沒有改。
- **其他檢查**：完整單元測試 12,332 項通過、996 項略過、1 項失敗；失敗的是「元件改過，要重新量預覽的高度」。用 `preview-heights --all` 重量 95 課，高度都一樣，只更新標記，那一份再跑 130 項全部通過。TypeScript 0 錯誤、改到的檔案 ESLint 0 錯誤、正式建置通過。
- **沒有涵蓋**：每 10 秒一筆的原速另外量過一次，量測程式等不到資料，沒有結果；真機未測。

## 換寬度的練習，答對就會通過（ONE-PIXEL，2026-12-22，`fix/resize-exact-width`，同步 main `ec0489a2`，520 堂，+0）

- **問題**：RWD07 三個練習、RWD10 兩個練習與 `rwd11-ex-reflow`，填入正確答案也可能不通過（KNOWN_ISSUES P1-56）。先前只在 Firefox 的 RWD11 看到；**完整的 Chromium（版本 156）沒有縮放也會，正式站 `ec0489a2` 也重現**。平常的 E2E 用 headless shell，看不到。
- **修正**：`src/lib/webcode/harness.ts` 與 `frame.ts`。差 1 px 的大小，只有和原來的大小不同時才算換好；一直沒有變就說「這個操作無法執行」；檢查用的框架從 `opacity: 0` 改成 `0.001`，完整的 Chromium 才不會把它降到每秒畫兩次。正確答案、判斷條件、沙盒與網路限制都沒有改。

| 正確答案被判錯（完整的 Chromium，像素比 1 與 2 各 15 次） | RWD07 三題、RWD11 | `rwd10-ex-sizes` | `rwd10-ex-picture`、MOB06 |
|---|---|---|---|
| 沒有修正 | **每題 15 次、15 次** | 8 次、1 次 | 0 次、0 次（正式站的 `rwd10-ex-picture` 3 次裡錯 1 次） |
| 有修正 | 0 次、0 次 | 0 次、0 次 | 0 次、0 次 |

- **測試一：`e2e/one-pixel-resize.spec.ts`（14 項）**。找出所有「只差 1 px」的練習，目前 6 題。每一題：正確答案通過，常見錯誤與差 1 px 的斷點都不通過；寬度晚 0.6 秒才換好，仍然量在新的寬度。另有一項：寬度一直沒有換，說這個操作無法執行。沒有修正時，後面這 7 項在五種瀏覽器設定全部失敗（35 次）。
- **測試二：`e2e/page-zoom.spec.ts`（6 項）**。用瀏覽器自己的頁面縮放：67%、90%、100%、110%、125%、150%，完整的 Chromium 與 Firefox 各跑一次。沒有修正時 12 項有 10 項失敗。Playwright 的 WebKit 沒有頁面縮放。
- **Firefox 90% 還有兩題不通過**（`rwd07-ex-three-tiers`、`rwd11-ex-reflow`）：框架實際是 599.65 px，瀏覽器給不出 600 px。修正前也一樣，記在 P1-57；測試裡寫明是這兩題，修好的人會看到測試要他拿掉。
- **有沒有讓錯的答案通過**：修正前沒有找到。每題的常見錯誤與差 1 px 的斷點，合計 34 種錯的答案，在完整的 Chromium、Firefox、WebKit 各試 3 次，寬度晚 0.6 秒時再各試 1 次，都沒有通過。修正前的錯只有一個方向：把對的判成錯。
- **GitHub 的 `isolation` 工作**：本機用同一份設定、一個行程跑，137 項全部通過，10.7 分鐘（上限 20 分鐘）。下限改成每種瀏覽器各自一個數字：WebKit 60、Firefox 66、完整的 Chromium 11。
- **沒有退步**：10 份網頁課與預覽的 E2E，五種瀏覽器設定 1,255 項：1,228 項通過、15 項依設計略過、12 項失敗。Chromium 與 Firefox 沒有失敗；12 項都是 WebKit 的 P1-43（已逐項分類，沒有產品錯誤）。兩種 Chromium 設定的結果來自中途被打斷的一輪，這兩種設定在打斷前已經跑完。另外第一次用完整的 Chromium 跑同樣的 251 項，13 項失敗：11 項是預覽高度（P1-58），2 項是 `preview-isolation.spec.ts` 的「對照」測試（拿掉規則後應該連得到外面，卻沒有看到請求，還沒查原因；保護本身的測試都通過）。挑其中 5 項在沒有修正的版本也不通過，所以都是既有的。
- **更正**：這一節先前寫「縮放 0.9 到 1.75 倍，三種瀏覽器都剛好」，那是錯的。那次用的是模擬的像素比例（`deviceScaleFactor`），不是頁面縮放。真正的縮放在 100% 以下常常差 1 px，在 100% 以上會有小數。
- **其他檢查**：完整單元測試 12,327 項通過、996 項略過；TypeScript 0 錯誤、改到的檔案 ESLint 0 錯誤、正式建置通過。95 課的預覽高度重新量過，都一樣，只更新標記。
- **沒有涵蓋**：一般安裝的 Chrome 視窗、Windows、真機；Safari 本身的頁面縮放。

## 在 Safari 答對 RWD10 的 `sizes` 練習會通過（RWD10-SAFARI，2026-12-21，`fix/rwd10-safari-sizes`，同步 main `bc141826`，520 堂，+0）

- **問題**：`rwd10-ex-sizes` 的照片沒有 CSS 寬度，寬度由 `sizes` 決定。只有視窗寬度改變時，WebKit 不會重新算，所以正確答案在 699 px 量到 400（應該是 699），在 1000 px 量到 350（應該是 500）。用 Safari 的學習者答對了，檢查卻不通過（KNOWN_ISSUES P1-51）。
- **修正**：`src/lib/webcode/harness.ts`。在 WebKit，檢查的 `resize` 與預覽換寬度之後，把用寬度選圖的圖片的 `sizes` 重寫一次再放回原樣。正確答案、判斷條件、沙盒與網路限制都沒有改。
- **測試**：`e2e/responsive-images.spec.ts`（4 項）：正確答案的四種寫法都通過；四種常見錯誤仍然不通過，而且只錯在該錯的寬度；`sizes` 寫在 `<source>` 上；預覽由窄到寬、再由寬到窄。GitHub 的 `isolation` 工作（main 更新後）也在 WebKit 與 Firefox 跑這一份。

| `responsive-images.spec.ts` | 桌機、手機 Chromium | 桌機 Firefox | 桌機、手機 WebKit |
|---|---|---|---|
| 沒有修正 | 4 項、4 項通過（手機的預覽那一項先失敗，原因是測試沒有把預覽捲進畫面，已改測試） | 4 項通過 | **4 項、4 項都失敗** |
| 有修正 | 4 項、4 項通過 | 4 項通過 | 4 項、4 項通過 |

- **沒有退步**：9 份與網頁課、預覽有關的 E2E（含每一堂網頁課的起始內容與參考解答），五種瀏覽器設定共 1,185 項：1,157 項通過、15 項依設計略過、13 項失敗。Chromium 兩種尺寸都是 237 項全部通過。失敗的都是 P1-43 已經列出的，錯誤訊息也相同：WebKit 的 WEB02、IXD14、DSY12、UX15、UI15、UI12（桌機與手機各 6 項），Firefox 的 RWD11 1 項。P1-43 列的 Firefox WEB03 這一次通過。
- **對學習者的頁面有什麼影響**：量過圖片的 `load` 事件。Chromium 與 Firefox 和修正前完全相同；WebKit 每換一次寬度多一次，偶爾兩次，Firefox 本來就是每次多一次。
- **其他課程**：查過全部網頁課的程式碼，只有 RWD10 用到 `srcset`、`sizes`。
- **其他檢查**：TypeScript 0 錯誤；ESLint 0 錯誤（12 個原有的警告）；正式建置通過；完整單元測試 12,321 項通過、996 項略過（這台 Mac 沒有 Java、科學運算套件與 PyTorch，由 CI 執行）、1 項失敗。失敗的是「預覽引擎改過，要重新量預覽的高度」：用 `preview-heights --all` 重新量了 95 課，高度都一樣，只更新標記；那一份測試再跑一次，全部通過。
- **iOS 的 Safari**：在 iPhone 17 模擬器（iOS 27.2）的 Safari 開本機建置的這一課，填入正確寫法，按「檢查」：全部通過（699 px 量到 699，1000 px 量到 500）；預覽換到 699 px 照片佔滿，換到 1000 px 佔一半。
- **沒有涵蓋**：真機。Playwright 的 WebKit 不是 iPhone 的 Safari。

## 預覽不能用 `<link>` 送出請求（LINK-HINTS，2026-12-21，`security/connection-allowlist`，從 main `ee646183` 開始，+0）

- **問題**：Chromium 的 `<link rel="prerender">` 會從封閉的預覽送出完整的請求；`preconnect` 會先連線（KNOWN_ISSUES P1-44，issue #340）。
- **修正**：每一頁帶 `Connection-Allowlist: (response-origin); redirects=allow`。`next start` 與靜態站（`_headers`）用同一個常數。
- **測試**：`e2e/link-hints.spec.ts` 5 項，用完整的 Chromium 與一般設定檔，本機的伺服器，假資料。

| 建置 | 對照組（拿掉標頭） | 預覽送出的 | 站內照常 |
|---|---|---|---|
| 沒有這個標頭 | 2 項通過 | **2 項失敗**：收到 `prerender` 的請求與 `preconnect` 的連線 | 失敗：沒有標頭 |
| 有這個標頭 | 2 項通過 | 2 項通過：什麼都沒收到 | 通過 |

- **在哪裡跑**：GitHub 的 `isolation` 工作（main 更新後）。一般的瀏覽器測試用 headless shell，它從不預先連線，在那裡這些測試不可能失敗，所以不放進去（`playwright.config.ts` 的 `testIgnore`，`tests/e2e-workflow.test.ts` 確認兩邊的設定）。
- **既有的測試**：`preview-isolation.spec.ts` 有兩個對照組只拿掉 CSP，標頭上線後在 Chromium 送不出去，對照就失效了。現在這一組測試先拿掉標頭，只看 CSP；兩道防線各有自己的測試，壞了一道不會被另一道蓋住。三種瀏覽器共 115 項通過（Chromium 35、WebKit 40、Firefox 40）。
- **帶著標頭跑既有的測試**（Chromium）：桌面 128 項、手機尺寸 59 項通過，另有 27 項依設定略過；手機尺寸當時失敗的 2 項就是上一點的對照組，已修正。
- **部署的檢查**：`scripts/deploy/smoke.mjs` 要求課程頁有這個標頭；`inspectSite()` 拒絕帶有外部連結的頁面。
- **沒有涵蓋**：WebKit 與 Firefox 的 `preconnect`（**仍然送得到**）、實機。

## 文字放大到 200% 時，每一頁都不左右捲動（LARGE-TEXT-ALL，2026-12-17，`fix/large-text-all`，從 main `9d22b7be` 開始，470 堂，+0）

原本的 200% 測試只放大 9 種文字尺寸中的 4 種，標題沒有放大，所以漏掉了問題（KNOWN_ISSUES P1-49）。

**修正前**（9 種尺寸全部放大，Chromium，量 491 頁；當時沒有 LLM10、LLM11）：

| 寬度 | 會左右捲動的頁面 |
|---|---|
| 320 px | 53 頁：41 堂課、12 個其他頁面 |
| 390 px | 12 頁：8 堂課、4 個其他頁面 |

- **標題**：`progressDeadlineSeconds` 這種長英文字不能斷行。41 堂課都是這個原因。
- **其他 12 頁**：`/learn` 的說明連結、5 個實驗頁的標題、`/learn/color-contrast` 的表格、5 個區域頁的島名與標籤。
- **看畫面才發現的**：程式碼上方的語言按鈕排不下時，「JavaScript」整個落在框外，看不到也按不到（99 頁）。頁面沒有變寬，所以量寬度抓不到。課綱的英文島名與斷點尺的文字也有一部分被切掉。

**修正**：只改共用樣式。長英文字可以斷行，排不下的按鈕與島名換到下一行，`/learn/color-contrast` 的表格在自己的框裡捲動（鍵盤也能捲）。沒有縮小文字，也沒有隱藏內容。

**測試**：`enlargeText` 現在放大全部 9 種尺寸，並確認每一種都變成兩倍。`large-text.spec.ts` 每一堂課量 320 與 390 px（原本只有 320），加上首頁、`/learn`、課程與實驗頁、`/curriculum`、區域頁，並檢查按鈕沒有被框裁掉。3D 地圖上跟著島走的名牌不算在按鈕的檢查裡（P1-50），寬度照樣檢查。`/trials` 在正式站沒有開放，所以不在清單裡。

| 檢查 | 結果 |
|---|---|
| 新測試，修正前的建置，手機 Chromium | 494 項中 150 項失敗：53 項是頁面太寬，97 項是按鈕被裁掉 |
| 新測試，修正後，手機 Chromium、手機 WebKit、桌機 Firefox | 各 496 項，全部通過 |
| 其他用到 200% 的 4 份測試，同樣三種瀏覽器 | 88、87、87 項，全部通過 |
| 一般字級，修正前後比對每個元素的位置（490 頁 × 320、390、820、1440 px） | 390 px 以上沒有改變。320 px 有 96 頁多了語言按鈕的第二行：「JavaScript」原本在一般字級也被切掉 12 px。另外 KUB11 的長標題會換行，GEN03 的一排圖片矮了 2 px。IXD02 與 FE08 有 3 筆不同，重量 4 次，兩版都相同，是量的當下預覽還沒載完 |
| 200% 時文字有沒有被框裁掉（493 頁 × 320、390、768、1024、1280 px） | 沒有頁面太寬。剩下兩種：選單列用省略號縮短的課名（原本的設計）；CLD11、CLD15 在 320 px 的終端機提示字（固定字級，一般大小也一樣，沒有改） |
| 測試時間（一個工作行程，每項平均） | 0.85 秒變成 0.96 秒 |

**不能證明**：WebKit 是 Playwright 的引擎，不是 iPhone 的 Safari。文字放大是改網站的文字尺寸，不是系統的字級設定。這些都**未在實機驗證**。

## Firefox 按住按鈕時多出來的 1 px（PRESS-KEPT-FIREFOX，2026-12-17，`fix/press-kept-firefox`，從 main `40ce9904` 開始，468 堂，+0，只改測試）

- **問題**：桌面 Firefox 的 `press-kept.spec.ts` 有時失敗：「終端機實驗頁下面的課程連結」位移 1.25 px，「LLM01 語言模型練習下面的提示」位移 1.85 px，上限是 1 px。
- **原因**：測試先把按鈕捲進畫面，立刻記下位置，再按下去。Firefox 在捲動後的下一個畫面，會把捲動位置退回 1 px。
  - 證據：所有檔案都載入、沒有按任何東西，只呼叫 `scrollIntoView`，終端機實驗頁的 `scrollY` 先是 1094，6 到 66 毫秒之後變成 1093，6 次都一樣。Chromium 停在同一個位置，不會退。
  - 這 1 px 發生在按下去之前，卻被算進「按住時的位移」。扣掉之後是 0.25 px 與 0.85 px，就是修正刻意不補的不到 1 px 的餘數。
- **點擊有沒有漏掉**：沒有。Firefox 一共 230 次走到放開按鈕那一步，每一次點擊都有作用，包含位移超過上限的那幾次。
- **修改**：`hold()` 捲動之後，等 `scrollY` 連續兩個畫面不變，才記下位置。**上限沒有放寬，產品的程式沒有改。**
- **修改前後**（桌面 Firefox，同一個網站，兩個案例各 10 次）：修改前 20 次有 6 次失敗。修改後整個檔案跑 10 輪，位移超過上限 0 次。
  - 這 10 輪是 109 項通過、10 項略過、1 項失敗。失敗的是 MIS10 那一項的第一輪：還在準備網頁、沒有按任何東西，就用完 30 秒的時限。當時同一台電腦還有別的測試在跑，負載超過 100。之後單獨跑 10 次都通過，時限沒有改。
- **五種瀏覽器設定**（桌面與手機 Chromium、桌面與手機 WebKit、桌面 Firefox）：56 項通過、4 項略過（「手指正在滑動頁面」只有手機 Chromium 測得到）、0 項失敗。

## 標題與鍵盤焦點不再被選單列蓋住，頁首跟著文字長高（PAGE-BARS，2026-12-17，`fix/anchors-and-header`，從 main `26de88bb` 開始，+0）

來源是 iOS 模擬器的發現 A、B、F、I（[IOS_SIMULATOR_RUNBOOK](IOS_SIMULATOR_RUNBOOK.md) §6）。

> **正式站驗收（2026-12-17，`9d22b7be`）**：`page-bars.spec.ts` 在手機 Chromium、手機 WebKit、Firefox 各 29 項全部通過；390 px 的測驗提醒與地圖箭頭，同樣三種瀏覽器都正確。WebKit 是 Playwright 的引擎，不是 iPhone。

- **A 標題被蓋住**：1024 px 以下，「選單」那一列固定在畫面上方，但頁面沒有告訴瀏覽器。現在用 `scroll-padding-top` 說明它的高度（`--bar-h`，跟著文字大小算，不寫死）。連結與鍵盤焦點都停在它下面，MOB09 在手機 WebKit 的失敗也一起修好（P1-43）。
- **B 頁首被切掉**：頁首的高度改成最小高度。實際影響比發現時寫的大：文字 200% 時所有手機寬度都被切掉，首頁在 320 px 與 800 px 附近連一般大小的文字都會切掉，因為首頁多一個「清單」按鈕。放不下一行時，版本標籤「v0.1」先不顯示（352 px 以下，以及 781–840 px）。
- **I 測驗的提醒**：補答最後一題後，「還有題目沒有作答。」立刻消失。
- **F 地圖標籤的箭頭**：加上 U+FE0E，iOS 不再畫成表情符號。
- **大小**（gzip，與 main 比較）：每一頁的 CSS 多 128 bytes（`/learn` 多 102），課程頁的 JS 多 9 bytes，HTML 不變。

**瀏覽器測試** `e2e/page-bars.spec.ts`，每種瀏覽器 29 項：

| | 修正前（main） | 修正後 |
|---|---|---|
| 桌機 Chromium 與 WebKit，共 58 項 | 52 項失敗；通過的 6 項是「位置不能改變」 | 全部通過 |
| 桌機 Firefox，29 項 | 沒有跑 | 全部通過。途中失敗過一次：標題停在 85.5 px，正好在四捨五入的邊界（main 也是 85.5），所以位置的測試改成容許 1 px；故意拿掉選單列的高度時，三種瀏覽器都差約 57 px，仍然會失敗 |
| 手機 Chromium、手機 WebKit，各 29 項 | 沒有跑 | 全部通過 |

- 內容：五堂課（F04、DB01、WEB08、LNX07、CLD12）的每一個「本課內容」連結，一般文字與 200%；課綱頁的島嶼連結位置不變；往回按 Tab 時，焦點不會完全在選單列後面；頁首在 268–1280 px 共 7 種寬度包得住自己的內容。
- 修正前，被選單列完全蓋住的焦點：課綱頁 Chromium 9 個、WebKit 9 個、Firefox 6 個；CLD12 為 4、4、1 個。修正後都是 0。
- MOB09 的 Service Worker 測試（手機 WebKit，測試沒有改）：修正前 3 次都失敗，修正後 3 次都通過。
- 測驗的 DOM 測試 2 項，修正前 1 項失敗。

**畫面比對**（main 與修正版，CLD12、WEB08、課綱頁、`/learn`、首頁）：一般文字在 390 與 1280 px 五頁都是 0 個像素不同；320 與 820 px 只有頁首不同，頁面高度不變。文字 200% 時頁首變高：手機 88 → 248 px，1280 px 維持 64 px。頁首的前後對照在 `docs/planning/evidence/page-bars/`，每張由左到右是 268、320、390 px，各有一般與 200%。

**回歸**（修正版的正式建置）：28 份測試，手機 Chromium 671 項、桌機 Chromium 673 項全部通過（其餘依尺寸略過）。手機 WebKit 11 份測試，387 項通過、7 項失敗，正好是 P1-43 原本列出的 7 項，MOB09 不在其中。

**其他檢查**：TypeScript 與 ESLint 0 錯誤（12 個原有的警告）。合併 main `40ce9904` 之後，`page-bars.spec.ts` 在五種瀏覽器設定共 145 項全部通過，其中位置的測試在 Firefox 與手機 WebKit 各重複 8 次，48 項全部通過；相關單元測試 32 個檔案、386 項全部通過；發布前檢查（preflight）的建置與執行兩步都通過。`route-contract.test.ts` 與 `world-review.test.tsx` 在電腦忙碌時，第一次載入頁面會超過 10 秒的上限；沒有改動的 main 也一樣，時間上限沒有改。完整 Vitest 與完整 E2E 由 GitHub 跑。

**不能證明**：iPhone 17 模擬器用本機建置複查了 A、B、F，不是 iPhone 實機。沒有處理的發現在 KNOWN_ISSUES P1-45 到 P1-48。

## 手機打字時，終端機的輸出留在鍵盤上方（TERMINAL-KEYBOARD，2026-12-17，`fix/terminal-keyboard`，從 main `26de88bb` 開始，同步 `40ce9904`，468 堂，+0）

- **問題**：在 iOS 模擬器（iPhone 17、iOS 27.2，不是真機）開著螢幕鍵盤執行指令，看得到輸入列，看不到剛印出來的字，要自己捲。終端機課與終端機實驗頁 `/learn/linux-terminal` 都一樣。
- **原因**：終端機的畫面固定高 240 px（實驗頁 320 px），最前面幾行排在最上面，輸入列在最下面。鍵盤把看得見的高度從 714 px 縮成 411 px，瀏覽器只把輸入列捲進來，所以文字落在畫面上緣以外。實際量到的位置：最後一段輸出 −16 到 46 px，輸入列 150 到 236 px。
- **修正**：
  - 觸控裝置上，文字不滿一個畫面時，緊貼在輸入列上方，不再從最上面開始。只改兩個樣式檔，桌機不變。
  - 執行指令之後，如果鍵盤開著，就把頁面捲**最短的距離**，讓「這次的指令、輸出與輸入列」落在上方選單列與鍵盤之間；放不下時以輸入列為準。鍵盤是否開著、看得見的範圍在哪裡，都由 `window.visualViewport` 判斷（`src/lib/keyboard-view.ts`）。
  - 不會捲動的情況：沒有執行新的指令、鍵盤沒有開、焦點不在終端機裡、已經都看得到。所以往上看舊的內容時，位置不會被搶走。捲動沒有動畫，不受「減少動態效果」的設定影響。
  - 終端機的畫面關掉瀏覽器的捲動錨定（`overflow-anchor`）：Chromium 會為了固定舊的那一行，自己把頁面移動約 25 px。
- **測試先寫**：`e2e/terminal-keyboard.spec.ts`（兩種頁面各 5 項，用替身的 `visualViewport` 模擬只看得見 300 px）在 main 的網站上失敗：指令那一行在 −58 px（實驗頁 −156 px），輸入列的底在 360 px，超過看得見的 300 px。「不搶走閱讀的位置」「沒有鍵盤時不捲動」「桌機不變」原本就通過，用來防止改壞。`tests/keyboard-view.test.ts`（8 項）包含模擬器上量到的數字。
- **瀏覽器**（靜態輸出；桌機與手機設定的 Chromium、WebKit，以及桌機 Firefox）：新的測試 3 輪共 78 項通過、0 失敗。既有的 `terminal-files`、`links-wait`、`delivery-gate`、`phone-controls`、`exercise-hydration` 共 901 項通過、24 項略過、0 失敗。同步 `40ce9904` 之後重新建置，再跑新的測試與 `press-kept`、`drift-quality`、`narrow-page`：137 項通過、28 項略過（螢幕鍵盤的測試不在桌機執行）、0 失敗。
- **iOS 模擬器**（同一台，修正後，不是真機）：LNX01 依序執行 `uname -a`、`cat /etc/os-release`，實驗頁執行 `cat README.txt`、`help`，指令、輸出與輸入列都在鍵盤上方；在終端機裡往上捲，位置不會跳回；收起鍵盤後頁面停在原處。
- **單元測試**：終端機與練習相關的 7 個檔案 79 項通過；型別與 ESLint 0 錯誤。整套由 PR 的 CI 執行。
- **大小**（和 main 各建置一次，抽 6 頁）：有終端機的課 JavaScript 多 381 bytes（gzip），沒有終端機的課差 1 到 3 bytes。
- **沒有執行**：真機（iPhone、iPad、Android）、`next start` 的完整 E2E。替身只模擬看得見的範圍，真正的鍵盤只在 iOS 模擬器看過；Android 的鍵盤沒有看過。

## 語言模型的探索器合成一個入口檔（LLM-ENTRY，2026-12-16，`perf/llm-entry`，從 main `0bea53ae` 開始，+0）

- **為什麼**：共用的課程播放器記著每一種語言模型探索器各自的檔案，每多一種，所有課程頁都變大一點。現在播放器只記一個入口 `src/components/curriculum/llm-entry.tsx`，入口直接 import 全部的探索器。
- **大小**（未壓縮的初始 JS，逐頁比較兩份正式建置）：465 頁各少 1,391 bytes，26 頁各多 30 bytes，11 頁不變；連同 HTML 裡預先要求的探索器一起算，語言模型課的下載量（gzip）是：LLM01、LLM03 多 6.4 KB，LLM08 多 1.0 KB，LLM09 多 0.2 KB，LLM07 少 3.3 KB。
- **載入時間量了兩次**。兩次方法相同：main 與新版輪流，Chromium 1280×900、1.6 Mbps、延遲 150 ms、CPU 慢 4 倍，從開始進入到探索器都能操作，各 10 輪有效。下表是配對差距（新版減 main）的中位數，括號是重抽樣 20,000 次的 95% 範圍，單位 ms。量測前就訂好的標準：中位數與範圍上限都不超過 300。

  | 進入方式 | 第一版（`72221d83` 對 `0bea53ae`） | 第二版（`9a3260b3` 對 `b84be2cd`） |
  |---|---|---|
  | LLM03 直接 | −19（−33 到 −11） | −21（−28 到 −1） |
  | LLM07 直接 | +166（+161 到 +182） | −29（−44 到 −17） |
  | LLM07，從 LLM06 連過去 | **+297（+143 到 +313），10 輪有 3 輪超過 300** | −16（−281 到 0） |
  | LLM08 直接 | +199（+187 到 +203） | −3（−9 到 0） |
  | LLM08，從 LLM07 連過去 | −3（−16 到 0） | −263（−280 到 −259） |
  | LLM09 直接 | +173（+154 到 +182） | −15（−36 到 −2） |
  | LLM09，從 LLM08 連過去 | 0（−5 到 +9） | −250（−262 到 −236） |

- **第一版沒過，沒有推送**。它的入口又用 `dynamic()` 分開載入每一種探索器，多了一次來回。網路紀錄（直接進入 LLM07）：main 的兩個探索器檔案都由 HTML 在 187 ms 要求；第一版的探索器檔案要等入口到了，才由程式在 2,299 ms 要求。第二版拿掉這一層，`tests/llm-lazy.test.ts` 不准入口再出現 `dynamic` 或 `import(`。
- **版面位移**：兩次量測的 7 項都和 main 相同（直接進入 0，連結進入 0.0084～0.0106）；console 錯誤 0。
- **量測之後**：合併了 main 的 #321、#317、#322 與 #327；#327 有改到課程頁的共用檔案，合併後沒有重新量。從語言模型課連到下一課變快，推論是上一課已經載入同一個入口檔，沒有另外驗證。
- **作廢的輪次**：規則在看結果之前訂好。別的 Session 的瀏覽器、建置或測試在任何一次取樣用到 10% CPU，或其他程式連續兩次取樣到 80%，整輪重跑。第一次作廢 7 輪，第二次 1 輪。第二次量測前，另一條線的測試在 21:08～21:17:23 占用 1～2 個核心；第 1 輪 21:17:35 才開始，沒有計時輪次落在裡面。
- **LLM08 練習二**：有一個錯誤答案的說明對不到學生真正會算出的數字，計分的 token 數由 7 改為 8；並改由引擎算出各個錯誤答案的數值來核對（`tests/llm08-facts.test.ts`，LLM09 同樣補上）。正確答案沒有改。單獨一個 commit。
- **規格**：LLM10–LLM20 的引擎規格 [LLM10_APPLICATION_ENGINES](../curriculum/LLM10_APPLICATION_ENGINES.md) 與 LLM21–LLM25 的 [LLM21_MODEL_AND_CAPSTONE_ENGINES](../curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md) 一起進 main；後者只有規格，還沒有寫引擎。
- **檢查**：TypeScript 0 錯誤；ESLint 0 錯誤（12 個原有的警告）；正式建置與發布前檢查（preflight）通過。跑的內容和這個分支合併 main `87e266e0` 之後完全相同，之後只加了文件。完整 Vitest：10,583 項通過、699 項略過、1 項失敗。失敗的是 `ML14 ml14-x-tune`，錯誤是 `Test timed out in 60000ms`，當時機器的負載約 15；同一份內容單獨重跑 45.6 秒通過。這個 PR 沒有改到它。這是第二次跑。第一次（21:31）漏複製 `playwright.isolation.config.ts`，型別檢查、建置與 preflight 因此失敗；Vitest 又用了太低的優先權，一小時後由我中止，當時有 24 項失敗，其中 23 項耗時 5 秒以上（像是逾時，沒有逐項確認），另一項是 `webcode-runner` 的 React 對話框測試，1.7 秒就失敗，原因沒有查出。第二次這些測試除了上面的 ML14 之外都通過。
- **E2E**：未在本機跑。`e2e/terminal-files.spec.ts` 改了預期（語言模型課要求全部的探索器，其他課一個都不要求），要等合併後的完整 E2E 確認。
- **LLM08、LLM09 的正式站驗收**（`0bea53ae`）：1,741 項檢查，0 項失敗。

## 地圖上的標示不再蓋住選單與清單（2026-12-16，`fix/scene-overlay-layering`，從 main `0bea53ae` 開始，+0）

規範與根因在 [UI_LAYERS](UI_LAYERS.md)。這裡只記測試怎麼跑、跑出什麼。

- **現象**：首頁 `/?island=foundations` 展開科目選單時，地點標示「碼頭」畫在選單上面（Staging 與正式站都重現）。手機上「互動實驗島」的名牌是按鈕，也在底部選單上面，會攔走選單的點擊。
- **修正**：`.canvasWrap`（`islands.module.css`、`world.module.css`）加 `isolation: isolate`，移除只有區域地圖打開的 `ownLayer` 選項。沒有改任何 `z-index`。
- **`e2e/scene-layers.spec.ts`**（不讀 `z-index`）：先用幾何找出標示與面板重疊的地方，再用 `document.elementFromPoint` 問瀏覽器三次：地圖不接收指標時那一點是不是面板的；地圖裡的東西全部接收指標時誰畫在上面；照頁面原樣時點擊落在誰身上。最後真的按下去（手機用 tap）。
  - 首頁六種尺寸（1440×900、1280×800、1024×768、390×844、375×812、320×568）：選單展開、縮放與旋轉鏡頭、關閉選單後標示回到最上層且不擋 3D 場景、「返回全景」、改選其他島。桌機另外要求鏡頭轉動時有標示經過右側島嶼清單底下。
  - 首頁五座島各聚焦一次；`/islands`、`/islands/candidate`、`/islands/hex`、`/islands/hex/scale/37`、`/islands/legacy`。
  - `/world`、`/world/cs`、`/world/cs?island=foundations`、`/world/sys?island=devops-cicd`、`/world/ai?island=ai-agents`（建置要有 `LOGIC_ISLAND_REGIONAL_WORLD=1`）；`/p9`、`/p9/cs`、`/p9/cs?island=foundations`、`/p9/design`（`LOGIC_ISLAND_P9_PROTOTYPE=1`）。沒有對應旗標時這些項目略過。
- **這份測試抓得到原本的問題**：對未修正的正式站（`0bea53ae`）跑，首頁六種尺寸與「每一座島」共 7 項全部失敗（例：`Anchor_Entry 畫在 menu 上面`；1024 px 另有 `Anchor_Workshop`；手機另有「聚焦互動實驗島」），`/islands` 系列通過（那些頁面沒有浮在地圖上的面板）。
- **`tests/scene-layers.test.ts`**（在 `gates` 的 unit 裡）：有 `.canvasWrap` 規則的樣式表只有那兩份，而且都有 `isolation: isolate`；每個 `<Canvas>` 都在 `styles.canvasWrap` 裡（P9 的共用畫布除外，它被送進頁面的 `.canvasWrap`）；`zIndexRange` 上限不超過 16。
- **結果**（隔離副本，候選版的 Production build，`next start`；瀏覽器是 Playwright 內建的，手機是模擬）：

  | 建置 | 瀏覽器 | `scene-layers` |
  |---|---|---|
  | 無旗標 | Chromium 桌機 | 9 通過／3 略過 |
  | 無旗標 | Chromium 手機（iPhone 13 模擬）、WebKit 桌機、WebKit 手機（模擬，不是 iPhone 實機） | 27 通過／9 略過 |
  | 無旗標 | Firefox 桌機 | 9 通過／3 略過 |
  | `TRIALS=1 REGIONAL_WORLD=1` | Chromium 桌機、手機 | 28 通過／14 略過 |
  | `REGIONAL_WORLD=1 P9_PROTOTYPE=1 P9_SHARED_CANVAS=1` | Chromium 桌機、手機 | 28 通過／14 略過 |

  無旗標的三列是在加入區域地圖與 P9 的項目之前跑的（每個設定 12 項）；後兩列是完整的檔案（每個設定 21 項），首頁與 `/islands` 的項目在那兩種建置上又各跑了一次。WebKit 與 Firefox 沒有跑區域地圖與 P9 的項目。
  略過的是另一個設定的尺寸，或沒有對應旗標的頁面。0 項失敗。TypeScript 通過；ESLint 0 錯誤（12 個既有警告）；三種建置都成功。帶旗標的既有測試（`regional-world`、`world-topology`、`p9-*`）與該 commit 的 Mac GPU 紀錄寫在 PR 說明；完整 Vitest 由 PR 的 `gates` 跑，完整 E2E 由 Coordinator 啟動。
- **對照圖**：`docs/handoff/evidence/ui-layers/`（五張，合計 346 KB）。修正前後用同一段指令稿、同一個 viewport 與同一組鏡頭操作，三個地點標示的畫面座標逐點相同。
- **寫測試時**：drei 的 `z-index` 要等畫了下一格才寫上去（`frameloop="demand"`，標示出現後約 0.5–3 秒）。在那之前標示都是 `auto`，重疊的結果不代表什麼；`mapReady()` 會等到每個標示都有值。不要用 `networkidle` 當作畫好了。
- **沒有驗證**：真機；深色模式沒有另外跑（層級與樣式是同一份）；被面板蓋住的名牌在鍵盤焦點下看不到焦點框（UI_LAYERS 規則 6，這次沒有處理）。

## 課綱頁的課程清單預設收合（2026-12-16，`feat/curriculum-accordion`）

- **做法**：`/curriculum` 每座已開放的島的課程清單放進原生的 `<details>`，預設收合；島名（`h2`）、堂數、分級與學習進度在 `<summary>` 裡，收合時仍看得到。沒有 JavaScript 也能展開。規劃中的島維持原本的大綱。既有的 id（`#island-<id>`、`#island-<id>-<級別>`、`#region-<id>`）都沒有改。
- **`src/components/curriculum/catalog-accordion.tsx`** 只做瀏覽器不會做的事：網址或連結指到的清單自動展開、「全部展開／全部收合」（每個群島的清單上方都有，作用在整頁，按下的按鈕留在原處）、從課程按上一頁時還原展開的清單與捲動位置。
- **展開的清單記在這一頁的瀏覽紀錄（`history.state.lessonLists`）**，所以上一頁、下一頁與重新整理會還原，新開的頁面一律收合。不要改成靠 `popstate` 的先後：Next 的監聽器先註冊，會先把頁面畫好。
- **載入時要展開的清單，一進入頁面就展開（`OpenEarly`，放在所有清單之前）**。第一版把指令稿放在清單之後：HTML 還沒讀完時瀏覽器就先畫出收合的清單，之後才展開，下面的內容被推開（完整 E2E 抓到，位移 0.50，上限 0.1）。測試「HTML 分段送達時…」會穩定重現：修正前 6 次有 5 次失敗，修正後連續 5 次通過。
- **一併修正的舊問題**：從課綱頁的島嶼卡片（原生 `#` 連結）跳到清單、進入課程，再按上一頁，網址變回課綱，畫面卻停在課程。原因是 Next 的路由器不處理自己沒有寫過的瀏覽紀錄；現在由路由器接手那一筆。
- **寫測試時**：收合的清單，列與連結都在頁面裡但看不到，`getByRole` 找不到、也不能按。先用 `e2e/support/catalog.ts` 的 `openLists(page, 島的 id?)` 像使用者一樣展開，不要用 `force` 或直接改 DOM。
- **自動測試**：`e2e/catalog-accordion.spec.ts`（滑鼠與鍵盤、全部展開、28 座島的網址、HTML 分段送達、卡片與上一頁、級別錨點、列印、沒有 JavaScript）。
- **量測**（本機；Chromium、WebKit 與 Firefox，1440／820／390／320 px × 淺色與深色）：整頁高度 1440 px 47,944 → 8,114，390 px 70,466 → 18,429；沒有橫向捲動與 console 錯誤，文字 200% 時也沒有；版面位移 0（只有 Chromium 量得到）。`/curriculum` 的初始 JavaScript 約多 1.2 KB（gzip），其他頁面沒有變大。
- **沒有驗證**：真機；瀏覽器的頁內搜尋會不會自動展開收合的清單；較舊、不支援 `::details-content` 的瀏覽器列印時，只印得出已展開的清單。

### 上線後的兩項修正（2026-12-16，`fix/catalog-back`，從 main `faa8168c` 開始，+0）

兩項原因不同，都只改 `src/components/curriculum/catalog-accordion.tsx`。

- **按卡片後很快就按課程，再按上一頁，網址回到課綱、畫面停在課程**（正式站驗收找到）。卡片是原生的 `#` 連結，瀏覽器新增的紀錄要等路由器取回 `/curriculum.txt`（正式站約 0.17 秒）才由它接手；本機太快，所以沒有測到。現在按下的當下就用 `history.pushState` 寫好。Firefox 會在 5 至 10 毫秒後把這筆的狀態清空，`save()` 在下一次按下時補回。測試把路由器要的資料延後 3 秒：修正前 6 次都失敗。
- **清單展開後，看得到的課沒有先取**（main 的完整 E2E `49720667483`，`press-kept` 的 Space）。頁面忙時，瀏覽器把「看不到」和「看得到」一次回報，Next 16.4.5 的 `handleIntersect` 倒著處理，最後留下「看不到」，排好的先取被取消。學生仍然點得開，只是比較慢。現在清單打開後自己先取視窗內與 200 px 以內的課；Next 已經要過的不會再要。用真實的點擊在四種 CPU 速度下重複 240 次：修正前漏 6 次，6 次的回報順序都相同；修正後 0 次。測試把兩筆回報一次送出：修正前 10 次都失敗。
- 瀏覽器原本的行為另有測試：只多一筆紀錄、同一張再按不增加、上一頁與下一頁、`:target`、Tab 的起點、Ctrl／⌘、Shift、中鍵、直接改網址的 `#`。Playwright 的 WebKit 按中鍵會在同一頁前往，空白頁也一樣，所以不測這一項。

## 告警規則練習不再接受「一直在觸發」的規則（ALERT-ALWAYS-ON，2026-12-16，`fix/alert-always-on`，從 main `597c1074` 開始，+0）

- **問題**：CICD11、CICD15、KUB12 各有一題要學生寫告警規則。填「p95 >= 0，持續 0 分鐘」會顯示「正確」，換成任何一個指標都一樣。
- **原因**：D3 引擎把「觸發期間和事故重疊」算成抓到（`CICD0_DEVOPS_CAPABILITY.md` §10）。從頭響到尾的規則只通知一次，又和每個事故重疊，所以算起來沒有誤報、延遲 0 分鐘。這是定義的漏洞，不是程式寫錯。
- **修正**：只改練習的檢查，引擎的定義與畫面上的數字都不變。事故期間以外，觸發中的分鐘超過四分之一就不通過，並告訴學生原因。練習框的說明先寫出這個條件，CICD11 的「誤報與漏掉的判定」補上為什麼需要它。
- **為什麼是四分之一**：把每個指標、每個門檻、持續 0–5 分鐘，以及不用視窗或 5 分鐘的平均、最大、最小值都試過一次，看現在會通過的規則在事故以外觸發多久：

  | 題目 | 現在通過 | 沒有 | 0–10% | 10–25% | 25–50% | 超過 50% |
  |---|---|---|---|---|---|---|
  | CICD11 | 1,354 | 8 | 4 | 0 | 0 | 1,342 |
  | CICD15 | 1,262 | 7 | 0 | 0 | 0 | 1,255 |
  | KUB12 | 2,276 | 291 | 952 | 0 | 0 | 1,033 |
  | OPS13 延遲（還沒發布） | 965 | 160 | 154 | 16 | 31 | 604 |
  | OPS13 失敗（還沒發布） | 896 | 115 | 166 | 50 | 2 | 563 |

  已發布的三題在 10% 到 50% 之間沒有任何規則，選哪一個門檻結果都相同，差別只在 OPS13。10% 會擋掉 6 條在事故期間才通知、只是因為視窗多響幾分鐘的規則。25% 到 50% 的 33 條，沒有一條的通知落在事故期間：多半在事故前 8 到 13 分鐘就因為平常的起伏開始響。所以選不會擋錯的最嚴門檻，25%。KUB12 在事故前 1 到 28 分鐘預警的規則最多只有 6.4%，都照樣通過。
- **沒有採用的做法**：把「事故開始之前就發出的通知」都算誤報。它會把 CICD11 課文裡連線池的提早預警也變成誤報，而那是一個好的預警。
- **測試**：`tests/alert-always-on.test.ts` 先確認會失敗再修正。它讀全部課程的 `alert-rule` 題，所以以後的新課也包含在內：每個指標的「>= 0」都不通過而且寫出原因、參考答案通過、KUB12 的提早預警通過、沒有事故以外的時間時不會算錯。
- **課文與測驗**：三堂課的題目、提示、解說與常見錯誤都和新的檢查相容，除了 CICD11 補的那一句，沒有要改的地方。
- **單元測試**：相關的 46 個檔案 1,933 項通過、0 失敗；型別與 ESLint 0 錯誤。整套由 PR 的 CI 執行。
- **瀏覽器**（靜態輸出）：新的 `e2e/alert-rule.spec.ts` 讀每一堂課的告警題，在 Chromium、WebKit（桌機與模擬手機）與桌機 Firefox 共 15 項通過。同一個測試在修正前的網站上三題都失敗，停在第一個檢查：練習框還沒有寫這個條件。「永遠成立的規則原本會通過」由單元測試證明。這三課既有的小螢幕、放大文字、下拉選單、按鈕與清單測試 32 項通過（沒有跑 Firefox）。
- **沒有執行**：`next start` 的完整 E2E、真機。
- **沒有涵蓋**：視窗只試了 5 分鐘。KUB14、KUB15 的消耗率告警用的是另一個檢查，試過 9 種倍數，沒有這個問題。

## 推送映像失敗時，課程的 workflow 會停下來（PIPE-EXIT，2026-12-16，`fix/pipe-exit`，從 main `b84be2cd` 開始，465 堂，+0）

- **問題**：CICD09、CICD13、CICD15 的 Push 步驟寫成 `docker push … | tee push.log`。GitHub 對沒有寫 `shell` 的步驟用 `bash -e {0}`，沒有 `pipefail`，管線的結束碼只看最後一個指令，所以推送失敗也會打勾。OPS11 教的正是這個錯誤。在 CICD13 重現：把標籤打錯讓推送失敗，Push 打勾，執行繼續到 staging，直到 Deploy 才失敗。
- **改法**（和 OPS11 相同）：`docker push … > push.log`，下一行 `cat push.log`。推送失敗時，執行停在 Push，staging 不會開始。
- **指令紀錄**由引擎重新產生：workflow 檔案的內容變了，commit 編號就跟著變。CICD09 有 9 段、CICD13 有 7 段、CICD15 有 2 段不同；再跑一次，沒有任何一段和引擎不同。課文與測驗裡沒有留下舊的 commit 編號。
- **全站搜尋的結果**：課程的 workflow、它們旁邊的腳本，以及範例與參考解答推送上去的版本。會蓋掉失敗的只有上面三處。其他的管線留著：

| 管線 | 在哪裡 | 為什麼留著 |
|---|---|---|
| `echo "$TOKEN" \| docker login …`（有些前面再接 ssh） | CICD06、08、09、13、14、15 | `echo` 不會失敗，登入是最後一個指令，它失敗步驟就失敗 |
| `echo … \| grep …` | CICD13、CICD15 | 同上，結果看 `grep` |
| `echo "$LAB_TOKEN" \| tr …`、`cut …` | CICD08 | `echo` 不會失敗 |
| `tail -n 1 push.log \| cut …` | CICD09、13、15、OPS11 | 讀的是上一行剛寫好的檔案 |
| `grep "version" package.json \| cut …` | CICD04 | 讀同一個 commit 的檔案；它寫在 `echo` 的參數裡，加上 `pipefail` 也看不到它的失敗 |
| `grep … reports/*.xml \| tee -a $GITHUB_STEP_SUMMARY` | CICD05 | 只是顯示報告；沒有報告時，前面的測試步驟已經讓工作失敗 |
| `python evaluate.py --min 90 \| tee report.txt` | OPS11 | 故意示範的錯誤，練習裡會修好 |

- **`tests/workflow-pipes.test.ts`**（18 項）用終端機引擎自己的語法分析找管線：前面的指令可能失敗、又沒有 `pipefail` 的，都要列在清單裡並寫出理由；從課程消失的也要從清單拿掉。另外重播三堂課的推送失敗，確認停在 Push、staging 沒有開始。先在舊的課文上執行過，它會失敗。
- **學生用舊寫法作答**：仍然通過。CICD09 的「晉升」與 CICD15 的第四關，把檔案改回 `| tee` 再照參考解答作答，檢查全部通過（有測試）。檢查的條件沒有改。
- **檢查**（2026-12-16，這台 Mac 同時有別的工作，只跑相關的部分）：型別 0 個錯誤，改到的檔案 ESLint 通過；新測試與提到這三堂課的單元測試，7 個檔案 714 項通過。
- **沒有跑**：完整的單元測試（由 PR 的 CI 執行）、本機的瀏覽器測試與靜態建置、Firefox、真機。

## 範例的輸入與輸出用滿練習卡的寬度（SAMPLE-BOXES，2026-12-16，`fix/sample-boxes`，從 main `24568b6b` 開始，+0）

- **原因**：練習的「範例」用 `auto-fit` 的格線，下面的說明橫跨每一欄，所以空的欄不會收起來。桌機上輸入與輸出各只有約 150 px，旁邊 481 px 是空的；較長的輸出被折成很多行，OPS02 的 JSON 還要在方框裡左右捲動才看得完。
- **修改**：`curriculum.module.css` 的 `.sample` 最多兩欄，其他不動。兩個方框放不下時，上下排的時機和原來相同。
- **自動測試**：`e2e/sample-boxes.spec.ts`（OPS07、F01）。1440、1024、768、390 px 並排且用滿寬度，320 px 上下排，頁面不會左右捲動。修改前失敗（右邊空 481 px），修改後 Chromium 與 WebKit、桌機與手機設定共 8 項通過。
- **全部 154 堂有範例的課**（Chromium，main 與修改後的靜態輸出各一份；「多折的行」是方框裡因為寬度不夠而多出來的行數）：

  | 寬度 | 多折的行 | 方框改變的課 | 頁面變短／變長 |
  |---|---|---|---|
  | 320 px | 256 → 256 | 0 | 0／0 |
  | 320 px，文字 200% | 1,221 → 1,221 | 0 | 0／0 |
  | 390 px | 880 → 880 | 0 | 0／0 |
  | 768 px | 800 → 125 | 154 | 62／0 |
  | 1024、1280、1440 px | 987 → 74 | 154 | 68／0 |

  每一種寬度都沒有整頁的左右捲動。390 px 的 OPS07、OPS02、A13 三張截圖，修改前後完全相同。
- **大小**：每一頁的 JavaScript 沒有改變；CSS 多 8 bytes（gzip）。
- **其他檢查**：TypeScript 0、ESLint 0；會讀樣式檔的 18 個單元測試檔 465 項通過。靜態輸出的 `large-text`、`narrow-page`、`text-tables`、`curriculum` 整份（Chromium，桌機與手機設定）1,123 項通過、1 項略過。同步 main `760761f1` 之後，`next start` 的 `sample-boxes`、`narrow-page`、`lesson-lists` 170 項通過。沒有跑：完整 E2E、Firefox、真機。
- **沒有改**：「測資」表格裡的格子也會折行，不在這次範圍。

## 整份課綱只驗證一次（UNIT-ONCE，2026-12-16，`test/validate-once`，從 main `325b2ba0` 開始，+0）

- **原因**：檢查一堂課的內容很花時間（終端機課要重播、機器學習課要訓練模型），而每個測試檔各自在一個 worker 執行，結果不能共用。17 個檔都驗證整份課綱，CI 上每個約 48 秒。
- **現在的分工**（`tests/support/validate-lessons.ts`）：
  - `tests/curriculum.test.ts`：每一堂課各一項，然後整份課綱一次。課與課之間的規則（順序、先修、重複的 ID 與 slug）在這裡用整份課綱檢查。
  - 其他檔：`validateOwnLessons` 只驗證自己的課，每一堂一項，再放回課綱的位置檢查一次。
  - 反例（錯誤的登錄）：`problemsWith` 與 `changed` 帶著全部的課名與先修，所以跨課的規則仍然有效；只檢查被改的那一課的內容。
  - `curriculum.test.ts` 有一項檢查其他測試檔沒有再驗證整份課綱。

每個檔原本有兩項：「每一堂終端機課與 ML 課」和「整份課綱沒有問題」。這兩項現在都由 `curriculum.test.ts` 負責，範圍還變大：每一堂課都有自己的一項，不只終端機課與 ML 課。

| 檔案 | 現在自己驗證的課 |
|---|---|
| `mis-capability` | 資訊管理島 |
| `dsy-capability` | 設計系統島 |
| `webcode-capability` | 網頁基礎、前端、響應式、行動應用四島 |
| `ixd-capability` | 互動設計島 |
| `network-capability` | 網路島、資料庫島 |
| `python-capability` | AI 基礎島 |
| `devops-capability` | DevOps 島 |
| `terminal-capability` | Linux 島 |
| `kube-capability` | Kubernetes 島 |
| `server-capability` | 網路伺服器島 |
| `docker-capability` | Docker 島 |
| `ui-capability` | UI 設計島 |
| `llm-capability` | 大型語言模型島、生成式 AI 島（原本檢查兩次） |
| `ux-capability` | UX 研究島 |
| `sa-capability` | 系統分析島 |
| `model-capability` | 有 `model-diagram` 的課 |

| 反例 | 原本 | 現在 |
|---|---|---|
| `webcode`、`terminal`、`network`、`python`、`devops`、`llm` 把一堂課登錄錯 | 整份課綱，含全部內容 | 全部的課名，只含那一課的內容；斷言不變 |
| `webcode`、`terminal`、`server` 重複登錄一堂課 | 只要求「有問題」 | 要求問題是 `duplicate lessonId`（較嚴） |
| `network` 的課屬於未開放的島 | 整份課綱，含全部內容 | 全部的課名；斷言不變 |
| `model` 用範例課取代 SA06 | 整份課綱沒有問題 | 全部的課名與範例課的內容沒有問題 |

- **`dl19-facts`**：16 個起點各要 6 次訓練，舊任務的那一段完全相同，卻重練 6 次；每一輪還算了沒人用的驗證損失。現在舊任務只練一次，不算那些損失。另有兩項確認快的算法與頁面的訓練逐位元相同；結論與次數的斷言都沒有改。原本每個起點分成 3 項，現在合成 1 項。
- **沒有改**：時間上限、重試、略過的測試。`load-gates`（79 秒）只記錄。

**項數與時間**（本機，同一台電腦、workers 2，main `325b2ba0` 對照這個分支）。少掉的項目都是別座島的課在這些檔裡的重複項目；`curriculum` 從 156 項變 485 項，因為 453 堂課每堂一項，另有 9 項檢查防護本身。

| 測試檔 | 項數：之前 | 之後 | 本機秒數：之前 | 之後 |
|---|---|---|---|---|
| `curriculum` | 156 | 485 | 32.0 | 20.9 |
| `devops-capability` | 242 | 123 | 18.5 | 2.5 |
| `dl19-facts` | 55 | 25 | 61.1 | 9.3 |
| `docker-capability` | 140 | 21 | 20.0 | 0.6 |
| `dsy-capability` | 153 | 32 | 23.3 | 0.0 |
| `ixd-capability` | 158 | 39 | 18.7 | 0.1 |
| `kube-capability` | 142 | 23 | 24.0 | 5.2 |
| `llm-capability` | 182 | 65 | 25.3 | 0.7 |
| `mis-capability` | 154 | 41 | 17.6 | 0.1 |
| `model-capability` | 143 | 28 | 28.4 | 0.1 |
| `network-capability` | 145 | 52 | 18.0 | 0.1 |
| `sa-capability` | 146 | 33 | 24.5 | 0.1 |
| `server-capability` | 142 | 22 | 22.3 | 1.2 |
| `terminal-capability` | 145 | 27 | 28.3 | 0.2 |
| `ui-capability` | 153 | 35 | 20.0 | 0.1 |
| `ux-capability` | 158 | 40 | 18.6 | 0.1 |
| `webcode-capability` | 166 | 88 | 24.7 | 0.1 |
| 合計（17 檔） | 2580 | 1179 | 425 | 41 |
| `python-capability`（CI 的另一個工作） | 291 | 178 | 57.2 | 12.9 |

**故意改壞三種東西**（在暫存副本，改回後與分支相同）：

| 故意改壞 | 失敗的項目 | 失敗的原因（測試的輸出） |
|---|---|---|
| 終端機課：LNX02 的 `whoami` 輸出改成 `ann` | `curriculum`：LNX02、`passes every rule`、`accepts a recommended lesson…`；`terminal-capability`：LNX02、`its own lessons are valid…` | `LNX02: example lnx02-prompt: step 1 (whoami) prints "mei", not "ann"` |
| ML 課：ML05 練習的答案 4 改成 5 | `curriculum`：ML05、`passes every rule`、`accepts a recommended lesson…` | `ML05: exercise ml05-m-line: blank flat: the answer 5 does not follow from the data (4; …)` |
| 先修：F02 的先修改成 F03 | `curriculum`：F02、`passes every rule`、`every lesson can be reached…`、`accepts a recommended lesson…` | `F02: prerequisite F03 does not come earlier` |

**「其他測試檔不可再驗證整份課綱」的檢查**：只擋三種寫法，即直接傳入 `curriculum`、只換課而沒有指定 `contents`、展開 `...curriculum.contents`。自己指定內容的寫法都放行，包括 `contents: {}`、變數與函式。9 個正反例寫在同一檔；把 `kube-capability` 換回 main 的舊版，這一項會指出它。

**本機的逾時**：機器負載 15–20 時（其他工作階段正在跑瀏覽器測試），`curriculum` 有過 KUB11、KUB12 與 DL25 各一次超過 5 秒；換一次執行就換一堂課，main 的舊版在對照時也有 DL25 一次。負載低時 485 項全部通過，最慢 1.5 秒。時間上限沒有改，以 CI 為準。

**同步之後**：合併 main `a4785842`（OPS07，454 堂）與 `fix/dl25-facts-unit` `21b957c6`（#294）。`curriculum` 因此是 486 項，OPS07 有自己的一項。22 個受影響的測試檔在本機 1,447 項全部通過；TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個原有的警告）；三份產生的文件檢查一致。

**CI**（run 49702582351，同步之前的 `f10ff26f`）：`unit` 整個工作 955 → 652 秒，7,787 項通過、9 項略過。每堂課各自驗證時最慢的是 DL25 3.6 秒、KUB12 3.1 秒（上限 5 秒）。

## 島嶼封面與課綱卡片（2026-12-16，`feat/island-covers`）

- **根因**：`/curriculum` 只替首頁地圖上的島顯示封面（`site-nav.ts`，2026-11-20 的決定），所以 28 座已開放的島只有 4 座有圖。沒有圖檔遺失，也沒有路徑錯誤。
- **封面來源**：另外 25 座島（含規劃中的 AI 代理島）在 P9 區域地圖（旗標關閉）都有自己的 3D 場景。封面由 `pnpm island-covers` 從那些場景拍攝，視角與首頁地圖相同、中午光照、960 × 540；用法寫在 `scripts/covers/run.ts`。島的 3D 場景改了要重拍。首頁地圖上的 4 座島從首頁地圖拍，因為它們的「3D 島嶼」連到首頁地圖，樣子和 P9 不同；用 `pnpm island-covers --home`，對一般建置或正式站執行。
- **取景修正**（同日，`fix/cover-framing`）：基礎程式、資料結構、資料庫應用、程式語言、計算機網路、網路與伺服器這 6 張的樹頂、沙灘或高塔原本被畫面邊緣切到，已重拍。只改截圖腳本與圖檔，網站程式不變。
- **3D 入口**：只有首頁地圖上的島才有「3D 島嶼」。其餘的島在側欄顯示自己的封面，連結寫「返回 3D 世界」。P9 開放之後，改 `site-nav.ts` 的 `onMap` 與 `mapHref`。
- **自動測試**：`tests/site-nav.test.ts`（29 張都在、內容不重複、960 × 540、小於 60 KB）；`e2e/navigation.spec.ts`（29 張都載入、比例 16:9、同一列的標題與連結對齊、3D 入口只有 4 個）。
- **量測**（Chromium，1440／820／390 px，淺色與深色共 6 種）：封面 29／29，同一列的錯位從 9 處變 0，沒有橫向捲動、失敗的請求或 console 錯誤，版面位移 0。課程頁 HTML 從 219 KB 變 230 KB（gzip 44.7 → 47.0 KB），因為側欄多了 24 座島的資料。沒有測真機、Safari 與 Firefox。

## 3D 地圖的兩層檢查（2026-12-12，issue #36，使用者批准）

**規則：改到 3D 渲染、模型、相機、動畫或效能的 PR，必須附上該 commit SHA 的 Mac 顯示卡紀錄，否則不合併。** GitHub runner 沒有顯示卡，用處理器繪圖，每秒約 7–9 格，量不出訪客看到的速度與流暢度。

| 層 | 在哪裡跑 | 檢查什麼 |
|---|---|---|
| 第一層 | GitHub，每個 PR 自動 | 功能：模型載入、相機、旋轉、重繪、互動（`e2e/hex-camera.spec.ts`、`e2e/candidate-integration.spec.ts`）。轉速的計算：`tests/auto-orbit.test.ts` 用固定的每格時間驗證角度，不需要顯示卡 |
| 第二層 | Mac，由 PR 作者手動 | `perf/orbit.perf.ts`：每秒 5.7–6.3°、桌機設定每秒至少 50 格、旋轉時陰影重畫 0、停止後重畫 0 |

第二層的跑法（在那個 commit 的隔離副本，先建置，再用 `next start` 啟動；量測時不要同時跑其他測試）：

```bash
PERF_GPU=metal PERF_BASE_URL=http://127.0.0.1:<port> PERF_COMMIT=<建置來源的完整 SHA> PERF_OUT=orbit.md node node_modules/@playwright/test/cli.js test -c playwright.perf.config.ts --workers 1 orbit
```

- `orbit.md` 是可以直接貼進 PR 的紀錄：commit、硬體與系統、瀏覽器、viewport 與 DPR、場景與模型、暖機與量測時間、平均 FPS、每格時間的中位數與 P95、掉幀、draw call、旋轉與重繪結果。未通過時也會寫出。
- 沒有顯示卡時測試會失敗，不會略過。沒有給完整 SHA 也會失敗。
- 手機設定只記錄每秒格數作為基線，沒有門檻；轉速與重繪的要求和桌機相同。手機設定是在 Mac 上模擬，不是真機。
- 參考環境以紀錄裡讀到的硬體為準。目前主要的桌面參考環境是 Mac mini M6、32 GB（[GPU_BASELINE_V2](../planning/GPU_BASELINE_V2.md)，D-24）。換了電腦要重新記錄基線，不和舊的數字直接比較。
- 自動旋轉每格最多轉 50 毫秒的量（0.3°），所以每秒低於 20 格的裝置會轉得比 6°/秒慢。這是現有行為，兩層都照這個行為檢查。

## 網頁課程的 web-code 測試（WEB-0／WEB-1，2026-11-23，`web/0-capability`、`web/1-batch-1`）

網頁基礎島的課以 `web-code` 能力撰寫（[WEB0_WEB_CODE_CAPABILITY](../curriculum/WEB0_WEB_CODE_CAPABILITY.md)）。它的頁面必須在真實瀏覽器裡驗證，所以 Vitest 有三個檔案會啟動 Playwright 的 headless Chromium：

| 測試 | 內容 | 沒有 Chromium 時 |
|---|---|---|
| `tests/webcode-runner.test.ts` | harness 的每一種檢查與操作、隔離、迴圈保護、逾時 | 本機略過（Not Executed）；CI 失敗 |
| `tests/curriculum-webcode.test.ts` | 每一堂 web-code 課：範例的陳述成立、參考解答通過、起始內容與常見錯誤不通過 | 同上 |
| `tests/webcode-focus.test.ts` | 框架裡的焦點和一般視窗一致，課程頁的焦點不動 | 同上 |

- CI（`trials-ci`）在 Vitest 之前執行 `pnpm exec playwright install --with-deps --only-shell chromium`，並因 `CI` 環境變數而不允許略過。這三個檔案在 CI 有自己的步驟「Web-code pages in Chromium」（`--maxWorkers=1`），「Full Vitest」以 `--exclude` 略過它們：Chromium 自己就是好幾個行程，和兩個忙碌的 worker 並行時，曾讓其他檔案裡吃 CPU 的測試超過 5 秒上限（WEB-3 的第二次 CI：`highlight` 與 `llm-capability` 各一項逾時，本機與第一次 CI 都通過）。本機的 `vitest run` 仍然一次跑全部。本機安裝：`pnpm exec playwright install chromium`（跑 E2E 的機器已經有）。
- Python 程式（GEN-1 之後，2026-11-23）：`tests/python-capability.test.ts` 用兩個 hash seed 各執行一次每個 Python 程式，每次都是一個新的行程；在共用的 runner 上和兩個忙碌的 worker 並行時，曾有單一程式超過 5 秒上限（RWD-1 的第一次 CI，本機通過）。它在 CI 有自己的步驟「Python programs under two hash seeds」（`--maxWorkers=1`），「Full Vitest」以 `--exclude` 略過它；測試與上限都沒有改變。
- 載入方式和課程頁相同：同一個 `webDocument`、同一個 sandbox 屬性、同一個父頁面函式 `runFrameJob`（以原始碼在瀏覽器裡執行）；瀏覽器離線（`offline: true`）。
- E2E：`e2e/webcode-lessons.spec.ts` 在課程頁上把每一堂課的每個練習做一遍（起始內容未通過、填入參考解答後通過、重設），並檢查範例的框架、DOM 樹、編輯重跑、鍵盤與焦點。`e2e/curriculum.spec.ts` 的 console 守門不計入來自 `about:srcdoc`（課程頁面自己的框架）的訊息；框架內未捕捉的錯誤由 harness 標為已處理，不會成為課程頁的 page error。
- 撰寫單一課程時的自我檢查（不提交）：scratch 的 `zz-web-lesson.test.ts`，以 `LESSON=WEBxx` 執行，內容同上兩項加上發布閘門與份量檢查。

WEB-1 的結果（隔離副本，旗標關，JDK 在 PATH）：TypeScript 與 ESLint 通過；Vitest **131 檔、3672 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **449 passed／2 failed／297 skipped**，兩個失敗是 `e2e/candidate-integration.spec.ts` 的候選頁像素比對（D.3-5c、D.3-6d），為 `main` 既有的回歸 #36（WEB-0 的同一組測試在加入課程前也是這兩項失敗）。

### 響應式課程（RWD-1，2026-11-23，`rwd/1-batch-1`）

響應式設計島用同一套測試，另外多了寬度：

- `tests/webcode-runner.test.ts` 的「viewports (RWD-0)」在 Chromium 裡驗證 `resize` 步驟：同一份頁面在 600 → 360 → 1000 → 720px 依序重新排版，媒體查詢、百分比、grid 與容器查詢都跟著變，頁面自己的指令稿也看得到新的 `innerWidth`。
- `tests/webcode-lesson.test.ts`：`resize` 與 `widths` 的範圍驗證；`resize` 失敗後的檢查不算數（直到下一次成功）。`tests/webcode-lesson-dom.test.tsx`：預覽寬度按鈕（`aria-pressed`、框架寬度、縮小比例、切換不重新載入）。
- `tests/webcode-capability.test.ts`：響應式設計島的登錄、每一堂課都用到 `widths` 與 `resize`。`tests/world-paths.test.ts`：已實作實驗室的活動（Flexbox Playground 等）在課程改用 `dom-explorer` 之後仍留在活動登錄表與本島。
- E2E（`e2e/webcode-lessons.spec.ts`）：在 RWD01 的課程頁按預覽寬度，確認框架裡的 `innerWidth` 與媒體查詢的結果、鍵盤操作、頁面不橫向捲動；每一堂 RWD 課的每個練習照樣在課程頁上做一遍（含多個寬度的檢查）。
- 測試用的父頁帶著站台會套到框架元素上的全域規則（`*{box-sizing:border-box}`，以及減少動態時把轉場縮成 0.01ms 的規則；測試的瀏覽器固定開啟減少動態）。這是 RWD-1 的 E2E 找到的：少了這些規則，空白父頁上的 `resize` 一切正常，真正的課程頁上寬度卻晚一個畫格才生效、寫對的答案不通過。加上之後，Vitest 就能重現（舊引擎 10 個測試失敗），修正後通過。
- 傳統捲軸：`tests/webcode-runner.test.ts` 的「scroll bars that take room」以畫出傳統捲軸的 Chromium（`CLASSIC_SCROLL_BARS`：不帶 `--hide-scrollbars`、關閉 overlay 捲軸）確認比檢查視窗高的頁面仍以完整寬度量測；`tests/curriculum-webcode.test.ts` 把每一堂 web-code 課在這個瀏覽器裡再跑一遍（修正前後既有 19 堂課都通過：沒有已發布的課受影響，這是預防）。
- 無法在預覽或檢查裡切換的東西（裝置像素比、`prefers-*`、觸控、沒有 viewport 設定時的手機行為）列在 [RESPONSIVE_DESIGN_ISLAND](../curriculum/RESPONSIVE_DESIGN_ISLAND.md)。

RWD-1 的結果（隔離副本，旗標關，JDK 在 PATH，併入 main `5e4f35f` 之後）：TypeScript 與 ESLint 通過；Vitest **134 檔、3828 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **483 passed／2 failed／297 skipped**，兩個失敗是 `e2e/candidate-integration.spec.ts` 的候選頁像素比對（D.3-5c、D.3-6d），為 main 既有的回歸（#36）。過程中 E2E 先後找到三個只在真正的課程頁出現的問題，都已修正並補上測試：減少動態規則讓 `resize` 晚一個畫格生效、預覽寬度少 2px（框線）、實驗頁漏列已發布的 RWD 課。

RWD-2 的結果（`rwd/2-batch-2`，疊在 RWD-1 上，隔離副本，旗標關）：TypeScript 與 ESLint 通過；Vitest **134 檔、3836 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **491 passed／2 failed／297 skipped**（兩個失敗同上，#36）。沒有新增引擎。

### RWD-3（2026-11-23，`rwd/3-capstone`）

- 引擎階段 W8：`tests/webcode-runner.test.ts` 的「images that depend on the viewport」在同一次檢查裡量 `<picture>` 的來源與 `sizes` 的顯示寬度（載入時，以及換到 1000、699、700px 之後），每種起始寬度重複三次；檢查框架在畫面外時這個測試會失敗（來源停在載入時的選擇）。有這類圖片的頁面每次檢查多等約 0.1–0.3 秒，其餘頁面不受影響。
- RWD10 的兩個圖片練習在裝置像素比 1、1.5、2、3 下結果相同（寫手以暫時的探針確認，未提交）。

RWD-3 的結果（隔離副本，旗標關）：TypeScript 與 ESLint 通過；Vitest **134 檔、3845 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **499 passed／2 failed／297 skipped**（兩個失敗同上，#36）。

### MOB-1（2026-11-23，`mob/1-batch-1`）

- 引擎階段 W9（`tests/webcode-runner.test.ts`）：「pointers and touch targets」以手指與滑鼠各做一次完整的拖曳（按下、瞄準別的元素移動仍由捕捉的元素收到、放開、被取消後還原）、未按下時呼叫捕捉的兩種結果、`box` 的至少與至多；「keys」確認按鍵事件的 `key` 與 `code`；「dialogs」確認 `close` 監聽器寫下的結果下一項檢查看得到、`method="dialog"` 的表單關閉對話框且不算送出（重複三次）。
- 檢查裡的指標事件是檢查程式送出的，不是瀏覽器的指標：這些測試驗證的是引擎送出什麼與模擬的捕捉規則，真實瀏覽器的捕捉、`touch-action` 與觸控行為由寫手以真的輸入（滑鼠、鍵盤、CDP 觸控）另外確認後才寫進課文，未提交。
- E2E（`e2e/webcode-lessons.spec.ts`）：MOB04 的指標練習在課程頁上實際執行；四堂課的每個練習照樣各做一遍；Mobile Navigation Simulator 的課程連結。

MOB-1 的結果（隔離副本，旗標關）：TypeScript 與 ESLint 通過；Vitest **134 檔、3860 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **511 passed／2 failed／297 skipped**（兩個失敗同上，#36）。

MOB-1 合併後（main `896db3d`）：對正式站執行課程 E2E（MOB01–MOB04 的每個練習、MOB04 的指標步驟、行動應用島與其他兩座網頁島的目錄，桌機＋手機）**18 passed**。

### MOB-2（2026-11-23，`mob/2-batch-2`）

- 沒有新的引擎階段；兩處小的擴充：練習可以指定預覽高度（`height`，MOB06 的安全區域與方向需要較高的預覽），`wait` 推進時鐘之後再等一個真的畫格（`tests/webcode-runner.test.ts`），頁面交給 `requestAnimationFrame` 的工作會在下一項檢查之前完成。
- `tests/highlight.test.ts`：main 在 `1b0705c` 的 CI 有一次失敗，是「C++ 程式逐行拼回原文」這一個測試在共用 runner 上超過 5 秒（本機約 1.8 秒，PR 自己的 CI 與之後的執行都通過）。程式的數量隨課程增加，單一測試的時限不會：改成每 150 支程式一個測試（同樣的程式與斷言，另有一個測試確認每支程式剛好被檢查一次），高亮器的載入移到測試之前。最大的一組在本機約 0.9 秒；沒有調高任何時限。

MOB-2 的結果（隔離副本，旗標關）：TypeScript 與 ESLint 通過；Vitest **134 檔、3869 passed／9 skipped**（highlight 分組之前的完整一輪；分組後該檔 27 個測試單獨重跑通過）；Production build 通過；E2E 桌機＋手機 **519 passed／2 failed／297 skipped**（兩個失敗同上，#36）；洩漏掃描（`src`、`docs`、`tests`、`e2e`）clean。

併入 main `e5da508`（DKR-1 之後）再跑完整一輪：TypeScript 與 ESLint 通過；Vitest **137 檔、3991 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **521 passed／2 failed／297 skipped**（兩個失敗同上，#36）；洩漏掃描 clean。

MOB-2 以 #84 合併（main `cc11e38`）：對正式站執行課程 E2E（MOB05–MOB08 的每個練習與三座網頁島的目錄，桌機＋手機）**16 passed**。

### MOB-3（2026-11-23，`mob/3-capstone`）

- 引擎階段 W10（`tests/webcode-runner.test.ts` 的「a pretend service worker (MOB-3: W10)」，都在 Chromium 執行）：第一次造訪安裝並啟用、斷線後由快取回答；回訪從一開始就受控制，新版本等待到頁面通知才接手並清掉舊快取；沒有 worker、安裝失敗與註冊不到檔案的情形；以及「what a browser enforces holds here too」：回應的本文只能讀一次（沒有 `clone()` 就存進快取再交給頁面，頁面的 `fetch` 失敗）、快取只收 GET、`fetch(event.request)` 保留方法與本文、`respondWith` 只能在監聽器自己的那一輪呼叫一次、只有啟用中的 worker 能 `clients.claim()`、沒有網路時註冊不了新的 `sw.js`、文字相同不算新版本、`sw.js` 裡沒有 `window`／`document`／頁面的儲存空間。這些規則是 MOB09 的寫手以課程頁面實測替身與規格的差異之後逐項補上的。
- 預覽面板（`tests/webcode-lesson-dom.test.tsx`，jsdom）：Service Worker 的狀態與快取內容、切斷網路是送給框架的訊息、重新執行帶著上一次的 worker 與快取（改過 `sw.js` 就是新版本；新版本還在等待時重新執行，舊版本仍然是啟用的那個）、回到一開始的狀態（沒有安排造訪的頁面是第一次造訪，有安排的回到課程安排的狀態）。
- E2E（`e2e/webcode-lessons.spec.ts`）：MOB09 的第一個範例在真實的課程頁上走一遍（第一次造訪不受控制 → 重新執行後受控制 → 切斷網路後由快取回答 → 移除後回到第一次造訪）；五堂課的每個練習照樣各做一遍（起始內容不通過、填入參考解答後通過）。
- 替身不做的事（不攔截頁面本身與圖片／樣式表／指令稿的載入、事件之間不會被停止、沒有 `self.registration`／`clients.matchAll`／`importScripts`）寫在 [WEB0_WEB_CODE_CAPABILITY](../curriculum/WEB0_WEB_CODE_CAPABILITY.md) 的已知限制與 [MOBILE_APPS_ISLAND](../curriculum/MOBILE_APPS_ISLAND.md)。

MOB-3 的結果（隔離副本，旗標關）：TypeScript 與 ESLint 通過（0 個錯誤；2 個既有檔案的未使用變數警告）；Vitest **137 檔、4007 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **533 passed／2 failed／297 skipped**（兩個失敗同上，#36）；洩漏掃描（`src`、`docs`、`tests`、`e2e`）clean。

併入 main `7d63b60`（DKR-2，#85）之後重跑（隔離副本，旗標關）：TypeScript 通過；ESLint 0 個錯誤（4 個既有警告）；Vitest **138 檔、4056 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **532 passed／3 failed／297 skipped**：兩個是 #36，第三個是負載敏感的 D.3-5b（手機），單獨重跑通過；洩漏掃描（四個資料夾與 `origin/main..mob/3-capstone` 的歷史）clean。

### 名牌旁邊的陸地可以點了（2026-12-14，`fix/label-dead-strip`，從 main `fae2da18` 開始，+0）

地圖上每座島的名牌旁邊有一塊陸地沒有反應，原因與範圍見 [KNOWN_ISSUES](KNOWN_ISSUES.md)（2026-12-14）。名牌的外觀、位置、相機與模型都沒有改。

- **兩個原因，都在共用的地圖場景修正**，各頁不另外處理：
  - 名牌外層的透明方框留在海岸，擋住滑鼠與觸控（桌機、手機）。現在方框不接收（`hex-world-scene.tsx`），名牌自己接收（`.hexLabel`，`islands.module.css`）。
  - 名牌分辨「點」與「拖曳」時，量的是點擊事件的位置（手機）。手機瀏覽器會把名牌旁邊的點擊移到名牌上，所以短按被當成拖曳，不選取；手指拖 12 px 時，瀏覽器又把它當成短按，地圖轉動的同時誤選了那座島。現在量手指或滑鼠放開的位置，門檻仍是 6 px。
- **新的測試** `e2e/map-labels.spec.ts`：
  - 六張地圖（桌機）：滑鼠移到每個名牌旁邊原本被擋住的位置，要點亮自己的島，而且只有那一座，游標要變成可點擊。`/world/sys` 的「網路與伺服器島」例外，那個位置是海，要保持不亮。
  - 首頁（桌機、手機）：點五個名牌與名牌旁邊的陸地，都選取那座島，不會選到別座。每座島一個測試。
  - 首頁（桌機、手機）：從名牌橫向拖 8、12、40 px 都只轉動地圖，不選取；之後點名牌仍會選取。每個距離一個測試。
  - 首頁（桌機、手機）：名牌的中央與四邊仍由名牌接收；Tab 依序聚焦五個名牌並顯示外框；Enter 能選取。
  - 首頁（手機）：按在名牌旁邊 6 px 會選取。雙指縮放，其中一指在名牌上或旁邊的陸地上，三種放開順序都不會選取。
- **修正前的版本，桌機與手機各因為對應的原因失敗**（在暫存副本把原因一個一個放回去）：

| 版本 | 桌機 | 手機 |
|---|---|---|
| 兩個原因都在（修正前） | 六張地圖的滑鼠、點旁邊的陸地（五座島） | 點旁邊的陸地（五座島）、拖 12 px、按在旁邊 6 px |
| 只有透明方框 | 同上 | 點旁邊的陸地（演算法島、資料庫應用島） |
| 只有原本的拖曳判斷 | 全部通過 | 點旁邊的陸地（另外三座島）、拖 12 px、按在旁邊 6 px |

- **測試也抓得到新的錯誤**：名牌不接收滑鼠（點、拖、Tab 與雙指縮放的測試）、拿掉拖曳的判斷（桌機、手機的拖曳）、手指一放開就選取（雙指縮放）。雙指縮放的測試在修正前的版本也通過，用來防止以後出錯。
- **桌機行為不變**：拖曳的判斷換回原本的寫法，桌機的測試結果相同。
- **外觀不變**：10 個頁面的靜止、滑鼠移上、鍵盤聚焦、選取後，修正前後各截圖 65 張。桌機逐位元組相同；手機的差異只在文字邊緣，和修正前的版本自己截兩次的差異相同（每個顏色最多差 33／255）。
- **本機驗證**（隔離副本，程式與併入 main `fae2da18` 之後相同，開 `LOGIC_ISLAND_REGIONAL_WORLD`）：
  - TypeScript 通過，ESLint 檢查改動的檔案 0 錯誤。Vitest 281 檔、8,000 通過、0 失敗、733 略過。這次沒有設定 JDK，所以需要 Java 的測試也略過了，由 GitHub 檢查。
  - 3D 地圖的 15 個 E2E 檔案，桌機與手機，軟體繪圖，同時有其他工作在跑：326 通過、1 失敗、183 略過。失敗的是手機的 `regional-world:186`（`/world/cs?stress=glb`），它連續開四次地圖，第一次之後等頁面載入時用完 30 秒。單獨重跑，修正前與修正後都是 6／6 通過（16–29 秒）。這個測試在 GitHub 上略過。
  - 併入 main `97794a28`（#224、#226、#227）並拆開測試之後，旗標關：TypeScript 通過，ESLint 檢查改動的檔案 0 錯誤；`map-labels`、`home-databases`、`navigation`、`hex-camera` 在桌機與手機共 107 通過、27 略過、0 失敗。
  - Mac 的顯示卡紀錄見 PR。
- **GitHub 的時間**（run 49279001045，`b9d679d7`，完整 E2E 1,319 通過、0 失敗、321 略過）：
  - 桌機有兩個新測試太接近 30 秒的上限：點五座島 26.2 秒（87%）、拖三種距離 22.9 秒（76%）。其他新測試是 2.3–9.0 秒（30% 以下）。
  - 原因是一個測試裡重畫太多次。之後拆成每座島、每個距離各一個，步驟一個都沒有少，上限不變，沒有 retry 或 skip。
  - 在這台 Mac 的慢核心上（比 GitHub 慢約 2 倍）：拆開之前點五座島的測試逾時，拖曳的 30.1 秒；拆開之後最久的一個 18.4 秒。拆開之後在 GitHub 的時間見 PR。
- **沒有涵蓋**：GitHub 的建置沒有開啟區域地圖，所以三張 `/world/*` 只在本機檢查。手機是 Chromium 模擬，不是真機，WebKit 也沒有測。P9 原型頁使用同一個場景，但沒有另外量。

### issue #36：首頁的滑鼠 hover 測試不再掃整張地圖（2026-12-14，`fix/home-hover`，+0）

只改 `e2e/home-databases.spec.ts` 的一個測試，網站程式沒有改，所以不需要 Mac 的顯示卡紀錄。

- **原因**：原本在整個畫面掃 264 個點，每點等一格畫面。GitHub runner 沒有顯示卡，10 次執行用了 17.2–28.3 秒，上限是 30 秒。
- **做法**：
  - 從五個名牌的位置算出地圖在畫面上的位置，再把真正的滑鼠移到島上。
  - 四周都是陸地的 38 格，每一格都要點亮自己那座島的名牌，而且只有那一個，游標要變成可點擊。
  - 每座島之後移到離陸地三格的海面（共 12 點），名牌要熄滅，游標要恢復。
  - 只有點亮的名牌改變時地圖才重畫，所以一座島的格子連續走完，重畫約 10 次。
  - 上限仍是 30 秒，沒有新增 retry 或 skip。
- **比原本嚴格**：在暫存副本植入錯誤，新舊測試各跑一次。

| 植入的錯誤 | 原本 | 現在 |
|---|---|---|
| 資料庫應用島沒有反應 | 失敗 | 失敗 |
| 兩座島點亮對方的名牌 | 通過 | 失敗 |
| 離開後名牌不熄滅 | 通過 | 失敗 |
| 游標不變成可點擊 | 通過 | 失敗 |
| 島上有一格沒有反應 | 通過 | 失敗 |
| hover 區域偏移約 90 px（六個方向） | 通過 | 失敗 |

- **測不到的**：
  - 較小的偏移。往右偏 40 px 仍然通過；依島的輪廓計算，偏移 83 px 以上在任何方向都會失敗，原本的測試約要 390 px。
  - 海岸邊的格子有沒有反應。原本的測試也沒有檢查這件事：只要每座島有一個點亮過就通過。名牌旁邊確實有沒反應的陸地，由 `fix/label-dead-strip` 修正，並由 `e2e/map-labels.spec.ts` 檢查。
- **本機驗證**（隔離副本，軟體繪圖）：這個測試由 13.8 秒降為 4.3–5.0 秒，連續 8 次通過；整個檔案在桌機與手機共 13 通過、1 略過；TypeScript 與 ESLint 通過。
- **GitHub**（run 49257883954，`ff5ccd84`）：桌機 5.4 秒，是上限的 18%；完整 E2E 1,273 通過、0 失敗、309 略過。同一天 main 的舊測試用了 23.0 秒（run 49259248937）。
- **一併更新過期的檢查**（`e2e/navigation.spec.ts`）：#220 之後機器學習島 25 堂全部開放，群島總覽的卡片寫「已開放」，測試仍預期「部分開放」，main 的完整 E2E 因此失敗（桌機、手機各 1 個）。現在檢查「已開放」而且沒有「部分開放」。搜尋其他測試，沒有找到因機器學習島完成而過期的檢查。併入 main `69d909b5` 之後，`navigation`、`curriculum`、`ml-lessons`、`home-databases` 在桌機與手機共 306 通過、4 略過、0 失敗。

### FIX-CHECK-TURNS：檢查獨佔課程頁，逾時是「沒有檢查完」，學習者往下走時檢查就結束（2026-12-12～14，`fix/check-turns`，從 `fix/load-gates` `3306e088` 開始，+0）

- **起因**：#210 合併後，main 的 E2E 裡 FE15 的「檢查」（`preview-focus.spec.ts`，CPU 降速 6 倍）沒有得到「全部通過。」，答案是正確的。
- **根因：測試自己的等待方式。** 逾時的是第一輪（學習者自己的頁面），時間花在等 CPU，不是載入文件、React 或測試本身。
  - 測試用 `expect(…).toBeVisible()` 等結果。Playwright 1.64.1 的 `expect` 在條件成立之前，每看一次就替整頁做一份無障礙快照（`coreBundle.js` 的 `_expectInternal` → `ariaSnapshotForExpectFailure`），用的是檢查也需要的那條執行緒。`waitFor` 不會這樣做。
  - 本機逐項對照（手機尺寸，8 種寫法各 2 次）：只有換成 `waitFor` 有差別，第一輪 1.2–1.9 秒 → 約 0.35 秒，按下到結果 5.3–6.8 秒 → 3.2–4.1 秒。每一格畫面查焦點的迴圈、主控台監聽、`trackNavigation`、按下之前先等頁面閒下來，都沒有影響。
  - GitHub 上同一個 job、前後幾十秒內：

    | 程式 | 用 `waitFor` 的診斷 | 診斷的第一輪最長 | 用 `expect` 的原測試 |
    |---|---|---|---|
    | 這個分支（`0ee86348`，run 48972989516） | 36／36 通過 | 2.2 秒 | 7／16 通過 |
    | 修正前（`3306e088`，run 48972992315） | 36／36 通過 | 4.1 秒 | 5／16 通過 |

  - 測試改用 `waitFor`。降速 6 倍、等待的上限與「必須是『全部通過。』」都沒有改，沒有 retry 或 skip。改過的測試在 GitHub 上，每種裝置 16 次，按下到「全部通過。」（6 輪合計，每輪上限 6 秒）：

    | 程式 | 桌機 | 手機 |
    |---|---|---|
    | 這個分支（`a3e012a2`，run 49236284113） | 16／16，5.3–8.3 秒，中位數 6.0 | 16／16，8.0–11.3 秒，中位數 10.0 |
    | 修正前（`3306e088`，run 49236287662） | 16／16，5.7–11.3 秒，中位數 10.4 | 16／16，9.4–12.6 秒，中位數 11.5 |

    修正前的程式也全部通過，所以這項 E2E 失敗的原因是等待方式，不是下面的產品錯誤。
  - **寫測試的規則**：在降速或很長的頁面上等一件有時限的工作時，用 `waitFor` 等，再用 `expect` 判斷。
- **查的時候找到的產品錯誤**（和測試的等待方式無關，學習者在慢的裝置上會遇到）：
  - **逾時被當成答錯，也被當成抓到錯誤。** 課程自己的測試在框架裡有 2 秒（每個）與 4 秒（全部）的真實時間上限，用完時一律回報「失敗」。本機降速 18 倍時，正確的答案得到「還沒通過：1 項未通過」；另外的幾次直接讀到框架回報 `still running after 2000 ms of real time`。要求「測試要抓到錯誤」的項目則把它算成抓到。GitHub 手機有一次寫「還沒通過：2 項未通過」，很可能是同一個原因；那一次沒有直接讀到框架的回報，不當作已證實。現在這樣的測試標成 `late`，取決於它的檢查是「沒有檢查完」。
  - **「等不到任何事」會誤判忙碌的頁面。** 原本是 0.5 秒真實時間沒有動靜就算，執行緒正忙時只看過一、兩次也會算。現在是每隔 10 ms 看一次，連續 50 次都沒有動靜才算。另外，用 `MessageChannel` 把工作切成小段的程式不在測試的時鐘上，每段 1–5 ms、做 1–1.5 秒時仍會被誤判（coordinator 要求驗證時量到）；現在兩次之間有訊息送出就算有動靜。
  - **檢查時其他預覽仍在載入**，佔掉檢查的時間（用 `waitFor` 量的，見下表）。現在檢查獨佔頁面，規則見 [WEB0](../curriculum/WEB0_WEB_CODE_CAPABILITY.md) §3。
  - **同一瞬間的兩次按下會檢查兩次**；學習者改了答案、按「重設」或離開之後，舊的檢查仍會跑完。現在只檢查一次，而且立刻停下。
  - 6 秒、1.5 秒、2 秒、4 秒四個上限都沒有調高。
- **先寫測試**，實作前失敗：
  - `tests/webcode-turns.test.ts`：誰等誰；檢查結束、失敗、卡住、取消或學習者離開之後，等待中的預覽都會開始；取消之後不再開始其他版本，也沒有結果。
  - `tests/webcode-lesson-dom.test.tsx`、`webcode-controls-dom.test.tsx`：同時兩次按下只檢查一次；檢查途中改答案再按，舊結果比新結果早到與晚到兩種順序都不會顯示；重設、離開、逾時之後的樣子；焦點與輸入不變。
  - `tests/webcode-lesson.test.ts`、`webcode-runner.test.ts`（真的 Chromium）：用完時間的測試不算失敗也不算抓到；0.9 秒才回答的頁面不會被當成等不到。等待與工作要分得開：切成 1 ms 小段、做了 1.5 秒的工作會通過；瀏覽器在背後讀資料 0.3 秒會通過；真的等不到的約半秒後停止，是失敗，不是「沒有跑完」；做不完的用完 2 秒後停止，是「沒有跑完」；四種情況之後的測試都照常執行。把次數改成 5、拿掉這個停止條件、或拿掉「沒有跑完」的標記，測試都會失敗。
- **瀏覽器**：`e2e/check-turns.spec.ts`（9 項）與 `preview-focus.spec.ts`（7 項），桌機與手機 Chromium、桌機與手機 WebKit、桌機 Firefox：77 passed、3 skipped（CPU 降速只有 Chromium 有）、0 failed。`webcode-lessons.spec.ts` 桌機與手機 Chromium 268／268。
  - 檢查通過、未通過、逾時三種結果（都連按兩次），被停下的預覽都重新載入到完成，檢查期間捲動位置與按鈕位置不變，主控台沒有錯誤。
  - 已經載入完的預覽不動：學習者在裡面打的字還在，是同一個框架。
  - 檢查途中改答案再按、按「重設」、離開這一課：檢查的框架立刻移除；等過原本的 6 秒之後，畫面上仍是新的結果。
- **預覽沒有變慢**（修正前的建置與最後版本輪流量，9 堂課 × 12 對 × 2 種速度，432 次；最後一個預覽載入完成的時間，不含本來就排隊的 FE12）：正常速度中位數 +0.1%，降速 6 倍 −0.2%，96 對裡新版較慢的是 49 對與 45 對。FE12（預覽會跑測試）成對差的中位數是 −1 ms 與 −4 ms。
- **初始 JS**（gzip）：課程頁 938,443 → 939,688 B（+1,245 B，約 0.13%），CSS +21 B；其他頁的 JS 不變。
- **慢的裝置**（FE15，載入中就按「檢查」，本機，用 `waitFor` 等，修正前與 `efac47d1` 輪流，各 5 次；每輪上限 6 秒）：

  | CPU 降速 | 修正前：通過、最長的一輪 | 修正後 |
  |---|---|---|
  | 6 倍 | 5／5，0.74–0.83 秒 | 5／5，0.25–0.31 秒 |
  | 20 倍 | 5／5，2.7–4.7 秒 | 5／5，1.3–1.5 秒 |
  | 30 倍 | **3／5**，4.9–6.5 秒 | 5／5，2.0–2.8 秒 |

- **看過畫面**：暫停的說明在 1440 px 亮色、375 px 暗色、320 px 亮色（預覽高 230 px）都完整可讀，沒有水平捲動；「沒有檢查完」與「沒有跑完」的文字在同樣三種寬度讀得到。
- **全套檢查**：併入 main `2b4940c0`（#214 之後，398 堂）：`tsc` 0；ESLint 0 errors、12 warnings（和之前相同）；Vitest 8,381 passed、0 failed、271 skipped（多數是 `python-science`：本機沒有 numpy，由 CI 跑）。其中 `deploy-workflow.test.ts` 的 7 項是補上隔離副本缺的 `wrangler.jsonc` 之後單獨跑的。瀏覽器與速度的量測是在併入 main 之前的最後版本上做的；併入之後由 GitHub 的完整 e2e 檢查。
- **GitHub 的完整 e2e**（`workflow_dispatch`，`a3e012a2`，run 49236291545）：1,251 passed、303 skipped、4 failed。`preview-focus.spec.ts` 的 FE15 桌機（5.8 秒）與手機（7.4 秒）都通過。失敗的 4 項是地圖鏡頭的測試（`candidate-integration.spec.ts` 125、179、209 與 `hex-camera.spec.ts` 313），main 上也失敗（前 3 項在 main `98f9041c` 的同一天 run 49228713798；`hex-camera` 313 那一次通過，main `1ab7df2d` 的 run 48972430708 失敗），由 `fix/map-e2e`（#217）處理；#217 自己的完整 e2e（run 49235236404）唯一的失敗就是 FE15 手機。
  - 最後版本 `ad1d9ac9`（run 49244895528）：1,267 passed、303 skipped、4 failed。FE15 桌機 8.3 秒、手機 8.1 秒通過；失敗的是同樣 4 項地圖測試，這個提交的基準在 #217 之前。
- **main 的完整 E2E**（2026-12-14，`afc47a72`，run 49253604710）：8 片都成功，1,291 passed、0 failed、309 skipped。`preview-focus.spec.ts`（含 CPU 降速 6 倍的 FE15）與 `check-turns.spec.ts` 在桌機與手機都通過。
- **正式站驗收**（2026-12-14，`https://logic-island.vince115.workers.dev`，測試前後的 `version.json` 都是 `afc47a72`；Chromium 桌機 1440 px 與模擬手機）：
  - FE15 各 10／10：通過、未通過、頁面 6 秒不回應、測試跑太久、等不會發生的事，五種都連按兩次，只檢查一次；檢查途中改答案、重設（正常速度與 CPU 降速 6 倍）、離開再回來。兩種逾時都是「沒有檢查完」，不算答錯也不算通過；過期的結果不覆寫；輸入、焦點與預覽都恢復；主控台沒有新錯誤。降速 6 倍、途中改答案之後再檢查，桌機 1.9 秒、手機 2.5 秒完成。
  - 共用同一檢查流程的課（FE12、FE15、WEB13、UI12、IXD05、RWD05）各 8／8。
  - 第一次在桌機執行有 2 項失敗，是驗收測試寫錯：結果列的選取範圍太寬，連說明清單也選到；把「等不會發生的事」當成逾時，這種測試依設計是「未通過」。改正測試後兩種裝置整份重跑，產品沒有改。
  - 沒有測：真機；攔截載入的測試（`exercise-hydration.spec.ts`）不適用遠端網站，只在上面的 main E2E 通過。
- 沒有涵蓋：真機、安裝版的 Safari 與 Firefox、螢幕閱讀器、本機的完整 E2E。CPU 降速只有 Chromium 有。裝置慢到第一輪超過 6 秒時，正確的答案仍然檢查不完，畫面會說明原因。

### issue #36：3D 地圖的 E2E 在軟體繪圖上也測得準，兩層檢查（2026-12-12～14，`fix/map-e2e`，+0）

改兩個 E2E 測試檔、新增 `tests/auto-orbit.test.ts` 與 `perf/orbit.perf.ts`。網站程式只動 `hex-camera.tsx` 的一行：把每格轉的角度抽成 `orbitStep`，行為不變（新舊算式比對 3,000,015 個時間值，逐位元相同）。

- **原因**：
  - GitHub runner 沒有顯示卡，3D 地圖每秒約 7–9 格。每次滑鼠移動都要等好幾格，長測試因此用完 30／60 秒。main `1ab7df2d` 上的 `hex-camera:425` 逾時也是這個原因。
  - 自動旋轉每格最多轉 50 毫秒的量，所以每秒低於 20 格就達不到 6°/秒；runner 上的轉速與每秒格數檢查因此失敗。
  - `mapShot` 沒有藏到候選頁的控制列（它在 `[data-environment]` 後面，不在裡面），按鈕圓角的 29–38 個像素混進 3D 畫面的比對。
  - `click()` 會先等元素靜止，旋轉中的名牌永遠不會靜止，所以地圖畫得快的機器反而超時。
  - 地圖沒有變慢：軟體繪圖每格的 CPU 時間在 #32 之前是 211 毫秒，main 是 210 毫秒。
- **修正**：
  - 截圖時把控制列也藏起來，仍然要求逐像素相同。旋轉中的名牌改成在當下位置做真正的滑鼠點擊（手機是觸控）。
  - 每次拖曳由 15 步減為 5 步，距離不變。候選頁三個長測試拆成九個，實驗室頁六個拆成十三個；每個測試的上限不變，沒有新增 retry。滑鼠與觸控的測試拆開後，和原本一樣只在桌機或手機跑。
  - 「回到載入時的視角」改成等到真的回到原位，再確認停在那裡。原本的 `still` 在慢機器上可能在第一格畫出來之前就判定靜止。
  - 新增一項：從名牌短距離拖曳（12 px，放開時仍在名牌上）也不聚焦。原本的測試測不到這種錯誤。
  - 轉速與每秒格數改成兩層檢查（使用者批准），規則與跑法見本文件「3D 地圖的兩層檢查」。CI 由測試自己記錄每一格的時間與角度：短於 45 毫秒的格要求每秒 5.7–6.3°，更長的格要求每格約 0.3°。
- **沒有少測**：候選頁原有 120 個 expect、實驗室頁原有 112 個，去向都列在 PR。在暫存副本植入 16 種錯誤（拖曳不轉、返回全景差 0.03°、隱藏分頁不停止、沒等降落就開始轉等），每一種都至少讓一個測試失敗。
- **抓得到轉速錯誤**：原本的檢查（3–9°/秒）放過轉慢 30% 與轉快 40%。現在固定時間的測試、CI 的瀏覽器測試與 Mac 的測試，三者各自都會失敗；拿掉 50 毫秒上限由前兩者抓到，每秒 44 格由 Mac 的測試抓到。
- **本機驗證**（隔離副本 `937837e1`，併入 main 之前，JDK 在 PATH）：
  - TypeScript 通過；ESLint 0 錯誤、12 個既有警告；Vitest 265 檔、7,832 通過、0 失敗、254 略過；433 頁的 initial JS 全部相同。
  - 完整 E2E（桌機＋手機，開 `LOGIC_ISLAND_REGIONAL_WORLD`）：**1,275 通過、239 略過、0 失敗**。
  - `hex-camera.spec.ts` 整個檔案在顯示卡（Metal）與慢核心的軟體繪圖上各跑一次：都是 38 通過、0 失敗、12 略過。
- **GitHub runner**（`workflow_dispatch`，run 49235236404，`937837e1`）：1,204 通過、1 失敗、309 略過。3D 地圖的測試全部通過。失敗的是手機的 `preview-focus:76`（FE15），屬於 UX 線。

  | 測試（桌機） | 修正前，main 最近 5 次 | 修正後最久的一個 | 佔上限 |
  |---|---|---|---|
  | 候選頁的滑鼠拖曳、名牌拖曳、滾輪（原 `:125`） | 5 次都超過 60 秒 | 26.9 秒 | 45% |
  | 候選頁的旋轉後聚焦、返回全景（原 `:179`） | 5 次都超過 30 秒 | 18.1 秒 | 60% |
  | 候選頁的自動旋轉停止條件（原 `:209`） | 5 次都超過 30 秒 | 20.0 秒 | 67% |
  | 實驗室頁的旋轉與鏡頭飛行（原 `hex-camera:425`） | 23.7–30.6 秒，1 次逾時 | 14.5 秒 | 48% |
  | 實驗室頁的縮放與俯仰（原 `hex-camera:135`） | 18.2–29.0 秒 | 17.9 秒 | 60% |

- **沒有涵蓋**：真機與 WebKit、Firefox 的 3D 地圖。Mac 的測試只量 37 格的實驗室頁，因為只有這一頁能讀出相機角度。M1 等較舊的 Mac 沒有量過。

### MIS-5 的合併與 Production 驗證，CS 區 160 堂驗收（#212，2026-12-12，main `2ac1bc60`）

部署完成之後，2026-12-12 16:12–16:27 對正式網站（只讀取）檢查，全部通過、0 失敗。同一天 16:49 起 Vercel 停用了整個網站（402），所以這份結果只說明當時的狀態。

- **MIS20、SA05、SA15、SA16、UX06、DSY08**：六種設定（Chromium 桌機 1280 px、模擬的 iPhone 13、320 px；WebKit 桌機、模擬的 iPhone 13；Firefox 桌機）各 111 項通過，另有網站層級 9 項。
- **分類題的顯示順序**：148 個分類題在伺服器送出的 HTML 裡，順序都和預期相同。
- **CS 全區 160 堂**：Chromium 桌機與手機各 960 項通過；WebKit 手機與 Firefox 桌機抽樣 32 堂，各 192 項通過；網站層級 11 項。每堂檢查頁面狀態、標題、水平捲動、console 與頁面錯誤、失敗的請求，以及練習與測驗都能載入並使用。
- **沒有涵蓋**：
  - 沒有在正式網站上逐題作答 348 個練習；答案由 Vitest 與 E2E 檢查。
  - 真機、正式版 Safari、螢幕閱讀器都沒有測；WebKit 與 Firefox 沒有測完 160 堂。
  - 內容沒有領域專家審閱；MIS16 待專業人士審閱。

### FIX-LOAD-GATES：範例、探索器與「我已讀完本課內容」在水合之前停用（2026-12-12，`fix/load-gates`，從 main `fb9ee48a` 開始，+0）

- **範圍**：共用元件層（`hydration-gate.tsx` 的 `LoadingGate` 與 `PageLoadingNote`，18 個範例與探索器元件檔，`progress.tsx`）。沒有改任何課程內容，課數 395 不變；沒有改 `ml-parts.tsx`。限制見 [KNOWN_ISSUES](KNOWN_ISSUES.md)「水合之前的操作會遺失」。
- **分類**（修正前，395 堂課的伺服器 HTML，水合之前可以操作的 14,339 個控制項；扣住程式、操作、放行之後量測，桌機與手機）：
  - A 必修 2,803：輸入欄位 1,662（994 個打的內容遺失、645 個畫面與計算不一致、23 個當時沒有驗到）、旁邊的按鈕 746、「我已讀完本課內容」395。
  - B 無害 3,994：語言分頁、複製、預覽寬度、步驟按鈕等。39 頁、桌機與手機各一次，早按之後的頁面和沒有按的相同（78／78）。
  - C 純導覽 7,542：側欄、選單、主題。D（ML 探索器）0：ML 線已經停用。
- **規則測試** `tests/load-gates.test.tsx`（每堂課一項，取自課程登錄表；併入 MIS20 之後 396 項）：每一堂課的伺服器 HTML，輸入欄位全部停用，沒有例外；沒有停用的按鈕必須屬於清單上的 7 種，每種寫出理由；給朗讀工具的說明剛好一則。修正前 395／395 失敗。`tests/loading-gate-dom.test.tsx`（3 項）：水合後是同一批節點、沒有錯誤、焦點不動；練習裡不會多包一層。
- **E2E** `e2e/load-gates.spec.ts`（26 項，扣住網站的所有程式再放行）：「畫面與計算不一致」的 8 種控制項（選單、選項按鈕、核取方塊、數字、滑桿、文字、顏色、多行文字）各一項，加上編輯器與「我已讀完本課內容」；這 10 項在修正前的建置全部失敗。另有 15 堂課量控制項可以用的前後，文字、圖表與控制項的位置、大小都不變，說明只有一則且不佔位；1 項看住樣式表的先後。
- **每一個受影響的欄位都直接操作過**（165 頁，桌機與手機 Chromium）：扣住程式時 1,690 個全部停用、都拿不到焦點；放行之後 1,690 個都可以用，而且畫面的值就是 React 計算用的值。之前沒有驗到的 23 個也在內。比修正前數到的 1,662 多 28 個，是原本就依自己的規則停用的欄位（例如同步模式的延遲滑桿），一起驗了。
  - WebKit（桌機、手機）與 Firefox（桌機）：涵蓋每一種欄位的 17 頁、各 232 個欄位，結果相同；`load-gates.spec.ts` 26 項在三個引擎都通過。
- **版面不變**：165 頁有欄位的課加上抽樣 20 頁，修正前後的兩個建置逐一比對 1,065,452 個元素的位置、大小與是否可以操作，桌機與手機全部相同。第一次比對時有 89 頁不同，原因是樣式表的先後（見 KNOWN_ISSUES），修正後重新比對才相同。全站 11 個樣式檔除了兩條新規則以外，內容逐條相同。
- **初始 JS**（gzip）：課程頁 938,042 → 938,419 B（+377 B，約 0.04%，檔案數不變）；首頁 +509 B；目錄頁 +535 B。HTML 每頁約 +0.2～0.4 KB。
- **完整檢查**（併入 main `2ac1bc60`，396 堂）：`tsc` 0；ESLint 0 errors、12 warnings（和之前相同）；Vitest 266 個檔案 8,214 passed、0 failed、254 skipped（多數是 `python-science`：本機沒有 numpy，由 CI 跑）；build 428 頁；相關的 E2E 16 份，桌機與手機 967 passed、0 failed、3 skipped；洩題掃描 clean。
  - 併入前的一次 Vitest 有 2 項失敗：`network-capability`、`ux-capability` 的 KUB12「validated on its own first」5.3 與 5.5 秒，超過 5 秒上限。當時同一台機器另有瀏覽器測試。和這個 PR 沒有關係（KUB12 的驗證本來就接近上限，FIX-FOCUS 一節也記過），但在忙碌的機器上仍可能再發生。
- **程式晚 1.5 秒才到的 E2E**：本站的每個程式檔都延遲 1.5 秒，桌機 445 項：425 passed、20 failed。失敗的是 SQL、TypeScript 編譯與 375 px 預覽的測試，它們在頁面可以用之後還要再載入程式，超過測試的等待時間。同一組測試對修正前的建置、同樣的延遲，失敗的是同樣的 20 項，所以和這個 PR 無關。三個先取得焦點再按鍵的測試改用 `focusReady`（等控制項可以用）。
- 沒有涵蓋：真機、安裝版的 Safari 與 Firefox、螢幕閱讀器實測（只檢查說明在頁面上的次數與位置）、本機的完整 E2E。
- **同步 main `a9793847`**（2026-12-14，#215 之後，398 堂）：一般 merge，沒有衝突。新加的 ML22、ML23 不用改就符合規則（`tests/load-gates.test.tsx` 逐課檢查整個登錄表）；`load-gates`、`explorer-hydration`、`exercise-hydration`、`phone-controls` 的 E2E 桌機與手機 Chromium 128／128 通過。
- **合併與正式站**：#214，main `2b4940c0`（2026-12-14）。正式站 `/version.json` 為 `2b4940c0` 時，對正式站跑 `e2e/load-gates.spec.ts`（每一種控制項一課，加上 15 堂課的版面），桌機與手機 Chromium 52／52 通過，主控台沒有錯誤。沒有做全站掃描。

### FIX-FOCUS 的合併與 Production 驗證（#210，2026-12-12，main `fb9ee48a`）

對正式網站（只讀取）檢查，coordinator 記錄為通過：
- 焦點：FE12 連續打 80 個字、用鍵盤作答觀念測驗、Tab／Shift+Tab、閱讀位置（FE12、FE15、MOB09、IXD14 各 8 秒，移動 0 px），以及另外 19 堂有預覽的課。Chromium 與 WebKit（桌機與模擬手機）126 passed、0 failed、2 skipped；Firefox 桌機 31 passed、0 failed、1 skipped（略過的需要只有 Chromium 有的 CPU 降速）。
- `webcode-lessons`、`exercise-hydration`、`reduced-motion`、`explorer-hydration`（Chromium，桌機與手機）：280 passed、0 failed。
- 主控台只有 IXD04 已知的一則訊息。
- 沒有涵蓋：真機、安裝版的 Safari 與 Firefox、螢幕閱讀器、手機寬度的 Firefox、全站的主控台掃描。

### MIS-5：MIS20 綜合專題，分類題的顯示順序（批次 108，2026-12-12）

- **範圍**：發布 MIS20（395 → 396，管理資訊系統島 20／20），並在共用層修正分類題與卡片清單的顯示順序（`src/lib/case/display-order.ts`，MIS0 §22.1）。沒有新的引擎階段、能力、活動或套件。
- **顯示順序，先寫測試**：`tests/case-display-order.test.tsx`（90 項）。順序的測試在實作前失敗；使用中不重排、重設、評分與 47 題逐題檢查的測試，是之後依使用者的條件補上的。之後故意改壞九處（頁面用原本的順序、練習板用原本的順序、執行時亂數、只抓完全分組、不管週期、不管兩類輪流、不管選項順序、移動用不到的卡片、練習板另外排），每一處都讓測試失敗。第十處（拿掉「沒有透露就提早返回」）不改變結果，所以測試照樣通過。練習板另外改壞四處（每次 render 重排、重設不清結果、重設不清選擇、用位置記答案），也都讓測試失敗。
  - 測試涵蓋每一堂已發布課程的每一個分類題，包括伺服器輸出的 HTML。
  - 瀏覽器：`e2e/case-analysis.spec.ts` 的「分類題的顯示順序」桌機與手機都通過（伺服器 HTML、載入後、重新整理後相同，卡片清單一致，Tab 鍵照畫面的順序，檢查與重設後不重排）；同一項測試對修正前的建置會失敗。
- **卡片自帶的編號**（協調者在 PR 審查時指定，MIS0 §22.1）：SA05、UX06、DSY08 各一題重新編號。
  - 先寫測試：對改之前的內容，測試列出這三題與 SA05 的估點表；改好之後通過。SA16、IXD01、IXD04 各一題的數字是題目內容，列在測試的例外並寫明理由。
  - 以卡片文字比對新舊內容，項目、答案、也算對的答案、常見錯誤、上限與估點都相同。
- **MIS20 校對**：六個 NPV、11 個符合條件的組合、ALE、週期時間與達成率另外用 Python 重算，和引擎相同。
- **全套檢查**（隔離副本，只開 `LOGIC_ISLAND_REGIONAL_WORLD=1`；在併入 main `fb9ee48a`（#210、#211，395 堂）、卡片重新編號之後的合併結果上全部重跑，`src/` 與 PR 的 head 相同）：
  - TypeScript 通過；ESLint 0 錯誤、12 個警告；Vitest **264 檔、7,815 通過、0 失敗、254 略過**（略過的是需要 Python 科學套件的檢查，由 CI 執行，和依私有題庫有無而定的測試）。
  - 合併結果的第一次 Vitest（`ae30faf4`）有 3 項失敗。一項是真的遺漏：`model-capability.test.ts` 仍預期 SA15 是 1.0.0，改好後（只改測試）整套重跑，就是上面的數字。另外兩項超過 5 秒上限（`model-state-dom` 的狀態機、`ux-capability` 的 KUB11），當時機器負載高，整套跑了 15 分鐘；單獨執行在 main 與分支都不到 1 秒，沒有改時間上限。
  - 兩個建置都成功（main 432 頁、分支 433 頁）。初始 JavaScript：既有的 432 頁大小都沒有改變，多出的一頁是 MIS20；顯示順序的程式只在伺服器端。
  - 完整 E2E（桌機與模擬手機）**1,253 通過、233 略過、2 失敗**：issue #36 的 D.3-5c、D.3-6d（桌機 3D 地圖，main 也失敗）。
  - 私有題庫外洩掃描 clean；`course-progress --check`、`curriculum-queue --check` 通過。
  - 較早的兩次完整 E2E：併入 main `22aac598`（394 堂）時 1,223 通過、233 略過、2 失敗（#36 的兩項）；併入 ML19 之前（`c9ef35df`，393 堂）1,214 通過、233 略過、3 失敗，多出的 `hex-camera.spec.ts:313` 單獨重跑 5 次都通過。

### ENG-MD7：網站地圖（`model-diagram` 的 MD7）（2026-12-12，`ux/md7-sitemap`，從 main `1ecb2b2d`，+0）

- **只有引擎，沒有課**：UX 研究島 UX10、UX15 要用的網站地圖。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §30。由 SA 線做的兩個 commit 搬到目前的 main，再依 UX 線的審閱結果修改六項：
  1. 編輯器每一頁一個「上一層」選單，取代關係清單；2. 驗證器拒絕編輯器畫不出來的起始圖與答案；3. 深度改成選用的規則；4. 拿掉「同一層標籤開頭不重複」；5. 補測試；6. `process-model` 的文字替代說明提到網站地圖。
- **看畫面找到的一個錯誤**：練習上方的操作說明仍然叫學習者「選關係的種類與兩端把元素連起來」，網站地圖已經沒有這個控制項。量測與單元測試都沒有發現；已改，並加上測試。其他八種記法的說明不變。
- **新測試**：`model-sitemap` 33 項、`model-sitemap-dom` 14 項，先看它失敗再寫程式。三條樹的規則（只有一個最上層、不繞圈、最多一個上一層）各有測試；批改不受新增順序與 id 影響（3 張圖各打亂 20 次），`alternatives` 通過。
- **線交叉**：見 SA0 §30.5。自己的排版 21,000 張亂數的圖沒有一張交叉；分層排版在完整的三層樹也不會交叉，但有頁面還沒有上一層時，三層之內有 6–11% 會交叉。儲存庫裡的測試（120 張）現在一半是畫到一半的圖；故意改用分層排版時，這項測試會失敗。
- **瀏覽器**（隔離副本裡暫時加一個 13 頁的練習，沒有提交）：320、375、390、1280 px，Chromium、WebKit、Firefox，加上 Chromium 與 WebKit 的手機模擬，共 20 次全部通過：從只有首頁做到完整的地圖、檢查通過、移動一個分支、檢查不通過、復原、再通過。
  - 頁面沒有橫向捲動（圖在自己的框裡捲動，可以用鍵盤進入）；每個選單與按鈕至少 44 px 高；選單、新增與刪除的文字 16 px。「檢查／復原上一步／重設」是所有編輯器共用的按鈕，維持原本的 14 px，這個 PR 沒有改。
  - 深色模式、刪除有下一層的頁面、檢查不通過，另外在兩種手機模擬各看過一次。
  - **鍵盤的範圍**：只有 Chromium 用真正的按鍵在選單裡打字選取。WebKit 與 Firefox 送不出中文的按鍵事件，選單用程式設定，其餘（移到控制項、按 Enter）是鍵盤。
  - 沒有測：實機、真正的 Safari 與 Firefox、螢幕閱讀器。
- **和 main 比較建置**：428 頁的文字完全相同；每一頁的初始 JavaScript 與 CSS 大小相同（396 堂課的頁面壓縮後差 2 B）；延後載入的建模編輯器 200,605 → 209,188 B（gzip 60,652 → 63,198）。
- **全套檢查**（只有提交的檔案的隔離副本）：`tsc` 0；ESLint 0 errors、12 warnings（和 main 相同）；Vitest 266 個檔案 7,862 passed、0 failed、254 skipped（需要 Python 科學套件或私有題庫的檢查，由 CI 執行）；build 428 頁。洩題掃描 clean。
- **併入 main `e558bb12`（#217 之後，398 堂）再檢查一次**（2026-12-14）：`tsc` 0；ESLint 0 errors、12 warnings；build 430 頁；Vitest 278 個檔案 8,401 passed、0 failed、271 skipped；既有的建圖 E2E（`e2e/model-diagram.spec.ts`，不含網站地圖的步驟）桌機與手機 Chromium、桌機與手機 WebKit、桌機 Firefox 100／100；洩題掃描 clean。
- **併入 main `69d909b5`（#220 之後，400 堂）並加上網站圖示**（2026-12-14）：`public/favicon.ico`（16、32、48 px）與 `icon.svg`，用頁首既有的圖形與強調色（KNOWN_ISSUES）。`tests/site-icon.test.tsx` 4 項，沒有檔案時失敗；`e2e/navigation.spec.ts` 加一項：首頁、課程頁、404 頁連到圖示，兩個檔案都載得到。
  - `tsc` 0；ESLint 0 errors、12 warnings（和之前相同）；build 434 頁（當時圖示還在 `src/app/`，見下一項）；Vitest 285 個檔案 8,500 passed、0 failed、283 skipped（需要鎖定版本的 Python 科學套件或私有題庫，由 CI 執行）；正式站用的靜態匯出成功，`out/` 有 `favicon.ico` 與 `icon.svg`，首頁與 404 頁連到它們；洩題掃描 clean。
  - 瀏覽器（桌機與手機 Chromium）：`navigation`、`curriculum`、`island-interactions`、`model-diagram`、`phone-controls` 255 passed、9 skipped、2 failed。失敗的是同一項在兩個裝置：〈AI 群島入口〉仍期待機器學習島「部分開放」，該島在 #220 已經全部開放。main 自己的 E2E（run 49259248937）也失敗在同一行，和這個分支無關，已通知 coordinator。
  - **圖示改放 `public/`**（同日）：第一版放在 `src/app/`，本機沒有跑發布檢查，PR 的 CI 失敗（run 49263315087，`Runtime route exposure`）：Next.js 替那兩個圖示建了 route handler，檢查不允許任何 route handler。檢查沒有改；圖示改成 `public/` 的檔案，由 metadata 連結。照 CI 的步驟重跑：舊的建置失敗在同兩行，新的建置通過，執行期探測也通過。靜態匯出的首頁與 404 頁連到兩個檔案；`e2e/navigation.spec.ts` 在桌機與手機 Chromium、手機 WebKit、桌機 Firefox 60 passed、4 skipped，失敗的 4 項是上面那一項。一般建置 432 頁，首頁、課綱、區域頁的初始 JS 不變。
- **併入 main `10d86d17`（#222、#223 之後，400 堂）再檢查一次**（2026-12-14）：`tsc` 0；ESLint 0 errors、12 warnings；build 432 頁；CI 的發布檢查與執行期探測在本機都通過；Vitest 288 個檔案 8,505 passed、0 failed、283 skipped；`navigation`、`curriculum`、`model-diagram` 手機 Chromium 90 passed、3 skipped，桌機 Chromium 93 passed，〈AI 群島入口〉也通過（#222 已修正）。
- **合併與正式站驗收**（#224，2026-12-14，main `d99b26d7`）：`/favicon.ico` 與 `/icon.svg` 都是 200、類型正確，首頁、區域頁、404 頁都連到它們。SA06、SA09、SA14、MIS08、UX02、DSY11 的建模練習，加上網站圖示與〈AI 群島入口〉，桌機與手機 Chromium 18 passed、0 failed。正式站還沒有課程用到網站地圖，它的驗收在批次 113（UX10）部署之後。

### UX-3：UX 研究島 UX10–UX12（批次 113，2026-12-14，`ux/3-batch`，接在 `ux/md7-sitemap` 之後，+3）

- **範圍**：發布 UX10、UX11、UX12（400 → 403；開發時的基準還沒有 #220，下面寫 401 堂的量測是那時做的）。沒有新的能力、活動或引擎階段；UX10 是第一堂用網站地圖（MD7）的課。
- **內容的自動檢查**（`tests/ux-capability.test.ts`）：
  - UX11 每個任務的正確位置都在 UX10 的參考地圖上，選錯的第一步都是地圖的第一層；直接成功人數不超過成功人數，也不超過選對第一步的人數。
  - UX10 的兩張地圖與 UX12 的「已經註冊過」都有另一種算對的畫法，逐一批改通過；課文與提示沒有寫出練習要算的數字，也沒有寫出地圖的答案。
  - UX12 輸入錯誤與驗證碼過期回到不同的步驟；把人送回首頁的畫法不通過。
- **網站地圖的瀏覽器步驟**（`e2e/model-diagram.spec.ts`，ENG-MD7 留給這一批）：UX10 的兩個練習，起始圖不通過；只用鍵盤新增、移動、刪除頁面做到參考圖後通過，文字版和參考圖一致。
  - 另一項只用鍵盤：把底下有頁面的一頁移到別處，底下的頁面一起走，選單不列出自己與底下的頁面；到了第 4 層就不通過，而且標在太深的那幾頁；移回來就通過；「重設」回到起始圖並清除結果。
  - 範例圖文字版的測試第一次在 UX10 失敗，桌機與手機都一樣：測試假設「違反」的標記在每一行的最後，網站地圖把它放在那一頁的旁邊。頁面的文字是對的。測試改成**連標記一起逐字比對**，每一種圖都是，不再只比開頭。
  - 故意把 UX10 的文字版改錯 7 種（沒有標記、少一個標記、標在別頁、規則寫錯、少一頁、層數寫錯、頁名改掉），新的比對 7 種都失敗。只去掉標記再比的話，前 4 種會漏掉，所以沒有採用。
- **看畫面找到的問題：手機上的表格被擠成一行一兩個字**（既有，不只 UX11）。瀏覽器可以在任何兩個中文字之間換行，欄多的表格會一直縮到剛好塞進框裡，所以不會溢出，自動檢查也沒有發現。量測 320、375、390 px，個案分析的課共 402 張次（同一張表在三種寬度各算一次）有欄位一行放不下兩個字。
  - 修正（`src/components/curriculum/column-width.ts`）：一欄最長的內容在四個字以內，就整段放在一行；更長的內容，一行至少放得下一半，最少四個字、最多八個字。字級不變，放不下的表格在自己的框裡左右捲動，仍是有欄名、列名的表格。練習藏起來的格子以「？」計算，欄寬不會洩漏答案。
  - 第一版每一欄都是四個字。比對每一張表的前後高度，發現它把旁邊的長句擠得更窄：97 張表變高，其中 23 張多 100 px 以上。在同一個建置上比較六種規則（393 張表）之後，採用現在的規則：總高度比原本少 22%，變高 100 px 以上的剩 3 張。
  - 修正前（正式站 `69d909b5`）與修正後，375 px，79 堂個案課的 375 張表：71 堂課的 324 張表改變；有欄位一行最多兩個字的表 113 → 0；在框裡捲動的表 29 → 194；所有表的總高度 202,232 → 158,034 px；變高的 38 張，最多 162 px（DSY08 的規格摘要）。前後對照見 [case-tables-375-before-after.png](../planning/evidence/ux3-tables/case-tables-375-before-after.png)。
  - 沒有改變的個案課：SA06、UI03、UI11、UI14、IXD01、IXD09、DSY02、DSY03。其他島的探索器有自己的表格，這次沒有量，也沒有改。DSY08 那張表裡的標籤名稱（程式碼）仍會在字中間換行，和之前相同。
  - 換成新規則之後，瀏覽器測試在 SA17、SA18、SA20、MIS13 又找到三種表：欄寬用名稱計算，畫面上卻多了「★」、引號或轉移的動作。現在都用實際顯示的文字計算，單元測試也改成拿畫面上的每一格比對。
  - 測試：`tests/case-table-width.test.tsx`、`tests/case-supply-dom.test.tsx`；`e2e/case-analysis.spec.ts` 在每一堂個案課的 375 px 用同一條規則檢查每一格。舊的建置上 UX10、UX11、MIS08 都失敗。
- **瀏覽器**（隔離副本，Chromium 桌機與模擬手機）：`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`model-diagram`、`phone-controls`，結果見〈最後一次檢查〉。
  - 三堂課在 320、375、390、1440 px，淺色與深色各載入一次：沒有橫向捲動，練習可以作答，完成紀錄重新整理後仍在。UX11 圖表的文字都在圖框之內。
  - 401 堂課在 375 與 320 px：6,800 個控制項的文字都不小於 16 px。UX01、UX09–UX12 的主控台沒有錯誤。
- **初始 JS 不變**（gzip）：首頁 221,375 B、課綱 207,138 B、數位設計群島 204,128 B；課程頁 939,687 → 939,689 B。
- **最後一次檢查**（併入 MD7 與 main `69d909b5` 之後，403 堂，包含表格的修正）：
  - `tsc` 0；ESLint 0 errors、12 warnings（和之前相同）；Vitest 286 個檔案 8,516 passed、0 failed、283 skipped（需要鎖定版本的 Python 科學套件或私有題庫，由 CI 執行）。
  - 上面六個 E2E 檔案：手機 218 passed、6 skipped、1 failed；桌機 221 passed、3 skipped、1 failed。失敗的是〈AI 群島入口〉，main 也失敗（ENG-MD7 的紀錄有說明）。`case-analysis` 與 `model-diagram` 在兩種裝置全部通過。
  - 手機 WebKit 與桌機 Firefox 抽驗 UX10–UX12、MIS08、MIS10、SA17、SA20、CLD05、DSY08：26／26。
  - 之後只多了圖示改放 `public/`：照 CI 的步驟開旗標建置 449 頁，發布檢查與執行期探測通過；洩題掃描 clean。
- 沒有涵蓋：真機、正式版的 Safari 與 Firefox、螢幕閱讀器。內容沒有領域專家審閱。
- **併入 main `d99b26d7`（#224 之後）再檢查一次**（2026-12-14，403 堂）：`tsc` 0；ESLint 0 errors、12 warnings；build 435 頁；CI 的發布檢查與執行期探測在本機通過；Vitest 289 個檔案 8,521 passed、0 failed、283 skipped。`navigation`、`curriculum`、`island-interactions`、`case-analysis`、`model-diagram`、`phone-controls`、`webcode-lessons`：手機 Chromium 353 passed、6 skipped，桌機 Chromium 356 passed、3 skipped，沒有失敗（〈AI 群島入口〉已由 #222 修正）。
- **合併與正式站驗收**（#226，2026-12-14，main `0d3e65e2`，403 堂）：
  - UX10、UX11、UX12、SA17、MIS08、CLD06 的個案與建模練習，加上「網站地圖只用鍵盤移動一頁」：桌機與手機 Chromium 20 passed、0 failed。
  - 每個改過的元件各一堂（上面六堂，加上 MIS10 供應鏈、MIS07 圖表、SA10 狀態表）：個案表格在 320、375、390、1440 px 沒有一行兩個字以下的欄位，頁面沒有橫向捲動，沒有 console 錯誤。UX10 與 UX11 的手機畫面看過，地圖與表格清楚可讀。
  - 驗收時多量了課文裡的表格，發現同樣的問題還在，是既有問題，記在 KNOWN_ISSUES。

### OPS-ENGINES（一）：影子階段、自動擴展、管線與漂移的純函式（2026-12-15，`ops/engines-d7-d9`，從 main `15ba8ccb` 開始，428 堂，+0）

- 只有計算與內容驗證，沒有畫面，也還沒有課程使用；規格是 [OPS5_ENGINES](../curriculum/OPS5_ENGINES.md)。不改 schema、畫面元件、`devops-lesson.tsx` 與任何課程內容。
- **內容**：D2a 影子階段（`rollout.ts`）、D8 佇列與自動擴展（`scaling.ts`）、D7 管線、快取、核准、血緣與 30 天的再訓練（`pipeline.ts`）、D9 分布距離與漂移告警（`drift.ts`）、D4 日誌查詢的 `sum`。
- **測試先寫**，答案不是用程式算出來再貼上：D2a、D8、D9 的例子由獨立的 Python 腳本算出，統籌另外重算過；D7 的四種觸發方式先用手逐日推算，之後再照規格另寫一支 Python 腳本，結果相同。
- **既有課程的部署模擬不變**：CICD10、CICD13、CICD15 的 15 個情境與 20,000 個隨機情境（其中 19,074 個通過驗證），新舊版本的結果與驗證訊息完全相同。
- **既有課程的日誌查詢不變**：CICD12 與 KUB13 的 10 個日誌查詢，新舊版本的答案完全相同；`sum` 的檢查只在查詢用到 `sum` 時執行。
- **測試抓得到錯誤嗎**：在暫存副本把四個引擎逐一改壞 56 處（例如啟動中的機器不計費、影子階段讓使用者用到新版本、剛好贏到規定的差距卻沒有晉升），每一處都至少有一個測試失敗。第一輪有 9 處沒有被發現，已補上測試。
- **完整檢查**（併入 main `aea81946` 的 `766ea61b`，隔離副本，429 堂）：TypeScript 0、ESLint 0 錯誤 12 警告、兩份報告檢查通過；Vitest（CI 的選擇）327 個檔案、7,524 passed、19 skipped；開啟旗標的建置、發布檢查、正式站建置與檢查通過；`curriculum`、`explorer-hydration`、`navigation`、`phone-controls` 四個 E2E 檔案（Chromium 桌機與手機）255 passed、3 skipped。
- **檔案大小**（和 main `aea81946` 各建置一次比較）：148 個檔案中有 2 個不同，全站 JavaScript 多 585 個位元組（gzip）。多的是影子階段與日誌的 `sum`，它們在既有的部署模擬與日誌查詢裡，在 devops-explorer 改成按需載入（P0）之前，每一堂課都會下載。`pipeline.ts`、`scaling.ts`、`drift.ts` 不在任何瀏覽器會下載的檔案裡。
- **沒有測**：新引擎的畫面（還沒有）、Firefox（這次的測試環境啟動不了）、真機。

### NARROW-200：七堂在 320 px、文字 200% 時不再水平捲動（2026-12-15，`fix/narrow-200`，從 main `d6439bfd` 開始，同步 `49000061`，429 堂，+0）

- **原因與修正**，每一堂各自找、範圍各自最小（不全站加 `overflow-wrap: anywhere`，不隱藏捲動，不動 `webcode-lesson.tsx` 與預覽的樣式）：
  - CN01、CN06：封包面板 `.panels` 是一欄的 grid，欄寬取自內容最窄能多窄；OSI 七層每層加 22 px 的內距與框線，加起來比畫面寬，旁邊的表格也被拉寬。改成 `grid-template-columns: minmax(0, 1fr)`，各層的文字在層內換行。
  - SRV11、PL18、KUB15：提醒框的標題 `strong` 在段落外，`.lesson p` 的 `overflow-wrap: break-word` 管不到，`proxy_ignore_headers`、`@Retention(RUNTIME)：` 不能斷。`.callout strong` 加上同樣的 `break-word`。KUB15 的終端機紀錄在自己的框裡，不是原因。
  - A18：「背包容量（0～12）」的標籤設了不換行，列也不能換行，數字欄位被擠到 20 px 並推出畫面。只對有數字欄位的列（`:has(> input[type='number'])`）允許換行、標籤可斷行。第一版對所有列都這樣做，8 堂演算法課的「資料」欄（寬度跟著列）在一般大小也移到標籤下面，比對時發現後縮小範圍。
  - DSY10：排序卡片的文字是 flex 列，每段文字與行內程式碼各自成一欄，窄時縮成一個字寬。`case-board.tsx` 把卡片文字包成一個 `span`。這個問題在 375 px、文字 100% 也看得到（IXD08 的 `alt` 直排成「a / l / t」、DSY09、DSY10），修正後成為一般的句子。
- **新測試**（`e2e/large-text.spec.ts`）：每一堂已發布的課，等各部分載入（網路閒置、沒有停用中的區塊、建模編輯器的符號說明出現），在 320 px、文字 200% 時頁面不水平捲動；樣式用 `page.evaluate` 加入（MOB13 會讓 `addStyleTag` 中止）。FE09–FE13、FE15 是預期失敗，由 UX 線處理。修正前（422 堂）：CN01、SRV11、PL18、KUB15、A18 在桌機與手機 Chromium 失敗，CN06、DSY10 在桌機失敗，共 12 項，其餘 820 項通過、FE 12 項如預期失敗；修正後 844 passed。
- **修正前後比對**（`d6439bfd` 與加上修正的建置，量頁面寬度，以及提醒框標題、參數列、排序卡片、封包面板每個方框的位置與大小，只看大小與左右位置，排除因上方內容變高而下移）：
  - Chromium 422 堂、WebKit 95 堂（用到這四個部分的課），1280、375、320 px（文字 100%）：頁面寬度沒有改變；大小改變的只有 IXD08、DSY09、DSY10 的排序卡片，也就是上面說的直排問題。
  - 320 px、文字 200%：頁面寬度只有這 7 堂改變（Chromium 13 → 6 堂比畫面寬，剩下的是 FE 6 堂；WebKit 7 → 0）。另有提醒框標題（PL06、KUB05、KUB08、KUB12、CN13、D09）與封包面板（Chromium 的 SRV04；WebKit 的多堂 CN、SRV、KUB、CLD 課）大小改變：修正前它們超出自己的框 9–30 px（WebKit 的面板多半剛好 16 px，落在頁面邊距裡，所以頁面沒有捲動），同一個原因、較小的症狀。
- **完整檢查**（`de039c93`，隔離副本，426 堂；之後只再同步治理文件）：TypeScript 0、ESLint 0 錯誤 12 警告、兩份報告檢查通過；Vitest（CI 的選擇）318 個檔案、7,318 passed、19 skipped；開啟旗標的建置、發布檢查、正式站建置與檢查通過；8 個 E2E 檔案（大字、個案、網路、手機操作、課綱、建模、導覽、ML）1,583 passed、9 skipped，FE 12 項如預期失敗（計入 passed）。
- **同步後再跑一次**（`4058cf20`：main `5f5463ea` 加上 #251，隔離副本，428 堂；之後只改這份紀錄與檢查點）：TypeScript 0、ESLint 0 錯誤 12 警告、兩份報告檢查通過；Vitest（CI 的選擇）322 個檔案、7,395 passed、19 skipped；開啟旗標的建置、發布檢查、正式站建置與檢查通過；同樣 8 個 E2E 檔案 1,599 passed、9 skipped（FE 12 項如預期失敗，計入 passed）。新的 GEN13、GEN14 在 320 px、文字 200% 時沒有水平捲動。`ml-python`、`dl-python` 的程式只在 CI 執行。
- **再同步 main `49000061`**（#252，DL08，429 堂；`92733218`）：依統籌指定的範圍，TypeScript 0、ESLint 0 錯誤、兩份報告檢查、正式站建置與檢查通過；DL08 的大字測試桌機與手機設定都通過。Vitest 與其他 E2E 沒有在這個版本重跑。
- **沒有測**：Firefox（這次的測試環境啟動不了）、真機。

### LEGEND-WRAP：符號說明在窄螢幕、大字時換行（2026-12-15，`fix/legend-wrap`，從 main `58ae3498` 同步，422 堂，+0）

- **問題**：SA06 與 SA20 在 320 px 寬、文字 200%（本專案的作法：四個字級變數加倍）時，頁面比畫面寬 76 px。使用案例圖的符號說明「虛線箭頭：«include»、«extend»（…）」有一段不能斷行的字（« » 前後與全形標點前後都不能斷），寬約 350 px；建模編輯器是一欄的 grid，這一欄跟著變寬，整個編輯器與頁面超出畫面。
- **修正**：`db-activities.module.css` 加 `ul.erLegend li { overflow-wrap: anywhere }`，只在放不下時才在字中間斷開。第一版寫 `.erLegend li`，在正式建置上沒有作用：課程頁的 `.lesson li { overflow-wrap: break-word }` 權重相同、樣式檔在後；測試時插入的樣式排在最後，所以看起來有效。新的 E2E 在正式建置上抓到這一點。
- **新測試**（`e2e/model-diagram.spec.ts`）：每一堂有 ER 圖或建模圖的課（22 堂），等建模編輯器畫好，在 320 px、文字 200% 時頁面不水平捲動。修正前 SA06、SA20 在桌機與手機 Chromium 失敗（76、77 px），其餘 40 項通過；修正後 44 passed。
- **全部課程**：422 堂在 320 px、文字 200% 逐一量，修正前 15 堂頁面比畫面寬，修正後 13 堂，改變的只有 SA06、SA20（76 → 0）。其餘 13 堂原因不同，記在 KNOWN_ISSUES。
- **外觀沒有其他改變**：22 堂每一行符號說明的位置與大小，修正前後比對。Chromium 與 WebKit 在 1280、375、320 px（文字 100%）22／22 相同；320 px、文字 200% 時 20／22 相同，不同的只有 SA06（30 行中 9 行）與 SA20（34 行中 5 行），也就是原本超出畫面的那些行。
- **沒有測**：Firefox（這次的測試環境啟動不了，訊息「Could not find profile folder」）、真機。

### LATE-MOVE：預覽載入中比載入後高，下面的內容被往上拉（2026-12-16，`fix/late-moves`，從 main `19c469a4`，449 堂，+0）

**PREVIEW-MOVE 的「190 頁最多 1 px」沒有包含這一項**：那個測試只比對預留的高度和最後的高度，沒有看載入途中的高度。

- **問題**（瀏覽器的排版，不是真機、也不是測試環境造成的；手機 Chromium 與手機 WebKit 幾乎一樣；桌機的按鈕不會移動）：
  - TypeScript 的課在手機上載入後 0.4～2.1 秒，頁面往上縮：FE14 123 px、FE06 90、FE07 82、FE05 48、FE13 46、FE08 30、FE04 24。「正在載入 TypeScript 編譯器並檢查頁面的模組…」佔兩行，結果「沒有型別錯誤。」只有一行。
  - MOB09 縮 11～21 px：Service Worker 的狀態從兩行變成一行。
  - WEB10 在 2.7 秒時往下移 20 px：範例的最後一行在 2.5 秒後才印出，量高度的工具沒有等頁面自己的計時器。
  - 直接開網址和從課程頁點連結進入，結果相同（95 課都量過兩種方式）。
- **做法**：
  - 載入中的文字改成和結果差不多長：「正在檢查型別…」。Service Worker 的兩種狀態改成「已控制這個頁面」「尚未控制這個頁面」。
  - `pnpm preview-heights` 多等頁面自己的 `setTimeout`（`slowestTimer`）。WEB10、MOB09、MOB13 重新量過；`--all` 比對其他課，三個寬度的高度都沒有變。
- **新的量法**：`preview-heights.spec.ts` 的十項改成盯住**整頁最後一個按鈕的實際位置**，從課文就位到所有預覽（含頁面的計時器）完成，每個畫格記一次；離最後位置超過 22 px 就失敗。原本的「預覽比預留的高」也保留。門檻沒有變，沒有例外。
- **測試抓得到真正的錯誤**：在修正前的建置上，手機 Chromium 與手機 WebKit 各有 6 項失敗，指出的正好是上面 7 堂 FE 課（按鈕往上 24～123 px）；MOB09（−22）與 WEB10（＋20）也量得到，在門檻內。桌機沒有失敗，因為程式碼和預覽並排，按鈕沒有移動。
- **瀏覽器結果（修正後）**：
  - `preview-heights.spec.ts`：手機與桌機 Chromium 各 29 項通過；手機與桌機 WebKit、桌機 Firefox 各 28 項通過、1 項略過。95 課在手機與桌機的 Chromium 與 WebKit，最後一個按鈕都移動 0 px。
  - 桌機 Firefox 仍只記錄：按鈕最多移動 41 px（WEB02），修正前也是 41。
  - 回歸（手機與桌機 Chromium）：`webcode-lessons` 各 137、`navigation` 17 與 19、`preview-isolation` 各 26、`steady-notes` 各 32 項通過。
  - 手機 WebKit 的「行動課的 Service Worker（MOB09）」失敗，是 P1-43 已記錄的既有失敗，修正前的建置也失敗。
  - **順便修正一項不穩定的測試**：「重新載入」按鈕的測試在桌機 Firefox 20 次失敗 20 次，修正前的建置也是。按鈕 1～2 秒就出現；原因是測試用 `expect(getByRole…)` 反覆計算整頁的無障礙樹，FE15 很長，把型別檢查拖到 4.6～7.9 秒。改成先等預覽載入完再找按鈕，沒有加長上限；之後三種瀏覽器各 20 次通過
- **完整檢查**：單元測試 11,342 項通過、502 項略過、0 失敗；TypeScript 0、ESLint 0 errors、建置通過
- **沒有修正的三項**（KNOWN_ISSUES）：每 10 秒輪詢的三課；開啟「減少動態效果」時 WebKit 的測驗選項（REDUCED-MOTION）；有個案練習的課，WebKit 先畫出「練習正在載入…」約 0.1 秒才換上個案，這一段沒有算在上面的 0 px 裡。
- **範圍**：WebKit 是 Playwright 的版本，未在實機驗證。Windows 與 Android 未驗證。

### PREVIEW-MOVE：網頁預覽的位移有門檻，Linux 的字型也量（2026-12-16，`fix/preview-move`，+0）

**門檻：每一頁所有預覽累計最多移動 22 px（半個按鈕），沒有任何課例外，超過就失敗。** 原因、改法與完整數字見 [CLICK_LOST_B_PLAN](../planning/CLICK_LOST_B_PLAN.md) 的〈Linux 的字型〉。

- **問題與依據**：main 的 E2E（GitHub 的 Linux）有 7 頁超過 22 px，最多 54。這是測試環境的字型和 Mac 不同，不是載入順序；用 Linux 的學習者也會遇到。Mac 的 Chromium 與 WebKit 原本就是 0。
- **做法**：先改版面，讓兩種字型排出一樣的行數（WEB09、WEB11、FE05、FE07、FE09、FE10、FE15、IXD06、MOB08、MOB13 與共用的測試結果清單），再把 718 個預覽重量一次，量法多一種「和 Linux 一樣寬的字型」。教學內容、練習的要求與判定沒有改。
- **會擋的測試**：`e2e/preview-heights.spec.ts` 的十項從「只記錄」改成判定。Firefox 沒有量高度，仍只記錄；CI 只跑 Chromium。
- **測試抓得到真正的錯誤**：把 `ui03-x-cart` 的保留高度減 23 px 再建置，測試失敗並指出 UI03；減 22 px 通過。新增的三項（✓✗○ 一樣寬、「重新載入」看得出是按鈕、200% 時「選單」在同一行）在修正前的建置都失敗。
- **瀏覽器結果**：
  - `preview-heights.spec.ts`：手機與桌機 Chromium 各 29 項通過；手機與桌機 WebKit、桌機 Firefox 各 28 項通過、1 項略過（讀字型名稱只能用 Chromium）。
  - 用替代字型開 95 課 × 手機與桌機共 190 頁：位移全部 0 px。
  - `large-text.spec.ts`：手機與桌機 Chromium、手機 WebKit 各 447 項通過，包含預期失敗的 FE 課。改到的 10 課的練習（`webcode-lessons.spec.ts`）在同樣三種設定各 11 項通過。
  - **GitHub 的 Linux（Chromium），修正後**：95 堂課在 390 與 1440 px 共 190 頁，188 頁是 0，兩頁各 1 px（DSY08 手機、RWD12 桌機）。修正前最多 54。來源：這個分支手動執行的 E2E（run 49640075220，`2e4c7878`）。替代字型的預測是 190 頁都是 0：188 頁相符，2 頁差 1 px。
  - **桌機 Firefox（只記錄）**：95 頁裡 27 頁不移動，15 頁超過 22 px：FE01 50、WEB15 49、MOB08 49、WEB02 45、WEB04 44、MOB13 40、RWD11 37、WEB05 32、WEB03 31、FE07 31、UI01 27、WEB08 26、RWD01 23、FE08 23、IXD09 23。
  - 同一次 E2E 的 11 個工作有 1 個失敗：`terminal-files.spec.ts:186`（桌機 Chromium，DevOps 探索器按「下一步」沒有前進）。這一項和預覽無關，main `31618eb6` 的 E2E（run 49608503309）也失敗過一次。SA 線查明原因在測試：它按一個模擬器，卻檢查另一個；修正由 SA 線另開 PR。其餘全部通過。
- **完整單元測試**：併入 main `72547156`（446 堂）之後 11,203 項通過、477 項略過、0 失敗。TypeScript 0、ESLint 0 errors、建置通過；`navigation` 與 `preview-isolation` 在手機與桌機 Chromium、手機 WebKit 通過。main 的 P1-44 改了預覽的共用程式，所以用 `pnpm preview-heights --all` 比對過：95 課在三個寬度的高度都沒有變
- **Mac 上多出的空白**：寬 358 px 以上的預覽每頁最多 22 px；更窄時最多 88 px（MOB08，寬 328），手機頁面放大時最多 158 px。各課的數字在方案文件。
- **範圍：只量過 Mac 與 GitHub 的 Linux。Windows 與 Android 未驗證；WebKit 是 Playwright 的版本，未在實機驗證。**

### P1-44：網頁預覽的對外連線（2026-12-16，`fix/preview-network`，從 main `037c47ca`，442 堂，+0）

**可以說的是「測試中頁面讀不到本站資料，試過的 HTTP 送法都擋住了」，不能說「完全不能連線」**：WebRTC 與預先連線仍擋不住，範圍在 KNOWN_ISSUES P1-44。

- **修正**：課程頁的 `<meta>` 加 `frame-src data:`（只有有網頁預覽的 95 堂）；頁面的 CSP 放到任何會執行或載入的東西之前。沙盒屬性與頁面的 CSP 內容都沒有改。
- **隔離測試**（擴充 `tests/support/webcode-isolation.ts`，判斷的標準是外部的 HTTP、TCP、UDP 伺服器收到什麼）：

  | 測什麼 | 修正前 | 修正後 |
  |---|---|---|
  | 20 種頁面開頭，各放一段立刻連線的程式 | 18 種送得出去 | 0 種 |
  | 框架用 14 種寫法換到外面的網址 | 11 種到得了 | 0 種 |
  | 13 種衍生文件（`data:`、`blob:`、空白頁、`srcdoc`、巢狀、`document.write`、重新載入），各試讀取與 27 種送法 | 沒有 HTTP 請求，讀不到本站資料 | 相同 |
  | 已知限制（寫死預期值） | — | STUN 與 TURN 文字：三種瀏覽器都送得出去；空的 TCP 連線：WebKit、Firefox |

- **反例**：每一組都有對照組，拿掉沙盒與規則時同樣的嘗試必須成功。另外實際拿掉修正：課程頁沒有規則時 `tests/lesson-page-frames.test.tsx` 95 項失敗；CSP 放回原來的位置時，單元測試 1 項與 Chromium 隔離測試 3 項失敗。
- **真實課程頁**（`e2e/preview-isolation.spec.ts`，WEB08）：直接開啟與從站內連結過去，每個預覽一執行就立刻換網址，外面都沒有收到；拿掉規則的對照組收得到。之後重設、再執行、檢查都恢復。五種瀏覽器設定（桌機與手機尺寸的 Chromium、WebKit，桌機 Firefox）各 26 項通過。`next start` 與靜態輸出都跑過，靜態輸出跑的是課程頁的 8 項、三種桌機瀏覽器。
- **相容性**：95 堂、1,035 份文件與 main 的 `webDocument` 逐字相同；718 個預覽的高度不變（三種寬度，Chromium 與 WebKit）。預覽的六個 E2E 檔案在五種設定各跑一次：Chromium 各 191 項通過；WebKit 桌機 7 項、手機 8 項與 Firefox 2 項失敗，都是 KNOWN_ISSUES P1-43 既有的；Firefox 另有 1 項與負載有關，也記在 P1-43。
- **主控台**：95 堂在三種瀏覽器各開一次，有規則與沒有規則的訊息相同。Firefox 的「Layout was forced」是瀏覽器自己的載入時序警告，每次次數都不同，不列入比較。
- **大小**：執行網頁課程的那個程式檔多 194 bytes（壓縮後 206）。CI 的 `webcode` 工作多約 60 秒（本機 35 → 97 秒）。
- **只在本機跑過**：WebKit 與 Firefox。CI 的 PR 檢查只有 Chromium。
- **沒有涵蓋**：真機（**未在實機驗證**，Playwright 的 WebKit 不等於 iPhone Safari）、Chromium 的預先連線（2026-12-21 補測，見〈LINK-HINTS〉）與 DNS 預先查詢、WebKit 的 DNS 查詢（測不到）、DataChannel 的雙向傳輸（沒有測，應視為做得到）。

### WIDE-CHOICES：單選鈕與勾選框不再被拉寬（2026-12-16，`fix/choice-width`，從 main `bee2c40b` 開始，同步 main `76cd7b93`，452 堂，+0）

- **問題**（網站自己的樣式造成，不是真機或測試環境的問題；Chromium 量到，WebKit 的截圖也看到）：`globals.css` 讓滑桿以外的每一個 `input` 寬 100%。沒有自己定寬度的單選鈕與勾選框跟著變寬，框離文字很遠，文字被擠到另一邊。
- **更正課數**：CLD14 時寫的「49 堂」把高 35 px、寬度正常（13 px）的 19 堂也算進去，另外 2 堂（DB19、CLD07）已在 CLD14 的 PR 修好。重新量全部課程，真的被拉寬（大於 24 px）的是 **28 堂、147 個**。那 19 堂的外觀沒有問題，這次沒有動。
- **做法**：
  - `globals.css`：寬 100% 的規則不套用在單選鈕與勾選框；另外讓它們不被旁邊的長文字壓窄（修正途中量到 DSY08、DSY09、MIS03 的框被壓成 9～12 px）。
  - KUB13、KUB15 的基數表：勾選框原本靠「被拉寬」才有 39 px 可以按。改成把它放進填滿儲存格的 `label`，可以按的範圍和原本一樣（39～54 × 35 px），讀給輔助技術的名稱不變。
- **修正前後**（高度是整頁的變化，手機／桌機，px；寬度是 Chromium 量到的，手機 390 px、桌機 1440 px）：

  | 課 | 個數 | 修正前 手機 | 修正前 桌機 | 修正後 | 頁面高度 |
  |---|---:|---:|---:|---:|---:|
  | CLD02 | 3 | 165～235 | 604～703 | 13 | -7／-6 |
  | CLD05 | 3 | 183～235 | 634～703 | 13 | -6／-7 |
  | CN01 | 11 | 55～90 | 55～90 | 13 | -123／-34 |
  | CN02 | 7 | 55～90 | 55～90 | 13 | -79／-23 |
  | CN04 | 7 | 55～90 | 55～90 | 13 | -79／-23 |
  | DB15 | 2 | 37～44 | 37～44 | 13 | -27／-28 |
  | DSY01 | 8 | 198～206 | 655～667 | 13 | -18／-18 |
  | DSY05 | 4 | 231 | 698 | 13 | -9／-8 |
  | DSY06 | 3 | 135～146 | 555～568 | 13 | -24／-7 |
  | DSY08 | 4 | 111～138 | 492～552 | 13 | -71／-9 |
  | DSY09 | 8 | 107～229 | 481～699 | 13 | -129／-9 |
  | IXD03 | 4 | 171～215 | 614～679 | 13 | -9／-8 |
  | IXD04 | 5 | 160～177 | 595～624 | 13 | -11／-11 |
  | IXD05 | 3 | 206～225 | 667～691 | 13 | -7／-6 |
  | IXD06 | 4 | 171～215 | 614～679 | 13 | -9／-9 |
  | IXD07 | 4 | 206～235 | 667～703 | 13 | -8／-8 |
  | IXD11 | 4 | 198～235 | 655～703 | 13 | -8／-9 |
  | IXD13 | 4 | 160～183 | 595～634 | 13 | -8／-9 |
  | KUB13 | 18 | 39～54 | 114～148 | 13 | -116／-116 |
  | KUB15 | 7 | 45 | 126 | 13 | -45／-45 |
  | MIS03 | 4 | 110～130 | 489～537 | 13 | -93／-9 |
  | MIS10 | 2 | 102～116 | 102～116 | 13 | -2／-1 |
  | SA01 | 4 | 225～235 | 691～703 | 13 | -9／-9 |
  | SA02 | 8 | 215～235 | 679～703 | 13 | -14／-13 |
  | SA12 | 3 | 183～225 | 634～691 | 13 | -6／-7 |
  | UI02 | 4 | 198～215 | 655～679 | 13 | -9／-9 |
  | UI10 | 4 | 205～206 | 668～670 | 13 | -8／-9 |
  | UX03 | 5 | 206～235 | 667～703 | 13 | -11／-11 |

- **只動到這 28 堂**：452 堂逐一比較修正前後，其他課的框與頁面高度都沒有改變。OPS05 與 DL22 的高度差來自 #286 與 #287（下一堂課發布了），兩課的高度和有那兩個 PR、沒有這次修正的正式站相同。模擬考、對比與網格實驗室有自己的寬度，也沒有變。
- **可以按的範圍**：全部課程的單選鈕與勾選框（含它的文字），手機與桌機最小都是 32 px，修正前也是 32。
- **測試抓得到真正的錯誤**：`e2e/choice-width.spec.ts` 每課一項，共 28 項，修正前的建置在手機與桌機 Chromium 各 28 項全部失敗；`tests/choice-width.test.ts` 檢查全站規則，修正前單選鈕與勾選框兩項失敗。
- **結果**：
  - `choice-width.spec.ts`：手機與桌機 Chromium、手機與桌機 WebKit、桌機 Firefox 各 28 項通過。
  - `large-text.spec.ts`（320 px、文字 200%，全部課程不水平捲動）：手機 Chromium 與手機 WebKit 各 453 項通過（同步 #287 之前的 450 堂；DL23、DL24 看 CI 與 main 的 E2E）。
  - 回歸（手機／桌機 Chromium）：`preview-heights` 29／29（預覽的高度不變）、`case-analysis` 95／95、`case-board-hydration` 6／6、`phone-controls` 65／65、`curriculum` 56（1 項略過）／57、`db-activities` 6／6、`navigation` 17（2 項略過）／19、`network-protocol` 1／1（各 3 項略過，原本就只在指定環境執行）。
  - 單元測試 11,387 項通過、502 項略過、0 失敗；TypeScript 0、ESLint 0 errors、建置成功、產生的文件最新、公開 repository 掃描乾淨。
- **範圍**：WebKit 是 Playwright 的版本，未在實機驗證；這次 iOS 模擬器不能用（Xcode 的首次設定沒有完成），所以 iOS 也沒有檢查。Windows 與 Android 未驗證。

### PRESS-KEPT：按著按鈕時上面的部分載入完成，按下去照樣有作用（2026-12-16，`fix/press-kept`，同步 main `7f70e31c`，+0）

- **起因**：main `8c8c48a7` 的完整 E2E（run 49602072596）有 1 項失敗：從課綱連結進入 CICD10，馬上按「下一步」，頁面停在「第 0 分鐘」。同一項測試另外失敗兩次，停在同一行、檢查的是同一個模擬：main `31618eb6`（run 49608503309）與 #282 的分支 `2e4c7878`（run 49640075220）。查出兩件不同的事。
- **一、那一次是測試按錯對象，點擊沒有掉**：
  - CICD10 有 8 個部署模擬。測試用 `.first()` 找按鈕時，前兩個還是「部署模擬正在載入…」，所以按到第三個（藍綠部署）。trace 的快照裡，藍綠部署從第 0 分鐘變成第 1 分鐘；之後 `.first()` 變成剛出現的「重建」，它當然還在第 0 分鐘。
  - 瀏覽器慢的時候，8 個模擬分兩次出現，相隔約 0.2–0.3 秒。
  - 同一項測試，瀏覽器減速後各跑 12 次（桌機與手機各 6 次，`next start`）：

    | 減速 | 原來的寫法（`.first()`） | 改成指名那一個模擬 |
    |---|---|---|
    | 不減速 | 0 次失敗 | 0 次失敗 |
    | 4 倍 | **12 次失敗** | 0 次失敗 |
    | 8 倍 | **12 次失敗** | 0 次失敗 |

    另外記錄每一下按到誰（減速 4 倍與 8 倍，修正前的建置 24 次）：22 次按到別的模擬，24 次都是被按的那一個有反應。
  - 測試改成指名要按的模擬，按的和檢查的是同一個；同一個檔案的終端機測試也是這種寫法，一起改。沒有加等待、重試或放寬時限。
- **二、查的時候找到的產品缺陷**：從連結進入，某個部分的檔案還沒到，按住「正在載入」下面的按鈕時檔案剛好到，按鈕往下移開，放開後沒有作用。
  - 量法不靠運氣：擋住檔案、按下、放行、等內容出現、放開。緊接在下面的按鈕移動了：個案練習 421–1,118 px，終端機實驗頁 931–1,397 px，手機上的終端機練習約 54 px。Chromium 與 WebKit 都會掉。
  - 個案練習從有載入說明以來就這樣；終端機與 DevOps 是 #265、#270 之後才有的。
  - 瀏覽器自己的捲動錨定只有在那個部分整個在畫面上方時才補得到，它就在畫面裡時補不到。
- **做法**（`press-kept.ts`）：畫面上有「正在載入」時，按下按鈕、連結、核取方塊或展開鈕之後，頁面的內容一改變，就在同一個工作裡捲動相同的距離，讓它留在手指下；放開或開始滑動就結束。放在顯示「正在載入」的三個檔案裡（`part-boundary.tsx`、`case-lazy.tsx`、`terminal-lab-lazy.tsx`）。和 CLICK-LOST 不是兩套搶著捲動的機制：CLICK-LOST 的做法是先留好高度，產品裡沒有其他程式會捲動整個頁面。
  - 為什麼不能晚一點再補：WebKit 會用舊的版面判斷手指下面是什麼（CLICK-LOST 當時試過，120 次仍掉 4 次）。這裡在畫面更新之前就捲好。
  - 只補整數 px：WebKit 只能捲整數 px。第一版要求捲 −0.09 px，它捲了 1 px，再被當成按鈕的新位置，兩次下來偏 2.3 px（點擊仍有作用）。是 WebKit 的測試找到的，已改成不到 1 px 不動，餘數也不累加。
- **修正前後**（`e2e/press-kept.spec.ts`；失敗次數／執行次數，每項重複 4 次，略過的不算；修正前是 main `72547156` 的建置）：

  | | 修正前 `next start` | 修正前 靜態 | 修正後 `next start` | 修正後 靜態 |
  |---|---|---|---|---|
  | Chromium 桌機＋手機 | 40／84 | 40／84 | **0／84** | **0／84** |
  | WebKit 桌機＋手機 | 36／80 | 36／80 | **0／80** | **0／80** |

  - 另用一支腳本對 11 頁（6 種 DevOps 探索器、終端機、個案、終端機實驗）量「緊接在下面」與「頁面最底」兩個按鈕：修正前（`next start`）Chromium 桌機、Chromium 手機、WebKit 手機各 44 次，沒有作用的是 20、10、13 次；修正後每種各 66 次、兩種建置共 396 次，全部有作用，按鈕最多移動 1 px。修正前在 Chromium 桌機上，量的 6 堂 DevOps 課有 5 堂會掉頁面最底的「我已讀完本課內容」（CICD10、CICD11、CICD12、KUB13、KUB14；CICD01 不會）。
- **測試涵蓋**：
  - 五種頁面：SA01、MIS10（個案）、LNX02（終端機）、CICD11（DevOps）、終端機實驗頁。檢查的是按下去的結果（展開、換頁、記錄已讀），不只是有沒有 click 事件。
  - 同一次按住期間被往下推兩次（SA01：第一次由測試在練習上面加 120 px，第二次是練習真的載入完成）：兩次都補回來，修正前失敗。第一次由測試製造，是因為量過的 30 堂課裡（桌機與手機），沒有一個按鈕會被兩個不同檔案的部分各推一次；另有 6 堂量不到。
  - 分兩次載入完成、都在畫面上方（CICD15：終端機與 DevOps 的檔案不同）：瀏覽器的捲動錨定已經補好，我們沒有再補一次（移動 ≤ 1 px）。這一項修正前也通過，用途是防止補兩次。
  - 放開之後才載入完成：不捲動，展開的提示還在。
  - 手指正在滑動頁面：不被打斷，也不多捲。真的觸控滑動只有 Chromium 送得出來，WebKit 略過。
  - 鍵盤按住空白鍵與 Enter：放開後有作用，焦點不動，不捲動。
  - 單元測試 `tests/press-kept.test.tsx` 10 項：另含頁面被捲動、按鈕被移除、只能捲整數 px 的瀏覽器、沒有「正在載入」時不做任何事，以及首頁也會用到的 `part-alone.tsx` 不帶這段程式。
- **其他延後載入的部分沒有這個缺陷**：SQL、資料庫、機器學習、UML、元件設計的部分沒有「正在載入」，檔案到齊之前瀏覽器留在原來的頁面，顯示之後按鈕位置沒有再變（DB05、DB08、DB11、ML05、DL05、SA08、DSY05；Chromium 桌機與 WebKit 手機各一次）。
  - WEB10 不同：檔案還沒到就顯示頁面，WebKit 手機約 2.6 秒後最後一個按鈕下移 20 px。修正前的建置就有，屬於網頁預覽，沒有在這裡改，已轉給 UX 線。
- **大小**：每一堂課（448 頁）的 JavaScript 多 876 B（gzip 355 B），12 頁實驗頁多 815 B（gzip 374 B）；首頁、島嶼、區域與課程列表頁 0。沒有多任何檔案或請求，CSS 不變。前後兩份靜態輸出用同一個 main 建置。
- **限制，照實記錄**：
  - **頁面捲不了那麼多時，仍然會掉**：視窗比頁面高才會這樣。終端機實驗頁在 1440×3200 px 時按鈕還是移動 16–20 px，1440×4200 px 時約 790 px，連結都沒有打開；1440×1000 px 移動 0 px，有打開。
  - 沒有按著的時候，下面的內容照樣會往下移，和以前相同。
  - 手機尺寸是用桌機瀏覽器模擬的，**未在真機驗證**。安裝版的 Safari 與 Firefox 沒有測。
- **完整檢查**（同步 main `7f70e31c` 的 `65e9fd92`，之後只改文件）：TypeScript 0；ESLint 0 errors、12 warnings（和 main 相同）；Vitest 375 個檔案 8,744 passed、0 failed、19 skipped；發布前檢查、一般建置、靜態建置與內容檢查都通過。
  - 瀏覽器：`press-kept`、`terminal-files`、`part-failure`、`steady-notes`、`case-board-hydration`，`next start` 與靜態輸出各 301 passed、1 skipped、0 failed（Chromium 桌機與手機）；WebKit 的 `press-kept` 各 20 passed、2 skipped。
  - 上面「每項重複 4 次」與 396 次的量測，是在同步 `7f70e31c` 之前的 `8e949783`（main `14a1442f`）做的；中間只多了 #282（預覽高度與「選單」按鈕），沒有動到這裡的程式。同一個提交另跑相關的瀏覽器測試，兩種建置各 522 passed。
  - Firefox 在這台 Mac 上打不開，沒有跑。
- **合併與正式站**（2026-12-16）：#284 → main `91129344`。main 的完整 E2E 3,172 passed、322 skipped、0 failed，`terminal-files.spec.ts:186` 桌機與手機都通過（coordinator 提供）。正式站 `/version.json` 為 `91129344` 時（colo LAX），SA01、LNX02、CICD11 與終端機實驗頁，Chromium 桌機、Chromium 手機與 WebKit 手機尺寸，「緊接在下面」與「頁面最底」各 3 次，共 72 次都有作用，按鈕移動 ≤ 1 px。
  - 第一次跑時有許多次沒有按到：量測腳本太早擋住檔案，連那一頁自己的檔案也擋住了。按到的每一次都有作用；腳本改成等那一頁的檔案到齊再擋，重跑後是上面的 72 次。

### AG-4：AG15–AG18（2026-12-21，批次 166，和批次 165 同一個 PR，505 → 509）

- 新的引擎四個，都是純函式：`team.ts`、`approval.ts`、`gates.ts`、`exposure.ts`。沒有改 LLM 線的引擎；`guardrail-sim` 由兩種能力共用。
- **審稿後改正的內容**：AG15 補上最長的請求為什麼不超過 12,000；AG16 改了起始規則的說法，不再說退費無法復原；AG17 的身分證字號格式寫錯（是一個字母加九個數字），並說明和 LLM18 的差別；AG18 對共用頁的說法前後不一，並補上「整理好的欄位，值仍然可能被動過手腳」。
- **coordinator 審閱後改正的內容**：AG15 三處、AG16 一處、AG17 三處（家屬代為取消改成「櫃台已核對過授權」）、AG18 兩處；AG16–AG18 不再提到還沒發布的課號。
- AG22 也在這個分支上，還沒登記，要等 AG19–AG21。

| 檢查（同步 main `834094fa`、改完審閱意見之後；批次 165 與 166 一起） | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；ESLint 10 個警告（未使用的變數） |
| 課程、AG、LLM、GEN、ML、世界與路由的 Vitest | 122 個檔案跑過；5 項還寫著舊句子，更新後重跑相關的 51 個檔案，3,289 項通過、444 項略過 |
| `agent-lessons`、`terminal-files`（含 LLM-LAZY） | Chromium 桌機、手機各 160 項通過 |
| `agent-lessons`，AG10–AG18 | 手機 WebKit、桌機 Firefox 各 17 項通過 |
| `lesson-lists`、`curriculum`、`navigation`、`catalog-accordion` | Chromium 桌機 168 項通過 |
| `lesson-lists` 與 200% 文字（AG1x） | 手機 Chromium 87 項通過 |
| 發布前檢查（555 頁的建置與執行）、私有題庫外洩掃描 | 通過 |

- **LLM-LAZY**：Agent 引擎和語言模型引擎共用的函式搬到 `src/lib/vectors.ts`、`passages.ts`、`retries.ts`、`shares.ts`，原來的檔案照舊匯出；`tests/agent-lazy.test.ts` 防止 Agent 引擎再引入語言模型的引擎。
- **忙碌時的逾時，照實記錄**：同步之前跑 77 個檔案時，`tests/ml-capability.test.ts` 有一項超過 5 秒；單獨跑 24 項通過。沒有放寬時限。
- **已知、沒有改的**：AG10 的表格在 320 px 時，工具名稱（例如 `search_docs`）會折成兩行，內容完整。

- 沒有驗證：真機、螢幕閱讀器、慢速網路。

### AG12 的時序圖與練習（2026-12-21，+0）

- **原本的缺口**：AG12 用網路能力，`agent-lessons` 只查到它的測驗；`network-protocol` 只查預覽頁。課程頁上的 3 張時序圖與 5 題練習沒有固定的瀏覽器測試。
- **現在**：`e2e/agent-lessons.spec.ts` 用鍵盤把每張圖走到底、按 Home 回第一步，每題練習拒絕常見錯誤、接受引擎算出的答案，主控台沒有錯誤。
- **結果**：Chromium 桌機與手機、手機 WebKit、桌機 Firefox 通過。在測試副本裡拿掉 Home 鍵、讓任何答案都算對，測試兩次都失敗。
- **`lesson-lists` 每次交付前都要跑**：#352 漏跑它，被完整 E2E 抓到 24 處清單編號沒有空間，修正後才合併。

### AG-5、AG-6 與 GEN-8、GEN-9：AG19–AG25、GEN17–GEN20（2026-12-21，批次 167、168，接在 #351 之後，509 → 520）

- 計畫的最後 11 堂。新引擎只有 AG19–AG24 用的幾個（`src/lib/agent/`）；GEN18、GEN20 用 D7 管線，AG25 用既有的六個探索器。
- **審稿後改正的內容**：GEN20 提到作者的檔案與另一課的內部說法；AG25 同一個探索器放了兩次（識別碼重複）。
- **瀏覽器抓到的版面問題**：成本表的數字在格子裡被拆成兩行，320 px 時步驟欄只剩一個字寬；記憶表的天數也被拆開，來源與下場兩欄同樣只剩一個字寬。現在數字不拆，表格在自己的框裡捲動。
- **計畫裡不再有大綱課**，所以原本拿真實大綱課當例子的測試改用測試資料：`tests/world-outlines.test.ts` 讓三堂課回到大綱狀態，跑真正的目錄、導覽、路線與驗證程式。規則沒有減少，只有例子換了。
- **coordinator 審閱後改正的內容**：前九堂 24 點、AG25 與 GEN20 共 13 點。最重要的是 AG25 原本說「改收件地址」由第四關接住，其實沒有一關接住；現在照實寫，並列為上線前要補的事。
- `load-gates`（每一課的文字與水合前的狀態）曾在 #351 漏跑，被 CI 抓到 AG13 的反引號；現在列入登錄課程後必跑的清單。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤 |
| 完整的 Vitest（改完審閱意見的版本） | 565 個檔案，12,323 項通過、996 項略過（6 個檔案），0 失敗 |
| 建置 | 552 頁 |
| `gen-closing`（新）＋ `agent-lessons` ＋ `terminal-files`（按需載入） | Chromium 桌機、手機各 186 項通過 |
| `gen-closing` ＋ `agent-lessons` | 手機 WebKit、桌機 Firefox 各 59 項通過 |
| `case-analysis` ＋ 200% 文字（`large-text`） | Chromium 桌機 642 項通過 |
| `navigation`、`sql`、`case-analysis`、`curriculum`、`catalog-accordion`、`island-interactions`、`regional-world` | Chromium 桌機通過（`curriculum` 也跑手機） |

- 沒有驗證：真機、螢幕閱讀器、慢速網路。完整的 E2E 由 CI 執行。

### AG-3：AG10–AG14（2026-12-21，批次 165，接在 #350 之後，500 → 505）

- 新的引擎只有 AG10 的多輪檢索（`src/lib/agent/rounds.ts`）；它讀 `src/lib/llm/retrieval.ts`，沒有改那個檔案。AG12 沿用網路場景的時序圖。
- **審稿後改正的內容**：AG10 的探索器有重複的標點和沒有翻譯的 `table:`；課文補上「8 題全對是因為規則由課程寫好」。
- **coordinator 審閱後改正的內容**：AG10 七處，最重要的是查證出處的程式現在也比對句子裡的數字；AG11、AG13、AG14 各一處。

| 檢查 | 結果 |
|---|---|
| TypeScript、會列出課程的檔案與 AG、LLM、GEN 的 Vitest（疊在 #346 上） | 0 個錯誤；143 個檔案，3,688 項通過、4 項略過（既有） |
| `agent-lessons`、`lesson-lists`、`curriculum`、`navigation`、`catalog-accordion`（疊在 #346 上） | Chromium 桌機 196 項通過；手機跑前兩份，106 項通過 |
| `agent-lessons`（疊在 #346 上） | 手機 WebKit、桌機 Firefox 各 28 項通過 |
| 200% 文字，AG10–AG14（疊在 #346 上） | 手機 Chromium 5 項通過 |
| 發布前檢查（540 頁的建置與執行）、私有題庫外洩掃描 | 通過 |

- 沒有驗證：真機、螢幕閱讀器、慢速網路。AG13 的 Python 只在本機的 3.15 跑過，CI 會用自己的版本再跑。

### AG-2：AG03–AG09（2026-12-21，批次 164，接在 #346 之後，482 → 489）

- 七堂在 2026-12-17 寫好；這次是發布前的重新檢查。審稿者沒有參與撰寫，先不看答案做完 56 題，和答案全部一致，再逐段挑錯。
- **審稿後改正的內容**：AG07 說 D16 教過拓樸排序，其實是 A14；AG07 的 109 秒沒有說明怎麼加總；AG04 練習七第 1 題有兩個說得通的答案；AG05 的表沒有寫「60 人」；AG09 的兩個空格有兩種讀法；另有幾句說得太絕對。
- **審稿提到、沒有改的**：多數測驗的正確選項比其他選項長，不讀課文也容易猜。這是全站測驗共有的現象，不在這一批處理。
- **瀏覽器抓到的版面問題**：Agent 探索器與設計題的條件清單，項目符號落在外面看不到，全部改成放得下記號的樣式。
- 課號要連續是發布規則，AG10–AG14 在下一批。

| 檢查 | 結果 |
|---|---|
| TypeScript、會列出課程的 77 個 Vitest 檔案 | 0 個錯誤；2,815 項通過、4 項略過（既有） |
| `agent-lessons`（每個設定按一次、恢復、常見錯誤被擋、完成紀錄重新整理後仍在） | 桌機與手機 Chromium、手機 WebKit、桌機 Firefox 各 19 項通過 |
| `curriculum`、`navigation`、`catalog-accordion` | Chromium 桌機 90 項、手機 87 項通過（3 項略過） |
| 其他 16 份依目錄取課的測試 | Chromium 桌機、手機各 358 項通過；各 1 項失敗就是上面的清單，修正後通過 |
| 200% 文字，AI 代理島 | 手機 Chromium 9 項通過 |

同步 main `9bc3137b`（#346，含 LLM18–LLM20）並改正 coordinator 的七點審閱意見之後，重跑：

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤（12 個既有的警告） |
| 會列出課程的檔案，加上 AG、LLM、GEN 的 Vitest | 139 個檔案，3,606 項通過、4 項略過（既有） |
| `agent-lessons`、`lesson-lists` | Chromium 桌機、手機各 97 項通過 |
| `agent-lessons` | 手機 WebKit、桌機 Firefox 各 19 項通過 |
| `curriculum`、`navigation`、`catalog-accordion` | Chromium 桌機 90 項通過 |
| 200% 文字，AG01–AG09 與 LLM18–LLM20 | 手機 Chromium 12 項通過 |
| 發布前檢查（535 頁的建置與執行）、私有題庫外洩掃描 | 通過 |

- **整合時抓到的問題**（#350 第一次完整 E2E，桌機與手機各 7 項）：AG 課為了 `cosine` 下載整份 `src/lib/llm/embedding.ts`。`dot`、`norm`、`cosine` 搬到 `src/lib/vectors.ts`，算法不變、測試沒有改；建置後 `terminal-files.spec.ts` 桌機與手機 240 項全部通過。
- 沒有驗證：真機、螢幕閱讀器、慢速網路。完整的 Vitest 與 E2E 由 CI 執行。

### OPS-12 到 OPS-17：OPS15–OPS20，AI 工程與 MLOps 島完成（2026-12-21，批次 158、159，482 → 488）

- **OPS15 上線後評估管線**、**OPS16 AI 成本最佳化**、**OPS17 AI 系統安全與法規遵循**（批次 158）：只用標準函式庫的 Python，共 18 支範例、15 題程式練習。**OPS18 AI 系統事故應變**、**OPS19 SLO 與容量規劃**、**OPS20 綜合專題**（批次 159）：另有儀表板、錯誤預算、發布模擬與終端機。每課 8 題。沒有新的引擎。
- **OPS17 的法規內容待專業人士審閱**：課文寫明不是法律意見；只談原則，不寫條號、金額與日期；寫官方網站的名稱，不連到外部網站（P1-44）。
- **OPS15 的用語和 LLM20 相同**：離線評估、線上評估、人工標註、一致率、任務評估集、95% 範圍。OPS15 不用翻轉率。
- **共用程式的改動只為 OPS20**：同時有 Python 與終端機的課，課程頁以前不會畫出終端機（`lesson-page.tsx`、`database-lesson.tsx`）；`schema.ts` 只准這座島的 `challenge-stages` 課這樣搭配，其他課照舊被擋，有負向測試。
- **這次抓到的兩項測試假設**，課程沒有錯：`navigation.spec.ts` 還寫這座島「部分開放」；`terminal-files.spec.ts` 假設用探索器的課都有探索練習，OPS19 沒有。後者改成：有練習才要有練習的程式，沒有練習就不能有。
- **coordinator 審閱後改了 15 處**（發布前）。和程式有關的都先重現再改：
  - OPS15 `ops15-x-plan` 的參考解答，會在人數剛到齊的那一天說「前一天」就可以看。改成整天都加完才判斷，加一筆測資；舊的解答會被這筆測資擋下。
  - OPS19 原本假設 4 台在每小時 15,000 次以內達到目標，和 0.5 秒的目標不合。用課文的模擬、換 20 組種子重跑：15,000 次有 15 組超過 0.5 秒，14,000 次是 0 組。改成 14,000 次，週次與練習的數字跟著重算。
  - OPS19 `ops19-x-order` 的參考解答，小幅下降時會印出 `-0`。改用 `round`，加一筆測資。
  - OPS18 範例的 `valid()`，`topics` 是清單或 `null` 時會當掉。改成先確認它是物件。
  - 其餘是課文：引用別課的說法照原文改（OPS16、OPS18、OPS20）、OPS15 兩邊的評分方法、OPS17 的法規用語改成中性。
  - 改完之後重跑：TypeScript 與 ESLint 0 個錯誤；完整 Vitest 11,092 項通過、996 項略過、0 項失敗；`ai-capstone.spec.ts` 與六堂的畫面在五種瀏覽器設定共 50 項、文字 200% 30 項，全部通過。下表其他幾列是審閱之前跑的，這次只改課文與測試，沒有重跑。
- 從乾淨的目錄重跑登錄指令稿，結果和審閱之前的版本相同。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤（既有的警告不變） |
| 完整 Vitest（登錄後，`2bb3b38a` 加六堂；`e85af1d5` 加六堂與文件再跑一次，結果相同） | 11,091 項通過、996 項略過（這台 Mac 沒有 Java、科學運算套件與 PyTorch，由 CI 執行），0 項失敗 |
| `ai-capstone.spec.ts`（新） | 桌機與手機 Chromium、桌機與手機 WebKit、桌機 Firefox 各 4 項通過：OPS18 與 OPS20 的表格、發布計畫、告警擋下每個常見錯誤並接受參考解答；OPS20 的終端機只用鍵盤做完；六個關卡、測驗與進度 |
| 六堂各看一次（同樣五種瀏覽器） | 1280、768、390、320 px 沒有左右捲動；主控台沒有錯誤；沒有失敗的請求，也沒有往外的請求與外部連結 |
| 320 與 390 px、文字 200%（六堂，同樣五種瀏覽器） | 30 項通過 |
| 其他 36 份 E2E（桌機與手機 Chromium，建置沒有開試煉與 3D 原型的旗標） | 1,681 項通過、21 項依設計略過；4 項失敗是上面的兩項假設各兩次，改正後通過 |
| 靜態網站建置與 `static-site.ts` | 通過：沒有頁面連到外部網站 |
| `trials:preflight --build` | 通過 |
| 初始 JavaScript（和加入之前比較 509 頁） | 每一頁的 JavaScript 與 CSS 大小不變；HTML 差 −688 到 1,314 bytes，是課程清單與完成的島嶼卡片 |

- 沒有驗證：真機、螢幕閱讀器、慢速網路。完整的跨瀏覽器 E2E（WebKit、Firefox 全部檔案）沒有跑完。

### LLM-4d：LLM25 大型語言模型島綜合專題（2026-12-21，批次 163，＋1，島嶼 25／25）

- **沒有新引擎**：檢索、檢查請求、評分與成本是 4 支 Python 範例真的算的；回答是課程錄好的，沒有錄過就停下來，不會編一個。沒有接上真的模型，藍圖的成果在島嶼文件標「部分達成」。
- **登錄規則**：只有活動是 `challenge-stages` 的語言模型課可以同時用三種能力；其他活動、少了探索器、第四種能力都會被拒絕（`tests/llm-capability.test.ts`）。
- **三邊互相核對**（`tests/llm25-facts.test.ts`）：課文、探索器與程式的輸出是同一份文件、同十題、同樣的回答與同樣的結果（7、8、9 題）。4 支範例與 2 題練習的解答在兩種雜湊種子下輸出相同，只用標準函式庫。
- **島嶼完成後**，原本把它當「未完成」例子的測試改成完成；導覽測試的「還沒有頁面」改用 GEN20。
- **頁面**（正式建置；桌機淺色、深色、Playwright WebKit 的模擬 iPhone 13、375 px、320 px 加 200% 文字）：5 頁次、235 項全部通過。

### LLM-4c：LLM24 LLM 應用評估（2026-12-17，批次 162，＋1）

- **引擎的測試**（`tests/llm-golden.test.ts`）：三種錯誤、修好與弄壞、必過的題目、平均與 p95、每答對一題的成本；資料不一致會被拒絕。課文的數字由引擎重算（`tests/llm24-facts.test.ts`），操作在 `tests/golden-dom.test.tsx`。
- **看畫面改的地方**：句子清單的圓點原本在內容框外面，手機上會被切掉；`lesson-lists.spec.ts` 抓到，LLM24 與 LLM25 都修好了，重跑通過。
- **頁面**：同樣五種畫面，5 頁次、250 項全部通過。

### LLM-4b：LLM22 推論與 KV Cache、LLM23 模型量化（2026-12-17，批次 161，＋2）

- **引擎的測試**：有沒有快取的結果用一個小型注意力真的算過；批次排程、推測解碼的公式與抽籤（`tests/llm-inference.test.ts`）；FP16 和 Python 的 `struct` 核對、BF16 和 32 位元的位元樣式核對（`tests/llm-quantize.test.ts`）。課文的數字由引擎重算（`llm22-facts`、`llm23-facts`）。
- **看畫面改的地方**：LLM22 兩張表在手機上看不到最後幾欄，改用較短的詞；改完後在 375 px 再看過，全部看得到。
- **頁面**：同樣五種畫面，10 頁次、555 項全部通過。

**LLM21–LLM25 同步 main `9bc3137b`（482 堂）之後的檢查**（2026-12-21，`978f1f2b`；之後只改了文件）：

- TypeScript 與 ESLint 0 個錯誤（12 個既有警告）；建置、release preflight（略過 1 項：Runtime route probe）與題庫洩漏掃描通過。
- 完整 Vitest：11,009 項通過、996 項略過、0 項失敗。本機沒有 NumPy、pandas、scikit-learn 的環境，那些教材程式由 CI 執行。
- 受影響與必跑的 E2E（正式建置，Chromium 桌機與手機，1 個 worker，負載 6–11）：645 項通過、11 項略過、0 項失敗。完整 E2E 由 coordinator 在整合 PR 上跑。
- 五個新頁面在五種畫面共 25 頁次、1,255 項，沒有錯誤。
- 初始 JavaScript（未壓縮）：37 頁完全相同；既有 482 個課程頁檔名改變、總大小相同（差 0 位元組）。
- 同步前的導覽測試有 3 項失敗，是測試還把這座島當成「部分開放」，改正後通過。
- 沒有驗證：真機、真正的 Safari、Firefox（這個環境開不起來）、螢幕閱讀器、慢速網路。

### LLM-4a：LLM21 微調與 LoRA（2026-12-17，批次 160，＋1）

- **沒有微調語言模型**：課文第一段就寫明。頁面真的訓練的是一張 8 × 8 的數字表；PEFT 與 TRL 的步驟標明沒有執行過，附查證日期與版本。藍圖的成果在島嶼文件標「部分達成」。
- **引擎的測試**（`tests/llm-adapter.test.ts`）：梯度用數值差分核對；第 0 步和原本的權重完全相同；合併和分開計算的結果相同；改變是秩 2 時秩 1 學不會。
- **課文的數字由引擎重算**（`tests/llm21-facts.test.ts`），畫面的操作在 `tests/adapter-dom.test.tsx`。
- **操作時間**：正式建置、Chromium、375 px、CPU 放慢 4 倍，從按下到表格換完，最久 45 ms（上限 200 ms）。
- **頁面**（桌機淺色、深色、Playwright WebKit 的模擬 iPhone 13、375 px、320 px）：5 頁次、215 項全部通過。之後只改了一句文字、一張表不拆行和預留高度，沒有重跑。
- 沒有驗證：真機、真正的 Safari、Firefox、螢幕閱讀器。同步後的完整檢查寫在 LLM-4b 一節最後。

### GEN-7、AG-1：GEN16、AG01、AG02，AI 代理島開放（2026-12-21，批次 157，同步 main `ee646183`，476 → 479）

- **GEN16 視覺語言模型**：3 支 Python 範例、2 題程式練習、3 個互動練習、6 題。**AG01 Agent 架構**：6 個互動練習、8 題。**AG02 LLM 作為推理核心**：4 個互動練習、8 題。AI 代理島是第 29 座、也是最後一座開放的島；沒有任何島還是「規劃中」。
- **重跑的原因**：2026-12-17 的瀏覽器檢查被中斷，不算完成，這次從頭跑。當時的完整 Vitest（3,138 項通過）保留作參考；這次的完整一次由 CI 執行。
- **這次抓到、已修正的三件事**：
  1. AG01「資料表最後的改變」的項目符號落在清單外面，看不到。改用放得下記號的樣式。
  2. `ml-lessons.spec.ts` 的名稱表少了 GEN16 新探索器的兩個檢視，發布後 main 的完整測試會失敗。
  3. AI 代理島沒有逐課的瀏覽器測試。新增 `e2e/agent-lessons.spec.ts`：從目錄取課，每個設定都按一次再恢復，常見錯誤要被擋、正確答案要通過，讀完並全對後重新整理仍是「已完成」。之後的 AG 課一發布就會檢查。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤（12 個既有的警告） |
| 相關的 Vitest | 所有會列出或計算課程的 77 個檔案，2,794 項：兩份名單沒有更新（`python-capability` 少了 GEN16、`model-capability` 假設自己的活動排在最後），第一次送出 PR 之後才發現，補上後通過 |
| `agent-lessons`、`ml-lessons` 的 GEN16 | 桌機與手機 Chromium、手機 WebKit、桌機 Firefox 各 8 項通過 |
| 200% 文字，全部課程 | 手機 Chromium、手機 WebKit、桌機 Firefox 各 505 項通過 |
| `curriculum`、`navigation`、`catalog-accordion`、`phone-controls`、`explorer-hydration` | Chromium 手機 172 項、桌機 175 項通過 |
| 其他 18 份依目錄取課的測試 | Chromium 桌機 325 項、手機 326 項通過；各 1 項失敗就是上面第 1 件，修正後通過 |
| 初始 JavaScript（未壓縮，和 main 比較 508 頁） | 每個課程頁多約 1.5 KB，是新探索器的載入入口與樣式名稱；探索器的程式只有用到的課會下載 |

- **島嶼開放後的畫面**（390 與 1280 px）：首頁、`/learn`、`/curriculum`、`/regions/ai` 的數字都由目錄計算（7 座島、119／160 堂），沒有空的「規劃中」區塊；AI 代理島的封面載入正常，課綱裡沒有 3D 場景的入口；主控台沒有錯誤。
- 沒有驗證：真機、真正的 Safari、螢幕閱讀器、慢速網路。

### LLM-3e、LLM-3f：LLM18–LLM20（2026-12-21，批次 155、156，同一個 PR，同步 main `ee646183`，476 → 479）

- **LLM18 幻覺與安全、LLM19 偏好對齊**（批次 155）：兩份回答的比較、四道檢查的誤擋與漏擋、獎勵怎麼改變回答的機率、兩位標註者；6 個探索器、6 個練習、16 題。
- **LLM20 LLM 評估**（批次 156）：兩個模型做同一批 20 題（95% 範圍、成對比較、拿掉公開題），評審在兩種順序下的選擇（翻轉率、一致率）；3 個探索器、3 個練習、8 題。
- **引擎的測試**：護欄的四種門檻、獎勵最佳化的公式與窮舉核對、Wilson 範圍（端點的定義；40 題時窮舉所有分數，平均覆蓋 94%～96.5%）、符號檢定用列舉全部情況核對、評審的計數。
- **數字由引擎重算**：三份 `tests/llm1[89]-facts.test.ts`、`tests/llm20-facts.test.ts`；LLM20 的 20 題答案也在測試裡各自算一次。LLM18 的測試會掃描有沒有能照抄的攻擊文字與法規用語。
- **示意資料**：訊息、分數、獎勵、標註、模型的回答與評審的選擇都由課程撰寫，沒有呼叫或訓練任何模型，畫面都寫明。
- **看畫面改的地方**：LLM18 的結果表在手機上不再把「正確」拆成兩行；各探索器的預留高度改用量到的值。
- **三個新頁面**（正式建置；桌機淺色、深色、Playwright WebKit 的模擬 iPhone 13、375 px、320 px）：15 頁次、660 項全部通過，包含每個設定與恢復、每個練習的錯誤與正確答案、測驗全錯與全對、溢出與主控台。
- **同步 main `ee646183` 之後重跑**（1 個 worker，同一台 Mac 有其他工作，負載 4～7）：型別、ESLint（0 個錯誤、12 個既有警告）、建置、release preflight、題庫洩漏掃描通過。
- **E2E**（正式建置；Chromium 桌機與手機）：629 項通過、11 項略過、0 項失敗：清單、窄頁面、導覽、課程、文字表格、案例分析、區域世界，加上 LLM18–LLM20 的 200% 文字（main 的較嚴版本，九種字級）、選擇題寬度與晚載入等檔案。完整 E2E 不在這裡跑，由合併者啟動。
- **三個新頁面再看一次**：15 頁次、665 項。被標出的 10 項都是「沒有恢復按鈕」：LLM18 的兩個比較畫面只有選提示的按鈕，沒有設定可以恢復，和 LLM08 相同，不是錯誤。
- **完整 Vitest**（2 個 worker）：10,740 項通過、996 項略過、0 項失敗。略過的比批次 152–154 多，因為重開機後本機沒有重裝 NumPy／pandas／scikit-learn 的環境：那些教材程式由 CI 的 `ml-python` 執行，這個 PR 也沒有加入 Python 程式。
- **初始 JS**：和 main `ee646183` 比較，37 頁完全相同；476 個課程頁各多 52 位元組，因為共用的樣式名稱表多了 `phrases` 與 `barRange`。
- 沒有驗證：真機、真正的 Safari、Firefox、螢幕閱讀器、慢速網路。
- **正式站驗收**（2026-12-21，`/version.json` 在檢查前後都是 `9bc3137b`）：LLM18–LLM20 在同樣五種畫面共 15 頁次、665 項，沒有找到頁面錯誤。標出的 10 項都是 LLM18 的兩個比較畫面「沒有恢復按鈕」，那裡只有選提示的按鈕，不是錯誤。

### LLM-3b、LLM-3c、LLM-3d：LLM12–LLM17（2026-12-17，批次 152、153、154，同一個 PR，同步 main `9d22b7be`，470 → 476）

- **LLM12 結構化輸出、LLM13 函式呼叫基礎**（批次 152）：五份輸出與受限解碼、六個步驟的工具呼叫；6 支範例、4 題程式練習、4 個練習、16 題。
- **LLM14 RAG 檢索增強生成、LLM15 向量檢索**（批次 153）：圖書館小幫手、單層的鄰近圖；6 支範例、4 題程式練習、4 個練習、16 題。
- **LLM16 文件切塊與索引、LLM17 混合檢索與重排序**（批次 154）：三種切法、四種排法；6 支範例、4 題程式練習、4 個練習、16 題。
- **引擎的測試**：只支援一部分的 JSON Schema，沒支援的關鍵字會被拒絕，不會默默放過；受限解碼不會卡住，也不會繞圈；被拒絕的工具請求不會執行；切塊在各種設定下不會遺失任何一個字，也不會超過上限；鄰近圖的 recall@k 和全部比一遍的結果對照；RRF 與餘弦都有手算的例子。
- **數字由引擎重算**：六份 `tests/llm1[2-7]-facts.test.ts` 核對課文、表格與「常見的錯」；18 支範例與 12 題練習的解答都在本機真的執行過（只用標準函式庫）。
- **示意資料**：向量來自課程的小詞典，重排序的分數與回答由課程撰寫，畫面都寫明。LLM15 只走一層的圖，不是完整的 HNSW。
- **看畫面改的地方**：檢索結果的段落在手機上不再被擠成窄欄；各探索器的預留高度改用量到的值。
- **六個新頁面**（正式建置；桌機淺色、深色、Playwright WebKit 的模擬 iPhone 13、375 px、320 px）：30 頁次全部通過，包含每個設定與恢復、每個練習的錯誤與正確答案、測驗全錯與全對、溢出與主控台。
- **E2E**（同步 main `9d22b7be` 之後的正式建置；Chromium 桌機與手機，2 個 worker，負載 20～31）：729 項通過、11 項略過、0 項失敗：和批次 151 相同的檔案，加上 LLM10–LLM17 的大字體。
- **比較嚴的 200% 文字**（`fix/large-text-all` 的 `8baca69d`，九種字級、320 與 390 px、按鈕不能被裁掉；合在本機的試驗副本，沒有併進這個分支）：LLM01–LLM17 的 34 項通過；LLM12–LLM17 的每個設定與練習在 320 px 各按一次，208 項通過。
- **完整 Vitest**（同步後，2 個 worker，負載 10～24）：10,966 項通過、708 項略過；`explorer-hydration-dom` 的一項與 `world-review` 的 `beforeAll` 逾時，當時同一台 Mac 還在跑別的測試。兩個檔案單獨重跑，225 項全部通過，逾時的那一項用了 2.6 秒（上限 5 秒）。上限沒有改。
- **初始 JS**：和 main `9d22b7be` 比較，37 頁完全相同；470 個課程頁各多 84 位元組，因為每個課程頁都載入的樣式名稱表多了 `cut`、`edge`、`pick`、`sentences` 四個名稱。
- 沒有驗證：真機、真正的 Safari、Firefox、螢幕閱讀器、慢速網路。LLM17 的結果表格在手機上要左右捲動才看得到最後兩欄。

### LLM-3a：LLM10 提示工程、LLM11 上下文與對話管理（2026-12-17，批次 151，同步 main `40ce9904`，468 → 470）

- **LLM10**（`prompt-lab`；45 分，初級，沒有 Python）：1 個兩份回答的比較、2 個提示版本的探索器，3 個練習、8 題。**LLM11**（`token-explorer` 與 `python-code`；55 分，中級）：1 個對話裁切、1 個提示快取的探索器，3 支範例、2 題程式練習、3 個練習、8 題。
- **引擎的測試**：版本比較的「變好」與「變差」有方向，同一版和自己比沒有任何改變；四種裁切的做法在各種大小下都不會超過上限；快取只讀開頭完全相同的部分，並和逐字比對的另一種寫法一致。
- **數字由引擎重算**：`tests/llm10-facts.test.ts` 與 `tests/llm11-facts.test.ts` 核對課文、表格與「常見的錯」；LLM11 的程式在本機真的執行過。提示與回答都由課程撰寫，頁面沒有送出任何請求。
- **看畫面改的地方**：並排的長條在手機上從同一個位置開始，這也改變已上線的 LLM07；清單型的練習寫明答案的格式，這也改變 LLM03 與 GEN08。這三課在五種畫面重新檢查過。
- **清單答案的比對**：每一種查詢都寫明答案怎麼比（數字、文字、有順序或沒有順序的清單），少寫一種 TypeScript 就不會通過。
- **ML22 `ml22-e-nested`、ML13 `ml13-e-bias` 縮短**：見 [ML1C](../curriculum/ML1C_PYTHON_CI_TIME.md) 最後一節。
- **檢查**：TypeScript 0 錯誤、ESLint 0 錯誤（12 個既有警告）、建置成功、preflight（含建置檔）通過、洩漏掃描乾淨，受影響的單元測試通過。完整 Vitest 在同步這個 main 之前跑過一次，內容包含這一批與批次 152（`6be668a4`，2 個 worker，約 20 分鐘）：10,768 項通過、699 項略過、0 項失敗；同步後的完整一次由 CI 執行。
- **兩個新頁面**（正式建置；桌機淺色、深色、Playwright WebKit 的模擬 iPhone 13、375 px、320 px）：555 項檢查全部通過，包含每個設定與恢復、每個練習的錯誤與正確答案、測驗全錯與全對、溢出與主控台。
- **E2E**（同步後的正式建置，Chromium 桌機與手機，2 個 worker，負載 7～17）：705 項通過、11 項略過、0 項失敗：`terminal-files`、`phone-controls`、`part-failure`、`load-gates`、`press-kept`、`select-height`、`choice-width` 裡語言模型的項目，`lesson-lists`、`narrow-page`、`explorer-hydration`、`navigation`、`curriculum`、`drift-quality`、`text-tables`、`case-analysis`、`regional-world`、`reduced-motion`，以及 LLM03、LLM07、LLM10、LLM11、ML13、ML22 的大字體。沒有新的自訂編號清單。
- **初始 JS**（和 main `40ce9904` 比較 505 頁，未壓縮）：既有的頁面大小都沒有改變，只多兩頁。兩個新探索器在語言模型的入口檔裡，有探索器的課才會下載。
- 沒有驗證：真機、真正的 Safari、Firefox、螢幕閱讀器、慢速網路。

### LLM-2c：LLM08 指令微調與聊天模型、LLM09 使用 LLM API（2026-12-16，批次 143，從 main `24568b6b` 開始，461 → 463）

- **LLM08**（`llm-explorer` 的新活動 `prompt-lab`；50 分，進階）：1 個兩份回應、2 個聊天模板、1 個指令資料集的探索器，3 個練習、8 題，沒有 Python。**LLM09**（`prompt-lab` 與 `python-code`；60 分，初級）：1 個呼叫與費用、1 個重試時間軸的探索器，4 支範例、2 題程式練習、2 個練習、8 題。
- **引擎與畫面的測試**：串流與一次收完，在三種上限下的文字、停止的原因、用量與費用都相同；放棄時顯示最後一個錯誤，不出現「成功」；按過所有按鈕都沒有送出請求，也沒有輸入欄位；使用者打的標記不會變成標記。
- **數字由引擎重算**：`tests/llm08-facts.test.ts` 與 `tests/llm09-facts.test.ts` 核對課文與表格；範例與練習的程式真的執行過，網址只有 `api.example.com`，金鑰都是明顯的假值。
- **看畫面改的地方**：兩份回應在手機上是上下排，課文不再說「左邊、右邊」；資料表的欄名不換行；載入說明的高度改用量到的值。
- **順便修好的舊問題**：取樣探索器的「恢復預設設定」沒有還原「上文」選單（LLM01、LLM07、GEN01、GEN02），在 LLM07 的正式站驗收時發現。測試在修正前失敗。
- **學習路徑 L（AI 基礎設施）60／60**：`src/content/world/paths.ts` 用 `planning-data.json` 的課程清單與每堂課的發布狀態算出來，LLM09 是最後一堂。`tests/world-paths.test.ts`（「keeps path A to the 60 complete lessons…」）與 `e2e/navigation.spec.ts` 核對。
- **檢查**：TypeScript 0 錯誤、ESLint 0 錯誤（12 個既有警告）、建置成功、preflight（含建置檔）通過、洩漏掃描乾淨。完整 Vitest（2 個 worker，約 18 分鐘）：10,339 項通過、699 項略過、1 項失敗；失敗的是 `ui-capability.test.ts` 抄寫的活動清單少了 `prompt-lab`，補上後這份檔案全部通過，沒有再跑一次完整的。
- **E2E**（正式建置，Chromium 桌機與手機，2 個 worker，負載 10～17）：697 項通過、11 項略過、0 項失敗：`lesson-lists`、`narrow-page`、`navigation`、`curriculum`、`text-tables`、`case-analysis`、`regional-world`、`reduced-motion`、`explorer-hydration`，LLM01–LLM09 的大字體，以及 `terminal-files`、`phone-controls`、`load-gates`、`press-kept`、`select-height` 裡語言模型的項目。沒有新的自訂編號清單，`UNMARKED` 不用改。
- **兩個新頁面**（Chromium、Playwright WebKit 的桌機淺色、深色、模擬 iPhone 13、320 px 加文字 200%；Firefox 沒有手機）：638 項檢查全部通過，包含每個設定按鈕與恢復、每個練習的錯誤與正確答案、測驗全錯與全對、溢出、主控台與回應。
- **初始 JS**（和 main `24568b6b` 比較 498 頁，未壓縮）：既有 461 個課程頁各多 673 bytes，是兩個探索器的載入入口與樣式名稱；其餘 37 頁相同，只多兩頁。探索器的程式只有用到的課會下載。
- **LLM06、LLM07 正式站驗收**（`/version.json` 前後都是 `24568b6b`；同樣的瀏覽器與畫面）：9 個練習的正確答案都通過，19 個錯誤答案都被擋，測驗正確，沒有溢出、主控台錯誤或失敗的回應。616 項裡 22 項沒過，都是上面「上文」選單的問題。
- 沒有驗證：真機、真正的 Safari、螢幕閱讀器、慢速網路。這台機器沒有 Java，Java 範例由 CI 執行。

### LLM-2b：LLM06 規模法則與運算預算、LLM07 解碼策略與取樣（2026-12-16，批次 142，同步 main `e59d6d77`，459 → 461）

- **LLM06**（`ml-explorer` 的新活動 `scaling-budget`；50 分，進階）：4 個規模與預算探索器、4 個練習、7 題。**LLM07**（`llm-explorer`；55 分，中級）：2 個 beam search、2 個取樣、3 個重複懲罰與停止的探索器，5 個練習、7 題。都沒有 Python 程式。
- **引擎的測試**：寬度夠大的 beam search 和窮舉所有句子的第一名相同；寬度 1 和既有的 greedy 逐步相同；分數差不到 10⁻⁹ 又會決定誰留下的資料會被拒絕。規模的公式和手算的小例子相同；兩種算式的指數與對數都用 `strict.ts`。
- **LLM06 的審查條件有測試**：前兩名的損失差不到 0.001 時，查詢直接丟出錯誤；不夠的大小寫「預算不夠」且不畫點；全部不夠時有說明。
- **數字由引擎重算**：`tests/llm06-facts.test.ts` 與 `tests/llm07-facts.test.ts` 核對課文、表格、測驗與「常見的錯」。
- **看畫面改的地方**：beam search 的「最後的排名」原本編號超出清單左邊 12 px，看不到；各句的長條起點也沒有對齊。這種清單要按到最後一步才出現，逐頁的清單檢查看不到，所以 `e2e/lesson-lists.spec.ts` 另加一項（修正前失敗）。
- **改動的共用檔案**：四個一行的小函式從 `llm-explorer.tsx` 搬到 `llm-words.ts`，行為沒有改。解碼探索器自己一個檔案，`e2e/terminal-files.spec.ts` 確認只有顯示它的課會下載。
- **同步 main `e59d6d77` 之後**：TypeScript 0 錯誤、ESLint 0 錯誤（12 個既有警告）、受影響的單元測試 898 項通過、建置成功、preflight（含建置檔）通過、洩漏掃描乾淨。E2E（Chromium 桌機與手機，2 個 worker）226 項通過：兩個新頁面與 LLM04、語言模型探索器只在用到的課下載、手機欄位 16 px、探索器載入、`lesson-lists`、`narrow-page`、LLM01–LLM07 的大字體。
- **同步前的完整 Vitest**（4 個 worker）：10,219 項通過、699 項略過、1 項逾時（`terminal-e34-nodes` 的「a week of a crash-looping Deployment」，上限 5 秒，結束時負載 19）；單獨重跑 10 項全部通過，時限沒有改。**同步後沒有再跑一次完整 Vitest**，由 CI 執行。這台機器沒有 Java，Java 範例由 CI 執行。
- **同步前的必跑 E2E**：`navigation`、`curriculum`、`case-analysis`、`lesson-lists`、`text-tables` 549 項通過、3 項略過。`regional-world` 40 項通過、8 項略過、2 項失敗：同一項（`/world/cs?stress=glb`）在桌機與手機等 3D 地圖靜止時超過 30 秒，當時負載 36～39；負載 5 時單獨重跑，兩項都通過（16.3 秒、19.2 秒），時限沒有改。除了 `lesson-lists`，這些在同步後未重跑。
- **初始 JS**（正式建置，和 main `e59d6d77` 比較 496 頁，未壓縮）：既有 459 個課程頁各多 306 bytes，是解碼探索器的載入入口與兩個樣式名稱；其餘 37 頁相同，只多兩頁。探索器本身的程式只有用到的課會下載。
- **畫面**：兩頁在 1280、375（深色）與 320 px（文字 200%）沒有水平溢出，也沒有主控台錯誤。未驗證：真機、Safari、Firefox、螢幕閱讀器。

### LLM-2a：LLM04 用 Transformer 做語言模型、LLM05 預訓練目標與資料（2026-12-16，批次 141，同步整合分支 `cf780b15`，456 → 458）

- **LLM04**（`python-code` 用 NumPy，加 `ml-explorer`；60 分，中級）：6 個詞的小模型，從 token 到 logits、因果遮罩、答案往後錯開一格、逐 token 生成，最後比較 GPT 類與 BERT 類的題目、遮罩與用途。3 個探索器、4 支範例、2 題程式練習、3 個練習、8 題。
- **LLM05**（`python-code` 標準函式庫，加 `llm-explorer`；60 分，中級）：兩種出題方式、交叉熵與困惑度、清理與去重、資料污染。1 個斷詞探索器、4 支範例、2 題程式練習、3 個練習、8 題。
- **沒有 PyTorch，也沒有訓練**：`deep` 的課程清單沒有改，`dl-python` 沒有新工作。小模型的權重是課程手寫的，課文與探索器都寫明沒有訓練過。
- **沒有改引擎與共用元件**：沿用 DL16–DL18 的兩種探索器。第一版有一個猜「被蓋住的詞」的小模型，機率看起來像訓練結果，審查後拿掉，改用課程編的點單張數。
- **同一組權重，三處對得上**：「喝」的注意力（0、1、0）、六個分數與機率，在程式、區塊探索器與自注意力探索器一致；拿掉遮罩時，換掉最後一個 token 會改變每個位置的 logits。
- **數字都由引擎重算**：`tests/llm04-facts.test.ts` 與 `tests/llm05-facts.test.ts` 用探索器的引擎算出課文、表格、測驗與「常見的錯」裡的數字。寫作時抓到三個手抄的錯（損失 0.154 應為 0.155、1.941 應為 1.940、練習的錯誤答案 0.028 應為 0.015），都已改正。
- **程式真的執行**：`tests/python-capability.test.ts` 在本機用鎖定的 NumPy 執行 LLM04 的範例與練習解答，輸出與頁面上相同；畫面的 0.733／0.144（有遮罩）與 0.32／0.647（不遮）和程式印出的 0.73／0.14、0.32／0.65 一致。
- **LLM04 的 4 支範例有自己的驗證程式**（`tests/support/python-checks/LLM04.ts`，不在網站裡）：用一次算一個位置的另一種寫法重算整個區塊；換掉或拿掉後面的字，前面的 logits 不變，拿掉遮罩就會變；一次算四題和分四次算相同；抽樣的次數符合機率。會印出 0 的兩支各寫明為什麼不會變成 −0。
- **完整 Vitest**（同步後的內容，本機 4 個 worker）：10,863 項，10,112 項通過、699 項略過、52 項失敗。其中 3 項是 LLM04 真的缺驗證程式與 0 的說明，已補上並通過；另外 49 項都是逾時（當時平均負載 35～95，多個 Session 同時在跑），沒有一項是內容或數字不同。這台機器沒有 Java，Java 範例由 CI 執行。
- **逾時的重跑**（時間上限都沒有改）：有失敗的 7 份檔案用 2 個 worker 重跑（負載 21～28），52 項裡 50 項通過，剩 DL25 的單課驗證與 `ml14-x-tune`；`python-science` 另有 7 項第一次通過、這次超過 5 秒。改用 1 個 worker 時負載仍在 20 以上，還有 7 項逾時；負載降到 14 以下後全部通過（`ml14-x-tune` 36 秒，其餘 1～3 秒），main `9018916a` 的同樣項目時間相近。
- **同步 main `251fdfb8`（#299）與治理文件 `e371aef9` 之後**：TypeScript 0 錯誤、ESLint 0 錯誤（12 個既有警告）、建置成功、洩漏掃描乾淨；受影響的單元測試 8 份 131 項通過；`curriculum`、`navigation`、`catalog-accordion` 的 E2E 170 項，167 項通過、3 項略過。其餘 E2E 是同步前跑的，同步後未重跑。
- **必跑 E2E**（正式建置，Chromium 桌機與手機，2 個 worker）：`navigation`、`curriculum`、`regional-world`、`lesson-lists`、`text-tables`、`case-analysis` 602 項，587 項通過、11 項略過、4 項失敗。4 項都是 `regional-world` 等 3D 畫布或按鍵逾時，負載約 40；負載降到 24～34 後，同樣的兩項在 main 與這個分支的建置都通過，另外兩項單獨重跑也通過。語言模型課與課綱、島嶼相關的 142 項：130 項通過、12 項略過。`large-text` 的其餘課程未重跑。
- **初始 JS**：既有 493 頁和 main `251fdfb8` 逐頁相同，只多兩頁。
- **看畫面改的地方**：課文說的遮罩選項、步驟名稱與權重寫法改成和畫面一樣；LLM05 的處理順序改成和程式一樣（先去掉完全相同的，再過濾）。
- **正式站驗收**（2026-12-16，`/version.json` 前後都是 `faa8168c`；Chromium 與 Playwright WebKit，各有桌機淺色、桌機深色、模擬 iPhone 13 淺色與深色、320 px 加文字 200%）：兩堂各 3 題練習的錯誤答案都被擋、正確答案都通過；觀念測驗全錯是 0／8、重做全對是 8／8；LLM04 的程式輸出都在頁面上，探索器的 0.7326／0.1437（有遮罩）與 0.6472／0.3195（不遮）和課文一致；兩堂都能只用鍵盤做練習並交卷。抽查 DL18 通過；FE05、LLM04、DL18 都沒有下載語言模型探索器。沒有橫向溢出、主控台錯誤或失敗的回應。
  - FE05 在 WebKit 模擬手機有一次 30 秒內沒有載入完成；之後再開 24 次都在 0.7～2.1 秒內完成，沒有重現，原因不明。
  - 沒有驗證：真機、真正的 Safari、Firefox、螢幕閱讀器、慢速網路、「複製」按鈕。文字 200% 是放大根字級模擬的。

### LLM-LAZY：語言模型探索器只在用到的課下載（2026-12-16，`perf/llm-lazy`，同步 main `a4785842`，454 堂，+0）

- **做法**：`llm-lazy.tsx` 分開載入四種元件（斷詞、取樣、向量空間的探索器，以及練習），程式都在 `llm-explorer.tsx` 一個檔，只有 6 堂用到的課才下載：LLM01、LLM02、LLM03、GEN01、GEN02、GEN08。載入失敗時有原本的重試提示。
- **先失敗的測試**：`tests/llm-lazy.test.ts` 4 項，改動前 2 項失敗；`e2e/terminal-files.spec.ts`、`press-kept.spec.ts`、`part-failure.spec.ts` 加入語言模型的案例。
- **初始 JS**（正式建置，旗標開啟，與共同起點 `325b2ba0` 比較 490 頁，未壓縮）：453 個課程頁每頁少 33,440 bytes（例如 932,263 → 898,823）；其餘 37 頁相同；沒有一頁變大。6 堂用到的課，這些程式改成之後才下載。
- **等待時的高度**：在 320–2,200 px 的 7 種寬度量 6 堂課，取每一種的最小值再往下取整：斷詞 865 → 860、取樣 887 → 880、向量空間 1,005 → 1,000、練習 188 → 180。
- **檔案晚到 2.5 秒**：在頁面上量 104–176 個位置，移動 0 px；到達前探索器的文字可讀，鍵盤可用，沒有橫向捲動或主控台錯誤；沒有 JavaScript 時文字也可讀。
- **按住下面的按鈕，檔案同時到達**：WebKit 手機、Chromium 手機與桌機、Firefox 桌機，6 堂課，直接開啟與按連結進來，共 48 次：全部按到，移動最多 0.92 px（上限 1 px）。當時機器的平均負載約 15，沒有重跑。WebKit 是 Playwright 的版本，不是真的 iPhone。
- **畫面與改動前相同**：11 堂課（6 堂用到的、5 堂沒用到的）、375 與 1,280 px，每個元素的位置、大小與樣式，以及整頁圖片都相同。
- **測試**：`press-kept`、`part-failure`、`terminal-files`、`load-gates` 四份 E2E 285 項通過、1 項略過（原有的略過：手指滑動只在手機跑）；TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個原有的警告）；22 個相關單元測試檔 1,157 項通過。以上都在 `325b2ba0` 加上這個改動執行；之後同步 `a4785842`（OPS07），只重跑 TypeScript 與四份延遲載入的單元測試（70 項通過），建置、量測與 E2E 未重跑。
- **正式站檢查**（2026-12-16，`/version.json` 前後都是 `9018916a`，Chromium 桌機與 Playwright 的 WebKit 手機尺寸，不是真的 iPhone，0 項失敗）：
  - LLM01、LLM02、LLM03、GEN01、GEN02、GEN08 的 18 個探索器都載入；28 個練習各交一次常見的錯（被擋下）與一次參考解答（通過）；沒有主控台錯誤或左右捲動。
  - 抽查的 F01 與 UX01 沒有下載語言模型探索器的程式檔；上面 6 堂都有下載。
  - DL25 排隊探索器的單位已經是「段」，畫面上沒有「張」。

### TERMINAL-PREFETCH：側欄的課等終端機好了才先取（2026-12-16，`perf/terminal-prefetch`，同步 main `24568b6b`，461 堂，+0）

- **做法**：有終端機的課程頁，側欄「課綱目錄」裡的課程連結先不預先下載。終端機好了、它的檔案下載失敗、等了 15 秒或離開頁面，就照常開始。頁首、側欄的其他連結、上一堂／下一堂照舊。沒有改 Next 全站的預先下載行為。終端機實驗頁（`/learn/linux-terminal`）不在範圍內。
- **先失敗的測試**：
  - `tests/links-wait.test.tsx`（9 項）：沒有等待時 7 項失敗；另外兩項（沒有終端機的頁面、終端機的檔案已經有了）確認不會多等。涵蓋失敗、15 秒、離開頁面、好幾個終端機，以及等待前後是同一個連結、焦點不動。
  - `e2e/links-wait.spec.ts`（6 項）：扣住各部分的檔案，看真正的請求。對 main `9018916a` 的建置，Chromium 桌機與手機共 12 項失敗 10 項，通過的 2 項是「沒有終端機的頁面照常先取」；加上修改後全部通過。終端機還沒到時按側欄的課，照樣打開。
- **兩種建置**（Chromium 桌機與模擬手機）：`links-wait` 在 `next start` 與靜態輸出各 12 項通過。同步後一起重跑：`next start` 跑 `links-wait`、`terminal-files`、`navigation`、`press-kept`、`exercise-hydration`、`part-failure`，加上整份 `lesson-lists`，445 項通過、3 項略過；靜態輸出跑前四個，267 項通過、3 項略過。都是 0 失敗（同步 `24568b6b` 之後的結果）。
- **WebKit**（靜態輸出，桌機與模擬手機）：`links-wait`、`navigation`、`press-kept`、`exercise-hydration` 60 項通過、20 項略過。直接開啟的 5 項不能在 WebKit 執行（攔不住已預先載入的檔案），從連結進入的一項兩種尺寸都通過。
- **沒有終端機的頁面，請求不變**：9 頁（5 堂課、課綱、實驗列表、首頁、AI 區域）× 桌機與手機，各自在 main `e59d6d77` 與修改後的靜態站開 5 次，比對全部請求。18 種情況有 17 種沒有 main 沒出現過的請求；剩下的一種是桌機的 `/learn`，5 次裡有 1 次多兩個首頁的重複請求。同步前在兩邊各開 20 次，都是 2 次，所以是原有的波動。
- **大小**：沒有任何一頁多載入檔案。每堂課多 619 B（gzip 248 B），實驗與區域頁多 446 B（gzip 180 B），首頁與島嶼頁不變。
- **單元測試**：同步 `e59d6d77` 時相關的 97 個檔案、1,763 項通過；同步 `24568b6b` 後重跑直接相關的 13 個檔案，694 項通過。TypeScript 0、ESLint 0 errors（12 個既有警告）。
- **慢速網路的時間**（2026-12-16，本機靜態站，Chromium，1.6 Mbps、150 ms、CPU 放慢 4 倍；main `e59d6d77` 與修改後 `8cebeb50` 逐輪交錯，量到「可以使用」為止，毫秒，9 輪的中位數）：

  | 頁面 | main | 修改後 | 差 |
  |---|---|---|---|
  | Linux 終端機課，直接開啟，桌機 | 8,280 | 6,746 | −1,534 |
  | 同上，手機版面 | 8,196 | 6,663 | −1,533 |
  | Linux 終端機課，從連結進入，桌機 | 3,717 | 3,721 | +4 |
  | 同上，手機版面 | 4,209 | 3,841 | −368 |
  | Kubernetes 終端機課，直接開啟，桌機 | 8,313 | 6,816 | −1,497 |
  | 沒有終端機的課，直接開啟，桌機 | 2,218 | 2,221 | +3 |
  | 同上，手機版面 | 2,222 | 2,219 | −3 |
  | 沒有終端機的課，從連結進入，桌機 | 104 | 104 | 0 |

  - +3、+4 ms 在各輪的散布之內（同一頁各輪相差 14–30 ms）。直接開啟終端機課的三種情況，每一輪都是修改後較快。
  - **變晚的一項**：側欄看得到的課全部先取完的時間。直接開啟終端機課 7.0–7.3 → 9.2–9.3 秒；手機版面從連結進入 1.6 → 4.8 秒。先取的數量相同，沒有終端機的課不變。先取完之前按側欄的課照樣能開啟，只是那一次要當場下載，見下一項。
  - **終端機還在下載時按側欄的課**，從按下到新課的標題出現（毫秒，main 與修改後交錯各 5 次的中位數，負載 3.9–7.3；60 次按下時終端機都還沒好）：

    | 打開頁面後多久按 | 哪一課 | main | 修改後 | 差 |
    |---|---|---|---|---|
    | 桌機，3 秒 | 看得到的第一課 | 899 | 1,317 | +418 |
    | 桌機，3 秒 | 看得到的最後一課 | 1,105 | 1,527 | +422 |
    | 桌機，5 秒 | 第一課 | 1,071 | 708 | −363 |
    | 桌機，5 秒 | 最後一課 | 1,256 | 804 | −452 |
    | 手機版面，3.5 秒 | 第一課 | 987 | 1,100 | +113 |
    | 手機版面，3.5 秒 | 最後一課 | 1,476 | 1,221 | −255 |

    太早按會慢約 0.4 秒；晚一點按反而較快。
  - **沒有改善的**：TERMINAL-LAZY 讓慢速網路從連結進入終端機課由 0.24 變成 3.67 秒（見下一節的正式站紀錄），這次桌機沒有改善（3,717 → 3,721 ms）。
  - 量了 10 輪，第 1 輪和別的測試重疊，所以不算；加回去，表中的數字最多差 2 ms。負載 1.7–3.9。從第 2 輪起，其他測試程式只在一小段時間出現過（約 10 秒）。
- **沒有涵蓋**：Firefox 沒有執行（本機無法啟動），沒有真機。上面是本機的數字，正式站的 HTTP/2、HTTP/3 排序不同。

### TERMINAL-LAZY：終端機引擎只在有終端機的頁面下載（2026-12-15，`fix/terminal-lazy`，同步 main `718b2aec`，435 堂，+0）

- **先失敗的測試**：`tests/terminal-lazy.test.ts` 沿著 import 檢查課程頁與實驗頁，對修改前的程式失敗，列出 10 條帶進模擬 Shell 的路徑；`tests/terminal-lab-dom.test.tsx` 與 `e2e/exercise-hydration.spec.ts` 的終端機實驗一項，在加上停用之前都失敗。
- **途中找到的兩個問題，都在同一個 PR 修正**：
  - 終端機實驗在程式載入前按 Enter，瀏覽器會送出表單並重新載入頁面，指令不見。完整 E2E 的 `navigation.spec.ts`（Linux Terminal Simulator）因此在桌機與手機各失敗一次。修改前的版本在檔案很慢時也會這樣。
  - 第一版讓實驗頁用了課程頁的樣式檔，建置因此重新分組：每一堂課多下載約 3 KB，首頁多載入 338 條規則。改成實驗頁用自己的樣式後，460 頁的規則與順序都和修改前相同（實驗頁多一條）。
- **量測**（正式建置，Chromium 逐課第一次開啟，main `60d27a5b` 的 433 堂，壓縮後的傳輸量，中位數，1 KB＝1,000 bytes）：
  - 初始 JS 每一堂 938 → 307 KB；360 堂沒有終端機的課，傳輸總量 1,492 → 867 KB，請求數 77 → 76。
  - 73 堂終端機課的傳輸總量 1,478 → 1,498 KB，每堂多 4–34 KB（中位數 21 KB），請求數 79 → 80；CLS 都是 0。
- **首次操作**（本機，限速模擬 1.6 Mbps、150 ms、CPU 放慢 4 倍，每格 10 次，中位數）：直接開啟終端機課 5.8 → 8.3 秒，**約晚 2.5 秒**；從課綱按連結 0.6 → 4.5 秒（改成按下後才下載引擎）；沒有終端機的課 5.8 → 2.5 秒。不限速時，直接開啟沒有明顯差別，從連結進入約多 0.3 秒。原因是頁面較早可以操作，Next 預先下載其他課時和引擎搶頻寬。把 HTML 裡引擎的 preload 改成高優先序只回到 7.9 秒，沒有採用；後續另列 TERMINAL-PREFETCH。
- **網路紀錄**：`e2e/terminal-files.spec.ts` 讀取頁面要過的每一個程式檔，比對終端機原始檔獨有的句子，涵蓋 81 堂沒有終端機的課與三種預先下載；修改前失敗，修改後通過。380 個沒有終端機的頁面全部跑一遍，下載終端機程式的從 379 頁變成 0 頁。句子不能是字母表或一排連字號這類字串：TypeScript 編譯器裡也有，會誤報。
- **還沒驗證**：終端機的跨版本檢查（舊頁面、新部署），要等下一次引擎有改動的部署。
- **正式站**（#265 合併為 main `09428dec` 並上線，2026-12-15，由 coordinator 量測）：
  - 切換期間造訪 48 次、251 個請求，沒有缺檔。
  - 舊頁面：部署前開好 SA06 與 DB01，扣住它們的延遲檔案（`40hs3f62jb6yz.js`、`3mx46o28i0o_3.js`），切換後 90 秒才放行。兩個檔都回 200，互動區全部啟用，沒有頁面錯誤；新版的頁面已經不再引用這兩個檔。三頁用到的 24 個舊檔內容都沒有變。
  - 第一次開啟的 JS 傳輸量（桌機 Chromium，各 3 次，中位數）：F05 990 → 363 KB、DB01 1,010 → 382 KB、SA06 1,078 → 451 KB、DL09 1,037 → 409 KB、A14 1,062 → 435 KB；終端機課 LNX03 989 → 991 KB、KUB08 990 → 990 KB。
  - **慢速網路的首次操作**（2026-12-16，1.6 Mbps、150 ms、CPU 放慢 4 倍，桌機 Chromium，5 輪的中位數；前後 `/version.json` 都是 `c0bcfb03`，機房 SJC，負載 1.6–3.3）：

    | LNX07 | 可以輸入 | 第一個指令的結果 | 傳輸量 | 請求 |
    |---|---|---|---|---|
    | 直接開啟 | 9.09 秒 | 9.18 秒 | 1,534 KB | 86 |
    | 從課綱按連結（按下之後） | 3.69 秒 | 3.76 秒 | 670 KB | 12 |

    不限速時，直接開啟 1.74 秒（結果 1.82 秒），從連結 0.38 秒（結果 0.45 秒）。
  - **修改前後**：正式站沒有修改前的版本，所以用本機的靜態站比（`60d27a5b` 與 `f3716037`，同樣的慢速條件，4 輪交錯）：直接開啟 5.79 → 8.26 秒，從連結 0.24 → 3.67 秒，和上面〈首次操作〉的 5.8 → 8.3 秒一致。
  - 第一組量到第 4 輪時，網站因 #309 換版，整組重量；上面是重量的結果。
- **互動**：73 堂、269 題的參考解答在頁面上逐題輸入並檢查，Chromium 269／269、WebKit 269／269，沒有頁面或主控台錯誤，焦點留在輸入框。只用鍵盤操作、檔案失敗一次再按「重新整理頁面」，兩種瀏覽器都正常。
- **完整檢查**（隔離副本，這台 Mac）：
  - 在 main `e4037289`（435 堂）加上這個 PR 的程式，隔離副本重跑：tsc 0；ESLint 0 errors（12 個既有警告）；兩份產生的文件檢查 0；Vitest 340 檔、7,862 項通過、19 項略過；兩種建置與各自的檢查都通過。之後同步的 #263、#264 只改測試與文件，網站程式沒有變。
  - 瀏覽器測試（Chromium，桌機與手機尺寸，正式建置）：
    - 同步 #260 之前（`60d27a5b`，433 堂）跑了 31 個相關檔案：2,529 項通過、20 項略過、1 項失敗，是已知的 MOB13（主控台訊息，#263 已修）。
    - 同步之後（435 堂）跑 11 個會受影響的檔案：860 項通過、3 項略過、**1 項失敗**：`navigation.spec.ts` 的「AI 群島入口」（桌機）。
    - 最後的 commit（含 #263、#264）再跑 `steady-notes`、`text-tables` 與 `terminal-files`：296 項全部通過，MOB13 也通過。
  - **那一項失敗是既有問題，不是這個 PR 造成的**：錄影裡，按下連結之後頁面約 4 秒沒有任何動作，之後才開始換頁，超過測試的 5 秒。前後都有首頁 3D 地圖的繪圖訊息，推測是它啟動時佔住瀏覽器，沒有再往下查。機器很忙時（負載 14–24）各重複 224 次，修改前（433 堂）失敗 25 次，修改後失敗 15 次，所以修改前就會發生。沒有改那個測試。
  - 435 堂的建置再量一次每一頁的請求：初始 JS 與傳輸量的中位數都和 433 堂時相同，382 個沒有終端機的頁面都沒有下載終端機的程式。
- 沒有涵蓋：Firefox 在這個環境無法啟動；沒有用真機，也沒有實際聽過螢幕報讀器。

### P0：DevOps 探索器只在用到的課下載（2026-12-15，`perf/devops-lazy`，最後同步 main `c018246f`，441 堂，+0；下面的大小與時間量於 439 堂）

- **先失敗的測試**：`tests/devops-lazy.test.ts` 沿著 import 檢查課程頁，修改前列出 5 條通到 `src/lib/devops` 的路徑。`e2e/terminal-files.spec.ts` 加上 DevOps 的檔案：沒有用到的課不要任何一個，有用到的課只要自己的探索器。
- **途中找到的問題**：元件改成按需載入後，它的樣式檔排到最後，和課程頁同權重的規則會改成它贏。在 `devops-lazy.tsx` 先引入那個樣式檔就回到原來的先後；462 頁的規則與順序都和修改前相同。
- **第二個問題**：部署模擬為了三個小函式引入 `check.ts`，而它檢查每一個階段的題目，練習框也需要它，所以 CICD10、CICD13、CICD15 會下載兩份。三個函式原文搬到 `rollout-check.ts`，和其他階段的做法一樣；新的單元測試在搬之前失敗。這三堂因此各少約 21 KB，KUB13、KUB15 因為檔案重新分組各多約 10 KB。
- **量測**（正式建置，Chromium 逐頁第一次開啟，main `b7514e2a` 和這個 PR 各建置一次，439 堂，傳輸量的中位數，1 KB＝1,000 bytes）：

  | | 初始 JS | 第一次開啟的全部 JS | 傳輸總量 | 請求數 |
  |---|---|---|---|---|
  | 沒有 DevOps、沒有終端機（361 堂） | 308 → 259 KB | 358 → 309 KB | 864 → 816 KB | 76 → 76 |
  | 終端機課（67 堂） | 308 → 259 KB | 971 → 927 KB | 1,499 → 1,456 KB | 80 → 81 |
  | DevOps 課（5 堂） | 308 → 259 KB | 341 → 334 KB | 875 → 870 KB | 66 → 68 |
  | DevOps＋終端機（6 堂） | 308 → 259 KB | 971 → 969 KB | 1,507 → 1,511 KB | 72 → 76 |

  - 每一堂課的初始 JS 約少 49 KB（未壓縮 979 → 819 KB）。
  - 有 DevOps 的 11 堂，傳輸總量有 8 堂變少（1–15 KB），**3 堂變多**：CICD15 +9 KB、KUB13 +21 KB、KUB15 +30 KB。練習框與探索器共用的引擎在兩邊的檔案裡各有一份，用到的探索器越多，重複越多。
  - 下載 DevOps 程式的頁面：沒有 DevOps 也沒有終端機的 381 頁，從 381 頁變成 0 頁。67 堂終端機課與終端機實驗仍有一個 5.8 KB 的檔案，因為終端機的 Kubernetes 用到滾動更新的規則（`rollout.ts`）與指標序列（`series.ts`）。
  - **OPS5 引擎讓每一堂課多的 585 位元組**：沒有終端機、也沒有 DevOps 的 361 堂不再下載。終端機課還有其中在 `rollout.ts` 的部分，包含在上面的 5.8 KB 裡。
- **到第一個可以操作的時間**（本機，每格 10 次，中位數；慢速是 1.6 Mbps、150 ms、CPU 放慢 4 倍）：

  | | 不限速 | 慢速 |
  |---|---|---|
  | DevOps 課，直接開啟 | 147 → 169 ms | 2.64 → 2.58 秒 |
  | DevOps 課，從課綱按連結 | 61 → 328 ms | 0.21 → 0.39 秒 |
  | 沒有 DevOps 的課，直接開啟 | 107 → 114 ms | 2.51 → 2.29 秒 |
  | 沒有 DevOps 的課，從課綱按連結 | 35 → 34 ms | 0.09 → 0.10 秒 |
  | 終端機課，直接開啟 | 276 → 281 ms | 8.33 → 8.13 秒 |

  從連結進入 DevOps 課**變慢約 0.2–0.3 秒**：探索器改成按下後才下載，這段時間顯示「正在載入」。從連結進入的數字是等課綱頁的先取都完成後才按；前一輪用 `networkidle` 等待，沒有確實等完，慢速時量到 0.66 → 1.06 秒。不限速時量的那幾次機器較忙，直接開啟相差 22 ms 以內不當成變慢。
- **正式站，慢速網路**（2026-12-16，條件與 TERMINAL-LAZY 的正式站紀錄相同：5 輪，`c0bcfb03`，SJC，直接開啟）。正式站沒有修改前的版本，所以「修改前 → 修改後」是本機的靜態站（`b7514e2a` 與 `f3716037`，4 輪交錯）：

  | 課 | 正式站：可以操作 | 傳輸量 | 請求 | 本機：可以操作 | 傳輸量 | 請求 |
  |---|---|---|---|---|---|---|
  | 一般課程（`conditionals`） | 3.08 秒 | 673 KB | 77 | 2.49 → 2.27 秒 | 677 → 647 KB | 74 → 75 |
  | CICD15 | 4.22 秒 | 1,566 KB | 74 | 3.45 → 2.86 秒 | 1,549 → 1,593 KB | 68 → 73 |
  | KUB13 | 3.66 秒 | 944 KB | 81 | 2.68 → 2.52 秒 | 913 → 952 KB | 74 → 80 |
  | KUB15 | 4.46 秒 | 1,688 KB | 89 | 3.51 → 2.91 秒 | 1,644 → 1,709 KB | 80 → 87 |

  - 三堂傳輸量變多的課也都較早可以操作。多的 39–65 KB 比上面的表多，因為 `f3716037` 還包含 P0 之後合併的其他修改，不全是 P0 造成的。
  - 不限速時，正式站四堂都在 1.45–1.55 秒；本機修改前後相差 48 ms 以內，CICD15 與 KUB15 較晚（151 → 182、158 → 206 ms）。
- **互動與畫面**：11 堂、55 題在頁面上用鍵盤作答並檢查，Chromium 與 WebKit 都是 55／55（同步 #267 後重跑），沒有錯誤，焦點留在原處。41 個探索器有 40 個可以操作並有反應，另一個（CICD01 的第一份紀錄）只有一次部署可選，前後相同。以下兩項在 `e20af5df` 測過，之後只搬了三個函式、同步 main，沒有重跑：檔案晚 5 秒或缺檔（503）時，其他部分照常，「重新整理頁面」用鍵盤可以恢復。11 堂 DevOps 課與另外 5 頁在 1280 與 375 px 的整頁截圖，兩種瀏覽器各 32／32 相同。
- **`e2e/terminal-files.spec.ts` 的 FE15（手機）在 main 的完整 E2E 超過 30 秒**（run 49524283466），一起修正。時限、重試與涵蓋的課都沒有改：
  - 原因：測試一次捲一個畫面，FE15 在手機約 130 個畫面，CI 上光是捲動就約 25 秒。
  - 網站裡只有連結會在進入畫面時觸發下載，所以改成逐一捲到每個連結，等那個畫面裡所有連結的頁面都先取了再往下，最後到頁底。
  - 不再等 `networkidle`。把瀏覽器放慢 6 倍時，它在 85 個請求只送出 24 個時就已經發生；用它的測試 8 次裡有 4 次一直等不到。改成自己數進行中的請求。
  - **第一版只能在靜態輸出上用，已改正**：它從網址認出「這個連結的頁面已經先取」，而只有靜態輸出的網址會寫出要哪一部分（`/x/__next.….__PAGE__.txt`）。main 的完整 E2E 用 `next start`，網址就是那一頁自己，所以每個連結都白等：coordinator 在本機跑 212 項，170 項失敗。我原本只在靜態輸出上跑過。現在看請求的 `next-router-segment-prefetch` 標頭，兩種建置都有；認不出來時測試仍然失敗。
  - 兩種建置各跑一次（Chromium 在 `next start` 用 `playwright.config.ts`，和 `e2e.yml` 相同；WebKit 用暫時的設定檔）：

    | `terminal-files.spec.ts` | `next start` | 靜態輸出 |
    |---|---|---|
    | 這個 PR，Chromium 桌機＋手機 | 184／184 | 184／184 |
    | 這個 PR，WebKit 桌機＋手機 | 184／184 | 184／184 |
    | main `b32e08fc`（沒有 P0） | 180 項失敗 172 項 | 沒有用這一版重跑 |
    | TERMINAL-LAZY 之前的版本（433 堂） | 174 項失敗 172 項 | 沒有用這一版重跑 |

    第一版在靜態輸出上對 main `b7514e2a` 與同一個舊版本也各失敗 172 項。通過的是不涵蓋那次修改的項目與對照。
  - 和原來的方法比（82 頁、桌機與手機共 164 組，`next start`）：沒有少任何頁面、程式檔或其他檔案，4 組更多，160 組相同。多頁共用的外框只會要一次，記在最先要它的連結名下，所以比較時不看它的網址。第一版在靜態輸出上量到的也是沒有少、105 組更多；連結離開畫面時 Next 會放棄還沒完成的先取，原來的方法在那裡連跑兩次，164 組只有 102 組相同。
  - 手機 FE15 的時間（`next start`，一次跑一項；舊的方法各 4 次，新的正常速度 6 次、其他 12 次，都通過）：

    | 瀏覽器 | 舊的方法 | 新的方法 |
    |---|---|---|
    | 正常速度 | 11.4–12.6 秒 | 4.6–4.9 秒 |
    | 放慢 6 倍 | 38.5–43.7 秒 | 7.5–8.8 秒 |
    | 放慢 10 倍 | 沒有量 | 10.7–11.7 秒 |

    舊的方法在 CI 約 30 秒，在正常速度與放慢 6 倍之間，所以預期新的方法在 CI 不到 10 秒。實際時間要看合併後的完整 E2E。
- **量測工具也有同一個問題，已改正並重量**：它也用 `networkidle`，`/learn` 有一次只記到 12 個請求（應為 60 多個）。上面的數字都是改正後量 460 頁的結果。#265 的結論不變：386 個沒有終端機的頁面，沒有一頁下載終端機的程式。
- **完整檢查**（隔離副本，這台 Mac）：
  - 要合併的版本（`4697b633`，同步 main `c018246f`，441 堂；之後只改文件）：tsc 0；ESLint 0 errors（12 個既有警告）；兩份產生的文件檢查 0；Vitest 366 檔、8,346 項通過、88 項略過；兩種建置與各自的檢查通過。7 個相關的瀏覽器測試檔案（`terminal-files`、`part-failure`、`exercise-hydration`、`explorer-hydration`、`navigation`、`curriculum`、`phone-controls`）在 `next start` 與靜態輸出都是 483 項通過、3 項略過、0 失敗。
  - 前一個版本（`e287b3ae`）的 Vitest 有 8 項超過 5 秒上限（KUB09–KUB12、CICD13 的單獨驗證，5.0–6.5 秒）。那次全部跑了 603 秒，同一台機器上有另一個工作在建置；重跑是 302 秒，全部通過，沒有改上限。
  - 同步 #267 之後（`84842a10`，439 堂）：tsc 0；ESLint 0 errors（12 個既有警告）；兩份產生的文件檢查 0；Vitest 355 檔、8,129 項通過、74 項略過；兩種建置與各自的檢查通過；13 個相關的瀏覽器測試檔案 1,109 項通過、9 項略過、0 失敗。全部頁面的樣式規則與順序和 main 相同。
  - 更早在 `e20af5df`（435 堂）跑過 16 個檔案，包含 `large-text` 與 `text-tables`：1,739 項通過、9 項略過、0 失敗。
  - 同步 #268 之後再跑一次（`b17c7a4f`，439 堂，這次之後只加文件）：上面各項檢查結果相同（Vitest 355 檔、8,129 項通過、74 項略過）；`terminal-files`、`exercise-hydration`、`part-failure`、`navigation`、`curriculum`、`select-height`、`text-tables` 共 429 項通過、3 項略過、0 失敗，包含「AI 群島入口」。樣式規則與順序和 main `f872a836` 相同。
- **沒有涵蓋**：Firefox 在這個環境無法啟動；真機、螢幕報讀器、正式站。

### CLICK-LOST-B：網頁課程的預覽先留好高度（2026-12-15，`fix/preview-heights`，+0）

- **問題**：95 堂有網頁預覽的課，預覽載入後才長到真正的高度，下面的內容一直往下移（中位數 650 px，最多 4,859 px）。按下「檢查」時按鈕如果移走，WebKit 不會送出點按。
- **做法**：伺服器送出頁面時就寫上每個預覽載入完成後的高度。做法、和原方案不同的地方、全部數字與剩下的情況見 [CLICK_LOST_B_PLAN](../planning/CLICK_LOST_B_PLAN.md)。
- **測試**：
  - `tests/preview-heights.test.ts`（122 項）：每個預覽都有量過的高度，內容指紋和現在一樣，樣式的寬度就是量過的寬度，尺寸容器只包住空白元素。忘記重量時失敗，訊息寫出要執行的指令。
  - `e2e/preview-heights.spec.ts`（25 項）：第一次繪製就有預留的高度；預覽長高時按住按鈕；改短、改長、重設；視窗改寬、改窄與轉向；留白不會被讀出來；沒有 JavaScript 時不留空白；八座島各一堂檢查框的外面沒有尺寸容器；可切換寬度的預覽不會誤寫「縮小」。其中十項只記錄每一課還移動多少，門檻最晚 2026-12-22 訂出。
- **測試抓得到真正的錯誤**：改 WEB03 的頁面、改預覽的樣式、從資料檔拿掉一個預覽、加一個沒有列入的共用檔案，測試都會失敗；只改說明文字或註解不會。
- **結果**：`preview-heights.spec.ts` 在手機與桌機的 Chromium、WebKit，以及桌機 Firefox，各 25 項全部通過。載入時 95 課在 Chromium 與 WebKit 移動 0 px（更正：FE11 的 `fe11-x-stream` 在載入 1.5 秒後還會移動，WEBKIT-PREVIEW 已修正，見下一節）；Firefox 沒有量高度，17 課超過 22 px，最多 71 px。一般視窗裡留白超過 100 px 的預覽有 5 個，原因列在方案文件。
- **WEB03「檢查」在手機 WebKit 按 200 次**：200 次都有反應，按鈕移動 0 次。修正前的版本這一輪也都有反應，但有 9 次在按下後移動，最多 1,498 px。
- **載入前後的畫面**（手機 WebKit，WEB03 的「檢查」）：修正前[載入中](../planning/evidence/click-lost-b/web03-loading-before-1.jpg)、[載入完成](../planning/evidence/click-lost-b/web03-loading-before-2.jpg)（正式站，按鈕往下移 1,498 px，畫面變成觀念測驗）；修正後[載入中](../planning/evidence/click-lost-b/web03-loading-after-1.jpg)、[載入完成](../planning/evidence/click-lost-b/web03-loading-after-2.jpg)（按鈕不動）。
- **完整檢查**：
  - 完整的單元測試在 main `aea81946` 為底時跑過：10,065 通過、322 略過、0 失敗。之後同步的 #254、#255、#256 沒有改預覽相關的程式，所以每次只重跑相關的測試。
  - main `b5735f50`（431 堂）為底：TypeScript、ESLint（0 errors）、兩份進度報告、相關單元測試 966 項、三種建置、preflight 與靜態站收尾都通過；首頁、課程總覽與 Design 區的初始 JavaScript 沒有變多。
  - 相關的 E2E（`webcode-lessons`、`preview-focus`、`check-turns`、`exercise-hydration`、`load-gates`、`text-tables`、`part-failure`、`curriculum`、`navigation`、`case-analysis` 等）：手機 Chromium 517 通過、3 略過，桌機 Chromium 520 通過（main `aea81946` 為底）。
  - `preview-heights`、`steady-notes` 與 430 堂的 `large-text` 一起跑：手機與桌機 Chromium 各 487 通過；手機與桌機 WebKit 各 486 通過、1 略過；桌機 Firefox 478 通過、1 略過、**8 失敗**。Firefox 的 8 項都是 `large-text`：F05、F06、F19、A01、SA16、AIF01、DB19、CLD07 有一個輸入框比畫面寬，main `37c0cd72` 的數字相同，是既有的問題（KNOWN_ISSUES）。GEN15 另外在五種瀏覽器設定通過。
  - `large-text` 的「通過」包含 6 堂預期失敗的 FE 課：它們確實過寬，還沒有修。
- **順便改正 200% 文字的測試**（`e2e/large-text.spec.ts`，NARROW-200）：FE 課有時「預期失敗卻通過」，沒有這次改動的 main 也會。
  - 原因一：減少動態效果時，`globals.css` 讓每個屬性有 0.01 ms 的轉場。剛換成兩倍字級的那一刻，429 堂課讀到的都還是原來的大小，兩個畫格後才全部是兩倍。測試有時在那之前就量。
  - 原因二：沒有等網頁預覽跑完，預覽自己的網址列還沒出現（Firefox）。
  - 改正：`browser-input.ts` 的 `drawn()` 等兩個畫格，`e2e/large-text.ts` 用它並確認文字真的是兩倍；`e2e/web-previews.ts` 等預覽跑完。`steady-notes.spec.ts` 的 200% 也改用它。修正前那項確認 17 項全部失敗。
  - 所以 main `aea81946` 的 E2E 報告（2,663 passed）裡，這份測試的通過不能單獨當成「已在放大後量過」的證據。
  - 依據是另外重量的一次：commit `18ce1f2f`（以 `aea81946` 為底，429 堂），手機 Chromium（Playwright 1.64.1），320×568 px。等文字真的變成兩倍（16 → 32 px）後量，再過 1 秒又量一次，兩次結果相同：過寬的只有 FE09 8、FE10 144、FE11 135、FE12 5、FE13 7、FE15 168 px，其他 423 堂都是 0。NARROW-200 的結論不變。
- **同一個原因也讓這份測試自己出過錯**：手機 WebKit 的「還沒載入時…載入後不縮小」在 FE10、FE12、RWD02 失敗。剛啟動的 WebKit 在第一個畫格之前，`<html>` 還有瀏覽器預設的 3 px 框線，預覽窄了幾 px，測試拿窄的高度比寬的高度。
  - 依據：40 個剛啟動的手機 WebKit，第一個畫格起寬度都正確；不減少動態效果時，40 次一開始就正確；桌機 WebKit、手機 Chromium、桌機 Firefox 各 40 次也都正確。所以不會畫給人看到，網站沒有改。未在實機驗證。
  - 改正：先等 `drawn()` 再讀。修正前 6 輪都失敗（每輪 2～3 項），修正後 6 輪都通過。
- **既有的失敗**：`webcode-lessons.spec.ts` 在 WebKit 手機 8 項、桌機 7 項，Firefox 2 項失敗；main `37c0cd72` 失敗的項目相同，**不是已通過**。測試名稱見 KNOWN_ISSUES P1-43。
- **沒有測**：真機、iOS Safari、安裝版的 Safari 與 Firefox；GitHub 的 Linux 字型（由十項記錄測試收集）。

### WEBKIT-PREVIEW：在 WebKit 看得到網頁預覽的錯誤，FE12 的測試跑得完（2026-12-15，`fix/webkit-preview`，+0）

- **兩個問題都是 WebKit 瀏覽器的行為，不是測試環境的問題**。依據：兩個都用不含本站程式的小頁面重現；Chromium 與 Firefox 不會這樣。自動測試的 WebKit 是 Playwright 1.64.1 附的 27.2，手機是 iPhone 13 模擬。
- **iOS 模擬器的 Mobile Safari 也一樣**（iPhone 17、iOS 27.2，2026-12-15 人工看過兩個範例）：正式站 `60d27a5b` 的 WEB08 只顯示「Uncaught Script error.」（[修正前](../planning/evidence/webkit-preview/web08-before-ios-simulator.jpg)），FE12 有 2 個「沒有跑完」（[修正前](../planning/evidence/webkit-preview/fe12-before-ios-simulator.jpg)）。修正後的建置顯示 `TypeError` 與「script.js 第 3 行」（[修正後](../planning/evidence/webkit-preview/web08-after-ios-simulator.jpg)），FE12 三個測試都通過（[修正後](../planning/evidence/webkit-preview/fe12-after-ios-simulator.jpg)）。模擬器不是實機，**實機仍未驗證**。
- **錯誤訊息（P1-41）**：
  - 原因：WebKit 先確認頁面可以讀取腳本的網址，才說出錯誤。用 `srcdoc` 放進框架的頁面，網址是 `about:srcdoc`，一律當成不能讀，只剩「Script error.」。拿掉沙盒也一樣。
  - 一般 `.js` 檔與 TypeScript 檔的差別：後者是模組，WebKit 只在模組載入當下說出錯誤；計時器與點擊裡的錯誤同樣被隱藏。
  - 修正：`src/lib/webcode/frame-page.ts` 先用一個空白框架看錯誤有沒有被隱藏。有的話，再用一個小頁面確認 `data:` 網址的頁面說得出正確的種類與行號，才改用它；不行就維持 `srcdoc`。Chromium 與 Firefox 沒有改變。訊息與行號都是瀏覽器自己給的。
- **FE12（P1-42）**：
  - 原因：框架不在畫面裡時，WebKit 讓接續的計時器從第 11 個起各等 1,000 ms。測試的每一步用一個 0 ms 的計時器，等兩三次就用完 2,000 ms。模擬伺服器有回應，只是還沒輪到。
  - 修正：測試執行時，步驟之間與「還有沒有動靜」的觀察，都改用訊息接續。時間上限沒有改。
  - 修正途中抓到自己的一個錯：接續用的訊息一度被算成頁面自己的動靜，「等不到的東西」因此變成「沒有跑完」。既有的 `webcode-runner` 測試會失敗，已改正，並加了計時器很慢時的同一項檢查。
- **測試（先確認修正前會失敗）**：
  - `e2e/preview-errors.spec.ts`（8 項）：WEB08 兩個、FE02 一個預覽的錯誤種類、內容與行號；學習者自己寫錯的五種情況（載入時、計時器裡、點擊時、自己丟出、語法錯誤）；「檢查」的訊息；FE12 兩個範例三個測試都通過，500 回應有送到；按「執行」不會讓「上一頁」失效。修正前手機與桌機 WebKit 各 7 項失敗（第 8 項是後來加的），修正後五種瀏覽器設定全部通過。
  - `tests/support/webcode-frame-page.ts`（9 項，由 `webcode-runner.test.ts` 執行，CI 的 Chromium 也會跑）、`tests/webcode-frame-page-dom.test.ts`（5 項）：四種寫法的頁面用 `data:` 網址與 `srcdoc` 的結果完全相同；頁面一樣不能連線；計時器很慢時 FE12 仍全部通過；要用哪一種的五種判斷。
- **沙盒隔離實測**（使用者指定的合併條件，2026-12-15；`tests/support/webcode-isolation.ts`，`srcdoc` 與 `data:` 兩種頁面各做一次）：
  - 做法：另開一個網站當課程頁，放進假的文字、Cookie、`localStorage`、`sessionStorage`；另一台伺服器記下收到的每一個要求。學習者的頁面用瀏覽器**自己的**函式（不是 harness 的模擬版）去試，也在自己做出來的空白框架裡再試一次。**標準是伺服器收到什麼，不是程式有沒有丟出錯誤。**
  - 對照組：同一份頁面拿掉沙盒與 CSP，所有嘗試都要成功，否則測試失敗。這樣才知道「擋下來了」不是因為測試寫錯。兩個例外：WebKit 的 `prefetch` 與 Firefox 的 STUN，對照組也沒有送出，所以在那個瀏覽器裡不能說是被擋下來的。

  | 試了什麼 | `srcdoc` | `data:` |
  |---|---|---|
  | 讀 `parent`、`top` 的文件與網址、`frameElement` | 讀不到 | 讀不到 |
  | 讀與寫 Cookie；讀 `localStorage`、`sessionStorage`、`indexedDB`（自己的頁面與空白框架） | 讀不到，網站的 Cookie 沒有多 | 同左 |
  | 19 種連線：`fetch`、XHR、`sendBeacon`、EventSource、WebSocket、圖片、指令稿、模組、動態 `import`、CSS、`@import`、背景圖、字型、影片、`iframe`、`object`、`prefetch`、`preload`、Worker | 伺服器收到 0 個要求 | 0 個 |
  | 14 種離開的方法，都有真的點擊：改 `top`／`parent` 的網址、`_top`／`_parent`／`_blank` 的連結與表單、`window.open`、一般表單、繞過 `submit` 事件的送出 | 課程頁沒有換、沒有新視窗、0 個要求 | 同左 |
  | `postMessage`：錯的代號；代號正確但來自另一個框架 | 檢查與預覽都不採信 | 同左 |
  | 頁面印出的 HTML 與分頁標題 | 只顯示成文字 | 同左 |

  - **`data:` 沒有比 `srcdoc` 多出任何能力**：全域物件、`navigator`、權限政策、來源（`null`）逐項比對，多出來的是空的。Chromium 的 `data:` 頁面反而少了約 300 個（不算安全環境），但 Chromium 不用這條路。沙盒屬性沒有改，仍是 `allow-scripts allow-forms`。
  - **網站的 CSP 沒有放寬**：正式站的回應沒有 CSP 標頭，這個 PR 也沒有加。限制寫在頁面自己裡面。另外確認：`data:` 頁面會沿用網站的 CSP；網站以後如果加上不含 `data:` 的 `frame-src`，WebKit 會退回 `srcdoc`，預覽照樣執行，只是又看不到錯誤內容（有測試）。
  - **網址長度**：718 個預覽裡最長的是 `fe15-x-review-form`，131.7 萬個字元。WebKit 與 Firefox 用 2,710 萬個字元的網址仍完整載入。Chromium 的上限在 190 萬到 910 萬之間，超過就是空白，但它用 `srcdoc`。
  - **故意改壞，測試都會失敗**（11 種，一次改一種）：沙盒多開 `allow-same-origin`、`allow-popups`、`allow-top-navigation-by-user-activation`；CSP 放行 `img-src *`、`connect-src *`、拿掉 `form-action`；`data:` 頁面不帶 CSP；檢查與預覽各自不看訊息來自哪個框架、不看代號。預覽的那兩種一開始沒有抓到：冒充的標題只顯示約 0.1 秒，就被頁面自己的下一次回報蓋掉。測試改成記下預覽顯示過的每一個標題之後，三種瀏覽器各 3 次都抓到。
  - **既有的限制，這個 PR 沒有改變**（KNOWN_ISSUES P1-44）：框架自己換網址、寫在 `<head>` 之前的指令稿、WebRTC 的 STUN 封包仍然送得出去。兩種頁面的結果相同，main 也是這樣。
- **時間上限不會被訊息接續繞過**（`webcode-frame-page.ts` 6 項，`preview-errors.spec.ts` 1 項）：不會結束的迴圈、等一下才開始的迴圈、一直有動靜的測試、等不到的東西，都照原本的 1,500 ms 與 2,000 ms 停下並說明，下一個測試照跑。
  - **這裡抓到這個分支自己的一個錯**：測試把 `Date.now` 換成固定值時（`vi.spyOn(Date, 'now')`，常見的寫法），兩步之間的等待永遠不會結束。main 沒有這個問題。已修正：時間上限改讀瀏覽器自己的時鐘。
  - 同一個修正也關掉兩個 main 就有的漏洞：時鐘被換掉時，2,000 ms 的上限不會作用；不會結束的迴圈停不下來，整個分頁當掉。
- **FE11 晚到的回應**（使用者指定的合併條件；`preview-heights.spec.ts`）：從 `fe11-x-stream` 的預覽一出現，每個畫格都記下預覽下面所有按鈕的位置；確認推薦真的晚了 1.5 秒才到；移動不超過原本的 1 px（Firefox 沿用原本的 22 px）。
  - **換回舊的高度資料（只換這一個預覽），五種瀏覽器設定都失敗**：「提示」移動 189～215 px。第一版測試看的是「執行」「檢查」「重設」，它們在預覽上面，舊資料也會通過；改看預覽下面的按鈕後才有作用。
- **全部網頁課程的比較（WebKit）**：
  - 95 堂課的範例、解答與常見錯誤共 2,841 次執行，`srcdoc` 與 `data:` 各跑一次：25 次（9 堂：WEB01、WEB08、WEB12、WEB15、FE02、FE05、FE08、MOB07、MOB12）的錯誤原本被隱藏，現在全部說得出來。其他只有 3 次不同：2 次是檢查裡引用的同一則錯誤訊息；1 次是 WEB13 的焦點檢查，另外重複 65 次都沒有再出現，原因沒有查到。
  - 718 個預覽的畫面：716 個逐像素相同；另外 2 個是頁面自己在計時，修正前也一樣。
- **預覽高度重量**：改變的有 8 個，見 [CLICK_LOST_B_PLAN](../planning/CLICK_LOST_B_PLAN.md)。FE12 的留白在寬 279 px 以上降到 1 px。順便更正一個量測的漏洞：工具現在會等模擬伺服器最慢的回應（`fe11-x-stream`）。
- **完整檢查**（main `b5735f50`，431 堂為底）：
  - TypeScript、ESLint（0 errors）、兩份進度報告、三種建置、preflight 與靜態站收尾都通過；首頁、課程總覽與 Design 區的初始 JavaScript 沒有變多。
  - 全部單元測試 10,249 通過、322 略過、1 失敗：`ci-gates` 指出新的瀏覽器測試檔不在 CI 有瀏覽器的 job 裡。測試改由 `webcode-runner.test.ts` 執行後，這一項與相關的 177 項都通過。
  - 有網頁預覽的 10 份 E2E：手機 Chromium 380 通過、1 略過；桌機 Chromium 381 通過。
  - 同一組在 WebKit 與 Firefox 有失敗，**修正前的建置失敗的項目相同，不是已通過**：
    - `webcode-lessons` 的失敗就是 P1-43 列的那些：手機 WebKit 8 項、桌機 WebKit 7 項、Firefox 2 項。所以 P1-43 不是這兩個問題造成的，仍待處理。
    - `curriculum` 的 D05、A11／A12（手機與桌機 WebKit）與 A14／A15（手機 WebKit）。
    - `curriculum`「所有完整教材」：WebKit 在第 301 堂起的那一組，離開頁面時中斷的檔案被記成錯誤（本機建置的檔案路徑和正式站不同，測試的過濾規則不認得）；Firefox 在第 241 堂起的那一組，是 WEB03 的字幕檔訊息，3 次失敗 2 次。
  - 合併 main `60d27a5b`（433 堂）之後再檢查：TypeScript、ESLint（0 errors）、相關單元測試 1,306 項、三種建置與 preflight 通過；`preview-errors` 與 `preview-heights` 在五種瀏覽器設定各 33 項通過；`lesson-lists` 與 `webcode-lessons` 在手機與桌機 Chromium 各 211 項通過。
  - 其餘通過：手機 WebKit 354、桌機 WebKit 357、桌機 Firefox 364。200% 文字的 WEB08、WEB15、FE02、FE08、FE11、FE12 在五種瀏覽器設定通過。
  - **補上兩項合併條件、合併 main `09428dec`（435 堂）之後的完整檢查**（2026-12-15）：
    - TypeScript、ESLint（0 errors）、兩份進度報告、全部單元測試 10,434 通過、365 略過、0 失敗；靜態站與收尾、旗標建置與 preflight、一般建置都通過。
    - `preview-isolation`、`preview-heights`、`preview-errors` 在五種瀏覽器設定（手機與桌機的 Chromium、WebKit，桌機 Firefox）各 48 項通過、0 失敗。
    - `webcode-lessons`、`lesson-lists`、`preview-focus`、`check-turns`、`exercise-hydration`、`part-failure`、`steady-notes` 在手機與桌機 Chromium 各 272 項通過。
    - `webcode-lessons` 在手機 WebKit 8 項、桌機 WebKit 7 項、Firefox 2 項失敗，逐項比對就是 P1-43 列的那些，**不是已通過**，也沒有新增。
- **沒有測**：實機、macOS 安裝版的 Safari、iOS 27.2 以外的版本。

### FE-NARROW：窄螢幕、大字時不再比畫面寬的 14 堂課（2026-12-15，`fix/fe-narrow`，從 main `bf7f6bb7`，437 堂，+0）

- **問題**：320 px 寬、文字 200% 時，頁面比畫面寬。
  - 每一種瀏覽器：FE09、FE10、FE11、FE12、FE13、FE15，5–168 px。打開「動手改這個範例」等收合的部分後最多 190 px。
  - 只有 Firefox：F05、F06、F19、A01、SA16、AIF01 寬 95 px，DB19、CLD07 寬 23 px。
- **是誰的問題**：網站的樣式，和裝置或測試環境無關。前 6 堂在 Chromium 與 WebKit 的數字完全相同。後 8 堂是瀏覽器規則不同：Firefox 的滑桿預設寬度跟著文字變大，Chromium 與 WebKit 的不會。
- **原因**：四個地方，都是內容的最小寬度撐寬了欄位。
  - 程式上方的檔名（`components/Recommendations.tsx`）沒有可以斷行的地方。
  - 編輯框的格線沒有寫明欄寬，跟著上方的檔名變寬。
  - Next.js 模型面板的格線也沒有寫明欄寬，跟著網址列變寬。
  - 滑桿（`input[type=range]`）：其他輸入欄早就寫了 `min-width: 0`，只有滑桿沒有。8 堂 Firefox 的課都是這一個原因。
- **修正**：檔名放不下時可以斷行；兩個格線的欄寬寫成 `minmax(0, 1fr)`；滑桿也寫 `min-width: 0`。改了 `webcode-lesson.module.css`、`webcode-next.module.css`、`globals.css`。
- **測試先失敗**：從 `e2e/large-text.spec.ts` 拿掉 6 堂的預期失敗（手機與桌機共 12 項），手機 Chromium 與手機 WebKit 各 6 項失敗，數字和 KNOWN_ISSUES 相同。修正後這 12 項都真的通過。
- **大字（`large-text.spec.ts`，437 堂，沒有預期失敗的課）**：桌機 Chromium、WebKit、Firefox 與手機 Chromium、WebKit 五種設定，各 437 堂全部通過（修正前桌機 Firefox 有 8 堂失敗）。
- **全部 95 堂網頁課程，把收合的部分都打開**（320 px；手機 Chromium 與手機 WebKit）：文字 200% 比畫面寬的課 6 → 0 堂；文字 100% 前後都是 0 堂。
- **一般字級沒有改變**：
  - 同樣 95 堂，320、375、1440 px，比較檔名、編輯框、表單共 62,745 個方框的位置與大小，只有 1 個標籤不同：FE15 在 320 px 的「components/ConfirmDialog.tsx」原本寬 0.2 px，現在「TSX」移到第二行。
  - 滑桿：全部課程與實驗室的滑桿，寬 320、375、768、1280 px，有沒有這條新樣式的位置與大小都相同（桌機 Chromium、WebKit、Firefox 各比較 1,180 個方框，0 個不同）。
- **預覽預留的高度**：全部 718 個預覽用 18 種寬度重新量。只有 Next.js 模型的 27 個（FE10、FE11、FE15）在寬 144、160、181 px 變高 30–494 px，因為面板的文字現在在框內換行；208 px 以上、以及其他 691 個預覽完全相同。
  - 量測工具原本先看的兩種寬度（279、408 px）看不出這個改變，會說「高度都一樣」。現在也先看最窄的 144 px（`QUICK_LOOK`，測試先失敗）。
- **完整檢查**（2026-12-15，437 堂）：
  - TypeScript 0；ESLint 0 errors、12 個既有的警告；兩份產生的文件一致。
  - Vitest 353 個檔案、10,557 passed、0 failed、378 skipped。
  - 開啟旗標的建置與發布檢查、靜態匯出、預設建置都通過。
  - 瀏覽器（預設建置）：預覽高度與預覽錯誤的說明（`preview-heights`、`preview-errors`）在桌機 Chromium、WebKit、Firefox 與手機 Chromium、WebKit 各 35 passed；`webcode-lessons`、`lesson-lists`、`preview-focus`、`check-turns` 在桌機與手機 Chromium 各 227 passed。都沒有失敗。
- **同步 main `b7514e2a` 之後**（#267，多了 DL15、DL16，439 堂）：TypeScript 0，ESLint 0 errors，文件一致，Vitest 359 個檔案、10,693 passed、0 failed、389 skipped，預設建置通過。大字檢查跑 20 堂（DL15、DL16、上面的 14 堂，以及 SA01、AIF05、AIF06、AIF19），同樣五種設定各 20 passed；其他 419 堂沒有重跑。
- **CI 看不到滑桿的問題**：CI 只用 Chromium 跑這份測試。Firefox 的結果是在這台 Mac 以 Playwright 的 Firefox 跑的；改到輸入欄的共用樣式時，要在本機用 Firefox 再跑一次。
- **沒有驗證**：未在實機驗證；安裝版的 Safari 與 Firefox 也沒有測。完整的 E2E 等合併後在 main 執行。

### PART-FAILURE：課程的某個部分沒有載入時，只有那個部分說明（2026-12-15，`fix/part-failure`，從 main `c45f06f6` 同步，422 堂，+0）

- **問題**：`next/dynamic` 分開載入的部分，檔案沒有到就往上丟錯誤，課程頁沒有人接，整頁換成 Next 的英文錯誤頁。個案的練習板（`case-lazy.tsx`）從 SA-0a 起自己處理，不受影響。
- **受影響的元件**：`db-lazy.tsx` 11 個、`sql-lazy.tsx` 2 個、`model-lazy.tsx` 1 個、`ml-lazy.tsx`（連同它後面 `ml-entry.tsx` 的全部探索器）、`webcode-lesson.tsx` 的設計面板與狀態切換。
- **修正**：
  - `part-boundary.tsx` 的 `alone()` 包住每一個部分，失敗時在原位置顯示中文說明與「重新整理頁面」。個案練習改用同一個元件 `PartFailed`，保留自己的文字。
  - 檔案很晚才失敗時，React 原本會重畫整頁：打開的提示收合、焦點消失、文字移動幾千 px。`alone()` 裡的 `<Activity>` 讓 React 只重畫那個部分。它不像 Suspense，內容仍在伺服器送出的 HTML 原位，沒有 JavaScript 時看得到。
  - 「重新整理頁面」按下時，先把這一頁預先載入的檔案各要一次，再重新整理。這是為了 WebKit：它會記住失敗的預先載入檔案，之後不再要，標頭寫 `must-revalidate` 或 `no-store` 都一樣（用不含本站程式的小頁面重現）。沒有按就不會要，不會自動重試。
  - 預覽的「狀態切換」缺少時，預覽照常執行，只是不能切換狀態。
- **清查**：記下 420 堂課（同步後 422 堂再做一次）各自載入的檔案，扣掉 HTML 列出的主要檔案，剩下的逐一回 404 再開一次頁面（手機 Chromium）。

| | 修正前 | 修正後 |
|---|---|---|
| 分開載入的檔案 | 60 | 60（422 堂） |
| 讓整課消失的檔案 | 44 | 0 |
| 用到這些檔案的課 | 112 | 0 |

  修正後 47 個檔案顯示說明。其餘 13 個之中，12 個是網頁預覽要用的 TypeScript 編譯器與 React 模組，缺少時預覽自己顯示中文訊息「無法載入 TypeScript 編譯器」；剩下 1 個是課程總覽頁 `/curriculum` 也用到的檔案，拿掉後在試過的那一課沒有看到改變。
- **開到一半才失敗**（檔案晚 4 秒才回 404，每一類元件至少一課，共 7–8 課）：Chromium、WebKit、Firefox 都沒有重畫整頁，失敗部分以外的提示全部保持打開。Chromium 與 Firefox 的閱讀位置不變；WebKit 在部分課程會移動，見 [KNOWN_ISSUES](KNOWN_ISSUES.md)。
- **重新整理與重試**：檔案回來後按一次「重新整理頁面」，七課在三種瀏覽器都恢復。缺少的檔案只在載入時要 1–3 次（預先載入與使用各算一次），Firefox 觀察 20 秒沒有再要。
- **版面、鍵盤與朗讀**：七課、三種瀏覽器，320 與 375 px、文字 100% 與 200%，說明沒有被切掉，按鈕高 44 px 以上。說明是 `role="alert"`；按鈕用 Tab 到得了、有焦點框、Enter 有作用。沒有用真的朗讀軟體聽過。
- **沒有 JavaScript**：七課、三種瀏覽器，文字長度與頁面高度和修正前完全相同。
- **檔案很慢時**：測驗與其他練習不必再等最慢的部分。全部 420 堂課在檔案晚 5 秒時檢查：還停用的區塊都有畫面底部的提示。提早可以按的只有 FIX-LOAD-GATES 判定無害的按鈕（複製、預覽寬度、步驟等），在 24 堂課，沒有一堂比修正前多。
- **大小**：每堂課的初始 JavaScript 多 1,010 bytes（gzip 468），其他頁面 0；樣式檔完全相同。
- **測試**：
  - `e2e/part-failure.spec.ts`（10 項，桌機與手機 Chromium）：ML07、DB05、DB11、DB14、SA06、UI07、IXD01 逐一拿掉檔案，檢查標題、各節與測驗；重新整理後恢復；很晚才失敗時提示、焦點與位置不變。最後一項在加入 `<Activity>` 之前的建置失敗。
  - `tests/part-boundary.test.tsx`（9 項）：每一個 `dynamic()` 都有處理，之後新增的元件漏掉就會失敗；說明只有一份；按鈕先要檔案再重新整理一次。
- **首頁、群島與 3D 地圖（只檢查，沒有修改）**：課程以外的 27 頁共用 23 個分開載入的檔案，逐一拿掉，每一頁都還在，連結數不變。3D 場景本身的檔案缺少時，改成「已切換至清單導航」。P9 的共用畫布（`shared-stage-slot.tsx`）沒有這層保護，但旗標關閉，正式站不會載入；要啟用前需要補上。
- **完整檢查**（同步 main `c45f06f6` 之後，`e17462fa`，422 堂）：`tsc` 0；ESLint 0 errors（12 warnings，與 main 相同）；兩份進度報告是最新的；CI 的 Vitest 選集 312 個檔案，7,179 passed、0 failed、19 skipped；網頁預覽的 3 個 Chromium 測試檔 345 passed；發布前檢查（資料、開啟旗標的建置）通過；正式站設定的靜態建置與網站檢查通過；載入、SQL、課程與導覽的 9 個 E2E 檔案，桌機與手機 Chromium 311 passed、3 skipped。
  - 同步 #242 之前（`170b57ca`），26 個 E2E 檔案 1,473 passed、11 skipped、2 failed。失敗的是 `text-tables.spec.ts` 的 MOB13（桌機與手機）：測試加樣式時，Playwright 遇到這一課刻意的 CSP 訊息就中止，還沒有檢查表格。對靜態網站重複 32 次，修正前失敗 26 次、修正後 29 次，和這個修正無關；改用另一種方式加樣式，表格的檢查 6／6 通過。見 [KNOWN_ISSUES](KNOWN_ISSUES.md)。
- **沒有測**：真機、安裝版的 Safari 與 Firefox。
- **畫面**（375 px）：[ML07](../planning/evidence/part-failure/ml07-375.png)、[DB05](../planning/evidence/part-failure/db05-375.png)。

### CLICK-LOST-A：載入說明不再佔用版面（2026-12-15，`fix/steady-notes`，接在 `fix/list-markers` 之後，+0）

- **問題**：練習、探索器與觀念測驗的「正在載入」說明原本在頁面裡，載入完成就消失，下面的內容往上移（練習 35–111 px，測驗最多 127 px）。使用者正好在這時按下按鈕，放開時已經在別的元素上，點按就不算。
  - 更正先前的說法：這不只發生在 WebKit。按住 ML07「參考解答」時說明消失，手機 Chromium、手機 WebKit 與桌機 Firefox 都不會展開，因為說明就在同一個區塊裡，瀏覽器的捲動錨定補不到。
- **做法**：
  - 每個說明保留原文與順序，給朗讀軟體讀，不佔版面。
  - 看得見的是畫面底部的一條提示：「互動區載入中，完成後才能操作。等太久請重新整理。」超過 1 秒還沒載入完才出現；一頁有很多個停用的區塊，提示疊在同一個位置，看起來只有一條。
  - 提示不接收點按，按下去會按到下面的內容；朗讀軟體讀不到它；避開手機底部的安全區。
  - 提示存在時，用鍵盤移動焦點會把目標捲到提示上方（`scroll-padding-bottom`）。
  - 沒有 JavaScript 時沒有提示，說明照舊在練習旁邊。
- **測試**（`e2e/steady-notes.spec.ts`，每種瀏覽器設定 32 項）：先把程式檔擋在網路上，量完再放行，所以不靠時間差。
  - 13 種練習各一堂：載入前後，每個練習與測驗的高度相差不超過 1 px。
  - 按住「參考解答」時載入完成，放開後照樣展開。
  - 320×568、375×667、568×320、844×390 px，文字 100% 與 200%：提示完整、沒有被蓋住、不超過畫面高度的三分之一；`main` 裡的連結與展開鈕取得焦點時，沒有一個整個被提示蓋住。
  - 出現與消失時，版面、捲動位置與焦點都不變；載入很快時不會閃一下（減少動態效果開與關各測一次）。
  - 全部的程式檔都 404、只有一個共用的程式檔 404：控制項停用，提示一直在，課文照樣能讀。
  - 朗讀內容裡沒有底部那一條，練習與測驗的說明各讀到一次；淺色與深色的對比都在 4.5:1 以上；安全區 34 px 時提示往上移 34 px（只有 Chromium 能模擬，其他瀏覽器略過）。
- **修正前會失敗**：同一份測試在修正前的建置上，「按住參考解答」在三種瀏覽器都因為沒有展開而失敗。高度的測試會先因為沒有底部提示而失敗；拿掉那一行之後，12 種練習在三種瀏覽器都因為高度變小而失敗（DB01：532.7 → 421.5 px）。個案練習當時還沒有測試用的標記，所以是找不到練習而失敗。
- **修正後**：五種瀏覽器設定各重複 4 次，628 passed、12 skipped。受影響的既有 E2E（練習、個案、探索器的載入，`load-gates`、`preview-focus`、`lesson-lists`）236 passed；單元測試 5 個檔案 582 passed。
  - 既有的測試原本檢查說明「看得見」，改成檢查說明存在，而且底部提示在畫面上。
- **全站**：第一版的 409 堂在載入前後各量一次，手機 Chromium 沒有一堂的高度改變；手機 WebKit 只有 SA11 差 23 px，程式檔擋住時也會自己改變，和說明無關。之後只改了提示的樣式與文字，沒有重量全站。
- **沒有 JavaScript 時和修正前相同**：13 種練習各一堂、三種瀏覽器，比對頁面高度與每個說明的位置、大小、顏色。39 組有 38 組完全相同；WebKit 的 DB08 有時以 352 px、有時以 358 px 的寬度排版，修正前後的 12 次都各有 4 次是 352 px。
- **圖**：[修正前後，375 px：載入中、載入完成、沒有 JavaScript、載入失敗](../planning/evidence/loading-bar/before-after-375.png)；[橫放、200% 文字與桌機深色](../planning/evidence/loading-bar/sizes-after.png)。
- **限制**：
  - 沒有測真機，也沒有測 iOS Safari 的觸控與實際的安全區。GitHub 的 E2E 只跑 Chromium，WebKit 與 Firefox 是在這台 Mac 上跑的。
  - 文字 200% 時，捲到頁面最底，提示會蓋住頁尾的一部分。連結仍然按得到，頁首與選單也有同樣的連結。
  - 95 堂有網頁預覽的課，預覽載入後仍會長高，由 CLICK-LOST-B 處理（見上面〈CLICK-LOST-B〉）。修正後重量 409 堂，其他 314 堂載入時不移動。
- **測缺檔時看到的既有問題，這次沒有改**：機器學習等課程的探索器，如果自己的程式檔載入失敗，整頁會換成 Next.js 內建的英文訊息「This page couldn’t load」，課文也看不到（ML07 的 5 個檔案、DB05 的 1 個檔案）。個案練習已經有自己的中文提醒，不會這樣。由 PART-FAILURE 處理。
- **同步 main `3c47b08d`（420 堂）之後的完整檢查**：型別檢查、ESLint 0 errors（12 warnings，與 main 相同的既有警告）；Vitest 316 個檔案，9,562 passed、0 failed、301 skipped；一般建置 452 頁，開啟旗標的建置 466 頁並通過發布前檢查；26 個 E2E 檔案在手機 Chromium 729 passed、9 skipped，桌機 Chromium 730 passed、8 skipped；清單、文字表格、載入提示與三種載入測試在手機 WebKit、桌機 WebKit、桌機 Firefox 共 420 passed、24 skipped（每種瀏覽器 8 項：安全區 1 項，以及個案、練習、探索器「載入很慢／失敗」的 7 項，這 7 項用既有的 `chromiumOnly` 只在 Chromium 執行，因為其他瀏覽器攔不住已預先載入的程式檔；載入中的情況在這三種瀏覽器由 `steady-notes` 測）。首次載入的 JavaScript（gzip）：首頁 +106 B、課程列表 +101 B、Design 區 +0、UX 課程頁 +102 B。

### LIST-MARKERS：課程頁的清單顯示編號與項目符號（2026-12-15，`fix/list-markers`，+0）

- **問題**：步驟看不到 1、2、3，換行之後也看不出哪裡是下一項。Tailwind 的樣式重設把所有 `ol`、`ul` 的記號拿掉，課程頁沒有加回來。練習的「提示」「常見錯誤」「參考解答」連左邊的空間都沒有。
- **做法**：只改樣式。課程頁多一條預設規則：有順序的清單顯示 1、2、3，其他的顯示項目符號（`curriculum.module.css`，`:where(.lesson ul)`、`:where(.lesson ol)`）。這條規則沒有權重，任何 class 都能蓋過它，所以以後新增的清單自動有記號。
  - 左邊的空間由各清單自己留：編號清單 30 px，提示、常見錯誤、參考解答 22 px。
  - 刻意不加的清單自己寫 `list-style: none`：本課內容（目錄連結）、資料表的欄位、SQL 的檢查結果（隱藏測試自己有號碼），以及原本就寫明不要的方框、圖例、樹與記錄。循序圖的文字版自己寫了 1、2、3，保持原樣。
- **範圍**（409 堂，共 5,946 個清單）：提示、常見錯誤、參考解答與遮蔽資料的解析結果 3,111；課文 1,081 個項目符號、350 個編號；完成標準 409；網頁範例的事實 401；圖表文字版 287；練習的限制 171；檢查的項目 105；SQL 的檢查方式與決策樹的規則 17；維運課程的設定與檢查 14。
- **不會透露答案**：
  - 個案排序題的項目都在沒有順序的清單，只有項目符號；編號只在收合的參考解答。
  - 「檢查方式」15 個全部在資料庫課程，那裡沒有排序題；標題本來就寫「依序執行」，內容作答前就看得到。所以 15 個都加編號，沒有例外。
  - 圖表文字版都是沒有順序的清單。
- **全部課程量一次**（409 堂，320、375、1440 px，手機 WebKit 與手機 Chromium；收合與展開各量一次，同一頁先量新樣式、再量舊樣式）：
  - 頁面都沒有水平溢出，收合與展開都一樣。
  - 375 px 有約 1,500 個清單多出行數，最多多 115 px（五行）；1440 px 約 250 個，最多 47 px。原因都是左邊多了記號的空間。
  - WebKit 有 7 處（320 px 四處、375 px 三處）行內程式碼的底色比清單的右緣多 1～4 px，都還在練習的框裡，文字沒有被切掉。Chromium 沒有。
- **測試**（`e2e/lesson-lists.spec.ts`，74 項，約 20 秒）：
  - **每一堂課的每個清單**：都要有記號與放得下的空間，或在刻意不加的名單裡（每一項寫明理由）。以後新增的清單若沒有記號、也不在名單裡，這份測試就會失敗。它是 E2E，只在合併後的 main 上執行，PR 的檢查不會擋，所以改到清單時要先在本機跑。空間的門檻是在三種瀏覽器實際量出來的。
  - 每種清單一堂，320、375、1440 px：畫面上真的有記號、沒有超出清單、收合與展開都不會比畫面寬、清單裡的程式碼不會超出清單。
  - 每座島一堂的課文清單；MIS18（11 項參考解答）與 DB20（11 步檢查）的兩位數編號看得完整。
  - 修正前 74 項有 72 項失敗；另外兩項檢查「保持原樣」的清單，修正前後都通過。修正後五種瀏覽器設定各跑兩次，每次 370 passed。
  - 這項檢查沒有涵蓋作答或操作之後才出現的清單。它們套用同一條預設規則。
- **圖**（375 px，手機 WebKit，左邊是修正前）：28 座島各一堂的課文清單 [1](../planning/evidence/lesson-lists/lesson-lists-375-webkit-1.jpg)、[2](../planning/evidence/lesson-lists/lesson-lists-375-webkit-2.jpg)；提示、常見錯誤、參考解答、限制、事實、檢查方式、完成標準與兩種圖表文字版 [3](../planning/evidence/lesson-lists/lesson-lists-375-webkit-3.jpg)。
- **同步 main `959b3477`（417 堂）後的完整檢查**（2026-12-15，本機）：
  - TypeScript 0；ESLint 0 錯誤、12 警告（和 main 相同）；單元測試 312 個檔案 9,467 passed、296 skipped、0 失敗。
  - 打開旗標的建置 463 頁、發布前檢查與預設建置 449 頁通過。首頁、課綱、區、UX 課的初始 JavaScript 是 221,393／207,157／204,130／939,722 bytes，和 main 同步前相同。
  - 課程 E2E：手機 Chromium 688 passed、9 skipped；桌機 Chromium 689 passed、8 skipped；課文表格與清單在 WebKit（手機、桌機）與 Firefox 312 passed。
  - 五種瀏覽器設定各有 1 項失敗，是同一項：批次 117 新增的「一排小圖」（`lampRow`，GEN03、GEN05）寫明不要記號，但沒有列在刻意不加的名單。畫面沒有問題，補上理由後整份重跑：五種設定 370 passed、0 失敗。
- **再同步 main `6383a4a0`（#238，420 堂）**：沒有衝突，GEN06–GEN08 沒有新的清單種類，名單不用再補。TypeScript、ESLint、預設建置 452 頁、受影響的單元測試 7 個檔案 464 passed，以及整份清單測試五種瀏覽器設定 370 passed。沒有重跑完整單元測試與其他 E2E。
- **寫測試時看到的既有問題，這次沒有修**：
  - 手機 WebKit 載入後的第一秒，按「參考解答」可能沒有展開（ML07，60 次中 2 次）：按下與放開之間，上方的圖表改變高度，頁面移動了 767 px。和「按了檢查卻沒有開始」是同一個原因，由 CLICK-LOST 處理。這份測試直接打開該區塊，不測按鈕。
  - 手機 WebKit 把視窗從 390 縮到 320 px 時，MIS18 的練習標題（`legend`）沒有重新排版，頁面暫時寬出 9 px；直接以 320 px 開啟沒有。修正前後都一樣。
- 沒有涵蓋：真機、Safari 本身、螢幕閱讀器怎麼念編號。

### CLD-4（二）：CLD09、CLD10（批次 122，2026-12-15，`cld/4-lessons`，接在 #242 之後，+2）

- **範圍**：發布 CLD09 基礎設施即程式碼（50 分，中級）與 CLD10 Terraform 入門（55 分，中級），420 → 422；雲端基礎設施島 10／15，系統與雲端工程群島 84／89。路線 M（雲端與 DevOps 基礎）48 堂全部開放。都是終端機課（`terraform` profile，E42），共 14 段範例、7 個練習、16 題測驗。
- **檢查種類只加一項**：`tf-plan` 檢查多了 `planned`（計畫會把某個資源變成什麼值）。寫 CLD10 的變數練習時發現，原本只比較新增、修改、刪除的數量，`prod.tfvars` 的機型寫錯也會通過。測試先寫，看到失敗再改。
- **#242 審查後一併處理的三項**：
  - 資料夾裡有 `.tf.json`、`terraform.tfvars.json` 或 `*.auto.tfvars.json` 時，原本會默默略過，現在回報「模擬環境不支援」與檔名；`-var-file` 指定 `.json` 檔也一樣。新增 3 項測試，先看到失敗再改。
  - 一個資源做到一半失敗時，模擬環境整個退回，真實的 Terraform 可能留下半成品並標成 tainted：列入規格 §10，CLD10 的課文也說明。
  - KNOWN_ISSUES 的「終端機檔案占六成」寫明是哪一頁、怎麼量的。
- **先失敗的測試**：登錄課程之前，`cloud-capability` 與 `curriculum` 的 5 項失敗，原因都是課程不存在；登錄後通過。`cloud-capability.test.ts` 新增 3 項：
  - 練習機器上的 state 和帳號一致：七台「已經套用過」的機器，第一次計畫都不會說要新增資源，也沒有錯誤。
  - CLD09 的 state 一旦提交過，之後刪掉也不通過。
  - CLD10 的其他正確寫法通過（全部寫在一個檔案、經過 `local` 參照、用 `sed` 只刪一段）；主機重建過之後，再改回原來的映像也不通過，因為資料已經不在了。
- 網址清單（`route-contract`）只多了 `infrastructure-as-code` 與 `terraform-basics`。
- **獨立校對**：由沒有參與撰寫的子代理讀完兩課。16 題的答案都正確；指出 28 處不精確的說法，逐條對照程式或重播確認後都已修正。比較重要的：
  - 「計畫的最後一行」其實是 `Plan:` 開頭的摘要，後面還有輸出值與提醒。
  - 接受漂移時，改完檔案還要再執行一次 `apply`，輸出值才會更新。
  - CLD10 的刪除練習會檢查 `site_ip` 還在，題目原本沒有說。
- **實際畫面**：手機 320、375、390 px 與桌機 1440 px，淺色與深色：沒有水平溢出，沒有露出的反引號、星號與連結語法，主控台沒有錯誤；手機的輸入欄是 16 px。375 px 的淺色截圖全部看過，據此改寫三張表，因為指令與檔名被拆成兩行。改好後量過 320、375、390 px：沒有空格的名稱只剩 320 px 的 `terraform.tfstate.backup`，以及 375 px 的 `init-web.sh`（在連字號換行）會跨行。
- **每一題都在瀏覽器裡用鍵盤做過**：起始狀態不通過、第一個常見錯誤不通過、重設後逐行輸入參考解答，全部通過；觀念測驗選標示的答案得到 8／8。
- **完整檢查**（隔離副本，這台 Mac）：
  - TypeScript 0；ESLint 0 個錯誤、12 個既有的警告；兩份進度文件的一致性檢查通過。
  - 單元測試 320 個檔案：9,681 passed、0 failed、301 skipped。
  - 打開旗標的建置與發布前檢查通過；預設建置 454 頁。
  - 初始 JavaScript（gzip）：首頁 221,499、課綱 207,258、數位設計區 204,130 bytes，都和 main 相同；課程頁 967,954 → 968,263 bytes（+309）。
  - 兩課的瀏覽器檢查（上面兩點）：手機與桌機 Chromium、手機與桌機 WebKit、桌機 Firefox 各 11 項，全部通過。
  - 清單的 E2E（`lesson-lists`）：同樣五種瀏覽器各 74 passed。
  - 其他 E2E（`curriculum`、`navigation`、`island-interactions`、`exercise-hydration`、`load-gates`、`text-tables`）：手機 Chromium 132 passed、6 skipped；桌機 Chromium 135 passed、3 skipped；沒有失敗。
  - 以上跑完之後只改了 CLD09、CLD10 那兩張表的文字。改完重跑 TypeScript、三個課程測試檔（159 passed）、建置，以及兩課的檢查與 `text-tables`（五種瀏覽器各 42 passed）；沒有再跑整份，由 CI 執行。
- **WebKit 的 4 項失敗不是課程的錯**：第一次跑時，「主控台沒有錯誤」這一項在手機與桌機 WebKit 失敗，訊息全是 `?_rsc=` 預先載入「due to access control checks」。
  - 對照：同一頁載入後不離開是 0 則；桌機 WebKit 連續換頁時，既有的 CLD03 也有 13 則；等網路靜止再換頁是 0 則。這是 CROSS_BROWSER_ACCEPTANCE 已記錄的引擎行為。
  - 這支臨時檢查原本自己監聽錯誤，改用專案的守門工具（`trackNavigation`），只在換頁期間略過這一種訊息。沒有改任何正式的測試。
- 沒有涵蓋：沒有和真實的 `terraform` 執行檔逐字比對；沒有用真機、Safari 本身與螢幕閱讀器檢查。

### E2E-READY：等頁面載入完成再按鍵（2026-12-16，#291 合併為 main `14c2cc94`，`fix/e2e-wait-until-ready`，只改測試，+0）

- **失敗**：main `bd618b83` 的完整 E2E（run 49673845356）有 2 項失敗，都是測試在頁面可以操作之前就按了鍵，不是網站的缺陷。
- **原因**：Playwright 的 `click()` 與 `fill()` 會等控制項可以使用，`focus()` 與鍵盤不會。練習與輸入欄位在頁面準備好之前放在停用的 `fieldset[data-hydration-gate]` 裡，這時 `focus()` 沒有作用，之後的按鍵就不見了。
- **修正**：`shadow-rollout.spec.ts` 的填寫與檢查先等 `toBeEnabled()`；`curriculum.spec.ts` 六處「移到播放器、按 End」先等頁面沒有停用中的 `fieldset`。沒有加長時間、沒有重試。
- **之後寫測試要注意**：用鍵盤操作前，先等 `toBeEnabled()` 或用 `e2e/browser-input.ts` 的 `focusReady()`。播放器的步驟按鈕從不停用，但準備好之前按了沒有作用，所以要等 `main fieldset[data-hydration-gate]:disabled` 的數量是 0。
- **檢查**：PR 的 CI 不跑瀏覽器測試，所以在分支上手動執行完整 E2E（run 49682653924）。11 組全部通過：3,196 項通過、322 項略過、0 失敗，`next start`，Chromium 桌機與手機尺寸。原本失敗的「練習只用鍵盤」兩種尺寸都通過。

### OPS-11：OPS14 資料漂移與品質監控（2026-12-16，批次 150，`ops/14-drift`，467 → 468）

- **內容**：OPS14（活動 `monitoring-dashboard`，進階，65 分）。DevOps 探索器多一個階段 D9：一週一週看三種分布的 PSI 與抽樣評分，改告警規則；另有三個服務各一張小表。
- **coordinator 的五個條件**：

| 條件 | 在哪裡做到 | 測試 |
|---|---|---|
| 兩次下降明顯大於抽樣誤差；練習 4 的規則不被平常的波動觸發；課文說明抽樣誤差 | 平常約 92%，標準誤 1.9 個百分點；下降到 74.5%–78.5%。課文一句話說明並連到 OPS11 | `ops14-numbers`：兩次下降離平常超過 6 個標準誤；平常的每一週再往下移 2 個標準誤仍在 85% 以上 |
| 兩次下降之間品質回升，課文寫明哪一週改了什麼 | 第 10–12 週正常；一張表列出每一段時間改了什麼、做了什麼 | `ops14-numbers`：第 10–12、15、16 週都在 2 個標準誤以內 |
| 還沒評分的週不能當成正常或 0 | 畫面寫「尚未評分」，圖上是問號；規則的狀態是「還不知道」 | `devops-drift`、`ops14-numbers`；瀏覽器測試一週一週按 |
| 年節「不處理」的依據 | 課文：依據是品質沒有掉；分數晚一週，當下只能先抽幾題或等 | `ops14-numbers` |
| 0.1 與 0.25 的來源與查閱日期 | 課文的提示框與規格 §8 | `ops14-numbers` 比對來源與日期 |

- **告警練習不接受碰巧過關的規則**：窮舉每個數字、方向、門檻與 0–3 週，練習 3 通過的只有「看主題或長度、大於、0 或 1 週」，練習 4 只有「正確率小於某值、0 週」。方向相反與一直在觸發的規則會說明原因。
- **內容校對**：由沒有參與撰寫的代理讀一輪，先自己作答再對答案。13 題作答都和答案相同。提出 16 點，全部採用：PSI「括號都是負的」說錯了（負的是差與 `ln`）；「分布都沒變又變差」不一定是概念漂移，表格改成先查規定與文件、再查部署；第 13 週轉給真人多了 28.6 個百分點，正確率只掉 16 個，補上「本來就該由真人處理的算答對」；看分布的規則要包含回答的種類；輸入框的例子剛好是答案，已更換；練習 1 改問課文沒有寫出來的一週。
- **第二輪校對**：另一位沒看過的代理再讀一次，8 題測驗與 5 題練習的答案都一致，另找出 6 個錯誤與 12 個可以更好的地方，全部處理。最重要的是：圖停在第 5 週時，紅底與規則的結果已經寫出第 8、13 週的原因，等於先講答案；現在還沒到的週次，事情的名稱、紅底與通知都不顯示（先寫會失敗的測試）。另外三個句子說錯了：「0.4 倍與 1.6 倍，所以第 1 格變得比較多」（兩個都離 1 差 0.6，改成 2.5 倍與 1.6 倍）、「冒出全新的種類時 PSI 會非常大」（要看占多少，改成占 10% 時光一格就有 0.69）、「沒有登記的話，門檻也要比它高」（練習 3 也接受等連續兩週）。
- **單元測試**：和 DevOps 探索器、告警、課程內容、島嶼與路由有關的 58 個檔案、2,195 項，在合併 main（`26de88bb`）之後用五個工作行程跑：2,194 項通過，1 項超過 5 秒上限（`ml-capability` 的「lets the capstone alone add its stages」，5.35 秒）。當時別的 Session 正在跑瀏覽器與模擬器；單獨跑三次是 3.8、2.6、2.2 秒，都通過，這個分支也沒有改到它用的程式。型別檢查與 ESLint 沒有錯誤。完整的單元測試由 PR 的 CI 跑。
- **瀏覽器**：本機以正式站的做法建置（靜態輸出加 wrangler），一個工作行程。
  - `drift-quality`：Chromium 桌面與手機、WebKit 桌面與手機、Firefox 桌面共 15 項，全部通過；合併 main 之後重建再跑的結果。
  - 較大範圍（全部課程頁的清單、導覽、答案欄、手機控制項、載入前後、`curriculum` 等 9 個檔案，Chromium 與 WebKit 各兩種大小）：1,200 項通過，16 項是測試本來就略過的，4 項失敗。失敗的是 WebKit 桌面與手機的 D05 與 A11／A12，原因是 macOS 的鍵盤慣例（見 KNOWN_ISSUES），和這一課無關。這一輪用的是校對之前的建置；之後只改了 OPS14 的課文與它自己的畫面。
  - 320 px、文字 200%：OPS13、OPS14 與其他 DevOps 課共 36 項全部通過。
  - 另外在 1280、390、320 px 與 320 px 加文字 200% 各看一次（Chromium 與 WebKit）：頁面沒有左右捲動，主控台沒有訊息；圖停在第 5、8、16 週的畫面也看過。
- **JavaScript 大小**：和 main（`26de88bb`）比較（gzip，靜態輸出）。一般頁面（F01、UX01、LNX01、LLM01）各 +118 B：多一堂課的清單資料，與兩個「需要時才載入」的項目。OPS06 +723 B、OPS12 +758 B、CICD12 +759 B，OPS13 與 KUB13 各 +1,255 B，KUB15 +1,663 B：共用的練習框與告警表單多了「看哪一份漂移資料」。OPS14 的畫面與檢查都在自己的檔案，其他課不會下載；OPS14 整頁 310,330 B、18 個檔案。
- **沒有涵蓋**：分支的完整 E2E（`next start`）由 coordinator 啟動；慢速網路下第一次使用的時間沒有量；沒有真機，WebKit 不是安裝版 Safari。

### OPS-10：OPS13 AI 系統可觀測性（2026-12-16，批次 149，`ops/13-observability`，466 → 467）

- **內容**：OPS13（活動 `monitoring-dashboard`，中級，60 分）。沿用 DevOps 島的儀表板、日誌與追蹤，加上兩個小擴充（[OPS5_ENGINES](../curriculum/OPS5_ENGINES.md) §7a）：分組表可以加總一個欄位、追蹤畫面列出 span 的屬性。
- **一份資料**：一小時的每一個請求由固定種子產生，23 次問答是寫好的。兩個儀表板、24 筆呼叫紀錄與 4 個追蹤都從這一份算出。
- **coordinator 的四個條件**：

| 條件 | 在哪裡做到 | 測試 |
|---|---|---|
| 三份資料對得起來；抽樣要寫明 | 呼叫紀錄與追蹤的標題、說明都寫「抽樣」，課文有一段專門說加總不是總量 | `ops13-numbers`：同一個 `trace_id` 的版本、token、時間在三處相同；抽樣的加總小於儀表板 |
| 「延遲反而下降」由資料算出，看得到排除失敗後的延遲 | 第二張儀表板有「全部請求」與「只算成功的請求」兩條中位數 | `ops13-numbers`（由每個請求重算）；瀏覽器測試讀畫面上的表格 |
| 練習 3、4 各抓到太敏感與太遲鈍 | 兩個告警練習的常見錯誤；一直在觸發的規則也不通過（#326） | `ops13-numbers`：由引擎算誤報次數與延遲分鐘；瀏覽器測試實際輸入；`alert-always-on` 點名這兩題 |
| 預設不記內容 | 課文「預設不要記」；練習 5 的題目與解說寫明是「決定要記」之後的做法 | `ops13-numbers`：呼叫紀錄沒有問題與回答的欄位 |

- **既有課程**：KUB13、KUB15 的追蹤畫面多出 span 的屬性。改動之前先把 CICD12、KUB13、KUB15 的日誌與追蹤畫面錄成快照；改動之後，除了這一段，內容完全相同（`tests/ops13-screens.test.tsx`）。兩堂的練習答案沒有任何一個等於屬性值。前後截圖在 PR。
- **手機上的紀錄表格**：本課每筆紀錄的欄位約 200 個字元，原本擠在 156 px 寬的格子裡，每一列高 292 px。欄位特別長的表格改用較寬的格子，每列 162 px；CICD12 與 KUB13 的表格沒有改變（`ops13-screens` 兩邊都檢查）。
- **內容校對**：由沒有參與撰寫的代理讀兩輪，只讀檔案與手算。第一輪 13 點與 3 點取捨，第二輪 5 點與 4 處小修，全部採用。主要更正：版本恢復的原因（是供應商把別名指回舊版，不是團隊改設定，資料裡要求的模型整小時都是別名）；第 33 分鐘是約兩成的請求失敗，不是斷線；429 要照 `Retry-After` 等夠久再重試，與 OPS02 一致；告警練習補上另一種通得過的寫法與它的代價；測驗一題的題目不再提示答案。
- **單元測試**：型別與 ESLint 0 錯誤；本課與相關的 54 個檔案、2,092 項通過（一個工作行程）。完整單元測試由 PR 的 CI 跑。
- **瀏覽器**：靜態網站，一個工作行程。接上整合分支之前的建置：`ai-observability`、`alert-rule`、整份 `lesson-lists`、`terminal-files`、`curriculum`、`navigation`，桌機與手機的 Chromium、WebKit，1,034 項通過、6 項略過（依螢幕大小）、4 項失敗；失敗的都是 WebKit 的方向鍵慣例（D05、A11／A12，桌機與手機各一次，和 main 相同）。最後的建置：`ai-observability` 與 `alert-rule` 40／40（再加桌機 Firefox），OPS、CICD、KUB 三座島的清單 27／27（桌機與手機 Chromium、手機 WebKit）。1280、390、320 px 與 320 px 加 200% 文字，Chromium 與 WebKit 都沒有整頁的橫向捲動，主控台沒有錯誤。
- **JavaScript 大小**：一般頁面 +19 B（多一堂課的清單資料）；其他用 DevOps 畫面的課 +57 B；KUB13 +415 B、KUB15 +246 B、CICD12 +226 B（屬性清單、加總與欄位寬度）；本課 330,342 B，沒有新的大檔案。
- **沒有涵蓋**：分支的完整 E2E（`next start`）由 coordinator 啟動；慢速網路下第一次使用的時間沒有量；Firefox 只跑了本課與告警的測試；沒有真機，WebKit 不是安裝版 Safari。

### OPS-9：OPS12 持續訓練與再訓練（2026-12-16，批次 148，`ops/12-retraining`，465 → 466）

- **內容**：OPS12（活動 `pipeline-diagram`，高級，70 分）。第一堂同時有 Python 程式與 DevOps 探索器的課，所以 `schema.ts` 允許這個組合，`lesson-page.tsx` 把兩種練習分成「程式練習」與「探索練習」。
- **模擬的部分**：兩個學期、每一版資料的日期、筆數與分數都是示意資料。哪天訓練、哪天上線、低於 88% 幾天由 D7 的逐日模擬算出；課文的數字與每一個常見錯誤，由 `tests/ops12-numbers.test.ts` 用引擎重新算一次，不是手抄。
- **設計題**：內容檢查會逐一試過「只用一種觸發條件」，任何一種單獨通過就不能發布。有 6 組不看分數的條件剛好過關（每 27 天，加上累積 550 到 800 筆），解說寫明它們沒有「效能下降」，換一個學期就可能失效。
- **內容校對**：由沒有參與撰寫的檢查者先作答再對答案，提出 22 點，全部處理。比較重要的：
  - 上線規則比第一個模型還嚴格時（例如召回率下限 96%），按「檢查」會出錯，沒有任何回應。現在第 0 天就在線上的模型一律算已核准，並加上測試。
  - 計畫通過，不代表規則擋得住 w9：下限填 90% 也會過關，只是那次剛好沒有訓練到它。現在畫面會提醒，解說也寫明。
  - 看分數的條件填得太低、從來沒有成立，原本沒有提醒。
  - 答案可以帶單位（天、次、筆、%），小數的訊息附上例子。
  - 「召回率」「過擬合」等第一次出現的詞補上說明；兩題測驗的選項與 Python 練習的測資改得更清楚。
- **第二輪校對**（同一位檢查者，只看改過的地方；換過 642 種會過關的計畫，提醒都沒有出錯）：又找到 4 處要改、3 處用詞，全部處理。比較重要的：
  - 提醒原本說「上線規則」擋不住 w9，其實擋不住的只有召回率的下限，「至少多 1 個百分點」還是會擋。提醒與解說都改成說下限，並寫出 w9 這次沒有上線的原因。
  - 測驗第 7 題加長的選項變得也說得通，改回原來的說法；第 6、8 題的正解又變成最長的一個，改短。
- **單元測試**：校對修正之前，整套 10,194 項通過、996 項依條件略過、1 項失敗（`python-capability` 的課程名單，已更新）。修正之後跑了相關的檔案，包括 `curriculum-code` 與全部 DevOps 測試；整套由 PR 的 CI 執行。
- **同步 main `597c1074` 之後**（#317、#319、#320、#321 在內）：相關的 58 個檔案 3,565 項通過、440 項依條件略過、0 失敗；型別與 ESLint 0 錯誤。用合併後的 `fa6ae275` 重新建置靜態輸出，`e2e/retraining.spec.ts` 與這座島的清單在 Chromium、WebKit（桌機與模擬手機）28 項、桌機 Firefox 7 項，全部通過。
- **瀏覽器**（靜態輸出，本機，1 個工作行程）：
  - `e2e/retraining.spec.ts`（換觸發條件、只用鍵盤填設計題與表格、看得到要填的格子）與這座島的清單：Chromium 與 WebKit、桌機與模擬手機，28 項全部通過（`da32924c`，兩輪校對都修完之後）。`terminal-files` 的 OPS12 4 項通過（`95fffd32`）。
  - 整份 `lesson-lists`、`terminal-files`、`curriculum`、`navigation`，同樣四種（`3318edf6`，校對修正之前）：997 項通過、6 項略過、5 項失敗。其中 4 項是 WebKit 既有的差異（D05 與 A11／A12 的方向鍵，見 KNOWN_ISSUES）。
  - 另外 1 項是桌機 WebKit 的「所有完整教材（第 181 堂起）」，20:50:39 開始的那一次有 3 則 `ChunkLoadError`，都是同一個檔案 `39l0mlja9isnk.js`（機器學習探索器按需載入的程式）。**原因沒有查明。**查得到的是：那 13 秒裡網站沒有重新建置，伺服器也沒有重啟（它自己的紀錄每 10 秒一筆，沒有中斷）；同一台伺服器上，另外三種瀏覽器的同一項測試都通過；之後用新的建置單獨重跑 9 次也都通過。查不到的是：那幾個請求的回應狀態，以及當時在哪一課，因為伺服器與測試都沒有記下來。
  - 這一課在 Chromium 與 WebKit 的寬 1280、390、320 px 與 320 px 加文字 200%：沒有左右捲動、錯誤訊息與露出的標記（`95fffd32`）。
- **JavaScript 大小**（和 `21553a4c`，也就是 OPS11 那一版的靜態輸出比較，gzip）：原有的 492 頁都沒有多載入檔案，CSS 不變；一般課程頁多 135 bytes，OPS11 多 511 bytes，OPS08 多 267 bytes；OPS09 這次沒有重量，開發途中量到約 499 bytes。一般課程頁多的不是 OPS12 的程式，而是按需載入的登記：`devops-lazy.tsx` 的兩行（88 bytes）與檔案名稱對照表的兩筆（約 42 bytes）。OPS09 與 OPS11 沒有達到原先「不變大」的條件，經 coordinator 同意接受，不再為此拆檔案。新的一頁載入 314 kB。只給 OPS12 的兩個檔案是 14.4 kB（時間線）與 12.6 kB（設計題），合計 27.0 kB。
- **沒有涵蓋**：分支的完整 E2E（`next start`）由 coordinator 啟動；慢速網路下第一次使用的時間沒有量；Firefox 只跑了上面 7 項（要先把 `HOME` 與 `CFFIXED_USER_HOME` 指到可寫入的暫存資料夾，否則啟動時找不到設定資料夾）；沒有真機，WebKit 不是安裝版 Safari。

### OPS-8：OPS11 AI 系統的 CI／CD（2026-12-16，批次 147，`ops/11-ai-cicd`，同步 main `0bea53ae`，464 → 465）

- **內容**：OPS11（活動 `pipeline-diagram`，中級，75 分，7 段、4 個終端機範例、1 個管線探索器、3 個 workflow 練習、1 個表格練習、8 題）。第一堂同時有模擬終端機與管線探索器的課。終端機引擎沒有改。
- **模擬的部分**：單元測試、12 題回歸測試、200 題評估與 trivy 是課程宣告的工具（E28），沒有呼叫模型，也沒有掃描映像；課文開頭就寫明。
- **管線探索器的兩小項**：`product`（「映像」）與查詢 `stopped-at`。OPS09 的三個畫面在修改之前先錄下 DOM 快照，修改之後完全相同（`tests/ops09-screen.test.tsx`）。
- **終端機與圖說一樣的話**：4 種提示 × 3 種模型寫法（兩個版本與別名）在終端機各推送一次，答對題數、分數、有沒有部署都和管線探索器相同（`tests/ops11-numbers.test.ts`）。
- **內容校對**：由沒有參與撰寫的檢查者重播全部範例、先作答再對答案，並對三個終端機練習試了 62 種做法。找到並已修正的：
  - 練習 3 沒有固定模型也會過關（留著別名、換成比較好的提示；或寫沒有版本的名稱；或清空設定）。現在直接看檔案裡的版本。
  - 練習 1 沒有跑回歸測試、在後面加 `|| true`、先評估才做回歸測試、把金鑰直接寫進 workflow，都會過關。現在多開一個 `friendlier-tone` 的 pull request：評估 93.0%，但 12 題裡又答錯 1 題，一定要停在回歸測試，而且不能已經評估過。
  - 終端機原本在「新提示加新模型」印出舊模型的名稱與分數。現在日誌寫的是實際回答的版本，每種組合都有自己的分數。
  - 必要的檢查只設 `evaluate` 會有漏洞：單元測試失敗時它被略過，可能擋不住合併；用 `if` 略過的檢查會回報成功。課文照 GitHub 文件改寫。
  - 標準誤說的是「換另外 200 題」的誤差，不是同一份題目重跑的變動，兩種原因分開寫。
  - 不用管線的那種修法要加 `if: ${{ !cancelled() }}`；提示 3 的 `sed` 原本少了檔名。
- **第二輪校對**（同一位檢查者，只看改過的地方）：範例與數字全部相符。又找到並已修正的：
  - 練習 3 接受寫死的 `@sha256:…`，這樣的 workflow 以後每次都部署同一個舊映像。現在 workflow 要讀 `needs.image.outputs.`；檢查者試過的九種正確寫法都還通過。
  - 練習 3 的解說原本說「版本和提示一起換」，和 OPS06 教的「一次只改一樣」相反。改成先換提示（94.0%）、再換版本（90.5%），兩次都在終端機跑過。
  - 練習 2 的解說說報告看得到哪些題目答錯，其實只有模型與分數。
  - 修好 `paths` 之前就開了 pull request 的人會卡住，提示 4 補上關掉再重開的做法。
  - 練習 1 的題目與解說、評估門檻與 pull request 兩段太長，拆短。
- **還有一點檢查不到**：`evaluate` 有沒有寫 `needs: test`。現有的檢查種類看不出來，練習的解說請學習者自己用 `git diff` 確認。
- **瀏覽器**（靜態輸出，`cf59ff3d` 的建置，同步之前；之後課程內容沒有再改）：
  - 新的 `e2e/delivery-gate.spec.ts`（探索器說「映像」並停在評估、表格練習只用鍵盤、終端機練習照解答輸入）：Chromium 與 WebKit、桌機與模擬手機，12 項全部通過。
  - Chromium 桌機與模擬手機：整份 `lesson-lists`、`terminal-files`、`curriculum`、`navigation`、`model-registry`、`answer-boxes`，535 項通過、3 項略過、0 失敗。
  - WebKit 桌機與模擬手機：同一組但不含 `lesson-lists`，381 項通過、3 項略過、4 項失敗。失敗的是 D05 與 A11／A12 的方向鍵，既有的瀏覽器差異（見 KNOWN_ISSUES）。
  - 這一課在 Chromium 與 WebKit 的寬 1280、390（亮色與深色）、320 px 與 320 px 加文字 200%，直接開啟與由清單點入：沒有左右捲動、錯誤訊息、失敗的請求、露出的標記與沒有名稱的控制項；8 題測驗與終端機都能作答。390 與 320 px 逐字量過 38,751 個看得見的字，沒有一個超出畫面。
- **JavaScript 大小**（和 main `24568b6b` 的靜態輸出比較，因此也含 OPS10）：原有的 488 頁都沒有多載入檔案，474 頁大小不變，其餘最多多 52 bytes；CSS 不變。新的一頁載入 1,035 kB（gzip），比只有終端機的課（例如 CICD04，983 kB）多 52 kB，多的是管線探索器。
- **同步 main `0bea53ae` 之後**（本機）：TypeScript 0、ESLint 0 errors；整套單元測試 10,127 項通過、996 項依條件略過、0 失敗。兩份進度文件由腳本重新產生。
- **沒有涵蓋**：分支的完整 E2E（`next start`）由 coordinator 啟動；慢速網路下第一次使用的時間沒有量；Firefox 沒有執行（本機無法啟動）；沒有真機，WebKit 不是安裝版 Safari。

### OPS-7：OPS10 資料與特徵管線（2026-12-16，批次 146，`ops/10-feature-pipelines`，同步 main `24568b6b`，461 → 462）

- **內容**：OPS10（`python-code`，中級，70 分，6 段、7 個 Python 範例、4 個 Python 練習、8 題）。只用標準函式庫，沒有新引擎，沒有動元件與樣式。紀錄與事件都是模擬資料。
- **程式**：範例與練習的輸出都在 CI 實際執行比對；另外在 Python 3.15 用兩個雜湊種子各跑一次，輸出相同。四個練習共 32 組測資。練習 4（哪幾天要重跑）照 coordinator 的要求涵蓋：沒有遺漏、漏一天、連續漏幾天、遲到的資料改正舊日子、改正的那天超出視窗、同一天跑兩次。把 23 種常見的錯誤寫法放進解答，22 種會被測資抓到；剩下的一種（結算時把「到」寫成「超過」）在 400 組隨機輸入的輸出和正解完全相同，不是漏掉的錯誤。
- **內容校對**：由沒有參與撰寫的檢查者用自己的程式重算全部數字，8 題與 4 個練習沒看答案先作答，全部相符。練習 4 與「90 天」的範例是之後才改寫的，見下面〈第三輪〉。前兩輪改的是說法：
  - 統計表可以直接蓋過去，模型用的特徵改正後要另外存成新的一版；原本的寫法前後矛盾。
  - 「不知道」和「0 次」的例子改成來源那天沒有傳資料，因為課文的特徵本來就讓沒有紀錄的讀者得到 0。
  - 回填包含補算與重算，不只是改了算法；第 30–40 分還沒結算的原因，是沒有看到借書時間更晚的事件。
  - 串流範例的遲到判斷改成照水位線，和練習 3 的規則相同；檢查者用 60,000 組隨機輸入比對，沒有不同。
- **第三輪校對**（練習 4 與「90 天」改寫之後，同一位檢查者）：只看題目寫的程式通過全部 12 組測資，和參考解答在 20,000 組隨機執行紀錄上相同；90 天的日期也各自算出同樣結果。找到並已修正的：
  - 「遲到的紀錄」有兩種相反的說法：晚登記的算在登記那天，不用改歷史；當天漏傳、後來補齊的，才要重跑用到那一天的日期。現在分開寫。
  - 練習 4 的第二個提示會讓人只比較同一天，照做會錯 5 組，已改寫。
  - 特徵庫的範例原本是往後加，重跑舊的一天會讓「現在的值」變回舊值，違反第 6 節自己的規則。改成依日期存，輸出不變。
  - 練習 4 說明改正後要存成新的一版；新鮮度的檢查指明是哪一個範例。
- **90 天的數字**：「3 月 2 日的紀錄改正了，3 月 3 日到 5 月 31 日共 90 天要重算」由課文的範例算出，`ops-capability` 另外用自己的算法對照；往前數 1 到 90 天，當天不算。
- **輸出寬度**：7 個範例的輸出都在 42 個字以內，手機上不會折行（原本有 16 行超過）。
- **單元測試**（本機）：TypeScript、ESLint（0 errors）通過；讀取課程資料的 326 個測試檔 7,418 項通過、368 項依條件略過（在校對修改之前）；修改之後重跑程式、題目、發布閘門與路由快照等 7 個檔，2,207 項通過、440 項略過。登記之前先跑過新測試，6 項因為還沒有這一課而失敗。路由快照只多 `data-and-feature-pipelines`。
- **同步 main `24568b6b` 之後**：TypeScript 0、ESLint 0 errors；課程、題目、發布閘門、路由快照、區域與世界設定等 9 個檔，2,234 項通過、440 項略過。第三輪校對的修改之後，重跑這一課的程式、題目與閘門，54 項通過。
- **瀏覽器**（靜態輸出，`8576497d` 的建置；之後只改了一句程式註解）：
  - Chromium 桌機與模擬手機：整份 `lesson-lists`、`navigation`、`curriculum`，299 項通過、3 項略過、0 失敗。
  - WebKit 桌機與模擬手機：`curriculum`、`navigation`，145 項通過、3 項略過、4 項失敗。失敗的是 D05 與 A11／A12 的方向鍵，在沒有這一課的 main 建置上同樣失敗，是既有的瀏覽器差異（見 KNOWN_ISSUES）。
  - 這一課在 Chromium 與 WebKit 的寬 1280、390、320 px 與 320 px 加文字 200%：沒有左右捲動、錯誤訊息、失敗的請求與露出的標記；範例的輸出沒有折行。390 px 另外看過深色主題。
  - 練習的「範例」方框會折行，和已上線的 OPS07 相同，是全站的版面：桌機上每個方框只有 152 px 寬，旁邊還有空位。這一批沒有改。
- **每一頁的 JavaScript 沒有改變**：同一個 main（`24568b6b`）與這個分支各建置一次靜態輸出，比對 HTML 指名的程式檔。原有的 488 頁，檔名與大小全部相同，CSS 也相同；全站的 172 個程式檔總大小相同（15,063,969 bytes）。新的一頁用的檔案和 OPS07 完全相同。
- **沒有涵蓋**：分支的完整 E2E（`next start`）；Firefox 沒有執行（本機無法啟動）；沒有真機，WebKit 不是安裝版 Safari。

### OPS-6：OPS09 模型註冊與版本管理（2026-12-16，批次 145，`ops/9-pipelines`，從 main `c2d01d56` 開始，同步 `9018916a`、`251fdfb8` 與 `faa8168c`，458 → 459）

- **內容**：OPS09（新活動 `pipeline-diagram`，中級，60 分，7 段、3 個管線探索器、4 個練習、8 題）。圖書館把讀者的來訊分成緊急與一般，同一條訓練管線執行六次。分數、分鐘與版本都是示意資料，畫面旁都標。
- **引擎（D7）的兩項修正，各自一個 commit**：
  - **比較只用同一份題目**（`0eca1d0c`）：換了評估題目不會產生新的模型；正式環境的模型沒有那份題目的評估時，替它補一次，分鐘數算進去；沒有共同題目就回答「不能比較」，不晉升。
  - **核准不再沿用**（`8fe8d94c`）：以前核准過的模型要再上線，得重新比較、重新核准。修正前，80.0% 的舊模型換回來，不用比較、也沒有人看過，就取代 90.0% 的模型；這項重現測試與三種相鄰的情況都先失敗。
  - 原有測試沒有改任何預期值。新舊引擎比對 6,000 條隨機管線：題目沒有換過的 3,402 條，第一項修正前後完全相同；沒有核准階段的 2,992 條，第二項修正前後逐欄相同。有核准階段的 3,008 條，204 條不同，第一個不同的地方都是被沿用的核准，它前面與旁邊的階段都相同；舊引擎在其中 97 條讓沒有贏的模型上線，新引擎 0 條。觸發條件看正式環境指標時，之後執行的日子可能不同，因為正式環境的模型不同了。
  - 已上線的課沒有用到管線引擎，所以沒有課文數字或答案要改。OPS09 也沒有核准階段，第二項修正是給 OPS12 的。
- **設計題不會只填極端值就通過**：4,182 種規則，228 種通過（以準確率為主 200、以召回率為主 28）。原本的題目不訂「至少多多少」也能過關，獨立檢查時發現，把 m2 改成兩項都略高於 m1；現在以準確率為主時，差距 0 到 0.6 配任何下限都過不了（測試逐一列舉）。「要先由人核准」在作答前就寫明。
- **內容校對**：由沒有參與撰寫的檢查者用自己的程式重算全部數字，沒有錯；8 題與 4 個練習沒看答案先作答，全部相符。改的是說法：粗略估計的方向（通常偏大）、至少要差到誤差的兩倍、下限跟著題目訂、讀者要求停用來訊時要先查清楚收進哪幾版、別名在全部換過去之後才改。
- **MLflow 的六句敘述**在 2026-12-16 逐字核對過官方文件的 Model Registry 與 Workflow 兩頁。文件沒有提到內建的核准步驟，課文不寫有或沒有。
- **看畫面才發現的**：手機上「階段」表的第一欄太窄，兩個字的名稱折成兩行；補上英文名稱後欄寬足夠。載入時的預留高度原本是猜的 500 px，量 19 種寬度後改成 460（最小 465）。
- **頁面檢查**（本機靜態站，Chromium 與 WebKit；1280、390、320 px 與 320 px 加 200% 文字，1280 與 390 px 另從連結進入，共 12 次載入）：沒有水平捲動、主控台訊息、失敗的請求、過小或沒有名稱的控制項；8 題全對；只看準確率的規則會被擋下並說明是 m4，參考解答通過；換成 e2 先回答不能比較，補一次評估後得到 83.8%。
- **瀏覽器測試**：`model-registry`（新，4 項）與 `answer-boxes` 在桌機與模擬手機、Chromium 與 WebKit 共 72 項通過。`terminal-files` 加上管線的畫面、練習、檢查與計算：只有 OPS09 可以下載；Chromium 桌機與手機 190 項通過。
- **大小**（靜態輸出，和 main `9018916a` 逐頁比 HTML 裡列出的檔案）：沒有任何一頁多載入檔案。443 堂課多 639 B（gzip 123 B），是新檔案的名稱與位置；有 DevOps 探索器的 13 堂多 852–1,262 B（gzip 200–386 B）；樣式多 677 B（gzip 79 B）。首頁、島嶼與區域的程式沒有變。OPS09 這一頁 18 個程式檔，gzip 331.6 KB（OPS08 是 330.2 KB）。
- **兩項舊測試改了說法，沒有少檢查**：`dsy-capability` 與 `cloud-capability` 原本說 `pipeline-diagram` 不存在，現在改成那兩座島沒有一堂課用它。
- **WebKit**（靜態站，桌機與模擬手機）：`curriculum`、`navigation`、`large-text`、`press-kept`、`part-failure` 共 1,091 項通過、27 項依螢幕大小略過、4 項失敗。失敗的是 D05 與 A11／A12 的方向鍵，桌機與手機各一次，是已記錄的 macOS 鍵盤慣例（`CROSS_BROWSER_ACCEPTANCE.md` §4.2）。
- **單元測試**（本機，負載 30 到 55，同時有別的 Session 在跑）：第一次全部執行有 64 項失敗，其中 4 項是新活動與新頁面該更新的清單和快照，已更新；其餘是 5 秒時限。18 個有失敗的檔案重跑，剩 `dl12-facts`、`dl19-facts`、`dl23-facts` 的 7 項，錯誤全部是「Test timed out in 5000ms」，這個分支沒有改到它們。同步 `9018916a` 之後，`curriculum.test.ts` 的 DL25 在負載約 38 時仍有一次 8.0 秒。負載降到約 9 之後重跑，全部通過。時限沒有改。
- **同步 `251fdfb8`（課程清單預設收合）之後**（`b54f68f5`，從乾淨的複本）：靜態輸出建置、TypeScript、ESLint（0 errors，12 個既有警告）、兩份進度文件、preflight 通過；相關的 37 個單元測試檔 1,117 項一次通過，包含 DL25；頁面檢查 12 次載入全部通過，從課綱進入時先按「全部展開」；Chromium 桌機與手機的 `model-registry`、`terminal-files`、`catalog-accordion`、`answer-boxes` 共 244 項通過。上面的大小與 WebKit 是這次同步之前量的。
- **同步 `faa8168c`（批次 141，LLM04、LLM05）之後**（`89a9e9c9`，從乾淨的複本）：這次同步只帶進教材、測試與文件，沒有共用程式。靜態輸出與 CI 用的建置（試題與區域世界旗標開啟）、TypeScript、ESLint、進度文件、preflight（含建置檢查）都通過；42 個相關單元測試檔 1,390 項通過，其中 `world-review` 第一次因 10 秒的準備時限失敗（負載約 20），單獨重跑 9 項通過；Chromium 桌機與手機 282 項通過、2 項依螢幕大小略過；頁面檢查全部通過。私人題庫洩漏掃描 `origin/main..` 的全部內容與 commit 訊息：乾淨。
- **正式站**（#305 合併為 main `e59d6d77` 並上線；2026-12-16 驗收時正式站是 `24568b6b`，前後相同）：
  - `model-registry.spec.ts` 4 項 × Chromium、WebKit × 桌機、模擬手機，16 項通過：看一次執行、自己再執行、換模型比較、晉升規則；鍵盤操作與焦點、答錯時說明是哪個模型。
  - 寬 1280、390、320 px 與 320 px 加文字 200%，兩種瀏覽器共 12 次載入（含從課綱按連結）：沒有左右捲動、錯誤訊息、失敗的請求與被切掉的文字；8 題全對，常見的錯誤規則被擋下，參考解答通過。
  - 淺色與深色：探索器、練習與測驗共 318 段文字，8 種組合的對比都達到 4.5:1（大字 3:1）。
  - 另外三堂 DevOps 課（`deployment-strategies`、CICD15、OPS08）捲到底，都沒有下載管線的檔案；OPS09 有。
- Firefox 沒有執行（本機無法啟動）；模擬手機不是真機，WebKit 不是安裝版 Safari。

### ANSWER-BOXES：手機上練習表格的答案格不用先滑動（2026-12-16，+0，`fix/answer-boxes`，從 main `a4785842` 開始，同步 `c2d01d56`）

- **問題與修正**見 `KNOWN_ISSUES`。只改一條樣式，教材與元件不變。
- **逐堂量測**（454 堂，Chromium，320、375、390 px，文字 100% 與 200%；所有可以水平捲動的框裡的輸入框、選單與按鈕，不只 DevOps）：修正前 12 堂有被切掉的答案格，修正後 0 堂。其他有類似表格的課（語言模型、個案分析等）修正前就沒有這個問題。
- **`e2e/answer-boxes.spec.ts`**：每一堂都檢查三種寬度與兩種文字大小，答案格要完整看得到、至少 64 px 寬，而且中心點按下去就是那一格。修正前，12 堂在桌機與手機的 Chromium 共 24 項全部失敗。修正並同步 OPS08 之後是 13 堂，Chromium 與 WebKit 的桌機與手機共 52 項，重複四輪、208 項全部通過。
  - 寫這個測試時的教訓：`scrollIntoView` 也會把表格往左捲，答案格就「看得到」了，第一版因此漏掉 CICD15。測試只能上下捲動。
  - 改變視窗寬度之後要先等 `drawn()`：減少動態效果時，改變後的第一個畫面還留著原本寬度的邊距，答案格量到 56 px（畫好之後是 72 px）。沒有等的版本，在桌機 WebKit 有 3 項失敗；逐格量測時兩種引擎各 12 次，WebKit 有 4 次、Chromium 有 5 次遇到。
- **試過但不夠的做法**：只讓每一列的標題折行，320 px 加 200% 文字時還差 10 px，因為欄名「要填的值」也不折行。
- **桌機**：1280 與 768 px 沒有任何一列變高或折行；兩欄固定在六比四，各個表格的答案格因此對齊。
- **相關的單元測試**：25 個檔案、1,509 項通過（合併 #297 之前）。Firefox 沒有執行（本機無法啟動）。
- **正式站驗收**（2026-12-16，`/version.json` = `251fdfb8`，已包含 #300；檢查前後版本相同）：抽查 CICD01、CICD12、KUB12、KUB14、OPS08，通過。
  - `answer-boxes` 直接對正式站執行：五堂 × 桌機與模擬手機 × Chromium 與 WebKit，20 項通過。每一項都量 320、375、390 px，文字 100% 與 200%。
  - 文字 200% 時，在 320 與 375 px 逐格點一下並輸入：兩種引擎共 196 格次（每輪 49 格）都輸入成功。表格與頁面都沒有水平捲動，沒有主控台訊息或失敗的請求。375 與 320 px 的 WebKit 畫面也看過。
  - 輸入檢查的前幾版有漏掉的字，原因都在檢查程式：在畫面同一點 300 毫秒內連點兩次，Chromium 當成雙擊；載入後才放大文字，WebKit 還在重新排版就點下去（等 0.4 秒時 8 次有 8 次移動，等 4 秒或一般文字大小時 0 次）。改成頁面靜止後再點、每格間隔 0.4 秒。
  - 200% 的模擬只放大文字變數；手機的輸入框固定 16 px（避免 iOS 放大頁面），所以格子裡的字沒有跟著放大。這是模擬方式的限制，沒有用真機確認。

### OPS07 正式站驗收（2026-12-16，`/version.json` = `a4785842`）

- 桌機與模擬手機 × Chromium 與 WebKit × 從課綱連結進入與直接開啟，共 8 輪，全部通過，沒有主控台訊息、失敗的請求或水平捲動。
- OPS07 沒有探索器，是 Python 課。頁面上的 53 段輸出與測資都和教材相同；三個練習的提示、測資與參考解答共 9 個區塊都能打開；八題全對。
- Chromium 用頁面的複製按鈕取得 8 支程式，再用 Python 執行：5 個範例與 3 個參考解答的 24 組輸入，共 29 項輸出都和頁面相同。WebKit 沒有測複製的內容。
- 首頁：等待時顯示「準備 3D 場景中 · 也可以用清單導航」，地圖出現後消失；舊的「清單導航隨時可用」已經沒有。
- 模擬手機不是真機，WebKit 不是安裝版 Safari。

### OPS-5：OPS08 自動擴展與負載管理（2026-12-16，批次 140，454 → 455）

- **內容**：OPS08（`deployment-simulator`，中級，65 分，4 個練習、8 題）。圖書館的問答服務在考試週從每分鐘 60 個請求變成 300 個，新機器兩分半鐘後才能用。逐分鐘比較看使用率與看待處理的請求數兩種規則、冷啟動與縮放到零、佇列上限與背壓、機器收得太快。
- **模擬器**：計算（D8，`scaling.ts`）已在 main，這一批加上畫面、查詢與設計題 `scaling-plan`。全部是模擬值，輸出旁邊都標；模擬沒有包含重試，執行個體分鐘包含啟動中的機器，課文都寫明。
- **設計題用三種日子檢查，條件在作答前寫明**：考試週拒絕 ≤ 180、執行個體分鐘 ≤ 170；平常日執行個體分鐘 ≤ 120；超量日最久等 ≤ 3 分鐘。列舉 130,152 種設定，通過 2,035 種（1.6%）：看請求數 1,452 種，看使用率 583 種。每個條件都有只有它能擋下的設定（16,779、1,511、1,710、29,860 種）。
  - 最多只開 5 台的設定也會通過：考試週更省（146 個執行個體分鐘），但超量日拒絕 3,120 個，8 台是 2,040 個。參考解答的說明寫明這個取捨。
- **內容校對**：由沒有參與撰寫的檢查者用自己寫的模擬重算全部數字，沒有錯；8 題與 4 個練習的答案都對。改的是說法，例如「減少」是減到最近 5 分鐘裡最大的台數，不是一次減到最少。
- **看畫面才發現的**（自動檢查都通過）：手機上比較表要往左滑才看得到費用，把那一欄移到前面；前兩個練習的答案格被長標題擠到畫面外，標題改短。`e2e/autoscaling.spec.ts` 會擋下答案格再被擠出去。既有的 5 堂 DevOps 課也有這個問題，寫在 `KNOWN_ISSUES`，這一批沒有改。
- **擴展的程式只有這一課下載**（靜態輸出，和 OPS07 `f6887348` 逐頁比 HTML 裡列出的 JavaScript）：
  - 沒有 DevOps 探索器的 442 堂多 664–683 B（gzip 127–138 B），只是兩個新檔案的名稱與位置；首頁、島嶼、區域是 0。
  - 有探索器的 12 堂多 1.5–2.0 KB（gzip 0.5–1.5 KB）、多 1–2 個檔案，都沒有下載 `scaling-check.ts` 與擴展的畫面。
  - OPS08 這一頁 18 個程式檔，gzip 347 KB（OPS06 是 341 KB）。
- **一起修正**：
  - `/islands` 在文字 200% 時水平捲動（見 `KNOWN_ISSUES`）。390 px 只有 WebKit 會失敗，只在本機驗證。
  - WebKit 的主控台守門認得靜態站的網址（`e2e/engine-noise.ts`，規則見 `CROSS_BROWSER_ACCEPTANCE.md` §6.2）。Chromium 沒有這些規則。
- **頁面檢查**（本機靜態站，Chromium 與 WebKit；1280、390、320 px 與 320 px 加 200% 文字，1280 與 390 px 另從連結進入）：沒有水平捲動、主控台訊息、失敗的請求、過小或沒有名稱的控制項、被切掉的圖表文字；8 題全對；設計題的錯誤設定會說明是哪一天、差多少，參考解答通過。
- **`e2e/autoscaling.spec.ts`**：3 項 × 桌機與手機 × Chromium 與 WebKit，12 項通過。設計題那一項只用鍵盤；WebKit 的選單是用 `selectOption` 選的，不算鍵盤操作。
- **WebKit 的 `curriculum` 與 `navigation`**（靜態站，新的守門規則，桌機與手機）：145 項通過、4 項失敗、3 項依螢幕大小略過。失敗的是 D05 與 A11／A12，都是 macOS 的方向鍵慣例（`CROSS_BROWSER_ACCEPTANCE.md` §4.2）；沒有一項因為「due to access control checks」失敗。
- **`e2e/terminal-files.spec.ts`** 加上擴展的畫面、欄位、計算與檢查：只有 OPS08 可以下載。
- **本機檢查**（`c6a2060a`，基底 main `a4785842`，從乾淨的複本）：靜態輸出建置、TypeScript、ESLint（0 errors，12 個既有警告）、兩份進度文件、preflight 通過；相關的 41 個單元測試檔，40 個一次通過（990 項），`world-review` 第一次在負載約 19 時超過 10 秒的準備時限，單獨重跑 9 項通過。Chromium 桌機與手機：`autoscaling`、`terminal-files`、`shadow-rollout` 共 196 項通過。完整 Vitest 以 PR 的 CI 為準，完整 Chromium E2E 以分支的 workflow 為準。
- 慢速網路的紀錄：2026-12-16 已量，見 TERMINAL-LAZY 與 P0 兩段。Firefox 沒有執行（本機無法啟動）。
- **正式站驗收**（2026-12-16，`/version.json` 前後都是 `c2d01d56`，Chromium 與 WebKit，動態減少）：**通過**。
  - 1280、390、320 px 與 320 px 加 200% 文字，1280 與 390 px 另從 `/curriculum` 的連結進入，共 12 次載入：沒有水平捲動、主控台訊息、失敗的請求、過小或沒有名稱的控制項、被切掉的圖表文字。直接開啟的 8 次，8 題全對；佇列填 3,000 會被擋下並說明是超量日、差多少分鐘，參考解答通過。
  - 四個擴展模擬的畫面文字，和本機靜態站（`c6a2060a`）逐字相同，桌機與模擬手機、兩種瀏覽器。
  - `/islands` 在 320 與 390 px、文字 100% 與 200%：水平捲動 0 px，標題、地圖與三座島都在，沒有失敗的請求。主控台只有 three.js 的兩則棄用警告，是既有的。
  - 模擬手機不是真機，WebKit 不是安裝版 Safari。

### OPS-4：OPS07 GPU 推論與批次處理（2026-12-16，批次 139，`ops/7-gpu-inference`，從 main `bd618b83` 開始，同步 `325b2ba0`，453 → 454）

- **內容**：OPS07（`deployment-simulator`，進階，70 分，3 個練習、8 題），`python-code`，只用標準函式庫。GPU 記憶體花在權重與 KV cache、能同時服務幾個對話；批次變大時總吞吐量與每個人的速度；靜態與連續批次；人數從 1 加到 32 的模擬測試（p50、p95）與真的 GPU 上的量測步驟；張量平行、多副本與量化；四種設定選一種。
- **真的與模擬的**：記憶體是算式。所有毫秒數由課文寫明的規則（一步 20 毫秒，每個對話再加 1 毫秒）與假時鐘產生，輸出旁邊都標「模擬值」；品質分數與每張卡每小時的費用是假設的數字。沒有執行 vLLM 或任何推論伺服器，三個設定名稱查自官方文件（2026-12-15）。
- **練習 3 比總費用，不比卡數**：24 GB 與 80 GB 的卡價格不同，張數不能直接比。先去掉品質不合格與沒達到服務目標的設定，再選總費用最低的；同費用選品質高的，再相同取先出現的；一級都沒達標算不可行。測資包含張數較少但總費用較高的設定。12 種常見的錯誤寫法，每一種都至少有一組測資擋下。降低成本的方法留給 OPS16。
- **內容校對**：由沒有參與撰寫的檢查者重算全部數字，三個練習只看題目各寫一次，八題全部作答（作答前看到了答案的編號，所以測驗不算完全獨立）。改掉的錯誤：練習 2 有一組測資寫「剛好在一步結束時到」，實際卻在途中，所以那條規則沒有測到；70B 那一段的算式少了「除以合起來的張數」與 5 毫秒；量化「每個 token 反而更快」說得太滿；p95 在解釋之前就用了。
- **看畫面才發現的**：手機上量測表的每一列都折成兩行，對不起欄位，因為輸出寬 65 個字，手機約放得下 42 個。五個範例的輸出都改成 42 個字以內。
- **影子時間的訊息**：OPS06 的影子時間上限是 120 分鐘，訊息原本只說「要填 1 以上」。改成「1 到 120 的整數分鐘」，先寫會失敗的測試。
- **首頁等待文字**（`fix/home-map-waiting-text`，一起合併，+0）：「清單導航隨時可用」改成「也可以用清單導航」，只改兩個元件的這一句。扣住 3D 場景的檔案讓這一行停在畫面上，在同一個位置比較新舊文字：Chromium 與 WebKit，首頁與 `/islands`，寬 320、390、1280 px，文字 100% 與 200%，共 24 種，行數、位置與高度都相同，沒有截斷。過程中發現 `/islands` 的標題區在文字 200% 時太寬，是既有問題，寫在 `KNOWN_ISSUES`。
- **大小**（靜態輸出，和 main `14c2cc94` 逐頁比）：沒有任何一頁多載入檔案，樣式沒有變；440 堂課的未壓縮大小相同，用到 DevOps 探索器的 12 頁多 2–4 個位元組（影子時間的訊息）。新的一頁和一般 Python 課載入相同的 15 個程式檔。
- **檢查**：型別、ESLint、完整 Vitest、preflight 與建置以 PR 的 CI 為準；完整 E2E 在分支上手動執行（`e2e.yml`，`next start`，Chromium 桌機與手機尺寸）：run 49692112087，`dc3d44bc`，3,256 項通過、0 失敗（coordinator 提供）。之後同步 #289（DL25）、#290、#293 與 #295（E44），還沒有再跑完整 E2E。本機只補 GitHub 沒有的 WebKit。大小是同步 #290（只改樣式與一個元件）之前量的。
- **WebKit**（Playwright，靜態站，`dc3d44bc`，桌機與手機，同步 #289 之前）：課程頁在 1280、390、320 px 與 320 px／200% 文字都沒有水平捲動和主控台錯誤，八題全對。十個相關的 E2E 檔沒有發現這一堂造成的失敗。
  - `curriculum` 與 `navigation` 在 main `14c2cc94` 也跑一次對照。真正的失敗兩邊相同，共 4 項：D05 與 A11／A12 的方向鍵，手機與桌機各一次，是已記錄的 macOS 鍵盤慣例（`CROSS_BROWSER_ACCEPTANCE.md` §4.2）。
  - 其餘失敗（main 50 項、OPS07 55 項）只有主控台守門：WebKit 把換頁時中止的請求報成「due to access control checks」，測試內容都有通過。`e2e/browser-input.ts` 的規則是照舊正式站的網址寫的，認不得靜態站的網址；修正放在 OPS08 的 PR。
  - 專案名稱要用 `desktop`／`mobile` 開頭，測試靠它分辨手機；用別的名稱，側欄的 4 項會假失敗。
- **環境現象，不是程式錯誤**：`world-review.test.tsx` 與 `route-contract.test.ts` 在全新的副本第一次執行、本機負載約 18 時，載入頁面的 `beforeAll` 會超過 10 秒。原樣重跑都通過（兩次），時限不加長。CI 上若出現一次就要查。
- 終端機課與 DevOps 課在慢速網路的紀錄：2026-12-16 已量，見 TERMINAL-LAZY 與 P0 兩段。
- **沒有涵蓋**：Firefox（本機打不開）、真機、安裝版 Safari（Playwright 的 WebKit 不是 Safari）、螢幕報讀器、正式站（合併後再測）；沒有在真的 GPU 上量過。

### OPS-3：OPS06 部署模式（2026-12-16，批次 137，`ops/6-deployment-patterns`，從 main `7f70e31c` 開始，同步 `bee2c40b`，449 → 450）

- **內容**：OPS06（`deployment-simulator`，中級，60 分，4 個練習、8 題）。同一個有問題的模型 B 走過藍綠、金絲雀與影子，逐分鐘比較碰到錯誤的請求、機器與推論；影子開太小，正常的模型也會被擋下；影子看不到的事；只改提示的發布；即時、批次與邊緣推論。
- **模擬器多了什麼**：部署模擬（D2）的影子階段 #254 已經會算，這次接上 4 個查詢、設計題的兩個欄位與畫面。設計題另加 `missed`：同樣的步驟、不含影子，再對「影子看不到的問題」模擬一次。少了它，「影子通過後直接開到 100%」也會通過。題目與按鈕旁的說明在作答前就寫明會模擬兩次；錯誤訊息以「影子看不到的問題：」開頭。
- **設計題不會只填極端值就通過**：列舉 44,640 種計畫，420 種通過。反例附在題目的常見錯誤裡：影子太小（樣本不足）、影子 100%（機器與推論超過上限）、每一步都拖長（太慢也太貴）、影子之後直接 100%、第一步太短。
- **沒有影子的舊情境和 main 相同**：全站用到部署模擬的舊課只有 CICD10（8 個情境）、CICD13（5 個）、CICD15（2 個）；KUB 的課沒有用到。`tests/rollout-as-before.test.tsx` 比對三堂的結果、每分鐘的數字、畫面與練習，基準 `tests/fixtures/rollout-main-7f70e31c.json` 由 main `7f70e31c` 自己的程式產生，不是改過的引擎。改引擎時不要重新產生這個基準。
- **內容校對**：由沒有參與撰寫的檢查者重算全部數字並作答。改掉的錯誤：一組「其他答案」其實不通過；工具呼叫的例子和課文自己的規則矛盾；幾處說得太滿（時間、費用、邊緣裝置、Istio 與 KServe 各自提供的功能，後者對照過官方文件）。之後自己查出參考解答漏寫影子，已補測試並修正。
- **模擬的限制，課文都寫明**：錯誤率是固定比例，真實流量會波動；500 個請求只是這個例子的門檻；模型 B 造成的錯誤是 0，不代表沒有任何錯誤，也不代表影子一定抓得到問題；提示可能改設定就生效，60 秒是為了沿用同一個模擬；批次與邊緣推論沒有模擬。
- **大小**（靜態輸出，main `91129344` → 這個分支；`bee2c40b` 只多了治理文件）：沒有用到 DevOps 探索器的 438 堂課、課程列表、首頁、島嶼、區域、實驗頁與 404 的 JavaScript 都是 **0 B**，CSS 與檔案數不變。用到探索器的 11 堂：其中 8 堂多 2.9–3.1 KB（gzip 約 1.1 KB），CICD10、CICD13、CICD15 多 7.5–7.6 KB（gzip 約 2.4 KB）。
  - 第一次量到 68 堂終端機課與終端機實驗頁各多 296 B（gzip 約 80 B）：終端機引擎也載入 `rollout.ts`，影子的範圍檢查跟著進了共用檔案。移到 `src/lib/devops/shadow.ts` 之後是 0。
- **完整檢查**（`c470ee05`，之後只改文件）：TypeScript 0；ESLint 0 errors、12 warnings（和 main 相同）；Vitest 381 個檔案 8,793 passed、0 failed、19 skipped；發布前檢查、開旗標的建置、靜態建置與檢查都通過。
  - 瀏覽器（`next start` 與靜態輸出各一次）：`shadow-rollout`、`press-kept`、`terminal-files`、`part-failure`、`curriculum`、`navigation`、`explorer-hydration`、`exercise-hydration`、`phone-controls`、`text-tables`、`lesson-lists`、`steady-notes`、`regional-world`、`load-gates`，各 846 passed、52 skipped、0 failed（Chromium 桌機與手機尺寸）；`large-text` 只跑 OPS01–OPS06 與部分 CICD 課，各 24 passed。
  - OPS06 頁面（Chromium 與 WebKit；1280、390、320 px，以及 320 px 加 200% 文字；直接開啟，1280 與 390 px 另從連結進入）：沒有橫向捲動、主控台訊息、失敗的請求、過小或沒有名稱的控制項、被切掉的圖表文字。
  - 完整 E2E 沒有在本機跑，合併後由 main 執行。
- **正式站**（#286 合併為 main `bd618b83`，2026-12-16 07:49，Playwright）：手機 Chromium（Pixel 7）與 WebKit（iPhone 13 的尺寸，不是真的 iPhone），各從課綱連結進入一次、直接開啟一次，四次結果相同，沒有發現缺陷。
  - 設計題的兩種結果：影子 40%／2 分鐘之後直接 100%，不通過（影子看不到的問題造成 241 個錯誤，上限 165）；影子 10%／2 分鐘，不通過（只複製 180 個請求，樣本不足）；參考解答（40%／2 分鐘，20/3、50/3、100/3）通過。
  - 其他三題的參考答案都通過，測驗 8／8，六個模擬器都在，第一個按「下一步」會前進；沒有橫向捲動、主控台訊息或失敗的請求。
- **沒有涵蓋**：Firefox（本機打不開）、真機、安裝版 Safari（Playwright 的 WebKit 不是 Safari）、螢幕報讀器。

### ISOLATION-BROWSERS：WebKit 與 Firefox 的預覽隔離測試（2026-12-16，`ci/isolation-browsers`，+0，PR 待合併）

- **內容**：`e2e.yml` 多一個獨立的工作 `isolation`，用 `playwright.isolation.config.ts` 跑 `e2e/preview-isolation.spec.ts`：手機 WebKit 與桌機 Firefox 各 26 項，共 52 項。Chromium 的同一組測試照舊在 `browser` 與 `trials-ci`，沒有減少。
- **什麼時候跑**：main 的每次推送與手動執行；改到 `e2e.yml` 的 PR 也會跑。它**不是 `gates` 的必要項目**，先看一段時間是否穩定再決定。
- **怎樣才算通過**：兩種瀏覽器都在、各至少 26 項、每一項都通過。失敗、略過、重試後才過、少一項、少一種瀏覽器、沒有報告，都判為失敗（用九種報告試過）。不重試。超過 20 分鐘也算失敗。
- **瀏覽器版本**：跟著鎖定的 `@playwright/test` 1.64.1。Playwright 的 WebKit 不是 iPhone 的 Safari，也沒有實機的結果。
- **為什麼只用一種 WebKit 尺寸**：桌機與手機的 WebKit 是同一個引擎，歷次結果相同；目標是 10 分鐘內。本機一次一項，每種瀏覽器約 2 分 15 秒。GitHub 上整個工作 8.2 分鐘（2026-12-16，PR #317 的第一次執行，52 項、一次一項）。
- **已知限制**（不是略過，都寫在 `tests/support/webcode-isolation.ts` 的清單裡，有變化測試就會失敗）：
  - 擋不住的連線（`LIMITS`，KNOWN_ISSUES P1-44）：WebKit 與 Firefox 的 STUN、TCP 預先連線，以及 TURN 可以帶出頁面自己的文字。（WEBRTC-ISOLATION 之後只剩 TCP 預先連線。）
  - 瀏覽器在一般網頁上也不做的事（`NOT_IN`），對照組因此不要求：WebKit 的 `fetch-later`、`prefetch`，Firefox 的 `fetch-later`、`link-ping`。
  - 同一種瀏覽器有的版本沒有的功能，只有一項：WebKit 的 `webtransport`。對照組問頁面本身有沒有這個 API，沒有才不要求，並寫在測試結果上；有 API 卻送不出去仍是失敗。Chromium 與 Firefox 沒有這個例外。第一次在 GitHub 執行時，Linux 版 WebKit 的 `webtransport` 送不出去（macOS 版送得出去），對照組因此失敗，封閉的框沒有失敗。在本機把 API 拿掉，重現了同一個錯誤，修正後 WebKit 通過；換成「有 API 但永遠失敗」的版本，WebKit 照樣失敗。所以 GitHub 上的 WebKit 不能證明封閉的框擋得住 WebTransport，這一項在 WebKit 只有本機的 macOS 版測過。
- **本機結果**（2026-12-16，macOS，Playwright 1.64.1）：
  - 完整一輪 52 項通過、0 失敗、0 略過，4 分 43 秒（一次一項）。Chromium 的同一組 19 項通過。
  - 反向驗證，只改測試副本，做完還原並比對檔案：沙盒加上 `allow-same-origin`，手機 WebKit、桌機 Firefox、Chromium 的「讀不到課程頁的資料」都失敗（`srcdoc` 與 `data` 各一項）；拿掉預覽文件的 CSP，三種瀏覽器的四項全部失敗。
- **Firefox 的一個對照組有已知例外**：空白框裡的頁面偶爾不送出表單、POST 表單與連結，原因未查明，試過的等待都沒有用（KNOWN_ISSUES〈P1-44 的測試〉）。例外只有這三種、只在 Firefox，次數寫在報告的 `isolation` 註記；同樣三種做法從其他 12 種文件送出時，在 Firefox 也必須每次成功。名單由 `tests/e2e-workflow.test.ts` 固定。封閉的框沒有例外。
- **整批課程檢查（`curriculum.spec.ts`）**：WebKit 8 組通過。Firefox 的字幕檔訊息已解決；`NS_BINDING_ABORTED` 改成等要求完成再換頁之後仍偶爾出現（38 組中 3 組），再加一條窄規則，見 KNOWN_ISSUES。加上之後 Firefox 4 輪（單一 worker，4 分 42 秒）32 組全部通過、沒有逾時：字幕檔的規則每輪用到 1 次，換頁的規則 0 次（訊息沒有出現；瀏覽器裡的驗證見 WEBRTC-ISOLATION）。Chromium 的執行方式不變。單元測試 `tests/engine-noise.test.ts` 與 `tests/e2e-workflow.test.ts` 共 60 項通過。

### IOS-SIMULATOR-1：正式站在 iOS 模擬器的 Safari 上跑一次（2026-12-16，`87e266e0`，+0，只有文件）

- **範圍**：iPhone 17、iOS 27.3。iPad mini 沒有測（使用者當時沒有允許使用模擬器）。步驟、逐項結果與九項發現在 [IOS_SIMULATOR_RUNBOOK](IOS_SIMULATOR_RUNBOOK.md) §2、§5、§6。
- **結果**：22 項中 21 項通過；文字放大到 150% 時頁首被切掉，算失敗。發現 A、B、F、I 已由 PAGE-BARS 修正。
- **不能證明**：iPhone 實機、Android、Windows 都還沒有測。

### WEBRTC-ISOLATION：預覽頁不能再用 WebRTC（2026-12-16，`security/webrtc-isolation`，接在 ISOLATION-BROWSERS 之後，+0，#323，已上線；正式站的驗收在 [RELEASE_READINESS](RELEASE_READINESS.md) §5）

**可以說的是「試過的 33 種 WebRTC 做法都沒有送出」，不能說「完全不能連線」**：預先連線（`preconnect`）仍擋不住，範圍在 KNOWN_ISSUES〈P1-44 的預先連線〉。

- **修正**：預覽的 CSP 用每段程式的雜湊取代 `'unsafe-inline'`，每段程式先移除 WebRTC（`src/lib/webcode/script-policy.ts`）。沙盒屬性沒有改。各種做法的比較在 KNOWN_ISSUES〈P1-44 的 WebRTC 評估〉。
- **怎麼測**：只用本機的 TURN 伺服器與假資料，看伺服器收到什麼文字。

  | | Chromium 156 | WebKit 27.2 | Firefox 157 |
  |---|---|---|---|
  | 修正前的封閉預覽（探測用的 27 種做法） | 26 種送出 | 24～25 種 | 24 種 |
  | 修正後的封閉預覽（同樣 27 種） | 0 | 0 | 0 |
  | 固定在測試裡的 33 種：沒有任何限制的對照組 | 33 | 33 | 33 |
  | 同上：封閉預覽，`srcdoc` 與 `data:` | 0 | 0 | 0 |

- **拿掉任何一條規則，測試就會看到文字送出**（寫在測試裡，每次都跑）：拿掉「先移除」，三種瀏覽器都有 23 種送出；拿掉雜湊清單，Chromium 有 4 種、WebKit 與 Firefox 各 3 種從衍生的頁面送出。其餘幾種，兩條規則各自都擋得住。
- **對照組真的執行過**：沒有防護時，三種瀏覽器都是 33 種執行、33 種送出。檢查時發現一種做法在 Firefox 從來沒有執行過，原本是假性通過，已修正（KNOWN_ISSUES〈Firefox 有一種 WebRTC 做法曾經假性通過〉）。
- **反向驗證**（只改測試副本，做完還原並比對檔案）：正式程式拿掉「先移除」，或把雜湊清單換回 `'unsafe-inline'`，三種瀏覽器的 `srcdoc` 與 `data:` 兩項都失敗。
- **冒充檢查結果的測試**：第一次執行失敗，因為冒充的子框架用的是新寫的程式，新規則不讓它執行。改成兩項：用清單上的同一段程式冒充，訊息送到課程頁但不被採信；新寫的冒充程式不執行，課程頁收不到訊息，並有拿掉清單就收得到的對照。
- **隔離測試重寫**（`tests/support/webcode-isolation.ts`）：修正後頁面新寫的程式不會執行，舊的測試頁因此什麼都試不到，會假性通過。現在攻擊來自清單上的程式，由它把自己原樣帶到 13 種衍生文件；另有一項確認新寫的程式在這些文件裡都不執行。`tests/support/webcode-frame-page.ts` 的慢速計時器也因為同樣原因失效過，已改正，並加一項檢查計時器真的在。
- **已知限制的預期值**：Chromium 沒有；WebKit 與 Firefox 只剩 `TCP`（預先連線）。以前的 STUN 與 TURN 文字已移除。
- **結果**（2026-12-16，macOS，Playwright 1.64.1，本機的建置，一次一項）：
  - 隔離測試共 35 項。第一輪（當時 33 項）Chromium 與手機 WebKit 各失敗 1 項，桌機 Firefox 失敗 2 項，都是上面寫的測試問題。改好後只重跑改過的那一組（WebRTC 3 項、冒充 3 項），三種瀏覽器各 6 項通過；其餘 29 項在第一輪通過，之後沒有改。
  - 95 堂網頁課的 `curriculum-webcode.test.ts`：191 項通過。
  - 代表課的練習與 MOB09（WEB02、WEB08、WEB09、FE01、FE02、FE04、FE05、FE07、MOB09，共 10 項）：桌機 Firefox 10 項通過；手機 WebKit 9 項通過、**1 項失敗**（MOB09 的 Service Worker，P1-43 已記錄，main 停在同一個地方）。
  - `preview-heights --all`：95 堂、手機 WebKit 與 Linux 各三種寬度，高度都和 main 相同。提交的檔案只換了「畫預覽的程式」的標記。量完之後，測試指出新檔案 `script-policy.ts` 沒有列進「畫預覽的程式」，已補上；被量的程式沒有再變，所以只重算標記，沒有重新量。
  - 會列出檔案、或會讀網頁預覽程式的測試共 48 檔：2,332 項通過。
- **在 GitHub 才跑**：完整 Vitest、完整 E2E（Chromium），以及隔離工作（三種瀏覽器，正式建置）。
- **其他單元測試**：預覽引擎 `webcode-runner.test.ts` 其餘的 160 項、`webcode-script-policy.test.ts` 11 項（每課看兩頁；另外跑過一次所有網頁課的全部頁面，也通過）、預覽的 DOM 與文件組成測試通過。TypeScript、ESLint 0 錯誤。
- **課程**：FE01 與 FE05 教的注入（`innerHTML` 裡的 `onerror`）在三種瀏覽器照樣執行。FE01、FE05、FE12、WEB08、WEB14、MOB13、RWD10 等代表課的範例、解答與典型錯誤在 Chromium 通過。
- **效能**（這台電腦的 Node）：每頁多花的時間中位數 0.07 ms、最多 1 ms（MOB09）；React 的檔案第一次 9 ms，之後記住。
- **Firefox 換頁訊息的規則，已在瀏覽器裡驗證**（`e2e/engine-noise.spec.ts`，隔離工作與 Chromium 都會跑）：
  - 訊息 `NS_BINDING_ABORTED` 在一個沒有本站程式的頁面就能重現：背景程式剛啟動時換頁。它來自 Playwright 在每個背景程式裡載入的檔案，載入要經過頁面的主執行緒。
  - 原本的測試靠時間差：Mac 約 4 次出現 1 次，GitHub 的 Linux 是 60 次只有 2 次，因此失敗過一次（c4fa0818 的隔離工作）。現在讓頁面的主執行緒一直忙碌，同時陸續啟動背景程式，所以每次換頁都有正在載入的。測試換頁 5 次，**每一次都必須出現訊息**，沒有重試，也沒有放寬。
  - 本機 Firefox：連跑 20 次（100 次換頁）全過；只用低速核心、旁邊再跑 8 個佔滿處理器的程式時，10 次也全過。WebKit 與 Chromium 各 3 次，沒有這種訊息。「先不回應背景程式的檔案，再換頁」試過 20 次，一次都沒有出現。
  - 反向測試：拿掉忙碌、拿掉規則、規則改成不限換頁期間，三種都會失敗。頁面自己停掉背景程式，在忙碌的頁面上試 20 輪（每輪 10 個以上）也沒有出現訊息。
  - 規則只在換頁期間、只放過這一句。頁面沒有在換頁時，同樣的文字算錯誤；換頁期間的其他錯誤也照樣算。Chromium 與 WebKit 沒有這種訊息。
- **Firefox 對照組的三個例外改成有證據才放過**：漏掉的表單、POST 表單與連結，Firefox 其實已開始載入，再自己取消。四個瀏覽器同時跑 229 輪，漏 9 次，9 次都有取消的訊息。現在沒有這個訊息就失敗；封閉的預覽則連「開始了又取消」都不能有。
- **沒有涵蓋**：實機、Safari 本身、Windows 與 Android；DataChannel 的雙向傳輸沒有另外測。

### WEBKIT-LINKS：WebKit 換頁時對 `/`、`/curriculum`、`/learn` 的訊息（2026-12-16，`fix/webkit-header-links`，+0）

- **問題**：正式站上，「上一堂／下一堂只在同一座島內」在 WebKit 每次都失敗。畫面正確，是主控台守門擋下三句 `due to access control checks`。守門規則原本只認得課程、區域、實驗與島的網址，沒有頁首連結的三頁。
- **原因**（在正式站記錄頁面每一次 `fetch`，3 次都相同）：Next 先用 HEAD 預先問連結的頁面（200），再抓資料檔。離開頁面時資料檔被切斷，Next 在 2 毫秒內又問一次同一個連結，但頁面已經在離開，WebKit 直接拒絕，並寫出連結的網址。那一次請求沒有送出去，和伺服器的回答無關，學習者在畫面上看不到。
- **修正**：規則加上這三個完全相同的網址，只限 WebKit、只在頁面正在離開時。沒有改網站程式，也沒有改 `trackNavigation` 與 `isSiteConsoleError`。
- **訊息被放過，不算頁面沒有訊息**：WebKit 仍然印出這三句；守門只是不當成錯誤，並在測試報告裡用 `engine-noise` 逐句記下來。
- **沒有用 `requestsDone`**：只要很快離開頁面（重新整理、輸入網址）就會出現，不是測試連續開頁才有；其他連結本來就是用這條規則。
- **真正的失敗仍會失敗**：瀏覽器測試在停留的頁面上，對三個網址各試 500（Firefox 不印這種訊息）、轉到別的伺服器、內容種類錯誤；WebKit 另外試「不接受轉址」，訊息一字不差，仍然算錯誤。故意拿掉「只在離開時」的條件，這項測試就失敗。單元測試另有：離開時收到 500、別的主機、11 個很像的網址。
- **結果**：正式站同一個測試，舊規則 6／6 失敗、新規則 6／6 通過（桌機與手機 WebKit）。`engine-noise.spec.ts` 25／25（Chromium 與 WebKit 的桌機、手機，加 Firefox）；`engine-noise.test.ts` 63／63。
- **沒有涵蓋**：安裝版 Safari 與 iPhone。

### STEADY-REQUESTS：一直輪詢的範例，「網路請求」有固定高度（2026-12-16，`fix/steady-requests`，接在 REDUCED-MOTION 之後，+0）

- **問題屬於哪裡**：本站的排版，與瀏覽器無關；Chromium 就會發生。MOB01、MOB10、MOB13 的範例每 10 秒問一次伺服器，每次在「網路請求」多一行，下面的內容下移 23～47 px，超過 22 px 的上限。
- **修正**：`webcode-lesson.tsx`。有模擬伺服器、程式裡有 `setInterval` 的頁面，「網路請求」從第一行起就是約五行高，更多的在裡面捲動。全站有五個這種預覽：`mob01-polling`、`mob10-visibility`、`mob10-ex-polling`、`mob13-order-status`、`mob13-x-finish`。其他預覽的清單不變。
- **捲動**：最新一筆保持在看得到的範圍；學習者往上捲就停在原地，回到底部再繼續跟。清單可以用 Tab 移到，有名稱，方向鍵、Page Up／Down、Home、End 都能用。
- **第一版的兩個縫隙**（逐格量到，已修正）：瀏覽器按 Home、End 之後要約 0.2 秒才捲到。按 End 時剛好多一行，會停在舊的底部，之後不再跟；WebKit 按 Home 而還沒開始捲時，一筆回應更新就取消了這次捲動。現在看學習者往哪個方向，不看那一刻的位置。
- **會失敗的測試**：`e2e/steady-requests.spec.ts` 等兩次真的輪詢（約 20 秒），比較清單下面每個標題與按鈕的位置，修正前三堂課都失敗；另一項把範例改成每 0.5 秒問一次，檢查 Home、End。`tests/webcode-lesson-dom.test.tsx` 把「捲到一半多一行」固定下來，第一版會失敗。
- **結果**：手機與桌機 Chromium、手機與桌機 WebKit、桌機 Firefox：兩次輪詢各 3 項通過，捲動那項各重複 6 次都通過。`webcode-lessons`、`text-tables` 的 MOB01、MOB10、MOB13 在手機 Chromium 與 WebKit 通過。
- **預留高度**：三堂課重新量過，五個預覽多預留約 36～84 px；`mob13-x-finish` 在窄的寬度反而少了最多 72 px。`pnpm preview-heights --all` 比對 95 課（main `24568b6b`）：三個寬度的高度都沒有變，只更新共用標記。
- **沒有涵蓋**：實機、Windows、Android、螢幕報讀器。

### REDUCED-MOTION：減少動態效果時，課程頁與列表頁沒有轉場（2026-12-16，`fix/reduced-motion`，接在 LEGEND-NARROW 之後，+0）

- **問題屬於哪裡**：WebKit 瀏覽器，而且只有開啟「減少動態效果」時。在 Playwright 的手機 WebKit 量到，**未在實機驗證**。修正前抽 57 堂，34 堂的測驗選項載入後會變矮，一頁最多 115 px（先前量到的最大值是 185 px）；關閉這個設定時 0 堂，Chromium 沒有。
- **原因**：全站規則讓每個元素的每個屬性都有 0.01 ms 的轉場。WebKit 載入時從 `<html>` 開始對 `tab-size` 啟動轉場，一層一層往下傳；這段期間選項多排一行。逐層試過：只處理課程內容、側欄外殼或 `<body>`，10 堂都還會動；只處理 `<html>`，10 堂都不動。
- **修正**：`globals.css` 在減少動態效果時，`<html>` 與 `.reading-page` 的內容不轉場。課程頁、課綱、區域頁、`/learn` 與它的實驗室的 `<main>` 加上這個類別。首頁、世界地圖與考試頁的內容規則不變，只有最外層的 `<html>` 跟著不轉場。程式裡沒有任何地方等待 `transitionend`。
- **受影響的頁面**：內容規則用在每一堂課的頁面、`/curriculum`、`/regions/*`、`/learn` 與 `/learn/*`。`<html>` 的規則用在所有頁面。
- **中途用過、已經換掉的寫法**：`html:has(.reading-page) *`。頁面每次有變動，瀏覽器就重新計算所有元素的樣式。FE15 第一個練習按「檢查」，樣式計算從 0.02 秒變成 0.28 秒，學習者等到回應的時間從約 0.9 秒變成 1.1 秒。E2E 用 `expect` 等回應時，Playwright 每看一次就替整頁做快照，兩者相加要 12～20 秒，`webcode-lessons.spec` 的 FE15 因此在手機與桌機每次都失敗。現在的寫法和沒有規則時相同（0.02～0.03 秒）。`tests/style-cost.test.ts` 禁止用 `:has()` 選取底下的所有元素，在那個寫法上會失敗。
- **首頁與地圖**：帶旗標的建置，同一頁分別保留新規則、只拿掉新規則的選擇器，比較 `/`、`/islands`、`/islands/hex`、`/islands/candidate`、`/islands/hex/scale/37`、`/world` 與 `/world/cs`、`/world/ai`、`/world/sys`。手機與桌機的 Chromium、WebKit 四種設定結果相同：除了 `<html>` 的轉場時間，其他每個元素（164～285 個）的所有計算後樣式與位置都一樣，名牌仍有 0.01 ms。開啟一座島時，名牌每一格的位置也一樣；只有手機的 `/world/sys` 有一次中間一格不同，起點與終點相同；再交替量 8 次，Chromium 8 次都相同，WebKit 會抽到兩種時間點，規則在不在都會出現。不減少動態效果時，這條規則不生效。沒有改 3D 程式，沒有另外附 GPU 紀錄。
- **會失敗的測試**（`e2e/reduced-motion.spec.ts`）：六種頁面的內容與 `<html>` 沒有轉場，Chromium 與 WebKit 修正前都失敗；四堂課的選項從第一次畫出來就是最後的高度，手機 WebKit 修正前失敗；首頁保留 0.01 ms。修正後五種瀏覽器設定各 9 項通過。另外抽 115 堂，手機 WebKit 0 堂會動。
- **瀏覽器回歸**（同步 `e59d6d77` 之前的建置，樣式與現在相同）：17 個 spec 在手機與桌機 Chromium 都是 0 失敗；7 個 spec 在手機 WebKit，`webcode-lessons.spec` 的 8 項失敗和 KNOWN_ISSUES P1-43 的名單相同，其他 0 失敗。需要世界地圖旗標的項目在這些建置會略過，由上面的地圖比對補上。
- **完整檢查**：本機只跑 TypeScript、相關的單元測試與帶旗標的建置；整套 Vitest、預設建置與發布檢查由 PR 的 CI 跑。
- **沒有涵蓋**：實機、Windows、Android。

### LEGEND-NARROW：頁面變窄之後，題目的標題跟著變窄（2026-12-16，`fix/legend-narrow`，從 main `251fdfb8` 檢查，再同步 `faa8168c`，+0）

- **問題屬於哪裡**：WebKit 瀏覽器，不是測試環境。不含本站程式的最小頁面也會發生：`fieldset` 用 `display: grid` 時，頁面變窄之後 `legend` 留著舊的寬度；`flex`、`block`、`flow-root` 都正常。Chromium 與 Firefox 三種都正常。在 Playwright 的 WebKit 量到，**未在實機驗證**。
- **範圍**：main 的 456 堂逐一在手機 WebKit 量三種變窄（667→375、568→320、390→320 px）：88 堂的標題比外框寬，65 堂的頁面會左右捲動，最多 286 px。修正後 456 堂與 CSS Grid 實驗室都是 0。
- **修正**：7 條樣式不再讓有標題的 `fieldset` 用 `grid`。單欄的 5 條改成直排的 `flex`；多欄的 2 條（檢查點探索器、CSS Grid 實驗室）把格線移到標題下面的一層容器。`globals.css` 多一條 `legend{width:fit-content}`：WebKit 會把 `flex` 裡的標題撐滿整行，蓋掉旁邊的框線。
- **會失敗的測試**：`tests/fieldset-layout.test.ts` 讀每一份樣式，修正前列出這 7 條，也在沒有那一條全站樣式時失敗。`e2e/narrow-page.spec.ts` 在 8 種元件各一頁做橫放轉直放；main 在手機 WebKit 有 4 項失敗，修正後五種瀏覽器設定各 8 項通過。CI 只跑 Chromium，修正前也會通過，所以擋住它的是讀樣式的那一個。
- **外觀沒有變**：457 頁、四種寬度（320、390、768、1440 px），比較每個有標題的 `fieldset` 和裡面每個元素的位置與大小。Chromium 相同，只有那兩頁多一層容器（外框尺寸相同）；SA19 在 768 px 量的時候練習還沒載入，那一格沒有比到，另外三種寬度相同。WebKit 直接以 320 px 載入時，只有本來就用 `flex` 的標題變成和文字一樣寬。
- **完整檢查**（同步 `251fdfb8` 之後）：TypeScript 0、ESLint 0 errors。整套 Vitest 10,288 passed、540 skipped、2 failed：`case-display-order` 與 `kube-capability` 的 KUB08 在負載約 25 的電腦上超過 5 秒的上限；這兩個檔案單獨重跑，122 項全部通過。旗標建置 502 頁與發布前檢查、預設建置 488 頁通過。之後同步的 `faa8168c`（LLM04、LLM05）只在 CI 檢查。
- **瀏覽器回歸**：用到這些元件的 18 個測試檔，手機與桌機 Chromium 各 1,118 項通過；手機 WebKit 6 個測試檔、669 項通過。沒有失敗。
- **沒有涵蓋**：iPhone、iPad 的實機（轉向與分割畫面）、Windows、Android。

### CLD-6（三）：CLD15 綜合專題（2026-12-16，批次 144，`cld/6c-capstone`，接在 E44 之後，同步 main `c2d01d56`，455 → 456）

- **內容**：CLD15（`terminal`、`architecture-diagram` 與 `visualization`，進階，90 分，6 個終端機練習、1 題選方案、8 題）。虛構的二手書寄售平台，從八條需求分六關做到可以重建的架構：區域與位址、連線規則、主機與資料庫、兩個環境、審查同事的改動、災難演練。第六關由學習者訂 RPO 與 RTO、選方案並說明費用，課文附參考答案。最後一節列出模擬環境省略、真實環境要補上的部分。沒有改引擎。
- **雲端基礎設施島 15／15，系統與雲端工程群島 89／89**：島、區域、路線與側欄的狀態由課程清單算出，跟著變成「已開放」；寫死「部分開放」的測試一起更正。
- **先失敗的測試**：內容的測試在登錄之前失敗（7 項）。「選方案排在終端機練習之後」也先失敗再改 `database-lesson.tsx`；同時有這兩種練習的只有 CLD15，其他課的順序不變。
- **內容的檢查**：課文引用的輸出與數字由引擎算出並比對；每一題的起始狀態不通過、參考解答通過、常見錯誤都不通過，而且失敗的原因和說明一致。寫法不同但正確的做法也會通過（參數的順序、規則放在另一個檔案、先套用正式環境）。
- **草稿裡更正的**：資料庫規則的來源寫成兩個應用子網路的範圍，結果在第二關看起來一樣，所以題目明說要用群組並檢查；同一個範圍在第五關會讓批次主機連到資料庫，也有測試。一個常見錯誤在引擎裡做不出說明的情況，換成做得出來的。
- **畫面**（探測檔不在 repo 裡）：手機與桌機 Chromium、手機與桌機 WebKit、桌機 Firefox 各 16 項通過：320、375、390、1440 px、淺色與深色、文字 100% 與 200%，沒有頁面橫向捲動、露出的標記與主控台錯誤；手機的輸入欄 16 px 以上；17 個資源的長計畫留在終端機裡，可以捲動看完；6 個練習都只用鍵盤做過一輪；重設之後同樣的指令印出同樣的結果；測驗 8／8；完成紀錄重新整理後還在。截圖看過 320 與 375 px。
- **全區 89 堂**（同一個建置，本機）：五種設定、兩種佈景，逐堂檢查頁面、練習與測驗可以操作、沒有露出的標記、主控台乾淨、側欄標出目前的課；課綱、區域頁與側欄的數字一致。手機 WebKit 有 2 堂（CLD01、CLD08）載入後從 390 變成 320 px 時寬出 9 px，直接以 320 px 載入沒有問題：原有的問題，記在 KNOWN_ISSUES。正式站的驗收在上線之後做。
- **瀏覽器回歸**：合併 main 之前，手機 Chromium 18 個、桌機 Chromium 18 個、WebKit 兩種與 Firefox 各 5 個測試檔。Chromium 全部通過。WebKit 的 `curriculum` 有 3 項、Firefox 有 1 項失敗，**main 也一樣**，原因記在 KNOWN_ISSUES。合併之後，`recovery-plans` 在五種設定各 9 項，`curriculum` 與 `navigation` 在兩種 Chromium 都再通過一次。
- **完整檢查**（合併 `c2d01d56` 之後）：TypeScript 0；ESLint 0 errors、12 warnings（都是原有的）；整套 Vitest（JDK）407 個檔案、11,870 passed、0 failed、540 skipped（需要 numpy／PyTorch、私有題庫或瀏覽器，由 CI 執行）；旗標建置 502 頁與發布前檢查、預設建置 488 頁都通過；進度文件是最新的。
- **大小**：其他 487 頁的初始 JavaScript 和 main 完全相同。CLD15 是 290.6 KB（gzip），和 CLD11、CLD14 一樣。
- **沒有涵蓋**：沒有和真實的 `terraform` 或真實的雲端比對；沒有用螢幕閱讀器實際操作。Playwright 的 WebKit 不是 iPhone 的 Safari，未在實機驗證；Windows 與 Android 未驗證。3D 地圖的測試由 main 的完整 E2E 執行。

### CLD-6（二）：終端機引擎階段 E44，網路、安全群組、負載平衡器與資料庫（2026-12-16，`cld/6b-network`，從 main `76cd7b93` 開始，同步 `2908a92c`，453 堂，+0）

- **範圍**：新的 `tf-network` 設定檔（接在 `tf-state` 之後），虛構的 provider 多了六種資源：`egret_network`、`egret_subnet`、`egret_security_group`、`egret_ingress_rule`、`egret_load_balancer`、`egret_database`，`egret_vm` 多了 `subnet` 與 `security_groups`；練習檢查 `cloud-reach` 判斷誰連得到誰；`egret sg list` 與 `egret db list` 只能看。`CLOUD_STAGES_BUILT` 加入 `E44`，CLD15 可以開始登錄。沒有課程，課數不變。規格與沒有模擬的事：[CLD0_E44_NETWORK](../curriculum/CLD0_E44_NETWORK.md)。
- **一條規則、一個函式**：`cloud-reach`、`ssh`、`curl`、`nc`、`ping`、`traceroute` 與 `mtr` 都問 `egret-reach.ts` 的同一個函式。CLD04 的 13 個封包（連入應用主機 7 個、連入資料庫 6 個）用兩邊各算一次，結論逐一相同。
- **先失敗的測試**：帳號、連線判斷、指令、Terraform 與練習檢查都先看到測試失敗，再寫程式。新增 5 個測試檔 119 項，另外更新 4 個列出全部設定檔或階段的既有測試。規格 §6 的 7 個反例都不通過，訊息說出是哪一個來源、哪一條規則；來源寫群組或寫子網路範圍、規則拆成兩半等寫法都通過。CLD15 第 2 關形式的一題練習有 5 個典型錯誤、一個變體與重設。
- **測試抓得到真正的錯誤**：逐一放進 82 個錯誤。第一次有 18 個沒有被發現：17 個是少了測試，已經補上；1 個是沒有作用的排序，已經刪掉。補測試時發現一個真正的錯誤並修正：兩個網路用同一段位址時，第二個網路的主機拿不到自己的第一個位址。修正之後，放進的 82 個錯誤全部會讓測試失敗。
- **既有課程不變**：74 堂終端機課的範例，以及每一題的起始狀態、參考解答與錯誤做法，共 8,220 個指令，在 main 與這個版本的引擎上重播，輸出與檢查結果逐位元組相同（5,927,636 bytes）。
- **完整檢查**（同步 `3bc0b376` 之後的版本；之後再併入 #289，沒有重疊的檔案）：TypeScript 0 錯誤；ESLint 0 錯誤、12 個既有的警告；完整 Vitest（JDK）400 個檔案、11,620 項通過，526 項略過（需要 numpy／PyTorch、私有題庫或瀏覽器的測試，由 CI 的工作執行）；旗標建置與 release preflight、預設建置都通過；洩漏掃描乾淨。
- **瀏覽器**（Playwright 的 Chromium、WebKit 桌面與手機、Firefox 桌面）：CLD11 的整頁（每一題只用鍵盤從錯誤做到正確、長輸出、重設、測驗）、`terminal-files`、`press-kept`、`exercise-hydration`、`large-text`、`phone-controls`。四種全部通過。Firefox 有 1 項失敗，**不是這次造成的**：`press-kept`「終端機實驗頁下面的課程連結」按住時位移 1.25 px，上限是 1 px；同一項在 main `76cd7b93` 與這個版本各跑 10 次，都是 7 次失敗、數字相同。CI 不跑 Firefox。已轉給負責 PRESS-KEPT 的工作線，這裡不改。
- **大小**：終端機引擎的檔案從 1,701,587 增加到 1,727,769 bytes（＋26.2 KB；gzip 588,719 → 598,002，＋9.3 KB、1.6%）。每一頁的初始 JavaScript 和 main 相差 0 或 8 bytes（`lessons.ts` 裡多了一個階段的名稱）。
- **模組的載入順序**：新檔案和 `shell.ts` 互相匯入，`terminal-e42.test.ts` 逐一以每個新檔案為起點載入，都可以。另有 9 個較早的引擎檔案（例如 `kube-dns`、`openssl`）單獨先載入會出錯，main 也一樣；頁面都從 `lesson.ts` 進入，不受影響，沒有修改。
- **沒有涵蓋**：還沒有課程使用這個設定檔，所以新資源的畫面（長的計畫、320／375／390 px、200% 文字、鍵盤操作）等 CLD15 有頁面時再檢查。沒有和真實的 `terraform` 執行檔或真實的雲端比對；集合在計畫裡的印法依 Terraform v1.17.3 的原始碼，「恰好一個」的錯誤文字依 terraform-plugin-framework-validators 的原始碼。Playwright 的 WebKit 不等於 iPhone 的 Safari，未在實機驗證。

### CLD-6（一）：CLD14 備份與災難復原（2026-12-16，批次 136，`cld/6a-recovery`，從 main `72547156` 開始，448 → 449）

- **內容**：CLD14（`architecture-diagram`，進階，55 分，5 個練習、8 題）：由業務訂 RPO 與 RTO；每種故障帶走哪些副本；從故障到恢復服務的每一步；跨區域的副本到達之前都不算；從六個方案選出達標又最便宜的一個；還原演練。
- **模擬器多了兩件事**（`src/lib/ops/`）：還原模擬可以加上還原之前與之後的步驟，算出實際 RTO；復原方案把故障放在每一分鐘，取最壞的資料遺失，再選出符合 RPO、RTO 與故障種類的最便宜方案。**沒有方案達標**時答案是「沒有」；**月費相同**時兩個都對，並說明為什麼。月費是虛構的，畫面與課文都寫明。
- **沒有模擬的部分**（課文寫明）：不同的故障可以有不同的 RPO、人力與演練的費用、同時採用兩個方案。
- **內容的測試**：課文引用的每一個數字都由模擬器算出並比對；每一題的參考解答通過、每一個常見錯誤不通過；每一個不對的方案都寫了原因。
- **看畫面才發現的**：第一版在手機上，方案的文字一行只有一個字，勾選框被拉得很寬，比較表的欄名直排。自動檢查沒有抓到。原因是 `globals.css` 讓滑桿以外的 `input` 都是 100% 寬。已修正（DB19 與 CLD07 用同樣的勾選框，一起變成正常大小），並新增一項測試：先確認它在修正前失敗（單選鈕寬 268 與 738 px），修正後通過。其餘有同樣問題的舊課列在 KNOWN_ISSUES。
- **`enlargeText()` 偶爾量到還沒放大的字**（放大文字的測試 12 次有 2 次失敗，是測試工具的問題，不是網站的）：共用的 `drawn()` 只等兩個畫格，而 60 次載入有 27 次到第三個畫格才是新的大小。現在轉場還在進行時多等，最多六個畫格；沒有固定的等待時間。修正後 Chromium、WebKit、Firefox 各 180 次都正確。（先試過「等全部轉場結束」，Firefox 每個畫格都重新開始 47 個，永遠等不完，所以沒有採用。）
- **畫面**（預設建置，探測檔不在 repo 裡）：手機與桌機 Chromium、手機與桌機 WebKit、桌機 Firefox 五種設定各 3 項通過：320、375、390、1024、1440 px、淺色與深色、文字 100% 與 200%，沒有頁面橫向捲動與主控台錯誤；測驗 8／8。`recovery-plans.spec.ts` 五種設定各 5 passed；`navigation` 各 17～19 passed。
- **完整檢查**：TypeScript 0；ESLint 0 errors、12 warnings（都是原有的）；建置 481 頁；進度文件是最新的；整套 Vitest 11,335 passed、0 failed。首頁與課綱的初始 JavaScript 不變，課程頁多 0.1 KB（gzip）。
- **瀏覽器回歸**：手機與桌機 Chromium 各 17 個測試檔（課綱、課程個案、大字級、清單、文字表格、預覽、機器學習、島嶼等，共用 `drawn()` 的都在內，3D 地圖的除外），共 2,351 passed、0 failed，另有 15 項依測試原本的條件略過。3D 地圖的測試由 main 的完整 E2E 執行。
- **`db-activities-f1d` 的「往返序列」在手機 WebKit 偶爾失敗**，和這個 PR 無關：按下時 React 還沒接手（400 次有 2 次），是 KNOWN_ISSUES 已記錄的限制。測試沒有改。
- **沒有涵蓋**：沒有用螢幕閱讀器實際操作。Playwright 的 WebKit 不是 iPhone 的 Safari，未在實機驗證；Windows 與 Android 未驗證。

### CLD-5（四）：CLD12 雲端安全基礎、CLD13 雲端成本管理（2026-12-15，批次 132，`cld/5d-lessons`，接在 CLD11 之後，444 → 446）

- **內容**：CLD12（個案分析，進階，60 分，6 個練習、9 題）：錯誤設定與核准清單、嚴重度、傳輸中與靜態加密各擋住什麼、安全基準、從稽核日誌查出是誰、外洩後的處理順序。CLD13（`kpi-dashboard`，中級，60 分，6 個練習、9 題）：估算架構的每月費用、隨需／預留／Spot、該預留幾台、標籤、實際與預測告警、閒置與過大的資源。沒有改引擎。價格都是教學用的虛構數字，沒有提真實的雲端業者。
- **內容的檢查**：每一題的參考解答由引擎計算並通過；48 個常見錯誤都不通過，違反的規則與說明一致；測驗的正確選項沒有固定是最長的。
- **讀過畫面之後改的**：CLD12 的情境照正確順序列出八件事，等於把排序題的答案印在題目上面，已經打散（`case-order-lists.test.ts` 也會抓到）；CLD12 有一個常見錯誤是「漏掉一項」，但畫面上的排序題永遠列出每一項，學習者做不出來，換成另一個；CLD13 的課文有三處先說出練習的答案，一處標籤的說法前後矛盾。
- **外部事實**（2026-12-15 查官方文件）：物件的讀寫事件預設不記錄、另外收費（AWS CloudTrail）；Data Access 稽核日誌除了 BigQuery 預設關閉（Google Cloud）；既有的未加密 RDS 執行個體不能直接改成加密，要複製快照再還原。課文用虛構的白鷺雲說明，不寫業者名稱。
- **畫面**（預設建置，探測檔不在 repo 裡）：手機與桌機 Chromium、手機與桌機 WebKit、桌機 Firefox 五種設定：每一個常見錯誤與參考解答都從畫面輸入一次，重設回到起始狀態；320、375、390、1440 px、淺色與深色、文字 100% 與 200% 沒有頁面橫向捲動，沒有露出的標記，沒有主控台錯誤，手機的控制項 16 px 以上；測驗 9／9。
- **完整檢查**（本機，接在 CLD11 的 `bbb6a50f` 之後）：TypeScript 0；ESLint 0 errors、12 warnings（都是原有的）；進度文件是最新的；預設建置 474 頁、開啟旗標的建置 488 頁，發布前檢查通過；首頁、課綱、Design 區與課程頁的初始 JavaScript 和 CLD11 相同。瀏覽器回歸：手機 Chromium 337、桌機 Chromium 340、手機 WebKit 147、桌機 WebKit 147，共 971 passed、0 failed，另有 15 項依測試原本的條件略過。
- **Vitest 第一次有 1 項失敗**（10,845 passed、1 failed、389 skipped）：`ui-capability.test.ts` 把使用個案分析的課寫成固定清單，沒有跟著加 CLD12、CLD13。差異只有這兩課，補上清單之後重跑這個檔案與相關的九個檔案，1,085 passed、0 failed；沒有再重跑整套 Vitest，因為只改了這一行測試。
- **同步 main `31618eb6` 之後**（2026-12-16，444 → 446）：只有產生的統計有衝突，兩條線的批次都保留。TypeScript 0、ESLint 0 errors、建置通過；相關的 9 個單元測試檔 1,104 passed；兩課的畫面探測在五種瀏覽器設定各 6 項通過；課綱、導覽與個案分析的 E2E 在 Chromium 桌機 171 passed、手機 168 passed（3 項原有的略過）。整套單元測試由 CI 執行。
- **沒有涵蓋**：選單的中文選項只有 Chromium 是用鍵盤輸入；Playwright 的 WebKit 與 Firefox 送不出中文按鍵，選單由測試程式設定，其他欄位與按鈕仍用鍵盤。沒有用螢幕閱讀器實際操作。未在實機驗證。

### CLD-5（三）：CLD11 Terraform State 與模組（2026-12-15，批次 131，`cld/5c-lesson`，接在 E43b 之後，441 → 442）

- **內容**：CLD11（終端機，進階，75 分，8 題測驗）：state 記了什麼、弄丟之後用 `import` 接回來；`sensitive` 只藏畫面、不加密；把 state 搬到遠端，並確認筆電與 Git 都沒有留下明文；別人的鎖該等待或解開；模組與各環境自己的 state；`state mv` 改名而不重建。沒有改引擎。
- **其中一個練習的鎖不能解開**（使用者的要求）：正式環境的工作還在執行，解開它的做法在兩個練習都不會通過，有測試。
- **內容的測試**（`cloud-capability.test.ts`）：每一台機器的起始 state 與帳號一致；每一個密碼都標明是假的（`FAKE-`），每一個網址都是 `.example`；另一種正確做法（`state rm` 後重新 `import`）也會通過；把含密碼的備份提交進 Git，之後再刪除也不會通過。
- **畫面**（預設建置，`zz` 探測，不在 repo 裡）：手機與桌機 Chromium、手機與桌機 WebKit、桌機 Firefox 五種設定各 14 項，都通過：320、375、390、1440 px、淺色與深色沒有頁面橫向捲動，沒有露出的標記，沒有主控台錯誤，手機的輸入欄 16 px 以上；每個練習只用鍵盤做過「起始不通過、常見錯誤不通過、重設、參考做法通過」；測驗 8／8；重設後鎖與遠端 state 回到原狀，同樣的指令印出同樣的結果。
- **長輸出**：鎖的訊息與 `state pull` 的 JSON 在 320、375、390、1440 px、文字 100% 與 200%，都可以捲動看完，沒有撐寬頁面。第一次執行時 200% 沒有真的放大（改的是根元素的字級，而網站的字級用變數設定），改用 `enlargeText` 後重跑，五種設定都通過。
- **完整檢查**（隔離副本，這台 Mac，提交 `a62aec90`）：TypeScript 0；ESLint 0 errors、12 個既有的警告；文件產生器與檔案一致。Vitest 367 個測試檔，10,841 passed、0 failed、389 skipped（原有的）。預設建置 472 頁；開啟旗標的建置 486 頁與發布前檢查通過。Playwright：mobile-chromium 236、desktop-chromium 239、mobile-webkit 147、desktop-webkit 147 passed，0 failed；`large-text` 的 CLD11 在五種設定都通過。初始 JavaScript 和 E43b 相同。
- **審查後修正的文字**（coordinator，2026-12-15）：課文補上 `http` backend 的 `force-unlock` 不核對 ID，解開哪一個鎖由所在的資料夾決定，其他 backend（例如 S3）會核對；測驗第 5 題的說明原本寫「ID 抄對代表解開的是你想解的那一個」，在這一種 backend 不成立，已改正；補上 `plan` 也會上鎖。依據是 Terraform v1.17.3 的 `internal/backend/remote-state/http/client.go` 與 `s3/client.go`。新增一項測試：在 prod 資料夾用 dev 的 ID 執行 `force-unlock`，解開的是 prod 的鎖、dev 的鎖還在，兩個鎖的練習都不通過；把引擎改成核對 ID 時，這項測試會失敗。只改文字與測試，重跑了 CLD11 相關的單元測試、TypeScript、ESLint 與文件產生器，沒有重跑全部 E2E。
- 沒有涵蓋：終端機視窗裡的字級是固定的，200% 文字時不會跟著放大（每一堂終端機課都一樣，不是這次造成的；瀏覽器的縮放可以放大）。沒有用螢幕閱讀器實際操作。未在實機驗證。
- **正式站**（2026-12-16，版本 `8c8c48a7`，#274 已合併）：手機與桌機 Chromium、手機 WebKit 各 14 項通過。6 個練習都從畫面輸入過：起始狀態與常見錯誤不通過，重設後參考解答通過；320、375、390、1440 px、淺色與深色沒有橫向捲動與主控台錯誤。未在實機驗證。

### CLD-5（二）：終端機引擎階段 E43b，遠端 state、搬移與鎖定（2026-12-15，`cld/5b-remote-state`，接在 E43a 之後，+0）

- **範圍**：`tf-state` 設定檔加上 `backend "http"`（只連到虛構的 `state.shirasagi.example`）、`init` 的搬移（`-migrate-state`、`-reconfigure`）、鎖定與 `terraform force-unlock`；新的練習檢查 `tf-backend`、`tf-lock`。課程的機器可以預先放好遠端的 state 與別人的鎖。`CLOUD_STAGES_BUILT` 加入 `E43`，CLD11 可以開始登錄。沒有課程，課數不變。規格在 [CLD0_E43_STATE](../curriculum/CLD0_E43_STATE.md)。
- **錯誤隔離**（使用者補充的要求，適用每一堂終端機課）：模擬器的某個指令出錯時，只有那一個終端機說明，機器維持原狀，那個指令不計入檢查，其他練習照常；「檢查」途中出錯會說明沒有結果。原本是指令消失、畫面沒有任何反應。`tests/terminal-isolation-dom.test.tsx` 5 項，其中 3 項在修改前失敗。錯誤仍寫進瀏覽器的主控台，測試與回報看得到。
- **先失敗的測試**：遠端、鎖定與檢查都先看到測試失敗，再寫程式。新增 3 個測試檔 54 項；`cloud-capability.test.ts` 的階段清單先改，失敗後才改程式。
- **測試抓得到真正的錯誤**：逐一放進 39 個錯誤。第一次有 8 個沒有被發現：7 個是少了測試，已經補上；1 個是沒有作用的程式，已經刪掉。其餘 38 個現在都會讓測試失敗。
- **既有課程不變**：73 堂終端機課的範例與練習，共 8,004 個指令，在 main（E43a 之前）與這個版本的引擎上重播，輸出與檢查結果逐位元組相同（5,724,181 位元組）。
- **完整檢查**（隔離副本，這台 Mac，提交 `59294a07`）：
  - TypeScript 0；ESLint 0 errors、13 個警告，比 main 多的 1 個是沒有用到的匯入，隨後在 `f9f6da97` 移除，並重跑那個測試檔、TypeScript 與 ESLint；文件產生器與檔案一致。
  - Vitest 367 個測試檔，10,820 passed、0 failed、389 skipped（原有的）。
  - 開啟旗標的建置 485 頁與發布前檢查通過；預設建置 471 頁。
  - 首頁、課綱、區域頁與課程頁的初始 JavaScript 不變；只有終端機課會下載的引擎檔案，壓縮後 581,539 → 588,060 位元組（＋1.1%）。
  - Playwright：mobile-chromium 180、desktop-chromium 182、mobile-webkit 147、desktop-webkit 147 passed，0 failed。Playwright 的 WebKit 不等於 iPhone 的 Safari，未在實機驗證。
- 沒有涵蓋：沒有和真實的 `terraform` 執行檔或真實的 state 伺服器比對，輸出依官方原始碼 v1.17.3 寫成。長輸出（鎖的訊息、state 的 JSON）在 320、375、390 px、200% 文字與鍵盤操作，等 CLD11 有畫面時再檢查。

### CLD-5（一）：終端機引擎階段 E43a，模組、`state`、`import` 與 `sensitive`（2026-12-15，`cld/5a-state`，從 main `b7514e2a` 開始，439 堂，+0）

- **範圍**：新的終端機設定檔 `tf-state`，接在 E42 `terraform` 之上：本機模組、`terraform state list／mv／rm／pull`、`terraform import`、變數與輸出的 `sensitive`；新的練習檢查 `tf-module`，`tf-plan`、`tf-resource`、`tf-config` 讀得懂模組裡的位址。沒有課程，課數不變。遠端 state 與鎖定是 E43b，另一個 PR。規格、出處與刻意的偏差在 [CLD0_E43_STATE](../curriculum/CLD0_E43_STATE.md)。
- **先失敗的測試**：模組、`state`、`import`、`sensitive` 與檢查都先看到測試失敗，再寫程式。新增 4 個測試檔 67 項，`terminal-e42-plan.test.ts` 加 1 項（相依關係要包含間接的）。
- **測試抓得到真正的錯誤**：在程式裡逐一放進 26 個錯誤（例如 `state mv` 不檢查目的地是否已經有資源、`-dry-run` 照樣修改、模組少給必要的變數也不報錯、敏感的值沒有標記、改 state 之前沒有留備份），每一個都至少有一項測試失敗。
- **既有課程不變**：73 堂終端機課的範例，以及每一題的起始狀態、參考解答與錯誤做法，共 8,004 個指令，在修改前後的引擎上重播，指令的輸出與檢查結果逐位元組相同（5,724,181 bytes）。
- **完整檢查**（隔離副本，這台 Mac，提交 `f063d29c`）：
  - TypeScript 0；ESLint 0 個錯誤、12 個既有的警告；兩份產生的文件一致。
  - Vitest 363 個檔案、10,761 passed、0 failed、389 skipped。
  - 打開旗標的建置（485 頁）與發布前檢查通過；預設建置 471 頁。
  - 初始 JavaScript：首頁、課綱、區域頁與課程頁的檔案大小都和修改前相同。只有終端機課會下載的引擎檔案 573,127 → 581,539 bytes（gzip，+1.5%）。
  - 瀏覽器（預設建置）：`phone-controls`、`navigation`、`exercise-hydration`、`explorer-hydration`、`island-interactions`、`terminal-files`、`part-failure` 在手機 Chromium 180 passed、桌機 Chromium 182 passed；`exercise-hydration`、`phone-controls`、`terminal-files` 在手機與桌機 WebKit 各 147 passed。都沒有失敗（各有 3–5 項依裝置略過）。
- 沒有涵蓋：沒有和真實的 `terraform` 執行檔逐字比對（沒有下載它），輸出依官方原始碼 v1.17.3 寫成。這一階段還沒有課程使用，長輸出在 320、375、390 px 的畫面、200% 文字與鍵盤操作，等 CLD11 有畫面時再檢查。規格 §7 的錯誤隔離在 E43b 的 PR。

### CLD-4（一）：終端機引擎階段 E42 `terraform`（2026-12-15，`cld/4-terraform`，從 main `d34d6ec8` 開始，+0）

- **範圍**：終端機多了 `terraform` 指令，對 E41 的「白鷺雲」帳號計畫與套用；新的練習檢查 `tf-plan`、`tf-resource`、`tf-config`；Git 的 `branch` 檢查多了 `never`。沒有課程，課數不變（420）。規格、出處與刻意的偏差在 [CLD0_E42_TERRAFORM](../curriculum/CLD0_E42_TERRAFORM.md)。
- **實作時更正規格的三處**，前兩處改成和真實的 Terraform 相同：
  - 套用途中失敗時，只有相依於失敗資源的不執行，其他獨立的資源照樣完成（原本寫「其餘不執行」）。
  - 存下的計畫只有在 state 變過時才過期；只改了帳號不會被拒絕（原本寫帳號變過也拒絕）。
  - 終端機程式在每一堂課都會載入，不是只在終端機課載入。
- **先失敗的測試**：語言、計畫、套用、選項與檢查都先看到測試失敗，再寫程式；之後補的邊界測試有一部分一寫就通過。新增 4 個測試檔 73 項，`terminal-e25.test.ts` 加 3 項（`never`）。
- **既有課程不變**：E1–E41 的測試與所有已發布終端機課的重播都通過。完整單元測試有 2 項失敗，都是測試裡寫死的 profile 清單：`terminal-e41.test.ts` 的「只有 cloud 有 `egret`」與 `terminal-e1.test.ts` 的全部 profile。前者改成逐一列出有 `egret` 的兩個 profile（`cloud`、`terraform`），後者加上 `terraform`；對其他 profile 的要求沒有放寬。
- **完整檢查**（隔離副本，這台 Mac，提交 `59ba5b58`）：
  - TypeScript 0；ESLint 0 個錯誤、12 個既有的警告；兩份進度文件的一致性檢查通過。
  - 單元測試 320 個檔案：9,636 passed、301 skipped、2 failed（上一點的兩項）。修正後重跑全部終端機測試與兩個清單測試，68 個檔案 1,349 passed、0 failed；之後只改了測試與文件，沒有再跑整份，由 CI 執行。
  - 打開旗標的建置與發布前檢查通過；預設建置 452 頁。
  - 初始 JavaScript（gzip）：首頁 221,499、課綱 207,258、數位設計區 204,130 bytes，都和 main 相同。課程頁 939,942 → 967,954 bytes（+3.0%），每一堂課都會增加，原因與建議做法記在 KNOWN_ISSUES。
  - E2E（`phone-controls`、`navigation`、`exercise-hydration`、`explorer-hydration`、`island-interactions`）：手機 Chromium 69 passed、5 skipped；桌機 Chromium 71 passed、3 skipped；都沒有失敗。
- 沒有涵蓋：沒有和真實的 `terraform` 執行檔逐字比對（沒有下載它）；輸出依官方原始碼寫成，沒有查證到出處的訊息列在規格 §9。
- **正式站抽驗**（#242 上線 3 分鐘後，main `ad09639f`，2026-12-15）：CLD03、CLD04、CLD05 與 KUB04，手機 WebKit、手機與桌機 Chromium 共 33 passed、0 failed。
  - CLD03 與 KUB04 的 7 個終端機練習：輸入參考解答後，畫面印出的每一行都和 #242 之前的引擎（main `d34d6ec8`）相同；起始狀態不通過，參考解答通過。
  - 四課的測驗都能得滿分，沒有水平溢出、主控台錯誤與載入失敗的檔案。

### CLD-3b：雲端基礎設施島 CLD08（批次 121，2026-12-14，`cld/3b-batch`，接在 `fix/text-tables` 之後，+1）

- **範圍**：發布 CLD08 AWS 與 GCP 服務對照（416 → 417），雲端基礎設施島 8／15，系統與雲端工程群島 82／89。個案分析 CA1、CA2，沒有新的能力、活動或引擎階段。E42 只有規格草案，沒有程式。
- **服務名稱**：2026-12-15 逐一查 AWS 與 Google Cloud 的官方文件（第一次是 2026-12-14），來源列在 CLD0_CLOUD_CAPABILITY §7。只寫類別、名稱與範圍；沒有價格、版本與規格。
  - 審查 #235 時改了兩處：補上 AWS App Runner 不再接受新客戶；DynamoDB 的對應不再寫成「兩個服務」。測試先改，失敗後才改課文。
- **先失敗的測試**：登錄課程之前，`cloud-capability` 與 `curriculum` 的 4 項失敗，原因都是課程不存在；登錄後通過。`cloud-capability.test.ts` 新增 2 項：
  - CLD08 寫出查證日期與「以官方文件為準」、沒有價格與規格，而且配對練習的答案都和課文的對照表一致。
  - 本島其他的課沒有真實供應商的名稱。
- 網址清單（`route-contract`）只多了 `aws-and-gcp-service-map`。
- **實際畫面**：桌機 1440 px 與手機 320、375、390 px（Chromium 與 WebKit）、淺色與深色都載入過；沒有水平溢出、沒有露出的反引號與星號、沒有 console 錯誤。桌機與 375 px 的淺色截圖全部看過，深色看過「依需求選服務類型」一段；據此補上一句「受管就是 CLD07 的託管」。
  - 看截圖時發現全站的課文清單都沒有編號與項目符號，是既有問題，記在 KNOWN_ISSUES，這一批沒有改。
- **完整檢查**（隔離副本，這台 Mac，同步 main `06d35c77` 之後，417 堂，2026-12-15）：
  - TypeScript 與 ESLint 通過（0 個錯誤、12 個既有的警告）；進度文件的一致性檢查通過。
  - 單元測試 311 個檔案、9,452 passed、0 failed、296 skipped。
  - 開旗標的建置（463 頁）與發布前檢查通過；預設建置 449 頁。初始 JavaScript：首頁 221,393 B、課綱 207,157 B、數位設計區 204,130 B、課程頁 939,722 B。
  - 課程相關的 E2E（24 個檔案）：手機 Chromium 615 passed、9 skipped，桌機 Chromium 616 passed、8 skipped，都沒有失敗。`text-tables.spec.ts` 在手機 WebKit、桌機 Firefox 與桌機 WebKit 93 passed。
  - CLD08 的練習在手機 WebKit 與桌機 Firefox 通過；課文表格在手機 Chromium、手機 WebKit 與桌機 Firefox，四種寬度都沒有被擠的欄位。審查後改的兩段在 375 px 看過畫面。
- **之後再同步 main `dbff3b79`**（#236 兩步部署，沒有改網站內容，也沒有衝突）：TypeScript、ESLint、進度文件與預設建置通過；受影響的單元測試 11 個檔案 572 passed。沒有重跑完整的單元測試與 E2E，由 CI 執行必要檢查。
- **前一次同步（main `ea8b0d24`，414 堂）單元測試有 1 項失敗**：8,752 passed，`dl07-facts.test.ts` 的「the same over the seeds 1 to 8」超過 5 秒的上限（7.5 秒）。
  - 原因是這一項在一個測試裡訓練 24 個網路，本身就接近上限：單獨執行三次都是 2.1 秒；GitHub 上 #231 的 PR 是 4.5 秒、main 是 3.0 秒。它來自 #231，這個分支沒有改到它用到的程式，所以回報給 DL 線，沒有放寬上限或重試。
  - DL 線在 #234 把它拆成三項並加快訓練。這次各是 0.25 秒。
- **WebKit 先失敗一項，原因是瀏覽器的按鍵慣例，不是產品缺陷**：CLD08 的配對練習有五個以「Cloud」開頭的選項，測試用「逐字輸入選項名稱」來選，要打到空白之後才分得出來。
  - **使用者按空白鍵會發生什麼事**：在 macOS 的 WebKit（Safari 的引擎），焦點在選單上時，空白鍵會打開系統的選單，不會加進逐字輸入；接著用方向鍵移動、Return 選取。Chromium 與 Firefox 在逐字輸入途中把空白算成名稱的一部分。
  - **確認使用者選得到**：在這台 Mac（macOS 27.2.1）的系統 WebKit（`WKWebView`，用系統真正的選單）打開建置後的 CLD08 頁面，只送鍵盤事件：Option＋Tab 移動、空白鍵打開選單、方向鍵、Return。十題全部選對，檢查的結果是「全部通過」，選單打開 10 次。沒有用 Safari 本身測，也沒有測 iPhone 外接鍵盤。
  - **為什麼測試不能照做**：Playwright 的按鍵只送到頁面，送不到系統的選單。
  - `e2e/browser-input.ts` 的 `pickByTyping` 補上這種情況：照 WebKit 的規則推算只輸入空白之前的字會選到哪一項，到不了時才改用 `selectOption`，並標註 `keyboard-not-covered`。只在 WebKit 生效。
  - **影響的測試**：用到 `pickByTyping` 的三個檔案（`case-analysis`、`webcode-lessons`、`model-diagram`）在手機 WebKit 全部跑過，只有「CLD08 每個練習的起始狀態未通過，只用鍵盤填入參考解答後全部通過」這一項被標註，共 4 步（Cloud Run functions、Cloud Storage、Cloud SQL、Cloud Load Balancing）。第一版的條件比較寬，會多標註 UI07 與 UI15 的 3 步，它們原本就能用鍵盤選到，已經改正。
  - `case-analysis.spec.ts` 在手機 WebKit 全部通過。另外兩個檔案共 11 項失敗，都和這項修改無關：
    - 8 項在 main 的 `browser-input.ts` 上也失敗，是 CROSS_BROWSER_ACCEPTANCE 已記錄的差異（WEB02、RWD10、MOB09、UI12，以及 IXD14、DSY12、UX15、UI15 的「重來」）。FE15 第五關的測試頁是已記錄的偶發（5 個測試中 1 個超過 2 秒）。
    - WEB03 與 FE09 各 1 項是新看到的偶發：按了「檢查」沒有開始檢查。這兩項測試沒有用到修改的函式。各重複 40 次，WEB03 再出現 1 次，記在 KNOWN_ISSUES。

### 課文的表格：手機上不再把文字擠成一行一兩個字（2026-12-14，`fix/text-tables`，+0）

- **範圍**：每一課課文裡的表格（`lesson-page.tsx` 畫的 2,006 張，409 堂）。個案表格已由 #226 修正，不在這裡。課數、內容、字級都沒有改。
- **做法**（規則 C，coordinator 選定）：只處理估計會被擠的表，而且只在外框比估計的寬度窄時生效；每一欄至少放得下三個字（內容較短就是它的長度），放不下的表在自己的框裡左右捲動。
  - 估計（`column-width.ts` 的 `squeezedBelow`，建置時計算，瀏覽器不用執行程式）：每一欄最窄是不能換行的最長片段，最寬是整段文字排成一行。Chromium 與 Firefox 按「還差多少」分配剩下的寬度，WebKit 按「整段文字的長度」分配整個寬度；取兩者之中較寬的那個界線。
  - 樣式（`.squeezable`）用容器的寬度比較，夠寬時最小欄寬是 0，和沒有這條規則時相同。
  - 沒有為個別課程寫例外。
- **先量三個瀏覽器的實際欄寬，再比較估計**：第一次的原型只看 Chromium。改用 WebKit 量，才發現 iPhone 上被擠的表比較多，公式也不同；只用 Chromium 的公式，WebKit 會漏掉 100 張以上。
- **結果**（同一個建置、同一頁，規則開與關各量一次；每格是「修正前 → 修正後」）：

| 瀏覽器 | 寬度 | 有欄位一行兩個字以下的表 | 要左右捲動的表 | 原本不用捲動、改後要捲動 | 原本沒有被擠、欄寬卻改變 |
|---|---|---|---|---|---|
| Chromium | 320 | 569 → 5 | 331 → 503 | 172 | 618 |
| Chromium | 375 | 338 → 3 | 142 → 216 | 74 | 560 |
| Chromium | 390 | 286 → 1 | 111 → 176 | 65 | 537 |
| Chromium | 1440 | 4 → 1 | 0 → 0 | 0 | 53 |
| Firefox | 320 | 568 → 6 | 324 → 506 | 182 | 619 |
| Firefox | 375 | 338 → 4 | 138 → 214 | 76 | 563 |
| Firefox | 390 | 291 → 1 | 105 → 170 | 65 | 533 |
| Firefox | 1440 | 5 → 1 | 0 → 0 | 0 | 52 |
| WebKit | 320 | 805 → 14 | 335 → 511 | 176 | 320 |
| WebKit | 375 | 572 → 6 | 144 → 216 | 72 | 285 |
| WebKit | 390 | 525 → 5 | 111 → 175 | 64 | 260 |
| WebKit | 1440 | 33 → 1 | 0 → 0 | 0 | 20 |

  - 修正後仍被擠的（375 px）：Chromium D10、KUB08、ML20；Firefox 再加 SA05；WebKit 再加 DB06、MOB04、SA05。都是有一欄剛好兩個字寬；D10 是欄名「槽 3」分成兩行。
  - 頁面沒有水平捲動（409 堂 × 4 種寬度 × 3 個瀏覽器）。
  - **為什麼比原型多捲動**（375 px，Chromium：原型 +53，現在 +74）：原型把「一行不到 2.4 個字」當成被擠，漏掉 17 張。正式版依「寧可多套用，不要漏掉」改成 2.6 個字，漏掉的剩 3 張。原本以為是加上 WebKit 的公式造成的，逐張比對後不是，只有 2 張。
    - 這 74 張裡，43 張在 Chromium 原本就被擠；8 張只在另外兩個瀏覽器被擠；23 張在三個瀏覽器都沒有被擠，但最窄的欄只有兩個多字，補到三個字之後，總寬超出外框。
    - 和「每一欄都至少三個字」（規則 A，+73）幾乎是同一批，差別在於規則 A 會改變 1,316 張原本正常的表，現在是 560 張，而且 1440 px 只有 53 張。
- **看得出還能往右捲**：375 px 要捲動的表約 216 張，其中 68 張（Chromium）、73 張（WebKit）的外框剛好停在兩欄之間，看不出右邊還有內容；手機又不顯示捲軸。所以在還有內容的那一側加上陰影，捲到底就消失；只用 CSS 背景，沒有程式。深色與淺色都看得到。
- **鍵盤**：375 px，用 Tab 與方向鍵操作一張要捲動的表。Chromium 與 Firefox 本來就可以；**WebKit 移不到**，加上 `tabindex` 之後可以移到也可以捲動。所以在手機上會捲動的表（2,006 張中的 655 張）加上 `tabindex`、`role="region"` 與名稱（「表格：…（可左右捲動）」）；其他的表不增加停留點。
- **測試**：`tests/text-table-width.test.tsx` 9 項（估計、每一欄的寬度、不需要處理的表原封不動、鍵盤與名稱）；`e2e/text-tables.spec.ts` 每種瀏覽器 31 項（28 座島各一堂，320、375、390、1440 px；D10 的鍵盤操作；D02 的陰影，淺色與深色）。舊的建置上，手機 Chromium 的版面與鍵盤 29 項全部失敗，陰影 2 項也失敗。
- **圖**：28 座島各一堂，375 px，手機 WebKit，左邊是修正前：[1](../planning/evidence/text-tables/text-tables-375-webkit-1.png)、[2](../planning/evidence/text-tables/text-tables-375-webkit-2.png)。
- **完整檢查**（隔離副本，這台 Mac）：
  - TypeScript 與 ESLint 通過（0 個錯誤、12 個既有的警告）；單元測試 298 個檔案、8,658 passed、0 failed；課數與進度文件的一致性檢查通過。
  - 開旗標的建置（455 頁）與發布前檢查通過；預設建置 441 頁。初始 JavaScript 和修正前差不到 20 B：首頁 221,388 B、課綱 207,155 B、數位設計區 204,128 B、課程頁 939,713 B。
  - 所有課程相關的 E2E（24 個檔案）：桌機 Chromium 587 passed、8 skipped、0 failed；手機 Chromium 546 passed、9 skipped、40 failed，原因見下一項，修正後這 40 項都通過。
  - 手機的 40 項失敗是同一個測試、同一個原因：`e2e/case-analysis.spec.ts` 的表格檢查把所有 `region` 裡的表都當成個案表格，會捲動的課文表格現在也是 `region`，卻是另一條規則（至少三個字）。選取範圍改成只選個案表格，標準不變；整個檔案的相關測試重跑 92 passed。
  - 改過的檢查仍抓得到真的錯誤：在三堂課（UX14、CLD06、CLD01）把個案表格的最小欄寬拿掉，每一堂都會報告被擠的儲存格，而且不會報告課文的表格。
  - `e2e/text-tables.spec.ts` 在手機 WebKit、桌機 Firefox 與桌機 WebKit：93 passed、0 failed。
- 沒有涵蓋：真機、正式版的 Safari 與 Firefox、螢幕閱讀器。
- **正式站抽驗**（#230 合併後，main `284a5c5d`，Cloudflare 2026-12-14 23:33:37 部署完成；手機寬度 375 px，Chromium 與 WebKit 各一次）：
  - 六堂課 D02、D10、PL19、UX06、KUB01、CLD06：會捲動的表都有名稱、可以用 Tab 移到並用方向鍵捲動；沒有捲動的表維持原樣（UX06 的 6 張都沒有 `region`）；頁面沒有水平溢出，沒有 console 錯誤。另外跑 `text-tables.spec.ts` 的 D10 鍵盤測試與 D02 的陰影（淺色、深色）。23:35:30 執行，18 passed、0 failed，前後的 `/version.json` 都是這個 commit。
  - **第一次執行有 4 項失敗**，時間是部署完成後的 26 秒內。原因是新版本還沒到達每個節點，HTML 與雜湊檔案來自不同的版本，不是表格的問題；這是部署方式的已知限制，記在 KNOWN_ISSUES。

- **MOB13 有時失敗，原因是測試工具**（2026-12-15，`fix/mob13-tables`，從 main `60d27a5b` 開始，433 堂，+0，只改測試）：
  - 原因：`page.addStyleTag` 在等待期間聽頁面的主控台，任何一則提到 Content Security Policy 的錯誤都讓它中止（Playwright 1.64.1 的 `_raceWithCSPError`）。MOB13 的範例刻意擋下一張圖片，會印出這種訊息，所以看哪一個先發生。
  - 修正前重複 16 次：靜態網站桌機 Chromium 失敗 6 次，一般建置手機 Chromium 失敗 2 次；手機 Chromium、手機 WebKit、桌機 Firefox 對靜態網站這次沒有失敗。
  - 修正：新的 `addStyle`（`e2e/browser-input.ts`）自己加入樣式，再由頁面回答有沒有採用。`large-text.ts` 原本有同樣的寫法，改用同一個。沒有重試、固定延遲或放寬檢查。
  - 修正後對靜態網站重複 40 次，五種瀏覽器設定都是 40 次通過；整份 `text-tables.spec.ts` 五種設定各 31 項通過，靜態網站在手機與桌機 Chromium 也各 31 項通過。`large-text.spec.ts` 在手機與桌機 Chromium 各 433 項通過（含 6 項預期失敗）。
  - 仍抓得到真的錯誤：把表格的最小欄寬關掉，MOB13、F04、CLD06 都報告被擠的儲存格；頁面的政策真的擋下樣式時，`addStyle` 會失敗（五種瀏覽器設定各試一次）。
  - `steady-notes.spec.ts` 也用 `addStyleTag`，但那時課程的程式還被擋著，預覽沒有執行，不會有這種訊息，所以沒有改。

### UX-4：UX 研究島 UX13–UX15（批次 114，2026-12-14，`ux/4-batch`，接在 `ux/3-batch` 之後，+3）

- **範圍**：發布 UX13、UX14、UX15（403 → 406），UX 研究島 15／15，數位設計群島 56／56。沒有新的能力、活動或引擎階段。結案驗收要等合併、部署之後在正式站做，這裡沒有宣告結案。
- **內容的自動檢查**（`tests/ux-capability.test.ts`）：UX13 的線框只用灰色，四個畫面的名稱就是 UX12 註冊流程的步驟；UX14 排出的修正先後，等於把課裡的嚴重度規則套在兩張表上；UX15 用 UX14 的同一組規則評等級，三個新頁面放在 UX10 的地圖上、原本的頁面位置不變，候補流程會繞回同一個問題，沒有繳費就拿不到名額；課文沒有寫出練習要算的答案。
- **答案的唯一性**：把 14 題個案練習的參考答案每次改一格，共 720 種改法。只有兩題接受另一個答案，都是刻意的：UX13 的排序題寫明「規則沒有提到的先後，怎麼排都可以」；UX15 有一張便條同時說了兩件事。
- **錯誤、重設與重新作答**（瀏覽器，桌機與手機，鍵盤操作）：三堂課 14 題個案練習，每一題先答對、重設，再輸入課裡列出的每一種常見錯誤（共 56 種），每一種都不通過、指出的規則正確，重設回到起始狀態，最後再答對一次。
- **UX13 的面板**（實際操作控制項，量預覽頁面畫出來的結果，不用手算）：
  - 起始狀態：按鈕和頁面 1.24:1、按鈕文字 3.63:1，五項不通過。課裡列出的 5 種錯誤各自失敗在對應的那一項（例如只改文字顏色、底色用 #8c8c8c、底色用藍色、連結仍是粗體、組間 12 px 配組內 8 px）。
  - 參考解答 12.63:1、間距 4／20 px 通過；另外兩組不同的答案（底色 #595959；字級 17 px、間距 6／16 px）也通過。重設後回到 5 項不通過。320、375、390、1280 px 都沒有橫向捲動。
- **UX14 的八欄表格**（每個人遇到每個問題幾次）：是有欄名、列名的表格，手機上沒有縮小文字（內容 14 px、欄名 13 px，和桌機相同），每一列都是一行。
  - 320 px：表格 303 px、外框 288 px，在自己的框裡捲動，鍵盤可以移到框上用方向鍵捲動；375、390 px 剛好放得下；頁面都沒有橫向捲動。
  - 表格的用途是跨欄比較同一個人、跨列比較同一個問題，所以保留表格，不改成卡片。
- **UX15**：課文提到的 13 堂課（UX03–UX14、IXD01）與頁面上的課程連結都打得開。兩題圖（網站地圖、候補流程）用鍵盤做：參考圖通過，課裡列出的 12 種錯誤都不通過、指出的規則正確，重設回到起始圖，最後再做對一次；桌機與手機都是。
- **找到並修正一個既有的缺陷**（`src/components/curriculum/visualizations.tsx` 的步驟控制，所有用到它的互動都受影響）：UX15 的五關鍵盤測試在 WebKit 失敗，按 End 之後焦點掉到頁面上，方向鍵與 Home 跟著失效。
  - 原因：頁面剛接手互動、元件第一次的 effect 還沒有跑的那一小段時間，按鍵已經有反應；那個 effect 提早用掉「剛才焦點在這一組」的記號，換步驟之後就沒有人移動焦點。
  - 重現：每次用全新的瀏覽器環境開 UX15、馬上按 End。修正前手機 WebKit 40 次有 6 次、桌機 WebKit 40 次有 1 次，Chromium 40 次沒有發生；沿用快取的環境 150 次都正常，所以先前測不到。
  - 修正：記號改成「要到哪一步」，只有真的到了那一步才用掉。新的單元測試（`tests/stepper-focus-dom.test.tsx`）在修正前失敗、修正後通過。修正後同樣的重現方法，手機與桌機 WebKit、手機 Chromium、桌機 Firefox 各 40 次全部正常。
  - 其他用到它的課：逐堂用鍵盤按 End、Home、End，共 157 堂、255 組，手機 Chromium 與手機 WebKit 全部正常（LLM02 有一組是 0 步，沒有可以按的按鈕）。
- **全套檢查**（含上面的修正，隔離副本）：`tsc` 0；進度文件是最新的；ESLint 0 errors、12 warnings（和之前相同）；build 438 頁；CI 的發布檢查與執行期探測在本機通過；首頁、課綱、區域頁、課程頁的初始 JavaScript 和 UX-3 相同；Vitest 286 個檔案 8,539 passed、0 failed。
  - 第一次跑 Vitest 有 7 項超過 5 秒的上限（KUB、DSY、LLM、Python 的測試），當時同一台機器正在跑瀏覽器的重現；沒有其他工作時整套重跑 0 failed。上限沒有改。
- **瀏覽器**：
  - 手機與桌機 Chromium（`navigation`、`curriculum`、`island-interactions`、`case-analysis`、`model-diagram`、`phone-controls`、`webcode-lessons`）：359 passed、6 skipped、1 failed；362 passed、3 skipped、1 failed。失敗的是〈AI 群島入口〉，這個分支當時還沒有併入 #222。修正之後，所有用到步驟控制的 spec 再跑一次：325 與 328 passed，失敗的仍是同一項。
  - UX 研究島 15 堂 × 320、375、390、1440 px × 淺色與深色，共 120 次：沒有橫向捲動、沒有頁面的 console 錯誤。15 堂依序做完測驗並確認讀完，進度顯示 15／15「UX 研究島全部完成！」。
  - 全部個案課程的**個案表格**（範例、練習與探索器，有自己的捲動框）在 320、375、390 px 沒有一行兩個字以下的欄位。課文裡的表格不在這次的範圍，仍有這種情形（KNOWN_ISSUES）。全部 406 堂課在 375 px 的 7,104 個輸入欄與選單都至少 16 px。
  - UX10–UX15 在手機 WebKit 與桌機 Firefox：21 passed、1 failed。失敗的是 UX15 用 Shift＋Tab 移到「重來」：WebKit 依 macOS 的預設，Tab 會跳過按鈕，UI15 與 IXD14 也是這樣（`docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §4.2）。改按 Option＋Shift＋Tab，整個測試在手機與桌機 WebKit 都通過。
- 沒有涵蓋：真機、正式版的 Safari 與 Firefox、螢幕閱讀器（只看了瀏覽器提供給輔助技術的表格結構）。內容沒有領域專家審閱。
- **併入 main `a097f788`（#225、#227 之後）再檢查一次**（2026-12-14，409 堂）：
  - `tsc` 0；ESLint 0 errors、12 warnings；build 441 頁；CI 的發布檢查（開旗標建置 455 頁）與執行期探測在本機通過；Vitest 297 個檔案 8,649 passed、0 failed、287 skipped（需要鎖定版本的 Python 套件或私有題庫，由 CI 執行）。初始 JS：首頁 221,372 B、課綱 207,138 B、數位設計群島 204,128 B、課程頁 939,698 B（gzip）。
  - 用到步驟控制的所有 E2E 檔案，加上 `navigation`、`curriculum`、`island-interactions`、`case-analysis`、`model-diagram`、`phone-controls`、`webcode-lessons`：手機 Chromium 390 passed、9 skipped，桌機 Chromium 393 passed、6 skipped，沒有失敗。
  - UX13–UX15 在手機 WebKit 與桌機 Firefox：11 passed、1 failed，是上面說明過的 UX15 Shift＋Tab（WebKit）。
  - 檢查在 #225 合併之前開始，用的是「main 加 #225」的試合併。合併後比對 `src`、`tests`、`e2e`、`scripts`、`public` 與設定檔，內容完全相同，所以沒有重跑。
  - 區域世界：開旗標的建置（446 頁）跑 `regional-world`、`world-topology`、`island-interactions`、`navigation`，108 passed、24 skipped；預設建置跑 `regional-world`、`world-topology`、`home-databases`，15 passed、87 skipped；都沒有失敗。

### UX 研究島 15 課與數位設計群島 56 課：正式站結案驗收（2026-12-14，main `57e098fd`，409 課）

- **結案**：coordinator 在 2026-12-14 宣布 UX 研究島（15／15）與數位設計群島（56／56）結案，版本 `57e098fd`。下面列出的失敗與沒有測的項目在結案時仍然存在。
- **main 的完整 E2E**（[run 49300316657](https://github.com/vince115/logic-island/actions/runs/49300316657)，8 份）：1,383 passed、0 failed、321 skipped。第一次執行有 1 份因為 apt 來源回應 403 而沒有開始測試，只補跑那一份。
- **版本**：開始前與結束後 `/version.json` 都是 `57e098fddcb005875330fb1293c16c6356cd97eb`。56 課全部在這一版檢查，沒有沿用先前的紀錄。
- **頁面**：56 課 × 桌機與手機 × 淺色與深色，224 次全部通過：沒有水平溢出（手機 320、375、390 px，桌機 1440 px）、文字裡沒有露出的反引號與星號、沒有新的 console 與 Hydration 錯誤（IXD04 有 1 則先前已接受的訊息）、側欄標出目前的課。
- **數量**：課綱、區域頁、學習路線與側欄都是 56／56；UI 15、UX 15、互動設計 14、設計系統 12。
  - 這一項先失敗兩次，都是檢查程式的錯：`#island-…` 是標題不是整個區塊；「已完成 0／15 堂」寫在課綱頁，側欄寫的是「15 堂」。改正檢查程式後通過，網站沒有改。
- **Repository 的 E2E**（`case-analysis`、`curriculum`、`load-gates`、`model-diagram`、`select-height`、`webcode-lessons`、`exercise-hydration`、`reduced-motion` 裡名稱有 UI、UX、IXD、DSY 課號的測試）：桌機與手機 Chromium 共 252 passed、0 failed。包含練習、鍵盤操作、重設，以及四堂綜合專題做完後的「島全部完成」。
- **Firefox 與 WebKit**：抽 16 課（UI09、UI12、UI14、UX02、UX05、UX10、UX13–UX15、IXD04、IXD09、IXD14、DSY02、DSY07、DSY11、DSY12），桌機 Firefox 與手機 WebKit 共 68 passed、4 failed。
  - 失敗的都在 WebKit，是 macOS 的鍵盤慣例（`docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §4.2）：IXD14、DSY12、UX15 用 Shift＋Tab 移到「重來」，UI12 用方向鍵切換狀態。UX15 是這次新增的同類項目，其餘先前已有紀錄。
- **未解決**：課文裡的表格在手機上擠成一行一兩個字（結案時的版本仍有這個問題；由 `fix/text-tables` 修正，見上面〈課文的表格〉）。
- **沒有測**：真機、正式版的 Safari 與 Firefox、螢幕閱讀器；其餘 40 課沒有跑 Firefox 與 WebKit；內容沒有領域專家審閱。

### FIX-FOCUS：預覽與檢查不再拿走學習者的焦點（2026-12-12，`fix/focus`，從 main `3f2c4372` 開始，+0）

- **範圍**：web-code 的框架（檢查與預覽）。沒有改任何課程內容，課數不變。行為與限制見 [WEB0](../curriculum/WEB0_WEB_CODE_CAPABILITY.md) §8；WebKit、Firefox 的前後比較與 P1-40 的結論見 [CROSS_BROWSER_ACCEPTANCE](../planning/CROSS_BROWSER_ACCEPTANCE.md) §8。
- **單元測試**：`tests/webcode-focus.test.ts` 12 項（Chromium）：同一個頁面在一般視窗與框架裡，焦點移動的事件、`activeElement`、對話框、不合格的表單、標籤、`select()`、`:focus*` 樣式、捲動都一致，課程頁的焦點不動；學習者進入框架之後換成瀏覽器自己的焦點。
  - `tests/webcode-runner.test.ts` 有一項**刻意改變**的斷言：W17 的「沒有 state 步驟的頁面不變」，因為點按會移動焦點，`:focus-visible` 的選擇器現在是 `:is(:focus-visible, [data-li-focus])`。另有三項只是驗證訊息的文字（`:focus` 在檢查裡選不到元素）。
- **E2E**：`e2e/preview-focus.spec.ts` 7 項：FE12、FE15 開啟後不自己捲動、焦點不被拿走；預覽跑測試時連續打字不漏字；CPU 降速 6 倍時 Enter 仍送到「檢查」；鍵盤作答觀念測驗每題都選到，焦點到結果並留在那裡；Tab／Shift+Tab；自己進入預覽（欄位、對話框）照常操作，離開後焦點在課程頁。#204 的建置上 Chromium 14 項中 12 項失敗、Firefox 6 項中 5 項失敗；修正後全部通過。
- **FE12 照 E2E 的步驟**（coordinator 要求 50 次以上）：桌機 60、手機 60、手機降速 6 倍 10，共 130 次，文字都沒有遺失，焦點 0 次被拿走。量測在 `06b165c`；之後產品程式只改了一處（Firefox 的焦點事件）。
- **和 ML 探索器的載入前停用一起**（main `512a44d`，389 堂）：`explorer-hydration`、`ml-lessons`、`preview-focus`、`exercise-hydration`、`reduced-motion`，桌機與手機 136 passed、0 failed。
- **初始 JS**（課程頁，gzip）：933,216 → 937,971 B（+4,755 B，約 0.5%，15 → 16 個檔案，#204 與 `06b165c` 的建置）；首頁與目錄頁不變。框架裡執行的程式和課程頁的程式一起載入。
- **`reduced-motion.spec.ts` 在 GitHub 失敗**（main `3f2c4372`，桌機）：測試問題，不是轉場回來了。測試在 React 接手之前把圖加進 `main`，React 回報水合不符（#418）並重畫整頁，圖就不在文件裡了。延後載入程式可以重現，量到的值和 GitHub 相同。改成在 SA09 等「提交答案」可以按再加入，並斷言圖仍在頁面上。CPU 降速 6 倍 40 次、20 倍 12 次、程式延遲載入 20 次都通過；拿掉 `globals.css` 的 SVG 規則時 4／4 失敗。e2e 裡沒有其他測試在水合之前往 React 的節點加東西。
- **WEB02 的鍵盤測試在 GitHub 失敗**（main `512a44d`，桌機，「執行」一直沒有焦點）：也是測試問題，不是預覽搶焦點。練習在水合之前停用（#204），Playwright 的 `focus()` 不像 `click()`、`fill()` 會等控制項可以用，焦點沒有進編輯器，Tab 就到了頁面開頭的「跳至主要內容」。
  - 沒有 FIX-FOCUS 的建置（#204）上，WEB02 載入 40 次，框架 0 次拿走焦點（這堂課的預覽沒有測試檔，也不呼叫 `focus()`）；扣住程式或 CPU 降速 20 倍時 20／20 重現。
  - 修正：`e2e/browser-input.ts` 的 `focusReady` 先等控制項可以用再取得焦點。查過全部 spec，同一類的還有 DB08 的 ER 練習與建圖編輯器的測試；`pickByTyping`、建圖與個案的 `press`、設計面板的 `setControl` 一起改用。降速 20 倍時三個舊測試各 2／2 失敗，新的各 2／2 通過。本來就可以用的控制項（範例、步驟按鈕）行為不變，所以不會蓋住第二個 PR 要處理的缺口。
- **完整檢查**（併入 main `16c8c42f`，392 堂）：`tsc` 0；ESLint 0 errors、12 warnings（和之前相同）；Vitest 255 個檔案 7,624 passed、0 failed、235 skipped（多數是 `python-science`：本機沒有 numpy，由 CI 跑）；build 424 頁；相關的 E2E（Chromium，桌機與手機）639 passed、1 skipped、0 failed；FE12 再跑 130 次，文字都沒有遺失、焦點 0 次被拿走；洩題掃描 clean。
  - 每一堂 web-code 課的檢查：WebKit 92 passed、2 failed（RWD10、UI07），Firefox 90 passed、4 failed（MOB06、RWD07、RWD09、RWD11），和修正前就有的相同。
- **併入 main `22aac59`（ML19，393 堂）並改了測試（`focusReady`）之後**重跑：`tsc` 0；ESLint 0 errors、12 warnings；Vitest 258 個檔案 7,658 passed、0 failed、238 skipped（229 項是 `python-science`，9 項是 `trials` 依環境略過的）；build 425 頁；改到的 4 個 spec 加上 `preview-focus`、`reduced-motion`，桌機與手機 504 passed、0 failed。WebKit、Firefox 與 FE12 的 130 次沒有重跑：ML19 沒有改到 web-code 的程式。之後併入的 main `0f1d021` 只有文件。
- **CI 的分組**：#210 第一次的 `unit` 失敗，因為 `tests/webcode-focus.test.ts` 需要 Chromium，而只有 `webcode` job 安裝。移到 `webcode`。`tests/ci-gates.test.ts` 多一項檢查：啟動瀏覽器的測試檔都要在安裝瀏覽器的 job 裡（修正前失敗，指出的就是這個檔）。用 `vitest list` 對過每個 job 的指令：258 個測試檔各由一個 job 執行，沒有遺漏或重複；`webcode` 的指令在本機 341 passed。
- **併入 main `af13498`（ML20、ML21，395 堂）之後**：`tsc` 0；ESLint 0 errors、12 warnings；Vitest 264 個檔案 7,723 passed、0 failed、254 skipped（多數是 `python-science`）；build 427 頁；`preview-focus`、`explorer-hydration`、`ml-lessons`、`reduced-motion`，桌機與手機 150 passed、0 failed。#210 前一個 commit（`5a70e59`）的 CI 六個 job 都通過。
- **逾時的調查**：同一個 commit（`278f597`）的 Vitest 第一次有 4 項超過 5 秒（KUB09、KUB10、KUB12 的「validated on its own first」，5.2～6.2 秒），當時同一台機器另有兩個工作、負載約 15；單獨重跑 7,489 passed、0 failed。main 的 #207 之後讓這類檢查不重算。
- 沒有涵蓋：真機、安裝版的 Safari 與 Firefox、螢幕閱讀器、本機的完整 E2E。

### FIX-HYDRATION 的合併與 Production 驗證（#204，2026-12-12，main `3f2c4372`）
Vercel 在 `3f2c4372` 部署成功（02:40:33 UTC）之後，對正式網站（只讀取）檢查：
- 伺服器 HTML：388 個課程頁都回 200；920 個「檢查」、343 個「檢查答案」、5 個「檢查 ER 模型」、388 個「提交答案」全部停用。
- E2E（`exercise-hydration`、`reduced-motion`、`case-board-hydration`、`webcode-lessons`，桌機與模擬的 iPhone 13）：284 passed、0 failed。
- 鍵盤連按兩次「檢查」（FE15、SQL、OPS04、SA06、ML01；桌機、手機、手機降速 6 倍）都只有一個結果；重設之後再檢查（FE15、OPS04、SA06）回到起始狀態。SQL 與 ML01 沒有驗重設。
- **例外**：FE15 的觀念測驗用鍵盤快速作答，3 次中 2 次漏選一題（桌機 1 倍、手機 6 倍），原因是預覽搶走焦點（見 FIX-FOCUS）。
- 主控台：388 堂在桌機與手機各一次，只有 FIX-DSY06 一節列出的 4 堂有訊息。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器。

### E2E-GROUPS：main 的完整 E2E 重新分組（2026-12-15，`fix/e2e-groups`，從 main `f3312071` 開始，430 堂，+0）

只改 `.github/workflows/e2e.yml` 與 `tests/e2e-workflow.test.ts`。測試、逾時（45 分鐘）、重試（沒有）都沒有改。

- **原因**（從 run 49463005409 的紀錄與 Playwright 1.64.1 的分組程式確認）：Playwright 依測試數量分組，而且不會把一個檔案拆開。`large-text` 在每種裝置有 429 項，超過一組的份額（2,984 ÷ 8 = 373），所以整個檔案連同前面的檔案都在第 1 組（767 項，43.7 分鐘），接下來的第 2 組沒有測試。第 5、6 組也一樣。**這兩組執行 0 項測試，卻顯示成功。**
- **新的分組**：`large-text` 自己兩組，其餘九組，共 11 組。兩邊用同一個檔名樣式，一邊 `--grep`、一邊 `--grep-invert`，所以每個測試一定在其中一邊，而且只在一邊。
- **沒有測試的組會失敗**：每組跑完後檢查報告裡的測試數大於 0。對真的空組試過：Playwright 的結束碼是 0，檢查的結束碼是 1。
- **每個測試剛好一次**：從 workflow 檔讀出 11 組的指令，逐組用 `playwright test --list` 列出，再和整份清單比對。整份 2,986 項，各組相加 2,986 項，漏掉 0、重複 0。
- **防止改壞**：`tests/e2e-workflow.test.ts` 檢查每一邊的編號從 1 連續到總數、樣式指到的檔案存在、逾時仍是 45 分鐘。故意少一組、重複一組、拿掉 `large-text` 的組、拿掉空組檢查、加長逾時，五種都會失敗。
- **預估時間**：每個測試取前兩次執行中較慢的一次，加 3.5 分鐘的準備時間，最久的一組約 24 分鐘。若照原本的建議（其餘八組、`large-text` 一組）約 28 分鐘，而且 `large-text` 到 520 堂時會超過 30 分鐘。**實測的時間寫在 PR**，由這個 PR 自己觸發的完整 E2E 量到。
- 限制：Playwright 仍依數量而不是時間分組，所以課程或測試增加後，各組時間還會變動。

### OPS-2（OPS05 模型產出物與打包，批次 124，2026-12-15）

分支 `ops/2-artifact-packaging`，從 main `37c0cd72`（429 堂，含 #254）開始，+1。只用 `python-code`，沒有改引擎、元件或樣式。commit `4e65f1c8` 在隔離副本從頭執行；之後只改這份紀錄。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest（CI 的範圍，單獨跑） | 327 個檔案：7,525 項通過、19 項略過、0 失敗 |
| 每一堂課的 Python 程式（`curriculum-code`、`python-capability`） | 1,741 項通過、440 項略過。OPS05 的 6 個範例與 3 題的參考解答、測資都真的執行並比對輸出 |
| 建置、release preflight、正式站建置與檢查 | 分區世界旗標開與正式站兩種建置都成功；preflight 的兩個步驟與輸出檢查都通過（不含私有題庫） |
| E2E（靜態輸出，桌機與手機 Chromium：`curriculum`、`navigation`、`explorer-hydration`、`phone-controls`、`text-tables`、`lesson-lists`） | 464 項通過、3 項略過、**1 項失敗**（MOB13，既有問題，見下） |
| `large-text`（OPS01–OPS05，320 px、文字 200%） | 桌機與手機 Chromium 共 10 項通過 |
| OPS05 的頁面 | Chromium 1280、390、320 px（文字 200%）與 WebKit 390、320 px（文字 200%）都沒有水平捲動與主控台訊息 |

- **失敗的一項**：`text-tables.spec.ts` 的 MOB13（手機）。`page.addStyleTag` 遇到那一課刻意的 CSP 訊息就中止，還沒有檢查表格，和 [KNOWN_ISSUES](KNOWN_ISSUES.md) 記的相同。同一份建置重複 32 次：18 次失敗，全部是這個中止；14 次通過，表格的檢查都成立。測試沒有改。
- **內容校對**：由沒有參與撰寫的檢查者獨立作答 8 題測驗、重算課文的數字，並自己寫三題練習的解答通過所有測資；沒有找到錯誤，只改了說法。safetensors 的格式與 `torch.load` 的預設值對照過官方文件。
- **模擬的部分**：啟動檢查裡「裝好的 numpy 版本」是模擬的，課文、範例說明與程式註解都寫明。沒有執行 `safetensors` 套件，也沒有建映像或啟動容器。
- 沒有測：Firefox（本機無法啟動）、真機、Safari（WebKit 不是 Safari）、螢幕閱讀器、正式站（合併後再測）。

### DL-3（DL08 PyTorch 入門，批次 123，2026-12-15）

分支 `dl/3-pytorch`。第一堂使用 `deep` 環境（CPU 版 PyTorch，[DL-0b](../curriculum/DL0B_PYTORCH_CI.md)）的課。commit `020de3f7` 在隔離副本從頭執行；之後只改一項 E2E 檢查、兩句課文、`docs/`，以及併入 main `5f5463ea`。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（單獨跑，含科學環境） | 330 個檔案：10,163 項通過、31 項略過、0 失敗。略過的包含所有 PyTorch 程式（本機沒有安裝 PyTorch） |
| 課文的 PyTorch 程式（`tests/python-deep.test.ts` 最後一節，6 個範例與 3 題的參考解答） | 由 CI 的 `dl-python` 用真正的 PyTorch 2.15.0（CPU）執行，結果見 PR。**本機只用 NumPy 寫的替身試跑過**：替身能確認算術，不能證明 PyTorch 的行為 |
| 課文數字 | `tests/dl08-facts.test.ts`：課文印出的 9 個梯度與網站自己的引擎相同；樓梯燈的 7 個損失與 4 個機率與 DL06 的輸出相同 |
| 建置（分區世界旗標開） | 成功；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），三步都成功 |
| E2E（桌機與手機 Chromium，15 份，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`、`text-tables`、`lesson-lists`） | 1,013 項通過、25 項略過、2 項失敗（同一項檢查，見下） |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN03～GEN12、DL01～DL08、ML24、ML25） | 各 76 項通過、1 項失敗（同一項檢查；本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照批次的起點 | 共有的 463 頁全部相同；多出的一頁是 DL08。PyTorch 不在網站裡 |
| 頁面（靜態輸出） | 1280、375、320 px 沒有水平溢出與主控台訊息，四個探索器；降速 6 倍時 76 次操作最慢 29 ms |

- **印出的數字怎麼核對**：`dl-python` 把每個範例照頁面的樣子執行，輸出要和頁面逐字相同，再跑 `tests/support/python-checks/DL08.ts` 的檢查。換一個雜湊種子，並要求 PyTorch、MKL、oneDNN 與 NumPy 改用較舊的指令集（`OTHER_TORCH_PROCESSOR`）再跑一次，輸出也要相同。印出的小數若太靠近進位的界線，檢查會拒絕。
- **在哪些處理器上執行過**：只有 GitHub 的 x86_64 Linux（預設與較舊的指令集）。Apple 晶片、Windows 與 GPU 都沒有執行過；課文的 GPU 一節寫明只有說明、沒有執行過。
- **過程中發現並修正**：E2E 的「說明程式在哪裡執行」只認 `science` 環境，所以 DL08 正確顯示說明反而失敗。改成任何 Python 環境都要有說明，並多檢查安裝指令寫出每個套件的版本。頁面沒有改。
- 併入 main `5f5463ea` 後：TypeScript 0 個錯誤、ESLint 0 個錯誤；受影響的 9 個測試檔 647 項通過；兩份進度報告的 `--check` 通過。
- 最後一版課文再跑一次（`179b94c9`）：建置與 `.next` 的私有題庫掃描通過；Chromium 10 份 E2E 979 項通過、11 項略過、0 失敗，上表那 2 項已經通過；WebKit 桌機、WebKit 手機尺寸與 Firefox 各 83 項通過。再併入 main 之後（`620623bb`）4 個測試檔 173 項通過；CICD13 單獨跑 855 ms、KUB12 單獨跑 1,424 ms。
- CI 的 `dl-python`：131 秒，22 項測試，每個程式第一次執行就和課文相同。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。

### DL-0b（`dl-python`：CPU 版 PyTorch 的 CI 環境，2026-12-15）

分支 `dl/0b-dl-python`（從 main `2699c581`，已併入 main `15ba8ccb`；併入後 TypeScript 0 個錯誤、下表的 87 項與兩份進度報告的 `--check` 都通過）。只有環境、測試與 CI 工作，沒有課程，也沒有改 `src/`，所以網站的 bundle 不變。方案與設計見 [DL0B](../curriculum/DL0B_PYTORCH_CI.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| 靜態檢查（不需安裝，每次都跑） | `deep-environment`、`python-environment`、`ci-gates`、`trials-ci-workflow`、`e2e-workflow`、`trials-private-runner` 87 項通過：鎖定檔逐檔有雜湊、torch 只從官方 CPU 索引、套件清單是核准的 11 個、`gates` 等 `dl-python` 且失敗、取消、略過或沒有結果都不通過 |
| PyTorch 程式（`tests/python-deep.test.ts`，12 項） | 本機沒有安裝 PyTorch，略過（未執行）；12 支程式的語法先用 Python 解析過，預期的數字先用 NumPy 以相同的 float64 運算算出。由 GitHub 的 `dl-python` 實際執行：run 49447819871（`6c942e15`）兩次都是 12 項通過，第二次 `pip cache hit: true`。整個工作兩次都是 108 秒，記憶體最多約 1.1 GiB；各步驟的數字在 [DL0B §4](../curriculum/DL0B_PYTORCH_CI.md) |

- 完整 Vitest 與建置由 PR 的 CI 執行；E2E 沒有跑（更正：PR 的 CI 不跑 E2E，只在合併進 main 之後執行）。這個 PR 沒有改網站的程式。

### DL25-FACTS（`dl25-facts` 的時間、排隊探索器的單位，+0，2026-12-16）

分支 `fix/dl25-facts-unit`，從 main `2908a92c` 開始，課數不變。

- **時間**：#289 的 `dl25-facts` 在 CI 共 106.7 秒（122 項），整個 `unit` 從 605 秒變成 913 秒。這台 Mac 在相同負載下，舊版 40.7 秒，新版 11.8～13.6 秒（62 項，最慢一項不到 2 秒）；照比例估計 CI 約 33 秒，實際時間見 PR。單項上限沒有放寬。
- **怎麼省的**：多個起點的檢查只用練完的網路，所以不再每一輪重算 160 段的驗證損失；有一項檢查確認這樣練出來的網路和頁面的逐位元相同。每個起點的骨幹只練一次，兩種微調學習率共用。碗形 2、楔形 1、楔形 2 找到反例就停。
- **課文的每一句仍有測試**：碗形 1、碗形 3、楔形 3 跑滿 16 個起點。反向確認三種都會失敗：把楔形 2 換成課文那一份資料、改規格表的一個範圍、把課文的「12 次」改成「13 次」。
- **規格 §2.1 的整張表**改由 `scripts/dl25-tables.ts` 手動產生，`--check` 和規格比對。第一次執行就找到一個錯：楔形 3 的「一律猜多數」應該是 54，DL-6d 審查時誤改成 106，已改回並寫明原因。課文沒有用到這個數字。
- **排隊探索器的單位**由課程指定（`unit`，一個字）。DL25 用「段」，沒有指定的 DL24 仍是「張」；測試確認換了單位之後，除了單位以外的內容完全相同，而且沒有留下「張」。

### DL-6d（DL25 深度學習島綜合專題，批次 138，2026-12-16）

分支 `dl/11-capstone`，從 main `a0382fa3`（#287 已合併）開始，452 → 453 堂。沒有新引擎。規格、審查條件與寫課的數字見 [DL6D](../curriculum/DL6D_CAPSTONE.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤，12 個既有警告 |
| 課文數字與練習的常見錯誤值 | `tests/dl25-facts` 122 項，用頁面的引擎重算：四種做法的漏報、誤報與代價、λ 的四個值、測試集、6 份資料各 16 個起點的範圍（含挑資料的理由與反例「碗形 3」）、切段與延遲 |
| 受影響的 Vitest | 清單、能力、路由、世界地圖、載入前後、`ci-gates`、`deep-environment` 等 38 份：全部通過（過程中的失敗見表後） |
| DL25 的 8 支 PyTorch 程式 | `b9727ca5` 在 CI 的真正 PyTorch 上通過；審查後的修改在 `ec6c0773` 與 `ca16bc03` 再次通過；本機只有替身（不是 PyTorch），也通過。輸入改動十萬分之一以內，印出的內容不變；測試集的結論換 5 個最後一層的起點也不變 |
| 完整 Vitest、建置、`.next` 掃描 | 由 CI 執行（run 49690068758，`ca16bc03`）：389 個檔案、9,066 項通過、9 項略過、0 失敗；`verify` 通過。本機沒有重跑完整 Vitest |
| 完整 E2E（桌機與手機 Chromium） | 由 CI 執行（`e2e.yml`，run 49688095752，`ec6c0773`，不含 #290）：全部通過 |
| DL25 的實際操作（本機建置 `ca16bc03`） | WebKit 手機與桌機尺寸、Firefox 桌機、Chromium 手機與桌機尺寸：4 個探索器的數字和課文相同，4 個互動練習的對錯判定正確，沒有水平溢出與主控台訊息 |
| DL25 的既有 E2E（WebKit 桌機與手機尺寸） | 375 px 字級、320 px 文字 200%、清單記號：6 項通過（WebKit 不是 Safari） |
| 初始 JavaScript（對照 main `3bc0b376`） | 原有 489 頁的初始 script 逐檔相同，只多 DL25 一頁 |
| DL23、DL24 的正式站（`76cd7b93`，Chromium 桌機與手機尺寸） | 訓練、熱圖、換考卷、分批排隊與練習二的數字都和課文相同，沒有水平溢出、主控台訊息與 4xx／5xx |

- **過程中的失敗**：路由快照、完成清單與能力清單要加 DL25（快照只多 `deep-learning-capstone` 一頁）；文件還沒列出 DL25。`explorer-hydration` 的單元測試與 E2E 用寫死到 DL24 的篩選，DL25 會被漏掉，數量檢查擋下來，兩份都改了。**漏掉、由 CI 的完整 Vitest 抓到的 2 項**（run 49681480463）：`region-overview` 還期望深度學習島是部分開放；`world-config` 拿它當「還沒寫完的島不能算完成」的例子。前者改成完成，後者換成 AI 工程與 MLOps 島，並補上深度學習島 25 課算完成、24 課不算。之後逐一找過測試、E2E、文件與課程清單，另外更新一個 E2E 的標題與 LLM-0 的一句。
- **反向驗證**（run 49681480463，`b9727ca5`）：`lessons-2` 多放一項必定失敗的測試，其他兩組照常跑完；`gates` 列出「dl-python: failure」並判定失敗（另列「unit: failure」，是上面的 2 項），PR 被擋住。DL25 的 8 支程式在這一輪第一次用真正的 PyTorch 執行，輸出都和預期相同。那一項已拿掉。
- **`dl-python` 分成三組、課程程式四個檔**：`engines`、`lessons-1`（第 1、2 檔）、`lessons-2`（第 3、4 檔）。第一版每組一個檔，沒有變快（`lessons-1` 測試 174 秒、整個工作 252 秒，EPYC 7763；`lessons-2` 147 秒與 215 秒，Xeon 6973P-C；`engines` 109 秒與 186 秒，EPYC 7763），因為原本兩個檔就在同一台機器上平行跑。測試項目 DL25 之前是 109＋118 ＝ 227，現在是 115＋64＋64 ＝ 243：DL25 的 8 支程式、5 個範例倒過來再跑一次、把九組代價寫進紀錄的 1 項，以及兩個新檔的「有程式」檢查。容差、每項的上限與亂數隔離都沒有改。

| 四個檔（run 49688103746，`ec6c0773`） | 項數 | 測試時間 | 整個工作 | 處理器 |
|---|---|---|---|---|
| `engines`（107、111 秒） | 115 | 124 秒 | 202 秒 | EPYC 9V74 |
| `lessons-1`（66、67 秒） | 64 | 75 秒 | 138 秒 | EPYC 9V45 |
| `lessons-2`（80、79 秒） | 64 | 92 秒 | 164 秒 | Xeon Platinum 8573C |

- 四個檔的時間接近，不用再調分配。九組的代價在兩種處理器設定上都和本機的替身相同（學習率 0.003、0.01、0.01 加權重衰減）：從零開始 51、51、41；凍結 20、10、10；微調 40、40、40。
- **審查後的修改**：課文與規格寫錯的挑資料理由（「差別最清楚」）改成真正的理由，6 份的總代價也算出來並鎖住；`dl25-e-choose` 印出選到的做法與學習率，加不加權重衰減代價差不多，所以不印；九組的代價寫進 CI 紀錄；放行檢查改用 `rtol=0` 與 `float64`，多一個分數很大的測試（原本的寫法會誤判成相同）。
- 沒有測：真機、Safari、螢幕閱讀器。
- **正式站驗收**（2026-12-16，`/version.json` 是 `325b2ba0`）：DL25 的六個關卡、探索器、練習與測驗，在 WebKit 手機與桌機、Firefox 桌機、Chromium 手機與桌機都通過，0 項失敗；WebKit 是 Playwright 的版本，不是真的 iPhone。main 上的完整 E2E（run 49693955139）3,264 項通過、0 項失敗。探索器的單位當時仍寫「張」，由 #294 修正，`9018916a` 上線後確認是「段」。

### DL-6c（DL23 神經網路可解釋性、DL24 模型匯出與推論準備，批次 135，2026-12-16）

分支 `dl/10-interpret-serving`。完整檢查的版本是 `db8db118`，在隔離副本從頭執行；之後修了下面列出的 4 個問題，並合併 main `7f70e31c`（#282）、`19c469a4`（#283）、`bee2c40b`（#284、#285），最後是 `fe135897`（449 → 451 堂，批次 135、136 都保留）；重跑的部分見表格右欄。引擎規格、試驗數字與審查條件見 [DL6C](../curriculum/DL6C_INTERPRET_SERVING_ENGINE.md)。

| 檢查 | `db8db118` | `fe135897`（含 main `bee2c40b`） |
|---|---|---|
| TypeScript、ESLint | 0 個錯誤，12 個既有警告 | 同左 |
| Vitest 全部（含科學環境與 Java） | 11,714 項通過，4 項失敗，235 項略過（見下） | 全部跑一次是在前一版 `e57da946`（含 main `19c469a4`）：11,735 項通過，10 項逾時。逾時的 5 份檔案在 `fe135897` 用一個工作行程重跑，632 項全過；受影響的 8 份檔案 744 項全過 |
| 課文數字與練習的常見錯誤值 | `tests/dl23-facts`、`dl24-facts` 用引擎重算；「每一個種子都」的句子跑 16 個種子 | 同左 |
| 建置、`.next` 的私有題庫掃描 | 通過，487 頁，沒有私有題庫內容 | 通過，沒有私有題庫內容 |
| Release preflight、靜態輸出與它的掃描 | 通過；3,066 個檔案、540.4 MB，最大 3.31 MiB | 未重跑 |
| E2E（Chromium，含 `large-text` 與必跑的各份） | 2,063 項通過、25 項略過、0 失敗 | 兩課與 DL21、DL22 42 項、`press-kept` 與 `terminal-files` 205 項（1 項略過）、必跑的導覽、課綱、個案分析、區域、清單、表格 591 項（11 項略過），都通過；其餘未重跑 |
| WebKit 桌機與手機尺寸、Firefox 桌機 | `ml-lessons` 等各 110 項通過（WebKit 不是 Safari） | 未重跑 |
| 頁面（靜態輸出） | 1280、375、320 px：沒有水平溢出，主控台沒有錯誤 | 未重跑 |
| 初始 JavaScript 對照 main `14a1442f` | 37 頁的檔案完全相同；448 個課程頁的內容雜湊不同，大小相同（多 0 位元組） | 未重跑 |
| 處理器降速 6 倍 | 單次操作最慢 95 毫秒（DL23 的「恢復預設設定」），DL24 26 毫秒 | 未重跑 |
| 兩課的 14 支 PyTorch 程式 | 本機只在 NumPy 寫的替身上通過，**不算 PyTorch 的證明**；真正的 PyTorch 由 PR 的 `dl-python` 執行，結果寫在 PR 內文 | 14 支在替身上通過 |

- **`db8db118` 的 4 項 Vitest 失敗，以及重跑時的 1 項**：
  - `python-environment`：DL23、DL24 有 4 支範例建立網路時沒有先固定種子。權重隨後都用手寫的數字蓋掉，輸出不受影響，但規則要求固定，已補上。
  - `load-gates`：DL24 練習三的選項文字帶著反引號，頁面會照樣顯示，已改。
  - `devops-capability`：DL24 以新活動 `inference-queue` 發布，所以 `deployment-simulator` 不再列深度學習島。測試照 SA18、CLD10 的先例更新。
  - `python-environment` 第二次：DL24 量延遲的範例直接讀時鐘，課程的程式不可以這樣（隔天印出的結果會不同）。規則沒有改；程式改成把錶當參數傳入。同一項測試一次只報第一支，第一次修的時候沒有往後查，這次一次列出全部程式確認。
  - `python-science`（ML24 的邏輯迴歸解釋）：逾時，5,277 毫秒，上限 5 秒；當時另一個 Session 也在跑測試，機器負載約 16。這個分支沒有改它，單獨重跑整份 125 項全過。上限沒有改。
- **`e57da946` 的 10 項逾時**：`curriculum`、`dsy-capability`、`sa-capability` 裡 KUB09、KUB11、KUB12、KUB15、CICD13 的單課驗證（5.1～7.2 秒，上限 5 秒），`python-science` 的 3 項與 `python-programs-3` 的 ML22。這個分支都沒有改。當時別的 Session 也在跑測試；單獨重跑全過。上限沒有改。
- **不宣稱速度**：DL24 量延遲的程式用一支照稿子走的錶（課文寫明時間是編的），學習者換成真的錶再量；能證明的只有呼叫次數 64 對 1。探索器的時間是設定的，畫面寫明。
- 沒有執行：ONNX 匯出（環境裡沒有需要的套件）、GPU 上的計時。課文都寫明。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。
- **真正的 PyTorch（CI，`55549b4c`）**：`dl-python` 兩組全過。`engines` 109 項，測試 104 秒、整個工作 184 秒（Intel Xeon Platinum 8370C）；`lessons` 118 項，測試 155 秒、整個工作 223 秒（AMD EPYC 9V74）。14 支程式的輸出和預期相同，共 23 秒。
- **再同步 main `bd618b83`（#286，OPS06）**：450 → 452 堂，批次 135、137 都保留。TypeScript 0 個錯誤，ESLint 0 個錯誤、12 個既有警告；有課數、完成清單或能力清單的 37 份測試 5,402 項通過（444 項略過）。這一版本機的建置、`.next` 掃描與 E2E 未重跑：建置剛開始就停下，把機器讓給另一個 Session 的 GPU 診斷。PR 的 CI 會重新建置，但不跑瀏覽器測試；完整 E2E 在合併後的 main 上跑。

### DL-6b（DL21 深度學習訓練管線、DL22 訓練除錯與視覺化，批次 134，2026-12-16）

分支 `dl/9-pipeline-clinic`。完整檢查的版本是 `b5a4e7b9`；之後合併 main `31618eb6`（DL-6a 已合併）沒有帶進檔案差異（`f9563ed2`）。`13290dbc` 又改了 DL22 的一段課文，只重跑受影響的部分（見表後），在隔離副本從頭執行。引擎規格、試驗數字與審查條件見 [DL6B](../curriculum/DL6B_PIPELINE_CLINIC_ENGINE.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤，12 個既有警告 |
| Vitest 全部（含科學環境與 Java） | 11,493 項通過，1 項失敗，211 項略過（384 個檔案執行、2 個略過）。失敗的是 KUB12 逾時（5,127 毫秒，上限 5 秒，當時機器負載約 12，這個分支沒有改它）；單獨重跑整個 `python-capability`，288 項全過。原始紀錄保留 |
| 課文數字與練習的常見錯誤值 | `tests/dl21-facts`、`dl22-facts` 用引擎重算；用來診斷的徵兆在 16 個種子都不重疊 |
| 建置、`.next` 與靜態輸出的私有題庫掃描 | 通過，483 頁；`.next` 與靜態輸出都沒有私有題庫內容 |
| Release preflight | 三步都通過；靜態輸出 3,040 個檔案、535.7 MB，最大的 3.31 MiB |
| E2E（Chromium，含 `large-text` 與必跑的各份） | 2,035 項通過、25 項略過、0 失敗 |
| WebKit 桌機與手機尺寸、Firefox 桌機 | `ml-lessons` 各 102 項通過（WebKit 不是 Safari） |
| 頁面（靜態輸出） | 1280、375、320 px：沒有水平溢出，主控台沒有錯誤；每個檢視都看過畫面 |
| 初始 JavaScript 對照 main | 對照 `31618eb6`：37 頁的檔案完全相同，444 個課程頁的內容雜湊不同但大小相同（多 0 位元組） |
| 兩課的 15 支 PyTorch 程式 | 本機只在 NumPy 寫的替身上通過，**不算 PyTorch 的證明**；真正的 PyTorch 由 PR 的 `dl-python` 執行，結果寫在 PR 內文 |

- **程式檢查抓到一個課文錯誤**：原稿說「後建排程會蓋掉剛載入的學習率」，對 `LambdaLR` 成立，對 `StepLR` 不成立。課文已改，兩種都有檢查。
- **PR 的第一輪 `dl-python`**（`d7bcb9cc`）：`engines` 99 項全過；`lessons` 104 項有 1 項失敗，是 `dl21-x-momentum` 的參考解答。`optimizer.state_dict()` 給的動量和最佳化器共用記憶體，接著練的一邊先跑，改掉了沒中斷那一邊的動量（印出 12.4281，正確是 12.5661；手算兩個數字都重現）。程式改用 `copy.deepcopy`，提示也寫明；預期輸出沒有改。本機的替身原本在載入時多拷貝一次，所以沒抓到；現在和 PyTorch 一樣共用，修正前會失敗、修正後通過，全部 104 項沒有別的課受影響。
- **同步 main `72547156` 之後**（`e99da525`，446 → 448）：只有產生的統計有衝突，批次 132、134 都保留。TypeScript 0、ESLint 0 errors、建置與私有題庫掃描通過；Vitest 34 個檔案 5,226 passed；Chromium E2E 751 passed、13 skipped（DL21、DL22 與必跑的清單、導覽、課綱、區域、個案分析）。其餘 E2E、WebKit、Firefox、初始 JavaScript 對照未重跑。
- **看畫面抓到練習洩漏答案**：「換你來找」的表格原本列出七種錯誤的數字，戊、己、庚用探索器的數字一對就知道。現在課文只列甲到丁，另外三種收在練習三的「參考解答」，並有測試確認它們沒有先出現在課文、範例與測驗裡。
- **DL19 的表格**：「骨幹移動了多遠」一欄的 0 靠右、其他靠左，已統一；訓練類探索器的表格現在都檢查同一欄的對齊。
- **看畫面抓到一個圖的錯誤**：沒有縮放的訓練從損失 984 開始，線衝出圖框、壓到標題。已修，並有測試要求每條線都在圖框內。
- **正式站驗收（2026-12-16，`14a1442f`）**：DL21、DL22 的 `ml-lessons` 與 `phone-controls` 在桌機與手機尺寸的 Chromium 共 16 項通過；7 個探索器都操作過，數字和課文一致；主控台沒有錯誤，沒有 4xx／5xx。
- 沒有測：真機、Safari、螢幕閱讀器；GPU 的記憶體與速度沒有量，課文寫明。

`13290dbc` 重跑的部分：TypeScript、ESLint、建置、`.next` 掃描與初始 JavaScript（結果同上）；Vitest 的 DL21、DL22、課程、能力與探索器測試 274 項；Chromium E2E：DL21、DL22 的 `ml-lessons` 12 項與 `large-text` 4 項，`lesson-lists`、`text-tables`、`explorer-hydration`、`phone-controls`、`curriculum`、`navigation` 495 項（3 項略過），都通過。其餘未重跑。

### DL-6a（DL19 遷移學習與微調、DL20 序列建模實務，批次 133，2026-12-16）

分支 `dl/8-transfer-windows`。完整檢查的版本是 `9c6bb0e7`（含 main `c018246f`），在隔離副本從頭執行；之後合併 main `ab711147` 成為 `59d0f33d`，重跑了受影響的部分（見表格下方）。引擎規格與試驗數字見 [DL6A](../curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（含科學環境與 Java） | 379 個檔案、11,344 項通過，0 失敗；2 個檔案、186 項跳過（真正的 PyTorch，只在 CI） |
| 課文數字與練習的常見錯誤值 | `tests/dl19-facts`、`dl20-facts` 用引擎重算 |
| 建置、`.next` 與靜態輸出的私有題庫掃描 | 建置成功；兩次掃描都沒有私有題庫內容（`.next` 5,282 份、靜態輸出 2,965 份文字） |
| Release preflight | CI 的旗標建置、資料與探測都通過 |
| E2E（Chromium，含 `large-text` 與必跑的各份） | 2,009 項通過，25 項跳過，0 失敗 |
| WebKit 桌機與手機尺寸、Firefox 桌機 | `ml-lessons` 各 94 項通過（WebKit 不是 Safari） |
| 頁面（靜態輸出） | DL19、DL20 在 1280、375、320 px 都沒有橫向溢出，主控台沒有錯誤，恢復預設設定後畫面回到起點 |
| 初始 JavaScript 對照 main | 37 頁的檔案完全相同；442 個課程頁各多 33 位元組，是載入清單多了一個「需要時才下載」的檔名，沒有新增程式碼（對照 `ab711147`） |
| 兩課的 18 支 PyTorch 程式 | 本機只在 NumPy 寫的替身上通過，**不算 PyTorch 的證明**；真正的 PyTorch 由 PR 的 `dl-python` 執行，結果寫在 PR 內文 |

- **第一次的完整 Vitest 作廢**：執行到一半時，系統在 00:03 清掉暫存區的舊檔案，本機 Python 環境裡的 NumPy 不見了，所有科學 Python 程式都失敗（`No module named 'numpy'`）。依鎖定檔離線重建環境後，從頭重跑整條檢查鏈；上表是重跑的結果。和教材無關。
- **PR 的第一輪 `dl-python`**（`b7a20b43`，AMD EPYC 9V45）：`engines` 89 項全過；`lessons` 89 項有 1 項失敗，是 `dl20-e-scale` 的附加檢查。資料每天多 0.5，兩個平均的差應該正好是 5，檢查卻要求大於 5，成敗由雜訊決定（PyTorch 的亂數得到 4.947，本機替身的亂數不同，剛好超過）。改成雙向檢查：5 的 ±0.5 以內，約是雜訊的 10 倍。程式、輸出與課文都沒有改。替身的 `randn` 改成 PyTorch 的算法後，所有課程的程式重跑一次，沒有其他同類問題。
- **`dl-python` 分成兩組**（`engines`、`lessons`），`scripts/ci/gates.mjs` 的 `GROUPS` 逐組點名：少一組、跳過或取消都不過（`2ab436a9`，`tests/ci-gates` 有反例）。測試項目與容差沒有變；原本一個測試跑完所有範例的「相反順序」改成一個範例一個測試，因為它在 #273 用了 60 秒上限中的 49 秒。
- **一個測試拆成四個**（`tests/ml-capability`，兩種新探索器只能放在哪些課）：機器忙碌時超過 Vitest 的 5 秒。檢查內容與時間上限沒有變。
- **合併 main `ab711147` 之後**（`59d0f33d`）重跑：TypeScript、ESLint、兩份進度報告、建置、`.next` 掃描、初始 JavaScript；Vitest 83 個檔案 2,138 項通過；Chromium E2E：`large-text` 與 `ml-lessons` 的 DL 課 40 與 114 項，`explorer-hydration`、`phone-controls`、`exercise-hydration`、`navigation`、`lesson-lists`、`text-tables`、`steady-notes`、`curriculum`、`case-analysis`、`regional-world` 共 785 項通過（11 項跳過）。其餘 E2E、WebKit、Firefox、release preflight 與靜態輸出在合併後**未重跑**。
- **再合併 main `8c8c48a7`（島嶼封面）之後**（`eaa0696f`）重跑：TypeScript、ESLint、建置、Vitest 233 項，E2E 的 `navigation`、`curriculum`、`regional-world` 191 項通過（11 項跳過）。其餘未重跑。
- **正式站**（2026-12-16，`31618eb6`，Chromium）：`ml-lessons` 的 DL19、DL20 在桌機與手機尺寸 12 項全過（含每題輸入常見錯誤與正確答案、主控台沒有錯誤、320～390 px 不水平捲動）；兩課課文寫到的探索器數字逐一讀出，都相同。
- 沒有測：真機、Safari、螢幕閱讀器。

### DL-5c（DL17 多頭注意力與位置編碼、DL18 Transformer 架構，批次 130，2026-12-15）

**正式站**（2026-12-15，`c018246f`，Chromium，1280 與 375 px）：DL17、DL18 都回應 200，沒有橫向溢出、主控台訊息或缺檔。DL17 三個、DL18 四個探索器，控制項操作後畫面都會更新，「恢復預設設定」都回到起點。真正的 PyTorch：`dl-python` 在合併後的 main 104 項通過（AMD EPYC 9V45）。沒有測：練習題作答、真機、Safari、螢幕報讀軟體。

分支 `dl/7-transformer`。完整檢查的版本是 `38d12d0d`（已含 main `b7514e2a`），在隔離副本從頭執行；之後改了 DL15、DL16 各一句課文，併入 main `4d934a14`（#268、#269），再重跑受影響的部分。引擎規格見 [DL5B](../curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md) §2.3、§2.7。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（含科學環境與 Java） | 366 個檔案：11,076 項通過、113 項略過、0 失敗 |
| 略過的項目 | 其中 103 項需要 PyTorch，本機沒有安裝，由 CI 的 `dl-python` 執行 |
| 課文數字與練習的常見錯誤值 | `tests/dl17-facts`、`dl18-facts` 用引擎重算 |
| 建置、`.next` 與靜態輸出的私有題庫掃描 | 成功；乾淨（靜態輸出 2,958 個檔案，最大的區塊 3.31 MiB） |
| Release preflight | 三個步驟都成功 |
| E2E（Chromium，含 `large-text` 與必跑的各份） | 1,989 項通過、25 項略過、0 失敗 |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN13～GEN15、DL01～DL18、ML24、ML25） | 各 86 項通過（WebKit 不是 Safari） |
| 頁面（靜態輸出） | 1280、375、320 px 沒有水平溢出與主控台訊息；DL17 三個、DL18 四個探索器；降速 6 倍時最慢都是 27 ms |
| 初始 JavaScript 對照 main | 共有的 476 頁大小全部相同；多出的兩頁是 DL17、DL18 |
| 併入 main `4d934a14` 之後（`1b699022`） | TypeScript、ESLint、兩份進度報告的 `--check`、建置與 `.next` 的私有題庫掃描都通過；受影響的 64 個測試檔 1,645 項通過；Chromium：`large-text` 的 DL 課 36 項、`ml-lessons` 的 DL 課 102 項，`explorer-hydration`、`phone-controls`、`exercise-hydration`、`navigation`、`lesson-lists`、`text-tables`、`steady-notes` 440 項通過、2 項略過、0 失敗；初始 JavaScript 對照 `4d934a14`，共有的 476 頁大小全部相同 |
| 兩課的 14 支 PyTorch 程式，Transformer 區塊和 `nn.TransformerEncoderLayer`、`nn.TransformerDecoderLayer` 的比對 | 本機只在 NumPy 寫的替身上通過，**不算 PyTorch 的證明**；替身的這兩層也是自己寫的。真正的 PyTorch 由 PR 的 `dl-python` 執行，結果寫在 PR 內文 |

- **推送前又併入 main `b32e08fc`**（#271，只動終端機引擎）：TypeScript、ESLint、進度報告的 `--check` 與 98 個受影響的測試檔（3,545 項）通過；建置與 E2E 沒有在本機重跑。PR 的 CI 會重新建置，但不跑 E2E（`e2e.yml` 只在合併進 main 之後執行）。
- **`dl-python` 第一次執行抓到一個錯**（`caa818fa`，104 項中 1 項失敗，`dl17-e-masks`）：課文和檢查都寫「整列被遮住就得到 nan」，替身也照這樣寫，所以本機沒發現。PyTorch 2.15 的 `F.scaled_dot_product_attention` 和 `nn.MultiheadAttention(need_weights=False)` 會把那一列的權重當成 0，只有 `nn.MultiheadAttention` 的預設才是 nan（已對照 v2.15.0 的原始碼）。課文、測驗說明、檢查、規格與替身都已改正，檢查多了 `need_weights=False` 一項。
- **協調 Session 的瀏覽器測試**（`caa818fa`，修正前的版本）：六個檔案、桌機與手機，747 項通過、3 項略過、0 失敗。修正後只重跑 DL17（見下）。
- **課文的說法先試過才寫**（都在替身上，數字見規格 §2.7）：殘差的說法用 12～16 個起點；迷你模型原本的學習率在 16 個起點裡有一個達不到課文的九成五，所以調低，不放寬說法。
- **引擎的 `**`**：「每個頭並排」的計數用了次方運算子，`ml-engine` 的規則不允許，改成乘法。
- **DL15、DL16 的小修**（#267 的審查意見）：DL16 的「softmax 很平」改成「已經飽和」；DL15 的「和亂猜差不了多少」改成檢查能證明的「還不到八成」。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。

### DL-5b（DL15 循環神經網路、DL16 注意力機制，批次 129，2026-12-15）

**正式站**（2026-12-15，`b7514e2a`，Chromium，1280 與 375 px）：DL15、DL16 都回應 200，沒有橫向溢出、主控台訊息或缺檔。每課三個探索器，控制項操作後畫面都會更新，「恢復預設設定」都回到起點。真正的 PyTorch：`dl-python` 在 PR 與合併後的 main 各跑一次，兩次都是 89 項通過（194 秒，AMD EPYC 9V74；246 秒，Intel Xeon Platinum 8573C）。沒有測：練習題作答、真機、Safari、螢幕報讀軟體。

分支 `dl/6-sequence`。完整檢查的版本是 `c2042753`，在隔離副本從頭執行；之後併入 #266 的內容修正與 main `bf7f6bb7`（#262），再重跑受影響的部分。引擎規格見 [DL5B](../curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（含科學環境與 Java） | 363 個檔案：10,949 項通過、98 項略過、1 項失敗（KUB12，見下） |
| 略過的項目 | 其中 88 項需要 PyTorch，本機沒有安裝，由 CI 的 `dl-python` 執行 |
| 課文數字與練習的常見錯誤值 | `tests/dl15-facts`、`dl16-facts` 用引擎重算 |
| 建置、`.next` 與靜態輸出的私有題庫掃描 | 成功；乾淨（靜態輸出 2,945 個檔案，最大的區塊 3.31 MiB） |
| Release preflight | 三個步驟都成功 |
| E2E（Chromium，含 `large-text` 與必跑的各份） | 1,968 項通過、25 項略過、1 項失敗（地圖鍵盤操作，見下） |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN13～GEN15、DL01～DL16、ML24、ML25） | 各 78 項通過（WebKit 不是 Safari） |
| 頁面（靜態輸出） | 1280、375、320 px 沒有水平溢出與主控台訊息，每課三個探索器；降速 6 倍時最慢 24 ms（DL15）與 23 ms（DL16） |
| 併入 #266 的修正與 main `bf7f6bb7` 之後（`b3127f75`） | TypeScript、ESLint、兩份進度報告的 `--check`、建置與 `.next` 的私有題庫掃描都通過；受影響的 59 個測試檔 1,557 項通過；Chromium：`large-text` 的 DL 課 32 項、`ml-lessons` 的 DL 課 90 項，`explorer-hydration`、`phone-controls`、`exercise-hydration`、`navigation`、`lesson-lists`、`text-tables`、`steady-notes` 436 項通過、2 項略過、0 失敗 |
| 初始 JavaScript 對照 main `bf7f6bb7` | 共有的 474 頁大小全部相同；多出的兩頁是 DL15、DL16 |
| DL15 的 9 支 PyTorch 程式，循環單元、沿時間的梯度與注意力和 `torch.nn` 的比對 | 本機只在 NumPy 寫的替身上通過，**不算 PyTorch 的證明**；真正的 PyTorch 由 PR 的 `dl-python` 執行，結果寫在 PR 內文 |

- **KUB12 的失敗**（`tests/devops-capability.test.ts`）：5,543 ms，超過 5 秒的時限，當時這台電腦同時在跑別的測試。在 `b3127f75` 上單獨重跑，整份 232 項通過。測試與時限都沒有改。
- **地圖鍵盤操作的失敗**（`regional-world.spec.ts:332`，桌機）：整個測試用完 30 秒，停在等畫布的位置。在 `b3127f75` 上單獨重複 5 次都通過（手機的 5 次本來就略過）。測試與時限都沒有改。
- **課文的說法先試過才寫**：比較 RNN 與 LSTM 的任務、門檻與例外，都用 12～60 個種子試過（規格 §2.6）。「多練就學會」在 16 個種子裡有 2 個不成立，所以課文寫成「也可能學會」。
- **`dl-python` 分成兩個固定的檔**，在同一個工作裡平行跑；分組前的 78 項都還在（[DL0B](../curriculum/DL0B_PYTORCH_CI.md) §4）。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。

### DL-5a（DL13 卷積神經網路、DL14 經典架構與殘差網路，批次 128，2026-12-15）

**正式站**（2026-12-15，`e7699699`，Chromium，1280 與 375 px）：DL13、DL14 都回應 200，沒有橫向溢出、主控台訊息或缺檔。8 個探索器中 7 個有控制項，操作後畫面會更新，「恢復預設設定」會回到起點；DL14 的 ResNet-18 表沒有控制項。DL13 的說明分得出原圖漏掉的列欄與補上去的 0。沒有測：練習題作答、真機、Safari、螢幕報讀軟體。

分支 `dl/5-vision`，已含 main `e4037289`（#260）。完整檢查的版本是 `d442f762`，在隔離副本從頭執行；之後加了這份紀錄，並併入 main `09428dec`（#263、#264、#265）。引擎規格見 [DL5A](../curriculum/DL5A_CONVOLUTION_ENGINE.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（含科學環境與 Java） | 354 個檔案：10,803 項通過、87 項略過、1 項失敗（CICD13，見下） |
| 略過的項目 | 其中 77 項需要 PyTorch，本機沒有安裝，由 CI 的 `dl-python` 執行 |
| 課文數字 | `tests/dl13-facts`、`dl14-facts` 用引擎重算課文的表與說法 |
| 建置、`.next` 與靜態輸出的私有題庫掃描 | 成功；乾淨（靜態輸出 2,929 個檔案，最大的區塊 3.31 MiB） |
| Release preflight | 三個步驟都成功 |
| E2E（Chromium，含 `large-text` 與必跑的各份） | 1,947 項通過、25 項略過、0 失敗 |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN13～GEN15、DL01～DL14、ML24、ML25） | 各 70 項通過（WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `e4037289` | 共有的 472 頁大小全部相同；多出的兩頁是 DL13、DL14 |
| 頁面（靜態輸出） | 1280、375、320 px 沒有水平溢出與主控台訊息，每課四個探索器；降速 6 倍時最慢 28 ms（DL13）與 22 ms（DL14） |
| 併入 main `09428dec` 之後（`9220bfd7`） | TypeScript、ESLint、兩份進度報告的 `--check`、建置與 `.next` 的私有題庫掃描都通過；受影響的 49 個測試檔 1,279 項通過；Chromium：`large-text` 的 DL 課 28 項、`ml-lessons` 的 DL 課 78 項，`explorer-hydration`、`phone-controls`、`exercise-hydration`、`navigation`、`lesson-lists`、`text-tables`、`steady-notes` 432 項通過、2 項略過、0 失敗；初始 JavaScript 對照 `09428dec`，共有的 472 頁大小全部相同 |
| DL13 的 9 支 PyTorch 程式，卷積、池化、感受野、參數量、殘差梯度和 `torch.nn` 的比對 | 本機只在 NumPy 寫的替身上通過，**不算 PyTorch 的證明**；真正的 PyTorch 由 PR 的 `dl-python` 執行，結果寫在 PR 內文 |

- **審查後的修正**（`1f3316f1` 之後，PR #266 的第二次推送）：
  - DL13「走幾步、補幾圈」寫錯了：6 × 6 補一圈、stride 2 時，沒蓋到的是補上去的 0，不是資料。課文改正，另舉 padding 0 真的漏掉原圖第 6 列與第 6 欄的例子。引擎的 `leftOver` 換成 `missed`，分開回報原圖與補邊；探索器照著說。
  - 兩個常見錯誤的值寫錯：DL13 練習一（翻轉卷積核）的第二格應是 2，DL14 練習一的第一格應是 156。兩課練習一和 DL13 練習二的常見錯誤，現在由測試用引擎重算。
  - 這次修正在本機只跑 TypeScript、ESLint 與受影響的測試檔，沒有重新建置，也沒有重跑 E2E（更正：PR 的 CI 會重新建置，但不跑 E2E）。
- **CICD13 的失敗**（`tests/kube-capability.test.ts`）：5,178 ms，超過 5 秒的時限，當時三個工作同時執行。單獨重跑 1,046 ms，整份 130 項通過。測試與時限都沒有改。
- **殘差示範不是某個種子的特例**：種子 1～200 重算 30 層，沒有捷徑的梯度全部小於 1e-7；有捷徑的 188 組比 5 層時大，最大 103。課文寫明捷徑也可能讓梯度太大。
- **全連接與卷積的比較照實寫**：沒有為了結果調資料。數字歪得比訓練時多，小 CNN 也不及格，課文寫出原因。
- **一次建置卡住**：完整檢查之前，有一次 `next build` 停在編譯超過 10 分鐘，停掉重跑約 80 秒完成，之後的建置都正常。原因不明。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。

### DL-4b（DL11 最佳化器、DL12 正則化，批次 127，2026-12-15）

**正式站**（2026-12-15，`e4037289`，Chromium，1280 與 375 px）：DL11、DL12 都回應 200，沒有橫向溢出、主控台訊息或缺檔。8 個探索器都操作過，畫面會更新。沒有測：真機、Safari、螢幕報讀軟體。

分支 `dl/4b-optimizers`，commit `4c1cc11a`（已含 DL-4a 與 main `b5735f50`）在隔離副本從頭執行。引擎規格見 [DL4A](../curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md)。`901fb9ac` 之後的修改由 PR #260 的最後一次 CI 驗證。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（含科學環境與 Java） | 347 個檔案：10,557 項通過、66 項略過、0 失敗 |
| 課文數字 | `tests/dl11-facts`、`dl12-facts` 用引擎重算課文的表與說法；引擎另和 PyTorch 逐步比對（由 `dl-python` 執行） |
| 建置、`.next` 與靜態輸出的私有題庫掃描 | 成功；乾淨（靜態輸出 2,915 個檔案，最大的區塊 3.31 MiB） |
| Release preflight | 三個步驟都成功 |
| E2E（Chromium，含 `large-text` 與必跑的各份） | 1,916 項通過、25 項略過、11 項失敗（見下） |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN13～GEN15、DL01～DL12、ML24、ML25） | 各 61 項通過、1 項失敗（DL12，同一個原因，見下；WebKit 不是 Safari） |
| 修正後重新建置，重跑失敗的項目 | DL 課的 `ml-lessons`（Chromium 桌機與手機）66 項通過；DL12 在 WebKit 兩種尺寸與 Firefox 各 3 項通過；`regional-world` 的兩項各重複 5 次，15 次通過、5 次略過（`:332` 在手機本來就略過）、0 失敗 |
| 併入 main `60d27a5b`（#258）之後（`c645ce14`） | TypeScript、ESLint、兩份進度報告的 `--check`、建置與 `.next` 的私有題庫掃描都通過；受影響的 19 個測試檔 882 項通過；Chromium：`large-text` 的 DL 課 24 項、`ml-lessons` 的 DL 課 66 項通過，`explorer-hydration`、`exercise-hydration`、`phone-controls`、`navigation`、`lesson-lists` 300 項通過、2 項略過、0 失敗 |
| `python-deep` 在設定 `CI`、但沒有 PyTorch（或直譯器不存在）時 | 57 項全部失敗，沒有略過；通過的 1 項只檢查課文程式的清單不是空的 |
| 初始 JavaScript 對照 DL-4a（`8a5a4485`） | 共有的 470 頁大小全部相同；多出的兩頁是 DL11、DL12 |
| 頁面（靜態輸出） | 1280、375、320 px 沒有水平溢出與主控台訊息，每課四個探索器；降速 6 倍時最慢 26 ms（DL11）與 41 ms（DL12） |
| DL12 的 PyTorch 程式、DL11 與 DL12 引擎和 PyTorch 的比對（最後一版 `1b5920eb`，CI 的 `dl-python`） | 真正的 PyTorch 2.15.0+cpu：DL12 的 9 支程式與 3 項比對全部通過；整個工作 65 項通過、0 略過 |
| `dl-python` 只載入一次 PyTorch 之後的時間 | 整個工作 251 秒變 222 秒，其中 51 秒是新增的隔離測試，見下表 |

**`dl-python` 的前後對照**（都是 GitHub CI 的真正 PyTorch，兩次都全部通過）：

| | #258（`d4b43831`，[工作 152372887238](https://github.com/vince115/logic-island/actions/runs/49495659852/job/152372887238)） | #260（`1b5920eb`，[工作 152406475128](https://github.com/vince115/logic-island/actions/runs/49505483844/job/152406475128)） |
|---|---|---|
| 執行的項目 | 43 項通過、0 略過 | 65 項通過、0 略過 |
| 整個工作 | 251 秒 | 222 秒 |
| 程式步驟 | 181 秒 | 148 秒 |
| 其中新增的 10 項隔離測試 | 沒有 | 51 秒 |
| DL08～DL10 相同的 28 支程式 | 141.3 秒，平均 5.0 秒 | 48.9 秒，平均 1.7 秒 |
| 其中 DL08（9 支）、DL09（9 支）、DL10（10 支） | 39.9、52.7、48.7 秒 | 10.5、23.7、14.7 秒 |
| DL12（9 支） | 沒有 | 17.0 秒，平均 1.9 秒 |
| 全部課文程式的平均 | 5.0 秒（28 支） | 1.8 秒（37 支） |
| 最多用的記憶體 | 1,238 MiB | 1,724 MiB |
| 處理器 | 沒有記錄 | AMD EPYC 9V74 |

兩次的處理器可能不同，所以差距不全是這個改動造成的。中間三版在別的處理器上，相同的 28 支程式是 40.1～53.8 秒。

- **`7081bf54` 有 1 項失敗**：是新加的測試，不是課文程式。它以為沒有設種子的 PyTorch 每次啟動都從同一個亂數起點開始，實際上每次都不同。改成先設種子再比對，`901fb9ac` 全部通過。
- **亂數與狀態的隔離改成直接驗證**（`901fb9ac` 之後）：子程序執行程式之前，`random`、`np.random` 與 PyTorch 都重新取得起點；每一次執行都比對狀態摘要，和父程序或較早的程式相同就失敗。設定則和單獨啟動的程式比對。在替身上故意弄壞五種情況都抓得到：不重新取得起點、漏掉 PyTorch、改用固定種子、父程序自己抽亂數、父程序留下執行緒設定。
- **測試沒有減少**：原有的 43 項逐項都還在，現在共 65 項。原有的容差、每支程式 20 秒與每項測試 30 秒、60 秒的時限都沒有改。
- **DL11 排程一節的說明**：原本沒有寫固定學習率的結果。補上固定 0.5 也停得住（0.0000）、只有暖身反而停不住（5.2092）的原因，`tests/dl11-facts` 用引擎重算。
- **DL12 的 E2E 失敗**：`ml-lessons.spec.ts` 沒有「正規化」探索器的檢視名稱，所以停在那裡，之後的練習沒有測到。補上名稱；頁面沒有改。
- **`regional-world` 3 次**（`:186` 桌機與手機、`:332` 桌機）：都是 30 秒逾時，當時負載很高。單獨重跑沒有再發生，測試與時限都沒有改。
- **既有的測試問題，6 項**：`large-text` 的 FE 課（桌機 FE09、FE11、FE13、FE15；手機 FE09、FE12）「Expected to fail, but passed」。和 DL-4a 的同一個原因，每次出現的課不同；由 CLICK-LOST-B 修正，不算通過。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。

### DL-4a（DL09、DL10 訓練迴圈與 DataLoader，批次 126，2026-12-15）

**正式站**（2026-12-15，`60d27a5b`，Chromium，1280 與 375 px）：兩頁都回應 200，沒有橫向溢出、主控台訊息或缺檔。DL09 的 3 個探索器、7 個檢視都能切換，「開始訓練」按下後會執行並更新畫面。DL10 沒有探索器。沒有測：真機、Safari、螢幕報讀軟體。

分支 `dl/4a-training-loop`。第一次完整檢查的版本是 `26e4cbfe`；之後改了 DL10 的一支程式，並併入 main `f3312071`。最後併入 main `c68b019a`（#257、#259）。

| 檢查 | 結果 |
|---|---|
| Vitest 全部（`26e4cbfe`，含科學環境與 Java） | 342 個檔案：10,422 項通過、52 項略過、1 項失敗（見下） |
| 建置、`.next` 的私有題庫掃描（`26e4cbfe`） | 成功；乾淨 |
| 併入 main `f3312071` 之後（`e0c6d044`） | TypeScript 0 個錯誤；受影響的 12 個測試檔 691 項通過；兩份進度報告的 `--check` 通過 |
| E2E（Chromium，`26e4cbfe`） | 1,895 項通過、25 項略過、10 項失敗（見下） |
| WebKit 桌機與手機尺寸、Firefox 桌機（`26e4cbfe`；GEN03～GEN15、DL01～DL10、ML24、ML25） | 各 90 項通過（本機建置；WebKit 不是 Safari） |
| Release preflight、靜態輸出（`26e4cbfe`） | 三個步驟都成功；2,896 個檔案，最大的區塊 3.31 MiB，私有題庫掃描乾淨 |
| 初始 JavaScript 對照 GEN15（`f73518b8`） | 共有的 467 頁：37 頁相同，430 頁各多 33 位元組。原因是延後載入的清單多一個檔名；沒有新的程式在開頁時載入 |
| 頁面（靜態輸出，`26e4cbfe`） | 1280、375、320 px 沒有水平溢出與主控台訊息；DL09 降速 6 倍時 46 次操作，最慢 37 ms。DL10 沒有探索器 |
| 併入 OPS05 之後的建置、私有題庫掃描（`8a5a4485`） | 成功；乾淨 |
| 同一版本的 E2E（Chromium：`ml-lessons`、`explorer-hydration`、`exercise-hydration`、`phone-controls`、`curriculum`、`navigation`、`regional-world`、`case-analysis`、`text-tables`、`lesson-lists`） | 977 項通過、11 項略過、0 失敗；`large-text` 的 DL 課、GEN15、OPS05 另有 24 項通過 |
| 同一版本的 TypeScript、ESLint、Vitest 全部（含科學環境與 Java） | 0 個錯誤；12 個原有的警告；342 個檔案：10,442 項通過、52 項略過、0 失敗。略過的大多是 PyTorch 程式，由 CI 的 `dl-python` 執行 |
| 之後的兩處小修（DL09 的文字、DL10 `import` 的位置） | 兩課的課文數字測試與程式在替身上通過；真正的 PyTorch 待下一次 CI |
| 併入 main `c68b019a` 之後（`cee4b48a`） | TypeScript 0 個錯誤、ESLint 12 個原有的警告；受影響的 11 個測試檔 781 項通過；兩份進度報告的 `--check` 通過；建置成功，`.next` 的私有題庫掃描乾淨 |
| 同一版本的 E2E（桌機與手機 Chromium） | 新版 `large-text` 的 DL01～DL10、GEN15、OPS05 與 FE09～FE15：38 項通過，其中 12 項是預期失敗的 FE 課，它們仍然過寬；DL09、DL10 的 `ml-lessons` 6 項通過；`explorer-hydration`、`exercise-hydration`、`phone-controls`、`navigation`、`lesson-lists` 296 項通過、2 項略過、0 失敗 |
| 課文的 PyTorch 程式（`1b3511e5`，CI 的 `dl-python`，[工作 152308989174](https://github.com/vince115/logic-island/actions/runs/49476417995/job/152308989174)） | 真正的 PyTorch 2.15.0+cpu 執行 43 項，全部通過、沒有略過：DL08 的 9 支、DL09 的 9 支、DL10 的 10 支課文程式，輸出都和頁面逐字相同 |
| `dl-python` 的時間與資源 | 整個工作 267 秒（DL08 合併時是 131 秒，多 136 秒），其中課文程式的步驟 195 秒。最多用 1,377 MiB 記憶體，環境 1,020 MiB |

- **找到並修正**：DL10 切分的程式用自己的 `torch.Generator` 設種子，`tests/python-environment.test.tsx` 卻要求用 `torch.manual_seed` 才能呼叫 `torch.randperm`。改成用同一個 `random_split` 抽出要留下的箭頭；檢查沒有放寬。
- **印出的數字怎麼核對**：每支程式的輸出和頁面逐字比對，再跑自己的檢查；第二次換雜湊種子，並讓 PyTorch、MKL、oneDNN 與 OpenBLAS 改用較舊的指令集，輸出要和第一次相同。兩次都在同一台 GitHub 的 x86_64 虛擬機，沒有在 ARM 的 PyTorch 上跑過；紀錄沒有處理器的型號。
- **「第 142 輪最好」的餘裕**：驗證損失 0.275099，第二名是第 134 輪，高 6.7e-4。在本機替身上換指令集或整個改用 float64，最低損失只差約 1e-7，最好的都是第 142 輪；真正的 PyTorch 也印出第 142 輪。
- **時間花在哪裡**：這三課的程式一共啟動 Python 97 次，共 151 秒；最短的一次約 1.35 秒，幾乎都在載入 PyTorch。離 5 分鐘的拆分線只剩 33 秒，所以下一批（DL11、DL12）要先減少重複載入。
- **`regional-world.spec.ts:105`（手機）**：等網址更新超過 5 秒，當時同一台 Mac 很忙。之後單獨重跑，桌機與手機各 5 次全部通過；測試和時限都沒有改。
- **既有的測試問題，9 項**：`large-text` 的 FE 課（桌機 FE10、FE13、FE15；手機 FE09～FE13、FE15）出現「Expected to fail, but passed」。UX 線已找到原因：減少動態效果時仍有 0.01 ms 的轉場，測試有時在文字放大之前就量寬度，也沒有等網頁預覽跑完。和這一批無關，修正在 CLICK-LOST-B 的 PR；這裡不改測試，也不算通過。合併後要用新版測試再跑 DL09、DL10。 #259 合併後，同樣的課用新版測試不再誤報。

### GEN-6（GEN15 音樂與音訊生成，批次 125，2026-12-15）

分支 `gen/6-music-audio`，commit `ed97996a`（已含 main `49000061`）在隔離副本從頭執行；之後併入 main `aea81946`（#250），結果見表後。引擎規格見 [GEN2 §9](../curriculum/GEN2_GENERATIVE_ENGINES.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（單獨跑，含科學環境） | 336 個檔案：10,285 項通過、31 項略過、0 失敗。略過的是 PyTorch 程式，由 CI 的 `dl-python` 執行 |
| 引擎（ENG-GEN6，`tests/ml-sequence.test.ts`） | 每一步的機率加起來是 1；次數可以用手數出來；同一個種子每次相同 |
| 課文數字 | `tests/gen15-facts.test.ts` 用引擎重算課文的表 |
| 播放（`tests/melody-play-dom.test.tsx`） | 按了才出聲，一個音一個聲音，唱完自己停；換一段旋律時，正在播的會停 |
| 建置（分區世界旗標開） | 成功；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），三步都成功 |
| E2E（桌機與手機 Chromium，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`、`text-tables`、`lesson-lists`） | 1,033 項通過、25 項略過、0 失敗 |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN03～GEN15、DL01～DL08、ML24、ML25） | 各 86 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `49000061` | 共有的 466 頁大小全部相同；多出的一頁是 GEN15 |
| 頁面（靜態輸出） | 1280、375、320 px 沒有水平溢出與主控台訊息，三個探索器；降速 6 倍時 38 次操作，最慢是「播放這段」135 ms（第一次建立聲音），其他最慢 24 ms |

上表在合併 main `aea81946`（#250、#251）之前跑。合併之後（`b07053e9`）再跑：

| 項目 | 結果 |
|---|---|
| TypeScript、建置、`.next` 的私有題庫掃描 | 0 個錯誤；成功；乾淨 |
| 受影響的 Vitest（26 個檔案） | 757 項通過、1 項失敗：`curriculum.test.ts` 的 CICD13 花了 5,117 ms，超過 5 秒上限，當時同一台 Mac 正在建置。單獨重跑 CICD13 通過；時限沒有改 |
| E2E（Chromium：`large-text` 的 ML、DL、GEN 課，`case-analysis`、`model-diagram`、`navigation`、`curriculum`、`lesson-lists`、`text-tables`） | 685 項通過、3 項略過、0 失敗 |

main 又前進到 `37c0cd72`（#254，只有 OPS 的引擎和測試，和 GEN15 沒有共用的檔案），再合併一次（`88bb17ba`）並重跑：

| 項目 | 結果 |
|---|---|
| TypeScript、ESLint、建置、`.next` 的私有題庫掃描 | 0 個錯誤；12 個原有的警告；成功；乾淨 |
| Vitest 全部 | 340 個檔案：9,935 項通過、481 項略過、0 失敗。略過的比上次多 450 項，因為這次漏了把 Java 放進 `PATH`。把用到 Java 的 4 個檔案加上 Java 重跑：1,966 項全部通過，沒有略過 |
| E2E（Chromium：GEN14、GEN15 的探索器、練習與手機寬度） | 18 項通過 |

main 再前進到 `f3312071`（#255，OPS05）。OPS05 先用了批次編號 124，所以 GEN15 改成 125。合併後：TypeScript 0 個錯誤、ESLint 只有 12 個原有的警告；受影響的 13 個測試檔 720 項全部通過；兩份進度報告重新產生，`--check` 通過。這一次沒有在本機重跑建置、E2E 與 Vitest 全部，由 PR 的 CI 執行。

**正式站（2026-12-15，版本 `b5735f50`，Chromium 1280 與 375 px）**：回 200；三個探索器的 4 個檢視都能切換，沒有水平溢出、主控台訊息或缺檔。兩個「播放這段」按下前沒有建立聲音；按下後有 3 個音、波形最大值 0.198（設定的音量是 0.2），約 1.5 秒後自己停止並關閉，也能按「停止」中斷。

- 沒有測：人耳聽到的聲音、真機、Safari、螢幕閱讀器。

### GEN-5（GEN13 影片生成、GEN14 語音合成與 TTS，批次 120，2026-12-15）

分支 `gen/5-video-speech-audio`，commit `b4398379` 在隔離副本從頭執行；之後只改 E2E 的一個檢視名稱表、`docs/`，以及併入 main（結果見表後）。引擎規格見 [GEN2 §8](../curriculum/GEN2_GENERATIVE_ENGINES.md)。GEN15 另開批次 120b。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（單獨跑） | 330 個檔案：10,195 項通過、10 項略過、0 失敗 |
| 引擎（ENG-GEN5） | 沒有先驗時與先驗 0 相同；密度加起來是 1；給定第一格的條件機率逐項相符；60 個種子裡遮罩法至少跳格一次 |
| 課文數字 | `tests/gen13-facts`、`gen14-facts` 用引擎重算課文的每張表；課文的說法在種子 1、100、200、300、400 都要成立 |
| 建置（分區世界旗標開） | 成功；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），三步都成功 |
| E2E（桌機與手機 Chromium，15 份，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`、`text-tables`、`lesson-lists`） | 1,017 項通過、25 項略過、2 項失敗（GEN13 檢視切換，見下）；修正後 GEN13、GEN14 的 `ml-lessons`、`explorer-hydration`、`phone-controls` 12 項通過 |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN03～GEN14、DL01～DL07、ML24、ML25） | 各 78 項通過、1 項失敗（同一個原因）；修正後 GEN13、GEN14 各 6 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `c45f06f6` | 共有的 459 頁：37 頁相同，422 頁各少 33 位元組（批次 119 的規則變更）；多出的六頁是 GEN09～GEN14 |
| 頁面（靜態輸出） | 1280、375、320 px 沒有水平溢出與主控台訊息，每課三個探索器；降速 6 倍時，點擊後最慢 97 ms（GEN13 比較做法換種子），GEN14 最慢 21 ms |

- **過程中發現並修正**：
  - E2E 的檢視名稱表沒有影片探索器，名稱變成空的，一次對到兩個按鈕（`7ee3b165` 補上）。
  - 全部 Vitest 抓到路由快照少了兩課、能力測試比對舊的規則訊息（`b4398379`）。
  - GEN13 課文原本說給定第一格一定有幫助；種子 100 由 24 段變成 22 段，已改寫，測試改檢查範圍。
- **併入 main `97e6c246`（#246、#247 之後）之後（`acff7c8b`）**：TypeScript 0 個錯誤；ESLint 0 個錯誤、13 個警告（都在既有檔案）；受影響的 13 個測試檔 593 項通過；建置成功；E2E 11 份（`ml-lessons`、`explorer-hydration`、`part-failure`、`phone-controls`、`lesson-lists`、`curriculum`、`navigation`、`model-diagram`、`text-tables`、`case-analysis`、`regional-world`）1,063 項通過、11 項略過；初始 JavaScript 對照 main `97e6c246`：共有的 463 頁大小都相同，多出的兩頁是 GEN13、GEN14。
- **審查後（2026-12-15）**：GEN13 的測驗有 5 題答案在同一個位置，調整選項順序讓答案分散，GEN14 也調了兩題；題目、選項與解釋的文字沒有改。併入 main `2699c581`（只多了治理文件）。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。

### GEN-4（GEN09 文字生成圖像：潛在擴散、GEN10 條件生成與 Classifier-Free Guidance、GEN11 ControlNet 與結構控制、GEN12 圖像編輯與修補，批次 119，2026-12-15）

分支 `gen/4-conditioning-editing`，commit `dd093caa`（已併入 main `c45f06f6`）在隔離副本從頭執行，426 堂。之後只改 `docs/`，以及併入更新的 main（結果見表後）。引擎規格見 [GEN2 §7](../curriculum/GEN2_GENERATIVE_ENGINES.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告（GEN09 一個沒用到的 import 已拿掉） |
| Vitest 全部（單獨跑） | 326 個檔案：10,115 項通過、10 項略過、0 失敗 |
| 引擎 | 注意力每一塊加起來是 1；條件的權重是 0 時與沒有這個條件相同；強度 1 時不看原圖；遮罩外的燈在每一步都保留 |
| 課文數字 | `tests/gen09-facts`～`gen12-facts` 用引擎重算課文的每張表；課文的說法在種子 1、100、200、300、400 都要成立 |
| 建置（分區世界旗標開） | 成功；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），三步都成功 |
| E2E（桌機與手機 Chromium，15 份，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`、`text-tables`、`lesson-lists`） | 1,007 項通過、25 項略過 |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN03～GEN12、DL01～DL07、ML24、ML25） | 各 73 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `c45f06f6` | 共有的 459 頁：37 頁相同，422 頁各少 33 位元組（拿掉一條課程格式規則）；多出的四頁是 GEN09～GEN12 |
| 頁面（靜態輸出） | 1280、375（深色）、320 px 沒有水平溢出與主控台訊息，每個檢視都截圖；降速 6 倍時，點擊後最慢 104 ms（GEN12 換原圖，另一次量是 87 ms），其餘三課最慢 34 ms |

- **過程中發現並修正**：
  - GEN11 矛盾條件表的第一列原稿寫成 59／1／0，引擎算出 60／0／0；`gen11-facts` 抓到，已改正。
  - 模擬類課程至少要三個探索器；GEN09、GEN10、GEN12 各加了第三個（顏色配錯、負面提示、往外擴）。
  - GEN12 一題觀念測驗的解析沒有說明理由，格式檢查擋下，已改寫。
- **與藍圖不同**：GEN09 藍圖要比較預先生成的結果。本站不連任何生圖服務，課文不放生成的圖，改教用同一組種子公平比較兩份提示；畫面與課文都寫明是示意模型。
- **事實核對**：ControlNet、IP-Adapter、CFG、潛在擴散、img2img 的強度與步數、修補遮罩的說法，對照論文摘要與官方文件。
- **併入 main `58ae3498`（#244 改了探索器的載入）之後（`414957e8`）**：TypeScript、ESLint 0 個錯誤；受影響的 12 個測試檔 561 項通過；建置成功；E2E 7 份（`ml-lessons`、`explorer-hydration`、`part-failure`、`phone-controls`、`lesson-lists`、`curriculum`、`navigation`）669 項通過、3 項略過；初始 JavaScript 對照 main `58ae3498` 與上表相同（422 頁各少 33 位元組）。之後再併入 main `320df6b5`，只多了 #245 的 DL06 與文件。
- 沒有測：真機、Safari、螢幕閱讀器、正式站（合併後再測）。

### GEN-3（GEN06 流模型與 Flow Matching、GEN07 擴散取樣器與排程、GEN08 CLIP 與圖文對齊，批次 118，2026-12-15）

分支 `gen/3-flow-samplers-clip`，commit `5602e79c`（已併入 main `959b3477`，批次 121 與 #236 之後）在隔離副本從頭執行，420 堂。之後只改 `docs/`。引擎規格見 [GEN2 §6](../curriculum/GEN2_GENERATIVE_ENGINES.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部（單獨跑） | 316 個檔案：9,849 項通過、10 項略過、0 失敗 |
| 引擎 | 密度的總面積是 1、兩點之間的機率不變，斜率和差分比對；起點種子 1、100、200、300、400 都成立的說法才寫進課文 |
| 課文數字 | `tests/gen06-facts`～`gen08-facts` 用引擎重算課文的表格；GEN08 的 3 個 NumPy 範例與 2 題解答在鎖定版本的環境執行，並檢查換處理器時印出的數字不變 |
| 建置（分區世界旗標開） | 成功；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），三步都成功 |
| E2E（桌機與手機 Chromium，14 份，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`、`text-tables`） | 825 項通過、25 項略過 |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN03～GEN07、DL01～DL07、ML24、ML25） | 各 57 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `959b3477` | 共有的 454 頁：37 頁相同，417 頁各多 253 位元組（未壓縮，共 2.82 MB），來自課程格式檢查多出的兩條規則；多出的三頁是 GEN06～GEN08 |
| 頁面（靜態輸出） | 1280、375（深色）、320 px 沒有水平溢出與主控台訊息，每個檢視都截圖；降速 6 倍時，點擊後最慢 68 ms |

- **第一輪（`b3b20266`）有 5 項失敗，都已處理**：
  - GEN08 兩題練習會印出剛好是 0 的數字，要在 `python-zeros.ts` 說明正負號為什麼不會變；Python 課程的名單少列 GEN08。
  - `python-science` 的「打亂 price／ticket」兩項用了 6.2 與 5.0 秒，超過 5 秒上限。這是 ML24 的既有測試，沒有內容不符，也沒有放寬上限；當時另有其他工作在跑。重跑那個檔案，以及之後兩輪完整測試，都通過。
- **過程中發現並修正**：
  - GEN06「要走幾步」在降速 6 倍時要 770 ms。取樣改成直接的迴圈、排程只算一次，表格先出現再逐格填入，點擊反應降到約 40 ms。GEN07 換排程 204 → 68 ms。新舊程式算出的位置逐位元相同，只有小於最大份量 e^−60 的份量現在直接當成 0。
  - 嵌入空間的散布圖在邊緣的長標籤會互相蓋住，多了四個可以放的位置。
- **AIF06 的雜湊種子檢查**：同一個程式的兩個種子改成同時執行，兩份輸出仍然互相比對；任一次失敗、逾時或無法啟動都會讓測試失敗（有專門的測試）。本機 1,670 → 900 ms；CI 2,245～3,382 ms（之前三次 main）→ 1,279 ms（#238）。
- **正式站（2026-12-14 21:44:55 UTC，main `6383a4a0`，部署結束後 2 分鐘）**：GEN06～GEN08 在桌機 Chromium、手機尺寸的 Chromium 與 WebKit 共 9 項通過：鍵盤切換每個檢視、每個選單換到最後一項、答一題、沒有主控台訊息、不搶焦點、320 與 375 px 沒有水平溢出；583 個請求沒有失敗。
- 沒有測：真機、Safari、螢幕閱讀器、GEN08 在 Firefox、其餘的 E2E。

### GEN-2（GEN03 自編碼器與 VAE、GEN04 GAN、GEN05 擴散模型，批次 117，2026-12-15）

分支 `gen/2-latent-gan-diffusion`（疊在 `dl/2-graph-training` `5c0107b6` 上），commit `407d29d8` 在隔離副本執行，416 堂。之後只改 `docs/`。引擎規格見 [GEN2](../curriculum/GEN2_GENERATIVE_ENGINES.md)。併入 main `ea8b0d24`（批次 116、#230 的課文表格、#232 與 #233 的部署修正）之後，在 `e9499922` 重跑全部關卡，結果見表後。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部 | 310 個檔案：9,110 項通過、10 項略過（單獨重跑的結果，見下） |
| 引擎 | 每個權重的斜率和差分比對（含穿過判別器的生成器）；KL 和數值積分比對；雜訊的猜測符合 Tweedie 公式；DDPM 一步符合後驗公式 |
| 課文數字 | `tests/gen03-facts`～`gen05-facts` 用引擎重算；課文對 VAE 的說法，五個種子都要成立 |
| 建置（分區世界旗標開） | 成功；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），三步都成功 |
| E2E（桌機與手機 Chromium，13 份，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`） | 745 項通過、25 項略過 |
| WebKit 桌機與手機尺寸、Firefox 桌機（GEN03～GEN05、DL01～DL07、ML24、ML25） | 各 49 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `57e098fd` | 共有的 446 頁：25 頁相同，409 頁各多 33 位元組，12 頁各多 55 位元組（含 DL-2）；多出的七頁是 DL04～DL07、GEN03～GEN05 |
| 頁面（靜態輸出） | 1280、375（深色）、320 px 沒有水平溢出與主控台訊息，每個檢視訓練後都截圖；降速 6 倍時最慢 147 ms（「要走幾步」一次算 14 組取樣），開始訓練最慢 34 ms |

- **併入 main 之後（`e9499922`，416 堂）**：Vitest 311 個檔案、9,123 項通過、10 項略過（單獨重跑；與其他關卡同時跑的那一輪有 31 項，全部是逾時，負載約 17）。E2E 加上 `text-tables` 共 14 份，807 項通過、25 項略過。WebKit 桌機與手機尺寸、Firefox 各 49 項通過。建置、release preflight、靜態輸出與兩次私有題庫掃描都通過。初始 JavaScript 對照 main `ea8b0d24`：共有的 450 頁裡 37 頁相同、413 頁各多 33 位元組。
- **CI 第一輪失敗與修正（run 49353262434，`7b35c856`）**：`programs` 工作的 `python-capability`「requires Python only…」用了 5,094 ms 逾時，同一輪另有 `kube`、`docker`、`llm`、`devops`-capability 與 `curriculum` 共五項在 4.5～4.8 秒。每個測試檔第一次驗證整份課程時，會在同一個測試裡做完所有 ML 類習題的訓練（本機約 2.3 秒 CPU；GEN03 的 `latent-end` 約 0.33 秒、GEN04 的 `duel-end` 約 0.21 秒）。改為 `schema.ts` 依內容物件記住 `mlContentProblems` 的結果，17 個測試檔先逐課檢查。依賴 lesson 欄位的檢查不在快取裡；`ml-capability` 新增三項測試，換了 lesson 或 content 一定重新檢查。種子、容許值、5 秒上限都沒有改。
  - 本機低負載、各跑兩次取較慢的一次：這類測試在 main 約 1.4 秒、修正前 1.7～2.3 秒、修正後 0.2～0.6 秒。DL07 八個種子 2.1 → 0.7 → 每項最多 0.45 秒。
  - 暫時改成每次用到快取都重算比對，26 個檔案 2,478 項沒有一次不同。把快取改成只認課號，新的測試會失敗。
  - 修正後完整 Vitest 單獨跑一輪（`de2c922b`）：311 個檔案、9,731 項通過、10 項略過、0 失敗；之後只加 `ml-capability` 的三項測試與文件。
- **Vitest 第一輪有 7 項逾時**：LLM、模型、網路、伺服器、終端機的既有測試，超過 5 秒上限，沒有內容不符；當時機器負載約 23。沒有放寬上限，單獨重跑整套全部通過。
- **過程中發現並修正**：
  - 固定學習率時，自編碼器最後停在哪裡全靠運氣（重建誤差一直跳）；學習率改成慢慢縮小到 0。
  - 原稿說 VAE 的插值比一般自編碼器好，五個種子裡不成立；課文改成照實寫，附上 153 條路線的平均。
  - 訓練的斜率改成直接累加，自編碼器快了約七倍，訓練結果逐位元相同；單次反向傳播裡的 `−0` 會變成 `0`。
  - 練習三只需要訓練一次，課綱驗證因此變快。
- **正式站（2026-12-15，main `06d35c77`）**：GEN03～GEN05 在桌機 Chromium、手機尺寸的 Chromium 與 WebKit 共 9 項通過：鍵盤切換每個檢視、訓練跑完、沒有主控台訊息、不搶焦點、320 與 375 px 沒有水平溢出。
- 沒有測：真機、Safari、螢幕閱讀器、其餘的 E2E。

### DL-2（DL04 計算圖與連鎖律、DL05 反向傳播、DL06 從零實作 MLP、DL07 權重初始化，批次 116，2026-12-14）

分支 `dl/2-graph-training`，commit `f68b293d`（已併入 main `57e098fd`，批次 114 之後）在隔離副本執行，413 堂。之後併入 main `b84ab9f1`，只有 CI 設定與文件不同。引擎規格見 [DL2A](../curriculum/DL2A_GRAPH_TRAINING_ENGINE.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部 | 305 個檔案：9,022 項通過、10 項略過，沒有逾時 |
| 對照 NumPy | 每一種激活函數、兩種損失的反向傳播；整批訓練，裁剪與不裁剪 |
| DL06 的程式 | 4 個範例與 3 題練習用鎖定版本的 NumPy 實際執行；寫錯的反向傳播（漏乘斜率、忘了取平均）都會被抓到 |
| 課文數字 | `tests/dl04-facts`～`dl07-facts` 用引擎重算 |
| 建置（分區世界旗標開） | 成功；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），18 項都是 pass |
| E2E（桌機與手機 Chromium，13 份，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`） | 721 項通過、25 項略過 |
| WebKit 桌機與手機尺寸、Firefox 桌機（DL01～DL07、ML24、ML25） | 各 37 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `57e098fd` | 共有的 446 頁：434 頁大小不變，12 頁各多 55 位元組；多出的四頁是 DL04～DL07 |
| 頁面（靜態輸出） | 1280、375（深色）、320 px 沒有水平溢出與主控台訊息，每個檢視訓練前後都看過圖（在同步前的 `98a1971f` 看的，之後只改了一個表格說明與兩句課文）；降速 6 倍時最慢 39 ms，訓練期間沒有超過 50 ms 的工作 |

- **一次沒有跑到的檢查**：第一輪的 E2E 因為隔離副本少了設定檔，一項都沒有執行就結束；補回設定檔、重新建置後單獨執行，結果如上。
- **過程中發現並修正**：
  - DL06 沒有講到五個核心概念中的三個，由發布檢查擋下；已補。
  - DL07 有兩句把 sigmoid 的斜率說得太絕對（最大剛好是 0.25）；已改寫。「不裁剪時 ReLU 會全部關掉」用引擎驗證，並加上測試。
- **正式站（2026-12-15，`ea8b0d24`）**：DL04～DL07 在 Chromium 桌機與手機、WebKit 手機尺寸 12 項全部通過；沒有主控台訊息與失敗的請求，320、375 px 沒有水平溢出；DL05、DL07 的課文表格在 375 px 看過圖。
- 沒有測：真機、螢幕閱讀器、其餘的 E2E。

### DL-1（DL01 神經網路基礎、DL02 激活函數與損失函數、DL03 梯度下降，批次 115，2026-12-14）

分支 `dl/1-network-descent`，commit `ca22e641`（已併入 main `0d3e65e2`，批次 113 之後）在隔離副本執行，406 堂。之後只改 `docs/`。GitHub CI 在同一個 commit 全部通過（`ml-python` 3 分 47 秒）。內容見 [DEEP_LEARNING_ISLAND](../curriculum/DEEP_LEARNING_ISLAND.md)。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部 | 297 個檔案：8,904 項通過、10 項略過，沒有逾時 |
| 對照 NumPy、SciPy | 激活函數與斜率、softmax 與交叉熵（含很大的分數）、前向傳播、曲面下降與整批下降，相對誤差 10⁻¹² 以內 |
| 課文數字 | `tests/dl01-facts`～`dl03-facts` 用引擎重算 |
| 建置（分區世界旗標開） | 成功，443 頁；`.next` 與靜態輸出的私有題庫掃描都乾淨 |
| Release preflight | 照 `trials-ci.yml` 的三個步驟與旗標執行（不含私有題庫），18 項都是 pass |
| E2E（桌機與手機 Chromium，13 份，含 `navigation`、`curriculum`、`case-analysis`、`regional-world`） | 683 項通過、25 項略過 |
| WebKit 桌機與手機尺寸、Firefox 桌機（DL01～DL03、ML24、ML25） | 各 21 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `0d3e65e2` | 共有的 440 頁：403 個課程頁各多 55 位元組，其餘 37 頁不變；多出的三頁是 DL01～DL03 |
| 反引號 | `tests/load-gates.test.tsx` 畫出 406 課，程式碼以外都沒有反引號 |
| 頁面（靜態輸出） | 1280、375（深色）、320 px 沒有水平溢出與主控台訊息；降速 6 倍時最慢 25 ms；每個檢視都看過圖（在同步前的 `37cae724` 看的，這三課之後沒有改） |

- **反引號修正**（同一個 PR、獨立 commit）：ML01～ML25 的正式站驗收發現，共用的課程頁把幾處行內程式碼的反引號直接印出來（表格標題、提示框標題、範例標題與說明、練習限制、測資與範例的備註、錯誤輸入的說明、A01 的複雜度範例）。18 座島、109 課。新的檢查第一次執行就抓到漏改的 A01。
- **過程中發現並修正**：
  - 網路圖的正權重畫成虛線，因為 CSS 類別和舊的同名；改名並加測試。
  - 曲面圖的說明「顏色愈深，損失愈高」在深色模式下是反的；改寫。
  - 洩漏掃描抓到 DL01 一句話和一題未發布題目重疊 25 個字，幾乎全是術語與它的英文；已改寫。含原句的舊分支沒有推送。
  - `site-nav` 用 DL01 當「規劃中」的例子，改用 AG01。
- **一次失敗、重跑通過**：前一輪（`036e94b3`）手機尺寸的 `/world/cs?stress=glb` 超過 30 秒（KNOWN_ISSUES 已登記的既有問題，這批沒有改地圖）；之後兩輪都通過，沒有調高時限。
- 沒有測：真機、螢幕閱讀器、其餘的 E2E、正式網站（尚未發布）。

### ML-7b、ML-7c（ML24 模型可解釋性、ML25 綜合專題，批次 112，2026-12-12）

分支 `ml/19-capstone`（接在批次 111 的 `9cd943fe` 之後），commit `a8312599` 在隔離副本執行，400 堂。之後只改 `docs/`。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部 | 276 個檔案：8,237 項通過、10 項略過，沒有逾時（打散特徵拆項之前；之後只重跑 `python-science`） |
| 對照 scikit-learn（ML24） | 係數、`feature_importances_`、部分依賴（平均與每一列）相同；排列重要性的亂數不同，比較 100 次的平均，在抽樣誤差內。Shapley 值用 120 種順序的平均另外重算一次（環境裡沒有 `shap`） |
| 課文數字 | `tests/ml24-facts.test.ts`、`tests/ml25-facts.test.ts` 用引擎重算 |
| Python（ML25） | 3 個範例與 2 題程式練習實際執行；ML24 沒有 Python |
| 故意改壞 | ML24 的引擎與探索器 26 處、ML25 的範例 20 處與參考解答 19 處，全部抓到 |
| 建置（分區世界旗標開） | 成功，437 頁；建置輸出的私有題庫掃描乾淨；400 個課程頁的課文沒有星號 |
| E2E（桌機與手機 Chromium，同 ML-6a 的 8 份） | 373 項通過、1 項略過 |
| Firefox 桌機、WebKit 桌機與手機尺寸 | ML20～ML25 的項目各 25 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `2ac1bc60` | 共有的 433 頁大小都沒有改變；多出的四頁是 ML22～ML25 |
| 頁面 | 1280、375、320 px 沒有水平溢出與主控台訊息；降速 6 倍時最慢 68 ms；關掉 JavaScript 時圖表看得到，控制項停用 |

- **同步 main 之後重跑**（2026-12-14，`611078ca`：含 #215、#216、#218；之後只改 `docs/`，與 main `a9793847` 合併時內容不變）：TypeScript 0、ESLint 12 個原有的警告；Vitest 278 個檔案 8,259 項通過、10 項略過；建置 437 頁；E2E 373 項通過、1 項略過；Firefox 桌機、WebKit 桌機與手機尺寸各 25 項通過；與 main `98f9041c` 共有的 433 頁初始 JavaScript 沒有改變。照 `deploy.yml` 的正式站靜態輸出（只建置，沒有部署）通過 `site:finish`：2,685 個檔案、421 個可索引的頁面，`out/` 的私有題庫掃描乾淨。
- **合併前最後一次同步**（2026-12-14，`cae743ed`：main `afc47a72`，含 #214、#217、#219、#221；之後只改 `docs/`）：TypeScript 0、ESLint 12 個原有的警告；Vitest 282 個檔案 8,723 項通過、10 項略過；建置 437 頁；E2E 373 項通過、1 項略過；Firefox 桌機、WebKit 桌機與手機尺寸各 25 項通過；與 main 共有的 435 頁初始 JavaScript 沒有改變；正式站靜態輸出（只建置）通過。對照 scikit-learn 的打散特徵 5 項在 CI 各 1.76～1.81 秒（run 49238264865）。
- **第一輪的 3 項失敗**（`52c79f31`）：`world` 與 `region-overview` 還寫著機器學習島「撰寫中」，25 堂寫完後狀態是「已完成」，已更新；ML24 對照 scikit-learn 的一項跑了 5.4 秒，拆成兩項，各用一個 Python 行程，沒有調高上限。之後「打散特徵」那一項再依協調 Session 的決定拆成每個特徵一項（共 5 項），維持預設的 5 秒：scikit-learn 對每個特徵用同一個種子，所以每個特徵 100 次的分數和一次全部打散完全相同（直接比對過）；另外多核對沒有打散時的 AUC。本機每項 0.8 秒；故意改壞引擎 3 處，這幾項抓到 2 處；第三處（只用前 12 列的值打散）的平均落在抽樣誤差內，原本合併的寫法也抓不到，由 `ml-explain`、`ml24-facts` 的 4 項擋下。CI 的實際時間在 PR 上補。
- **ML25 第二題程式練習補了一筆測資**：原本「用平均補空白」和「某一類剛好 4 列也拒絕」兩種錯誤解答會通過。另外改正一句說明：該筆測資只有 x2 有空白。
- 沒有對正式網站或 Preview 做任何測試（ML24、ML25 尚未發布）。沒有測：真機、螢幕閱讀器、其餘的 E2E。

### 批次 111 的正式站驗收（ML22、ML23，2026-12-14）

`https://logic-island.vince115.workers.dev`，`version.json` 為 `a9793847`。只開 ML20～ML23 與 `/islands`，沒有全站掃描。

- `e2e/ml-lessons.spec.ts` 的 ML20～ML23（桌機與手機 Chromium）24 項通過：探索器每個檢視、練習的對錯判斷、Python 標示、320／375／390 px 不水平捲動、程式載入前的樣式。
- 1280 與 375 px：回應 200、canonical 正確、沒有主控台訊息、課文沒有星號；上一堂／下一堂的連結正確；sitemap 419 頁。
- 沒有測：真機、Firefox、WebKit、螢幕閱讀器。

### FIX-ML-PROSE（課文星號與 DB08 逾時，隨批次 111 的 PR #215，2026-12-12）

- **問題**：ML20～ML23 的課文用 `**粗體**` 寫重點，但頁面只支援反引號的行內程式碼，學習者會看到星號。ML20（6 處）、ML21（9 處）已經發布；ML22（13 處）、ML23（24 處）還沒有。原有的測試都沒有發現，是看截圖才看到的。
- **修正**：52 處的星號拿掉，改過的句子逐句讀過。ML20、ML21 的版本改成 `1.0.1`。
- **規則**：`src/content/curriculum/prose.ts`，由 `validateContent` 呼叫，檢查一堂課所有顯示的文字（課名、摘要、目標、概念、課文、表格、範例說明、提示、測資說明、題目、選項、解說、探索器、資料集）。擋下粗體、底線粗體與 Markdown 連結；程式碼、輸出、檔案、指令、次方、`**kwargs`、萬用字元與 `__init__` 這類名稱不受影響。載入模組時不做計算。
- **證明**：舊的 ML20～ML23（`216da86b`）各被擋下 6、9、13、24 處，正好是全部；`tests/lesson-prose.test.ts` 28 項，含正反例與 12 個放文字的位置。全部課程掃描過，沒有誤用的標題、底線粗體或連結。
- **DB08 逾時**：`216da86b` 在 CI 的 `unit` 失敗，`curriculum.test.ts` 的 DB08 跑了 5.03 秒，上限 5 秒（同一項在近 13 次 CI 是 2.5～4.0 秒）。原因是它複製整套課程三次，每次都把已經驗證過的課重新驗證，課越多越慢。改成只複製要改的課，其餘沿用原物件，`schema.ts` 原有的快取就有效。檢查的內容沒有變，也沒有調高上限。同一台忙碌的電腦上，這一項從 4.3 秒降到 1.4 秒以下。改到沒有指定的課、或動到原本的課程，測試會失敗（兩者都試過）。

| 檢查（`5f458c4f`，398 堂） | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；12 個原有的警告 |
| Vitest 全部 | 272 個檔案：8,179 項通過、10 項略過，沒有逾時 |
| 建置 | 成功，435 頁；建置輸出的私有題庫掃描乾淨；398 個課程頁的 HTML 掃描過，課文沒有星號 |
| E2E（桌機與手機 Chromium） | 357 項通過、1 項略過 |
| Firefox 桌機、WebKit 桌機與手機尺寸 | ML20～ML23 的項目各 17 項通過（本機建置） |
| 初始 JavaScript 對照 main `2ac1bc60` | 共有的 433 頁大小都沒有改變 |

DB08 的修正在這之後，只改 `tests/curriculum.test.ts`：重跑 TypeScript、ESLint 與那個檔案（92 項通過），沒有重跑其他項目。Production 停用中，沒有對正式網站或 Preview 做任何測試。

### ML-7a（ML23 Pipeline 與模型組合，批次 111，2026-12-12）

分支 `ml/17-pipelines`（含 ML-6d 的 ML22），併入 main `2ac1bc60`（#212，396 堂）後的 commit `ee3e6465` 在隔離副本執行，398 堂。之後併入的 main `1ecb2b2d`（#213）和補上的紀錄只改 `docs/`，沒有重跑。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；ESLint 12 個警告都是原有的 |
| Vitest 全部 | 271 個檔案：8,147 項通過、10 項略過、4 項逾時（見下）；逾時的 3 個檔案單獨重跑，275 項全部通過 |
| 對照 scikit-learn | 每一步的輸出、每一折的分數、兩種投票與堆疊和 `Pipeline`、`ColumnTransformer`、`VotingClassifier`、`StackingClassifier` 相同 |
| 課文數字 | `tests/ml23-facts.test.ts` 用引擎重算 |
| Python | 4 個範例與 2 題程式練習實際執行；故意寫錯的範例與解答有兩處測資分不出來（只差捨入的容差），其餘都被擋下 |
| 故意改壞流程引擎與探索器 16 處 | 全部抓到 |
| 建置（分區世界旗標開） | 成功，435 頁；建置輸出的私有題庫掃描乾淨 |
| E2E（桌機與手機 Chromium，同 ML-6a 的 8 份） | 357 項通過、1 項略過 |
| Firefox 桌機、WebKit 桌機與手機尺寸 | `ml-lessons`、`explorer-hydration`、`phone-controls` 的 ML22、ML23 項目各 9 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main `2ac1bc60` | 共有的 433 頁大小都沒有改變；多出的兩頁是 ML22、ML23 |
| 頁面 | 1280、375、320 px 沒有水平溢出與主控台訊息；降速 6 倍時最慢 61 ms |

- **4 項逾時**：`curriculum` 的 DB08（7.8 秒）、`network-capability` 的 KUB12、`webcode-capability` 的 KUB12 與 KUB15（5.0～5.5 秒），上限是 5 秒。當時同一台機器同時在跑另一組測試，負載約 20。沒有調高上限，也沒有改測試。
- **改用標準函式庫的 `pickle` 存檔**：第一版用 `joblib`，它不在頁面請學習者安裝的套件裡，環境檢查擋下來了。
- 沒有測：真機、螢幕閱讀器、其餘的 E2E；Production 驗收在合併部署之後做。

### ML-6d（ML22 超參數調校，批次 111，2026-12-12）

分支 `ml/16-tuning`，併入 main `fb9ee48a`（#210，395 堂）後在隔離副本執行。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；ESLint 12 個警告都是原有的 |
| Vitest 全部 | 267 個檔案、8,010 項通過、10 項略過；之後再補 1 項測試（見下） |
| 對照 scikit-learn | `GridSearchCV` 用同樣的候選與折：平均、標準差與最好的一組相同；巢狀時每個外折的選擇與分數也相同 |
| 課文數字 | `tests/ml22-facts.test.ts` 用引擎重算；抓到一個寫錯的數字，已改正 |
| Python | 3 個範例與 2 題程式練習實際執行；範例各有一組檢查，故意寫錯的 9 種版本都被擋下 |
| 故意改壞搜尋引擎 11 處 | 抓到 10 處；剩下 1 處（內層沒有任何設定訓練得出來時不報錯）補了測試之後也抓到 |
| 建置（分區世界旗標開） | 成功，433 頁；建置輸出的私有題庫掃描乾淨 |
| E2E（桌機與手機 Chromium，同 ML-6a 的 8 份） | 349 項通過、1 項略過；先前失敗的 `reduced-motion` 在 #210 之後通過 |
| Firefox 桌機、WebKit 桌機與手機尺寸 | `ml-lessons`、`explorer-hydration`、`phone-controls` 的 ML22 項目各 5 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main | 395 堂課與其他頁的大小都沒有改變；多出的一頁是 ML22 |
| 頁面 | 1280、375、320 px 沒有水平溢出與主控台訊息；關掉 JavaScript 看得到的內容相同；降速 6 倍時最慢 83 ms；網格底色上的文字對比最低 6.80 |

- **看畫面才發現的問題**：網格的底色沒有出來，因為樣式變數在那個範圍沒有定義，測試與建置都不會報錯。改正後加了瀏覽器檢查：格子的底色必須不只一種。
- `classify` 改成只數一次 k-NN 的票（所有 k-NN 課共用），結果相同：scikit-learn 對照與全部測試通過。
- 沒有測：真機、螢幕閱讀器、其餘的 E2E；Production 驗收在合併部署之後做。

### ML-6b、ML-6c 的合併與 Production 驗證（#211，2026-12-12，main `af134982`）

部署完成之後對正式網站（只讀取）檢查：

- ML20、ML21 在 1280、375、320 px 沒有水平溢出與主控台訊息；關掉 JavaScript 看得到的內容相同；降速 6 倍時最慢 79 ms（ML20）與 30 ms（ML21）。
- 兩課的 `ml-lessons`、`explorer-hydration`、`phone-controls`：Chromium 桌機與手機、WebKit 桌機與手機、Firefox 桌機各 9 項通過。
- 395 堂課桌機與手機各掃一次，只有已知的 4 堂有主控台訊息（WEB03 6、MOB08 1、MOB13 4、IXD04 1）。
- **使用 `fitLogistic` 的既有課程**（ML09、ML19；這一批改過這個共用函式）：改動前的 main `22aac598` 本機建置對照正式網站，操作每個檢視與控制項，116 與 65 個狀態的文字和圖形座標全部相同；練習與手機欄位在同樣五種瀏覽器設定各 7 項通過。
- 沒有測：真機、iOS Safari、螢幕閱讀器。

### ML-6b、ML-6c（ML20 交叉驗證、ML21 不平衡資料處理，批次 110，2026-12-12）

分支 `ml/14-cross-validation`，併入 main `22aac598`（#208，393 堂）後在隔離副本執行。之後 main 到 `0f1d0214`（#209）只改文件與批次紀錄；併入後逐檔比對，程式與測試都和檢查過的相同，並補跑 TypeScript、`route-contract`、`curriculum`（96 項通過）。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；ESLint 12 個警告都是原有的 |
| Vitest 全部 | 263 個檔案、7,954 項通過、10 項略過（含鎖定版本的 NumPy、pandas、scikit-learn 與 Java） |
| 對照 scikit-learn | 四種切法與每一折的分數；平衡後每一列的機率與各折的 AUC；SMOTE 的點在 `NearestNeighbors` 找到的鄰居連線上 |
| 課文數字 | `tests/ml20-facts.test.ts`、`tests/ml21-facts.test.ts` 用引擎重算 |
| Python | 6 個範例與 4 題程式練習實際執行；範例各有一組檢查，故意寫錯的 8 種版本都被擋下 |
| 故意改壞平衡引擎 16 處 | 第一輪抓到 12 處；補 2 項測試後再抓到 3 處；剩下 1 處改了也不影響結果（多列出的鄰居不會被抽到） |
| 建置（分區世界旗標開） | 成功，432 頁；建置輸出的私有題庫掃描乾淨 |
| E2E（桌機與手機 Chromium，同 ML-6a 的 8 份） | 339 項通過、1 項略過、2 項失敗：都是 `reduced-motion`（已知的測試問題，修正在 UX 的 FIX-FOCUS） |
| Firefox 桌機、WebKit 桌機與手機尺寸 | 兩課在 `ml-lessons`、`explorer-hydration`、`phone-controls` 的項目各 9 項通過（本機建置；WebKit 不是 Safari） |
| 初始 JavaScript 對照 main | 393 堂課的大小都沒有改變；多出的兩頁是 ML20、ML21 |
| 兩課的頁面 | 1280、375、320 px 沒有水平溢出與主控台訊息；關掉 JavaScript 看得到的圖表相同、沒有可操作的控制項；降速 6 倍時最慢 82 ms（ML20）與 28 ms（ML21） |

- **降速計時第一次超過 100 ms 的預算，已修正，預算沒有放寬**：
  - ML21 拉門檻滑桿 109 ms：做法清單每次畫面更新都是新陣列，模型因此重新訓練。新增的測試在舊版會失敗。
  - ML20「換種子看看」在 10 折時換成邏輯迴歸約 185 ms（200 個模型）：共用的 `fitLogistic` 改成不重複計算機率。和舊版比對 6,000 組隨機資料（二與三類、有無權重、有無懲罰、不收斂的），結果逐位元相同。
- 沒有測：真機、螢幕閱讀器、其餘的 E2E；Production 驗收在合併部署之後做。

### ML-6a 的合併與 Production 驗證（#208，2026-12-12，main `22aac598`）

Vercel 在 `22aac598` 部署完成之後（05:33 UTC 確認），對正式網站（只讀取）檢查：

- ML19 在 1280、375、320 px 都回 200、4 個探索器、沒有水平溢出與主控台訊息；Chromium 降速 6 倍時 47 次操作最慢 22 ms；關掉 JavaScript 看得到的圖表相同、沒有可操作的控制項。
- `ml-lessons`、`explorer-hydration`、`phone-controls` 裡 ML19 的 5 項：Chromium 桌機與手機、WebKit 桌機與手機尺寸、Firefox 桌機都是 5 項通過。
- 全站逐頁（桌機 1280 與模擬的 iPhone 13）：393 堂都回 200、沒有水平溢出；只有 FIX-DSY06 一節列出的 4 堂有主控台錯誤，數量也相同。`/trials` 回 404（Production 沒有開檢定的旗標）。
- 沒有涵蓋：真機、iOS Safari、螢幕閱讀器。

### ML-6a（ML19 模型評估指標，批次 109，2026-12-12）

分支 `ml/13-metrics`，併入 main `512a44da`（#207）之後，在隔離副本執行；開 PR 前若 main 又前進，會對合併結果重跑受影響的檢查，並補記在這一節。

| 檢查 | 結果 |
|---|---|
| TypeScript、ESLint | 0 個錯誤；ESLint 12 個警告都是原有的 |
| Vitest 全部 | 255 個檔案、7,836 項通過、10 項略過（含鎖定版本的 NumPy、pandas、scikit-learn 與 Java） |
| 指標對照 scikit-learn | 三組資料的混淆矩陣、六種比率、F2、ROC 與 PR 的每一點、AUC、平均精確率一致 |
| 課文數字 | `tests/ml19-facts.test.ts` 用引擎重算 |
| 建置（分區世界旗標開） | 成功，427 頁；建置輸出的私有題庫掃描乾淨 |
| E2E（桌機與手機 Chromium） | `ml-lessons`、`explorer-hydration`、`exercise-hydration`、`case-board-hydration`、`phone-controls`、`select-height`、`curriculum` 共 321 項通過、1 項略過（剪貼簿權限只在桌機測）；`reduced-motion` 2 項失敗，見下 |
| 初始 JavaScript 對照 main | 389 堂課的大小都沒有改變；多出的一頁是 ML19 |
| ML19 頁面 | 1280、375、320 px：4 個探索器、沒有水平溢出、沒有主控台訊息；處理器降速 6 倍時 47 次操作最慢 25 ms |

- **`reduced-motion` 的失敗不是這個分支造成的**：同一台機器、同樣的設定，main `512a44da` 的建置重複 10 次也是 10 次失敗，ML19 也是 10 次失敗。測試與門檻都沒有改動，已回報給 UX 線。
- **併入 main `16c8c42f`（#206，392 堂）之後，對合併結果重跑全部檢查**（393 堂）：TypeScript、ESLint 0 個錯誤；Vitest 257 個檔案、7,874 項通過、10 項略過、0 失敗；建置成功、430 頁，私有題庫掃描乾淨；E2E（同樣 8 份）324 項通過、1 項略過、1 項失敗；392 堂課的初始 JavaScript 大小都沒有改變，多出的一頁是 ML19。失敗的仍是 `reduced-motion`，這次只有桌機失敗、手機通過，所以它在這台機器上時好時壞，不是每次都失敗。ML19 頁面的截圖與降速計時沒有重做：這次合併沒有改到 ML 的檔案。
- 沒有測：真機、Firefox、WebKit、螢幕閱讀器、其餘的 E2E；Production 驗收在合併部署之後做。

### MIS-4b 的合併與 Production 驗證（#206，2026-12-12，main `16c8c42f`）

Vercel 在 `16c8c42f` 部署完成之後（04:54:52 UTC），對正式網站（只讀取）檢查。執行到的項目全部通過；Firefox 沒有執行。

- **頁面檢查 321 項**：Chromium（桌機 1280 px、模擬的 iPhone 13、320 px）與 WebKit（桌機 1280 px、模擬的 iPhone 13）各 63 項，另有網站層級 6 項。
  - MIS17、MIS18、MIS19 都回 200，標題正確，沒有水平捲動、未轉換的 Markdown、console 或頁面錯誤，也沒有失敗的請求。19 個練習都能載入、檢查與重設。
  - CA11 的投資組合：五個專案全選時寫出「（超過預算）」，檢查不通過，重設後合計歸零。
  - `/curriculum` 連得到三堂課，`/learn` 顯示 392；MIS20 還沒發布（404）。
- **載入前停用**：伺服器送出的 HTML 裡，練習的選單與欄位全部在停用的 fieldset 裡（五種設定都查）。扣住練習的程式時，點擊與鍵盤都改不了投資組合的選擇與合計，放行後可以用（Chromium 桌機與手機）。
- **E2E（對正式網站，Chromium 桌機與手機）**：18 通過、0 失敗、0 略過。三堂課每個練習只用鍵盤填入參考解答後通過；慢速載入、練習的程式載入失敗、重新整理、站內連結與島嶼清單也通過。
- **沒有涵蓋**：
  - Firefox（這個工作階段啟動不了它）、真機與正式版 Safari（WebKit 是 Playwright 的版本，手機是模擬）、螢幕閱讀器與自動化無障礙掃描。
  - 扣住程式與慢速載入只在 Chromium 測；WebKit 只查伺服器 HTML 的停用狀態。
  - 其他常見錯誤與也算對的答案只有單元測試；沒有量正式網站的效能；截圖只人工看了兩張，沒有看深色主題。
  - 內容沒有領域專家審閱。

### ML-5c 的合併與 Production 驗證（#205，2026-12-12，main `2e28158`）
Vercel 在 `2e28158` 部署完成之後（04:05 UTC 確認），對正式網站（只讀取）檢查：
- ML18 在 1280、375、320 px 都回 200、2 個探索器都載入、沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時 107 次互動最慢 28 ms（預算 100 ms）。
- **ML01–ML18 探索器在載入之前**（關掉 JavaScript，1280 與 375 px，共 36 頁次）：沒有一個控制項可以操作，每個停用的外框都有說明，內容都讀得到。檢查程式的第一版要求「第一個圖或表格看得到」，ML01、ML04、ML12 因此列出 6 個頁次；逐一核對後是這條規則不適用：這三課有 4 個探索器打開時本來就以文字顯示結果、表格收在摺疊區，關掉和打開 JavaScript 看得到的圖表完全相同。
- Production E2E（`ml-lessons` 與 `explorer-hydration` 裡 ML01、ML18 的項目，桌機與 iPhone 13）：18 passed。
- 全站逐頁（桌機 1280 與模擬的 iPhone 13）：389 堂都回 200、沒有水平溢出；只有 FIX-DSY06 一節列出的 4 堂有主控台錯誤，數量也相同（6、1、4、1）。`/trials` 回 404（Production 沒有開檢定的旗標）。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器。

### MIS-4b：CA11 與 MIS17–MIS19（2026-12-12，批次 104，`mis/4b-ca11`，從 main `4b7f49a` 開始、併入 main `512a44da`，389 → 392）

- **引擎階段 CA11 與三堂課**：MIS17 IT 專案組合與投資評估、MIS18 數位轉型、MIS19 資訊系統成敗個案分析（管理資訊系統島 16 → 19／20）。沒有新的能力、活動或套件。實作紀錄在 [MIS0](../curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md) §21，課程內容在 [INFORMATION_SYSTEMS_ISLAND](../curriculum/INFORMATION_SYSTEMS_ISLAND.md)。
- **引擎測試**：`case-portfolio` 24 項、`case-portfolio-dom` 5 項。故意改壞 18 處，第一輪抓到 17 處，補一個測試之後 18 處都抓到（§21.1）。
- **載入前不能操作**：投資組合在個案練習板的停用 fieldset 裡，沒有另外包 `HydrationGate`。`case-board-hydration-dom` 加上 MIS17 的投資組合（24 項），另加一項瀏覽器測試（扣住練習的程式）。故意改壞兩種寫法，DOM 測試都抓到（MIS0 §21.1）。
- **改到的既有測試**（同樣嚴格）：
  - `dsy-capability`、`ixd-capability` 的已建階段清單加上 CA11。
  - 列舉課程的測試與路由快照加上 MIS17–MIS19；路由快照只多了三個網址，兩種旗標設定都一樣。
  - `mis-capability` 用來示範「沒有對應列」的課由 MIS17 改成 MIS20；另加一項新測試：新課的分類題不依類別分組，測驗裡正確選項最長的題目不超過一半。這項測試先在 MIS17 的草稿上失敗，改好後通過。
- **`world-review` 的頁面載入移到 `beforeAll`**（協調者 2026-12-12 同意）：第一次載入世界頁面會載入全部課程，原本算在第一項測試的 5 秒內。斷言、測試的 5 秒上限與 hook 的預設 10 秒上限都沒有改。
  - 清掉 Vitest 快取、單獨執行，前後各 3 次：「the release build…」由 4,598／4,389／4,344 ms 變成 2／3／3 ms；載入在 `beforeAll` 裡，量到 4.6 與 5.2 秒。
  - 仍有極限：同時跑 24 個佔滿 CPU 的程序（12 核）時，修正前 3 次都有 2 項逾時；修正後 3 次都是 `beforeAll` 超過 10 秒，整個檔案失敗。餘裕約由 0.5 秒變成 5 秒，不是完全不會逾時。
- **校對**：我以獨立的程式重算 MIS17 的 NPV、ROI、回收期、八個可行組合與評分，手算 MIS18、MIS19 的數字，都相同。改了三處：分類題的項目打散、兩題測驗的正確選項縮短、MIS19 一句話。
- **全套檢查**（隔離副本，只開 `LOGIC_ISLAND_REGIONAL_WORLD=1`）。分兩步，因為合併期間 main 又前進：
  - **併入 main `512a44da`（#207）之後**：TypeScript 通過；ESLint 0 錯誤、12 個警告；Vitest **253 檔、7,612 通過、0 失敗、235 略過**；兩個建置都成功（main 426 頁、分支 429 頁）；私有題庫外洩掃描 clean。略過的是需要 Python 科學套件的檢查（這台機器沒有安裝，CI 會跑）和 9 項依私有題庫有無而定的測試。
  - **併入 main `2e281587`（#205，ML18）之後**跑完整 E2E：1,446 項（桌機與模擬手機），**只有 2 項失敗**，是已知的 issue #36（`candidate-integration` D.3-5c、D.3-6d，桌機）。#207 只改課程驗證的快取與一個單元測試，協調者同意不必再跑一次。
    - 這次的通過與略過各幾項沒有留下：執行途中我改了檢查用的腳本，文字紀錄被蓋掉。失敗的項目取自 Playwright 自己的 `.last-run.json`，再用測試 id 對回名稱。
  - 更早一次完整 E2E（併入 main `3f2c4372` 之後）是 1,196 通過、233 略過、3 失敗：同樣的 2 項，加上 `hex-camera` D.3-5b（自動旋轉約每秒 6°）量到每秒 1.71°，下限是 3。當時另有其他工作佔用 CPU（負載約 11–15，12 核）。
    - 三項各單獨重跑 5 次：D.3-5c 與 D.3-6d 在 main 與這個分支都是 5 次失敗；D.3-5b 兩邊都 5 次通過，後來的完整 E2E 也通過。
    - GitHub 的 runner 也出現過同一種 D.3-5b 失敗（每秒 1.87–2.31°），併入 issue #36 一起查；沒有改測試。
  - 初始 JavaScript：既有的頁面都沒有增加。`schema.ts` 會經由 `lib/case/validate.ts` 引用 CA11 的 `portfolio.ts`；它只有函式，沒有載入時的計算或表格，建置之後也不在課程頁的初始 script 裡（查了 MIS17 與另一堂課）。
  - 載入前不能操作：`case-board-hydration-dom` 與 `case-portfolio-dom` 通過；`e2e/case-board-hydration.spec.ts`（含 MIS17 的投資組合）桌機與手機都通過。`world-review` 清掉快取後單獨執行也通過。
- **用眼睛看過**（建置後的網站，1280 px 與模擬的 375 px）：三堂課都回 200，沒有水平捲動、console 錯誤、被截斷的格子或未轉換的 Markdown；投資組合的練習板選了超過預算的組合時寫出「（超過預算）」與違反的條件；MIS18 的方格與折線圖、MIS19 的問卷表格也看過。
- **沒有涵蓋**：Firefox、WebKit、螢幕閱讀器與真機。

### ML-5c：ENG-ML7c 主成分分析、ML18、ML 探索器在水合之前停用（2026-12-12，批次 107，`ml/12-pca`，同步到 main `3f2c4372`（#204），388 → 389）
- 範圍：引擎階段 ENG-ML7c（`src/lib/ml/pca.ts`），`data-explorer` 多了 pca 探索器，規格 [ML7C](../curriculum/ML7C_PCA_EXPLORER.md)；課程 ML18「主成分分析 PCA」；ML 探索器共用的 `ExplorerGate`（ML7C §3），涵蓋 ML01–ML18。
- **水合之前停用**：
  - `tests/explorer-hydration-dom.test.tsx`：ML01–ML18 的每一個探索器（61 個、12 種）。伺服器的 HTML 裡控制項都停用、說明只有一次、圖與表格都在；水合沒有可恢復的錯誤、保留伺服器的節點、之後可以操作、說明消失、鍵盤焦點不變。加上 `ExplorerGate` 之前 61 個都失敗。只有一張短表的 `ml01-needs` 沒有控制項，所以不停用也不顯示說明。
  - `e2e/explorer-hydration.spec.ts`：扣住程式的 ML01（資料探索器自己的外框）與 ML18（共用外框），以及 18 堂課載入後都可以操作。桌機與手機各重複 5 次，30 項都通過；扣住程式的兩項只在 Chromium 有效。第一版在測試結束時拿掉還在回應的攔截，桌機 2 項失敗，改成等每個請求都回應完。
- **過程中發現並修正：初始 JavaScript 每課多 47 kB**。第一次完整檢查時，既有的 388 堂課各多 47,561 B。原因是 `pca.ts` 有一個在模組載入時計算的方向表：每一堂課都載入 `schema.ts`，它引用 `lesson.ts`，建置時不能省略有載入時計算的模組，連同它引用的引擎一起帶進來。改成問到時才算，回到 +0 B。`tests/ml-lazy.test.ts` 新增檢查：`src/lib/ml/` 的模組載入時不做任何計算（修正之前只有 `pca.ts` 失敗）。
- Gates（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）。
  - **Vitest**（含科學環境）：252 檔，7798 passed／10 skipped／0 failed。修正初始 JavaScript 之前的一輪有 1 項逾時（`python-capability` 的 AIF06 e-genetic，5405 ms，上限 5000 ms，當時機器負載平均約 15–30），沒有改測試或上限。
  - **Production build** 426 頁，洩題掃描 clean。初始 JavaScript 和 main `3f2c4372` 的 build（425 頁）相比：388 個課程頁 +0 B，其他 37 頁完全相同，多出 ML18 一頁。
  - **E2E**（桌機與 iPhone 13，Chromium；`ml-lessons`、`explorer-hydration`、`exercise-hydration`、`case-board-hydration`、`reduced-motion`、`phone-controls`、`select-height`、`curriculum`）：313 passed／1 skipped／**2 failed**，都是 `reduced-motion.spec.ts`。main `3f2c4372` 自己的 build 同一項也失敗：開旗標 20 次中 19 次，不開旗標 10 次中 7 次。失敗時量到的大小是 0、`transition-duration` 是空字串，表示測試加進頁面的圖在量測之前已經不在頁面上；原因沒有查證，這個分支沒有改那個測試。
  - ML18 在 1280、375、320 px 沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時 107 次互動最慢 25 ms（預算 100 ms）。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器、本機的完整 E2E。

### ML-5b 的合併與 Production 驗證（#203，2026-12-12，main `07a2958`）
Vercel 在 `07a2958` 部署完成之後（01:51 UTC 確認），對正式網站（只讀取）檢查：
- ML17 在 1280、375、320 px 都回 200、3 個探索器都載入、沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時 190 次互動最慢 28 ms（預算 100 ms）。
- Production E2E（`ml-lessons` 的 ML17，桌機與 iPhone 13）：6 passed。
- 全站逐頁（桌機 1280 與模擬的 iPhone 13）：388 堂都回 200、沒有水平溢出；只有 FIX-DSY06 一節列出的 4 堂有主控台錯誤，數量也相同。`/trials` 回 404（Production 沒有開檢定的旗標）。

### FIX-HYDRATION：練習與觀念測驗在水合之前停用、逾時訊息、減少動態的轉場（2026-12-12，`fix/hydration`，從 main `2be3b4a` 開始、同步到 main `07a2958`，388，+0）

- **範圍**（coordinator 指定的第一個 PR）：練習與觀念測驗。範例的編輯器、課程頁本身的按鈕、視覺化與探索器（例如 A08 的「自己試試」）是第二個 PR，排在 MD7 之前（盤點見 KNOWN_ISSUES）。課數不變（387）。
- **缺口的證據**：在 jsdom 裡，水合之前打進 web-code 編輯器的文字，水合時被換回起始內容，沒有錯誤訊息（React 還原受控元件的值）。在 Chromium 上用 main 的建置重現：扣住 web-code 的程式，在 FE15 的編輯器填入參考解答，放行之後編輯器裡是起始內容（桌機 3／3、手機 3／3）。所以 FE15 在 `load` 之後立刻填入的參考解答，可能被當成起始內容檢查（GitHub 完整 E2E 的偶發失敗）。
- **修正**：`src/components/curriculum/hydration-gate.tsx`，比照個案練習板（MIS-3a）。每一種練習（web-code 的檔案與設計面板、建圖編輯器、SQL、ER、正規化、交易、維運、網路、終端機、LLM、ML、DevOps）的控制項在一個停用的 fieldset 裡，由一段說明描述，水合之後才能用；站內連結進入的頁面一開始就能用。觀念測驗保留每題一個 fieldset（E2E 依這個數題數），每題與「提交答案」各自停用並由測驗的說明描述。
- **單元測試**：`tests/exercise-hydration-dom.test.tsx` 44 項，15 種（14 種練習的元件與寫法，加上觀念測驗）：伺服器的 HTML 每個控制項都停用、由說明描述（15 項）；練習只多一個 fieldset（14 項）；水合沒有可恢復的錯誤、保留伺服器的節點、之後可以用（15 項）。換回 main 的元件：前兩組 29 項全部失敗，水合的 15 項通過（它們確認加上停用之後水合仍然沒有錯誤）。既有 30 個 DOM 測試檔 462 項通過。
- **E2E**：新增 `e2e/exercise-hydration.spec.ts`：在網路上扣住程式，FE15 的編輯器、「檢查」與觀念測驗停用並顯示說明；放行之後參考解答通過、「提交答案」由網站處理（網址不變）；SQL 練習（自己的 chunk）同樣。main 的建置上這兩項在桌機與手機都失敗（編輯器是可以用的），修正之後通過。
- **伺服器的 HTML**（每一堂課的頁面在水合之前，合併 main `d221053` 之後的兩個建置，各 419 頁）：main 上 610 個「檢查」、336 個「檢查答案」、5 個「檢查 ER 模型」、387 個「提交答案」可以按（另有 310 個「檢查」本來就停用）；本分支全部停用（920、336、5、387）。
- **新的與改過的 E2E 在兩個建置上**（`exercise-hydration`、`reduced-motion`、`case-board-hydration`，桌機與手機，合併 main `d221053` 之後）：main 6 項失敗（扣住程式時編輯器與按鈕可以用；圖的大小晚一個畫面），10 項通過；本分支 16 項全部通過。`case-board-hydration` 只是讓 chunk 的時間可以控制，兩邊都通過。
- **coordinator 指定的三項 E2E**：
  - FE15（`webcode-lessons.spec.ts` 的「測試頁面」）：填入改為等編輯器可以用（Playwright 的 `fill` 本來就等），不是加長等待。
  - FE12（同檔「每個練習的起始內容未通過…」）：等結果的時間改由產品的上限推出：「檢查」依序執行頁面與每個隱藏版本，每次最多 `WEB_LIMITS.timeoutMs`（6 秒），所以是 6 秒 ×（1 + 隱藏版本數）。原本是 5 秒（FE15 那一項是 20 秒）。判斷結果的條件沒有改。等待時間改對之後仍然失敗過一次（`f1916aa` 的完整 E2E，等滿 18 秒，編輯器裡是起始內容）：原因是預覽把鍵盤焦點拿走，不是等待，見 KNOWN_ISSUES；這個 PR 沒有修正它，所以 FE12 仍可能偶發失敗。
  - `case-board-hydration.spec.ts`「站內連結進入課程」：在第一個頁面之前就扣住練習板的 chunk，確認每個練習板都顯示 Suspense 的備用內容之後才放行；不再依賴 chunk 來得快或慢。
  - 設計面板的兩項測試原本用「方塊裡的 fieldset」找面板自己的 fieldset，現在多了水合的 fieldset，改成明確排除它（斷言不變）。
- **逾時訊息**：`TIMEOUT_MESSAGE` 寫出 6 秒與兩種可能（程式停不下來，或裝置當時太忙），請學習者確認程式會結束再檢查一次；隱藏版本逾時（或編譯器失敗）時，在它的「通過／未通過」旁邊說明原因。逾時仍算未通過，6 秒不改。測試先失敗後通過（`webcode-runner` 2 項、`webcode-lesson-dom` 1 項）。
- **減少動態的轉場**（`globals.css`）：HTML 元素維持原規則（0.01 ms）；圖（`svg` 與裡面的所有元素）的轉場改成 `0s`。動畫沒有改。新增 `e2e/reduced-motion.spec.ts`：改變方框的位置、寬度與圓的半徑之後立刻量，圖裡沒有轉場。main 的建置上桌機與手機都失敗（量到 10、10，`1e-05s`），本分支通過。
  - **第一版是所有元素都改成 `0s`，已放棄**：完整 E2E 裡 3D 候選頁的 D.3-5b（`candidate-integration.spec.ts`「旋轉中點名牌」那一步）在桌機與手機都逾時；同一台機器、負載約 2～8，main 與第一版的建置各跑兩次：main 只有 #36 的 D.3-5c、D.3-6d 失敗，第一版另外多了 D.3-5b（桌機與手機，兩次都是）。原因：地圖旋轉時 drei 的 `Html` 每個畫面移動島名牌；0.01 ms 的轉場讓名牌每兩個畫面才移動一次（連續 90 個畫面量名牌的位置，相鄰兩個畫面相同：main 89 組中 45 組、有 3 個轉場；第一版 0 組、0 個轉場），Playwright 只點連續兩個畫面位置相同的元素。改測試的點法屬於 3D 那一條線，所以這個 PR 只處理圖（KNOWN_ISSUES）。最後的版本名牌和 main 相同（45／89、3 個轉場），候選頁跑兩次都只有 #36 的兩項。
- **前後量測**（同一台機器、兩個建置：main `2be3b4a` 與本分支合併 `cf876a7` 之前的最後版本，`globals.css` 之後沒有再改；Chromium，減少動態）：

| 量測 | main | 本分支 |
|---|---|---|
| 改變 SVG 方框的位置與寬度、圓的半徑之後立刻量 | 舊的大小；`1e-05s` | 新的大小；圖裡 0 個轉場；`0s` |
| ML01–ML13 探索器的每一個滑桿與選單（759 次改變），改完立刻數圖裡的轉場 | 3,070 個 | 0 個 |
| 同上，方框與圓畫出來的大小和屬性不同的個數 | 92 個（ML02 11、ML03 46、ML07 35） | 0 個 |
| 抽樣 35 堂課（23 堂的圖旁有按鈕，每堂按 8 次，共 184 次），按完立刻數轉場 | 21,915 個，圖裡 0 個 | 21,266 個，圖裡 0 個 |

  - 按鈕那一組的轉場都在 HTML 元素上（按鈕、面板），兩個建置相同；這些圖的按鈕換掉整個元素或改 HTML，不是原地改圖形，所以在圖裡沒有差別。差別出在原地改圖形的圖（ML 的滑桿與選單），以及 SA 線記錄的 SA09／SA11（`.erSvg` 已自己處理）。
- **版面位移**（CLS，手機，FE15，每次先到 `about:blank` 再全新載入，各 20 次，記下每次位移移動的元素）：兩個建置每次都有 0.018，來自 FE15 範例區的「瀏覽器建立的 DOM 樹」與「事實」兩個面板；偶爾另有 0.26～0.50 的大位移，main 20 次中 5 次（其中 4 次 0.50），本分支 2 次，移動的元素都是範例區（範例的說明、面板與「動手改這個範例」），**水合說明從來不是位移的來源**。這是範例區既有的現象，記進 KNOWN_ISSUES，屬於第二個 PR（範例）。另外 10 堂課（含直接到 `#quiz`）桌機與手機都是 0，只有 FE15 有位移。第一次量測的工具在同一頁換 `#quiz` 不會重新載入，已改正，上面是改正後的數字。
- **初始 JS**（gzip，合併 main `d221053` 之後的兩個建置）：課程頁 932,467 → 933,214 B（+747 B，+0.08%）；`/` 220,852 → 220,866 B；`/curriculum` 206,591 → 206,604 B。說明文字、停用與測驗焦點的程式在每一頁共用的程式裡。
- **WebKit**（手機，`load` 之後立刻按 FE01、WEB15 的「檢查」，各 5 次、每次全新的 context）：main 與本分支都是 10／10 有結果。CROSS_BROWSER_ACCEPTANCE §6.5 的 2／5 這次在 main 上沒有重現，所以這一項**不能**當作修正的證據；修正之後的行為（按鈕要等水合）由上面的 Chromium 測試證明。
- **盤點：練習與測驗以外，水合之前就能操作的控制項**（coordinator 轉達的第 2 點；合併 main `d221053` 之後兩個建置的伺服器 HTML，419 頁，數 `button`、`input`、`select`、`textarea`，排除停用的與在停用 fieldset 裡的，依最近一個有名字的祖先分組，分組是大略的）：main 32,032 個，本分支 14,515 個，剩下的分三類：課程頁本身的按鈕（深度切換、側欄、手機列、狀態、訊息）約 8,400 個；程式範例（語言分頁、工具列、寬度與預設值按鈕、複製，以及 103 頁共 990 個「動手改這個範例」的編輯器）約 4,300 個；視覺化、探索器與其他約 1,800 個。沒有拖放的練習；拖曳只出現在一個探索器（data-explorer 的 `onPointerDown`）。這三類是第二個 PR 的範圍。
- **觀念測驗快速連按**（驗收時發現，main 也有）：「提交答案」與「重新作答」原本是同一個按鈕元素，按兩次 Enter 或雙擊會交卷之後立刻清掉所有答案與分數。改成兩個元素；交卷後焦點移到結果，重新作答後回到「提交答案」，雙擊的第二下不算。`tests/quiz-dom.test.tsx` 先失敗後通過。
- **驗收**（coordinator 轉達的第 4 點；本分支的建置，逐步用鍵盤操作：手機 1 倍、手機 CPU 降速 6 倍、桌機 1 倍）：
  - 水合之前：控制項停用並有說明（降速時看得到，1 倍時第一眼已經可以用）。第一個位元組到可以用：1 倍 0.12～0.35 秒，6 倍 0.6～2.2 秒。
  - SQL、終端機（OPS04）、建圖編輯器（SA06）、ML（ML01）：三種情況都通過。連按兩次「檢查」只有一個結果；「重設」清掉結果、回到起始內容，再檢查就是起始內容的結果；主控台沒有錯誤。
  - FE15（web-code）：1 倍都通過；**6 倍沒有通過**：Enter 沒有到達課程頁，沒有開始檢查。
  - 觀念測驗（FE15）：桌機通過（連按兩次 Enter，分數留著）；**手機 1 倍、6 倍各少選到一題**。
  - 沒有通過的兩項原因相同：有測試檔的預覽把鍵盤焦點拿走，main 也有，見 KNOWN_ISSUES，排在下一個修正。不能把鍵盤操作說成全部通過。
- **完整檢查**（隔離副本；main 在檢查期間前進，各項涵蓋的 commit 如下）：
  - `ddef161`（含 main `4b7f49a`，386 堂）：完整 E2E 桌機＋手機 **1,103 passed／303 skipped／2 failed**，兩個失敗是 `candidate-integration.spec.ts` 的 D.3-5c、D.3-6d，也就是 main 既有的 #36（負載 6.7～14）。
  - `e6ebe13`（再併入 main `d221053`，387 堂；程式碼沒有重疊，只有 TESTING_STATUS 衝突）：TypeScript 0 個錯誤；ESLint 0 個錯誤、12 個警告（都在這個分支沒有改的檔案）；Vitest 247 個檔案 7,652 項：7,446 passed、0 failed、206 skipped（`python-science` 197 項，本機沒有 numpy，CI 會跑；trials 9 項照舊）；Production build 419 頁；新的與改過的 E2E 16／16；`curriculum`、`ml-lessons`、`phone-controls` 261 passed／1 skipped。完整 E2E 沒有在這個 commit 重跑。
  - `112b3e7`（再併入 main `07a2958`（ML17，#203），388 堂；只有 TESTING_STATUS 衝突，程式碼沒有重疊）：TypeScript 0 個錯誤；ESLint 0 個錯誤、12 個既有警告；Vitest 249 個檔案 7,701 項：7,477 passed、0 failed、224 skipped（`python-science` 215 項要 numpy，CI 會跑）；Production build 420 頁；相關 E2E 12 個 spec（`exercise-hydration`、`reduced-motion`、`case-board-hydration`、`curriculum`、`webcode-lessons`、`ml-lessons`、`phone-controls`、`select-height`、`sql`、`network-protocol`、`model-diagram`、`case-analysis`，桌機＋手機）781 passed、7 skipped、0 failed。水合之前停用：920 個「檢查」、343 個「檢查答案」、5 個「檢查 ER 模型」、388 個「提交答案」。課程頁初始 JS 932,467 → 933,216 B（+749 B）。完整 E2E 沒有在這個 commit 重跑。
  - 較早一輪（`f1916aa`，384 堂）的完整 E2E 有 4 項失敗：#36 兩項；FE12（預覽拿走焦點，見 KNOWN_ISSUES）；`hex-camera.spec.ts` 的 D.3-5b 自動旋轉 2.99°／秒（下限 3，那一輪負載 4～15），同一項在兩個建置各重跑 6 次都通過，TEST-COVERAGE 已記錄這組測試在軟體繪圖太慢時會失敗。
- **沒有涵蓋**：新的兩個 E2E 只在 Chromium 跑（扣住 chunk 用 `page.route`）；Firefox、WebKit 只跑了 FE01、WEB15 那一步；真機、螢幕閱讀器沒有測。自動測試不代表符合任何無障礙規範。

### ML-5b：ENG-ML7b 階層式與密度分群、ML17（2026-12-12，批次 106，`ml/11-density`，從 `ml/10-clustering` 開始、同步到 main `d221053`（#202），387 → 388）
- 範圍：引擎階段 ENG-ML7b（`src/lib/ml/density.ts`：single／complete／average／ward 的凝聚式分群、切成 k 群、樹狀圖的葉子順序、DBSCAN、k-距離；平手或 `eps` 等於某兩點的距離時查詢拒絕），`clustering-explorer` 多了 hierarchy 與 density 兩種探索器，規格 [ML7B](../curriculum/ML7B_HIERARCHY_DENSITY_EXPLORER.md)；課程 ML17「階層式與密度分群」（60 分鐘，3 個互動、5 個 Python 範例、7 個互動練習、3 個程式練習、8 題測驗），放在單元「分群」。
- 引擎測試：`ml-density`（18 項）、`hierarchy-density-explorer-dom`（13 項）通過。`python-science`：和 `AgglomerativeClustering` 比對 6 種設定的合併距離（rtol 1e-10）與 k ＝ 2…6 的分法，和 `DBSCAN`、`NearestNeighbors` 比對 4 組 `eps`／`min_samples` 的標籤、核心點（完全相同）與 k-距離（1e-12）。比對前先斷言沒有平手、沒有兩點的距離等於 `eps`；既有的 `shoppers` 資料四捨五入後會平手，所以另做連續值的 `walkers`，沒有放寬比對。ML17 的範例與程式 8 項（兩個雜湊種子、處理器差異檢查）。
- Gates（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）。
  - **Vitest**（含科學環境）：248 檔，7642 passed／10 skipped／1 failed：`tests/world-review.test.tsx` 的 release build 一項在 5046 ms 逾時（5000 ms 上限；重跑前量到整台機器的負載平均約 13–14），不是斷言失敗；這個分支沒有改世界頁。單獨重跑那一檔 3 次都通過（那一項 2.0–2.4 秒），沒有改測試或上限。
  - **Production build** 425 頁，洩題掃描 clean。初始 JavaScript 和 main `d221053`（檔案內容同 `a25bd02`）的 build（424 頁）相比：既有的 387 個課程頁 +0 B，37 頁完全相同，多出 ML17 一頁。
  - **E2E**（桌機與 iPhone 13，Chromium；`ml-lessons`、`phone-controls`、`select-height`、`curriculum`）：285 passed／1 skipped／0 failed。
  - ML17 在 1280、375、320 px 沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時的互動時間：190 次互動最慢 27 ms（預算 100 ms）。
- 看畫面時修正兩處：樹狀圖的說明把閱讀方向寫反；在 k-距離圖挑好的 `eps` 切到 DBSCAN 會跳回預設值，改為各檢視共用。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器、本機的完整 E2E。

### ML-5a 的合併與 Production 驗證（#202，2026-12-12，main `d221053`）
Vercel 在 `d221053` 部署完成之後（01:16 UTC 確認），對正式網站（只讀取）檢查：
- ML16 在 1280、375、320 px 都回 200、3 個探索器都載入、沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時 51 次互動最慢 26 ms（預算 100 ms）。
- E2E（對正式網站，桌機與模擬的 iPhone 13）：`ml-lessons` 的 ML16 共 6 項通過。
- 全站逐頁（桌機 1280 與模擬的 iPhone 13）：387 堂都回 200、沒有水平溢出；只有 FIX-DSY06 一節列出的 4 堂有主控台錯誤。首頁、`/curriculum`、兩個區域頁都回 200；`/trials` 回 404（Production 沒有開檢定的旗標）。
- 數值測試規範（ML1B）已在 main 上；它只影響 CI 與課程製作，Production 沒有 Python。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器。

### ML-5a：ENG-ML7a k-means 互動與 ML16（2026-12-12，批次 105，`ml/10-clustering`，從 `ml/9-features` `8f5c4ae` 開始、同步到 main `4b7f49a`（#201），386 → 387）
- 範圍：引擎階段 ENG-ML7a（`src/lib/ml/cluster.ts`：Lloyd 的指派與更新、一樣近時給編號小的群、課程指定的起點或每一步抽一個候選的 k-means++、多次起點取慣性最小、標準化、慣性、輪廓係數、k ＝ 1…8 的手肘；平手、空群、重來時慣性一樣但分法不同時查詢拒絕），新的活動 `clustering-explorer` 與 cluster 探索器（一步一步、手肘圖、輪廓係數、資料表，由 `ml-entry` 延遲載入），規格 [ML7A](../curriculum/ML7A_CLUSTERING_EXPLORER.md)；課程 ML16「k-means 分群」（60 分鐘，3 個互動、5 個 Python 範例、7 個互動練習、3 個程式練習、8 題測驗），新單元「分群：讓資料自己長出群」。
- 引擎測試：`ml-cluster`（15 項）、`cluster-explorer-dom`（8 項）、`ml-engine` 通過。`python-science`：引擎和 `KMeans`（同一個起點、`n_init=1`、`algorithm="lloyd"`、`tol=0`）比對標籤、中心、慣性、輪數與 `silhouette_samples`，五種設定都在 1e-12 以內，比對前先斷言 `clusteringDoubt` 為空；`StandardScaler` 一項；ML16 的範例與程式 8 項。
- 內容檢查：`mlContentProblems` 為空，每個互動練習的參考答案由引擎重算都對、每個示範錯誤都被拒絕；課文引用的數字（中心、慣性、輪廓係數、範圍）與引擎一致。
- 處理器差異：5 個範例在 1 與 8 個執行緒、資料乘上 1 ± 10⁻¹³ 的三個種子下輸出都相同；`x-choose` 同樣檢查過。說明見 [ML1B 的數值測試規範](../curriculum/ML1B_SCIENTIFIC_PYTHON.md)（這一批同時寫入，並更正 ML-4b 對 libsvm 步數的說法）。
- Gates（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）。
  - **Vitest**（含科學環境）：246 檔，7594 passed／10 skipped／0 failed（同步 main `4b7f49a` 之後）。
  - **Production build** 424 頁，洩題掃描 clean。初始 JavaScript 和 main `4b7f49a` 的 build（423 頁）相比：既有的 386 個課程頁 +0 B（只有雜湊不同），37 頁完全相同，多出 ML16 一頁。
  - **E2E**（桌機與 iPhone 13，Chromium；`ml-lessons`、`phone-controls`、`select-height`、`curriculum`）：277 passed／1 skipped／0 failed（同步 main `4b7f49a` 之後）。
  - ML16 在 1280、375、320 px 沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時，51 次互動最慢 26 ms（預算 100 ms）。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器。

### MIS-4a 的合併與 Production 驗證（#201，2026-12-12，main `4b7f49a`）

Vercel 在 `4b7f49a` 部署完成之後（00:21 UTC），對正式網站（只讀取）檢查，全部通過：

- 檢查程式（桌機 1280 px、模擬的 iPhone 13、320 px）：66 項。MIS15、MIS16 都回 200，標題正確，練習板載入，沒有未轉換的 Markdown，沒有水平捲動，也沒有 console 或頁面錯誤。
- MIS16 的法規說明在三種寬度都看得到。標題是「法規內容需要合格的專業人士審閱」，內文寫明要由具備資格的法律專業人士審閱、不是法律意見、以官方公布的條文為準，以及內容檢視日期 2026-12-12。頁面上有權威來源（全國法規資料庫、EUR-Lex、Regulation (EU) 2016/679）、適用的法域與本課的範圍，沒有條號。
- E2E（對正式網站，桌機與手機）：`case-analysis` 裡 MIS15、MIS16（只用鍵盤填入參考解答，375 px 不水平捲動）與島嶼清單，6 項通過。`/learn` 與 `/curriculum` 寫 386 堂，兩堂從 `/curriculum` 連得到。
- 沒有涵蓋：Firefox、WebKit、螢幕閱讀器與真機。

### MIS-4a：MIS15–MIS16（2026-12-12，批次 103，`mis/4-portfolio`，從 main `cf876a7` 開始、併入 main `2d9e299`，384 → 386）

- **兩堂課**：MIS15 資訊安全管理與風險、MIS16 資訊倫理、隱私與法規（管理資訊系統島 14 → 16／20）。只用已建好的引擎階段（CA1、CA2、CA7、CA8），沒有新的能力、活動、引擎階段或套件。規格在 [MIS0](../curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md) §19，實作紀錄在 §20，課程內容在 [INFORMATION_SYSTEMS_ISLAND](../curriculum/INFORMATION_SYSTEMS_ISLAND.md)。**MIS16 待合格的專業人士審閱**（見 KNOWN_ISSUES）。
- **改到的既有測試**（同樣嚴格）：列舉課程的測試與路由快照加上 MIS15、MIS16（`mis-capability`、`ui-capability`、`regional-world`、`region-overview`、`e2e/case-analysis`）；`mis-capability` 用來示範「沒有對應列」的課由 MIS15 改成 MIS17。路由快照只多了兩個網址（`information-security-management`、`privacy-ethics-and-regulation`），兩種旗標設定都一樣。
- **撰寫時的檢查**（每堂一個撰寫代理，各自的私有副本）：`validateContent`、發布門檻、`caseContentProblems` 都沒有問題；每個練習的參考答案通過、每個常見錯誤都由它寫的規則抓到；測驗的正確選項不總是最長的。我逐行校對了兩堂課：算術、和 MIS05、MIS06、MIS12、MIS14、CN18、DB19 的前後呼應、風險矩陣的方向（列是可能性、欄是衝擊）。改了兩處和前面課程不一致的敘述（MIS14 沒有寫過「兩位資訊同仁」；「委外交出的是工作，不是責任」是 MIS05 說的），拿掉兩個沒有用到的常數。
- **在 main `cf876a7` 上的結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的建置，測試程序也設了同一個變數，JDK 在 PATH）：
  - TypeScript 沒有錯誤；ESLint 0 個錯誤（12 個既有的警告，兩堂新課沒有警告）；建置成功（421 頁）。
  - Vitest 完整：239 個檔案通過、1 個略過，**7,320 項通過、0 失敗、144 項略過**（Java、科學 Python 由 CI 執行，私有題庫 9 項）。
  - 完整 E2E（全部 spec，桌機與手機，2 個工作程序）：**1,150 通過、233 略過、3 失敗**，都在 3D 候選頁 `candidate-integration.spec.ts`（本批沒有改）：D.3-5c、D.3-6d（桌機）是既有的 issue #36；D.3-5b（手機）30 秒逾時，是負載敏感的 P1-32，以 1 個工作程序單獨重跑 3 次都通過（連同其他 D.3-5b 測試 30 通過、3 略過）。第一次的輸出與截圖保留在隔離副本外。
  - 和 main `cf876a7` 的建置比較（同樣只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）：頁面 419 → 421；既有 419 頁的初始 JavaScript **逐位元組相同**（首頁 699,437／221,444 位元組，原始／gzip；`/curriculum`、`/world`、`/regions/cs`、`/learn` 也相同）；靜態檔案只有建置編號的三個 manifest 不同。兩個新頁面載入的程式和 MIS14 完全相同。
  - 進度文件用 `scripts/curriculum-queue.ts`、`scripts/course-progress.ts` 重算，`--check` 通過。
- **併入 main `2d9e299`（ML14 #197、ML15 #199）之後的結果**（`9acaf14`，隔離副本，條件同上）：
  - 建置成功（423 頁）；TypeScript 沒有錯誤；ESLint 0 個錯誤（12 個既有的警告）。
  - 和 main `2d9e299` 的建置比較：頁面 421 → 423，既有 421 頁的初始 JavaScript 逐位元組相同（首頁、`/curriculum`、`/world`、`/regions/cs`、`/learn` 也相同），只多了兩個新頁面。
  - Vitest 完整（6 個工作程序）：243 個檔案通過、1 個略過，**7,374 項通過、0 失敗、192 項略過**（Java 與科學 Python 由 CI 執行，私有題庫 9 項）。
  - 完整 E2E（全部 spec，桌機與手機，2 個工作程序）：**1,166 通過、233 略過、3 失敗**，都不是本批改到的地方：D.3-5c、D.3-6d（桌機）是 issue #36；`/world/cs?stress=glb`（桌機）等畫面穩定時 30 秒逾時，是已知的負載下逾時，以 1 個工作程序單獨重跑 3 次都通過。MIS15、MIS16 的個案練習（每個練習只用鍵盤填入參考解答後通過、375 px 不水平捲動）在桌機與手機都通過。
  - 進度文件用腳本重算（386／520），`--check` 通過。
- **Leak scan**（`origin/main..HEAD`，私有題庫唯讀）：併入 main `2d9e299` 之後 46 段文字，沒有找到私有題目的內容（只加了紀錄的最後一個 commit 另外再掃一次）。
- **用眼睛看過**（建置後的網站，1280 px 淺色與 375 px 深色）：兩堂課都回 200，不水平捲動，沒有 console 錯誤，表格的格子沒有被截斷的文字；MIS15 的 5 × 5 風險矩陣（格狀檢視與文字版，25 格都和分數的區間相同）、MIS16 的法規比較表與「法規內容需要合格的專業人士審閱」的說明都看過。MIS15 有 8 個練習，MIS16 有 6 個。
- **沒有涵蓋**：Firefox、WebKit、螢幕閱讀器與真機；法規與標準的內容沒有經過專業人士審閱。

### ML-4c：ENG-ML6a 特徵工程互動與 ML15（2026-12-12，批次 102，`ml/9-features`，疊在 `ml/8-svm` 上、同步到 main `e8b0c8c`（#197），383 → 384）
- 範圍：引擎階段 ENG-ML6a（`src/lib/ml/features.ts`：日期、詞數、關鍵詞、分箱（等寬／等量）、交互作用、目標編碼（平滑 m、只用訓練列或示範洩漏的全部列）、過濾法／前向選擇／Lasso；`feature-explorer` 四種畫面，由 `ml-entry` 延遲載入），規格 [ML6A_FEATURE_EXPLORER](../curriculum/ML6A_FEATURE_EXPLORER.md)；課程 ML15「特徵工程」（60 分鐘，4 個互動、6 個 Python 範例、6 個互動練習、3 個程式練習、8 題測驗），新單元「特徵工程：做出模型用得上的欄」。
- 引擎測試：`ml-features`（含「後面的步驟可以用前面步驟做出的欄，型別照該步驟」）、`feature-explorer-dom`、`ml-engine` 通過；`python-science` 的 ML15 有 9 項，用固定版本的 NumPy、pandas、scikit-learn 真的執行，`TargetEncoder` 的交叉擬合用 `KFold(2)` 對照。
- 內容檢查：`mlContentProblems` 為空，每個互動練習的參考答案都對、每個示範錯誤都被拒絕；分箱邊界的課文與頁面一致（18.875、23.55、26.925；等寬 19.725、23.85、27.975）。
- 處理器差異（#197 之後一併查）：ML15 沒有 `SVC`；過濾法的 F 統計量至少差 11%、前向選擇每一步至少差 0.0022、Lasso 的 0 離門檻至少 0.0031 且 `tol=1e-12` 時相同、分箱邊界離最近的列至少 0.0016，沒有程式用 `fit_transform` 的亂數交叉擬合。
- 同步到 main `e8b0c8c` 後的 gates（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）。
  - **Vitest**（含科學環境與 libsvm 的兩種路徑）：244 檔，7551 passed／10 skipped／0 failed。
  - **Production build** 421 頁，洩題掃描 clean。初始 JavaScript 和 main `e8b0c8c` 的 build（420 頁）相比：既有的 383 個課程頁 +0 B（只有雜湊不同），37 頁完全相同，多出 ML15 一頁。
  - **E2E**（桌機與 iPhone 13，Chromium；`ml-lessons`、`phone-controls`、`select-height`、`curriculum`）：269 passed／1 skipped／0 failed。
  - ML15 在 1280、375、320 px 沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時，68 次互動最慢 27 ms（預算 100 ms）。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器。

### ML-4b：ENG-ML5a 支援向量機與 ML14（2026-12-12，`ml/8-svm`，從 main `2161415` 開始，併入 main `2be3b4a`（#196）後 379，+1）

- 引擎：`src/lib/ml/svm.ts`（內點法解 SVC 的對偶問題；線性、多項式、RBF 核）與 margin 探索器（[ML5A_SVM_EXPLORER](../curriculum/ML5A_SVM_EXPLORER.md)），由 `ml-entry` 延後載入。課程：ML14 支援向量機 SVM，批次 101。
- 新增的測試：`ml-svm`（手解的例子、KKT 條件、決定性、街寬、查詢與驗證器的拒絕）、`margin-explorer-dom`；`python-science` 加上和 scikit-learn `SVC(tol=1e-8)` 的 15 組比對（測試列的決策值差 0.005 以內、準確率相同、支援向量的集合相同）；`e2e/ml-lessons` 的 margin 探索器以「決策邊界與街」切換。
- 改到的既有測試：列舉課程的 `curriculum`、`python-capability`、`world-paths`、路由快照與 `e2e/phone-controls` 加上 ML14，沒有放寬。`python-zeros` 加兩項（`ml14-x-slack` 的 ξ、`ml14-x-kernel` 很小的 RBF 值），都附理由。
- 處理器相依的風險：每個 Python 範例檢查測試列離邊界至少 10⁻³（`ml14-e-gamma` 原本的資料有一列只差 0.0007，換成種子 22，最近 0.027）；`ml14-x-tune` 的三組測資最近 0.019。試讀資料在 C ＝ 10 時支援向量不唯一，練習改問 C ＝ 100（驗證器會拒絕問不唯一的集合）。
- 結果（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；進度文件是最新的（374／520）。
  - **Vitest**（含科學環境的 Python）：238 檔，7324 passed／10 skipped／2 failed。兩個失敗都是路由快照少了 ML14 的頁面；補上以後 `route-contract` 4 passed。
  - **Production build** 通過，411 頁；建置輸出的洩題掃描 clean。初始 JavaScript 和 main `2161415` 的 build 相比：既有的 373 個課程頁位元組數相同（+0 B，只有檔案雜湊不同），其餘 37 頁完全相同；多出 ML14 一頁。
  - **E2E**（桌機與 iPhone 13，Chromium；`ml-lessons`、`phone-controls`、`select-height`、`curriculum`）：261 passed／1 skipped／0 failed。
  - ML14 在 1280、375、320 px 沒有水平溢出、沒有主控台訊息；Chromium 降速 6 倍時，95 次互動最慢 33 ms（預算 100 ms）。
- 併入 main `2be3b4a` 之後重跑（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`）。衝突都是兩邊保留：`course-production.json` 的批次 99 與 101、本文件的 SA-4 與 ML-4b 兩節、`world-paths` 的註解；進度文件由腳本重算（379／520，`--check` 是最新的）。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）。
  - **Vitest**（含科學環境的 Python）：240 檔，7450 passed／10 skipped／0 failed。
  - **Production build** 通過，416 頁；建置輸出的洩題掃描 clean。初始 JavaScript 和 main `2be3b4a` 的 build（415 頁）相比：既有的 378 個課程頁位元組數相同（+0 B，只有檔案雜湊不同），其餘 37 頁完全相同；多出 ML14 一頁。
  - **E2E**（桌機與 iPhone 13，Chromium；`ml-lessons`、`phone-controls`、`select-height`、`curriculum`）：261 passed／1 skipped／0 failed。
  - ML14 的頁面程式在合併中沒有變動，溢出、主控台與降速的結果沿用合併前那一次。
- **CI 的 `ml-python` 失敗**（run 48877171681，x86 runner）：`ml14-e-scale` 印出 93 個支援向量（課文 94），`ml14-e-svc` 的檢查「拿掉一戶重新訓練、w 不變」差超過 1e-3。原因是 libsvm 在每一列都差不到 `tol`（0.001）時就停，貼在街邊的列與街寬的第三位小數取決於計算路徑；本機的 `OTHER_PROCESSOR` 只改 OpenBLAS，碰不到 libsvm，所以沒抓到。
  - 重現：把 `SVC` 的訓練列換順序（同一個答案的另一條路）或把 tol 調到 1e-10，9 個 ML14 程式有 5 個輸出會變（`e-svc` 的街寬 1.455／1.456、`e-penalty` 的 114／115、`e-gamma` 的 75／76、`e-scale` 的 94／93、`x-tune` 第二個測試的支援向量個數）。
  - 修正：印支援向量個數或街寬的程式寫 `tol=1e-8`，「找最寬的街」一節加一段說明；`x-tune` 第二個測試原本是線性核配圓環資料（w 幾乎是 0，支援向量在任何 tol 下都不唯一），改成範例的資料、三個 C 在驗證集同分；`e-svc` 的檢查改成和精確解比到 1e-6。
  - 新的檢查：`python-probe.py` 的 `LOGIC_ISLAND_LIBSVM=shuffle|exact`，用到 `SVC(` 的程式每次執行都要在兩種方式下印出一樣的結果；舊的 `e-scale` 寫法留作會被抓到的例子。修正後 9 個程式在 6 種列順序與 tol 1e-10 下都不變。
  - ML15 一併檢查（沒有 `SVC`）：過濾法的 F 統計量至少差 11%、前向選擇每一步至少差 0.0022、Lasso 的 0 離門檻至少 0.0031 且 `tol=1e-12` 時相同、分箱邊界離最近的列至少 0.0016，不需要改。
- 修正後併入 main `cf876a7`（#198，382 → 383）再跑一次（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`，head 含 `0b09502`）：衝突是兩邊保留（批次 100 與 101、本文件的 CA6 ＋ SA-5 與 ML-4b），進度文件由腳本重算。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）。第一次跑時說明框用了不存在的 `tone: 'info'`，TypeScript 與 build 失敗，改成 `note` 後重跑全部。
  - **Vitest**（含科學環境與兩種 libsvm 路徑）：242 檔，7507 passed／10 skipped／0 failed。
  - **Production build** 420 頁，洩題掃描 clean。初始 JavaScript 和 main `cf876a7` 的 build（419 頁）相比：既有的 382 個課程頁 +0 B（只有雜湊不同），37 頁完全相同，多出 ML14 一頁。
  - **E2E**（桌機與 iPhone 13，Chromium；`ml-lessons`、`phone-controls`、`select-height`、`curriculum`）：261 passed／1 skipped／0 failed。
  - ML14 加了說明框，重看頁面：1280、375、320 px 沒有水平溢出、沒有主控台訊息；降速 6 倍時 95 次互動最慢 31 ms。
- **第二次 CI 失敗**（run 48886511418，`fe8e0d1`）：課程程式都過了，失敗的是新防線的自我測試。它期望舊的 `e-scale` 在 shuffle／exact 下數出和預設不同的支援向量數，但 x86 預設本來就是 93，和兩種方式相同：證明防線有效的測試本身依賴處理器。
  - 改成看 libsvm 的步數 `n_iter_`：`exact` 的步數要多於預設（213 → 415）；`shuffle:0` 到 `shuffle:3` 四種順序的步數不能全部相同（217、176、225、236）。步數由一開始在相等梯度裡挑哪一列決定，資料加上 10⁻¹³ 的擾動也完全不變，所以在任何處理器上都成立。（2026-12-12 更正：這句不對。10⁻¹³ 的擾動就會讓步數改變；兩個斷言只因餘裕夠大而穩定，量測與有限的主張見 [ML1B 的數值測試規範](../curriculum/ML1B_SCIENTIFIC_PYTHON.md)。）`tol=1e-8` 時三種方式印出的支援向量數、前四個支援向量與準確率都相同，這一項原本在 x86 就通過。
  - `LOGIC_ISLAND_LIBSVM` 加上 `shuffle:N`（第 N 種順序），課程程式仍用 `shuffle`（第 0 種）。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器。

### SA-5、SA-6 的合併與 Production 驗證（#198，2026-12-12，main `cf876a7`）

Vercel 在 `cf876a7` 部署完成之後（21:43 UTC），對正式網站（只讀取）檢查，全部通過：

- 檢查程式（桌機、模擬的 iPhone 13、375 px 與 320 px）：302 項。SA17–SA20 都回 200，從 `/curriculum` 連得到，沒有未轉換的 Markdown，每堂都有 10 題測驗；SA17 頁面上有要徑的時程；SA19 的程式可以切換 Java、Python、JavaScript、C++；SA20 的 12 張圖都有文字版，也有建模編輯器；SA17–SA19 不下載編輯器。`/learn` 寫 382 堂。四種寬度都沒有水平捲動，也沒有 console 或頁面錯誤。
- 沒有改的課同時檢查：SA06、SA08–SA15、MIS04 的編輯器照舊；首頁、`/curriculum`、SA01、SA16、F03、ML11 不下載編輯器。
- E2E（對正式網站，桌機與手機）：`model-diagram` 40 項通過，涵蓋 SA20 與 SA09–SA11 的回歸；`case-analysis` 裡 SA12、SA14–SA20、島嶼清單與時程探索器（只用鍵盤）20 項通過；`curriculum` 8 項通過。
- 沒有涵蓋：Firefox、WebKit（只在建置上跑過，見〈CA6 ＋ SA-5、SA-6〉）、螢幕閱讀器與真機。

### CA6 ＋ SA-5、SA-6：時程引擎（CA6）、SA17–SA20（2026-12-12，批次 100，`sa/ca6-engine`，疊在 `sa/md6-engine` 上、同步到 main `2be3b4a`，378 → 382）

- **引擎階段 CA6 與四堂課**：SA17 專案規劃、估算與風險管理，SA18 系統建置、版本管理與上線轉換，SA19 軟體維護與演進，SA20 綜合專題。**系統分析與設計島 20 堂全部完成**（16 → 20／20）。沒有新的能力、活動或套件。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §28（CA6）、§29（四堂課）。
- **CA6 的新測試**：`case-schedule` 17 項、`case-schedule-dom` 9 項；另外用一份獨立的寫法核對 120 個亂數的時程。故意改壞 22 處，21 處被抓到（SA0 §28.7）。`e2e/case-analysis.spec.ts` 新增一項：時程探索器只用鍵盤改每個工作的天數，總工期與要徑和引擎算的相同，375 px 不橫向溢出。
- **改到的既有測試**（同樣嚴格）：列舉課程的測試與路由快照加上 SA17–SA20；島嶼由「開放中」改成「完成」（`world`、`world-config`、`world-paths`、`region-overview`、`sa-capability`）；階段清單多了 CA6；`world-config` 拿來示範「還不能完成」的島由系統分析改成深度學習；`devops-capability` 的部署模擬器使用者少了系統分析，因為 SA18 以 `case-analysis` 發布（SA0 §14.1a 第 4 項）。
- **檢查時找到、已修正**：
  - ESLint：SA20 的內容檔有一個叫 `useCases` 的函式，被當成 React hook（7 個錯誤），改名為 `caseDiagram`。
  - SA20 使用案例圖的參考答案有三條線穿過別的使用案例、一個文字被蓋住。換了使用案例的順序，現在沒有線穿過任何橢圓；答案不變。
  - 課程頁的初始 JavaScript 壓縮後多了 44 B（原始大小少 18 B）：探索器的載入器另外放一個檔案，壓縮比較差。併入 `case-lazy.tsx` 之後，反而比 main 少 126 B。
- **同步 main `2be3b4a` 之後**（#196 的 MD6 與 SA-4，批次 99；已發布 378 → 382；衝突在列舉個案課的兩個測試、路由快照與這份紀錄，都保留兩邊；進度文件用腳本重算，`--check` 通過）。隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的建置，測試程序也設了同一個變數：
  - 建置成功；TypeScript 沒有錯誤；ESLint 0 個錯誤（12 個既有的警告）；Vitest（6 個工作程序，JDK）239 個檔案通過、1 個略過，7,315 項通過、144 項略過、0 失敗。
  - 完整 E2E（全部 spec，桌機與手機，2 個工作程序）：1,147 通過、233 略過、2 失敗，兩項都是既有的 issue #36（D.3-5c、D.3-6d，桌機）。
  - Leak scan（`origin/main..HEAD`，私有題庫唯讀）：132 段文字，沒有找到私有題目的內容。
- **結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的建置，JDK 在 PATH）：TypeScript、ESLint 沒有錯誤；建置成功。
  - Vitest（6 個工作程序）：7,191 項通過、2 項失敗、81 項略過（和 MD6 那一次相同：9 項要私有題庫、72 項是由 CI 執行的科學計算 Python）。兩項失敗都是島嶼完成之後過時的期望（`devops-capability`、`world`），已經改好，和其他受影響的檔案一起重跑通過（9 個檔案、400 項）。SA19 的程式以 C++、Java、Python、JavaScript 執行，全部通過。
  - E2E（2 個工作程序，桌機與手機）：385 通過、9 略過、0 失敗（課程、模型圖、個案、島嶼、導覽）。修正之後重跑 `model-diagram`、`case-analysis` 與 `case-board-hydration`：196 項全部通過。
  - 和 main `ab60ab0` 比較建置（包含 MD6 與 SA-4）：頁面 399 → 408；既有 362 堂課的初始 JavaScript 少 268 B（gzip 少 126 B），首頁、`/curriculum`、`/world`、`/regions/cs`、`/learn` 完全相同，CSS 相同。既有的 399 頁中，388 頁內文相同；11 頁不同：4 頁是課程數與島嶼的狀態，7 頁是 MD6 那一次的編輯器焦點標記。
  - 洩漏掃描 clean。
- **用眼睛看過**（建置後的網站，375 px 深色與桌機）：SA17 的甘特圖與時程探索器、SA18 的決策表、SA20 的四張參考圖、SA19 的頁面。四堂課在 375 px 都不橫向溢出。

### SA-4 的合併與 Production 驗證（#196，2026-12-12，main `2be3b4a`）

Vercel 在 `2be3b4a` 部署完成之後（20:25 UTC），對正式網站（只讀取）檢查，全部通過：

- 檢查程式（桌機、模擬的 iPhone 13、375 px 與 320 px）：335 項。SA12–SA16 都回 200，從 `/curriculum` 連得到；範例圖都有文字版；SA12–SA15 有建模編輯器，SA16 不下載它；每堂都有測驗；SA13、SA16 的程式可以切換四種語言；沒有未轉換的 Markdown。`/learn` 寫 378 堂。四種寬度都沒有水平捲動，也沒有 console 或頁面錯誤。
- 沒有改的課同時檢查：SA06–SA11、MIS04、UX02 的編輯器照舊；首頁、`/curriculum`、SA01、F03、ML01、ML11 不下載編輯器。
- E2E（對正式網站，桌機與手機）：`model-diagram` 38 項通過，涵蓋 SA06–SA16 每個建圖練習都只用鍵盤做到參考圖，包括 SA09–SA11 的回歸與新的「方框和文字同時更新」。`case-analysis` 裡 SA12、SA14–SA16 與島嶼清單 10 項通過，`curriculum` 8 項通過。
- 沒有涵蓋：Firefox、WebKit（只在建置上跑過，見〈ENG-MD6 ＋ SA-4〉）、螢幕閱讀器與真機。

### ENG-MD6 ＋ SA-4：架構圖與 C4（MD6）、SA12–SA16（2026-12-12，批次 99，`sa/md6-engine`，從 main `ab60ab0` 開始、同步到 main `2161415`，373 → 378）

- **引擎階段 MD6 與五堂課**（系統分析與設計島 11 → 16／20）。沒有新的能力、活動或套件。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §26（MD6）、§27（SA-4），課程內容在 [SYSTEMS_ANALYSIS_ISLAND](../curriculum/SYSTEMS_ANALYSIS_ISLAND.md)。
- **MD6 的新測試**：`model-component` 54 項、`model-component-dom` 19 項；逐一改壞規則、C4 的一致性與影響的計算，測試都會失敗。BPMN、DFD 與活動圖各一組亂數的圖，排版的雜湊和 MD6 之前相同。
- **改到的既有測試**（同樣嚴格）：列舉課程的測試與路由快照加上 SA12–SA16；階段清單多了 MD6，「還沒建」的例子改成 MD7；`model-flow` 兩則驗證訊息的文字；`sa-capability`、`model-capability` 用來示範「沒有對應列」的課由 SA14、SA15 改成 SA17、SA20。`e2e/model-diagram.spec.ts` 的鍵盤建圖學會架構圖，文字重疊的檢查擴大到架構圖，並加一項：容器圖（SA15）把一個容器移出系統邊界就不通過、移回來就通過。
- **完整 Vitest 找到、已修正的兩處**：SA15 與 SA16 的矩陣練習，同一列有兩格空白時會把同一句話說兩次（`case-matrix-feedback`，FIX-MATRIX 的規則）。改成等價的數量規則，答案不變。
- **瀏覽器測試找到、已修正的一處**：編輯器裡，一個可以改種類的元素（架構圖的容器或元件）移到別的位置之後，焦點會跳到它的「種類」選單，不是留在「位置」選單。原因是兩個選單共用同一個焦點標記；現在各用各的。新增一項 DOM 測試，拿掉修正就失敗。
- **三處過時的瀏覽器測試**（教材沒有錯，其餘的檢查一樣嚴格）：個案課的清單少了 SA12、SA14–SA16；同一張範例圖現在可能有兩個說明框（刻意的錯誤、改動的影響），測試原本只認得一個；架構圖的規則全部是「本課的規則」（只有脈絡圖那一條是「C4 的規定」），測試原本要求每種記法都出現記法自己的規定，現在逐題核對規則與它標示的出處。
- **SA09、SA11 的文字檢查時有時無失敗**（DEVELOPMENT-QUEUE 的 ENG-MD6 優先項目；ML 線在 main `77e3b14` 的建置單獨重跑 6 次失敗 4 次，`sa09-x-reserve` 回報「預約紀錄」與「+ 排定順位()：int」超出方框；SA11 同類）：
  - **原因**：`globals.css` 在「減少動態效果」時給每個元素 0.01 ms、所有屬性的轉場，Playwright 的設定也開著減少動態效果。SVG 方框的 x、y、width、height 是 CSS 屬性，文字的 x、y 不是，所以新增成員之後文字立刻在新位置，方框要等下一個畫面才變成新的位置與大小。`misplacedTexts` 剛好在那之前量，就會看到類別名稱超出方框上緣、最後一個成員超出下緣，中間的成員不會，和回報的一樣。在同一個工作裡新增並量測，每次都重現：屬性是 `y 212、高 92`，畫出來的方框還是 `y 220、高 73`，兩個畫面之後才一致。Chromium、WebKit、Firefox，桌機與 390 px 都一樣；沒有減少動態效果時沒有轉場，也不會發生。字型（13 px，30 次量到的文字寬度完全相同、`document.fonts` 都是 loaded）、文字邊界、hydration、ResizeObserver（建模元件沒有用）與響應式重繪都不是原因。時有時無，是因為只有最後一次修改和量測之間剛好沒有畫面更新時才會發生。
  - **學習者看不看得到**：看不到。只有開了減少動態效果的人，最多一個畫面（約 16 ms）；失敗時 Playwright 存的截圖也已經是正確的圖。要把頁面的動畫停住（DevTools 的 `Animation.setPlaybackRate` 設 0）才拍得到量測那一刻。
  - **修正**（正式程式碼）：`db-activities.module.css` 在減少動態效果時讓圖（`.erSvg` 與裡面的元素）不做轉場。圖本來就沒有轉場，也沒有程式等轉場結束的事件；模型圖、ER 圖與 OPS 的一張圖用這個樣式。`misplacedTexts` 的斷言與門檻不變，沒有加等待、重試或略過。建置：共用的課程樣式檔只多這一條規則，97 B（gzip 48 B），404 頁中有 387 頁載入它；JavaScript 不變。
  - **新測試**：`e2e/model-diagram.spec.ts`「減少動態效果時，建模圖的方框和文字同時更新」，在同一個工作裡新增成員，逐一比對每個方框畫出來的位置與大小和它的屬性。修正前（main `ab60ab0` 的建置）桌機 30／30、手機 30／30 失敗；修正後桌機 30／30、手機 30／30 通過。
  - **用真正的課程測試重現**：把頁面的動畫停住（等於最後一次修改和量測之間一直沒有畫面），再跑 SA09、SA11 的課程測試。main `ab60ab0` 的建置：桌機 10／10 失敗，訊息和回報的同一類（只有「超出方框」、只在建好的圖）；手機尺寸不做這項斷言，但記錄到 75 次量測中有 10 次文字超出方框，所以手機也一樣，只是沒有檢查。同一份副本只加上這一條樣式規則重新建置：桌機與手機 20／20 通過，200 次量測都沒有問題，每個方框畫出來的位置都等於它的屬性。
  - **重複執行**：修正前，main `ab60ab0` 的建置上 SA09、SA11 的課程測試各 30 次 × 桌機、手機：120／120 通過，1,200 次文字檢查都沒有問題（這台機器當時沒有自然重現）。修正後，SA09–SA16 的課程測試各 30 次 × 桌機、手機：SA09–SA15 的課程測試（SA16 沒有建模練習）各 30 次 × 桌機、手機，3 個工作程序、同時還有另一輪瀏覽器測試在跑：420／420 通過。
- **跨瀏覽器輸入**（同一個項目，CROSS_BROWSER_ACCEPTANCE §7.5、§7.7）：`e2e/model-diagram.spec.ts` 改用 `e2e/browser-input.ts`：選單用 `pickByTyping`，console 守門用 `isSiteConsoleError`、`isSitePageError` 與 `trackNavigation`；斷言不變。WebKit 與 Firefox 在選單失去焦點之後，仍把 1 秒內打進同一個選單的按鍵接在一起（SA08 的「1」、SA14 的「else」），所以 `pickByTyping` 在 Chromium 以外，同一個選單 1 秒內再選時先等滿 1 秒（不是重試）；Chromium 的行為不變。中文的選項在 WebKit 與 Firefox 用 `selectOption`，報告記為 `keyboard-not-covered`。結果（`model-diagram` 各 18 項）：修正之後（含上面的新測試，共 19 項），桌機 Chromium、手機 Chromium、桌機 WebKit、手機 WebKit、桌機 Firefox 都是 19／19 通過；修正之前 Firefox 的 SA14「else」失敗（選到「（不寫守衛）」），改成 Chromium 以外都等之後通過。同一個建置的 `case-analysis`（也用 `pickByTyping`）：Firefox 69／69；WebKit 68／69，失敗的是供應鏈探索器的選單高度（35 px，要求 44 px），這是 FIX-SELECT（#195，已在 main）修的，這個分支同步 main 之後就有。
- **同步 main `2161415` 之後**（#195 選單高度、#194 ML11–ML13；已發布 373 → 378；衝突在列舉個案課的兩個測試、`world-paths` 的註解、批次清單、課程盤點與這份紀錄，都保留兩邊；進度文件用腳本重算，`--check` 通過）。隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的建置：
  - 建置成功；TypeScript 沒有錯誤；ESLint 0 個錯誤（12 個既有的警告）；Vitest（6 個工作程序，JDK）237 個檔案通過、1 個略過，7,262 項通過、144 項略過、0 失敗。
  - 完整 E2E（全部 spec，桌機與手機，2 個工作程序）：1,063 通過、303 略過、4 失敗。兩項是既有的 issue #36（D.3-5c、D.3-6d，桌機）。另外兩項是「regional world: flag off」（桌機、手機）：測試程序沒有設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，所以對這個開著旗標的建置跑了旗標關閉的測試，是我執行方式的錯，不是程式的問題。讀旗標的 7 個 spec（regional-world、trials、world-topology、island-interactions、三個 P9）設好變數重跑：80 通過、144 略過（各自的旗標）、0 失敗。CI 的完整 E2E 用不開旗標的建置，會在 PR 上再跑一次。
  - Leak scan（`origin/main..HEAD`，私有題庫唯讀）：135 段文字，沒有找到私有題目的內容。
- **結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的建置）：TypeScript 與 ESLint 沒有錯誤；建置成功。
  - Vitest（6 個工作程序，JDK）跑了兩次。第一次 7,141 項通過、1 項失敗：`world-review` 的「the release build…」超過 5 秒上限（單獨跑通過；main `ab60ab0` 單獨跑反而超時，所以是既有的）。第二次（加上焦點的修正）7,142 項通過、1 項失敗：`python-capability` 的 AIF06 超過 5 秒上限，當時同一台機器還在跑別的檢查（負載 16）。兩個檔案之後用 1 個工作程序單獨跑，226 項全部通過。略過 81 項：9 項要私有題庫、72 項是由 CI 執行的科學計算 Python。
  - E2E（2 個工作程序，桌機與手機）：第一次 365 通過、9 略過、8 失敗（焦點、個案課清單、SA12 與 SA15 的範例圖，四項各在兩種裝置）；第二次 369 通過、9 略過、4 失敗（SA12、SA15 的規則出處，各在兩種裝置）；改好之後重跑 `model-diagram` 與 `case-analysis`，**174 項全部通過**。
  - 和 main `ab60ab0` 比較建置：頁面 399 → 404；395 頁完全相同，4 頁只差課程數；既有 362 堂的初始 JavaScript 沒有增加（原始大小相同，gzip 少 2 B），CSS 相同；延後載入的建模編輯器 176,838 → 200,485 B（gzip 54,210 → 61,172）。洩漏掃描 clean。

### SA-3 的合併與 Production 驗證（#187，2026-12-12，main `ab60ab0`）

Vercel 在 `ab60ab0` 部署完成之後，對正式網站（只讀取）檢查，全部通過：

- 檢查程式（桌機、模擬的 iPhone 13、375 與 320 px）：頁面 117 項，SA10、SA11 的細項 58 項。兩堂課回 200、從 `/curriculum` 連得到、範例圖都有文字版、各有 3 個建圖練習與 10 題測驗、程式可以切換四種語言、SA10 的狀態圖可以逐一送出事件；`/learn` 寫 362 堂；沒有水平捲動與 console 錯誤。
- 沒有改的課同時檢查：SA06–SA09、MIS04、MIS08、UX02、DSY11 的編輯器照舊；首頁、`/curriculum`、SA01、F03、ML01 不下載編輯器。
- E2E（對正式網站，桌機與手機）：16 項通過。SA10、SA11 的六個建圖練習都只用鍵盤做到參考圖並通過檢查。
- 沒有涵蓋：Firefox、WebKit、螢幕閱讀器與真機。

### ML-4：機器學習島 ML11–ML13（2026-12-12，`ml/7-decision-trees`，疊在 ENG-ML4a `5c0478d`，+3）

- 三堂課：ML11 決策樹（沒有 Python）、ML12 Bagging 與隨機森林、ML13 梯度提升；批次 98。沒有新的能力、活動或引擎階段。
- 改到的既有測試：列舉課程的 `curriculum`、`python-capability`、`world-paths`、路由快照與 `e2e/phone-controls` 加上三堂課，沒有放寬。
- 課文裡瀏覽器互動的數字由 `src/lib/ml/tree.ts` 獨立重算核對過；12 個 Python 範例與 6 題程式練習由 `tests/python-science.test.ts` 實際執行（最慢的一題本機約 9–12 秒，每項上限 30 秒）。
- 結果（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）。
  - **Vitest**（含科學環境的 Python）：230 個檔案、7123 passed／10 skipped／0 failed。
  - **Production build** 通過，403 頁。初始 JavaScript：和 `5c0478d` 相比，既有的 400 頁檔案雜湊全部相同（單一入口生效，+0 B）；和 main `77e3b14` 相比，360 個課程頁各 −645 B，其餘 37 頁位元組數相同。
  - **洩題掃描**：建置輸出與 `origin/main..HEAD` 都是 clean（後者在 commit 之後再跑一次）。
  - **E2E**（桌機與 iPhone 13，Chromium，2 個 worker；`ml-lessons`、`phone-controls`、`curriculum`、`navigation`、`island-interactions`、`regional-world`、`home-databases`、`case-analysis`、`model-diagram`）：467 passed／14 skipped／**1 failed**。
  - 失敗的一項和 ML-4 無關：`model-diagram` 的 SA09（桌機）量到 `sa09-x-reserve` 的「預約紀錄」與「+ 排定順位()：int」超出方框。它時過時不過；單獨重跑同一項（桌機，1 個 worker，各 6 次），main `77e3b14` 的建置失敗 4 次，`5c0478d` 失敗 1 次，ML-4 失敗 0 次。另一輪 ML-4 單獨重跑 3 次失敗 2 次。沒有修改這項測試，原因還沒查，交給系統分析線。
  - 三堂課在 1280、375、320 px 沒有水平捲動、沒有 console 訊息；CPU 降速 6 倍時，199 次操作最慢 60 ms（上限 100 ms）。
- 併入 main `6872868`（SA-3a #187、UX-2 #189、ML-3 #192 之後，`ab6ffe7`，合併後 **373／520**）重跑一輪（隔離副本）；之後再併入 `8f74dad`（#193，治理文件與 `scripts/status-report.ts`），只重跑 TypeScript、ESLint 與進度文件的檢查：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；build 輸出與 `origin/main..HEAD` 的歷史洩題掃描乾淨。
  - 完整 Vitest（含科學 Python）235 檔，7269 passed／10 skipped／0 failed。
  - Production build 410 頁（多 ML11–ML13 三頁）；和 main `6872868` 的 build 相比，370 個課程頁的初始 JavaScript 各少 1,173 B，其餘 37 頁大小相同。
  - E2E（同前九個 spec，桌機 1440 與 iPhone 13，Chromium）：495 passed／14 skipped／**1 failed**。失敗的是 `model-diagram` 的 SA11（桌機）：`sa11-x-inversion` 的圖上文字量到「超出方框」。
  - 這項時過時不過：緊接著在 ML-4 的建置單獨重跑（連同 SA09），18 次失敗 2 次（SA11 的 `sa11-x-segregation`）；之後 84 次全部通過。main `6872868` 的建置重跑 108 次全部通過，所以**這次沒有在 main 上重現**；同一個檢查（SA09）先前在 main `77e3b14` 的建置失敗過（見上）。原因還沒查明。ML-4 沒有改到建模圖的程式或 SA 的課；這個 spec 由 SA 線處理，這裡沒有修改它。
  - 三堂課在 1280、375、320 px 沒有水平溢出與主控台訊息；Chromium 降速 6 倍時，199 次互動最慢 66 ms（預算 100 ms）。
- **CI 的 `ml-python` 失敗**（run 48848084651，`83fb7d9`）：`ml12-e-forest` 的「max_features= 2」袋外 0.795 → 0.805，`ml12-e-steady` 的森林最低 0.806 → 0.805、一致 60.0% → 59.9%。原因：scikit-learn 的 Gini 分數 `−n右 × g右 − n左 × g左`，ARM 的建置併成一次捨入（反組譯看得到 `fmsub`），x86 分兩次；同分的切法因此選得不同。在本機把這個分數換成 x86 的寫法，重跑得到的正是 CI 的數字。修正見 `25647e6`：改 ML12 兩個範例與 ML13 的 `ml13-e-stages`、`ml13-x-choose` 一組測資，課文與檢查一起改，沒有放寬比對。ML12、ML13 的每個程式在三種捨入寫法下輸出都相同；ML13 另在目標值差 10⁻¹³ 下重跑 30 次不變；ML04 的 k-NN 同距離不會改變投票。規則寫進 [ML1B](../curriculum/ML1B_SCIENTIFIC_PYTHON.md) §3。
- 修正並併入 main `7697ca5`（FIX-SELECT #195）之後重跑（隔離副本）：TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；進度文件是最新的；完整 Vitest（含科學 Python）236 檔，7272 passed／10 skipped／0 failed；build 410 頁，輸出的洩題掃描乾淨；E2E（`ml-lessons`、`phone-controls`、`select-height`、`curriculum`，桌機與 iPhone 13，Chromium）253 passed／1 skipped／0 failed。其他五個 spec 沒有重跑：這次只改了 ML12、ML13 的課文與程式，以及 main 的選單樣式。
- 沒有涵蓋：真機、Firefox、WebKit、螢幕閱讀器。

### ENG-ML4a：決策樹引擎 ME3 與單一延後載入入口（2026-12-12，`ml/7-decision-trees`，疊在 ML-3 `c5c11dd`，+0）

- 新增 `src/lib/ml/tree.ts`、決策樹與集成探索器（[ML4A_TREE_EXPLORER](../curriculum/ML4A_TREE_EXPLORER.md)），以及 ML 探索器的單一延後載入入口（同文件 §7）。
- 新增的測試：`ml-tree`、`tree-explorer-dom`、`ml-lazy`（`ml-lazy.tsx` 只能載入入口；探索器的樣式都由入口帶）；`python-science` 加上和 scikit-learn 的比對；`e2e/ml-lessons` 每堂課加一項：關掉 JavaScript 時探索器已經有樣式。
- 單一入口的結果（隔離副本，`LOGIC_ISLAND_REGIONAL_WORLD=1`，400 頁）：
  - 初始 JavaScript 和 main `77e3b14` 相比：360 個課程頁各 **−645 B**（改之前是 +1,114 B，也就是少了 1,759 B）；其餘 37 頁位元組數相同，但打包工具把框架模組換到另一個共用檔，所以檔案雜湊不同。
  - 之後新增探索器只會加大 `ml-entry` 的檔案（4.8 KB），非機器學習課不再變大。
  - 機器學習課的代價：探索器可以操作的時間，慢速 4G（延遲 150 ms、1.6 Mbps、CPU 降速 4 倍）從約 5.7–5.9 秒變成約 5.8–6.0 秒，晚 60–210 ms；快速網路晚 10–30 ms。傳輸量沒有變多（少 5–13 KB）。
  - TypeScript、ESLint（改到的檔案）0 個錯誤；相關的 13 個 Vitest 檔 295 passed；E2E（桌機與 iPhone 13，Chromium）`ml-lessons`、`phone-controls`、`curriculum` 201 passed／1 skipped／0 failed。
- 完整 Vitest、完整 E2E 與洩題掃描隨 ML-4 一起跑（上一節）；沒有涵蓋：真機、Firefox、WebKit。

### FIX-SELECT：選單在 WebKit 的高度（2026-12-12，`fix/select-height`，從 main `349cc5f` 開始，+0）

- **問題**（ML 線在 Playwright WebKit 量到，這裡重現）：有自己的框線或背景的 `<select>`，WebKit 會把它的 `min-height` 換成文字的高度，只認 `height`。`globals.css` 給所有選單 `height: 35px`，所以設計成 36–44 px 的選單變成 35 px；元件寫了 `height: auto` 的變成 20–27 px。Chromium 與 Firefox 沒有這個問題，文字欄位、按鈕等其他控制項在 WebKit 也沒有。
- **修正**：六個共用元件的樣式（個案練習板、建圖編輯器、網頁課的控制面板、devops、語言模型、機器學習）和一個行內樣式（`supply-explorer.tsx`），在選單上補上與 `min-height` 相同的 `height`。各元件原本的高度（36、40、44 px）不變，所以沒有改成一條全站規則；沒有用 `appearance: none`，下拉箭頭照舊；#163 的 16 px 規則沒有改。
- **防回歸**：
  - `tests/select-height.test.ts` 讀所有 CSS 與元件：給選單 `min-height` 的樣式，都要寫同樣的 `height`。修正前失敗，列出 8 條樣式與 1 個行內樣式。
  - `e2e/select-height.spec.ts`：每種元件一堂，在 Chromium 拿掉 `min-height`，選單的高度不能變。修正前 16 項全部失敗。
- **修正前後的實測**（367 堂＋12 個其他頁面，共 379 頁、2,753 個選單；桌機 1280、手機模擬 390）：

  | 引擎（Playwright） | 修正前低於 `min-height` | 修正後 | 其他改變 |
  |---|---|---|---|
  | Chromium | 0 | 0 | 沒有 |
  | Firefox | 0 | 0 | 沒有 |
  | WebKit | 2,651 個（97 堂，最矮 20 px） | 0 | 只有這 2,651 個的高度 |

  WebKit 另量 320 px，也是 0。
- 單元測試 6,618 項通過、0 失敗（另有 515 項略過）；TypeScript、ESLint 沒有錯誤。瀏覽器測試（Chromium，桌機與手機模擬；課綱、導覽、島嶼互動、個案分析、網頁課、手機控制項、建圖、機器學習與這次的新測試）659 項通過、9 項略過（功能旗標沒有開，或只在桌機跑）、0 失敗。
- **併入 main `8f74dad` 之後**（370 堂，多了 ML08–ML10）：三種引擎重量 382 頁、2,792 個選單，桌機與手機都是 0 個低於 `min-height`；瀏覽器測試（再加 llm、devops）687 項通過、9 項略過、0 失敗；TypeScript、ESLint 沒有錯誤。單元測試跑了兩次：
  - 第一次 6,664 項通過、**1 項失敗**：`tests/terminal-capability.test.ts` 的 KUB12 超過單項 5 秒的限制（5.27 秒）。單獨跑三次是 1.1–1.4 秒；失敗時這台機器同時有其他工作（平均負載約 13）。這個分支沒有改終端機的程式或 KUB12，但原因沒有另外證實；這一項在忙碌的機器上會碰到 5 秒的限制。
  - 第二次 6,665 項全部通過（551 項略過）。這次機器較空（結束時平均負載約 3），全部跑完 289 秒；第一次是 455 秒。
- **沒有涵蓋**：WebKit 的結果只代表 Playwright 的 WebKit 引擎，沒有在 Safari 或 iPhone 上驗證；也沒有用螢幕閱讀器。
- 另外看到、沒有改：`/learn/array`、`/learn/bfs`、`/learn/css-grid-playground`、`/learn/flexbox-playground` 共 11 個選單，手機上的字級小於 16 px，三種引擎都一樣；#163 的檢查只涵蓋課程頁。

### FIX-ORDER＋UX-2 的 Production 驗證（#189，2026-12-12，main `349cc5f`）

- Vercel 部署成功；`/curriculum` 顯示 367 堂、二十七座島。**DSY01–DSY12 全部通過，設計系統島結案。**
- repo 自己的瀏覽器測試直接跑 Production（桌機 1440 與 iPhone 13 模擬；DSY、UX、SA06、IXD09、IXD12、IXD14，含每個練習填入參考解答）：108 項，**107 通過、1 失敗**；DSY 的 58 項全過。
- 那一項失敗是 SA06 的手機測試：建圖練習按「檢查」沒有結果。同一項重跑 8 次都過。**原因沒有證實**，記在 [KNOWN_ISSUES](KNOWN_ISSUES.md) 的「水合之前的操作會遺失」。
- 四堂的清單與 IXD14 的空白列（桌機 1280 與 iPhone 13 模擬）10 項全過；UX05–UX09 的頁面、區域卡與課數 14 項全過，375、320 px 沒有水平溢出。
- 全課 console：367 堂，只有 FIX-DSY06 一節列出的 4 堂有訊息，數量相同。
- 沒有涵蓋：Firefox、WebKit、真機、螢幕閱讀器、`LOGIC_ISLAND_REGIONAL_WORLD=1`。

### ML-3：機器學習島 ML08–ML10（2026-12-11，`ml/6-batch-3`，疊在 ENG-ML3a `a70097a`，+3）

批次 95。發布 k-NN 最近鄰分類、邏輯迴歸、單純貝氏分類器；沒有新的能力、活動或引擎階段。內容與單元見 [MACHINE_LEARNING_ISLAND](../curriculum/MACHINE_LEARNING_ISLAND.md)。

- 改到的既有測試（同樣嚴格）：已發布的課與活動的清單（`curriculum`、`python-capability`、`world-paths`、`route-contract` 的快照）；`tests/support/python-checks/ML08`–`ML10`（17 個 Python 範例的 `assert`）；`e2e/phone-controls` 加上 ML08、ML10。`e2e/ml-lessons` 從課程目錄取得課程，自動涵蓋這三堂。
- 結果（隔離副本）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；完整 Vitest（含科學 Python）223 檔，6846 passed／10 skipped／0 failed；build 輸出的洩題掃描乾淨。
  - Production build（`LOGIC_ISLAND_REGIONAL_WORLD=1`）392 頁；和 ENG-ML2a 的 build 相比，349 個課程頁的初始 JavaScript 各多 528 B（和 ENG-ML3a 相同，課程沒有再增加），其餘 37 頁逐位元組相同。
  - E2E（桌機 1440 與 iPhone 13，Chromium）：`ml-lessons`、`phone-controls`、`curriculum`、`navigation`、`case-analysis`、`model-diagram`、`home-databases` 共 350 passed／4 skipped／0 failed。
  - 三堂課在 1280、375、320 px 沒有水平溢出與主控台訊息；Chromium 降速 6 倍時，220 次互動最慢 47 ms（預算 100 ms）。
- 併入 main `77e3b14`（UX-1、SA-2c、FIX-MATRIX、ML-2 之後，`f4facee`）重跑一輪（隔離副本）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；完整 Vitest（含科學 Python）227 檔，7057 passed／10 skipped／0 failed；build 輸出與 `origin/main..HEAD` 的歷史洩題掃描乾淨。
  - Production build 400 頁；和 main `77e3b14` 的 build 相比，360 個課程頁的初始 JavaScript 各多 528 B（來自 ENG-ML3a 的延遲載入入口），其餘 37 頁逐位元組相同。
  - E2E（桌機 1440 與 iPhone 13，Chromium）：前述七個加上 `island-interactions`、`regional-world` 共 424 passed／14 skipped／0 failed。
  - 三堂課在 1280、375、320 px 沒有水平溢出與主控台訊息；Chromium 降速 6 倍時，220 次互動最慢 49 ms（預算 100 ms）。
- 教材複核（2026-12-12，`f2fba5d`）：獨立的唯讀 agent 重算 ML08–ML10 的數值、答案與程式輸出，沒有錯的公式、測驗答案或輸出；修了四處小錯與三處說明。
- 併入 main `349cc5f`（SA-3a #187、GOV-CI-01 #190、UX-2 #189 之後，`c0f7eee`，合併後 **370／520**）重跑一輪（隔離副本）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；build 輸出與 `origin/main..HEAD` 的歷史洩題掃描乾淨。
  - 完整 Vitest（含科學 Python）231 檔，**7196 passed／10 skipped／1 failed**。失敗的是 `tests/world-review.test.tsx`「the release build」：超過 5 秒的時限，不是斷言失敗。這個檔案和本批無關；單獨重跑 3 次，9／9 通過，每次約 3 秒。沒有放寬時限，也沒有重跑整套。
  - Production build 407 頁；和 main `349cc5f` 的 build 相比，367 個課程頁的初始 JavaScript 各多 528 B，其餘 37 頁大小相同；多三頁（ML08–ML10）。
  - E2E（同前九個 spec，桌機 1440 與 iPhone 13，Chromium）：440 passed／14 skipped／0 failed。
  - 三堂課在 1280、375、320 px 沒有水平溢出與主控台訊息；Chromium 降速 6 倍時，220 次互動最慢 50 ms（預算 100 ms）。
- Firefox 與 WebKit（Playwright 的建置）：`ml-lessons`、`phone-controls` 的 ML 項目都通過，見 [CROSS_BROWSER_ACCEPTANCE](../planning/CROSS_BROWSER_ACCEPTANCE.md) §7。
- 沒有涵蓋：真機。

### ENG-ML3a：分類引擎 ME2 與 classification-explorer（2026-12-11，`ml/5-classification-explorer`，疊在 ML-2 `34d5c3e`）

機器學習島的第三個引擎階段（+0，已發布 352）：k-NN、邏輯迴歸、softmax、單純貝氏。規格與作者指南見 [ML3A](../curriculum/ML3A_CLASSIFICATION_EXPLORER.md)。

- 新測試：`tests/ml-classification.test.ts`（距離、同票、數詞與平滑的手算；梯度為 0 的最佳點；亂數欄使準確率下降；查詢與檢查）；`tests/classification-explorer-dom.test.tsx`（兩個探索器的十二種檢視）；`tests/python-science.test.ts` 加 11 項，機率、係數、準確率、交叉熵、每個詞的機率和鎖定版本的 scikit-learn 相同。
- 改到的既有測試（同樣嚴格）：`ml-engine`（決定性掃描加入兩個新檔案）、`ml-capability`（活動清單與訊息、新增一項）、`e2e/ml-lessons`（也涵蓋新的探索器，隨 ML-3 的課生效）。座標圖、滑桿、種子欄與探索器外框從 `regression-explorer.tsx` 搬到 `ml-parts.tsx`，迴歸探索器的測試沒有改。
- 結果（隔離副本）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；完整 Vitest（含科學 Python）223 檔，6821 passed／10 skipped／0 failed；build 輸出的洩題掃描乾淨。
  - Production build（`LOGIC_ISLAND_REGIONAL_WORLD=1`）389 頁；和 ENG-ML2a 的 build 相比，349 個課程頁的初始 JavaScript 各多 528 B（約 2.8 MB 未壓縮，多的是延後載入的入口），其餘 37 頁逐位元組相同。
  - E2E（桌機 1440 與 iPhone 13，Chromium）：`ml-lessons`、`phone-controls`、`curriculum`、`navigation`、`case-analysis` 共 311 passed／3 skipped／0 failed。
  - 探索器另以隔離副本裡的臨時頁面檢查（沒有提交）：每種檢視在 1280、375、320 px 沒有水平溢出與主控台訊息；Chromium 降速 6 倍時，155 次互動（含最重的情形：200 列、k ＝ 50）最慢 80 ms（預算 100 ms）。
- 沒有涵蓋：真機、Firefox、WebKit；課程頁上的 E2E（還沒有課使用，隨 ML-3 加上）。

### FIX-ORDER＋UX-2 併入 main 之後（#189，2026-12-12，main `ab60ab0`，`432829a`）

兩批依 coordinator 的安排在同一個 PR 合併，commit 分開。併入 ML-2（#188）、MD5 與 SA-3a（#187）之後是 **367／520**，27 座島；衝突只在文件與進度資料，兩邊都保留。在隔離副本重跑全部檢查：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：229 檔、**6613 passed／0 failed／515 skipped**。略過的是 Java 434 項、科學 Python 72 項（CI 會執行這兩種）、私有題庫 9 項。
- Production build 399 個 HTML。初始 JavaScript（gzip）：`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，課程頁 932,704 B。
- E2E（同 UX-2 的 8 個 spec，桌機 1440 與 iPhone 13）：**633 passed／9 skipped／0 failed**。
- 只在副本的補充檢查：UX01–UX09 的渲染矩陣 72 次、四堂的清單與 IXD14 空白列、9 堂課的圖表文字、375 px 與 320 px 各 367 堂課（5359 個控制項全部不小於 16 px、沒有水平溢出）、367 堂課的 console 掃描（只有 FIX-DSY06 一節列出的 4 堂有訊息，數量相同），全部通過。
- 洩題掃描：`.next` 與 `origin/main..432829a` 的歷史，都沒有私有題目的內容。
- 沒有涵蓋的項目與下面 UX-2 一節相同。

### UX-2：UX 研究島 UX05–UX09（2026-12-11，批次 97，`ux/2-batch`，接在 FIX-ORDER 之後，+5）

在這個分支上已發布 357 → 362／520（排在前面的 PR 合併之後會再變），UX 研究島 9／15。沒有新的能力、活動或引擎階段。在隔離副本驗證（`47766a6`，main `536ba53` 加上 FIX-ORDER 與本批）：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：226 檔、**6510 passed／0 failed／490 skipped**。略過的是 Java 425 項、科學 Python 56 項（CI 會執行這兩種）、私有題庫 9 項。
  - 第一次跑有 1 項失敗：`world-paths` 預期 `requirements-board` 也屬於 UX 研究島。UX08 是最後一堂以它列大綱的 UX 課，發布時的活動是 `case-analysis`（同 UX03），所以改了預期，再跑完整一次。
- Production build 394 個 HTML（FIX-ORDER 389）。初始 JavaScript（gzip）和 FIX-ORDER 相同：`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，課程頁 932,710 B。
- E2E（`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`、`phone-controls`、`model-diagram`、`ml-lessons`，桌機 1440 與 iPhone 13）：**613 passed／9 skipped／0 failed**。五堂的每個練習，起始內容不通過，只用鍵盤填入參考解答後通過；320、375、390 px 的每個控制項都在畫面之內。
- 看截圖時發現並修正：長條圖只有兩條時，SVG 比「數值軸從 … 開始，不是從 0 開始」的說明窄，那句話被切掉。UX05 的圖切掉 64 px，**已發布的 IXD12 週報草稿的圖切掉 57 px**。`src/lib/case/chart.ts` 的寬度改成放得下說明，圖本身不變；`tests/case-chart.test.tsx` 加一項（修正前失敗）。修正後，9 堂有圖的課，圖裡的每一段文字都在框內。
- 只在副本的補充檢查（不提交）：
  - 渲染矩陣：UX01–UX09 × 桌機 1440／手機 320、375、390 × 淺色／深色，共 72 次，console 與 page error 0、字面 Markdown 0、水平溢出 0。
  - 完成流程（桌機）：九堂全對、讀完，重新整理後保留「已完成」，島的進度顯示 9／9 與 6 堂規劃中。
  - 全課 console 掃描（362 堂，桌機 1280）與 iPhone 13 的 6 堂（UX05–UX09、IXD12）：只有 FIX-DSY06 一節列出的 4 堂有訊息，數量相同。
  - 字級：375 px 與 320 px 各量 362 堂課，5202 個控制項全部不小於 16 px，沒有一頁水平溢出。
- 洩題掃描：`.next` 與 `origin/main..47766a6` 的歷史，都沒有私有題目的內容。私有題庫只讀取。
- 沒有涵蓋：`LOGIC_ISLAND_REGIONAL_WORLD=1` 的 build 與 E2E、Firefox、WebKit、真機、螢幕閱讀器。自動化檢查不等於符合無障礙規範。手機上決策表的欄位很窄，文字一行一個字；這是既有元件的樣子，這一批沒有改。

### FIX-ORDER：排序練習的清單不再照答案排列（2026-12-11，`fix/order-lists`，從 main `536ba53` 開始，+0）

- **清單**：SA06、IXD09、IXD12、DSY08 的排序練習，上方情境的清單就照正確的順序列，照抄就能通過。清單改成和練習的起始順序一樣；IXD09 的說明補一句「下面的清單沒有照畫面的順序列」。四堂的版本升為 1.0.1，題目、解答與判定沒有改。
- **空白列**（`case-board.tsx`）：按「檢查」之後整題還沒通過時，整列空白又沒有被點名的列寫「未作答」，不再標成通過的綠框。整題通過之後，本來就不用填的空白列照舊標成通過。
- **防回歸**：新增 `tests/case-order-lists.test.ts`（每一個已發布的排序練習：把情境的清單照抄，不能通過），`case-board-dom` 加一項。修正前先跑，正好失敗 5 項（四堂的清單與空白列）。
- **結果**（隔離副本，`3115de2`）：
  - TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；兩份進度文件 `--check` 都是最新。
  - Vitest 完整：226 檔、**6504 passed／0 failed／490 skipped**（略過的是 Java 425 項、科學 Python 56 項，這兩種 CI 會執行，以及私有題庫 9 項）。
  - Production build 389 個 HTML，初始 JavaScript 與 main 相同。
  - E2E（`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`、`phone-controls`、`model-diagram`、`ml-lessons`，桌機與手機）：**603 passed／9 skipped／0 failed**。
  - 四堂的清單、IXD14 的空白列與九堂的矩陣練習（桌機 1440 與 iPhone 13）28 項全過；13 堂 console 0 個錯誤。
  - 洩題掃描：`.next` 與 `origin/main..3115de2` 的歷史，都沒有私有題目的內容。
- 沒有涵蓋：`LOGIC_ISLAND_REGIONAL_WORLD=1` 的 build 與 E2E（沒有改到那部分）、Firefox、WebKit、真機、螢幕閱讀器。

### FIX-MATRIX 的合併與 Production 驗證（#186，2026-12-11，main `536ba53`）

- 受影響的九堂（UI15、IXD14、CLD01、DSY06、DSY12、CLD05、DSY05、IXD02、DSY07；桌機 1280 與 iPhone 13 模擬）18 項全過：空白按「檢查」，上方的規則與檢查結果的文字，和合併前測過的版本完全相同；原本的寬度、375、320 px 沒有水平溢出；console 0 個錯誤。
- `/curriculum` 顯示 357 堂。
- 沒有涵蓋：在 Production 上填完練習（由副本的 E2E 涵蓋）、Firefox、WebKit、真機。

### SA-3a：SA10 UML 活動圖與狀態圖、SA11 物件導向設計原則（2026-12-11，批次 96，`sa/3a-behavior-principles`，接在 ENG-MD5 之後）

- **兩堂課**（+2；系統分析與設計島 9 → 11／20）：都是 `model-diagram` ＋ `program-code`。SA10 是第一堂用到 MD5 的課。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §25，課程內容在 [SYSTEMS_ANALYSIS_ISLAND](../curriculum/SYSTEMS_ANALYSIS_ISLAND.md)。
- **引擎的兩處小修正**（SA0 §25.2）：狀態圖的轉移文字會疊在一起、看不到，現在每條各有一列；活動圖的「同名元素」改標為本課的規則（UML 允許）。兩處都只影響還沒有課用過的圖：BPMN、DFD 與活動圖各 2,000 張亂數的圖，排版和修正之前完全相同。
- **改到的既有測試**：列舉課程的測試與路由快照加上 SA10、SA11，沒有放寬；`model-activity` 的規則範圍隨修正改變；`e2e/model-diagram.spec.ts` 的鍵盤建圖多了守衛、動作與忽略的事件，文字重疊的檢查擴大到活動圖與狀態圖。新的測試：狀態圖的文字不碰到別的文字、狀態與線（修正之前會失敗）；只用鍵盤對狀態圖送出事件。
- **結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，JDK 在 PATH；基準是 ENG-MD5 的 `73c940d`，已發布 357）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）。
  - **完整 Vitest**（6 個 worker）：226 個檔案：6,993 項通過、65 項跳過（私有題庫 9、科學 Python 56，後者由 CI 的 `ml-python` 執行）、0 項失敗。這一次跑在上述 SA10 規則順序的一行修正之前；修正之後重跑相關的 5 個檔案，294 項通過。兩堂課的程式在 C++、Java、Python 與 JavaScript 都實際執行過。
  - **Production build**：396 個 HTML（基準 394，多的是兩堂新課）；390 頁的課文逐位元組相同，另外 4 頁（`/curriculum`、`/learn`、`/regions/cs`、404）只差在課數。每一頁初始 JavaScript 的位元組數與基準相同；延後載入的編輯器 chunk 由 175,690／53,809 變成 176,838／54,210 位元組（原始／gzip）。
  - **E2E**（桌機＋手機 Chromium，2 個 worker；`model-diagram`、`case-analysis`、`curriculum`、`phone-controls`、`island-interactions`、`navigation`）：323 項通過、9 項跳過（既有的條件跳過）、0 項失敗。兩堂課的六個建圖練習都只用鍵盤從起始圖做到參考圖並通過檢查。
  - **前兩次 E2E 沒有通過，原因都查明**：第一次的失敗是測試把分叉與匯合「寫在粗線下面的名稱」當成超出方框（只讓粗線不套用這一項，方框照舊檢查）；同時從截圖看到上面的文字重疊，所以中途停下來先修，沒有跑完。第二次跑完，桌機與手機各一項失敗，是 SA10 一張示範錯誤的圖列出規則的順序和測試要求的不同（改課文的順序，測試不變）。
  - 私有題庫洩漏掃描（`origin/main..HEAD`）：沒有找到私有題目的內容。
  - 瀏覽器檢查（1280、375、320 px）：兩頁都沒有水平捲動與 console 錯誤，範例圖都有文字版，選單與輸入框至少 16 px。
- **SA-3a 與 ENG-MD5 一起在 #187 合併；合併 main `77e3b14`（#188 ML-2、#186 FIX-MATRIX，已發布 360 → 362）之後全部重跑**（隔離副本，同樣的設定；合併提交 `e80f8e7`，衝突只有文件、進度資料與一則測試的註解，程式沒有衝突；基準是 main `77e3b14`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）；完整 Vitest（6 個 worker）227 個檔案：7,021 項通過、81 項跳過（私有題庫 9、科學 Python 72，後者由 CI 的 `ml-python` 執行）、0 項失敗。
  - Production build：399 個 HTML（main 是 397，多的是兩堂新課）；393 頁的課文逐位元組相同，另外 4 頁（`/curriculum`、`/learn`、`/regions/cs`、404）只差在課數。每一頁初始 JavaScript 的位元組數和 main 相同（gzip 差 2–3 位元組）；延後載入的編輯器 chunk 由 148,272／46,334 變成 176,838／54,210 位元組（原始／gzip）。
  - E2E（上面六個檔案加上 `ml-lessons`，2 個 worker）：355 項通過、9 項跳過（既有的條件跳過）、0 項失敗。
  - 兩堂新課的瀏覽器檢查（1280、375、320 px）58 項通過；兩個進度文件 `--check` 通過；洩題掃描（`origin/main..HEAD`）乾淨。
- **沒有做**：Firefox、WebKit、螢幕閱讀器與真機。

### ENG-MD5：`model-diagram` 的活動圖與狀態圖（MD5）（2026-12-11，`sa/md5-engine`，接在 SA-2c 之後）

- **只有引擎與文件，沒有課**（+0）：UML 活動圖（和 BPMN 共用流程檢查，各用自己的用語）與狀態圖（事件、守衛、動作、忽略的事件、執行事件序列、狀態表、逐一送出事件）的型別、規則、斷言、排版、繪製與結構化編輯器。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §24。SA10 從「等引擎」變成「可以撰寫」，沒有發布。
- **改到的既有測試**（同樣嚴格，清單在 SA0 §24.2）：階段清單多了 MD5、「還沒建」的例子改成 MD6、`SA_SHAPES` 裡還沒寫的列是 SA10、一則驗證訊息的文字。
- **BPMN 不變**：同樣的 4,000 張亂數 BPMN 圖，規則的結果、訊息與文字版和 main 完全相同；沒有元素連到自己的 1,108 張，排版也完全相同（BPMN 的編輯器不提供連到自己的關係）。
- **測試抓得到錯誤**：逐一改壞新程式的 25 個地方（例如守衛不成立也放行、少算一條流入、把合併與匯合對調），新測試都會失敗。
- **結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，JDK 在 PATH；基準是 SA-2c 的 `fee3242`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）。
  - **完整 Vitest**（6 個 worker）：224 個檔案：6,834 項通過、14 項跳過（既有）、0 項失敗。
  - **Production build**：384 個 HTML，看得見的內容全部相同；6 頁（有模型編輯器的 SA06–SA09、MIS04、MIS08）只差在多一個編輯器樣式檔的連結，CSS 的規則沒有增減。每一頁初始 JavaScript 的位元組數相同；延後載入的編輯器 chunk 由 46,334 變成 53,800 位元組（gzip）。
  - **E2E**（桌機＋手機 Chromium，2 個 worker）：295 項通過、9 項跳過（既有的條件跳過）、0 項失敗（`model-diagram`、`case-analysis`、`curriculum`、`phone-controls`、`island-interactions`、`navigation`）。
  - **瀏覽器預覽**（隔離副本裡暫時把兩張圖與練習放進 SA09，沒有提交）：1440 與 375 px 沒有水平溢出與 console 錯誤，只用編輯器的控制項做出參考圖並通過檢查。
  - 之後只改了一處：送出的事件清單恢復編號。改完重跑模型的 13 個測試檔（391 項通過）、TypeScript、ESLint 與 build（頁面內容與初始 JavaScript 同上），沒有重跑完整的 Vitest 與 E2E。
- **合併 main `43aa305`（#184 SA-2、#183 UX-1、#182 ENG-ML2a、#185 FIX-ML03、#178 GOV-01，已發布 357）之後全部重跑**（隔離副本，同樣的設定；合併提交 `c221d02`，衝突只有 SA0 一處，程式沒有衝突；基準是 main `43aa305`）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）；完整 Vitest（6 個 worker）226 個檔案：6,955 項通過、65 項跳過（私有題庫 9、科學 Python 56，後者由 CI 的 `ml-python` 執行）、0 項失敗。
  - Production build：394 個 HTML，和 main 相同；看得見的內容全部相同，386 頁正規化之後逐位元組相同，另外 8 頁（有模型編輯器的 SA06–SA09、MIS04、MIS08、UX02、DSY11）只差在 `<head>` 多一個編輯器樣式檔的連結。打包重新分檔：模型編輯器與 `webcode-next` 的樣式離開共用檔，CSS 的規則沒有增減，其他頁面的樣式少約 2.7 KB；FE10 與 FE15 的 Next 面板在 iPhone 13 模擬下的樣式和 main 相同。每一頁初始 JavaScript 的位元組數相同；延後載入的編輯器 chunk 由 148,272／46,334 變成 175,690／53,809 位元組（原始／gzip）。
  - E2E（同樣六個檔案，2 個 worker）：317 項通過、9 項跳過（既有的條件跳過）、0 項失敗。兩個進度文件 `--check` 通過；洩題掃描（`origin/main..HEAD`）乾淨。
- **沒有做**：E2E 的 `model-diagram.spec.ts` 還不會選守衛與動作、勾忽略的事件、送出事件（要等 SA10）；Firefox、WebKit、螢幕閱讀器與真機。

### ML-2：機器學習島 ML05–ML07（2026-12-11，`ml/4-batch-2`，疊在 ENG-ML2a `c02f4b4`，+3）

批次 94。發布線性迴歸、過擬合與欠擬合、正則化；沒有新的能力、活動或引擎階段。內容與單元見 [MACHINE_LEARNING_ISLAND](../curriculum/MACHINE_LEARNING_ISLAND.md)。

- 改到的既有測試（同樣嚴格）：已發布的課與活動的清單（`curriculum`、`python-capability`、`world-paths`、`route-contract` 的快照）；`tests/support/python-checks/ML05`、`ML07`（每個 Python 範例的 `assert`）；`e2e/phone-controls` 加上 ML05。`e2e/ml-lessons` 從課程登錄表取課，自動涵蓋三堂新課。
- 找到並修正：ML06 的學習曲線（160 列）把次數拉到 12 時，Chromium 降速 6 倍要 143 ms，超過 100 ms 的預算。多項式的最小平方原本替每一個次方欄算平均與標準差，但沒有用到；改成需要時才算，降到 79–82 ms。修正前後的擬合、誤差與學習曲線逐位元組相同（六種次數的雜湊比對）。
- 內容核對：三堂課引用的數字由作者檢查，再由主導者以引擎另外重算（包含種子 1–20 的說法）；ML05、ML07 的 10 個範例與 6 題參考解答以鎖定版本的套件實際執行，兩種雜湊種子輸出相同。
- 結果（隔離副本）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；完整 Vitest（含科學 Python）221 檔，6769 passed／10 skipped／0 failed；效能修正之後，相關的 7 檔重跑 222 passed／1 skipped／0 failed。
  - Production build（`LOGIC_ISLAND_REGIONAL_WORLD=1`）389 頁，比 ENG-ML2a 多三堂課；原有 386 頁的初始 JavaScript 大小全部相同（效能修正之前逐位元組相同，之後只有延後載入的檔名改變）。build 輸出的洩題掃描乾淨。
  - E2E（桌機 1440 與 iPhone 13，Chromium）：`ml-lessons`、`phone-controls`、`curriculum`、`navigation`、`island-interactions`、`regional-world`、`home-databases` 共 256 passed／14 skipped／0 failed；效能修正並重新建置後，`ml-lessons` 重跑 30 passed／0 failed。
  - 三堂課在 1280、375、320 px 沒有水平溢出與主控台訊息；降速 6 倍時 88 種互動最慢 82 ms。
- **合併 main `536ba53`（#182 ENG-ML2a、#185 FIX-ML03、#183 UX-1、#184 SA-2c、#186 FIX-MATRIX，已發布 357）之後全部重跑**（隔離副本，合併提交 `c8b8d0f`，已發布 357 → 360）：
  - 衝突：五份文件與進度資料、`tests/world-paths.test.ts` 的註解，兩邊都保留；進度文件由腳本重新產生。程式沒有衝突。
  - 科學 Python 的數字探測（#185）：ML05、ML07 有程式會印出正負號隨 CPU 改變的 0，已改用 `z` 格式；ML05 另有一個不會變的 0（均方誤差）列入 `tests/support/python-zeros.ts`。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；完整 Vitest（含 Java 與科學 Python）225 檔，6980 passed／10 skipped／0 failed。
  - Production build（`LOGIC_ISLAND_REGIONAL_WORLD=1`）397 頁（main 394）；原有 394 頁的初始 JavaScript 大小全部相同。洩題掃描（`.next` 與 `origin/main..HEAD`）乾淨。
  - E2E（桌機 1440 與 iPhone 13，Chromium）：`ml-lessons`、`phone-controls`、`curriculum`、`navigation`、`island-interactions`、`regional-world`、`home-databases`、`case-analysis`、`model-diagram` 共 408 passed／14 skipped／0 failed。
  - 三堂課在 1280、375、320 px 沒有水平溢出與主控台訊息；降速 6 倍時 88 種互動最慢 96 ms（ML06 學習曲線的 12 次，預算 100 ms）。
- 沒有涵蓋：真機、Firefox、WebKit；三堂課的文字沒有請機器學習專家審閱。

### FIX-MATRIX：矩陣練習不再透露答案（2026-12-11，`fix/matrix-feedback`，從 main `3f23f8c` 開始，+0）

個案的矩陣練習有兩個地方會透露答案：按「檢查」的訊息寫出空白格在哪一欄；練習上方「檢查的規則」的文字寫出哪一格填什麼。

- **訊息**（`src/lib/case/check.ts`）：`cell` 規則不符合而那一格是空白時，只寫列名；填了東西的格子照舊寫「列 × 欄」。
- **規則的文字**：UI15、IXD14、CLD01、DSY06、DSY12、CLD05、DSY05 改成寫要檢查什麼、依哪一條原則，版本升為 1.0.1。IXD14、DSY06、DSY12、DSY05 有幾條 `cell` 規則改成等價的 `count` 規則，「常見錯誤」對應的規則名稱跟著改。IXD02、DSY07 的教材沒有改，只受訊息影響。
- **規則清單**（`case-board.tsx`）：幾條規則共用的文字只列一次。
- **通過或不通過的判定沒有變**：18 個矩陣練習，以修正前的引擎與規則對照修正後的引擎與規則，共 1,119,427 種填法（DSY05 是全部填法，其餘是參考解答、空白與常見錯誤各改任兩格，加上每個練習 20,000 種隨機填法），其中 77,541 種通過，判定 0 個不同，參考解答 0 個不同；訊息寫出空白格的次數由 406,940 變成 0。
- **防回歸**：新增 `tests/case-matrix-feedback.test.ts`（涵蓋每一個已發布的矩陣練習：訊息不寫出空白格、同一次檢查不重複同一句話；只有一種標記的矩陣，規則的文字不寫出必填的那一格），`case-analysis` 與 `case-board-dom` 各加一項。換回原本的引擎有 10 項失敗，換回原本的規則文字有 3 項失敗，換回原本的規則清單有 1 項失敗。
  - 有多種標記的矩陣，規則的文字由人工逐條看過，測試不檢查；CLD05 有三條照題目寫明的規則保留原文。SA05、IXD03 的題目本來就給了那幾格，列為例外並在測試裡寫明理由。
- **結果**（隔離副本，`0b34ba4`）：
  - TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；兩份進度文件 `--check` 都是最新。
  - Vitest 完整：225 檔、**6472 passed／0 failed／486 skipped**。略過的是 Java 421 項、科學 Python 56 項（CI 會執行這兩種）、私有題庫 9 項。
  - Production build 387 個 HTML，初始 JavaScript 與 UX-1 相同。
  - E2E（`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`、`phone-controls`、`model-diagram`、`ml-lessons`，桌機與手機）：**597 passed／9 skipped／0 failed**。
  - 九堂的矩陣練習（桌機 1440 與 iPhone 13）：空白按「檢查」，讀過規則與訊息；原本的寬度、375、320 px 沒有水平溢出；console 0 個錯誤。
  - 洩題掃描：`.next` 與 `origin/main..0b34ba4` 的歷史，都沒有私有題目的內容。
- **合併 main `43aa305`（#184 SA-2c，已發布 357）之後全部重跑**（隔離副本，`03ed2e6`）：只有本檔有衝突，兩邊的段落都保留；批次 92 補上合併的 commit `3f23f8c`。
  - TypeScript 通過；ESLint 0 個錯誤（12 個警告）；Vitest 完整 225 檔、**6484 passed／0 failed／490 skipped**（比合併前多略過 4 項，是 SA08 的 Java，CI 會執行）。
  - Production build 389 個 HTML，初始 JavaScript 與合併前相同（課程頁 gzip 差 1 位元組）。
  - E2E（同上八個檔，桌機與手機）：**603 passed／9 skipped／0 failed**；九堂的矩陣練習 18 項全過，console 0 個錯誤；洩題掃描（`.next` 與 `origin/main..03ed2e6`）沒有私有題目的內容。
- 沒有涵蓋：`LOGIC_ISLAND_REGIONAL_WORLD=1` 的 build 與 E2E（沒有改到那部分）、Firefox、WebKit、真機、螢幕閱讀器。

### SA-2 的合併與 Production 驗證（#184，2026-12-11，main `43aa305`）

Vercel 在 `43aa305` 部署完成之後，對正式網站（只讀取）檢查，全部通過：

- 檢查程式（桌機 1280 與模擬的 iPhone 13）92 項：SA08、SA09 回 200、從 `/curriculum` 連得到、範例都有文字版、各有 3 個建圖練習與測驗、「UML 的規定」與「本課的規則」分開寫、SA09 有「依情境展開」、SA08 的程式可以切換四種語言；`/learn` 寫 357 堂；SA06、SA07、MIS04、MIS08、DSY11 的編輯器照舊，SA01、F03、ML01、首頁與 `/curriculum` 不下載編輯器；手機沒有水平捲動；沒有 console 或頁面錯誤。第一次執行有 3 項沒通過，都是檢查程式寫錯（沒有去掉 React 的註解；手機上循序圖以文字版顯示，卻去數圖），改正後通過。
- E2E（`model-diagram` 與 `curriculum` 的 8 項測試 × 桌機與手機，同一個提交）：16 項通過。SA08、SA09 的六個建圖練習在正式網站上都只用鍵盤從起始圖做到參考圖並通過檢查。
- 沒有涵蓋：Firefox、WebKit、螢幕閱讀器與真機。

### UX-1 的合併與 Production 驗證（#183，2026-12-11，main `3f23f8c`）

- UX01–UX04（桌機 1280 與 iPhone 13 模擬）：四頁都是 200，標題正確；每頁五個「檢查」按鈕按下後都寫出還有幾項不符合，沒有一個顯示通過；原本的寬度、375、320 px 都沒有水平溢出；console 0 個錯誤。
- `/curriculum` 顯示 355 堂、二十七座島；`/regions/design` 的 UX 研究島卡片顯示 4 堂已開放。
- 全課 console 掃描（355 堂，桌機）：只有預期清單的 4 堂有訊息，數量相同（WEB03 6、MOB08 1、MOB13 4、IXD04 1）。iPhone 13 掃描 UX01–UX04、DSY11 與那 4 堂，結果相同。
- 沒有涵蓋：在 Production 上填完練習或測驗（由副本的 E2E 涵蓋）、Firefox、WebKit、真機。

### SA-2c：SA08 UML 類別圖、SA09 UML 循序圖（2026-12-11，`sa/2c-class-sequence`，接在 ENG-MD4 之後）

- **兩堂課**（+2；系統分析島 7 → 9）：SA08（`model-diagram` ＋ `program-code`，第一堂程式課配建模練習）、SA09（`model-diagram`）。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §23，課程內容在 [SYSTEMS_ANALYSIS_ISLAND](../curriculum/SYSTEMS_ANALYSIS_ISLAND.md)。
- **引擎的兩處小修正**（SA0 §23.2）：片段裡才回覆的呼叫不再報兩次；加完最後一個成員之後焦點留在表單裡。沒有任何圖由通過變成不通過，或反過來。
- **改到的既有測試**：列舉課程的測試與路由快照加上 SA08、SA09，沒有放寬；`e2e/model-diagram.spec.ts` 的鍵盤建圖多了成員、可見性、多重性、訊息順序、片段與操作數。
- **結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，JDK 在 PATH）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）。
  - **完整 Vitest**（6 個 worker）：221 個檔案：6,760 項通過、14 項跳過（既有）、0 項失敗。
  - **Production build**：384 個 HTML（main 是 382，多的是兩堂新課）；378 頁的課文逐位元組相同，另外 4 頁（`/curriculum`、`/learn`、`/regions/cs`、404）只差在課數。每一頁初始 JavaScript 的位元組數與 main 相同；延後載入的編輯器 chunk 是 148,272／46,334 位元組（原始／gzip，大多是 MD4）。
  - **E2E**（桌機＋手機 Chromium，2 個 worker；`model-diagram`、`case-analysis`、`curriculum`、`phone-controls`、`island-interactions`、`navigation`）：295 項通過、9 項跳過（既有的條件跳過）、0 項失敗。SA08、SA09 的六個建模練習都只用鍵盤建出參考圖並通過檢查。
- **合併 main `6e9da32`（#179 ML-1、#180 DSY-4、#181 ENG-MD4，已發布 351）之後重跑**（隔離副本，同樣的設定；合併提交 `7672092`，批次 93，已發布 351 → 353）：
  - 衝突：兩份課程文件與五個列舉課程的測試（含 `e2e/model-diagram.spec.ts`），兩邊新增的課（ML01–ML04、DSY11、DSY12 與 SA08、SA09）全部保留；進度文件由腳本重新產生。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）；完整 Vitest（6 個 worker）221 個檔案：6,766 項通過、42 項跳過（私有題庫 9、科學 Python 33）、0 項失敗。
  - Production build：390 個 HTML（main 是 388，多的是兩堂新課）；384 頁的課文逐位元組相同，另外 4 頁（`/curriculum`、`/learn`、`/regions/cs`、404）只差在課數。每一頁初始 JavaScript 的位元組數與 main 相同；延後載入的編輯器 chunk 由 148,177／46,304 變成 148,272／46,334 位元組（原始／gzip）。
  - E2E（同樣六個檔案，2 個 worker）：305 項通過、9 項跳過（既有的條件跳過）、0 項失敗。洩題掃描（`origin/main..HEAD`）乾淨；兩個進度文件 `--check` 通過。
- **合併 main `3f23f8c`（#178 GOV-01、#182 ENG-ML2a、#185 FIX-ML03、#183 UX-1，已發布 355）之後重跑**（隔離副本，同樣的設定；合併提交 `4571dbb`，已發布 355 → 357）：
  - 衝突：兩份課程文件、本檔、進度資料與四個列舉課程的測試（含 `e2e/model-diagram.spec.ts`），兩邊新增的課（UX01–UX04 與 SA08、SA09）全部保留；批次 93 補上 PR 編號；進度文件由腳本重新產生。程式沒有衝突。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）；完整 Vitest（6 個 worker）223 個檔案：6,881 項通過、65 項跳過（私有題庫 9、科學 Python 56，後者由 CI 的 `ml-python` 執行）、0 項失敗。
  - Production build：394 個 HTML（main `3f23f8c` 是 392，多的是兩堂新課）；388 頁的課文逐位元組相同，另外 4 頁（`/curriculum`、`/learn`、`/regions/cs`、404）只差在課數。每一頁初始 JavaScript 的位元組數與 main 相同。
  - E2E（同樣六個檔案，2 個 worker）：317 項通過、9 項跳過（既有的條件跳過）、0 項失敗。洩題掃描（`origin/main..HEAD`）乾淨；兩個進度文件 `--check` 通過。
- **沒有做**：Firefox、WebKit、螢幕閱讀器與真機。

### UX-1：UX 研究島 UX01–UX04（2026-12-11，批次 92，`ux/1-batch`，從 main `45e0ef9` 開始，+4）

已發布 351 → 355／520，開放的島 26 → 27，UX 研究島 4／15，數位設計群島 45／56。沒有新的能力、活動或引擎階段。在隔離副本驗證（#180 的 head `627325b` 加上本批；main `45e0ef9` 的樹與 `627325b` 相同）：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：220 檔、**6346 passed／0 failed／463 skipped**。略過的是 Java 421 項、科學 Python 33 項（CI 會執行這兩種）、私有題庫 9 項（本機副本和 CI 都沒有題庫）。新增 `tests/ux-capability.test.ts`。
- Production build 387 個 HTML（main 383）。初始 JavaScript 與 main 相同：`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，課程頁 932,618 B（gzip）。
- E2E（桌機 1440 與 iPhone 13）：`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`、`phone-controls`、`model-diagram` **579 passed／9 skipped／0 failed**。每個練習的起始內容不通過，只用鍵盤填入參考解答後通過，UX02 的 BPMN 建圖也是；四堂在 320、375、390 px 的每個控制項都在畫面之內。
- `LOGIC_ISLAND_REGIONAL_WORLD=1` 另建一次（392 個 HTML）：`regional-world`、`island-interactions` 50 passed／10 skipped／0 failed。數位設計群島沒有規劃中的島了，兩個 spec 的「規劃中的島」改用深度學習島（AI 區）。
- 只在副本的補充檢查（不提交）：
  - 渲染矩陣：UX01–UX04 × 桌機 1440／手機 320、375、390 × 淺色／深色，共 32 次，console 與 page error 0、字面 Markdown 0、水平溢出 0。
  - 完成流程（桌機）：四堂全對、讀完，重新整理後保留「已完成」，島的進度顯示「已完成所有目前開放的課程」與 11 堂規劃中。
  - 全課 console 掃描（355 堂，桌機 1280）與 iPhone 13 的 8 堂：只有 FIX-DSY06 一節列出的 4 堂有訊息，數量相同。
  - 字級：375 px 與 320 px 各量 355 堂課，4862 個控制項全部不小於 16 px，沒有一頁水平溢出。
- 洩題掃描：`.next`、`src`、`docs`、`tests`、`e2e`，都沒有私有題目的內容。私有題庫只讀取。
- 看截圖時修正 UX01 的矩陣練習，上面的 E2E 是修正前的結果：
  - 欄名原本只有「假設 A」到「假設 E」，改成寫出假設的大意，不用捲回情境的表格。
  - 原本用逐格規則，第一次按「檢查」的訊息就寫出每一列的答案在哪一欄。改用計數規則，訊息只提到列；新的測試斷言訊息不提到欄名。
  - 修正後重跑：完整 Vitest、build、UX 課的 E2E（14 passed）。
  - 已發布的課有 9 堂有類似的問題，這個 PR 沒有改，記在 KNOWN_ISSUES 的 P2。
- **併入 main `dab3350`（#181 ENG-MD4、#178、#182 ENG-ML2a、#185 FIX-ML03）之後全部重跑**（合併提交 `b9b1d57`，衝突只有本檔，兩邊都保留）：
  - TypeScript 通過；ESLint 0 個錯誤（12 個警告）；兩份進度文件 `--check` 都是最新。
  - Vitest 完整：224 檔、**6444 passed／0 failed／486 skipped**。略過的是 Java 421 項、科學 Python 56 項（CI 會執行這兩種）、私有題庫 9 項。
  - Production build 387 個 HTML。初始 JavaScript：`/`、`/curriculum`、`/regions/design` 同上；課程頁 932,711 B，比合併前多 93 B，UX-1 沒有改到課程頁的元件，多的來自合併進來的 main。
  - E2E（同上 7 個 spec 加 `ml-lessons`，桌機與手機）：**597 passed／9 skipped／0 failed**，包含修正後的 UX01。`LOGIC_ISLAND_REGIONAL_WORLD=1`（392 個 HTML）：50 passed／10 skipped／0 failed。
  - 渲染矩陣 32 次、四堂的完成流程、355 堂的 console 掃描（只有預期的 4 堂，數量相同）、375 與 320 px 的 4862 個控制項（全部不小於 16 px，沒有水平溢出）都通過。
  - 洩題掃描：`.next` 與 `origin/main..b9b1d57` 的歷史，都沒有私有題目的內容。
- 沒有涵蓋：Firefox、WebKit、真機、螢幕閱讀器。自動化檢查不等於符合無障礙規範。UX03 的個資法說明是教學原則，依全國法規資料庫 2026-12-11 的內容，沒有經過法律專業審閱。

### FIX-ML03：科學 Python 的輸出不隨 CPU 改變（2026-12-11，`fix/ml03-signed-zero`，從 main `1d54748` 開始，+0）

main `1d54748` 只改文件，`ml-python` 卻失敗（run 48763185329）：ML03 `ml03-e-corr` 的平日相關係數預期 `0.000`，實際 `-0.000`。

- **原因**（已證實）：這 18 天的共變異數以分數精算剛好是 0，印出的正負號是加總的誤差。在 4 台 runner 上實測（drill 分支 `drill/ml03-signed-zero`，run 48768553143，不合併）：有 AVX-512 的兩種 CPU（Intel 8573C、AMD EPYC 9V74）算出 +1.3e-17，印 `0.000`；沒有的 AMD EPYC 7763 算出 −1.6e-17，印 `-0.000`。分配到哪一種 runner 就決定成敗。
- **教材**：ML03 的兩個程式與 ML04 的一個練習解答改用 `z` 格式（`f"{r:z.3f}"`），說明、輸出格式與提示一起寫明；ML03 `ml03-e-group` 的平均 2982.5 印成整數剛好在中間，改印一位小數。
- **防回歸**：見 [ML1B](../curriculum/ML1B_SCIENTIFIC_PYTHON.md) 第 3 節第 5 點。`tests/support/python-probe.py` 讀取程式要印的每個數字；第二次執行換成沒有 AVX 的計算方式；`tests/python-environment.test.tsx` 另外檢查課文的輸出沒有負零（不需要安裝套件）。比對沒有放寬。
  - 取捨：不採用「輸出裡有 `0.000` 就失敗」，因為分不出剛好是 0 與誤差，會擋下正常的輸出。探針多一份約 150 行的 Python 檔；不隨機器改變的 0 要列出算式與理由（目前 2 個）。探針只讀 f-string、`print`、`round`，遇到 `str.format` 與 `%` 會直接失敗，不會漏過；靠比大小決定的結果（例如剛好同距離的鄰居）它看不出來，由換 CPU 的第二次執行檢查。
- **結果**（隔離副本）：TypeScript 與 ESLint 0 個錯誤；完整 Vitest（含科學 Python）221 檔，6799 passed／10 skipped／0 failed，新測試在修正前有 4 項失敗；build 388 頁，初始 JavaScript 和 main `1d54748` 逐位元組相同；E2E（`ml-lessons`、`phone-controls`、`curriculum`，桌機與 iPhone 13）149 passed／1 skipped／0 failed。之後併入 main `b361ca1`（#182），只有本檔衝突，重跑 TypeScript、ESLint、科學 Python 與機器學習的測試，全部通過。
- **盤點**：ML01–ML10 共 68 個程式、161 次執行。已發布的 ML01–ML04 在這裡修好；未合併的 ML05–ML10 在各自的分支修。

### ENG-ML2a：迴歸引擎 ME1 與 regression-explorer（2026-12-11，`ml/3-regression-explorer`，疊在 main `f93ed2f`）

機器學習島的第二個引擎階段（+0，已發布 349）。規格與作者指南見 [ML2A](../curriculum/ML2A_REGRESSION_EXPLORER.md)。

- 新測試：`tests/ml-regression.test.ts`（手算的例子、配方的真正係數、梯度下降、過擬合的形狀、查詢、檢查）；`tests/regression-explorer-dom.test.tsx`（八種檢視、控制項都有標籤、圖表都有名稱與表格）；`tests/python-science.test.ts` 加 8 項，引擎的係數、截距、MSE、R² 和鎖定版本的 scikit-learn 相同。
- 改到的既有測試（同樣嚴格）：`ml-engine`（決定性掃描加入兩個新檔案）、`ml-capability`（活動清單與訊息、新增一項）、`data-explorer-dom`（型別）、`e2e/ml-lessons`（也涵蓋迴歸探索器，隨 ML-2 的課生效）。
- 結果（隔離副本）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；完整 Vitest（含科學 Python）221 檔，6753 passed／10 skipped／0 failed；兩份產生的進度文件 `--check` 通過；build 輸出的洩題掃描乾淨。
  - Production build（`LOGIC_ISLAND_REGIONAL_WORLD=1`）386 頁，和 main `f93ed2f` 相同；349 個課程頁的初始 JavaScript 各多 400 B（約 2.8 MB 未壓縮，多的是延後載入的入口），其餘 37 頁逐位元組相同。
  - E2E（桌機 1440 與 iPhone 13，Chromium）：`ml-lessons`、`phone-controls`、`curriculum`、`case-analysis`、`model-diagram`、`navigation`、`home-databases` 共 320 passed／4 skipped／0 failed。
  - 探索器另以隔離副本裡的臨時頁面檢查（沒有提交）：八種檢視在 1280、375、320 px 沒有水平溢出與主控台訊息；Chromium 降速 6 倍時，16 種互動每次 9–89 ms（預算 100 ms）。
- **合併 main `1d54748`（#178、#180 DSY-4、#181 ENG-MD4，已發布 351）之後全部重跑**（隔離副本；只有兩份文件衝突，程式沒有衝突）：TypeScript 與 ESLint 0 個錯誤；完整 Vitest（含科學 Python）223 檔，6822 passed／10 skipped／0 failed；build 388 頁，和 main 相比 351 個課程頁的初始 JavaScript 各多 400 B，其餘 37 頁逐位元組相同；上述 E2E 共 326 passed／4 skipped／0 failed；洩題掃描乾淨。
- 沒有涵蓋：真機、Firefox、WebKit；課程頁上的 E2E（還沒有課使用，隨 ML-2 加上）。

### ENG-MD4：`model-diagram` 的循序圖（MD4）（2026-12-11，`sa/md4-engine`，接在 ENG-MD3 之後）

- **只有引擎與文件，沒有課**（+0）：UML 循序圖（生命線、同步與非同步訊息、回覆、建立訊息，alt／opt／loop 片段）的型別、規則、斷言、時序排版、繪製與結構化編輯器，依情境展開一則一則看送出的訊息，以及循序圖與類別圖兩個方向的對照。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §22。SA09 從「等引擎」變成「可以撰寫」，沒有發布。
- **改到的既有測試**（同樣嚴格，清單在 SA0 §22.2）：階段清單多了 MD4、`SA_SHAPES` 裡還沒寫的列是 SA08 與 SA09、類別圖的選用規則多一條。
- **結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，JDK 在 PATH）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）。
  - **完整 Vitest**（6 個 worker）：215 個檔案：6,660 項通過、9 項跳過（既有）、0 項失敗。
  - **Production build**：378 個 HTML，初始 JavaScript 與 main 相同；374 頁的 HTML 逐位元組相同，另外 4 頁和 ENG-MD3 一樣只差在編輯器的樣式檔連結。延後載入的編輯器 chunk 由 34,301 變成 46,258 位元組（gzip）。
  - **E2E**（桌機＋手機 Chromium，2 個 worker；`model-diagram`、`case-analysis`、`curriculum`、`phone-controls`）：247 項通過、1 項既有的跳過、0 項失敗。
  - **瀏覽器預覽**（隔離副本裡暫時把循序圖放進 F03，沒有提交）：375 px 用編輯器把整個參考圖做出來並通過檢查，沒有水平溢出與 console 錯誤。
- **合併 main `989c11d`（#172 等，已發布 345）之後重跑**（隔離副本，同樣的設定；合併提交 `340cc6d`）：
  - 衝突只在 `tests/mis-capability.test.ts`：還沒建的階段以 MD5 為例，main 新增的例子保留。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）；完整 Vitest（6 個 worker）221 個檔案：6,744 項通過、14 項跳過（既有）、0 項失敗。
  - Production build：382 個 HTML，正規化後全部與 main 逐位元組相同；CSS 規則相同；初始 JavaScript 的位元組數相同（課程頁 gzip 差 2 位元組）。延後載入的編輯器 chunk 由 108,846／34,294 變成 148,177／46,304 位元組（原始／gzip）。
  - E2E（同樣四個檔案，2 個 worker）：255 項通過、1 項既有的跳過、0 項失敗。洩題掃描（`origin/main..HEAD`）乾淨；兩個進度文件 `--check` 通過。
- **合併 main `45e0ef9`（#179 ML-1、#180 DSY-4，已發布 351）之後重跑**（隔離副本，同樣的設定；合併提交 `f831dca`）：
  - 衝突只有兩份文件：本檔兩邊的紀錄都保留，進度文件由腳本重新產生。程式碼與測試自動合併。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）。
  - 完整 Vitest（6 個 worker，221 個檔案、6,792 項）：第一次 6,749 項通過、42 項跳過、1 項失敗——`tests/world-review.test.tsx` 的 release build 測試在 5 秒的限制上逾時（5,003 ms）；單獨重跑，這個分支與 main 各兩次都是 9／9 通過（1.6–4.6 秒），這個 PR 沒有改它涵蓋的程式。第二次完整執行 **6,750 項通過、42 項跳過、0 項失敗**。跳過的是私有題庫 9 項與科學 Python 33 項（本機沒有 NumPy 等套件，由 CI 的 `ml-python` 執行）。
  - Production build：388 個 HTML，正規化後全部與 main 逐位元組相同（包含用到 BPMN 編輯器的 DSY11）；CSS 規則與初始 JavaScript 的位元組數相同（課程頁 gzip 差 2 位元組）。
  - E2E（同樣四個檔案，2 個 worker）：265 項通過、1 項既有的跳過、0 項失敗。洩題掃描（`origin/main..HEAD`）乾淨；兩個進度文件 `--check` 通過。
- **沒有做**：E2E 的 `model-diagram.spec.ts` 還不會加訊息與片段（要等 SA09）；Firefox、WebKit、螢幕閱讀器與真機。
- **Production 檢查**（#181 合併後，main `6e9da32`，Vercel 2026-12-11 17:52 部署完成）：桌機 1280 與 iPhone 13 模擬共 122 項全部通過——首頁與 `/curriculum` 不下載編輯器；MIS04、MIS08、SA06、SA07、DSY11 的編輯器延後載入、起始圖檢查不通過、手機沒有水平溢出；MIS04、MIS08 的編輯器 chunk 已是 MD4，個案練習都在；另外抽查 7 堂沒有建模練習的課；沒有 console 或頁面錯誤。SA08、SA09 在 Production 仍是 404（還沒發布）。

### DSY-4 的合併與 Production 驗證（#180，2026-12-11，main `45e0ef9`）

- DSY11、DSY12 與對照用的 DSY08（桌機 1280 與 iPhone 13 模擬）：三頁都是 200，標題正確；每一個「檢查」按鈕按下後都寫出還有幾項不符合，沒有一個顯示通過；原本的寬度、375、320 px 都沒有水平溢出；console 0 個錯誤。
- `/curriculum` 顯示 351 堂、二十六座島；`/regions/design` 的設計系統島卡片顯示 12 堂已開放。
- 全課 console 掃描（351 堂，桌機）：只有預期清單的 4 堂有訊息，數量相同（WEB03 6、MOB08 1、MOB13 4、IXD04 1）。iPhone 13 掃描 DSY09–DSY12 與那 4 堂，結果相同。
- 這組檢查第一次執行有 4 項失敗，原因是檢查腳本用錯了選擇器（只找得到每頁第一個練習，也沒有找 web-code 練習的 `aria-live`），不是頁面；改好後以 DSY08 對照，10 項全部通過。
- 沒有涵蓋：在 Production 上填完練習或測驗（由副本的 E2E 涵蓋）、Firefox、WebKit、真機。

### DSY-4：設計系統島 DSY11–DSY12（2026-12-11，批次 90，`dsy/4-batch`，#180，從 main `94cbe9a` 開始）

已發布 345 → 347／520，設計系統島 10 → 12／12（完成）。沒有新的能力、活動或引擎階段。在隔離副本（DSY-3 的 head `3f6cbe4` 加上本批，旗標關）完整驗證：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：210 檔、6128 passed／430 skipped／0 failed（略過的是 Java 與私有題庫的測試）。
- Production build 通過：379 個 HTML（DSY-3 是 377，多出 DSY11、DSY12 兩頁）。
- 初始 JavaScript 與 DSY-3、main 相同：`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，課程頁（DSY06、DSY11、DSY12）932,485 B（gzip，量法同 DSY-2）。
- E2E（副本的 production build；桌機 1440 與 iPhone 13）：`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`、`phone-controls`、`model-diagram` **563 passed／9 skipped／0 failed**。
  - 每個練習：起始內容不通過，填入參考解答後通過；個案練習與 DSY11 的 BPMN 建圖練習只用鍵盤完成。
  - DSY12：HTML 片段與挑戰模式逐項核對起始內容的檢查結果、參考解答與重設；五個關卡以鍵盤走完；12 堂都完成後顯示「設計系統島全部完成！」。挑戰與綜合專題的測試改成 IXD14 與 DSY12 共用的函式，IXD14 的斷言不變。
  - 挑戰的起始內容有一項檢查本來就通過：「按下關閉鈕，公告不見了」（公告還沒寫，所以本來就不在）。其餘 11 項未通過。
- 只在副本的補充檢查（不提交）：
  - 渲染矩陣：DSY01–DSY12 × 桌機 1440／手機 320、375、390 × 淺色／深色，共 96 次，console 與 page error 0、字面 Markdown 0、水平溢出 0。
  - 完成流程（桌機）：十二堂依序全對、讀完，重新整理後保留「已完成」，島的進度到 12／12。
  - 全課 console 掃描（347 堂，桌機 1280）：只有 FIX-DSY06 一節列出的 4 堂有訊息，數量相同。iPhone 13 掃描 DSY09–DSY12 與那 4 堂，結果相同。
  - 字級：375 px 與 320 px 各量 347 堂課，4565 個控制項全部不小於 16 px，沒有一頁水平溢出；DSY11、DSY12 分別有 42、51 個控制項。
  - 以 1440 與 375 px 的截圖看過兩堂課的主要練習與圖。
- 洩題掃描：`.next` 6912 段文字，以及 `src`、`docs`、`tests`、`e2e`，都沒有私有題目的內容。私有題庫只讀取。

DSY-3（#171）合併後，同一批內容放上 main `94cbe9a`（內容提交 `76ae560`），沒有衝突，再跑一次主要檢查：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：216 檔、6203 passed／435 skipped／0 failed。略過的是 Java 421 項、科學 Python 5 項（CI 會執行這兩種）、私有題庫 9 項（本機副本和 CI 都沒有題庫）。
- Production build 379 個 HTML。初始 JavaScript 與 DSY-3 合併後的樹相同：課程頁 932,621 B，其餘三頁同上。
- E2E（同上 7 個 spec，桌機與手機）：563 passed／9 skipped／0 failed。
- 洩題掃描：`.next` 6921 段文字、`origin/main..76ae560` 35 段文字，都沒有私有題目的內容。
- 上面的補充檢查（渲染矩陣、console、字級）是合併 #169、#170、#177 之前的結果，這次沒有重跑。

#172（ENG-MD3）、#179（ML-1）合併後，併入 main `f93ed2f`（合併提交 `72c755f`，沒有衝突，已發布 349 → 351／520），全部重跑：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：219 檔、6265 passed／463 skipped／0 failed。略過的是 Java 421 項、科學 Python 33 項（CI 會執行這兩種）、私有題庫 9 項（本機副本和 CI 都沒有題庫）。
  - 第一次有 1 項失敗：`tests/dsy-capability.test.ts` 拿 MD3 當「還沒建的引擎階段」的例子，#172 已經建好 MD3。測試改用沒有規劃的 MD9（SA0 只規劃到 MD6，UX0 到 MD7），檢查的行為不變，改完後完整重跑。
- Production build 383 個 HTML。初始 JavaScript：`/`、`/curriculum`、`/regions/design` 同上，課程頁 932,618 B。
- E2E（同上 7 個 spec 加 `ml-lessons`，桌機與手機）：585 passed／9 skipped／0 failed。
- 渲染矩陣 96 次與十二堂的完成流程通過。
- 全課 console 掃描（351 堂，桌機 1280）與 iPhone 13 的 8 堂：只有 FIX-DSY06 一節列出的 4 堂有訊息，數量相同。
- 字級：375 px 與 320 px 各量 351 堂課，4670 個控制項全部不小於 16 px，沒有一頁水平溢出。
- 洩題掃描：`.next` 與 `origin/main..HEAD` 的歷史，都沒有私有題目的內容。私有題庫只讀取。

- 沒有涵蓋：Firefox、WebKit、真機、螢幕閱讀器。自動化檢查不等於符合無障礙規範；對比只量了面板檢查所列的文字與外框。

### DSY-3 的合併與 Production 驗證（#171，2026-12-11，main `94cbe9a`）

- 部署：Vercel 對 `94cbe9a` 回報成功（13:58，臺北時間）。
- DSY07–DSY10（桌機 1280 與 iPhone 13 模擬）：四頁都是 200，標題正確；每頁的第一個練習按「檢查」都有回應，起始內容不通過；該寬度與 375 px 都沒有水平溢出；console 0 個錯誤。
- `/curriculum` 顯示 345 堂；`/regions/design` 顯示數位設計群島 39 堂、設計系統島 10 堂已開放。
- 全課 console 掃描（345 堂，桌機）：只有預期清單的 4 堂有訊息，數量相同。iPhone 13 掃描 DSY06–DSY10 與那 4 堂，結果相同。
- 沒有涵蓋：在 Production 上填完練習或測驗（由副本的 E2E 涵蓋）、Firefox、WebKit、真機。

### ML-1：機器學習島 ML01–ML04（2026-12-11，`ml/2-batch-1`，疊在 main `0103ba1`，+4）

批次 91。發布機器學習工作流程、NumPy 與 pandas、探索式資料分析、前處理與切分；沒有新的能力、活動或引擎階段。內容與單元見 [MACHINE_LEARNING_ISLAND](../curriculum/MACHINE_LEARNING_ISLAND.md)。

- 新測試：`e2e/ml-lessons.spec.ts`（從課程登錄表取出每一堂機器學習課：探索器的每個檢視、每個練習拒絕所有列出的常見錯誤並接受參考答案、console 沒有錯誤、Python 的四種標示、320／375／390 px 不水平捲動）；`tests/support/python-checks/ML02–ML04`（每個 Python 範例的 `assert`）。
- 改到的既有測試：已發布的島與課的清單、數量（`curriculum`、`world`、`world-paths`、`island-registry`、`island-interactions`、`region-overview`、`regional-world`、`route-contract` 的快照等），規劃中的島 4 → 3；E2E 的 `curriculum`、`navigation`、`island-interactions`、`regional-world`，`phone-controls` 加上 ML01、ML04。
- 找到並修正：資料探索器的「切分的亂數種子」與「鄰居數 k」在手機上是 13–14 px。`ml-explorer.module.css` 的選擇器和 `phone-controls.module.css` 的 16 px 下限優先順序相同，而它較晚載入，所以蓋過去。改用 `:where()` 降低優先順序。修正前 `phone-controls` 的 ML01、ML04 失敗 4 項，修正後通過。
- 內容核對：四堂課的數字由作者檢查，再由主導者另外重算（ML01、ML04 引用的每個正確率，包含種子 1–20 的平均）；ML02–ML04 的 18 個範例與 9 題參考解答以鎖定版本的套件實際執行，兩種雜湊種子輸出相同。
- 結果（隔離副本）：
  - Vitest 完整：216 檔，6643 passed／10 skipped／0 failed（之後只改文件與 `island-capabilities.json`，讀它的測試重跑通過）。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；兩份產生的進度文件 `--check` 通過；build 輸出的洩題掃描乾淨（6881 段文字）。
  - Production build（`LOGIC_ISLAND_REGIONAL_WORLD=1`）382 頁，比 main `0103ba1` 多四堂課。初始 JavaScript：原有 378 頁的大小全部相同（修正字級之前逐位元組相同；之後只有檔名雜湊改變）。
  - E2E（桌機 1440 與 iPhone 13，Chromium）：`curriculum`、`island-interactions`、`navigation`、`phone-controls`、`regional-world`、`world-topology`、`home-databases`、`islands`、`case-analysis` 共 400 passed／26 skipped／4 failed，4 項失敗就是上面的字級問題；修正並重新建置後，`phone-controls`、`ml-lessons`、`curriculum` 149 passed／1 skipped／0 failed。
- **合併 main `989c11d`（#171 DSY-3、#172 ENG-MD3，已發布 345）之後重跑**（隔離副本；已發布 349，開放的島 26 座）：
  - 衝突只有六份文件：四份兩邊都有新增，全部保留；兩份進度文件由腳本重新產生。程式碼與測試自動合併。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；完整 Vitest（含科學 Python）219 檔，6713 passed／10 skipped／0 failed。
  - Production build 386 頁，比 main `989c11d` 多四堂課；原有 382 頁的初始 JavaScript 大小全部相同（37 頁逐位元組相同，345 頁內容不同、大小相同）。
  - E2E（桌機與手機，Chromium）：前面的 spec 加上 `model-diagram` 與 `ml-lessons`，440 passed／26 skipped／0 failed。
- 沒有涵蓋：真機、Firefox、WebKit；四堂課的文字沒有請機器學習專家審閱。

### ENG-MD3：`model-diagram` 的類別圖（MD3）、program-code 配對與 MD3–MD6 依賴矩陣（2026-12-11，`sa/md3-engine`，疊在 main `2e30f8b`）

- **只有引擎與文件，沒有課**（+0，已發布 341）：UML 類別圖（成員庫、可見性、兩端的多重性、抽象類別、介面、列舉、七種關係）的型別、規則、斷言、排版、繪製與結構化編輯器；程式課可以加上建模與分析練習（產品負責人 2026-12-06 的決定，SA0 §14.1a 第 1 項），目前沒有課使用。實作紀錄在 [SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §21。
- **依賴矩陣**在 SA0 §20：MD3–MD6 全部建好只打開 SA08–SA16（9 堂）；SA17–SA20 還要 CA6；CA4 已建、CA5 只影響 SA16 的 †；UX-1 不依賴任何還沒建的引擎。引擎完成不等於課程解鎖或完成。
- **改到的既有測試**（同樣嚴格，清單在 SA0 §21.2）：階段清單多了 MD3、`SA_SHAPES` 裡唯一還沒寫的列是 SA08、兩則驗證訊息的文字。
- **結果**（隔離副本，只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，JDK 在 PATH）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）。
  - **完整 Vitest**（6 個 worker）：213 個檔案：6,596 項通過、9 項跳過（既有）、0 項失敗。第一次執行有 1 項逾時（KUB11 的終端機重播，在新的測試檔裡，機器有其他負載），新測試改成不驗證整個課程之後消失。
  - **Production build**：378 個 HTML，初始 JavaScript 與 main 相同；374 頁的 HTML 逐位元組相同，另外 4 頁（SA06、SA07、MIS04、MIS08）只差在編輯器的樣式檔連結。
  - **E2E**（桌機＋手機 Chromium，2 個 worker；`model-diagram`、`case-analysis`、`curriculum`、`phone-controls`）：247 項通過、1 項既有的跳過、0 項失敗。
  - **瀏覽器預覽**（隔離副本裡暫時把類別圖放進 F03，沒有提交）：375 px 用編輯器把整個參考圖做出來並通過檢查，沒有水平溢出與 console 錯誤。
  - **洩題掃描**：乾淨。兩個進度文件 `--check` 通過。
- **合併 main `94cbe9a`（#170、#177、#171，已發布 345）之後重跑**（隔離副本，同樣的設定；合併提交 `e5ff0cb`）：
  - 衝突在 `schema.ts`、`lesson-page.tsx`、`tests/mis-capability.test.ts` 與本檔：程式課的建模與分析練習、`ml-explorer` 的探索練習兩邊都保留；`tests/model-class-capability.test.tsx` 一則訊息改成 main 的新文字（python-code 的同伴多了 ml-explorer）。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有的警告）；完整 Vitest（6 個 worker）219 個檔案：6,680 項通過、14 項跳過（9 項既有、5 項是 `python-science`，只在 `ml-python` Job 執行）、0 項失敗。
  - Production build：382 個 HTML，初始 JavaScript 與 main 相同（位元組數相同）；378 頁的 HTML 正規化後逐位元組相同，另外 4 頁仍只差在編輯器的樣式檔連結。
  - E2E（同樣四個檔案，2 個 worker）：255 項通過、1 項既有的跳過、0 項失敗。洩題掃描乾淨；兩個進度文件 `--check` 通過。
- **沒有做**：E2E 的 `model-diagram.spec.ts` 還不會做類別圖練習（要等 SA08，見 SA0 §21.10）；Firefox、WebKit、螢幕閱讀器與真機。

### DSY-3：設計系統島 DSY07–DSY10（2026-12-11，批次 89，`dsy/3-batch`，從 main `2e30f8b` 開始，合併 main `dc7641b`）

已發布 341 → 345／520，設計系統島 6 → 10／12。沒有新的能力、活動或引擎階段。隔離副本的樹與分支相同（旗標關）。

內容提交 `1af1950` 的完整驗證：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：210 檔、6123 passed／430 skipped／0 failed（略過的是 Java 與私有題庫的測試）。
- Production build 通過：377 個 HTML（main 373，多出 DSY07–DSY10 四頁）。
- 初始 JavaScript 與 main 相同：`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，課程頁（DSY06 與 DSY07–DSY10）932,485 B（gzip，量法同 DSY-2）。
- E2E（副本的 production build；桌機 1440 與 iPhone 13）：`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`、`phone-controls` **539 passed／9 skipped／2 failed**。
  - 兩個失敗是同一個測試的桌機與手機：`curriculum.spec.ts`「設計系統島 DSY01–DSY10 在 320、375、390 px」。
  - 原因在測試的輔助函式，不在頁面：它以 `getByRole('button', { name: '檢查' })` 找個案練習的檢查按鈕，比對的是名稱的一部分；DSY10 的排序練習有一個步驟的文字含「檢查」，該步驟的上移、下移按鈕名稱也含這兩個字，所以找到三個按鈕。
  - 修法（`7dc1829`）：加上 `exact: true`，只找名稱就是「檢查」的按鈕。斷言沒有改，寬度的容許值也沒有改。
  - 修正後以同一個 build 重跑 `curriculum.spec.ts`（桌機與手機）：97 passed／1 skipped／0 failed（略過的是只在桌機跑的項目）。
  - 每個練習：起始內容不通過，填入參考解答後通過；個案練習只用鍵盤填入。DSY07、DSY10 的 HTML 片段（W18c）另外核對起始內容的每一項檢查結果與重設。
- 只在副本的補充檢查（不提交）：
  - 渲染矩陣：DSY01–DSY10 × 桌機 1440／手機 320、375、390 × 淺色／深色，共 80 次，每次都是 200；console 與 page error 0、字面 Markdown 0、水平溢出 0。
  - 完成流程（桌機）：十堂依序全對、讀完，重新整理後保留「已完成」，島的進度到 10／10。
  - 全課 console 掃描（345 堂，桌機 1280，捲動到每個範例的 frame）：只有 FIX-DSY06 一節列出的 4 堂有訊息，數量相同（WEB03 6、MOB08 1、MOB13 4、IXD04 1）。iPhone 13 掃描 DSY06–DSY10 與那 4 堂，結果相同。
  - 字級：375 px 與 320 px 各量 345 堂課，4472 個控制項全部不小於 16 px，沒有一頁水平溢出；DSY07–DSY10 分別有 50、31、36、27 個控制項。
- 洩題掃描：`.next` 6884 段文字、`origin/main..1af1950` 30 段文字，都沒有私有題目的內容。私有題庫只讀取。

之後合併 main `dc7641b`（#167、#168）：只有文件與 `docs/planning/evidence` 的檔案，沒有衝突，程式、課程與測試都沒有變。

再合併 main `bcaa226`（#169 GOV-01、#170 ENG-ML1a）之後的樹 `eb317d6`：

- 衝突只有本檔（兩邊各加一段，都保留）。
- TypeScript 通過；ESLint 0 個錯誤（12 個警告）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：214 檔、6184 passed／430 skipped／0 failed。
- Production build 377 個 HTML。初始 JavaScript：`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，和合併前相同；課程頁 932,621 B，比合併前多 136 B（gzip），DSY06 與新的課一樣多，來自 #170 的課程頁元件。
- E2E（同上 6 個 spec，桌機與手機）：**541 passed／9 skipped／0 failed**，前面修正的測試也通過。
- 洩題掃描：`.next` 6893 段文字、`origin/main..eb317d6` 44 段文字，都沒有私有題目的內容。

再合併 main `0103ba1`（#177 ENG-ML1b）之後的樹 `4b44cec`（衝突仍然只有本檔，兩段都保留）：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告）；兩份進度文件 `--check` 都是最新。
- Vitest 完整：216 檔、6198 passed／435 skipped／0 failed。多出的略過是 #177 的科學 Python 測試，本機沒有安裝那組套件；CI 的 `ml-python` 會執行。
- Production build 377 個 HTML；初始 JavaScript 與上一棵樹相同。
- E2E（桌機與手機）`webcode-lessons`、`case-analysis`、`curriculum` 裡設計系統島的項目：46 passed。六個 spec 的完整執行是上一棵樹的結果。
- 洩題掃描：`.next` 4346 段文字、`origin/main..4b44cec` 49 段文字，都沒有私有題目的內容。

- 沒有涵蓋：Firefox、WebKit、真機、螢幕閱讀器。自動化檢查不等於符合無障礙規範；對比只量了面板檢查所列的文字與外框。

### ENG-ML1b（PY1）：科學 Python 的驗證環境（2026-12-11，`ml/1b-python-env`，疊在 `ml/1-data-explorer`，+0）

CI 以鎖定版本的 NumPy、pandas、scikit-learn 實際執行課程的 Python。規格、實測數據與失敗封閉的證據在 [ML1B](../curriculum/ML1B_SCIENTIFIC_PYTHON.md)。不發布課程，網站不執行 Python。

- 新測試：`tests/python-environment.test.tsx`（鎖定檔、頁面顯示的版本、靜態檢查、四種標示；到處都跑）、`tests/python-science.test.ts`（實際執行；本機沒有設 `LOGIC_ISLAND_SCIENCE_PYTHON` 時略過，CI 一律失敗）。
- 改到的既有測試：`curriculum-code`、`python-capability` 跳過宣告了環境的課（目前 0 堂），其他課的規則不變。
- 結果（隔離副本，裝有科學環境）：
  - Vitest 完整 215 檔，6595 passed／9 skipped／0 failed。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個既有警告）；兩份產生的進度文件 `--check` 通過；build 輸出的洩題掃描乾淨。
  - Production build 378 頁。與 main `2e30f8b` 相比，341 個課程頁仍是各多 616 B，和 ENG-ML1a 相同；PY1 沒有增加初始 JavaScript。
  - 暫時把 AIF04 標成使用這個環境（不提交），在開發伺服器看課程頁：375 px（兩種主題）與 1280 px 沒有水平捲動，console 沒有錯誤或警告。之後把說明裡的小標改成和內文同樣大小，重看一次；完整測試與 build 沒有因此重跑。
- 沒有涵蓋：還沒有課程使用這個環境，所以課程頁上的說明只有元件測試；第一堂是 ML02。

### ENG-ML1a：`ml-explorer` 能力與 data-explorer（2026-12-11，`ml/1-data-explorer`，疊在 main `2e30f8b`，之後合併 `dc7641b`（只有文件），+0）

機器學習島的第一個引擎階段（ME0）：資料集、六種檢視的探索器、四種練習。規格與作者指引在 [ML1A_DATA_EXPLORER](../curriculum/ML1A_DATA_EXPLORER.md)。不發布課程，也不登錄機器學習島（隨 ML-1）。

- 新測試：`tests/ml-engine.test.ts`（固定位元、禁用的數學函數、統計、前處理）、`tests/ml-capability.test.ts`（內容檢查、schema、一份完整的 fixture 課通過發布閘門）、`tests/data-explorer-dom.test.tsx`。
- 改到的既有測試（同樣嚴格）：`ui-capability` 的訊息改為「llm-explorer or ml-explorer」；`mis-capability` 用來代表「尚未登錄的活動」的例子由 `data-explorer` 換成仍未登錄的 `cost-calculator`，並加上 MIS06 的活動仍是 `case-analysis`。
- 結果（隔離副本）：
  - Vitest 完整第一次 213 檔、6577 passed／9 skipped／1 failed。失敗的是 `model-capability` 的登錄順序（`model-diagram` 要在最後）；修法是把 `ml-explorer` 與 `data-explorer` 放到它前面，測試不改。修正後重跑相關的 12 檔，613 passed。**修正後沒有再跑一次完整 Vitest**，由 CI 補上。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告）；兩份產生的進度文件 `--check` 通過；洩題掃描乾淨。
  - Production build（`LOGIC_ISLAND_REGIONAL_WORLD=1`）與 main 各 378 頁。初始 JavaScript：37 頁相同；**341 個課程頁各多 616 B**（未壓縮），是延後載入的外殼。探索器本身（34,637 B，gzip 11,745 B）沒有任何頁面在初始載入。
  - E2E（桌機與手機 Chromium）`curriculum`、`model-diagram`、`case-analysis`、`network-protocol`、`sql`、`db-activities`：239 passed／7 skipped（既有的略過）。
  - 以暫時的頁面（不提交）檢查探索器：375 px 與 1280 px、兩種主題都沒有水平捲動；375 px 的輸入框與選單都不小於 16 px；console 0 個訊息；WebKit 載入正常。CPU 降速 6 倍時，切換檢視與改設定每次 14–27 ms。
- 沒有涵蓋：真機、Firefox；課程頁上的 E2E（還沒有課使用這個能力，隨 ML-1 加上）。

### FIX-DSY06：DSY06 的固定頁面不再連結 style.css（2026-12-11，`fix/dsy06-style-link`，疊在 main `d4e0a12`）

DSY-2（#164）合併後的 Production 檢查發現：DSY06 每次開啟，console 都有 2 個錯誤「Loading the stylesheet '…/curriculum/style.css' violates the following Content Security Policy directive: "style-src 'unsafe-inline'"」。

- 原因：DSY06 兩個固定範例頁（沒有面板，也沒有 style.css）的 HTML 一律寫了 `<link rel="stylesheet" href="style.css">`。`webDocument()` 只有在頁面有 style.css 時才把這個 link 換成內嵌的 `<style>`，所以 link 留在 frame 裡，瀏覽器去抓 `/curriculum/style.css`，被 frame 自己的 CSP 擋下。範例的樣式全部是內嵌的，畫面與檢查都正確。IXD10、IXD11 的同類頁面只在有面板時才連結 style.css。合併前的本機 console 檢查沒有抓到，本機的 build 重現得出來。
- 修法：DSY06 的頁面不再寫這個 link。`webcode-capability` 加一個契約測試：每一個已發布的範例頁，以及每個練習的起始內容、參考解答、常見錯誤與變化版，只要 HTML 連結 style.css，就要有 style.css。
  - 掃描 2053 頁，只有 DSY06 的兩頁不符合。
  - 紅燈：放回原本的 DSY06，測試失敗並列出 `dsy06-boolean-dialog`、`dsy06-slot-dialog`；修正後通過。
- 全課 console 掃描（341 堂，桌機 1280，捲動到每個範例的 frame）：修正前 5 堂有錯誤，修正後剩下面 4 堂。這 4 堂是課程刻意的寫法，課程的檢查也通過，所以不改課（coordinator 2026-12-11 決定）。

- 結果（隔離副本，旗標關）：
  - Vitest 完整 210 檔、6114 passed／430 skipped／0 failed（多出的 1 項是新的契約測試）；TypeScript、ESLint 0 個錯誤（12 個警告，與 main 相同）。
  - DSY06 的 Chromium 逐課檢查（`curriculum-webcode`）通過。
  - Production build 373 個 HTML；初始 JavaScript 與 main 相同（`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，DSY06 932,485 B）。
  - E2E（桌機 1440 與 iPhone 13）`webcode-lessons`、`case-analysis`、`curriculum` 裡 DSY06 與設計系統島的項目：12 passed。
  - 修正後 DSY06 的 console 0 個錯誤。
- 沒有涵蓋：Firefox、WebKit、真機。

#### Production 驗收的預期 console 訊息

之後的 Production 驗收以這份清單為準：這 4 堂出現下列訊息、數量相同，算通過；數量不同、訊息不同，或其他課出現任何 console 錯誤，都算失敗。清單在 2026-12-11 以桌機 1280 與 iPhone 13、本機 build 與 Production（main `d4e0a12`）各量一次，四種情況的數量相同。訊息裡的網址會跟著網站的網域變。

| 課 | 數量 | 訊息 | 原因 |
|---|---|---|---|
| WEB03 | 6 | 「Loading the image '…/curriculum/reading-room.jpg' violates the following Content Security Policy directive」1 個；「Loading media from '…/curriculum/tour.mp4' violates …」2 個；`tour.webm`、`tour.zh.vtt`、`welcome.mp3` 各 1 個 | 最後一張圖刻意指向不存在的 `reading-room.jpg`，讓學習者看到替代文字；影音是課文說明過的假設檔名（預覽不能連網）。 |
| MOB08 | 1 | 「Loading the image '…/curriculum/icons/apple-touch-icon.png' violates the following Content Security Policy directive」 | 課程教的就是 `<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">`（有檢查計算它）；圖示檔不存在。 |
| MOB13 | 4 | 同 MOB08，4 個（4 個頁面的 `<head>` 有這個 link） | 同 MOB08。 |
| IXD04 | 1 | 「Blocked autofocusing on a <button> element in a cross-origin subframe.」 | 對話框的「保留訂單」有 `autofocus`。Chrome 不在跨來源的 frame 載入時自動聚焦，但 `showModal()` 打開對話框時焦點仍移到它，課程的焦點檢查通過。 |

量法（只在副本，不提交）：在 production build 上逐課開啟、等網路靜止，把 `main` 裡每個 `iframe` 捲動到畫面內，再等網路靜止，收集 `console` 的 error 與 `pageerror`。

### DSY-2：設計系統島 DSY04–DSY06（2026-12-09，`dsy/2-batch`，疊在 DSY-1 之上；DSY-1 分支已合併 main `5215c20`；2026-12-11 合併 main `a0bca32`）

批次 85。隔離副本的樹與分支相同（旗標關）。

合併 main `a0bca32`（#160 DSY-1、#161 CLD-3a、#162 MIS-BPMN）之後的樹 `463edb7`（2026-12-11，已發布 341／520）：

- 衝突在 9 個檔案，每一份清單兩邊都保留：main 的 MIS10–MIS14、SA07 與 MIS11 的排除、CLD01／02／05／06、MIS-BPMN 的 `keepsCase`，加上 DSY04–DSY06。`sa-capability` 檢查「個案分析優先的課是 `['case-analysis', 'web-code']`」的那一行原本漏了 DSY06，這次補上。
- TypeScript 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）。
- Vitest 完整（機器負載 1.8–3）：**210 檔、6113 passed／430 skipped／0 failed**。
- Production build 通過：373 個 HTML（main 370，多出 DSY04–DSY06 三頁）。
- 初始 JavaScript：以同一個方法量 main `a0bca32` 與本批的 build（HTML 裡每個 `/_next/static` 的 script，gzip 第 9 級加總），兩邊相同：`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，課程頁（DSY01、DSY03 與 DSY04–DSY06）都是 932,485 B。`static/chunks` 的 97 個 JS 檔內容完全相同，本批沒有新增或改變任何 JS。這個方法的數字與上面 DSY-1 head 時的量法不同，不能直接相比。
- E2E（副本的 production build；桌機 1440 與 iPhone 13）：`curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons` **495 passed／9 skipped／0 failed**。
- 洩題掃描：`.next` 6829 段文字、`origin/main..463edb7` 70 段文字，都沒有私有題目的內容。

再合併 main `3793a66`（#163，手機上的控制項字級下限 16 px）之後的樹 `b8b49ed`：

- 衝突只有本檔（兩邊各加一段，都保留）。
- Production build 通過，373 個 HTML；初始 JavaScript 與上面相同（`/` 220,844 B、`/curriculum` 206,583 B、`/regions/design` 204,121 B，DSY05 的課程頁 932,485 B）。
- E2E（桌機 1440 與 iPhone 13）：上面 5 個 spec 加上 `phone-controls`，**525 passed／9 skipped／0 failed**。
- 375 px 量測 341 堂課，4328 個控制項全部 16 px，沒有一頁水平溢出；DSY04–DSY06 分別有 46、41、51 個控制項。

以下是合併前（DSY-1 的 head `3ae3e7c` 加上本批）的結果：

- TypeScript 通過；ESLint 0 個錯誤（12 個警告在 12 個沒有改的檔案，與 DSY-1 相同）。
- Vitest 完整（機器負載 3–12）：**204 檔、6017 passed／1 failed／430 skipped**。
  - 略過的同 DSY-1（Java 與私有題庫）。
  - 唯一的失敗是 `webcode-states` 的清單：列出每一堂列出或強制元素狀態的課，DSY05 用到了 W17 而清單沒有它。補上 DSY05 的四個頁面與練習及狀態步驟數之後，該檔 18 個測試通過。沒有放寬斷言。
  - Chromium 逐課檢查（`curriculum-webcode`）跑了 DSY04–DSY06：範例的敘述、參考解答、起始內容與常見錯誤都通過。
  - 之後 IXD12 改了一處島名（只改文字），`ixd-capability`、`curriculum`、`webcode-states`、`dsy-capability`、`route-contract` 重跑 287 passed。
- 契約清單逐一加上 DSY04–DSY06：curriculum、dsy、mis、sa、ui、ixd、webcode-capability；路由快照只多了 `theming-and-multi-brand`、`component-anatomy`、`component-api-specs`。
- Production build 通過，預先產生的 HTML 由 357 增為 360。
- 初始 JavaScript 與 DSY-1 的 head（`3ae3e7c`）逐位元組相同：`/` gzip 221,913 B；`/curriculum` 207,436 B；`/regions/design` 204,927 B；`static/chunks` 的 JS 內容集合 0 個不同。DSY04–DSY06 三頁與其他課程頁載入同樣的 15 個 script。
- E2E（副本的 production build；Chromium 桌機 1440 與手機 iPhone 13；2 個 worker）：
  - `curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`：**477 passed／9 skipped／0 failed**（9 個略過與 DSY-1 相同）。
  - 每個練習：起始內容不通過；填入參考解答後通過。個案練習只用鍵盤填入。以 JSON reporter 確認 DSY 的 30 項（桌機、手機）都通過，沒有任何 `keyboard-not-covered` 標註。Firefox、WebKit 沒有跑。
  - 320、375、390 px 的測試涵蓋 DSY01–DSY06，375 px 面板版面涵蓋 DSY02–DSY05。
- 只在副本的補充檢查（不提交）：
  - 渲染矩陣：DSY01–DSY06 × 桌機 1440／手機 320、375、390 × 淺色／深色，共 48 次，每次都是 200；console 與 page error 0、字面 Markdown 0、水平溢出 0。
  - 完成流程（桌機）：六堂依序全對、讀完，重新整理後保留「已完成」；島的進度依序是 1／6 到 6／6。
- 測驗逐題校對：DSY04、DSY05、DSY06 各 8 題，答案與解說和課文一致。
- 洩題掃描：`origin/main..dsy/2-batch`（19 個 commit）136 段文字、`.next` 6647 段文字，都沒有私有題目的內容。私有題庫只讀取。
- 沒有涵蓋：Firefox、WebKit、真機、螢幕閱讀器。自動化檢查不等於符合無障礙規範；對比只量了面板檢查所列的文字與外框。
### 手機上的控制項字級下限 16 px（2026-12-11，`fix/phone-16px-controls`，疊在 main `1045150`，再合併 `2bdebe5`）

字級低於 16 px 的文字欄位、選單與文字區，在 iOS Safari 取得焦點時會放大頁面。全站把它們設為 12 px；case-analysis、web-code、terminal 與模型編輯器各自在手機上放大到 16 px，資料庫、network-protocol、SQL、LLM、devops 與 Kubernetes 的元件沒有。現在由課程頁 `<main>` 上的一條規則（`phone-controls.module.css`）統一處理，條件與 `case-board` 相同：寬度 760 px 以下，或觸控指標。

- 修正前（main `1045150` 的 build）：333 堂已發布的課逐一量測，共 4017 個控制項。375 px 時有 70 堂的控制項是 12–14 px：DB、CN、MIS11、LLM、GEN、OPS01、LNX12、DKR、SRV、CLD04、CICD、KUB。任何寬度都沒有大於 16 px 的控制項。
- 修正後：
  - 320、375、390 px 時，4017 個控制項全部是 16 px，沒有一頁水平溢出。
  - 1440 px（滑鼠）時，每堂課、每個控制項的字級都與 main 相同。
  - 抽查 320 px 的截圖（DB11、KUB13、CN19、CICD11、LLM01、MIS11）：欄位與選單照常換行。KUB13、CICD11 選單裡較長的選項，在收合時會被截斷，打開後可以看到全文。
- 新增 `e2e/phone-controls.spec.ts`：15 堂課，每種原本低於下限的元件各一堂，桌機與手機兩個 project。
  - 修正的 build 上 30/30 通過。
  - 只在副本拿掉 `phone.floor` 的紅燈 build 上，30/30 失敗。
- 完整 Vitest（隔離副本，`1045150`＋修正）：209 檔、6016 passed／430 skipped／0 failed。TypeScript、ESLint 通過。
- 完整 E2E（桌機＋手機）：823 passed／303 skipped／2 failed。兩個失敗都是 `candidate-integration.spec.ts` 的 D.3-5c、D.3-6d（3D 候選頁的像素比對），也就是 main 既有的 #36。
  - `/islands/candidate` 的 HTML 沒有 `.floor` 的 class，這條規則選不到那一頁的任何元素。
- 合併 main `14948f3`（CLD-3a，338 堂）之後：build 通過（370 個 HTML）；`phone-controls.spec.ts` 30/30 通過；375 px 量測 338 堂課，4164 個控制項全部 16 px（CLD06 有 34 個，CLD07 有 7 個），沒有一頁水平溢出。
- 合併 main `a0bca32`（MIS-BPMN，#162）之後：build 通過（370 個 HTML）；`phone-controls.spec.ts` 30/30 通過；375 px 量測 338 堂課，4190 個控制項全部 16 px（MIS-BPMN 的 MIS04 有 39 個，MIS08 有 58 個），沒有一頁水平溢出；TypeScript、ESLint、`curriculum`／`route-contract` 的 Vitest（95/95）通過，洩題掃描 clean。
- #163 合併為 `3793a66` 之後的 Production 檢查（2026-12-10，Vercel 部署成功）：DB11、KUB13、CN19、CLD07 在 iPhone 13 與桌機 1280 各跑一次，8/8 通過。iPhone 13 上四堂課的控制項（28、58、4、7 個）全部 16 px；桌機（滑鼠）維持原本的 12／13 px。都沒有水平溢出與 console error。
- 沒有涵蓋：真機的 iOS Safari（只以 Chromium 模擬 iPhone 13 的觸控與寬度）、Firefox、WebKit。
### MIS-BPMN：MIS04、MIS08 升為 1.1.0，加上 BPMN 圖（2026-12-11，批次 84，`mis/bpmn-upgrade`，最後合併 main `14948f3`）

- **升版，不是新課**（+0）：MIS04、MIS08 各加一張 BPMN 範例圖與一個 BPMN 建圖練習（`model-diagram` 的 MD1、MD2，活動仍是 `case-analysis`），完成 [MIS0](../curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md) §9.1a 第 1 項的追蹤工作；實作紀錄在 MIS0 的 MIS-BPMN 一節。測驗、case 練習、課程編號、網址、單元與先修都沒有改。
- **改到的既有測試**（同樣嚴格）：寫死「只有 SA06、SA07 用 `model-diagram`」的斷言改成逐一列出 SA06、SA07、MIS04、MIS08（`curriculum`、`sa-capability`、`model-capability`、`mis-capability`）；MIS04、MIS08 的整列逐欄比對（版本 1.1.0、有 cases 也有 models）。`e2e/model-diagram.spec.ts` 自動涵蓋兩個新練習。
- **結果**（隔離副本：SA07 的樹＋本批 `32786bd`，旗標關，JDK 在 PATH）：
  - TypeScript 0 個錯誤（含 e2e 的 spec）；ESLint 0 個錯誤。受影響的 Vitest 15 個檔案 714 項通過。
  - **Vitest 完整執行**（6 個 worker，203 個檔案）：第一次 6,335 項通過、`tests/world-review.test.tsx` 的 release build 測試逾時 1 項；第二次 53 項逾時，全部在「each terminal lesson, validated on its own first」（KUB、CICD、SRV，5 秒），當時我同時在另一個副本跑型別檢查、一個 Vitest 檔案與 node_modules 的複製，是自己造成的負載（輸出保留）；第三次沒有其他工作同時執行：6,336 項全部通過（9 項略過）。
  - **Production build**（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）：360 頁；360 頁的初始 JavaScript 都與 SA07 的建置相同（兩堂課的編輯器延後載入）。
  - **E2E**（桌機＋手機 Chromium，2 個 worker）：183 項通過、1 項跳過（既有：剪貼簿只在桌機測）。只用鍵盤從起始圖建出兩個新練習的參考圖並通過檢查，範例圖的文字版逐行比對，375 px 不水平捲動。
  - **洩題掃描**：乾淨。**進度文件**：以腳本重新產生，兩個 `--check` 都通過。
- **合併 main 之後**（2026-12-10～11）：先後合併 SA07 的同步分支（含 #143 MIS-4a、#158 MIS-4b、#159 CLD-2）、main `1045150`（#154 SA07）與 `2bdebe5`（#160 DSY-1）。MIS-4a、MIS-4b 已用 MIS0 §16、§17，MIS-BPMN 的紀錄改為 §18；`tests/mis-capability.test.ts` 的逐欄表格含 MIS10–MIS14 與 `models` 欄；`tests/sa-capability.test.ts` 保留 DSY-1 的寫法。重跑（隔離副本＝本分支的樹，旗標關）：TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告，與 main 相同）；受影響的 Vitest 16 個檔案 780 項通過；兩個進度文件以腳本重新產生（已發布 336，最近一批第 84 批：升版 MIS04、MIS08），`--check` 通過；Production build（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）與 main `2bdebe5` 的建置各 373 頁，**373 頁的初始 JavaScript 完全相同**，靜態檔案只差三個 build id 的 manifest（大小相同）；E2E（`model-diagram`、`case-analysis`、`curriculum`，桌機＋手機 Chromium，2 個 worker）209 項通過、1 項跳過（既有：剪貼簿只在桌機測）；洩題掃描乾淨。
- **最後一次同步**（2026-12-11）：合併 main `14948f3`（#161 CLD-3a，已發布 338）。只有 TESTING_STATUS 與產生的進度文件衝突（本節放在 CLD-3a 之上；進度文件以腳本重新產生）。重跑：TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告）；受影響的 Vitest 16 個檔案 781 項通過；兩個進度文件 `--check` 通過（已發布 338，+0；最近一批第 84 批：升版 MIS04、MIS08）；Production build 與 main `14948f3` 的建置各 375 頁，**375 頁的初始 JavaScript 完全相同**，靜態檔案只差三個 build id 的 manifest（大小相同）；E2E（`model-diagram`、`case-analysis`、`curriculum`，桌機＋手機 Chromium，2 個 worker）211 項通過、1 項跳過（既有：剪貼簿只在桌機測）；洩題掃描乾淨。
- **合併後的 Production 檢查**（2026-12-11）：[vince115/logic-island#162](https://github.com/vince115/logic-island/pull/162) 合併為 main `a0bca32`，Vercel 部署成功。桌機 1280 與 iPhone 13（Chromium）：MIS04、MIS08 的 BPMN 範例圖有文字版、建圖編輯器延後載入、起始圖檢查不通過、手機沒有水平捲動且選單至少 16 px；SA06、SA07 不變；首頁與 `/curriculum` 不下載編輯器。60 項有 4 項第一次失敗，原因是檢查程式找錯元素（個案分析練習的區塊名稱）；改正後重查那一部分，16 項全部通過。
- **沒有做**：Firefox、WebKit、螢幕閱讀器與真機。

### CLD-3a：CLD06–CLD07（2026-12-10，批次 88，`cld/3a-batch`，合併 main `0b29645` 之後）

- 發布 CLD06 物件儲存（case-analysis：CA1、CA2、CA7、CA8，5 個練習，8 題）與 CLD07 託管資料庫（architecture-diagram 的 DB19 系統模擬 `content.ops` 加上 network-protocol 的 firewall 任務，4 個練習，8 題）；新增單元「儲存與資料庫」，不需要新引擎。已發布 336 → 338（在 SA07 #154、DSY-1 #160 之後合併，main `2bdebe5`）。
- 測試的改動（門檻都沒有降低）：cloud-capability 的島嶼、單元與數字空格斷言（8 → 13 個空格）；新增 CLD07 的測試，對每個 ops 練習檢查參考答案通過、每個典型錯誤都不通過（`tests/curriculum-db.test.ts` 只檢查資料庫島）；case-analysis 名單明列 CLD06（CLD07 不是 case-analysis）；`e2e/case-analysis.spec.ts` 加 CLD06 一列；路由快照 +`object-storage`、`managed-databases`。
- 在 `638a7b0` 上（負載約 4）：TypeScript、ESLint 0 個錯誤；Vitest 完整 209 檔 6438 passed／9 skipped，0 failed；建置 366 頁（+2）。E2E 旗標關（navigation、curriculum、island-interactions、regional-world、network-protocol）133 passed；case-analysis 的 CLD01、CLD02、CLD05、CLD06 與 MIS05（桌面與手機，1 worker）10 passed，島嶼名單 2 passed；旗標開（navigation、curriculum、island-interactions、regional-world）175 passed。
- 同步 main `2bdebe5`（#154 SA07、#160 DSY-1）之後，在 `ec9460c` 上：case-analysis 名單取 main 的 DSY01–DSY03（排在 CLD 之前），保留明列的 CLD01、CLD02、CLD05、CLD06；Vitest 210 檔 6526 passed／9 skipped，0 failed；建置 370 頁；E2E 旗標關 135 passed，case-analysis CLD01／02／05／06 與島嶼名單（桌面與手機，1 worker）10 passed，旗標開 177 passed；洩漏掃描乾淨。
- 瀏覽器（本機 next start 127.0.0.1:3125）：CLD07「測試環境的資料庫：能還原到哪一刻」填 240／1439（只回到較早的快照）時兩格都附上說明而不通過，填 1675／4 顯示「正確」。375 px：CLD06、CLD07 都沒有水平捲動；CLD06 的 34 個控制項都是 16 px。
- 已知、既有的問題（不是 CLD-3a 造成）：CLD07 的 11 個控制項在 375 px 是 12–13 px，來自 DB19 的系統模擬與 network-protocol 的元件；DB19 在同一個建置裡也是 11 個 12–13 px。已一併交給負責 16 px 修正的 Session。
- 洩漏掃描：歷史（origin/main..HEAD）與 `.next` 都沒有私有題目內容；兩課沒有真實的雲端業者名稱，位址只用文件用的範圍與私有網段。

### CLD-2 的合併與 Production 驗證（#159，2026-12-10，main `0b29645`）

- #159 在合併 main `232be98`（#157、#158）後由 Project Coordinator 以 merge commit 合併；Vercel 成功。
- Production：CLD03、CLD04、CLD05 回 200，CLD06 回 404（尚未發布）；`/regions/sys` 79 堂已開放，雲端基礎設施島 5 堂已開放，路線 K 全端部署「路線共 62 堂 · 已開放 62 堂」沒有「規劃中」。
- CLD03「月底整理開發帳號」：典型錯誤（終止 report-1）不通過，理由是根磁碟 disk-0002 已刪除；重設後的參考解答「全部通過」，帳單 TOTAL 8880 元／月。CLD05 觀念測驗 9／9，「我已讀完」後重新載入仍是「已完成」。
- 375 px：三頁都沒有水平捲動，console 沒有錯誤；CLD03 的 3 個、CLD05 的 50 個控制項都是 16 px；CLD04 的 7 個 network-protocol 控制項是 12 px（既有的共用元件問題，見上）。

### DSY-1：設計系統島 DSY01–DSY03（2026-12-09，`dsy/1-batch`，疊在 #152 與 #150 之上）

批次 80。隔離副本的樹與分支相同（旗標關，node_modules 以 clone 複製；build 不能用連結的 node_modules）。

- TypeScript 通過；ESLint 0 個錯誤（12 個警告都在沒有改的檔案，與 main 相同）。
- Vitest 完整：**202 檔、5944 passed／430 skipped／0 failed**。
  - 略過的是 Java 與私有題庫的測試：這台機器沒有 JDK，副本旁也沒有題庫。CI 的 gates 有 JDK。
  - 第一次執行有 27 個失敗。原因有兩類：島嶼順序、島數與課數的契約清單還沒加上新島；`dsy-capability` 驗證整份課綱時超過 5 秒。
  - 清單逐一補上（每一份都列出 DSY01–DSY03）；`dsy-capability` 先跑 `validateTerminalLessonsFirst()`（同 SRV-5）。沒有放寬斷言或時限。
- 路由快照（`route-contract`）只多了 `what-is-a-design-system`、`design-tokens`、`token-tiers`，每個 build 各一次。
- Production build 通過，預先產生的 HTML 由 354 增為 357（三堂課的頁面）。
- 初始 JavaScript（預先產生的 HTML 引用的 script）與基準 `6bd5710` 逐位元組相同：
  - `/` gzip 221,913 B；`/curriculum` 207,436 B；`/regions/design` 204,927 B。
  - `static/chunks` 的 JS 內容集合相同（0 個不同）。DSY 三頁與 IXD 的課程頁載入同樣的 15 個 script。
- E2E（副本的 production build；Chromium 桌機 1440 與手機 iPhone 13；2 個 worker；預設 30 秒時限）：
  - `curriculum`、`navigation`、`island-interactions`、`case-analysis`、`webcode-lessons`：**461 passed／9 skipped／0 failed**。
  - 每堂課的每個練習：起始內容不通過；以鍵盤填入參考解答後通過；重設回到起始。DSY03 的 token 控制項是原生 select，以輸入選項開頭的文字選取。
    以 JSON reporter 確認：DSY 的 10 項（桌機、手機）沒有任何 `keyboard-not-covered` 標註，Chromium 裡每個控制項都是以鍵盤設定的。Firefox、WebKit 沒有跑。
  - 新增的 320、375、390 px 測試（與 IXD04–IXD14 共用同一段檢查）：DSY01–DSY03 桌機與手機都通過，IXD 那一項也重跑通過。
- 只在副本的補充檢查（不提交）：
  - 渲染矩陣：DSY01–DSY03 × 桌機 1440／手機 320、375、390 × 淺色／深色，共 24 次。每次都是 200；網站的 console 與 page error 0、字面 Markdown 0、水平溢出 0。深色以頁首的「時間：」按鈕切到 `data-theme="dark"`。
  - 完成流程（桌機）：三堂依序全對、讀完，重新整理後保留「已完成」。島的進度依序是 1／3、2／3、3／3，最後顯示「已完成所有目前開放的課程」，另有 9 堂規劃中。
- 洩題掃描：`origin/main..HEAD` 62 段文字、`.next` 4345 段文字，都沒有私有題目的內容。私有題庫只讀取。
- 合併 main `8d5e695`（MD2，#144）之後的樹：
  - 衝突只有本檔（兩邊各加一段，都保留）。`schema.ts`、`lessons.ts`、MIS 與 SA 的能力測試自動合併，兩邊的改動都在；兩個進度文件重新產生後不變。
  - 完整 Vitest 在機器負載 15–25（其他 Session 的 build）時：204 檔、5996 passed／14 failed／430 skipped。14 項都是逾時（5 秒或 30 秒），沒有斷言失敗：終端機重播 KUB09–KUB12、CICD13、CICD15，AIF06 的 Python，`curriculum-sql` 的 DB11、DB12，`world-review` 的發布建置那一項。
  - 那 6 檔單獨重跑：530 passed，只有 `world-review` 那一項又逾時。
  - 它單獨跑 3 次：本批的樹 3.1–3.6 秒通過；沒有本批的 main `8d5e695` 2.5–5.0 秒，其中一次 5017 毫秒逾時。是既有的負載逾時，不是本批造成的；時限沒有改。
- 合併 main `fe632d1`（CLD-1，#156）之後的樹：兩批各加一座島，22 個檔案衝突，每一份清單兩座都保留（`design-systems` 在 `interaction-design` 之後、`cloud-infrastructure` 在 `network-servers` 與 `devops-cicd` 之間）；規劃中的學科島 6 → 4，課綱目錄改為二十五座島，已發布 324 → 327。TypeScript 通過；完整 Vitest（機器負載 1.5–6）**207 檔、6045 passed／430 skipped／0 failed**。
- W18d（#152）合併為 `a3ce571` 之後的 Production 檢查：Vercel 部署成功；UI13 深色模式與主題的頁面沒有 console error，四個練習、18 個面板控制項都在，第一個練習的起始內容按「檢查」得到量測後的未通過（例如對比 1.12:1，需要 3:1）。W18d 的 token 控制項在 main 上還沒有課使用，由本批第一次用到。
- 合併 main `1045150`（SA07，#154）之後的最後一棵樹 `a35dd7a`（#160 的 head，2026-12-10；DSY-2 的分支補記，以免改動 #160 的 head）：
  - ESLint 0 個錯誤（12 個警告）；Vitest 210 檔、6104 passed／430 skipped／0 failed；build 368 個 HTML。
  - 初始 JS 與合併前相同：`/` gzip 221,913 B、`/curriculum` 207,436 B、`/regions/design` 204,927 B。DSY03 的頁面由 923,195 B 變為 939,315 B（gzip），增加的部分是 main `c62fd09..1045150` 的 `src` 改動，DSY-1 在這段沒有改 `src`。
  - E2E（curriculum、navigation、island-interactions、case-analysis、webcode-lessons，桌機＋手機）481 passed／9 skipped／0 failed；`regional-world` 旗標開 42 passed／8 skipped。
  - 洩題掃描：`.next` 4275 段文字、`origin/main..a35dd7a` 158 段文字，都沒有私有題目的內容。
  - GitHub 的 gates 第一次在「Chromium for the web-code lesson tests」失敗：runner 的 apt 只取得 packages.microsoft.com 的索引，找不到 Playwright 需要的字型套件，測試沒有執行。重跑一次全部步驟都執行並通過。這是 runner 的 apt 來源問題，與本批無關；之後的 PR 若再出現，要修 workflow 的這一步，不能只靠重跑。
- #160 合併為 `2bdebe5` 之後的 Production 檢查（2026-12-10，Vercel 部署成功）：桌機 1280 與 iPhone 13 各跑一次，10/10 通過。
  - DSY01–DSY03 都回應 200、標題正確；本身寬度與 375 px 都沒有水平溢出；沒有 console error。
  - 起始內容按「檢查」都不通過：DSY01 的個案板「還有 13 個地方不符合規則」；DSY02 第一個 web-code 練習「還沒通過：3 項未通過。」；DSY03「還沒通過：1 項未通過。」。
  - `/regions/design` 顯示設計系統島「3 堂已開放」，數位設計群島 32 堂已開放；`/curriculum` 顯示「336 堂課，二十五座島。」
- 沒有涵蓋：Firefox、WebKit、真機、螢幕閱讀器。自動化檢查不等於符合無障礙規範；對比只量了文字與 DSY02 搜尋框的邊框。

### SA-2b：SA07 流程建模：DFD 與 BPMN（2026-12-09，批次 83，`sa/2b-sa07`，疊在 main `8d5e695` 之上；系統分析與設計島 7／20）

- 發布 SA07（[SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §19.11）：8 段、8 張範例圖、3 個建圖練習（環境圖、第 1 層 DFD、BPMN）、9 題測驗。`process-model` 改為已實作。課程內容的建構函式搬到 `src/lib/model/build.ts`（搬移前後 SA07 的內容以 JSON 比對相同）；編輯器標題在英文記法名稱前加一個空格。
- **改到的既有測試**（同樣嚴格）：`curriculum`、`model-capability`、`sa-capability`、`island-registry`、`region-overview`、`world-paths`、`model-flow-dom`、`route-contract` 的快照（多一條 `process-modeling-dfd-bpmn`）。E2E：`model-diagram`（SA07 每個練習只用鍵盤建出參考圖）、`case-analysis`（島嶼連結數改為已發布的課數）、`curriculum`、`regional-world`。
- **結果**（隔離副本：main 的樹＋本批，旗標關，JDK 在 PATH）：
  - TypeScript 0 個錯誤（含 e2e 的 spec）；ESLint 0 個錯誤（12 個警告，與 MD2 相同）。
  - **Vitest 完整執行**（6 個 worker）：第一次 6,335 項通過、1 項逾時（`tests/world-review.test.tsx` 的 release build 測試，5 秒）、9 項跳過；這一項單獨執行在 MD2 的樹與這個分支都是約 1.4 秒（1,448／1,422 ms）。同樣 6 個 worker 的完整執行，MD2 的樹 6,336 項全部通過，這個分支的第二次也 6,336 項全部通過（203 個檔案，468 秒）：是負載下的偶發逾時，不是這一批造成的。第一次的紀錄保留在隔離副本。
  - **Production build**（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）：通過，360 頁（多一頁 `/curriculum/process-modeling-dfd-bpmn`）。
  - **初始 JavaScript**（對 MD2 的建置）：`/`、`/curriculum`、`/world`、`/learn`、`/regions/cs` 相同；每個課程頁 2,756,035 位元組（原始）不變，SA07 的頁面也是同樣 15 個檔案。延後載入的編輯器 chunk 多 34 位元組（標題的空格）。CSS 相同。
  - **版面**（Chromium，桌機與 375 px）：SA07 的 16 張圖（範例、練習上方固定的圖、參考答案與編輯器的預覽）文字都在形狀裡、沒有超出容器；手機的 `document.scrollWidth` 是 375。截圖保留在隔離副本。
  - **E2E**（`model-diagram`、`case-analysis`、`curriculum`，桌機與手機 Chromium，2 個 worker，正式建置的 `next start`）：179 項通過、1 項跳過（既有：剪貼簿只在桌機測）。`regional-world` 的「CS region」兩項（桌機與手機）：4 項通過。第一次執行時 Playwright 的環境沒有設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，四項都被略過；補上之後重跑。
  - **洩題掃描**：乾淨。**進度文件**：以腳本重新產生，兩個 `--check` 都通過。
- **合併 main 之後**（2026-12-10）：先後合併 main `fe632d1`（#143 MIS-4a、#153、#156 CLD-1）、`a3ce571`（#152 W18d）、`5dd20e2`（#150 由目錄計算課數、#155 UX-0 文件）、`c62fd09`（#17、#19：只有 P9 的規劃文件，沒有衝突）與 `0b29645`（#157、#158 MIS-4b、#159 CLD-2；已發布 332，SA07 之後 333）。衝突只在測試與文件：SA07 在 CLD-1 的個案課旁邊仍只宣告 `model-diagram`；課數改用 #150 的計算式，不再寫死；case-analysis 的名單在 MIS-4b（MIS11 不是）與 CLD-2（CLD01、CLD02、CLD05）之外，SA07 仍除外；批次 83 依合併順序排在 87 之後；TESTING_STATUS 依新到舊並存。重跑（隔離副本，旗標關）：TypeScript 0 個錯誤、ESLint 0 個錯誤（12 個警告），受影響的 Vitest 檔案全部通過；兩個進度文件以腳本重新產生，`--check` 通過；洩題掃描乾淨。完整的 Vitest、build 與 E2E 由 `gates` 在同步後的 head 上重跑。
- **合併與 Production 驗證**（2026-12-10）：#154 由專案協調者合併為 main `1045150`（已發布 333）。Vercel 的狀態成功之後，以 Playwright 對 https://logic-island-psi.vercel.app 檢查（桌機 Chromium 與 iPhone 13）：40 項全部通過——首頁與 `/curriculum` 200 且不下載編輯器、`/curriculum` 連到 SA07；SA07 200、標題、課文分開「BPMN 的規定」「DFD 的規定」與「本課的規則」、三個練習的編輯器載入、19 個文字版、三張起始圖檢查都不通過、390 px 不水平捲動；SA06 與之前相同（編輯器、文字版、起始圖不通過、不水平捲動）；MIS04、MIS08 仍是 1.0.0（沒有建模編輯器）。
- **沒有做**：Firefox、WebKit、螢幕閱讀器與真機；SA08 起要 MD3–MD4。

### CLD-2：E41 `cloud` 與 CLD03–CLD05（2026-12-10，批次 87，`cld/2-batch`，疊在 main `a3ce571` 之上；雲端基礎設施島 5／15）

- 終端機引擎階段 E41 `cloud`（[CLD0_E41_CLOUD](../curriculum/CLD0_E41_CLOUD.md)）與三堂課。整合時修正：`terminalContentProblems` 原本拒絕以 VM 名稱寫的 E7 `ssh` 檢查（文件說可以用），改為只在有 `cloud` 的機器上接受合法的 VM 名稱，並在 `tests/terminal-e41-checks.test.ts` 加上測試；文件 §9 的 `nproc`／`free`（profile 沒有）改為 `egret vm show`／`top -bn1`。
- TypeScript、ESLint（src、tests、e2e）0 個錯誤；Vitest 完整 209 檔 6423 passed／9 skipped／0 failed（`--maxWorkers=3`，410 秒）：每一堂已發布的終端機課重播結果不變，E41 新增 37 項＋1 項 ssh 檢查的驗證。
- 建置 359 頁（+3）。E2E（`playwright.iso.config.ts`，桌面 1440×1000、reducedMotion）：旗標關閉 curriculum、navigation、island-interactions、regional-world、network-protocol 133 passed／63 skipped；case-analysis 的 CLD01、CLD02、CLD05（桌面與手機，1 worker）6 passed，島嶼能力清單 2 passed；旗標開啟 regional-world、island-interactions、navigation、curriculum 175 passed／13 skipped。
- 瀏覽器（本機 next start 127.0.0.1:3125）：CLD03 練習「修好失敗的初始化腳本」以鍵盤輸入典型錯誤（stop／start，公有 IP 由 203.0.113.10 換成 .11）→「初始化腳本以結束狀態 100 失敗」；重設後輸入參考解答，`curl` 回應「Lighthouse Books shop」→ 全部通過；375 px 不水平捲動，三個指令欄 16 px，主控台沒有錯誤。CLD04 375 px 不水平捲動。
- 同步 main `c62fd09`（#150 推導式計數）與 `232be98`（#157、#158 MIS-4b）之後（2026-12-10）：衝突取 main 的推導式，case-analysis 名單保留 CLD05（CLD03 是 terminal、CLD04 是 network-protocol，所以不能用整座島或 `ids('CLD', CLD_DONE)`）；`pathLine` 對全開的路線不印「其餘 N 堂規劃中」（與 region-page.tsx 一致）。在 `c980c29` 上：Vitest 6430 passed／9 skipped，AIF06 的 Python 測試在負載約 21 時 5 秒逾時 1 個，負載 7.5 時單獨重跑 `python-capability` 217 passed；E2E 旗標關 131 passed、旗標開 175 passed，0 failed。
- 已知、既有的問題（不是 CLD-2 造成）：`network-protocol` 練習的控制項在 375 px 是 12–13 px（CN19 在同一個建置也是），低於 iOS 不放大的 16 px；CLD04 沿用。另案處理，不在本批修改共用元件。
- 初始 JS：`/`、`/curriculum`、`/regions/sys` 與 main `fe632d1` 逐位元組相同；課程頁共用的程式由 2,756,854 增為 2,802,922 位元組（gzip 916,501 → 932,485，+1.7%），是 E41 引擎進入共用的終端機程式（E1–E40 也都在這裡）。沒有預算門檻；把終端機階段拆出共用程式是另一個工作。
- 洩漏掃描：歷史 47 段、`.next` 6645 段，都沒有私有題目內容。新增內容沒有真實雲端業者名稱（只有待決的 CLD08 標題留在規劃文件），公有位址只用文件用的範圍。

### CLD-1 的合併與 Production 驗證（#156，2026-12-10，main `fe632d1`）

- #156 在合併 main `5215c20`（#143、#153）後重跑 trials-ci 與 Vercel 都成功，以 merge commit 合併為 `fe632d1`。
- Production：`/curriculum/cloud-computing-fundamentals`、`/curriculum/regions-zones-and-accounts`、`/curriculum`、`/regions/sys` 都是 200；CLD03 的網址 404（未發布）。CLD02 可用區練習：「500 次/秒」→「填一個數字」（另一處方案不完整，共 2 處）；改成 500 與完整方案 → 全部通過；重設清空三個欄位與回饋。測驗 9／9、「我已讀完本課內容」→ 已完成，重新載入後仍是已完成。375 px：不水平捲動、34 個控制項都是 16 px、主控台沒有錯誤。`/regions/sys`：89 堂課程、76 堂已開放，雲端基礎設施島「部分開放」「2 堂已開放 · 前往課綱」連到 `/curriculum#island-cloud-infrastructure`；課綱目錄本島 15 堂、2 個連結。實際增量 322 → 324。
- 島嶼卡片的說明（既有的島嶼設定）仍寫著「AWS／GCP 服務對照」，和 CLD08 的命名一起等負責人決定。
- case-analysis 375 px 16 px 的偶發失敗：DIAG 顯示兩個 animation frame 後就是 16 px（重繪時機，不是 CSS）；測試修正由 FE 負責（#157，只改測試，16 px 門檻不變）。

### MIS-4b：MIS10–MIS14（2026-12-09，批次 81，`mis/4b-batch`，疊在 MIS-4a 合併後的 main `5215c20` 之上）

- 發布 MIS10 供應鏈管理 SCM（CA10 的範例與逐週探索器）、MIS11 資料倉儲與 OLAP（`sql-playground`，資料集 `warehouse`，SQL 與 ER）、MIS12 商業智慧（`kpi-dashboard`）、MIS13 決策支援系統、MIS14 IT 治理；已發布 324 → 329（main 已有 CLD-1），管理資訊系統島 9 → 14／20，8 個單元。
- 測試的改動（門檻都沒有降低）：數量與形狀的斷言改成 14 堂與 329 堂；`tests/curriculum-db.test.ts` 的 ER 檢查涵蓋每一堂宣告 `er-diagram` 的完成課（MIS11），內容大小的規則仍只限資料庫島；`e2e/sql.spec.ts`、`e2e/db-activities.spec.ts` 依能力選課（涵蓋 MIS11 的 SQL、ER 練習）；`e2e/case-analysis.spec.ts` 新增探索器的鍵盤與 375 px 測試，數字與伺服器的 `explorerRuns` 比對；`route-contract` 的快照多五個網址。
- 頁面與載入：沒有新增用戶端程式碼；課程頁、`/`、`/curriculum`、`/world` 的初始檔案與 MIS-4a 的建置逐檔 sha256 相同，MIS10 與其他課程頁是同一組 15 個；探索器的資料只在 MIS10 的 HTML（18,588 個位元組，gzip 後整頁多 1,392）。
- 結果：主導者在檢查副本（main `5215c20`，即 MIS-4a 合併後，加上本批）執行：TypeScript 0 個錯誤（含 e2e 的 spec）；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）；Vitest 完整 205 檔 6369 passed／0 failed／9 skipped（第一次執行）；release build（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）364 頁（main 359）；E2E `case-analysis`、`case-board-hydration`、`curriculum`、`sql`、`db-activities`、`model-diagram`、`navigation`、`island-interactions` 桌機＋手機（4 個 worker）253 passed／9 skipped／0 failed；`regional-world`（2 個 worker，旗標）38 passed／8 skipped／4 failed，4 項是 main 自 #145 起的 AI 區斷言（「3 座已開放 · 4 座規劃中」與 AI 工程與 MLOps 島「規劃中」，#150 修正），main 本身同樣 4 項，管理資訊系統島的斷言都通過。以 `next start` 開啟本批的建置：MIS10–MIS14 在 1280 與 375 px 都是 200、主控台沒有錯誤、沒有水平捲動，只有 MIS10 下載探索器的 chunk。較早在 #146 合併前的樹上第一次 E2E 246 passed／9 skipped／3 failed：MIS12 兩項是真的錯（兩張卡片前 24 個字相同，選單的無障礙名稱重複），改了內容並在 `mis-capability` 加上每個情境的卡片名稱互不相同的檢查（舊內容會失敗）；`island-interactions` 一項是負載下的逾時，本分支與基準各重跑 12 次都通過。洩題掃描：本批的檔案、提交與建置的課程頁都乾淨。
- 觀念測驗 40 題逐題核對答案與解說的算式；MIS11 的數字以 sql.js 在 `warehouse` 上重算（MIS0 §17）。
- 沒有做：真機；Firefox 與 WebKit 的練習板。

### W18d：token 參照與選擇器範圍的 token（2026-12-09，`dsy/w18d-token-controls`，疊在 main `8278a5b` 之上）

設計系統島（DSY-0 稽核 G1、G2）需要的面板控制項；規則見 [UI0_DESIGN_LAB_CAPABILITY](../curriculum/UI0_DESIGN_LAB_CAPABILITY.md) 的 W18d 紀錄。隔離副本 `w18d`（node_modules 連到同一份安裝），旗標關。

- TypeScript、ESLint 通過。
- Vitest：`webcode-controls`、`webcode-controls-dom`、`ui-capability`、`ixd-capability`、`curriculum`、`webcode-capability` 共 6 檔 **425 passed**。新增：控制項驗證 6 個（形狀、自我參照、循環、未宣告、未使用、選擇器範圍）、DOM 1 個（下拉選單、送出、參考解答、重設）。
- Chromium：`webcode-runner` 的 W17／W18／設計檢查 **26 passed**，其中新增的 W18d 測試以 verbose 確認實際執行（✓，不是略過）。它驗證：
  - 範例 lesson 的行為檢查沒有問題；
  - 解答四步全過；
  - 把別名換成寫死的色碼，在「換品牌藍」那一步失敗；
  - 拿掉深色規則，在主題那一步失敗；
  - Chromium 會解析自訂屬性裡的 `var()`。
- `curriculum-webcode`：所有已發布的 web-code 課 **169 passed**。
- 迴歸：UI01–UI15、IXD01–IXD14 的 130 份面板 CSS（27 堂課的範例、起始、解答與每個錯誤答案），改動前（`8278a5b`）後逐字相同。
- 未執行：E2E（沒有課程用到新種類；DSY-1 的課程 E2E 會在桌機與手機上操作它）。

### MIS-4a：CA10 供應鏈週期模擬與 SQL 資料集 `warehouse`（2026-12-09，`mis/4a-ca10`，疊在 main `c077683` 之上；引擎批次，沒有課）

- 個案分析引擎加上 CA10（`src/lib/case/supply.ts`：固定的五條訂貨規則、每一層的逐週紀錄與各層訂單波動的虛擬表格、驗證與上限；範例另有延後載入的逐週探索器 `supply-explorer.tsx`），SQL 資料集 `warehouse`／`warehouse-b`（星狀綱要：一張事實表、三張維度表），`MIS_SHAPES` 加上 MIS10–MIS14（MIS11 是 `sql` ＋ `er-diagram`），`CASE_STAGES_BUILT` 是 CA1–CA4、CA7–CA10（MIS0 §16）。已發布仍是 318。
- 新測試：`tests/case-supply.test.ts` 16 項（手算的例子、截斷、平均的進位、前置時間 0 與 2、四條鏈上分享都降低上游的放大倍數、以只用整數的獨立實作交叉核對 96 組設定、虛擬表格與查詢、驗證訊息）、`tests/case-supply-dom.test.tsx` 8 項（情境頁的輸入與規則、`worked` 才有虛擬表格與探索器、練習的說明；探索器的原生控制項、`Stepper`、`aria-live` 的每週一行、分享與預測方式即時改變表格；探索器的資料在伺服器算好、每一種設定都是引擎的結果且可序列化；探索器自己的載入中與載入失敗字樣，不是練習板的）；`tests/sql-engine.test.ts` 多 2 項（星狀綱要的外鍵都對得上、營收＝數量×單價、隱藏資料改變每一個彙總的答案）。修改的測試只改「已建的階段」與 MIS_SHAPES 的列：`mis-capability`（MIS10–MIS14 可建構、MIS15–MIS20 不行、CA11 代替 CA10 當「未建」的例子）、`sa-capability`、`ui-capability`、`ixd-capability`。`e2e/case-analysis.spec.ts` 多一項：首頁、課綱、SA01、MIS09 不下載探索器的程式（有 `worked` 供應鏈範例的課才下載；MIS10 發布前沒有這種課）。
- 初始 JavaScript（整合負責人的決定，不是產品負責人的批准；MIS0 §16.6）：兩份 release build（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）逐檔比對。`/`、`/curriculum`、`/world`、`/islands`、`/trials`、`/learn`、`/learn/color-contrast`、`/regions/design`、`/regions/cs` 逐位元組相同；課程頁（量了 SA01、MIS01、MIS08、MIS09、F01、DB01、WEB01、UI10、IXD03，15 個檔案）＋819 原始／＋458 gzip／＋478 brotli：探索器的 `next/dynamic` 載入器、它自己的載入中與載入失敗字樣（整合負責人的條件）與 chunk 表的一項。課程頁的初始檔案裡沒有 CA10 引擎、探索器或資料集的程式；練習的 chunk 與 main 逐位元組相同；探索器的 chunk 4,021／1,873 gzip，只有 `worked` 供應鏈範例的頁面下載。沒有測試固定課程頁的初始 JavaScript，沒有改任何門檻。
- 結果（暫存的檢查副本，main `c077683`＋本批）：tsc 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）；Vitest 202 檔：第一次完整執行（探索器改成由伺服器先算之前）6250 passed／0 failed／9 skipped；改完之後再跑一次是 6248 passed／4 failed／9 skipped。4 個失敗都是 5 秒上限的逾時（5,015–5,303 ms）：KUB11、KUB12 的終端機課，以及讀取 release build 的 world-review，都與本批無關。當時其他 session 的跨瀏覽器測試讓負載到 20–36；只重跑這四個檔案時，main `c077683` 在同樣負載下失敗 29 項。本批改動的測試（`case-supply` 兩個檔）24／24 通過；乾淨的完整執行以 CI 的 `gates` 為準；release build 通過（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）。E2E 桌機＋手機：`case-analysis`、`case-board-hydration`、`curriculum`、`sql`、`db-activities`（4 個 worker）206 項 203 passed／1 skipped／2 failed，兩個失敗是新測試把共用 chunk 裡探索器的載入字樣誤認成探索器（改成只認探索器 chunk 的字串後 2／2 passed）；`regional-world`（旗標，2 個 worker）39 passed／8 skipped／3 failed：`stress=glb` 兩項在 main `c077683` 同樣條件下也失敗（已知），手機的「焦點跟著網址」重複 3 次本分支 3／3、main 2／3，都是負載下的 3D 不穩定（`/world*` 的初始 JavaScript 與 main 逐位元組相同）。詳細見 MIS0 §16.7。
- 合併 main `ee3d935`（#146：只改 e2e 的輸入轉接與文件，沒有 `src/`）之後的樹，同一個副本、同樣的建置：tsc 0 個錯誤；ESLint 0 個錯誤（同樣 12 個警告）；Vitest 202 檔 6251 passed／1 failed／9 skipped，唯一的失敗是 AIF06 的 Python 測試 5,502 ms 超過 5 秒上限（與本批無關，`python-capability` 單獨重跑 203 passed）；release build 355 頁，課程頁、`/`、`/curriculum`、`/world`、`/learn`、`/trials`、`/islands` 的初始檔案與上一次量的建置逐檔 sha256 相同（§16.6 的數字不變）；E2E `case-analysis`、`case-board-hydration`、`curriculum`、`sql`、`db-activities` 以 4 個 worker：205 passed／1 skipped／0 failed；`regional-world` 以 2 個 worker（測試程序帶旗標）：42 passed／8 skipped／0 failed。
- 沒有做：沒有 MIS10–MIS14 的頁面，探索器只在 jsdom 測過，沒有在瀏覽器量 375 px 與鍵盤操作（MIS10 發布時做）；ER 與 SQL 的課程測試、E2E 擴充到 MIS11 隨 MIS11 的課一起做；真機。
- Production（合併 #143 之後，main `5215c20`，Vercel 的狀態 success）：以 Playwright 開啟九堂已發布的 MIS 課（MIS01–MIS09），1280 與 375 px 都是 200、主控台沒有錯誤、沒有水平捲動、練習板載入（沒有「練習正在載入…」或失敗的字樣）；每頁都下載含探索器載入器的 chunk，沒有一頁下載探索器本身的 chunk（目前沒有已發布的課用到它）。合併前的 Production 兩者都沒有。

### MD2：model-diagram 的流程核心、BPMN 與 DFD（2026-12-09，`md2/flow-engine`，最後合併 main `a1fd65e`；只有引擎，沒有新課）

- 建好 `model-diagram` 的引擎階段 MD2（[SA0](../curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md) §19）：
  - 流程核心：可達、回頭的邊、支配點與後支配點、閘道成對、`path`／`no-path`；
  - BPMN 子集，含池、泳道與訊息流；
  - DFD 的環境圖、分層、編號、平衡與 `refines`；
  - 練習的固定圖、分層排版；
  - 登錄 `process-model`（SA07 發布前仍是規劃中）。

  已發布的課數不變（合併 OPS-1 之後的 main 是 322）。
- **新的測試：**
  - `tests/model-flow.test.ts`（51 項）；
  - `tests/model-flow-dom.test.tsx`（15 項，jsdom，用鍵盤與選單操作 BPMN 與 DFD 的編輯器）；
  - `tests/support/model-flow-fixture.ts`（手算的 BPMN 與 DFD 資料，與一堂沒有登錄、SA07 形狀的課）。
- **改到的既有測試**（同樣嚴格）：
  - `model-capability`；
  - `sa-capability`：SA07 的列建得出來，SA08 起仍拋出；測試結束時把 SA02 的列還原；
  - `mis-capability`。
- **結果**（隔離副本，旗標關）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案，與 MIS-3 相同）。
  - **Vitest：**
    - 完整執行（MD2 的程式碼，在標籤排版與下面兩項載入修正之前）：202 個檔案，6,290 項通過、9 項跳過、0 項失敗。`maxWorkers: '50%'`，也就是 6 個 worker，1,205 秒，機器負載約 22。
    - 之後改過的檔案相關的 12 個測試檔，在合併 main `0765e42` 之後重跑：557 項全部通過（6 個 worker，31 秒，負載約 25）。
    - 另有一次因為檔案清單是空的、意外跑成完整執行，沒有跑完就停止，紀錄保留在隔離副本。當時負載約 31，另外三個 Session 的 Vitest 與 Playwright 同時在跑。terminal、python、llm、devops、ixd 這五份 capability 測試裡有 12 項超過每項 5 秒的上限，這五份都沒有用到 model 引擎。之後以同樣 6 個 worker 先跑基準 `c077683`、再跑這個分支，只跑這五份：基準有 14 項超過 5 秒（CICD13、KUB09、KUB11、KUB12，負載約 29→23，先跑的轉譯快取是冷的）；分支 659 項全部通過（負載約 23→20）。所以這是負載造成的逾時，main 也有，不是回歸；沒有放寬上限。
  - **Production build**（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`）：基準 `c077683` 與這個分支都通過，355 頁。
  - **預先產生的 HTML：** 354／355 頁在去掉 React 的 `<!-- -->` 與 `useId` 之後相同。SA06 只差在 RSC 資料多了一個 `$undefined`，畫面標記相同。
  - **初始 JavaScript：** `/`、`/curriculum`、`/world`、`/learn` 與每一堂課的頁面都和基準相同（課程頁 2,756,035／921,420 → 2,756,035／921,419 位元組，原始／gzip）；CSS 逐位元組相同。延後載入的編輯器與引擎從 12,263 增加到 25,412 位元組（gzip）。

    量測時找到兩個問題，提交前已修正（SA0 §19.10）：
    - 每堂課多載入一個 40 KB 的 chunk：規則的包裝函式在模組載入時就被呼叫；
    - Tailwind 從測試裡的非 null 斷言產生了一條多餘的 CSS 規則（`fixed` 加上 important 標記；寫法見 SA0 §19.10，這裡不寫出那個 class 名稱，因為 Tailwind 也掃描文件）。
  - **E2E：** `model-diagram`、`case-analysis`、`curriculum` 三份，桌機與手機 Chromium，2 個 worker，正式建置的 `next start`（3247 埠）：177 項通過、1 項跳過（既有：剪貼簿的測試只在桌機跑），5.6 分鐘。SA06 只用鍵盤建出參考圖並通過檢查、文字版與 `describeModel` 相同、375 px 沒有水平捲動；`/`、`/curriculum` 與 SA01 的 JavaScript 回應裡沒有編輯器。
  - **洩題掃描：** src、tests、e2e、docs 乾淨；推送前另掃 `origin/main..md2/flow-engine` 的歷史（私有題庫只讀取）。
  - **進度文件：** 兩個進度文件以 `--check` 確認是最新的；合併 main 之後也再確認一次。
- **合併 main `8278a5b`（OPS-1 #145、#146）之後重跑**（`8df3f69` 之後的樹，隔離副本）：
  - 另修一條規則：`bpmn.lane` 對沒有畫泳道的池（另一家公司）不再要求泳道（`e86a36d`，SA0 §19.4 的表；`tests/model-flow.test.ts` 多兩項）。
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告，同上）。
  - **Vitest 完整執行**（6 個 worker，694 秒，開始時負載約 10）：203 個檔案，6,324 項通過、9 項跳過、12 項失敗。12 項都是 5 秒的逾時，落在終端機課（KUB11、KUB12、CICD13）與一個 Python 程式（AIF06），沒有一項是這個分支改到的程式。同樣的 8 個檔案、同樣 6 個 worker，依序在基準 `8278a5b` 與這個分支重跑：兩邊都是 946 項全部通過（30 秒、27 秒，負載約 5–6）。第一次的紀錄保留在隔離副本。
  - **Production build**：基準與分支都通過。
  - **初始 JavaScript**：`/`、`/curriculum`、`/world`、`/learn`、`/regions/cs` 與基準完全相同；322 個課程頁原始大小相同（2,756,035 位元組），gzip 多 1 位元組（同一個檔案裡寫的編輯器 chunk 名稱不同）。CSS 與基準逐位元組相同。
    這次量測又找到一條多餘的 CSS 規則：MD2 的驗證紀錄在文件裡寫出那個 class 名稱的原樣，Tailwind 也掃描 `docs/`，就又產生了它。文件改寫成不出現那個名稱之後，CSS 與基準相同。
  - **E2E**（`model-diagram`、`case-analysis`、`curriculum`，桌機與手機 Chromium，2 個 worker，合併後建置的 `next start`）：177 項通過、1 項跳過（既有：剪貼簿只在桌機測）。
  - **洩題掃描**（`origin/main..HEAD`，私有題庫只讀取）：乾淨。
  - **進度文件**：`curriculum-queue.ts --check` 通過。`course-progress.ts --check` 在 main `8278a5b` 本身就不通過：#145 更新了批次 79 的 `tests`，沒有重新產生文件。這個分支只用腳本重新產生 `COURSE_PRODUCTION_PROGRESS.md`（批次 79 那一列），沒有改 json；之後兩個都通過。
  - **再合併 main `36a9c6a`**（#148：只改 `e2e/case-board-hydration.spec.ts`、`e2e/webcode-lessons.spec.ts` 與本文件，這個分支都沒有改）：只有本文件衝突，兩個項目都保留，新的在前；TypeScript、ESLint 與兩個 `--check` 在合併後的樹重跑都通過。其他結果沿用上面合併 `8278a5b` 之後的那一輪。
  - **再合併 main `50d75f0`**（#147：只改 `docs/handoff/WORKSTREAM_CHECKPOINTS.md` 並新增 `docs/planning/CURRICULUM_COUNT_AUDIT.md`）：沒有衝突；兩個 `--check` 與洩題掃描重跑都通過。
  - **再合併 main `a1fd65e`**（#149：OPS-1 的驗收紀錄、批次 79 的 PR 與合併欄）：`COURSE_PRODUCTION_PROGRESS.md` 衝突，以腳本重新產生（結果與 main 相同），沒有手動合併；兩個 `--check` 都通過。
- **合併與 Production 驗證**（2026-12-09）：#144 以 merge commit 合併為 main `8d5e695`（合併時的 head 是測過的 `b091b7a`；`gates` 通過）。Vercel 對 `8d5e695` 的 commit status 是 `success`。以 Chromium（桌機與 iPhone 13）對 Production 檢查，29 項全部通過：
  - 首頁與 `/curriculum` 是 200，也不下載編輯器。
  - SA06 的編輯器在頁面上延後載入，它的 chunk 帶著 MD2 的規則（`flow.pairing`、`bpmn.lane`、`dfd.balance`），證明部署的是這一版；範例圖有文字版；檢查起始狀態不通過（「還有 6 項不符合」）；手機不水平捲動。
  - SA07 還沒有發布（404）；MIS04、MIS08 沒有建模編輯器（仍是 1.0.0）。
  - 第一次執行時，檢查腳本只認「未通過／不通過」的字樣，兩項記成失敗；頁面實際顯示的是「還有 6 項不符合」，起始狀態確實沒有通過。補上這個字樣後重跑，全部通過。兩次的輸出都保留在隔離副本。
- **沒有做：**
  - 沒有用 BPMN 或 DFD 的已發布課（SA07 在下一個 PR），所以流程圖的 E2E、版面與真機都在 SA07 時做；
  - Firefox、WebKit、螢幕閱讀器。

### #146 合併後的確認與路由處理的 teardown 競爭（2026-12-09，`test/route-teardown`，對 Production）

**合併後的確認。** #146 合併成 main `ee3d935`。
- 從 `c077683` 到 `ee3d935` 只改了 docs 與 e2e，沒有改程式。合併進 main 的六個 e2e 檔案，和跑 A–D 四輪時用的副本逐位元組相同，所以那四輪仍然是合併後狀態的證據。
- 在同一個副本對 Production 重跑 `case-analysis.spec.ts` 與 `case-board-hydration.spec.ts`：四個專案（Chromium、WebKit 的桌機與手機），2 個 worker，獨立的 `--output`。
- 結果：**171 passed、4 skipped、1 failed**。
  - skipped 是兩個只在 Chromium 跑的測試在 WebKit 的兩個專案，以 `chromiumOnly` 標註（`notCovered`）。
  - 個案練習板的下拉選單、鍵盤輸入與 `pickByTyping` 在四個專案都通過。
- Firefox：在 sandbox 裡仍然無法啟動（`browserType.launch: Failed to launch the browser process`），沒有關掉 sandbox 去跑，仍然未涵蓋。

**失敗的分析（不是因為重跑通過而歸類）。**
- 失敗的是 `case-board-hydration.spec.ts`「載入很慢」在 desktop-chromium，錯誤是 `apiResponse.text: Response has been disposed`，堆疊指向測試自己的 `page.route('**/*.js')` 處理。
- trace 顯示事件的順序：
  1. 測試本身的每一步都已完成，包括最後的「Console 與未捕捉錯誤」等於 `[]`。
  2. 水合之後頁面另外載入了三個 chunk，它們的處理還在 `route.fetch()` 之後讀 `response.text()`。
  3. teardown 在這時關閉 context，回應被釋放，處理裡丟出的錯誤算到這個測試上。
- 所以這是測試工具的競爭，產品依規格運作。`webcode-lessons.spec.ts` 的兩個 `context.route` 測試（編譯器載入失敗、嚴格的 CSP）是同一種寫法。

**修正（只改測試，斷言不變）。**
- 三個測試把路由存在的這一段包在 `try`／`finally`。`finally` 以 `unrouteAll({ behavior: 'wait' })` 等還在進行的處理完成，而且是在頁面開著的時候。
- 最後的 console、頁面錯誤或 CSP 違規的檢查放在 `finally` 之後，所以這些處理造成的錯誤仍然計入。
- 「載入很慢」的 `finally` 先 `release()`：檢查在放行之前失敗時，被扣住的 chunk 的處理仍然會在約 2 秒內結束，不會等到逾時。
- 需要攔截的檢查都在 `try` 裡，攔截不會比它們先移除。
- 不用 `ignoreErrors`，不刪也不放寬任何斷言，不改逾時。

**`'wait'` 的行為（Playwright 1.64.1，讀安裝的 `playwright-core` 原始碼與型別說明）。**
- `unrouteAll` 先移除路由，再對每個處理呼叫 `stop('wait')`：等每一個還在進行的呼叫完成（或丟出錯誤）。
- 只有 `ignoreErrors` 會讓處理的錯誤被吞掉；`'wait'` 不會，錯誤照樣報告。

**失敗路徑的探測。** 在副本裡把一個故意失敗的檢查放在放行之前（暫時的 spec 檔，跑完已刪除），desktop-chromium 執行一次：
- 只報告那一個檢查的錯誤：沒有 `Response has been disposed`，也沒有 teardown 逾時。
- 9 秒結束。

**修正後重跑（對 Production）。**
- 第一版（只在最後 `unrouteAll`）：「載入很慢」10 passed；編譯器載入失敗與 CSP 8 passed。
- `try`／`finally` 版：
  - 「載入很慢」：desktop-chromium、mobile-chromium 各 5 次，10 passed。
  - 編譯器與 CSP：desktop-chromium、desktop-webkit 各 2 次，8 passed。
  - 整份 `case-board-hydration.spec.ts` 在四個專案：16 passed、4 skipped（WebKit 的兩個專案跳過只在 Chromium 跑的測試）。
- 重跑只表示沒有退步；修正的依據是 trace 顯示的順序。

**證據。** 都在 scratchpad：
- 失敗那一輪的 log 與 trace：`acc-out/post-merge`。
- 兩版修正後的重跑：`acc-out/route-fix`、`acc-out/route-fix-2`。
- 失敗路徑的探測：`acc-out/route-fix-failpath`。

### 跨瀏覽器的輸入轉接（2026-12-09，`test/browser-neutral-input`，對 Production）

- 內容：`e2e/browser-input.ts` 讓五個課程 spec 在各引擎有同一個意思（`docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §6）。
  - Chromium 不變：同樣的按鍵事件、沒有過濾、沒有略過。
  - 其他引擎：鍵盤做不到的步驟記 `keyboard-not-covered`；只有 Chromium 的測試工具以理由略過；WebKit 的五種引擎訊息逐字比對並記 `engine-noise`，其中三種只在導覽中才不算。
  - SA03 改成先等欄位啟用再輸入（測試的時序問題，沒有刪斷言）。
  - 「所有完整教材不水平溢出」在 Chromium 以外的時限是 600 秒（Chromium 仍 180 秒）。
- 執行方式：隔離副本（`c077683` 加上這個分支的 e2e），Playwright 1.64.1，對 Production，4 個 worker，世界旗標不設，一次只跑一組。另外以 1 個 worker 走兩次全部 318 堂（WebKit 桌機與 iPhone 13）量引擎訊息與時間。
- 結果（454 項）：
  - Chromium：第一版 451／0／3；最終版 449／2／3。兩項失敗是首頁到 `/regions/ai` 偶爾要 3.7–4.5 秒，Production 既有的延遲，見 KNOWN_ISSUES。
  - WebKit：第一版 388／59／7；最終版 **390／57／7**。
  - 最終版 WebKit 的 57 項：P1-40 40、RWD10 2、macOS 鍵盤慣例 12、MOB09 1、水合之前的操作遺失 1、一次網路傳輸停頓 1。分類與證據在 §6.4。
- 沒有做到的：
  - 執行 C 的 trace 被接著開始的執行 D 清掉（Playwright 每次執行會先清空輸出目錄），只能事後以探測重現；之後每次執行用自己的 `--output`（§3）。
  - Firefox 仍無法在本機沙箱啟動；真機、輔助科技沒有測。
  - 不宣稱 WebKit 相容。

### OPS-1 的合併與 Production 驗證（2026-12-09，main `8278a5b`，`docs/ops1-acceptance`）

- #145 以 merge commit 合併為 main `8278a5b`。合併時的 head 是 `a03ccdb`，也就是測過的分支併入 main `ee3d935`（#146）之後的結果。
- 併入之後重跑：TypeScript、ESLint 都是 0 個錯誤；E2E curriculum 與 navigation 在桌機與手機 125 passed／3 skipped／0 failed。#146 只改 e2e 的輔助檔與文件，沒有改 `src`，所以沿用先前 354 頁的 build。
- `a03ccdb` 的 trials-ci（run 48303719726）是 `success`，Vercel 也是 `success`；main `8278a5b` 的 Vercel commit status 是 `success`。
- Production（https://logic-island-psi.vercel.app）用 curl 確認：
  - `/curriculum` 的 h1 是「322 堂課，二十三座島。」。
  - OPS01–OPS04 四個頁面都回 200，h1 是課名。
  - 首頁「更多學習群島」的 AI 人工智慧群島是「已開放 29／160 堂」，`/regions/ai` 連到 `#island-ai-engineering`。
- 合併前在檢查副本的驗證，見 `course-production.json` 第 79 批的 `tests`。
- 發布紀錄：`course-production.json` 第 79 批補上 `pr`（#145）與 `merged`（`8278a5b`），進度文件重新產生。

### MIS-3 的合併與 Production 驗證（2026-12-09，main `c077683`，`docs/mis3-acceptance`）

- #140 以 merge commit 合併為 main `c077683`（合併時的 head 是測過的 `a1b6659`）。Vercel 對 `c077683` 的 commit status 是 `success`；main 的 CI（`gates`，run 48256276474）：`success`。
- 驗收在合併後的樹的隔離副本執行（`git archive c077683`，依 lockfile 離線安裝；Next.js 16.4.5、Playwright 1.64.1），以 Chromium 對 Production（`https://logic-island-psi.vercel.app`）：桌機 1440×1000 與 iPhone 13，2 個 worker，同時沒有其他 E2E 在跑；世界旗標的環境變數依 Production 的建置不設（第一次設錯，見下面）。
- MIS06–MIS09 的驗收 spec（只在副本，不提交；數字都由合併後的課綱內容算出，沒有寫死）：**10 passed**。
  - 課綱目錄：登錄表已發布 318 堂，`/curriculum` 的標題是「318 堂課，…」；管理資訊系統島的段落有 9 個連結，依序是 MIS01–MIS09 的網址。
  - 每堂課：HTTP 200、標題與登錄表相同；練習板的數量等於內容的練習數；圖的數量等於情境的圖數，每個 `svg[role="img"]` 都有可及名稱（MIS07、MIS09）；在第一個練習板的「檢查」按 Enter，起始答案不通過，訊息是「還有 N 個地方不符合規則，第一個是「…」。」，按「重設」清掉結果；觀念測驗全對、按「我已讀完本課內容」之後顯示「已完成」，重新整理後仍是「已完成」（學習紀錄在 `localStorage`）；375 px 不水平捲動；console 與未捕捉錯誤都是 0。
- repository 的 spec 對 Production（同一個副本）：`case-analysis`、`curriculum`、`navigation` 桌機＋手機 **206 項：203 passed／3 skipped／0 failed**（略過的 3 項都是 spec 只在桌機跑的測試：剪貼簿，以及兩項「兩個專案相同，跑一次就夠」）。
  - `island-interactions` 第一次 **4 failed**：我在執行時設了 `LOGIC_ISLAND_REGIONAL_WORLD=1`，spec 因此跑「region map (flag on)」那一組，而 Production 是旗標關閉的建置（`/world/cs` 回 404、沒有 3D canvas）。這是驗收的設定與部署不符，不是產品的失敗；第一次的紀錄保留在副本。依 Production 的設定（不設旗標）重跑整份 **4 passed／6 skipped**（旗標開的兩項與 P9 建置的一項，桌機與手機各略過）。
- 截圖（Production）：MIS07 的圖（[桌機](../planning/evidence/mis3-production/mis07-chart-desktop.png)、[手機](../planning/evidence/mis3-production/mis07-chart-mobile.png)），MIS06 第一個練習板按「檢查」之後（[桌機](../planning/evidence/mis3-production/mis06-board-checked-desktop.png)、[手機](../planning/evidence/mis3-production/mis06-board-checked-mobile.png)）。
- 發布紀錄：`docs/curriculum/data/course-production.json` 第 78 批補上 `pr`（#140）與 `merged`（`c077683`），以 `scripts/course-progress.ts` 重新產生進度文件，MIS06–MIS09 從「已完成（待合併）」變成「已發布」。
  - 同時發現第 56–59、61–77 批（KUB15、FE01–FE15、SA01–SA06、MIS01–MIS05、UI01–UI15、IXD01–IXD14，共 56 堂）也一直沒有記錄合併：這些課早已在 Production，進度文件卻寫「已完成（待合併）」。逐批以 main 的 first-parent 歷史找出加入該批紀錄的 merge commit，再以 `gh pr view` 確認是該 PR 的 merge commit 後補上（第 60 批保留給 ML，還沒有這一批）。重新產生之後沒有任何一堂寫「待合併」；兩個進度文件以 `--check` 確認，總數不變。
- 總數：已發布 **318／520**，管理資訊系統島 **9／20**。
- 沒有做：Firefox（本機的沙箱裡啟動失敗，沒有資料）；WebKit 的 MIS 練習板（之前在副本裡以 `selectOption` 代替逐字輸入得到 18／18，那**不算**鍵盤覆蓋，也不能當成 WebKit 相容的結論；改由跨瀏覽器輸入的 PR 重跑）；真機；螢幕閱讀器。

### MIS-3：MIS06–MIS09（2026-12-08，批次 78，`mis/3-batch-78`，疊在 main `1b5cd51` 之上；管理資訊系統島 9／20）

- 四堂課用 MIS-3a 建好的引擎階段 CA7、CA8、CA9：MIS06 資料治理與資料品質、MIS07 電子商務與數位平台（`kpi-dashboard`）、MIS08 企業資源規劃 ERP（步驟表，沒有 BPMN 圖）、MIS09 顧客關係管理 CRM（`kpi-dashboard`）。已發布 314 → 318。
- 修改的測試多半只改數字與「仍是規劃中」的斷言（kpi-dashboard 已實作、MIS01–MIS09、五個單元、cs 區 135、路線 D 59／84、課綱 9 個連結與 11 個規劃中、科目面板 9 堂 · 5 個科目）；`e2e/case-analysis.spec.ts` 另改兩處定位，門檻都沒有降低：「檢查」按鈕改成完全符合（MIS06 的步驟文字含「檢查」，它的上移／下移按鈕名稱帶著這段文字，原本的部分符合會同時找到三個按鈕）；375 px 時控制項至少 16 px 的檢查，和 radio 一樣不量 checkbox（CA9 規則庫的核取方塊不輸入文字，iOS 只在輸入文字或下拉選單取得焦點時放大頁面；方塊 20 px、整列至少 44 px 高），16 px 的下限不變。`e2e/regional-world.spec.ts` 與 #137 的進度測試合併，兩者都保留。
- 結果：
  - TypeScript 0 個錯誤（含 e2e 的 spec）、ESLint 0 個錯誤（12 個警告都在沒有改的檔案，與 IXD-4 相同）。
  - Vitest 199 檔 6194 passed／0 failed／9 skipped。
  - Production build（世界旗標建置，與 Production 相同）355 頁。
  - E2E 七個 spec（curriculum、webcode-lessons、case-analysis、navigation、island-interactions、case-board-hydration、regional-world）桌機＋手機第一次 494 passed／13 skipped／5 failed：MIS06 的兩個（桌機、手機）是測試的定位方式（「檢查」按鈕的部分符合，以及量了 checkbox 的字級），修正後 case-analysis 整份重跑 78 passed；regional-world 的三個是六個 worker 同時跑時 3D 場景超過 30 秒才就緒而逾時（本批沒有改 3D；在沒有本批的 main 上同樣重現，見合併 #137 之後的那一輪），整份以 2 個 worker 重跑 42 passed／8 skipped。
  - 合併 #137 之後的樹（main 1b5cd51＋本批）另跑 tsc 0 個錯誤、Vitest 200 檔：與七個 spec 的 E2E 同時跑時 14 項逾時（終端機、Python、CLI 與讀取建置的重測試，都是 5 秒或 30 秒上限，沒有斷言失敗），這 7 個檔單獨重跑 564 passed，合計 6225 passed／9 skipped、世界旗標建置 355 頁、E2E（curriculum、case-analysis、regional-world）213 passed／9 skipped／2 failed，兩項都是 regional-world 的「/world/cs?stress=glb」（桌機、手機，3D 場景 30 秒內沒有穩定）；沒有本批的 main `1b5cd51` 以同一組三個 spec、同樣的 worker 數也是這兩項失敗（205 passed／9 skipped／2 failed），這個測試單獨以 6 個 worker 各重複 6 次兩邊都 12 passed，regional-world 以 2 個 worker 整份重跑 42 passed／8 skipped：是既有的負載逾時，不是本批造成的。
  - 同一棵樹（main 1b5cd51＋本批）的完整 E2E 桌機＋手機 842 passed／233 skipped／3 failed：都是 candidate-integration 的 3D 測試，D.3-5c 與 D.3-6d 是 #36（以 1 個 worker 單獨重跑仍失敗，與之前的批次相同），D.3-5b 以 1 個 worker 重跑通過（負載敏感，同之前的紀錄）；這一輪的 regional-world 全部通過。
  - 兩個進度文件以 curriculum-queue 與 course-progress 重新產生並以 --check 確認。
  - 洩題掃描：分支追蹤的 1647 個文字檔乾淨，推送前另掃 origin/main..mis/3-batch-78 的歷史（私有題庫只讀取）。
- 沒有做：真機、Firefox、WebKit（見跨瀏覽器驗收；MIS 的練習沒有焦點檢查，不受 P1-40 影響）、螢幕閱讀器。

### 跨瀏覽器驗收的第一次執行（2026-12-08，對 Production `b9aeed6`，`docs/cross-browser-acceptance`）

- 計畫與結果寫在 [CROSS_BROWSER_ACCEPTANCE](../planning/CROSS_BROWSER_ACCEPTANCE.md)：矩陣（引擎、鍵盤、焦點、可及名稱、減少動態、響應式、深色主題，自動化與人工分開）、隔離副本裡的 Firefox／WebKit 設定、判讀失敗的方法。
- Firefox：在本機的沙箱裡啟動失敗（`Could not find profile folder`），**沒有結果**。
- WebKit（Playwright 1.64.1 自帶的建置，`desktop-webkit` 1440×1000 與 `mobile-webkit` iPhone 13）：
  - E2E 五個 spec（`webcode-lessons`、`case-analysis`、`curriculum`、`navigation`、`case-board-hydration`）**379 passed／61 failed／2 skipped**。
  - 分類：產品缺陷（web-code 的焦點檢查）40、WebKit 的行為不同（RWD10）2、macOS 的鍵盤慣例 12、引擎雜訊 2、測試工具 3、沒有分類 2。
  - 引擎層級（`tests/curriculum-webcode.test.ts` 改用 WebKit，只在副本）**147 passed／22 failed**：20 項是焦點問題，UI07 與 WEB13 各一個常見錯誤在 WebKit 抓不到。
  - 焦點問題的原因以最小頁面確認（WebKit 不讓不透明來源的沙箱 iframe 在沒有使用者手勢時 `focus()`）；父頁面先 `frame.focus()` 的修法沒有效果，沒有進 repository。列為 [KNOWN_ISSUES](KNOWN_ISSUES.md) P1-40。
- 副本的測試調整（沒有提交）：只對 WebKit 略過三種引擎的 console 訊息並記下則數、WebKit 的選單改用 `selectOption`、CDP 與剪貼簿權限略過、全課程溢出檢查的時限 900 秒。
- 沒有做：真機、品牌的 Safari 與 Firefox、輔助科技（VoiceOver、NVDA、TalkBack）、作業系統的減少動態與強制色彩。**沒有**宣稱符合 WCAG。

### 島嶼進度：學完已開放的課不等於全島完成（2026-12-08，`progress/island-open-lessons`，疊在 main `b9aeed6` 之上）

修正 [KNOWN_ISSUES](KNOWN_ISSUES.md) P2：只開放一部分的島，學完已發布的課會顯示「〇〇島全部完成！」。三個數字分開：已發布的堂數（進度的分母，不變）、規劃中的堂數（`unopenedCount()`，由課程登錄表算出）、讀者完成的堂數；狀態由 `islandProgressState()` 決定（`none`、`learning`、`open-complete`、`complete`）。學習紀錄的格式沒有改。

- 新的測試：
  - `tests/progress.test.ts`：`islandProgressState` 的邊界（沒有開放的課、0 堂、差一堂、全部完成而有或沒有規劃中的課）。
  - `tests/island-progress-dom.test.tsx`（jsdom）：四種狀態的確切文字；元件不改寫學習紀錄；`unopenedCount(id)` 等於藍圖堂數減已發布堂數，全站的等於總數減已發布；SA、MIS、LLM、GEN、UI、IXD 與每一座已開放的島，學完已開放的課時「有規劃中的課 → `open-complete`，沒有 → `complete`」。在修改前的元件上執行是 26 個失敗。
  - `e2e/curriculum.spec.ts`：全站進度在還有規劃中的課時顯示「已完成所有目前開放的課程」與規劃中的堂數，沒有「堂課全部完成！」；SA、MIS、LLM、GEN、UI、IXD 在課綱的段落、卡片與每堂課的「學習進度」顯示 `learning`、`open-complete` 或 `complete`，堂數都由登錄算出；不水平溢出。
  - `e2e/regional-world.spec.ts`（旗標建置）：管理資訊系統島的科目面板在學完已開放的課之後顯示 `open-complete` 的文字。
- 檢查副本的結果（預設建置，旗標關）：
  - TypeScript 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）。
  - Vitest 200 檔 6225 passed／9 skipped／0 failed。
  - Production build 346 頁。
  - E2E 桌機＋手機 764 passed／303 skipped／3 failed。三個失敗都在 `candidate-integration.spec.ts`（3D 候選頁，本次沒有改）：D.3-5c、D.3-6d 的像素比對是 main 既有的回歸 #36；D.3-5b 的自動旋轉在負載約 22 時 30 秒逾時，是 P1-32。
- 旗標建置（`LOGIC_ISLAND_REGIONAL_WORLD=1`）的 `regional-world.spec.ts`：桌機＋手機 42 passed／8 skipped／0 failed（另一份檢查副本，旗標建置與伺服器都帶著這個變數）；同一次執行另外截了設計區域地圖上互動設計島的科目面板（14 堂、「已完成 0／14 堂」、沒有規劃中的大綱連結、網站錯誤 0），截圖收在之後的稽核文件（`docs/planning/POST_IXD_CONSISTENCY_AUDIT.md`，另一個 PR）。

### IXD-4 的合併、Production 驗證與互動設計島的 Production 最終驗收（#135，2026-12-08，main `486d3a7`，`docs/ixd-acceptance`）

- 合併：
  - #135 的 CI（trials-ci）通過之後，以 `--match-head-commit` 合併：#135 → main `486d3a7`，合併的樹與 PR head `5628060` 相同。
  - Vercel 部署 `dpl_D3SusqowYTWnB7JUwAKLShXr8VSz` 的 `githubCommitSha` 等於 `486d3a7`，commit status success。
- IXD-4 的 Production 驗證：
  - 已發布 314／520（規劃中 206）；設計區 29／56；互動設計島 14 堂（入門 3 · 中級 9 · 進階 2），`/regions/design` 標成「已開放」。
  - `interaction-design-capstone` 回應 200；在 320、375、390 px 不溢出，73 個控制項都在畫面內，沒有錯誤。
  - repository 的 E2E 對 Production：IXD 的 web-code 44 passed；個案、課綱、導覽、島嶼互動 207 passed／9 skipped／0 failed。
- 互動設計島的 Production 最終驗收（同一個部署；證據在 [ixd-acceptance](../planning/evidence/ixd-acceptance/README.md)）：
  - 渲染矩陣 IXD01–IXD14 × 桌機／手機 × 淺色／深色 56 次：都是 200，網站的 console 與 page error、字面 Markdown、水平溢出都是 0。IXD04 的 4 次各有 1 則預覽框架（`about:srcdoc`）的 autofocus 訊息，另外記錄。
  - repository 的 E2E 對 Production：IXD 的 web-code 44 passed；個案、課綱、導覽、島嶼互動 207 passed／9 skipped／0 failed。
  - 同一個設定檔依序完成 14 堂（桌機、手機各一次）：14／14；答錯的結論列沒有反引號；已完成在重新整理後保留；課綱 14 堂都標「已完成」，顯示「互動設計島全部完成！」；網站錯誤 0。
  - 截圖：20 張元素截圖、6 張手機的視窗截圖、12 張頁面截圖。IXD04 HTML 片段的桌機截圖那一次記到 4 則 `net::ERR_TIMED_OUT`（工具沒有記網址）；第一次執行時同一張沒有錯誤，之後以同樣的步驟另跑 6 次，0 個失敗的請求。
  - 第一次執行：工具資料夾少了 `tsconfig.json`，兩個 E2E 步驟找不到測試；補上之後整個重跑，提交的是第二次的結果。
  - 手機的元素截圖比視窗高時，Chromium 不畫視窗外的預覽框架，有 6 張的預覽是空白的，所以另外提交那 6 張的視窗截圖。
- 文件：
  - [INTERACTION_DESIGN_ISLAND](../curriculum/INTERACTION_DESIGN_ISLAND.md) 新增〈完成報告與 Production 最終驗收〉，有 IXD01–IXD14 的矩陣（練習方式、引擎能力、批次與 PR、驗證、Production、課文說明的限制）。
  - [IXD2_CURRICULUM_AUDIT](../curriculum/IXD2_CURRICULUM_AUDIT.md)：IXD14 改為已發布，小計是 14 堂都已發布。
  - [KNOWN_ISSUES](KNOWN_ISSUES.md) P2：只開放一部分的島，學完已發布的課就顯示「〇〇島全部完成！」（既有行為，沒有修改；之後由 `progress/island-open-lessons` 修正，見本檔上方）。
- 提交的工具（`docs/planning/evidence/ixd-acceptance/tools/`）：在檢查副本（樹與 main `486d3a7` 相同）跑 `tsc --noEmit -p .` 是 0 個錯誤，ESLint 0；它們不在 `e2e/`，不會被 CI 的 Playwright 執行。
- 沒有做：
  - 真機、Firefox、WebKit。
  - 螢幕閱讀器與作業系統「減少動態」設定的人工測試；D2 的系統設定只用 Playwright 的 `reducedMotion` 模擬。
  - 3D 地景：互動設計島的 `mapState` 仍是 `'planned'`。

### IXD-4：IXD14（2026-12-08，批次 77，`ixd/4-batch-4`，疊在 main `aac0777` 之上；互動設計島 14／14）

- 綜合專題 IXD14「互動設計島綜合專題：可存取的互動原型」（進階，90 分）：島嶼書店的「預約取書」分五關（互動視覺化 `challenge-stages`）：
  - 第一關：互動規格的矩陣（五個部分 × 四種狀態）。
  - 第二關：表單與錯誤（中階面板）。
  - 第三關：鍵盤與焦點（W18c，只改 `index.html`）。
  - 第四關：測試觀察的分類。
  - 第五關：本島唯一的挑戰（D1：依互動需求獨立完成。起始的 HTML 片段與 CSS 都可以修改，`script.js` 固定；等待中連按兩次只送出一次 request，`wait` 之後焦點移到結果的標題）。
  - 新單元「綜合專題」。`IXD_SHAPES` 列沒有改，沒有新的能力或控制項；「交付」一段寫明檢查通過不代表原型符合 WCAG，並列出還沒做的測試。
- 主導者修正（引擎，W16 的 `scale`）：
  - 問題：沒有外框的元素在 Chromium 回報 `outline-width` 的初始值 `medium`（3px），所以「外框至少 2px」在沒有畫出外框的元素上也會通過。整合時 IXD14 第三關的起始片段（時段是沒有外框的 `span`）通過了這一項。
  - 修正：量 `outline-width` 或 `border-*-width` 時一併量對應的 `*-style`；樣式是 `none` 或 `hidden` 時，那個寬度記為「沒有畫出來」，不算在尺度上。
  - 新的單元測試：`webcode-design`（純函式）與 `webcode-runner`（Chromium，`outline: none` 不通過、`2px solid` 通過、`1px` 不通過）。
  - 用到它的 UI12、UI15、IXD04、IXD09、IXD14 的頁面測試都通過，只有 IXD14 第三關起始片段的第三項由通過變成不通過。已發布課程的參考解答都不受影響。
- 測試的穩定性：`e2e/case-analysis.spec.ts` 的 375 px 字級檢查，先等頁面的寬度是 375 px 且窄螢幕的媒體查詢成立再量。IXD-3 在 Production 的 E2E 有一次在改寬度之後、規則套用之前讀到 12 px（同一項重跑 6／6 passed）。16 px 的下限不變；改過之後 `case-analysis` 的 E2E 在檢查副本桌機＋手機 70 passed。
- 結果（檢查副本，IXD-3 的樹＋本批，與分支的樹逐檔相同）：
  - tsc 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）。
  - Vitest 199 檔 **6194 passed／0 failed／9 skipped**（含 `webcode-design`、`webcode-runner` 新增的 `scale` 測試）。
  - Production build 346 頁（IXD-3 345）。`/`、`/curriculum`、`/regions/design` 的初始 JavaScript 與 IXD-3 相同；`.next/static/chunks` 只有兩個 JavaScript 檔不同，都來自 `scale` 的修正：延遲載入的設計檢查器，以及每個課程頁共用的一個載入 chunk（12 KB，只有其中寫的檢查器檔名不同）。
  - UI 的建構器輸出與基準逐位元組相同。
  - E2E（六個 spec，桌機＋手機）**445 passed／9 skipped／0 failed**。新增與修改的測試：
    - 挑戰模式：IXD14 第五關。
    - 綜合專題：五個關卡以鍵盤走過、沒有反引號；IXD14 是本島最後一堂；14 堂都完成後顯示「互動設計島全部完成！」。
    - 課綱目錄 14 個連結、0 個規劃中。
    - 320、375、390 px 與 375 px 面板的測試加上 IXD14。
  - 洩題掃描：本批 35 個檔案乾淨（私有題庫只讀取）。
- 沒有做：
  - 真機、Firefox、WebKit。
  - 螢幕閱讀器、使用者測試的人工檢查。課程本身也寫明這些檢查是必要條件，不是無障礙的證明。

### IXD-3 的合併與 Production 驗證（#134，2026-12-08）

- #134 的 CI 通過，合併為 main `aac0777`（合併後的樹與 PR head `ee9b431` 相同）。
- Production 部署 `aac0777` 完成（commit status success）之後量（`aac0777` 的 spec，桌機＋手機，不啟動本機伺服器）：`/curriculum` 已發布 313 堂、互動設計島 13 堂（入門 3・中級 9・進階 1），`/regions/design` 28／56；IXD11–IXD13 三頁都是 200，下一課 `interaction-design-capstone` 仍是 404。三頁在 320、375、390 px 都不水平溢出，每頁 47–117 個控制項都在畫面之內，沒有 console 錯誤。
- E2E：`webcode-lessons` 的互動設計島測試 **38 passed**。其中 IXD11 的 D2 測試在 Production 上以 `reducedMotion` 的兩種設定（沒有要求、要求減少）在桌機與手機各通過一次；系統沒有要求時，IXD11 的練習也通過。
- E2E：`case-analysis`、`curriculum`、`navigation`、`island-interactions`、`case-board-hydration` **204 passed／1 failed／9 skipped**。
  - 失敗的是 UI10 的 375 px 檢查：在桌機有一次讀到文字欄位 12 px（寬螢幕的字級），時間點在改成 375 px 之後、窄螢幕的規則套用之前。
  - 同一項對 Production 重跑 3 次（桌機＋手機）6／6 passed。
  - IXD-4 讓這個測試先等版面變成 375 px 再量；16 px 的下限不變。

### IXD-3：IXD11–IXD13（2026-12-08，批次 76，`ixd/3-batch-3`，疊在 main `583512c` 之上）

- 三堂課：IXD11「動效：時間、緩動與減少動態」（中級）、IXD12「原型測試與迭代」（進階）、IXD13「介面文案與微文案」（中級）；新單元「動效、原型測試與介面文案」（IXD11–IXD13）。三堂的 `IXD_SHAPES` 列沒有改，沒有新的能力、引擎階段或控制項。
- IXD11 是第一堂照 D2（負責人 2026-12-08 核准）寫的課：每個會動的預覽預設跟隨系統的 `prefers-reduced-motion`；預覽裡有一個有標籤的原生選單「動態」（「跟隨系統（預設）」／「模擬減少動態」）、重設按鈕與說明「模擬只影響這個預覽，不會改變作業系統的設定。」。模擬只能加上減少，不會關掉系統的減少動態；同一組減少的規則同時寫在媒體查詢與 `:root[data-motion="reduce"]` 底下；必要的回饋（加入書單之後 `role="status"` 的文字）不只靠動畫。IXD12 以個案為主（兩個固定的結帳原型頁面）；IXD13 以個案為主，另有一個進階的 HTML 片段練習（W18c，`ixd13-x-cancel-order`，起始片段六項檢查都不通過，參考解答全部通過）。
- 撰寫：一課一個撰寫 Agent，私用的撰寫檢查全部通過；主導者校對測驗、個案與說明。整合由另一個 Agent 在檢查副本完成，主導者再把 IXD-2 的修正（`cardName`）與 IXD-2 的紀錄併入，沒有衝突以外的修改。
- 結果（檢查副本，IXD-2 的樹＋本批）：
  - tsc 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）。
  - Vitest 199 檔 **6186 passed／1 failed／9 skipped**：失敗的是 `tests/world-review.test.tsx` 的 P1-37 在 5 秒的限制上逾時（同一台機器同時有另一組 E2E）；單獨重跑 9／9 passed（2.0 秒）。本批沒有改它涵蓋的程式。
  - Production build 345 頁（IXD-2 342）。`/`、`/curriculum`、`/regions/design` 的初始 JavaScript 與 IXD-2 相同；`.next/static/chunks` 的 JavaScript 全部相同，只有一個全站 CSS 檔不同：Tailwind 會自動掃描原始碼，IXD11 課文裡的 `ease-in`、`ease-in-out` 被當成 class，多產生兩條沒有用到的 utility（+241 位元組）。不影響畫面；記在已知的副作用。
  - UI 的建構器輸出（每一列 `UI_SHAPES` 經 `uiFromBlueprint`）與基準逐位元組相同。
  - E2E（自己的伺服器，`curriculum`、`webcode-lessons`、`case-analysis`、`navigation`、`island-interactions`、`case-board-hydration`，桌機＋手機）**437 passed／9 skipped／0 failed**。D2 的測試在 Playwright 的 `reducedMotion: 'no-preference'` 與 `'reduce'` 兩種設定下各跑一次（桌機、手機）：選單起始是「跟隨系統」、說明文字存在；`matchMedia('(prefers-reduced-motion: reduce)')` 與設定一致，系統要求減少時一開始徽章就沒有動畫；選「模擬減少動態」之後才標上 `data-motion="reduce"`、徽章的動畫變成 `none`；選回「跟隨系統」與按重設都回到起始狀態。系統沒有要求時再跑一次 IXD11 的練習：起始的設計不通過、參考解答全部通過，檢查不依賴系統設定。W18c 的測試加上 IXD13；320、375、390 px 的測試加上 IXD11–IXD13。
  - 洩題掃描：本批 29 個檔案乾淨（私有題庫只讀取）。
- 沒有做：真機、Firefox、WebKit；螢幕閱讀器的人工測試；作業系統「減少動態」設定的人工測試（自動測試用的是瀏覽器模擬的媒體查詢）。

### IXD-2 的合併與 Production 驗證（#133，2026-12-08）

- #133 的 CI 通過，合併為 main `583512c`（合併後的樹與 PR head `13b897c` 相同）。
- Production 部署 `583512c` 完成（commit status success）之後量（`583512c` 的 spec，桌機＋手機，不啟動本機伺服器）：`/curriculum` 已發布 310 堂、互動設計島 10 堂（入門 3・中級 7），`/regions/design` 25／56；IXD06–IXD10 五頁都是 200，下一課 `motion-and-reduced-motion` 仍是 404。五頁在 320、375、390 px 都不水平溢出，每頁 47–55 個控制項都在畫面之內，沒有 console 錯誤。E2E：`webcode-lessons` 的互動設計島測試 **26 passed**；`case-analysis`、`curriculum`、`navigation`、`island-interactions`、`case-board-hydration` **199 passed／9 skipped／0 failed**。
- IXD-1b（main `c224d1e`）的 E2E 對 Production 執行（`c224d1e` 的 spec，桌機＋手機，不啟動本機伺服器）：`webcode-lessons` 的互動設計島測試 **16 passed**；`case-analysis`、`curriculum`、`navigation`、`island-interactions`、`case-board-hydration` **189 passed／9 skipped／0 failed**。

### IXD-2：IXD06–IXD10（2026-12-08，批次 75，`ixd/2-batch-2`，疊在 main `c224d1e` 之上）

- 五堂中級課：IXD06「載入、空狀態與進度」、IXD07「導覽模式」、IXD08「無障礙原則：POUR 與 WCAG」、IXD09「鍵盤與螢幕閱讀器的使用情境」、IXD10「目標尺寸、Fitts 定律與手勢設計」；新單元「載入、空狀態與導覽」（IXD06–IXD07）與「無障礙、鍵盤與觸控」（IXD08–IXD10）。IXD06、IXD07、IXD09 有入門面板、中階面板與一個進階的 HTML 片段練習（W18c）；IXD08 以個案為主，另有入門面板與一個 W18c 練習；IXD10 只有入門與中階面板。五堂的 `IXD_SHAPES` 列沒有改，沒有新的能力、引擎階段或控制項。
- 撰寫：一課一個撰寫 Agent、各自的副本，私用的撰寫檢查（D1 的模式規則、Chromium 的 `webBehaviourProblems`）全部通過；主導者校對每一題測驗、個案與說明（WCAG 準則與等級、對比值重算；IXD08 的一處「（4.5:1，A）」改為「（4.5:1）」，避免在教 WCAG 等級的課裡把 AA 的門檻寫成 A）。整合由另一個 Agent 在檢查副本完成，主導者刪除兩個新課程檔的未使用識別字（IXD06 的 `WebControl` 匯入、IXD10 的 `RIGHT_ORDER`），教學內容不變。
- 主導者修正（個案板）：第一次 E2E 時 IXD08 的排序題在桌機與手機都失敗。卡片文字有 `div` 的程式碼標記，個案板以 Rich 把它畫成程式碼，但分類選單、上移與下移按鈕的名稱、移動之後的宣告與檢查器的訊息都直接用原始文字，名稱會帶著反引號。`src/lib/case/check.ts` 新增 `cardName`（去掉反引號再縮短到 24 字），個案板與檢查器都改用它；E2E 以 `cardName` 找控制項、以去掉反引號的文字比對卡片；`tests/case-board-dom.test.tsx` 新增一項。已發布的卡片中只有 SA05 的一張有標記，且在第 24 字之後，名稱不變。
- 結果（檢查副本，main `c224d1e` 的樹＋本批，與分支的樹逐檔相同）：
  - tsc 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）。
  - Vitest 199 檔 **6179 passed／0 failed／9 skipped**（第一次完整執行時 `tests/world-review.test.tsx` 的 P1-37 在 5 秒的限制上逾時，同一台機器同時有另一組 E2E；修正後的完整執行沒有失敗）。
  - Production build 342 頁（IXD-1b 337）；`/`、`/curriculum`、`/regions/design` 的初始 JavaScript 與 IXD-1b 相同；`.next/static/chunks` 只有個案課延遲載入的兩個 chunk 不同（個案板與檢查器）。
  - UI 的建構器輸出（每一列 `UI_SHAPES` 經 `uiFromBlueprint`）與基準逐位元組相同。
  - E2E（自己的伺服器，`curriculum`、`webcode-lessons`、`case-analysis`、`navigation`、`island-interactions`、`case-board-hydration`，桌機＋手機）**419 passed／9 skipped／0 failed**。W18c 的測試涵蓋七個片段練習（IXD04–IXD09），起始片段只在它缺的檢查不通過（在 Chromium 量過）；320、375、390 px 的測試涵蓋 IXD04–IXD10，個案練習的每個選單、選項、欄位與移動按鈕都在畫面之內。
  - 洩題掃描：本批 36 個檔案乾淨（私有題庫只讀取）。
- 其他：規劃中的 accessibility-checker 實驗室不再列出 IXD08、IXD09（它們的列以 case-analysis 與 dom-explorer 教，實驗室的課程是由活動推得的），只剩 DSY07；實作的 mobile-ux 實驗室多連到 IXD07。佇列的下一批是 IXD11–IXD14（IXD14 的先修 IXD12 在同一批較前面）；本島依計畫分成 IXD-3（IXD11–IXD13）與 IXD-4（IXD14），順序相同。
- 沒有做：真機、Firefox、WebKit；螢幕閱讀器的人工測試（IXD09 的課文寫明檢查只是必要條件）。

### IXD-1b 的合併與 Production 驗證（#131、#132，2026-12-08）

- #131 合併為 main `918586f`；Production 部署 `918586f` 完成（commit status success）。在 Production 量：affordances-signifiers-and-feedback（320、375、390 px）、requirements-elicitation、https-and-tls（320、375 px）、ip-addressing-and-subnets、network-security-basics 在 320 px 都不水平溢出；IXD01 的個案板 16 個選單，第一個的右緣在 259 px。
- IXD-1b 的分支以 merge 併入 main `918586f`：`e2e/curriculum.spec.ts` 衝突（兩邊各加了一個測試），兩個測試都保留。合併後在檢查副本重新驗證（樹與分支 `cf8128b` 相同）：build 337 頁，E2E 六個 spec 桌機＋手機 **399 passed／9 skipped／0 failed**（多出的兩項是 #131 的 320 px 測試），初始 JavaScript 相同，JavaScript chunk 全部相同、只有 #131 改的一個 CSS 檔不同。
- #132 的第一次 CI 在 GitHub Actions 的服務中斷（githubstatus.com 2026-12-07 19:29Z 起的「Disruption with GitHub Actions」）時 startup_failure、沒有任何工作；恢復之後 `cf8128b` 的 CI 通過。#132 合併為 main `c224d1e`（合併後的樹與 PR head `cf8128b` 相同）。
- Production 部署 `c224d1e` 完成（commit status success，2026-12-07 20:31Z）。以訪客的瀏覽器讀：`/curriculum` 寫著 305 堂課、規劃課程 520 堂、互動設計島「入門 3 · 中級 2 堂」；`/regions/design` 是 56 堂課程、20 堂已開放、互動設計島部分開放。IXD04（error-prevention-and-messages）、IXD05（form-design）的頁面 200，IXD06 的網址 404（還沒發布）。兩頁在 320、375、390 px 都不水平溢出，頁面上的 55 與 51 個選單、選項與欄位都在畫面之內，沒有主控台錯誤。對 Production 跑的 E2E（`c224d1e` 的 spec）結果記在 IXD-3 的紀錄。

### IXD-1b：IXD04、IXD05（2026-12-08，批次 74，`ixd/1b-batch-1`，疊在 IXD-1b 準備 #130 之上）

- 負責人 2026-12-08 核准 D1（漸進的 HTML 修改）與 D2（IXD11 頁面層級的模擬加上真正的 `prefers-reduced-motion`）之後的第一批課。IXD04「錯誤預防與錯誤訊息」、IXD05「表單設計」各有入門面板、中階面板與一個進階的 HTML 片段練習（W18c），加上兩個個案分析練習；新單元「錯誤預防與表單」。
- 撰寫：一課一個撰寫 Agent、各自的副本；私用的撰寫檢查（`tests/zz-ixd-lesson.test.ts`，不提交）多了 D1 的檢查（模式與 `IXD_SHAPES` 的列相同、入門與中階用面板、進階只改 HTML 片段、片段不是完整的文件且不超過 40 行、至少兩個檢查標記的行為、先操作再檢查）。IXD04、IXD05 各 8／8。主導者逐題校對測驗、個案與說明：重算每一個對比值、核對引用的 WCAG 準則與等級，沒有「符合 WCAG」或「讀者一定會注意到」的說法。課程檔是撰寫者的版本，整合沒有修改。
- 結果（整合副本，main `141dd05` 的樹＋本批）：
  - tsc 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）。
  - Vitest 199 檔 **6166 passed／1 failed／9 skipped**：失敗的是 `tests/world-review.test.tsx` 的 P1-37 在 5 秒的限制上逾時（5005 ms，同一台機器同時有其他瀏覽器測試）；單獨重跑 9／9 passed（3.4 秒），本批沒有改它涵蓋的程式。
  - Production build 337 頁（準備批次 335）；`.next/static/chunks` 108 個檔案與準備批次的建置逐檔相同；`/`、`/curriculum`、`/regions/design` 的初始 JavaScript 與基準相同。
  - UI 的建構器輸出（每一列 `UI_SHAPES` 經 `uiFromBlueprint`）與基準逐位元組相同。
  - E2E（自己的伺服器，`curriculum`、`webcode-lessons`、`case-analysis`、`navigation`、`island-interactions`、`case-board-hydration`，桌機＋手機）**397 passed／9 skipped／0 failed**。新增：W18c 的練習在真實的課程頁上（只有 `index.html` 可以編輯、`style.css` 與 `script.js` 標示固定、起始的片段只在它缺的檢查不通過、參考解答全部通過、重設回到起始），以及 IXD04、IXD05 在 320、375、390 px 不水平捲動、個案練習的選單與選項都在畫面之內。
  - 洩題掃描：本批 28 個檔案乾淨（私有題庫只讀取）。
- 改成新真值的斷言：已發布 303 → 305；設計區 18 → 20、路線 H 18 → 20；IXD available 3 → 5；各能力測試的課程清單加上 IXD04、IXD05；`webcode-states` 加上 IXD04 的「復原」；IXD 的 375 px 面板測試把 W18c 的練習分開計算（`[data-design-mode]:not([data-design-edit])` 與 `[data-design-edit="html"]` 都是精確相等）。逐項見 PR 說明。
- 沒有做：真機、Firefox、WebKit；螢幕閱讀器的人工測試。

### IXD-1b 準備（#130）與窄畫面修正（#131），2026-12-08

- #130（`ixd/1b-setup`）：D1、D2 的核准紀錄、W18c、IXD04–IXD14 的 `IXD_SHAPES` 列、`interaction-design` 改為 `ready`。CI 通過，合併為 main `141dd05`（合併後的樹與 PR head `638415b` 相同）；Production 部署 `141dd05` 完成（commit status success），`/curriculum` 仍是 303 堂、設計區 18 堂，IXD01 的頁面 200，IXD04 的網址 404（還沒發布）。
- #131（`fix/narrow-overflow`）：IXD-1a 的 Production 驗證發現 320 px 有五頁水平溢出：IXD01（373 px）與 SA 的 requirements-elicitation（373 px）是個案板的選單撐開格線（格線項目的最小寬度是最長的選項），CN 的 https-and-tls（385 px，375 px 也溢出）、ip-addressing-and-subnets（358 px）、network-security-basics（342 px）是測驗題目裡的長網址或 IPv6 位址沒有斷點。修正：`.term > .row { min-width: 0 }`，題目的 `legend` 加上 `overflow-wrap: anywhere`；E2E 加上這五頁在 320 px 不溢出、選單在畫面之內、選項文字不變。

### IXD-1a 的 Production 驗證（main `b14d434`，2026-12-08）

- 部署的 commit 是 `b14d434`；`/curriculum` 303／520、設計區 18／56；IXD01–IXD03 的頁面在桌機與手機、淺色與深色都是 200、沒有主控台錯誤、沒有 Markdown 殘留。
- 對 Production 跑的 E2E：IXD 的 web-code 測試 10 passed；`case-analysis`、`curriculum`、`navigation` 180 passed／1 failed／9 skipped，失敗的是「所有完整教材：每頁都沒有水平溢出」在 180 秒內跑不完 303 頁（對遠端伺服器），延長時間單獨重跑 1 passed。
- IXD01 的個案板在 375、390 px 不溢出、選單的名稱與選項不變；320 px 溢出，由 #131 修正（見上）。

### IXD-1a：互動設計島開放，IXD01–IXD03（2026-12-07，批次 73，`ixd/1a-batch-1`，疊在 IXD-0 與驗收文件之上）

- 撰寫：一課一個撰寫 Agent、各自的副本；私用的撰寫檢查（`tests/zz-ixd-lesson.test.ts`，不提交）：驗證器、發布閘門、大小、個案的參考解答通過且每個常見錯誤失敗在它指名的規則、模式與 `IXD_SHAPES` 的列相同、至少一個練習先 `click`／強制狀態再檢查、文字規則，以及 Chromium 的 `webBehaviourProblems`。三課各 8／8；IXD02 的撰寫者故意弄壞一個解答確認 Chromium 真的在跑。主導者逐題校對三課的測驗與個案（答案、說明、沒有「符合 WCAG」或「讀者一定會注意到」的說法）。
- 整合（scratchpad 副本，驗收文件 `6276d3b` 的樹＋本批）：
  - 第一次 E2E 有 4 項失敗，都是 IXD01 的個案練習在 375px 讓頁面多出 14px（原生選單依最長的選項變寬）；把兩個類別名稱縮短一個字（「其實不能」→「卻不能」、「其實可以」→「卻可以」），最長的選項與 SA04 一樣長，不改共用元件。
  - `island-capabilities.json` 的 `interaction-design` 由 `prepared` 改為 `missing`（不是 `ready`）：IXD04、IXD05 等 D1，IXD06 之後還沒有 `IXD_SHAPES` 的列；用 `ready` 或 `prepared`，產生的進度佇列會把 IXD04 列成下一批。UI 設計島在 UI-1 到 UI-4 也是 `missing`。佇列現在是「目前沒有能力已備妥、先修已滿足的島嶼」。
- 結果：
  - tsc 0 個錯誤；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）。
  - 完整 Vitest **199 檔、6153 passed／9 skipped**（類別名稱修改前後相同）；改了能力狀態之後重跑受影響的 5 檔 280 passed。
  - 撰寫檢查 IXD01、IXD02、IXD03 在整合後各 8／8。
  - Production build 通過，335 頁（基準 332）。
  - E2E（自己的伺服器，`curriculum`、`webcode-lessons`、`case-analysis`、`navigation`、`island-interactions`、`case-board-hydration`，桌機＋手機）**385 passed／9 skipped／0 failed**；新增「互動設計島開放」與「IXD01–IXD02 的面板在 375px」兩項，面板迴圈與個案的鍵盤迴圈自動涵蓋 IXD01–IXD03。
  - 首頁、`/curriculum`、`/regions/design` 的初始 JavaScript 與基準逐位元相同，`.next/static/chunks` 的 108 個檔案相同；IXD 課程頁載入的腳本與 UI09 相同。
  - UI 的建構器輸出（每一列的 `uiFromBlueprint` 與 UI 課）與基準逐位元相同。
  - 洩漏掃描（唯讀讀取私有題庫）：`src` 961 段、`docs` 260 段文字都乾淨。
- 改成新真值的斷言：`PREPARED_ISLAND_IDS` `['interaction-design']` → `[]`（7 個能力測試）；已發布 300 → 303；設計區 15 → 18、路線 H 15 → 18；IXD 由 planned 0 堂 → available 3 堂；IXD02 的列 `W16 W18 CA1` → `W1 W5 W15 W16 W18 CA1`；E2E 的「二十一座島」→「二十二座島」。逐項見 PR 說明。
- 沒有做：真機、Firefox、WebKit；螢幕閱讀器的人工測試；3D 地景（`mapState` 仍是 `'planned'`）。

### UI 設計島的 Production 最終驗收（2026-12-07，main `4907974`）與 IXD-1 規劃（`docs/ui-acceptance-ixd1-plan`）

- 對象：Production 部署 `dpl_4ZnBGc29b37kPgTufr4CfTxPw7mV`（Vercel MCP 的 `githubCommitSha` 等於 main `4907974`，UI-5 #126 合併，含 #125），commit status success 之後執行；headless Chromium 桌機 1440×1000 與 iPhone 13 模擬，不是真機。證據與可重做的工具在 [ui-acceptance](../planning/evidence/ui-acceptance/README.md)。
- 結果（九個步驟的結束碼都是 0）：
  - 渲染矩陣 UI01–UI15 × 桌機／手機 × 淺色／深色 60 次：都是 200，console 與 page error、字面 Markdown、水平溢出都是 0。
  - UI15 五個關卡：桌機與手機 2 passed。內容包括起始內容不通過、24 個常見錯誤各自失敗在指定的檢查、參考解答通過、重設、階段前進與重來，以及完成狀態在重新整理後保留。之後只為通過 tsc 加了型別守衛，桌機與手機重跑仍 2 passed。
  - 測驗結論列：8 堂跨群島課加 UI01–UI15，46 passed。
  - repository 的 E2E 對 Production：`webcode-lessons -g "UI"` 58 passed；`case-analysis`、`curriculum`、`case-board-hydration`、`navigation` 171 passed／3 skipped（只在桌機跑的三項在手機略過）／0 failed。
  - 同一個設定檔依序完成 15 堂（桌機、手機各一次）：15／15，答錯的結論列沒有反引號，通過與已完成在重新整理後保留，課綱 15／15 已完成並顯示「UI 設計島全部完成！」，錯誤 0。
  - 30 張截圖時 console 都沒有錯誤。
- 文件：
  - [UI_DESIGN_ISLAND](../curriculum/UI_DESIGN_ISLAND.md) 新增〈完成報告與 Production 最終驗收〉，有 UI01–UI15 的矩陣（目標、引擎能力、實作、驗證、Production、已知限制）。UI 設計島在已核准的範圍內完成：已發布 300／520（57.7%），設計區域 15／56。
  - 新的 [IXD1_LESSON_MATRIX](../curriculum/IXD1_LESSON_MATRIX.md)：D1、D2 的完整說明（仍待負責人決定，沒有當成已核准），以及 IXD01–IXD05 的課程實作矩陣。
  - IXD-0 紀錄與稽核加註：IXD01–IXD03 不需要 HTML 修改、改為不等 D1 先寫（IXD-1a）；IXD04、IXD05 仍等 D1。
- 提交的工具：`docs/planning/evidence/ui-acceptance/tools/` 的兩個 `.ts` spec 與設定檔在 `tsc --noEmit -p .`（全樹 0 個錯誤）與 ESLint（0）的範圍內；它們不在 `e2e/`，不會被 CI 的 Playwright 執行。
- 沒有做：真機、Firefox、WebKit；螢幕閱讀器的人工測試；3D 地景（`mapState` 仍是 `'planned'`）。

### IXD-0：互動設計島的登錄（2026-12-07，`ixd/0-registration`，疊在 UI-5 之上）

- 只登錄、不寫課：`PREPARED_ISLAND_IDS = ['interaction-design']`、`ISLAND_PREFIX` 加 `IXD`、`units.ts` 的空清單；`lessons.ts` 的 `designFromBlueprint` 由 UI 與 IXD 共用，`IXD_SHAPES` 有 IXD01–IXD05 的暫定列、`ixdFromBlueprint`；`island-capabilities.json` 的 `interaction-design` 改為 `prepared`。紀錄在 [IXD0_INTERACTION_DESIGN_CAPABILITY](../curriculum/IXD0_INTERACTION_DESIGN_CAPABILITY.md)。**D1（學習者是否親手修改 HTML）與 D2（IXD11 是否以 `data-motion` 代替 `prefers-reduced-motion`）仍待負責人決定**；IXD01–IXD05 的列以 D1 的建議預設為前提，是暫定的，D1 決定之前不寫課。登錄可以撤回（紀錄 §2）。
- UI 建構器的相容：`uiFromBlueprint` 的輸出與訊息逐位元相同（938 行，含 UI15 有無 † 與五個暫時替換的合成列；sha256 `76ccdd95…`），`tests/ui-capability.test.ts` 逐字斷言錯誤訊息。
- 探針（Chromium，暫時的測試檔，跑完刪除）：G8 關鍵字控制項設在 token 上（`text-decoration-line`、`cursor`）可行、直接設 `cursor` 被拒；G4 面板練習的 `setup` 保留在練習上，W2 的 `wait` 與 W3 的 `request` 可用。
- 測試：新的 `tests/ixd-capability.test.ts`（登錄、每一列、建構器的錯誤、合成的 IXD01 與 IXD03 通過驗證與發布閘門、prepared 島嶼的課被拒、其他課不變）；六個列出 prepared 島嶼的測試改為 `['interaction-design']`。私有的撰寫工具 `zz-ixd-lesson.test.ts` 在拋棄式的 IXD01、IXD03 上 7／7，不提交。
- 結果（整合副本，UI-5＋#125 的樹＋本批）：tsc 通過；ESLint 0 個錯誤；完整 Vitest 第二次 **199 檔、6145 passed／9 skipped**（第一次有 1 項 `world-review.test.tsx` 的 P1-37 在滿載下冷啟動動態匯入超過 5 秒，單獨重跑三次都通過，該測試讀的預先渲染頁面與本批前相同）；Production build 通過（332 頁）；E2E `webcode-lessons`、`case-analysis`、`curriculum` 桌機＋手機 **325 passed／1 skipped**；`/`、`/curriculum`、`/regions/design` 的初始 JavaScript 逐檔相同，108 個靜態 chunk 與 UI-5 的建置相同（稽核文件的文字讓 Tailwind 多產生 `.ease-out`，共用 CSS +180 B，這是 main 自 #122 起就有的檔案，不是本批）；`/curriculum` 與 `/regions/design` 的 IXD 仍是規劃中、沒有課程連結；進度文件 `--check` 為最新。
- 沒有做：沒有 IXD 課；真機、Firefox、WebKit 未檢查。

### UI-5（2026-12-07，`ui/5-batch-6`）

- UI 設計島發布最後一堂 UI15 UI 設計綜合專題（`challenge-stages` 視覺化的六個階段，五個 web-code 頁面、五個練習頁面宣告中階＋進階面板；† 是 CA1 的個案練習：分類 13 項、矩陣 12×7）。引擎、控制項、`ChallengeStages` 元件都沒有修改。課程檔的 sha1 是 `fef8b258…`：撰寫時第 845 行的階段目標寫了 `` `data-theme` ``，`ChallengeStages` 以純文字顯示目標與說明，會留下字面的反引號；依擁有者核可的做法 (a)，只把這一處改成純文字 `data-theme`，沒有修改共用元件、也沒有加入 Markdown 渲染。第 825 行起（階段資料）沒有任何反引號。
- 已發布 299 → 300；UI 設計島 14 → 15／15，島嶼狀態 `complete`；設計區域與學習路線 H 15／56（UX、IXD、DSY 仍規劃中）；`island-capabilities.json` 的 `ui-design` 從 `missing` 改為 `ready`（欄位只允許 `ready`／`prepared`／`missing`，唯一的讀者是 `scripts/curriculum-queue.ts`，完整的島不再是候選，只影響佇列表的能力標籤）；world-catalog 的規劃範例改為 UX01；路由快照兩份各多 `ui-design-capstone`。
- 測試：`ui-capability` 列出 UI15 的面板與六個階段；`curriculum.spec` 的 UI 島 15 個連結、0 個規劃中；`case-analysis.spec` 以鍵盤操作 UI15 的分類與矩陣，`/regions/design` 的 UI 卡片在全部發布時是「已開放」（`region-page.tsx` 的規則；原本的「部分開放」斷言隨之改寫，沒有放寬）；`webcode-lessons.spec` 的面板迴圈涵蓋 UI15 的五頁，375px 擴及 UI01–UI15（逾時 +30 秒為 450 秒，與先前相同的做法），新增 UI15 的挑戰階段測試：以鍵盤（End、Home、Enter、ArrowLeft、Shift+Tab）走過每個階段、檢查每一階段的標題、目標、說明與課程標籤、✓ 完成／▶ 目前／待做的數量、資料與頁面上的標題、目標、說明都沒有反引號、重來，UI14 的下一課連到 UI15，全部 15 堂完成時課程頁顯示「UI 設計島全部完成！」。
- 結果（整合副本，UI-4 整合副本＋本批）：tsc 通過；ESLint 0 個錯誤（12 個警告與 UI-4 相同）；Vitest **197 檔、6059 項：6050 passed／9 skipped**；UI15 的 zz 試做 6／6；Production build 通過；E2E 指定的六個 spec 桌機＋手機 **378 項：369 passed／9 skipped／0 failed**；完整 E2E **992 項：687 passed／2 failed／303 skipped**（D.3-5c、D.3-6d，#36，`--workers=1` 單獨重跑仍失敗，與先前相同）；旗標開 REGIONAL_WORLD 的建置與 regional-world、island-interactions **60 項：50 passed／10 skipped**，再以預設設定重建，初始 JavaScript 與第一次相同；`/`、`/curriculum`、`/regions/design`、`/learn/color-contrast` 與 UI01–UI14 的初始 JavaScript 逐檔相同（96 個 chunk 沒有新增、刪除或改變），UI15 的課程頁與 UI09 是同一組 15 個腳本（2,755,200 raw／921,204 gzip／753,175 brotli）；洩漏掃描（`src`、`docs`）clean；進度文件 `--check` 為最新（300／520）。
- 突變測試：面板迴圈略過 `ui15-x-grid` 的 `margin`（留在 32px，解答是 40px）時桌機與手機都在「ui15-x-grid solution」失敗，還原後逐位元相同。
- 這個分支建在 #125（觀念測驗的正確答案顯示）之上；課程、測試與 E2E 檔與整合副本逐檔相同。合在一起的樹（整合副本＋#125 的兩個檔案）另外確認：tsc 通過；`quiz-dom` 13／13；完整 Vitest **198 檔、6063 passed／9 skipped**（第一次有 4 項是 KUB12 的終端機課預先驗證超過 5 秒，當時另一個副本同時在跑 Vitest、負載 9.7；四個檔案單獨重跑 312 項全部通過）；Production build 通過；`curriculum.spec` 桌機＋手機 **89 passed／1 skipped**；`webcode-lessons` 與 `case-analysis` 的 UI 與個案測驗（`-g "UI|個案|case"`）**100 passed**；scratch 的驗收 spec（UI15 五個關卡的起始、24 個常見錯誤、參考解答與重設；跨群島 8 堂與 UI01–UI15 的測驗結論列）**48 passed**。
- 沒有做：真機、Firefox、WebKit 未檢查。

### 觀念測驗答錯時的正確答案（2026-12-07，`curriculum/quiz-answer-rich`）

- 問題：提交後答錯的題目顯示「答錯了，正確答案是：…」，這一行把正確選項當純文字寫出；選項清單本身經過 `<Rich>`，所以選項裡的 `` `code` `` 在這一行會露出反引號。全站有 581 個正確選項含反引號（299 課），UI 設計島 10 個（UI07 五題、UI12 兩題、UI13 一題、UI15 兩題）。由 UI15 綜合專題的格式稽核發現（`ChallengeStages` 的 goal 是純文字，UI15 已改內容；這裡是共用測驗元件的錯誤，不是單一課程的內容）。
- 修正：`src/components/curriculum/quiz.tsx` 這一行改用既有的 `<Rich>`（與選項清單相同），不新增任何 Markdown 處理；Exam Engine（`src/components/trials/`）以字母標示答案，不受影響、沒有修改。
- 測試：新增 `tests/quiz-dom.test.tsx`（jsdom，13 項，每項 100–220 ms）：答錯時正確答案以 `<code>` 呈現、沒有反引號；純文字、行內程式碼、混合（兩段程式碼）、看似強調（`**`、`*`，Rich 不處理，照原樣是文字）與看似 HTML（React 跳脫，不產生元素）五種選項，結論列與選項清單的 HTML 完全相同；答對仍是「答對了」，計分與通過門檻不變（2／2 通過、0／2 差 2 題）；九堂真實課程（CS 的 A05、D04，AI 的 AIF01、LLM01（純文字答案），設計的 UI07，網頁的 WEB03、FE03，系統的 LNX02、KUB05）全錯時每一題的結論列等於選項清單、全對時 8／8 通過；所有已發布課程的正確選項反引號成對。把元件換回 main 的版本：9 項失敗（含程式碼答案的各項），純文字答案、計分與成對檢查 4 項照樣通過；換回修正後 13 項通過。tsc、ESLint 通過；Exam Engine（`src/components/trials/`）沒有任何改動，trials 的測試由 CI 執行。

### UI-4（2026-12-07，`ui/4-batch-5`，疊在 UI-3 之上）

- UI 設計島再發布 UI12 元件狀態（第一堂用 W17 強制狀態的已發布課：狀態切換器與 `state` 步驟）、UI13 深色模式與主題（`dom-explorer`，頁面自己的「深色模式」按鈕以 `click` 切換 `data-theme`）與 UI14 資料密集介面（† 是 CA1 的個案練習）。三堂都宣告中階＋進階面板，是第一批可以直接編輯產生的 CSS 的課（W18 `advanced`：手寫之後控制項停用，「回到控制項」放棄手寫）。引擎與三份課程檔都沒有修改（sha1 與撰寫時相同）。單元「圖示、狀態與主題」收 UI11–UI13，新增單元「資料密集介面與綜合專題」從 UI14 開始。
- 已發布 296 → 299；UI 設計島 11 → 14／15；設計區域與學習路線 H 11 → 14／56；佇列標示 UI12–UI14 已發布，UI15 是「待能力」；路由快照兩份各多 `component-states`、`dark-mode-and-theming`、`data-dense-interfaces`。`island-capabilities.json` 的能力字串改寫成入門、中階與進階三種模式，狀態仍是 `missing`（UI15 之後才完整）。
- 測試：`webcode-states` 的「沒有已發布的課強制狀態」改為「只有 UI12」，逐一列出四個部分、元素標籤與狀態步驟數 5、2、4、3；`ui-capability` 列出 UI12–UI14 的每個面板（13 個中階、9 個進階）。E2E 的面板迴圈也操作進階練習（可編輯的 CSS 起始未鎖、內容等於 `designCss`），新增 UI14 手寫 CSS 解題並以鍵盤回到控制項、UI12 以鍵盤操作狀態切換器、UI13 以鍵盤按頁面的深色模式、UI14 的 320 與 600px 寬度；375px 擴及 UI01–UI14。
- 結果（整合副本，UI-3 整合副本＋本批）：tsc 通過；ESLint 0 個錯誤（12 個警告與 UI-3 相同）；Vitest **197 檔、6048 passed／0 failed／9 skipped**；三個 zz 試做各 6／6；Production build 通過，96 個 chunk 與 UI-3 逐檔相同；E2E 指定的六個 spec 桌機＋手機 **361 passed／9 skipped／2 failed**（兩項是新寫的 UI14 寬度測試誤以為 600px 時表格仍是 520px；課程的表格 `width: 100%; min-width: 520px`，600px 時填滿；改正期望為 `{width:600, page:0, table:600, scrolls:false}` 後單獨重跑 2 passed，沒有放寬斷言）；完整 E2E **680 passed／3 failed／303 skipped**（D.3-5c、D.3-5b、D.3-6d；`--workers=1` 單獨重跑 D.3-5b 通過，另兩項是 #36）；旗標開 REGIONAL_WORLD 的建置與 regional-world、island-interactions **50 passed／10 skipped／0 failed**，再以預設設定重建，與第一次逐檔相同；`/`、`/curriculum`、`/regions/design`、`/learn/color-contrast` 的初始 JavaScript 逐檔相同，UI12–UI14 的課程頁與 UI09 是同一組 15 個腳本；W17 的切換器與框架、W18 的面板三個 chunk 不在初始 JavaScript，大小不變；洩漏掃描（`src`、`docs`）clean。
- 突變測試：面板迴圈略過 `ui12-x-focus` 的 `focus-width`（留在 1px，需要至少 2px）時桌機與手機都失敗，還原後逐位元相同。
- 沒有做：真機、Firefox、WebKit 未檢查。

### UI-3（2026-12-07，`ui/3-batch-4`）

- UI 設計島再發布 UI10 對比與可讀性：WCAG 對比（第一堂以 case-analysis 為主的 UI 課：CA1＋CA4 的對比查詢，† 是 W15＋W18 的 web-code 頁面）與 UI11 圖示與圖像（入門＋中階面板，† 是 CA1 的個案練習）。引擎、控制項與兩份課程檔都沒有修改（課程檔的 sha1 與撰寫時相同）。`UI_SHAPES` 新增 UI10、UI11 兩列，也放入隨課撰寫的 UI12–UI14 三列（它們的課程檔與發布在 UI-4）；UI10 的 W18 在 `optionalStages`，`modes` 是 † 頁面的。
- `tests/ui-capability.test.ts` 的模式規則在 UI-3 改寫（原訂 UI-4）：UI12–UI14 的列已宣告 `advanced`，舊規則在起點就不成立，改為逐列寫出實際的模式。
- 已發布 294 → 296；UI 設計島 9 → 11／15；設計區域與學習路線 H 9 → 11／56；`case-analysis` 也計入 `ui-design`；`/learn/color-contrast` 列出 UI08–UI10 已發布、UI13 規劃中；路由快照兩份各多 `contrast-and-readability`、`icons-and-imagery`。
- 結果（整合副本，CA4 分支 `3970e3c` 的樹＋本批；PR 的樹另少三個尚未登記的 UI12–UI14 課程檔、多 CA4 的本檔紀錄）：tsc 通過；ESLint 0 個錯誤（12 個警告都在沒有改的檔案）；Vitest **197 檔、6041 passed／1 failed／9 skipped**（失敗的是 world-paths 的 case-analysis 科目還沒列 `ui-design`，改正後與 sa-capability、mis-capability 重跑 178 項通過）；Production build 通過，96 個 chunk 與動工前逐檔相同；E2E 指定的六個 spec 桌機＋手機 **347 passed／9 skipped／0 failed**；完整 E2E **665 passed／2 failed／303 skipped**（兩項是 #36 的 D.3-5c 與 D.3-6d，單獨重跑仍失敗，與動工前相同）；UI10、UI11 的課程頁載入與 UI09 相同的 15 個腳本；洩漏掃描（`src`、`docs`）clean。
- 突變測試：把 UI10 `ui10-x-levels` 的註記填成 AA、略過 UI11 的 `added-stroke`，兩個 E2E 迴圈在桌機與手機都失敗，還原後逐位元相同。
- 已知限制：同時有兩種練習的課，頁面先列「設計練習」再列「個案分析練習」，以個案為主的 UI10 也是；記在 UI0 的 UI-3 紀錄，沒有改渲染器。
- 沒有做：旗標開的 E2E 留給 UI-4；真機、Firefox、WebKit 未檢查。

### CA4：個案分析的對比查詢（2026-12-07，`case/ca4-contrast`）

- `case-analysis` 加上 `contrast` 查詢（對比率、文字或背景的相對亮度、一般與大型文字的 AA／AAA 等級，以及在候選色裡找出達 AA 且改動最小的修正 `fix`）與表格的色塊欄（`CaseTable.colors`）。數值都來自 `src/lib/contrast.ts`，顯示無條件捨去，捨入後的數字不會把不通過變成通過；數值空格接受題目位數的無條件捨去或四捨五入。驗證器只收 `#rrggbb`，擋下門檻附近（0.005 以內）與手算會跨過門檻的配色。`CASE_STAGES_BUILT` 加 CA4；`ui-capability`：UI10 規劃的列含與不含 † 都建得起來，UI08 的 † 也建得起來（沒有撰寫，UI08 照舊不含 † 發布）。紀錄在 `UI0_DESIGN_LAB_CAPABILITY.md`〈CA4 對比查詢〉。
- 引擎 Agent 的結果（隔離副本，main 加 MIS-3a `0044f50`）：Node 20 項、DOM 9 項；完整 Vitest 194 檔 5,963 passed／9 skipped（4 項是共用的終端機課預先驗證在負載下逾時，單獨重跑通過）；E2E `case-analysis`、`curriculum` 桌機＋手機 121 passed／1 skipped。
- 整合（分支建在 #120 的 `2e45d98` 上，即 main `b3bcb1f`＋W17＋MIS-3a＋UI-2b，等三者合併後這個 PR 只剩 CA4 的改動；程式檔與引擎 Agent 的副本逐檔相同）：tsc 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **197 檔、6038 passed／9 skipped**；Production build 通過；E2E（`case-analysis`、`webcode-lessons`、`curriculum`、`case-board-hydration`、`navigation`，桌機＋手機）**333 passed／3 skipped**。
- 初始 JavaScript（引擎 Agent 量測）：`/`、`/curriculum`、`/world`、`/trials`、`/regions/design` 逐 script 相同；課程頁 +33 raw（gzip +8）；延遲載入的個案看板 +4,173 raw（gzip +1,722），只在有個案練習的課第一次顯示練習時下載。
- 沒有做：真機；Firefox、WebKit；還沒有 UI10 課，E2E 沒有走過色塊表格與對比題（DOM 測試代替，UI-3 發布 UI10 時加）。非文字對比（1.4.11）、半透明、漸層與圖片上的文字不在 CA4 的範圍。

### UI-2b（2026-12-07，`ui/2b-batch-3`）

- UI 設計島再發布 UI07 中文與多語排版（第一堂用 W18b 關鍵字控制項的課，入門＋中階面板）、UI08 色彩基礎（入門面板）與 UI09 色彩系統與語意色（入門＋中階面板），UI07 加入「格線與字體排印」，新增單元「色彩與對比」。引擎、控制項與三份課程檔都沒有修改（課程檔的 sha1 與撰寫時相同）。`UI_SHAPES`：UI07 加上 W9，新增 UI08、UI09 兩列；UI02、UI05 各有一個 `box` 的 `op: 'max'` 練習，補上 W9（只是階段的紀錄）。UI08 的 † 要 CA4，沒有撰寫。
- 已發布 291 → 294；設計區域與學習路線 H 6 → 9／56；`/learn/color-contrast` 列出 UI08、UI09 兩個已發布的連結；路由快照兩份各多三個 slug。
- E2E：`setControl` 對關鍵字選單改為鍵入「選項文字中不與其他選項共用的最短開頭」，並確認是原生 `<select>`、選項依序是「值（名稱）」（Chromium 的鍵入選取從目前的選項往後找，字體堆疊常是另一個堆疊的開頭）；故意略過 UI07 練習的 `article-wrap` 時桌機與手機都失敗，還原後逐位元相同。375px 不水平捲動擴及 UI01–UI09。
- 結果（整合副本，main `cfb2456`＋UI-2a，內容與 `b3bcb1f` 相同）：tsc 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **188 檔、5891 passed／1 failed／9 skipped**（失敗的是 KUB12 在負載平均 14–16 下超過 5 秒，`-t KUB12` 單獨重跑通過）；Production build 通過；E2E 受影響的五個檔案桌機＋手機 **327 passed／9 skipped**；完整 E2E **645 passed／2 failed／303 skipped**（兩項是 #36 的 D.3-5c 與 D.3-6d，`--workers=1` 單獨重跑仍失敗，與 main 相同）；旗標開 REGIONAL_WORLD 50 passed／10 skipped；`/`、`/curriculum`、`/regions/design` 等的初始 JavaScript 逐檔相同（名稱、大小與 sha256），新的三個課程頁載入與其他課程頁相同的 15 個腳本；洩漏掃描（`src`、`docs`）clean。
- 沒有做：UI01、UI03、UI06 的列沒有 W15 但用到 W15 的檢查（W15 已建，不影響發布），留待之後決定是否補上；真機未檢查。

### MIS-3a：CA7、CA9、CA8 與個案練習板的載入（2026-12-07，`mis/3a-engine`）

- 個案分析引擎加上 CA7（衍生欄與彙總）、CA9（資料品質規則與 `rules` 練習）、CA8（伺服器畫的圖與格狀決策表），登錄 `kpi-dashboard`，`MIS_SHAPES` 加上 MIS06–MIS09；沒有課程內容（MIS0 §14）。
- 練習板的載入（MIS0 §14.8）：水合完成前作答控制項與「檢查」「重設」在一個停用的 `<fieldset>` 裡，下方說明正在載入；練習的 chunk 載入失敗時，那個練習板換成 `role="alert"` 與「重新整理頁面」按鈕；`next/dynamic` 的 `loading` 讓每個練習板有自己的 `<Suspense>` 邊界，失敗或不一致只重畫那個練習板（Production 的 Chromium 量過：`h1`、側欄、打開的提示是同一個節點，焦點不動）。首次載入時 React 把練習板的 HTML 移到頁面後方再以內嵌指令稿換入，畫面出現前就換好（桌機與手機的版面位移 0）。新增 `tests/case-board-hydration-dom.test.tsx`（19 項）與 `e2e/case-board-hydration.spec.ts`（慢速 CPU 與網路下的快速按壓、載入失敗與恢復、重新整理、站內導覽、上一頁與下一頁）。
- 結果（隔離副本，main `cfb2456`（含 W18b）＋本分支 `857623a`）：tsc 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **193 檔、5967 passed／9 skipped，0 failed**；Production build 通過；E2E 桌機＋手機 **345 passed／3 skipped**（`case-analysis` 32、`case-board-hydration` 10、`curriculum` 89、`sql` 8、`model-diagram` 4、`db-activities` 12、`navigation` 30、`webcode-lessons` 160；跳過的三項是既有只在桌機執行的測試）。
- 初始 JavaScript（Agent 量測，與修改前同一副本的 build 比）：`/`、`/curriculum` 與其他非課程頁逐位元組相同；課程頁 +460 raw／+174 gzip／+140 br；延後載入的練習 chunk 26,968 → 35,701 bytes（gzip 9,615 → 12,756）。
- W18b 合併後的 Production E2E（main `cfb2456`，2026-12-07，`webcode-lessons`、`case-analysis`、`curriculum`）：**280 passed／1 failed／1 skipped**。失敗的仍是 SA06 `sa06-x-main-flow` 在桌機第一次「檢查」狀態為空，就是本分支修正的水合前按壓；W18b 沒有造成新的失敗。
- 沒有做：真機；Production 部署上的斷網測試；較慢或不穩定的網路下載入中的提示是否會被畫出來；螢幕閱讀器念提示與載入中說明的方式。

### W17：強制元素狀態（2026-12-07，`ui/w17-states`）

- 為 UI12（元件狀態）加上 `state` 步驟：檢查前把元素強制成 `:hover`、`:focus-visible` 或 `:active`（`on: false` 取消），之後的 `style`、`contrast`、`distinct`、`scale` 看到的是那個狀態；列出 `states` 的頁面在預覽上方多一組狀態切換（每個元素一個 `role="radiogroup"`：預設、滑過、鍵盤焦點、按下，方向鍵操作，手機 44px 高、16px 字），沒有滑鼠的學習者也看得到每一種狀態。面板可以設定 `outline-width`、`outline-color`。
- 與 UI0 §3.4 的設計不同的一處：選擇器就地放寬成 `:is(:hover, [data-li-state~="hover"])`，不在規則後面複製一條。特異度、在串接中的位置、規則數都不變；`.a:not(:hover)` 在強制時也和真正的滑過一樣不成立（複製一條時原規則仍會成立）。Chromium 測試逐項比較強制狀態與真正的滑鼠滑過、Tab 焦點、滑鼠按下的計算樣式，唯一的差別是真正按下時元素也得到 `:focus`。沒有 `state` 步驟的頁面不載入、不改寫任何樣式表。
- 結果（引擎 Agent 的隔離副本，main `e9fe5eb`＋W18b 引擎 `4cf29f2`＋W17；分支上的程式檔與副本逐檔相同）：tsc 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **190 檔、5914 passed／9 skipped**（新增 Node 18、DOM 6、Chromium 8 項）；Production build 通過；暫時路由的 E2E 桌機＋手機 10/10（切換器的鍵盤操作與框內計算顏色、練習的起始失敗與解答通過、面板即時改外框、44px 與 16px、不水平捲動、深色模式對比；`/`、`/curriculum`、WEB02、UI02 都不請求狀態的程式），之後刪除；`e2e/webcode-lessons.spec.ts -g "UI0\|只在用到它們的課程頁載入"` 18/18。
- 初始 JavaScript：`/`、`/curriculum`、`/world`、`/regions/design`、`/learn`、`/learn/color-contrast`、`/trials` 逐位元組相同；課程頁 +965 raw／+360 gzip／+255 br（載入器表多兩個延遲載入的檔名、面板多兩個外框屬性）；新的延遲 chunk：強制狀態 7,321 raw／2,408 br（第一個有 `state` 步驟的檢查才載入），切換器 8,785／3,092 br＋1,078 bytes CSS（只在列出 `states` 的頁面）。
- 沒有做：真機與 Chromium 以外的瀏覽器；切換器 chunk 載入失敗時沒有 `next/dynamic` 以外的備援；正式的 E2E 等 UI12 發布時加進 `e2e/webcode-lessons.spec.ts`。給 UI12 作者：Chromium 在沒有外框時仍回報 `outline-width` 為 3px（`medium`），「焦點外框至少 2px」要搭配 `contrast` 的 `part: 'outline'`（沒有畫外框時失敗）。

### UI-2a（2026-12-07，`ui/2-batch-2`）

- UI 設計島再發布 UI05 版面格線與對齊（第一堂宣告中階面板的課：仍只用控制項，產生的 CSS 每條宣告上面註明控制項）與 UI06 字體排印（入門面板），新增單元「格線與字體排印」。引擎沒有修改；UI06 的 `UI_SHAPES` 列加上 W7（預覽寬度與 resize）。`/learn/css-grid-playground` 依藍圖列出 UI05，現在是已發布的連結。
- E2E：`e2e/webcode-lessons.spec.ts` 也以鍵盤走過中階面板的練習（`data-design-mode`、唯讀、沒有可編輯的 CSS、產生的 CSS 連註解都等於 `designCss`、註解數等於控制項數），以鍵盤切換 UI05 練習的 360／768／1280 預覽寬度；375px 不水平捲動擴及 UI01–UI06。故意略過一個控制項時 UI05 在桌機與手機都失敗，還原後通過。
- 結果（隔離副本，main `e9fe5eb`＋UI-2a；2026-12-06 主行程退出時完整 E2E 中斷，12-07 重跑）：tsc 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **188 檔、5876 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **630 passed／11 failed／303 skipped**（負載平均 29–33；單獨重跑後只剩 #36 的 D.3-5c 兩項與 D.3-6d 一項，其餘 3D 鏡頭與計時測試單獨重跑通過）；旗標開 REGIONAL_WORLD 50 passed／10 skipped；`/`、`/curriculum`、`/regions/design` 的初始 JavaScript 逐檔相同。
- UI-1 合併後的 Production E2E（main `e9fe5eb`，2026-12-06）：**284 passed／1 failed／1 skipped**。失敗的是 SA06 `sa06-x-main-flow` 在桌機的第一次「檢查」狀態為空，單獨重跑 3/3 通過：個案練習板在伺服器先畫出，水合完成前按下沒有反應。修正與回歸測試在 `mis/3a-engine`（MIS-3a）。

### W18b：設計控制面板的關鍵字控制項（2026-12-07，`ui/w18b-keyword`）

- 為 UI07（中文與多語排版）加上第六種控制項 `keyword`：從一份安全的值清單設定 `font-family`、`white-space`、`overflow-wrap`、`word-break`、`line-break`（每個屬性的關鍵字白名單、字體堆疊的文法由驗證器檢查；`cssValue` 只寫清單裡且形狀安全的值），以有標籤的原生選單呈現。`lang` 是 HTML 屬性，沒有控制項，在課文以觀察與測驗教。紀錄在 `UI0_DESIGN_LAB_CAPABILITY.md` 的〈W18b 關鍵字控制項〉。
- 整合：引擎 Agent 的副本早於 SA-2a 合併後的測試修正，只取引擎、測試與文件的改動到由 `origin/main`（`e9fe5eb`）建立的分支；它回報的三項「既有失敗」就是那些過時的測試，main 上已修好。
- 結果（隔離副本，main `e9fe5eb`＋W18b）：tsc 通過；ESLint 0 個錯誤（12 個警告，與 main 相同）；Vitest **188 檔、5882 passed／9 skipped**（新增 Node 7 項、DOM 2 項、Chromium 1 項）；Production build 通過；E2E（`webcode-lessons`、`curriculum`，桌機＋手機）**249 passed／1 skipped**，UI01–UI04 的面板不變。
- 初始 JavaScript（引擎 Agent 量測）：`/`、`/curriculum`、`/world`、`/regions/design` 等逐位元組相同；課程頁的腳本數與大小不變（只有一個載入器 chunk 因為含面板 chunk 的檔名而改名）；面板的延遲 chunk +235 B gzip。
- 沒有做：`word-break`、`line-break` 的視覺效果沒有檢查直接量測（UI07 以版面構造讓它們的效果變成可量的高度與位置）；真機未檢查。

### UI-1（2026-12-06，`ui/1-batch-1`）

- UI 設計島開放 UI01–UI04（數位設計群島第一座開放的島），沿用 web-code 的 W15／W16 設計檢查與 W18 設計控制面板（入門模式：只有控制項，產生的 CSS 看得到、可以收合），UI01–UI03 另有 † 的個案分析練習（產品負責人核准的 web-code ＋ case-analysis 配對）。引擎沒有修改。
- 新的 E2E（`e2e/webcode-lessons.spec.ts`）依資料走過每個入門面板練習，只用鍵盤：起始狀態不通過、設定每個控制項後通過且焦點留在「檢查」、產生的 CSS 等於 `designCss` 算出的、收合再展開、重設回到起始；另有 375px 的上下排列、UI02 的預覽寬度、深色主題的文字對比、UI01 的完成進度與載入檢查（面板與設計檢查的 chunk 只在 UI 課程頁載入）。故意讓測試少設一個控制項，UI04 的測試在「解答」失敗，證明它抓得到不完整的答案。
- 結果（隔離副本，基於 main `33af735`＋W18）：Vitest 185 檔、5748 passed／9 skipped；Production build（預設、REGIONAL_WORLD、P9 旗標）通過；E2E 桌機＋手機 625 passed／4 failed／303 skipped（#36 的兩個，以及負載敏感的 D.3-5b 桌機與手機，單獨重跑通過）；旗標開 REGIONAL_WORLD 50 passed，P9 49 passed（fly-to 一項負載敏感，單獨重跑通過）；`/`、`/curriculum`、`/regions/design` 的初始 JavaScript 逐檔相同。
- 合併 main `5fae047`（SA-2a）之後（隔離副本）：tsc 通過；Vitest 188 檔、5872 passed／9 skipped（第一次完整執行有 4 項失敗：三項是兩邊各自登錄 `uml-designer` 與 `visual-hierarchy`、配對訊息多了 model-diagram、個案分析課多了 SA06 而需要合併的斷言，改好後通過；`world-review` 一項在四個背景工作同時執行時超過 5 秒，單獨重跑通過）；Production build 通過；E2E（case-analysis、model-diagram、webcode-lessons、curriculum、navigation、island-interactions）桌機＋手機 319 passed／9 skipped／0 failed；洩漏掃描（`src`、`docs`、`tests`、`e2e`）clean。

### SA-0b＋SA-2a（2026-12-06，`sa/2a-model`）

- model-diagram 能力的 MD1（核心與使用案例圖）與 SA06 使用案例建模。依產品負責人的決定：結構化編輯器、自動排版、沒有畫布與拖曳；每條規則在資料、標籤與訊息中標明「UML 的規定」或「本課的規則」，課文說明本課教的是 UML 的子集。ER 的排版幾何移到 `src/lib/diagram/geometry.ts`，ER 的輸出逐位元組不變（測試釘住摘要）。
- 同一批修正：個案練習板的選單與文字輸入框在手機上原本只有 13px、12px（iOS 會因此放大頁面），改為 16px，桌機不變。
- 結果（隔離副本，基於 W18 的分支，之後合併 main）：Vitest 186 檔、5771 passed／9 skipped；Production build 通過；E2E 桌機＋手機 607 passed／2 failed／303 skipped（只剩 #36）；新增 `e2e/model-diagram.spec.ts`（鍵盤建圖、文字版、兩種規則的標示、只有建模課載入編輯器）；旗標開 REGIONAL_WORLD 50 passed；初始 JavaScript 不變；編輯器與建模引擎的 chunk 12.1 KB gzip，只在有建模練習的課載入。W18 合併後在 Production 跑 web-code 與 case-analysis 的 E2E：164 passed。 SA-2a 合併後（`5fae047`，Vercel 狀態 success）在 Production 跑 `model-diagram` 與 `case-analysis` 的 E2E（乾淨的 `git archive` 副本）：桌機＋手機 30 passed。

### UI-0b：W18 設計控制面板（2026-12-06，`ui/0b-design-panel`）

- 依產品負責人的漸進式模式：入門（只有視覺控制項）、中階（加上看得懂的產生出來的 CSS）、進階（可以直接改 CSS；手寫之後控制項鎖住並說明，不做反向解析）、挑戰（既有的編輯器加上設計檢查）。課程宣告自己用的模式。設計狀態是唯一的來源，產生的 CSS 看得到但可以收合，重設在每種模式都回到初始狀態；回饋顯示每個檢查的 A／B／C 標記。
- 同一批修正：檢查用的框架在加入頁面時立刻排版（隱藏或背景分頁裡，載入後的第一次檢查原本可能找不到任何畫出來的元素）。
- 測試：完整測試 183 檔、5647 passed／9 skipped；`tests/webcode-controls.test.ts`（17）、`tests/webcode-controls-dom.test.tsx`（13）、Chromium 4 項、能力測試 3 項；修正框架排版之後 web-code 測試 305 passed（含 55 堂課在 Chromium）；E2E `webcode-lessons` 與 `curriculum` 桌機＋手機 229 passed／1 skipped。
- 初始 JavaScript：課程頁以外的頁面逐檔相同；課程頁 +974 raw／+376 gzip；面板的 chunk 6.2 KB gzip，只在有設計面板的課載入。

### MIS-2（2026-12-06，`mis/2-batch-1`）

- MIS04（業務流程管理與改善）、MIS05（IT 基礎建設與雲端服務）發布；依產品負責人的決定，MIS04 先以有泳道欄的步驟表、排序與決策表教，BPMN 圖是追蹤中的後續工作（KNOWN_ISSUES）。SA0 §14.1a 與 MIS0 §9.1a 記錄 2026-12-06 的決定。
- 結果（隔離副本，基於 main `4381cc9`，之後合併 main `33af735`）：Vitest 180 檔、5557 passed／9 skipped；Production build 通過；E2E 桌機＋手機 600 passed／3 failed／303 skipped（#36 的兩個；D.3-5b 單獨重跑通過）；case-analysis 的 E2E 涵蓋 MIS04、MIS05；旗標開 REGIONAL_WORLD 50 passed；初始 JavaScript 不變。UI-0a 合併後在 Production 跑 web-code 課程的 E2E（見 UI-0a）。

### UI-0a：W15／W16 設計檢查（2026-12-06，`ui/0-design-checks`）

- `web-code` 新增設計檢查（沒有課程）：`every` 修飾、`style` 的 `match: 'includes'`、`contrast`、`color`、`scale`、`rank`、`grouping`、`align`、`same`、`distinct`。框架只量測，父頁面以純函式 `src/lib/webcode/design.ts` 判定；對比只用 `src/lib/contrast.ts`。
- 依產品負責人的要求，每個檢查標上 A（客觀標準，訊息引用 WCAG）／B（本課的設計限制）／C（設計指引），結果與失敗訊息都顯示類別；B 與 C 的訊息說明不是業界一律的標準、不是唯一正確的設計。對比區分 AA／AAA、一般／大型文字與非文字；背景圖、漸層、透明度、濾鏡、sRGB 以外的色彩、重疊的元素等無法判定的情況一律「無法判定」，不會誤報通過。
- 測試：`tests/webcode-design.test.ts`（38 項，手寫的量測值）、`tests/webcode-runner.test.ts` 的「design checks (UI-0: W15, W16)」（10 項 Chromium，版面類在 600px 與 360px 各跑三次）、驗證器與能力測試 5 項；完整測試 181 檔、5610 passed／9 skipped；55 堂既有的 web-code 課在 Chromium 全部通過；E2E `e2e/webcode-lessons.spec.ts` 140 passed。
- 初始 JavaScript：`/`、`/curriculum`、`/world` 等 +0（每個 script 同名同大小）；課程頁 +575 raw／+228 gzip（延遲載入的掛鉤）；設計檢查的 chunk 12,864 bytes gzip，只在有設計檢查的「檢查」第一次執行時載入。

### MIS-0＋MIS-1（2026-12-04，`mis/1-batch-1`）

- MIS-0：管理資訊系統島以 case-analysis（CA1–CA3）準備撰寫，`misFromBlueprint` 與 `MIS_SHAPES`（MIS01–MIS03）；`tests/mis-capability.test.ts`。沒有新的引擎階段或活動。
- MIS-1：MIS01–MIS03 發布，島嶼加入 `ISLAND_IDS`（在 `systems-analysis` 之後）；程式與資訊群島八座島全部開放（沒有規劃中的島），各測試原本拿 `information-systems` 當規劃中範例的改為 `ui-design`／`cloud-infrastructure`，逐區的測試改為斷言 cs 區已沒有規劃中的島。
- `e2e/case-analysis.spec.ts` 依資料涵蓋所有 case-analysis 課（SA 與 MIS），MIS 的 15 個練習在建置版課程頁上只用鍵盤驗證。
- 佇列：`island-capabilities.json` 的 MIS 狀態設為 `missing`（MIS04 起等產品負責人對「不畫 BPMN 圖先教流程」的決定，MIS06 起還需要 CA7–CA11）。

MIS-1 的結果（隔離副本，旗標關，基於 main `6100c43`）：TypeScript 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **180 檔、5557 passed／9 skipped**；Production build 通過（預設與兩種旗標開）；E2E 桌機＋手機 **597 passed／2 failed／303 skipped**（只剩 #36）；旗標開 REGIONAL_WORLD 50 passed、P9 49 passed；初始 JavaScript 不變；洩漏掃描乾淨。SA-1 合併後（main `6100c43`）在 Production 跑 case-analysis 與課綱目錄的 E2E：16 passed。

### SA-1（2026-12-04，`sa/1-batch-1`）

- 新能力 case-analysis（SA-0a，CA1–CA3）：`tests/case-analysis.test.ts`（分類的 accept／distinct／limits、全序與部分順序、矩陣規則、表格查詢、決策表的完整與矛盾、回收期／ROI／NPV 的有理數算術與進位規則、每個常見錯誤違反的規則）、`tests/sa-capability.test.ts`（登錄、能力與內容雙向綁定、`SA_SHAPES`）、`tests/case-board-dom.test.tsx`（鍵盤、無障礙名稱、`role="status"` 宣告、發言者）。答案比對從 devops 移到 `src/lib/answers`，devops 的測試未改且通過。
- 寫手回報的兩個引擎問題在整合時修正：答案接受 U+2212 與全形負號（表格的負數用 U+2212 顯示，複製貼上原本會被當成格式錯誤）；練習板顯示卡片的發言者（`source`）。
- E2E：新增 `e2e/case-analysis.spec.ts`，SA01–SA05 的 24 個練習在建置版的課程頁上只用鍵盤操作（選單以輸入選項名稱、上移以 Enter、單選以 Space）：起始狀態未通過、參考解答通過、焦點留在「檢查」；375px 沒有水平捲動、主控台沒有錯誤；`/` 與 `/curriculum` 不載入練習板的 chunk。
- FE-5 留下的旗標開測試：`e2e/island-interactions.spec.ts` 的「規劃中的島沒有地點清單」仍拿 `frontend` 當網頁區的例子；FE-5 之後網頁區已沒有規劃中的島，改為斷言這件事，其餘區域斷言範例仍是規劃中。
- 佇列：`island-capabilities.json` 的 SA 狀態設為 `missing`（case-analysis 只涵蓋 SA01–SA05，SA06 起需要 model-diagram 與產品負責人的決定），重新產生的佇列不會把 SA06–SA10 列為已備妥。

SA-1 的結果（隔離副本，旗標關，基於 main `8af0c1c`）：TypeScript 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **179 檔、5477 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **591 passed／2 failed／301 skipped**（只剩 #36 的 D.3-5c、D.3-6d，單獨重跑仍是同樣的逐像素訊息）；旗標開 island-interactions 8 passed／2 skipped；初始 JavaScript：`/` 與 `/curriculum` +0，課程頁 +25／+14 bytes（負號的正規表示式）。

### FE-5（2026-12-04，`fe/5-batch-1`）

- 引擎階段 W14b：`tests/webcode-runner.test.ts` 在 Chromium 新增 5 項（各跑三次：async 的 Client Component、普通 `<a>` 與 `Link`、每次呼叫不同的回答、模組頁面的 `for await`、`request` 的串流狀態），`tests/webcode-next.test.ts` 新增 4 項；守門測試改為 FE14 一定有串流、FE15 一定有 `tests` 檢查與 Next app 頁面，`responses` 裡的串流也算串流。
- FE14、FE15 的每個範例、參考解答、起始內容與常見錯誤在 Chromium 跑過（`tests/curriculum-webcode.test.ts`）；FE10 依 W14b 修改的練習，以探針確認 `Link` 通過、普通的 `<a>` 不通過。
- E2E 找到的錯誤：FE15 第五關的參考解答在建置版的「檢查」裡失敗（`user.type` 只打進兩個字）。同一頁有兩個框架同時執行會打字的測試（檢查的框架，與按下「檢查」才拿到編譯器的範例預覽），互相搶走鍵盤焦點。修正為課程頁上執行測試的框架輪流（`takeTestTurn`），預覽的測試跑完時把焦點還給學習者最後使用的控制項；`e2e/webcode-lessons.spec.ts` 新增「測試頁面（FE15 第五關）」，以修正前的元件重新建置時它與 FE15 的練習迴圈都失敗，修正後都通過。寫手的 Chromium 檢查沒有其他框架，所以抓不到這一類錯誤：測試頁面的課要以建置版的 E2E 驗收。
- 網頁與應用開發群島全部開放：區域狀態變成 `complete`，群島總覽與課綱目錄的區域標籤改為「已開放」（E2E 斷言）；前端工程路線 62／62。

FE-5 的結果（隔離副本，旗標關，基於 main `07122ad`）：TypeScript 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **176 檔、5357 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **577 passed／2 failed／301 skipped**（只剩 #36 的 D.3-5c、D.3-6d）；`/` 與 `/curriculum` 載入的 chunk 不含這次的程式；洩漏掃描（工作目錄與 `origin/main..fe/5-batch-1`）乾淨。FE-4 合併後在 Production 跑 FE01–FE13 的 E2E：40 passed。FE-5 合併後（main `8af0c1c`）在 Production 跑 FE01–FE15、測試頁面的焦點與網頁區「已開放」的 E2E：48 passed；main 的 CI 成功。

### FE-4（2026-12-04，`fe/4-batch-1`）

- 引擎階段 W14（Next.js App Router 的明說模型與串流回應）：`tests/webcode-next.test.ts`（21）測模型的純函式部分（由檔案樹產生路由、網址比對、use client、模組圖與送出的模組、建置錯誤、驗證）；`tests/webcode-runner.test.ts` 在 Chromium 跑 14 個模型案例（巢狀 layout 在 Link 導覽時保留狀態、Promise 的 params、notFound、generateStaticParams 與 dynamicParams、async Server Component、Server Component 用 hook 與傳函式的錯誤、loading 與 Suspense 的串流、建置報告、use client 推到葉子後送出的模組變少）與 5 個串流案例（逐段渲染、跨段的中文字解碼、AbortController 停止、中斷後重試），每個 React／Next 案例在測試裡跑三次；user-event 非同步（少了 await 會失敗）。
- 與文件核對：`params` 是 Promise（`page.md`）、`dynamicParams = false` 讓未列出的參數 404（`dynamicParams.md`）、沒有 Cache Components 時 `force-static` 讓 `cookies()` 回傳空值（`caching-without-cache-components.md`）。
- E2E：FE10–FE13 的練習在課程頁上照樣各做一遍；3D 相機的時序測試在另一個 Agent 同時跑全套測試時失敗 9 個，單獨以一個 worker 重跑全部通過（只剩 #36）。

FE-4 的結果（隔離副本，旗標關，基於 main `dcb54e7`）：TypeScript 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **176 檔、5344 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **562 passed／11 failed／301 skipped**（#36 的兩個，與負載下的 3D 相機時序測試九個，單獨重跑通過）；洩漏掃描（`src`、`docs`、`tests`、`e2e`、`.next/static` 與 `origin/main..fe/4-batch-1` 的歷史）clean。

### FE-3（2026-12-04，`fe/3-batch-1`）

- 引擎階段 W13（框架裡的測試執行器）：`tests/webcode-runner.test.ts` 的「a test runner in the frame (FE-3: W13)」在 Chromium 跑純函式測試、每個 matcher、React 元件依角色與名稱查詢、user-event、`findBy` 加模擬伺服器、`vi.fn`、測試之間的清理、載入失敗的測試檔、不會結束的測試、換上有錯模組的變體使 `pass: false` 成立；「dialogs, names and focus as a browser has them」驗證強制回應對話框的 Escape、無障礙名稱（與 Chromium 的無障礙樹比對 38 例）與對話框裡的 Tab；可取消的 fetch 與 `./cart.js` 的解析各有測試。
- 獨立驗證（不用作者的答案）：FE08 競態練習以自寫的 AbortController 解法與 ignore 旗標都通過，未修正與把 AbortError 當成失敗的寫法都不通過；W13 以自寫的 `sum` 頁面確認正確實作使 `pass: true` 成立、錯誤實作使其不成立且使 `pass: false` 成立。

FE-3 的結果（隔離副本，旗標關，基於 main `c8669c3`）：TypeScript 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **175 檔、5289 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **560 passed／5 failed／301 skipped**（#36 的兩個，與負載敏感的自動旋轉 D.3-5b 三個，單獨重跑 4/4 通過）；洩漏掃描（`src`、`docs`、`tests`、`e2e`、`.next/static` 與 `origin/main..fe/3-batch-1` 的歷史）clean。

### FE-2（2026-12-04，`fe/2-batch-1`）

- 引擎階段 W12（ES 模組、TSX 與 React）：`tests/webcode-runner.test.ts` 的「modules, TSX and React (FE-2: W12)」在 Chromium 跑兩個模組、找不到的模組、計數器、受控欄位、清單與 key、條件渲染、表單、Effect 加上模擬伺服器的 fetch 與 `wait`、虛擬時鐘上的 `setInterval`、TSX 的型別錯誤與匯入模組的探針，React 的案例各跑三次以上；`tests/webcode-typescript.test.ts` 測模組檢查器（選項、帶檔名的診斷、React 與 DOM 的宣告只給模組頁面、`script.ts` 頁面不變）與 Worker 的延遲載入；沒有模組的頁面所建的文件和 W12 之前逐位元相同。
- E2E：網頁課的練習迴圈現在也填入與重設模組頁面的可編輯模組；FE05 在 390px 手機上，React 的長型別名稱讓診斷面板撐寬頁面，已改成面板寬度的一欄而換行。
- 初始 JavaScript（Playwright 對照 W12 之前的 build）：沒有模組的頁面多 +1.8 KB（brotli +0.6 KB），沒有新的請求或 Worker；模組頁面另外下載模組支援 3.5 KB、React 96 KB 與 Worker 裡的宣告 268 KB（都是 brotli）。

FE-2 的結果（隔離副本，旗標關，基於 main `6228719`）：TypeScript 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **175 檔、5243 passed／9 skipped**；Production build 通過；E2E 網頁課 **122 passed**，全套其餘 **551 passed／2 failed（#36）／301 skipped**；洩漏掃描（`src`、`docs`、`tests`、`e2e`、`.next/static` 與 `origin/main..fe/2-batch-1` 的歷史）clean。

### FE-0＋FE-1（2026-12-04，`fe/0-capability`）

- 引擎階段 W11（TypeScript 頁面）：`tests/webcode-typescript.test.ts` 以安裝的編譯器測正確與錯誤的程式、型別與語法錯誤、strict、interface／聯集／判別聯集與 `never`／泛型、ES2020 標準函式庫（之後的 API 回報 TS2550），並直接載入真正的 Worker 模組與函式庫模組（Vite 與 Turbopack 都以 `?raw` 讀文字）測就緒與回答協定、授權文字與匯入邊界（頁面不靜態匯入檢查函式或用戶端）；`tests/webcode-runner.test.ts` 在 Chromium 的 Worker 裡跑同一個編譯器與檢查函式，答案和 Node 相同。
- E2E（`e2e/webcode-lessons.spec.ts`）：沒有 TypeScript 的頁面（`/`、`/curriculum`、WEB01）沒有 Worker、不下載編譯器；FE02 啟動一個同源 Worker，編譯器來自 `/_next/static/`，Worker 帶著 TypeScript 的授權與第三方聲明；診斷（含語法錯誤 TS1109）；封鎖編譯器的下載（範例顯示無法載入、練習以參考解答檢查也一項都不通過，恢復後再執行即正常）；Worker 被終止（回報已重新啟動，下一次由新的 Worker 回答）；`worker-src 'self'; script-src 'self' 'unsafe-inline'` 之下沒有違規；沒有任何第三方請求。
- 各頁初始 JavaScript 以 Playwright 實測和 main 的 build 比較：首頁等沒有 TypeScript 的頁面多 3.7 KB（gzip 1.7 KB，W11 的執行器與診斷面板，位在 main 本來就送到每一頁的 web-code 課程元件裡），編譯器、檢查函式、函式庫宣告與 Worker 為 0。

FE-0＋FE-1 的結果（隔離副本，旗標關，併入 main `7b068e4`）：TypeScript 通過；ESLint 0 個錯誤（12 個警告與 main 相同）；Vitest **175 檔、5195 passed／9 skipped**；Production build 通過；E2E 桌機＋手機 **549 passed／4 failed／301 skipped**（#36 的兩個，與負載敏感的 D.3-5b 兩個，單獨重跑通過）；洩漏掃描（`src`、`docs`、`tests`、`e2e`、`.next/static` 與 `origin/main..fe/0-capability` 的歷史）clean。

## Private Vitest Runner（2026-11-22，分支 `trials/private-test-runner`）

用法與選項：`docs/exam-system/34_T3J_PRIVATE_BANK_AND_CI_ACTIVATION.md` 第 2 節。**以下是本機隔離 checkout 的結果，不是 CI：公開 CI 沒有私有題庫，也不執行這個 Runner。**

- 指令：`LOGIC_ISLAND_PRIVATE_BANK=<絕對路徑> pnpm trials:test-private`。在暫存工作區以 `git archive` 展開公開 commit、放入題庫快照後執行私人模式 Vitest，結束後刪除工作區。
- 私人模式（題庫 `c3ee9fd`、公開 `trials/mvp` `8c36677`）：題庫測試 21 個檔案 297／297 通過；公開端 `tests/trials-public-bank.test.ts` 8 個測試，7 通過、1 略過。合計 22 個檔案、304 通過。與先前手動複製題庫的結果相同。
- 以 `main` 為基礎的 commit 會以代碼 3 停止：題庫的 `trials-ccarf-bank.test.ts` 需要 `src/lib/trials/structural`，目前只在 `trials/mvp`。這是題庫與 `main` 的版本差，不是 Runner 的錯誤，也沒有為此修改或略過測試。
- 情境驗收（真實題庫）：題庫路徑不存在（代碼 2）；版本不相容（代碼 3，未執行任何測試）；刻意失敗的測試（題庫的可丟棄副本加一個必定失敗的測試，代碼 1）；`SIGINT`、對 `pnpm` 整個程序群組的 `SIGINT`、`SIGTERM`（代碼 130／130／143）；同名工作區（第二個以代碼 2 拒絕，第一個不受影響）；Runner 被 `SIGKILL` 後 `--list`／`--reclaim`。每個情境結束後都沒有殘留的工作區或測試程序，沒有標記檔的同名前綴目錄原樣保留。
- 兩個 Runner 同時執行：工作區各自獨立、都跑完 22 個檔案。在 load average 約 9 的機器上，預設逾時下兩邊各有 1 個測試逾時（`trials-integrity-guard` 的 5 秒 CLI 測試）；加 `-- --testTimeout=60000` 後兩邊都是 304 通過。這是 CPU 競爭，不是資料互相干擾。
- 題庫保護：全部情境結束後題庫的 HEAD、內容雜湊、`git status` 與 `.git/index` 的修改時間都與開始前相同。
- 公開模式不受影響：Typecheck 0、ESLint 0、完整 Vitest **2,554 通過／9 略過／0 失敗**（92 個檔案，其中新增的 `tests/trials-private-runner.test.ts` 25 個測試使用虛構的 repository 與題庫，不需要私有題庫）。旗標建置成功，`trials:preflight --build` 通過；外洩掃描（追蹤檔案、新增檔案、`.next`）皆 clean。

## P9 S1 引擎通用化（2026-11-19，分支 `p9/s1-1` 至 `p9/s1-4`，未合併）

報告：`docs/planning/P9_S1_ENGINE_GENERALIZATION.md`；證據與工具：`docs/planning/evidence/p9-s1/`。**只有本機隔離建置的結果，不是 Preview，也不是真機。**

- 對象是疊起來的最上層 `p9/s1-3-island-registry`（`b1a9010`）；基線是 `main` `070f440`。Default 與 World-only 兩份隔離建置都成功。
- Typecheck 0、ESLint 0、Vitest **2,004 通過／9 略過／0 失敗**（81 個檔案；`main` 是 78 個檔案 1,976／9／0）。GitHub CI 的 `gates` 在 PR #19 至 #22 通過。
- 全套 E2E：World-only **493 通過／113 略過／0 失敗**，Default **429／177／0**。多出來的是 `e2e/island-interactions.spec.ts`（4 項 × 桌機與手機；區域世界的 2 項只在世界旗標的建置執行）。
- 與 `main` 逐頁比對：Default 16 頁 × 2 共 32 組，文字、連結、按鈕文字、像素全部相同；World-only 13 頁 × 2 共 26 組，24 組相同，不同的是刻意改變的 `/world/cs?island=foundations`（工坊「學習路線」→「課綱」，島嶼說明改用世界登錄的文字）。
- 80 堂已發布課程的連結在兩個建置都回 200；四個課綱錨點存在。
- 私有題庫洩漏掃描：追蹤檔案、`origin/main..HEAD`、兩份 `.next`，四處皆 clean。
- 新增的單元測試：`tests/island-interactions.test.ts`、`tests/island-layout.test.ts`、`tests/island-registry.test.ts`。`tests/world-data.test.ts` 的世界指紋全部沿用原值。
- 沒有做：Vercel Preview、真機、FPS、draw call 與三角形的重新量測（S1 沒有改變繪製內容）。

## P8 A1-L 後續：P1-37、P1-38、Next.js 16.4.5（2026-11-18，`main` `b56e7ec`）

報告：`docs/planning/P8_A1P_PREVIEW_PREPARATION.md`；A1-P 工具：`docs/planning/evidence/p8-a1p/`。**只有本機隔離建置的結果，不是 Preview，也不是真機；A1-P 尚未執行。**

- 對象是三個 PR（#13、#14、#15）合成的整合樹，tree `a364495`，與合併後的 `main` `b56e7ec` 相同。Default 與 World-only 兩份隔離建置，都不設 `LOGIC_ISLAND_WORLD_REVIEW`。
- Typecheck 0、ESLint 0、Vitest **1976 通過／9 略過／0 失敗**（78 個檔案）；兩種建置在 Next.js 16.4.5 上第一次就成功。
- 全套 E2E：World-only **485 通過／113 略過／0 失敗**，Default **425／173／0**。
- 審查參數：正式建置上 `/world?without=…` 與 `/world/<region>?stress=glb` 沒有作用（單元、E2E 與 `hooks.mjs` 量測）。審查功能的 E2E 只在 `LOGIC_ISLAND_WORLD_REVIEW=1` 的建置執行，那兩個測試在審查建置上另外跑過並通過。**CI 不設這個變數，所以 CI 不會執行審查功能的測試**；改動審查功能時要在本機以審查建置跑 `e2e/world-topology.spec.ts` 與 `e2e/regional-world.spec.ts`。
- V-01～V-10 的 42 個畫面與 A1-L 的資料逐項相同（draw call、三角形、標籤、觸控目標），樞紐入口顯示「12 個互動實驗」。
- 十個既有頁面：Default 對 World-only、Default 對 Production 20／20 相同；World-only 對 Production 19／20，手機 `/islands` 的 3D 截圖間歇不同（重跑三次兩次相同），文字與連結相同。
- 私有題庫洩漏掃描：兩份 `.next`、頁面回應與課程頁回應共 7 處皆 clean。
- A1-P 的 preflight（`preview-check.mjs`）在本機驗證過：正式建置 PASS、審查建置 FAIL、受保護且沒有憑證的 Preview FAIL（辨識出登入頁）。帶憑證通過 Vercel 保護的路徑**沒有驗證**。
- 沒有做：Vercel Preview（A1-P）、真機（A2）、FPS 量測。

## P8 Activation A1-L 本機預驗收（2026-11-18，`main` `961db2f`）

報告：`docs/planning/P8_A1L_LOCAL_PREACCEPTANCE.md`；證據與工具：`docs/planning/evidence/p8-a1l/`。**只有本機隔離建置的結果，不是 Preview，也不是真機。**

- 兩份隔離建置：Default（不設旗標）與 **World-only**（只設 `LOGIC_ISLAND_REGIONAL_WORLD=1`，`LOGIC_ISLAND_TRIALS` 不設）。這是第一次驗證預計發布的組合；之前的旗標建置與 CI 都是兩個旗標同開。
- World-only：Typecheck 0、build 成功；`/world` 與五個區域 200、`/trials` 404、沒有試煉入口與請求；全套 E2E **481 通過／109 略過／0 失敗**（執行環境只設世界旗標）。Default：全套 E2E **425／165／0**。
- V-01～V-10 在 42 個畫面（6 頁 × 七種寬度）取證，draw call 與三角形與 P8.5 的數字逐項相同。
- 十個既有頁面在 Default、World-only、Production 三方 20／20 相同；80 堂課程連結與 Linux Terminal（真實 Enter）三方正常。
- 私有題庫洩漏掃描：兩份 `.next`、兩份 HTTP 回應與課程頁回應皆 clean。
- `next build` 第一次會被 Next.js CLI 的安全升級提示以 exit 1 擋下，同一指令 5 分鐘內重跑才通過（KNOWN_ISSUES P1-39）；`tools/build.sh` 已處理。
- 文件分支提交前在隔離副本上：Typecheck 0、ESLint 0、Vitest 1963 通過／9 略過／0 失敗（76 個檔案）。
- 沒有做：Vercel Preview（A1-P）、真機（A2）、FPS 量測。

## P8.6 Hotfix PR #8 與 P8 整合（2026-11-16）

PR #8（導覽打包修正）以 Merge Commit 併入 `main`（`9718f89`）；合併前先把 R8 之後的 `main` 合進 hotfix 分支重驗（Vitest 1926／9／0、E2E 64／2／0、22 組頁面與 `main` 相同）。Production 實測有側欄的頁面腳本量由約 2.2 MB 降到 0.63–0.85 MB；Smoke 34 次載入 0 錯誤；下載的 316 份回應洩漏掃描 clean。P8 分支合入最新 `main`（`be7671c`，無衝突）後重跑全部驗收：Typecheck／ESLint exit 0；Vitest 1963 通過／9 略過／0 失敗；全套 E2E 旗標開啟 495 通過／95 略過／0 失敗、預設建置 425 通過／165 略過／0 失敗；洩漏掃描（追蹤檔案、分支歷史、兩種建置）皆 clean。Flag-off 證明：P8 預設建置的 `/world/**` 全為 404，`/`、`/islands`、`/islands/legacy`、`/islands/candidate` 桌機與手機逐像素 0 差異，其餘 30 組頁面與 `main` 相同。Vitest 要把 IntelliJ 內建 JDK 放進 PATH，否則 279 個 Java 範例測試會被略過而不是失敗（本階段第一次執行就漏了，數字不採計）。V3（圖釘／名牌隨視窗寬度切換）的偶發失敗已找到根因並修正：測試的 `reframed()` 等的條件在「視窗已改、場景還沒跟上」時也成立；6 個平行 worker 加壓下修正前 300 次失敗 10 次、修正後 600 次 0 失敗，產品沒有修改（`docs/planning/evidence/p8-6/v3-resize-race.md`）。重現偶發的 3D 測試失敗時，在命令列加 `--trace retain-on-failure --workers 4`～`6 --repeat-each N`（隔離設定預設 `trace: off`，P8.5 那次失敗因此沒有留下資料）。全部為 headless Chromium；**沒有真機**。完整紀錄：`docs/planning/P8_6_HOTFIX_AND_P8_INTEGRATION.md`；公開發布前的待辦：`docs/planning/P8_RELEASE_CHECKLIST.md`。

**PR #10 合併前的最後一輪（2026-11-16～17，P8 `fcaae2e`）。** PR #10 獲准在旗標關閉的條件下合併；八項合併前檢查通過（P8.6 §3.3）。合併前重跑全套驗收：Typecheck／ESLint exit 0；Vitest 1963 通過／9 略過／0 失敗；旗標與預設建置成功；全套 E2E 旗標開啟 495 通過／95 略過／0 失敗；預設建置第一次 424／165／1、第二次 425／165／0；洩漏掃描四項皆 clean；Flag-off 比對 `/world/**` 全 404、12 組整個視窗逐像素差異 0、30 組頁面相同。這一輪找到並修正一個產品的時序問題：Escape 離開一座島後，焦點偶爾落在清單項目而不是地圖名牌（只在旗標建置的 `/world/<region>`；6 個平行 worker 下修正前 120 次失敗 45 次，修正後 120 次 0 失敗，`docs/planning/evidence/p8-6/escape-focus-race.md`）。V3 在兩個建置各 120 次加壓 0 失敗。預設建置那 1 次失敗是 `islands-candidate.spec.ts:129`（手機，3D 點擊），P8 與 `main` 各 290 次加壓無法重現，記為 KNOWN_ISSUES P1-36。執行環境的事故：隔離副本所在的暫存目錄在午夜被清理，較舊的檔案（`node_modules` 頂層、隔離用 Playwright 設定、像素比對腳本）被刪，Flag-off 比對與加壓因此重跑；跨夜的驗收要先重建副本。全套 E2E 之後一律加 `--trace retain-on-failure`。全部為 headless Chromium；**沒有真機**。

**PR #10 合併後（2026-11-17）。** PR #10 以 Merge Commit 併入 `main`（`929d638`，tree 與驗收過的 P8 HEAD 相同）；`main` 的 `gates` success、Vercel Production success。旗標關閉：正式站 `/world` 與五個 `/world/<region>` 全部 404，沒有指向 `/world` 的連結，首頁仍是 CS 五島場景。正式站 Smoke：17 頁 × 2 裝置 34 次載入 200、0 錯誤；80 個課程連結全部 200；Linux Terminal Simulator 以 Enter 鍵執行 `pwd`／`ls`／`mkdir` 正常；與合併前的 `main` 建置比較 30 組頁面相同、12 組 3D 畫面逐像素差異 0；下載的 316＋80 份回應洩漏掃描 clean。紀錄：`docs/planning/P8_6_HOTFIX_AND_P8_INTEGRATION.md` §8。下一階段：`docs/planning/P8_REGIONAL_WORLD_ACTIVATION_PLAN.md`（未經另外批准，不得啟用正式 3D 世界或取代首頁）。

## P8.5 Visual Finalization & Performance Hotfix（2026-11-16）

全套 E2E（旗標開啟）第一次 0 失敗：489 通過／95 略過。`islands.spec.ts` 的 3D 點擊不穩定（P1-19）有兩個原因並都已修：舊版 `/islands` 相機聚焦後沒有要求重繪（`camera-controller.tsx`），以及 `clickNear` 的「等標籤停止移動」實際沒有等；逐幀量測見 `docs/planning/evidence/p8-5/islands-focus-timeline.md`。`e2e/world-topology.spec.ts` 新增「P8.5 visual decisions」（V1 無 WEB—SYS 橋、V3 圖釘／名牌切換、V4 樞紐橋對比）與 320／375／390 px 的標頭測試。導覽打包修正另以 `hotfix/nav-client-bundle` 送到 `main`（PR #8）。詳見 [P8_5_VISUAL_FINALIZATION_AND_PERFORMANCE_HOTFIX](../planning/P8_5_VISUAL_FINALIZATION_AND_PERFORMANCE_HOTFIX.md)。

## P8.4 Responsive World UX（2026-11-13，分支 `p8/multi-region-world`）

全套 E2E（旗標開啟）由 10 項失敗降到 1 項：481 通過／92 略過／1 失敗。`curriculum.spec.ts` 的三個測試改為由 registry 推導期望（課綱頁列出五個 Region、實驗島有工具實驗）；`db-activities-f1c.spec.ts:140` 抓到的是產品問題（側欄把整份課綱打包進每一頁），已修並有單元測試（`tests/site-nav.test.ts`）。剩下的 1 項是 `islands.spec.ts` 的 3D 點擊測試：單獨執行穩定，依全套順序跑桌機的 `candidate-integration` 到 `islands.spec.ts` 可以重現，原因未定。`e2e/world-topology.spec.ts` 新增 834／1024／1280／1440 px 的區域地圖名牌檢查、面板與圖釘的層級、320 px 標頭。分類、根因與量測見 [P8_4_RESPONSIVE_WORLD_UX_AND_VISUAL_REVIEW](../planning/P8_4_RESPONSIVE_WORLD_UX_AND_VISUAL_REVIEW.md) §2–§5。

## P8.3 World Topology & Navigation（2026-11-13，分支 `p8/multi-region-world`）

新增 `e2e/world-topology.spec.ts`（世界總覽的樞紐橋與關聯橋、六種寬度的標籤檢查、Region 選取與導航、320／375／390 px 的手機驗收），與 `e2e/regional-world.spec.ts` 共用 `e2e/world-helpers.ts`；兩者都只在 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的 build 執行。手機的區域地圖不再以總覽島寬為門檻：總覽看整體輪廓、圖釘與觸控目標，聚焦後 29 座島逐一檢查 ≥ 88 px。結果、量測與逐像素比對見 [P8_3_WORLD_TOPOLOGY_AND_NAVIGATION](../planning/P8_3_WORLD_TOPOLOGY_AND_NAVIGATION.md) §6、§8、§9；全套 E2E 的 10 項失敗仍是 8 項既有、2 項負載下不穩（單獨重跑通過）。

## P8.2 Multi-Region World（2026-11-12，分支 `p8/multi-region-world`）

`/world/<region>` 現在有五個區域（`cs`、`ai`、`design`、`web`、`sys`），仍只在 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的 build 存在；E2E 的兩種 build 執行方式與下方 M3.1 一節相同。`e2e/regional-world.spec.ts` 的區域與島嶼清單讀自 registry 與 `MAPPED_REGION_IDS`，新增區域或島嶼不需要改 spec。結果、效能數字、逐像素比對與 10 項 E2E 失敗的歸因（8 項既有、2 項負載下不穩）見 [P8_2_MULTI_REGION_WORLD_FOUNDATION](../planning/P8_2_MULTI_REGION_WORLD_FOUNDATION.md) §6–§7。

## 統一導覽系統與側欄（2026-11-12）

隔離副本執行。TypeScript、ESLint 通過；Vitest 全套 2167／2169 通過，失敗 2 項為 trials CLI 子行程 5 秒逾時（機器負載下，重跑全部通過，與本次變更無關）；新增 `tests/site-nav.test.ts` 7 項。Production build（預設與 `LOGIC_ISLAND_TRIALS=1`）通過。E2E：navigation／curriculum／home-databases／hex-world／islands-acceptance／db-activities／sql 共 165 passed、11 skipped；trials 旗標建置下 navigation 13／13、ccarf／ipas／history 通過。既有失敗（HEAD `git archive` 基準同樣失敗，非本次造成）：`player.spec.ts` 3 項（`.lab-panel` 不在視窗內、假時鐘下 selectOption 逾時）；`trials.spec.ts:42` 仍預期 iPAS／CCAR-F 無試卷（`f241639` 已開放，測試過時）。瀏覽器實測 1440／1024／390／375：無水平溢出、抽屜焦點與 Escape 正常、專注模式啟動。修正過程發現：根 layout 的 Header 若匯入與區域共用的 CSS module，會把區域 CSS 排到 `globals.css` 之前（測驗單選鈕被撐滿寬度），故 Header 改用獨立 `header-focus.module.css`。

## M3.1 Regional World Prototype（2026-11-03）

`/world` 只在 `LOGIC_ISLAND_REGIONAL_WORLD=1` 的 build 存在，所以 E2E 分兩種 build 執行：

- **Flag on**：
  - 以 `LOGIC_ISLAND_REGIONAL_WORLD=1 next build` 建置；
  - 跑 E2E 時也設同一個變數，`e2e/regional-world.spec.ts` 的 flag-on 測試才會執行。
- **Flag off**：預設 build，不設變數；只執行 flag-off 測試（所有 `/world` 路由都是 404，首頁沒有連結）。
- **效能**：flag-on build 上跑 `perf/regions.perf.ts`（`playwright.perf.config.ts`、`PERF_BASE_URL`、`PERF_ROUNDS`、`PERF_OUT`）。

結果（隔離副本，不含 Theme 修改）：

| 檢查 | 結果 |
|---|---|
| tsc／ESLint | exit 0／exit 0 |
| Vitest | **1580 passed**／0 failed／0 skipped |
| E2E 全套（flag on） | **417 passed／44 skipped／3 failed**；3 項是既有 P1-11 |
| E2E（flag off） | 111 passed／23 skipped／0 failed |
| 首頁逐像素前後比對 | 0 差異（桌機、手機，中午） |

`regional-world` 在修正後重跑：16 passed。效能 P0–P5、截圖與 M3.2 進入條件見 `logs/2026-11-03-m3-1-regional-world-prototype.md`。

## 資料庫應用島 3D 世界整合（2026-11-02，**Phase F.1e**，原稱 F.2）

在「HEAD `2378d7c`＋本次檔案」的乾淨副本（不含 Theme 工作階段未提交的修改）驗證：tsc／ESLint exit 0；Vitest **1562 passed**／0 failed／0 skipped；build 成功（97 頁）；E2E 全套 **401 passed／40 skipped／3 failed**（3 項為既有 P1-11；多 1 項 skipped 是新的 hover 測試在手機上跳過）。新的 `e2e/home-databases.spec.ts`（五座島、點擊／觸控／鍵盤／hover、面板內容與連結、既有進度、無 WebGL 清單、DB01–DB20）全部通過。首頁效能（SwiftShader，5 輪）：總覽 draw call 63 → 66、三角形桌機 44,360 → 49,113、手機 33,024 → 36,923；第一個畫面與飛行 fps 沒有明顯變化。截圖：四個時段 × 桌機／手機，五個名牌都在畫面內、不重疊、沒有 console 錯誤。詳見 `logs/2026-11-02-f2-database-island-world.md`。

## Phase F.1d 資料庫應用島完成（2026-11-02；`3401857`、`cef3604`、`49a3bfb`、`808da33`、`c2e2c65`、`14911aa`、`cf0e820` 與文件 commit）

每批提交前都跑 tsc、ESLint 與相關 Vitest；Batch 1、2 另跑 build＋資料庫 E2E。最終驗證在 **HEAD 的乾淨副本**（`git archive`，不含工作目錄裡其他工作階段未提交的 `globals.css`、`layout.tsx`、`curriculum.module.css`、`site-time.ts`）：

| 檢查 | 結果 |
|---|---|
| tsc／ESLint | exit 0／exit 0 |
| 規劃資料同步 | `node scripts/planning-data.mjs --check`：up to date |
| Vitest（全部，JDK 在 PATH，背景執行） | **1557 passed**／0 failed／0 skipped（41 個檔案，259 秒；新增 `curriculum-driver`（Python／JavaScript 驅動程式範例實際執行、Java 編譯）、`sql-sequence`、`ops`；`sql-engine`（參數、當機一致性、`auth`／`documents`）、`sql-plan`（參數組＋計畫）擴充） |
| Build | 成功，97 個靜態頁（F.1c 92；多 DB16–DB20） |
| E2E 全套（desktop＋mobile） | **388 passed／39 skipped／3 failed**：3 項皆為既有 P1-11（`player.spec.ts`）；39 項 skipped 與 F.1c 相同；新的 `db-activities-f1d` 16 項全部通過。最終全套因 3118 埠被另一個工作階段佔用而改用 3121，`sql.spec.ts` 寫死 3118 的來源檢查失敗 2 項，改用 `baseURL` 後 `sql.spec.ts` 重跑 8 項通過（全套 386＋2） |
| 受保護路徑（`git diff d4627e2..HEAD`） | 3D、`src/lib/islands`、`src/app/islands`、`public`、`courses.ts`、`lab.tsx`、`src/lib/engine.ts`、`progress.ts`、60 堂程式教材、DB01–DB13 與 DB15 內容、藍圖資料：0 行差異 |
| Registry | 320 堂；完整 80、規劃 240；15 座學科島；6 條路線；資料庫應用島 complete（20／20） |

Bundle（gzip，頁面自己載入的 JS；F.1c `d4627e2` 與 F.1d 用同一腳本、各自的 production build 量測）：

| 頁面 | F.1c | F.1d |
|---|---:|---:|
| 程式課程（F01、A20） | 212,330 B | 212,581 B（+251 B） |
| SQL 課程（DB01、DB12、DB13、DB17、DB18） | 224,828 B | 228,043 B（+3.2 KB） |
| DB08 | 217,730 B | 218,035 B |
| DB10 | 229,253 B | 232,524 B |
| DB11 | 228,142 B | 231,409 B |
| DB14、DB15 | 232,581 B | 235,853 B |
| DB16 | — | 241,537 B |
| DB19 | — | 232,730 B |
| DB20 | — | 237,978 B |

任何頁面在執行查詢前都不下載 WASM；程式課程不載入資料集與資料庫活動（E2E 檢查，F.1d 加入往返序列、架構模擬、參數綁定的標記）。

## Phase F.1c 資料庫應用島擴充（2026-11-02；`ed4b211`、`581a88c`、`7a93078`、`300f824`、`df0e544` 與文件 commit）

每批提交前都跑 tsc、ESLint 與相關 Vitest；執行器修正、活動基礎、DB11–DB12 各自在只含該 commit 內容的副本或建置上驗證。最終驗證（隔離副本＝HEAD 的程式碼）：

| 檢查 | 結果 |
|---|---|
| tsc／ESLint | exit 0／exit 0 |
| 規劃資料同步 | `node scripts/planning-data.mjs --check`：up to date |
| Vitest（全部，JDK 在 PATH，**背景執行、不加 `< /dev/null`**） | **1501 passed**／0 failed／0 skipped（38 個檔案，246 秒；新增 `run-program`、`bplus`、`sql-plan`、`txn` 測試，`curriculum-db`／`curriculum-sql` 涵蓋 DB11–DB15） |
| Build | 成功，92 個靜態頁（F.1b 87；多 DB11–DB15） |
| E2E 全套（desktop＋mobile，單次） | **372 passed／39 skipped／3 failed**：3 項皆為既有 P1-11（`player.spec.ts`，與 F.1a／F.1b 相同）；39 項 skipped 與 F.1b 相同；**沒有新的失敗**。新的 `db-activities-f1c`（查詢計畫、B+ 樹、依計畫檢查的練習、交易時間軸、交錯排程、交易練習、程式課程不載入資料庫活動與資料集）全部通過 |
| 受保護路徑（`git diff 9e6009e..HEAD`） | 3D、`src/lib/islands`、`public`、`src/app/islands`、`courses.ts`、`lab.tsx`、`engine.ts`、`progress.ts`、60 堂程式教材、DB01–DB10 內容、藍圖資料：0 行差異 |
| Registry | 320 堂；完整 75、規劃 245；15 座學科島；6 條路線；資料庫應用島 available（DB01–DB15 開放、DB16–DB20 規劃中） |

**程式碼測試不再需要 `< /dev/null`**：F.1b 記錄的原因是錯的。根因是測資經由管線傳給子行程，並行時偶爾送不到「輸入結束」，同步呼叫又沒有逾時。現在測資以檔案作為 stdin，每次執行都有逾時並終止子行程（`tests/support/run-program.ts`），壓力測試 4,000 次 0 次卡住（詳見 log）。

Bundle（gzip，頁面自己載入的 JS；F.1b `9e6009e` 與 F.1c 用同一方法量）：

| 頁面 | F.1b | F.1c |
|---|---:|---:|
| 程式課程（F01、A20） | 212,203 B | 212,330 B（+127 B） |
| SQL 課程（DB01、DB12、DB13） | 222,461 B | 224,828 B（+2.4 KB） |
| DB08 | 217,515 B | 217,730 B |
| DB10 | 226,802 B | 229,253 B |
| DB11 | — | 228,142 B |
| DB14、DB15 | — | 232,581 B |

量測時發現 `sales` 資料集在模組載入時呼叫產生函式，使整個資料集被打包進每一課（程式課程 +4.3 KB），已修正並以 E2E 防止再發生（`df0e544`）。任何頁面在執行查詢前都不下載 WASM。

## Phase F.1b 資料庫應用島擴充（2026-11-02；`74724b6`、`59c5e8a`、`3792e86`、`b681ca2`、`21af909`、`6b0a3ec` 與文件 commit）

每批提交前都跑 tsc、ESLint 與相關 Vitest；Batch 1、3、能力宣告與 Batch 2 另跑 build＋相關 E2E。最終驗證（隔離副本＝HEAD `6b0a3ec` 的程式碼）：

| 檢查 | 結果 |
|---|---|
| tsc／ESLint | exit 0／exit 0 |
| 規劃資料同步 | `node scripts/planning-data.mjs --check`：up to date |
| Vitest（全部，JDK 在 PATH，**`vitest run < /dev/null`**） | **1450 passed**／0 failed／0 skipped（34 個檔案；新增 `er`、`normalization`、`curriculum-db`、`world-navigation` 測試，`curriculum-sql` 涵蓋 DB06–DB10 的 SQL） |
| Build | 成功，87 個靜態頁（F.1a 82；多 DB06–DB10） |
| E2E：`db-activities`＋`sql`（desktop＋mobile） | 20 passed／0 skipped |
| E2E 全套（desktop＋mobile，單次） | **358 passed／39 skipped／3 failed**：3 項皆為既有 P1-11（`player.spec.ts` 的 bfs 教材語言切換、播放中更換輸入，與 F.1a 相同）；39 項 skipped 與 F.1a 相同；**沒有新的失敗** |
| 受保護路徑（`git diff a75e202..HEAD`） | 3D、`src/lib/islands`、`public`、`src/app/islands`、`courses.ts`、`lab.tsx`、`engine.ts`、`progress.ts`、60 堂程式教材、藍圖資料：0 行差異 |
| Registry | 320 堂；完整 70、規劃 250；15 座學科島；6 條路線；資料庫應用島 available（DB01–DB10 開放） |

注意：Vitest 要以 `< /dev/null` 執行。`curriculum-code.test.ts` 對沒有測資的範例不傳 `input`，子行程會繼承標準輸入；標準輸入沒有關閉時（例如背景執行），一個讀標準輸入的 JavaScript 範例會一直等待（KNOWN_ISSUES P2）。有測資的範例以 `input` 傳入，不受影響。

Bundle（gzip，頁面自己載入的 JS；以瀏覽器實際載入的檔案計算，F.1a `a75e202` 與 F.1b 用同一方法量）：

| 頁面 | F.1a | F.1b |
|---|---:|---:|
| 程式課程（F01、A20） | 212,051 B | 212,203 B（+152 B；不含 SQL／ER／正規化程式） |
| SQL 課程（DB01、DB05–DB07、DB09） | 220,077 B | 222,461 B（+2.4 KB） |
| DB08（只有 ER 建構） | — | 217,515 B |
| DB10（SQL＋正規化工作台） | — | 226,802 B |

（F.1a 的表以另一種方式計算，數字不能直接和這張表相比。）任何頁面在第一次執行查詢前都不下載 WASM。

## Phase F.1a 資料庫應用島 MVP（2026-11-02；`ce8014c`（SQL runtime）、`57309b0`（DB01–DB02）、`375c664`（DB03–DB05）與 Batch 4（延遲載入、文件））

| 檢查 | 結果 |
|---|---|
| tsc／ESLint | exit 0／exit 0 |
| 規劃資料同步 | `node scripts/planning-data.mjs --check`：up to date |
| Vitest（全部，JDK 在 PATH） | **1409 passed**／0 skipped（30 個檔案；含 SQL 引擎測試、`curriculum-sql` 每堂的範例／預設查詢／練習、四語程式、六個 Lab） |
| Build | 成功，82 個靜態頁（F.1a 前 77；多 DB01–DB05） |
| E2E 全套（desktop＋mobile，單次） | **346 passed／39 skipped／3 failed**：3 項皆為既有 P1-11（`player.spec.ts`）；新的 `e2e/sql.spec.ts`（SQL 範例、練習場、錯誤、空結果、重設、重複執行、Ctrl＋Enter、練習判定、目錄與規劃中的下一堂、WASM 只來自本站）全部通過 |
| Batch 2 中途 E2E（課綱、導覽、SQL） | 102 passed 後修正 4 項（標題多一個空白、兩處 A20 的舊期望），重跑通過 |
| 受保護路徑 | 3D 場景、GLB、相機、橋、`src/lib/islands`、`public`、`perf`、`engine.ts`（互動實驗）、`courses.ts`、`lab.tsx`、`progress.ts`、60 堂內容檔：0 行差異 |
| 進度 | key `logic-island.progress`、版本 1 不變；既有紀錄讀回相同（world 測試）；DB 課的完成規則與其他課相同 |

Bundle（gzip，`/curriculum/[slug]` 是所有課程共用的路由）：

| 頁面 | F.1a 前（`1a97a38`） | F.1a 後 |
|---|---:|---:|
| 程式課程（F01）首次載入的 JS | 221,175 B | 222,851 B（+1.7 KB） |
| SQL 課程（DB01、DB05） | — | 230,722 B（多一個 7.9 KB 的 SQL 介面 chunk，只有 SQL 課程載入） |
| 第一次執行 SQL 時 | — | Worker 14.1 KB＋WASM 321.8 KB（原始 658 KB），之後由瀏覽器快取 |

Batch 2 時 SQL 介面直接放在每個課程頁（F01 多 7.1 KB），Batch 4 改用 client 端的 `next/dynamic`（`sql-lazy.tsx`；Next 文件說明 Server Component 動態載入 Client Component 不會切割程式碼），程式課程不再下載它。客戶端 chunk 不含規劃中的課程資料（以 DB06 的 slug 搜尋，0 個檔案）。

新增測試：`tests/sql-engine.test.ts`（資料集、執行、錯誤提示、限制、結果比對、練習判定）、`tests/curriculum-sql.test.ts`（每堂 SQL 課的範例結果、預設查詢、參考解答／替代寫法通過、常見錯誤不通過、隱藏資料不同）、`e2e/sql.spec.ts`。

## Phase F.0 多群島資料架構（2026-11-02；`1497718`、`5a33802`、`52b4d12`、`a7654d3`，另有文件 commit）

每批提交前都跑 tsc、ESLint 與相關 Vitest（world 測試與課綱測試）。最終驗證：

| 檢查（隔離副本，HEAD `a7654d3`） | 結果 |
|---|---|
| tsc／ESLint | exit 0／exit 0 |
| 規劃資料同步 | `node scripts/planning-data.mjs --check`：up to date |
| Vitest（全部，JDK 在 PATH） | **1379 passed**／0 skipped（28 個檔案；新增 6 個 world 測試檔 50 項，原 1343 項全部通過、四語程式全部執行） |
| Build | 成功，77 個靜態頁（與 F.0 前相同：沒有為規劃課程產生頁面） |
| 瀏覽器 bundle | `.next/static` 中含規劃 slug（`programming-paradigms`）的檔案：0 |
| E2E（`curriculum.spec.ts`、`navigation.spec.ts`，desktop＋mobile） | **98 passed／2 skipped／0 failed** |
| 受保護路徑（自 `7f6cb9f`） | 3D、Lab、引擎、進度、60 堂內容、`src/app`、`next.config.ts`、`docs/planning`：0 行差異 |

E2E 只跑課綱與導覽：F.0 只改資料層（`schema.ts` 的型別與 ID 解析、`registry.ts` 的三座島來源），兩者只被課綱頁使用；首頁、3D、Lab 的檔案沒有變更，所以沒有重跑 E2E 全套（上一輪 `b52b8e9` 全套結果：只有既有 P1-11 的 3 項失敗）。

新增測試：`tests/world.test.ts`（區域、島嶼、320 個 ID 的完整前綴解析）、`world-planning.test.ts`（產生檔與規劃 JSON 同步）、`world-catalog.test.ts`（320 堂、60／260、無循環、規劃課程沒有頁面、進度格式）、`world-paths.test.ts`（6 條路線、路線 F 無 ML／DL、活動 registry）、`world-config.test.ts`（入口、橋、解鎖規則、讀取 helper）。

## Phase E.5 工作目錄整併（2026-11-02；`a6bacfe`、`3632a75`、`b525608`、`b52b8e9`，另有文件 commit）

每個 commit 提交前把暫存區的樹匯出到隔離目錄，跑 tsc、ESLint 與相關 Vitest（全部通過，見 `logs/2026-11-02-e5-consolidation.md`）。HEAD `b52b8e9` 的最終整合驗證（隔離副本，Shiki 只安裝在那裡）：

| 檢查 | 結果 |
|---|---|
| tsc／ESLint | exit 0／exit 0 |
| Vitest（全部，JDK 在 PATH） | **1343 passed**／0 skipped（23 個檔案） |
| Build | 成功（77 個靜態頁） |
| E2E 全套（單次） | **338 passed／39 skipped／3 failed**：3 項皆為既有 P1-11（`player.spec.ts`：bfs 教材、語言切換（desktop）；播放中更換輸入（desktop、mobile））；沒有新的失敗 |

Vitest 由 1054 增加到 1343：JavaScript 執行測試（六個 Lab 與 60 堂課）與語法高亮測試（`tests/highlight.test.ts`：每一行的片段拼回原文）。工作目錄尚未 `pnpm install` Shiki，在工作目錄直接 build 前需先安裝。

## Phase E.4 演算法島 20／20、課綱 60／60（2026-10-31～11-01；batch A `2ad9116`、B `4a7ca2d`、C `1bf8abe`、D `f2cf961`，另有收尾 commit）

| 檢查 | 結果 |
|---|---|
| 每批 | 內容驗證、三語程式碼、演算法正確性（`tests/simulate-algorithms.test.ts`：參考實作、小輸入窮舉、固定種子亂數）、課綱 Vitest、相關 E2E、ESLint、tsc 都通過，並逐題人工核對測驗答案（135 題） |
| Vitest（全部，JDK 在 PATH） | `f2cf961` 與收尾後都是 1054 passed／0 skipped |
| E2E 全套（`f2cf961`，單次，負載約 4～7） | **325 passed／38 skipped／3 failed**：3 項皆為既有 P1-11；P1-32 通過；沒有新的失敗 |
| 受保護路徑 | GLB、島嶼、3D 元件、互動實驗引擎、`courses.ts`、perf、public 自 `a082e58` 起 0 行差異 |

收尾驗證（優先佇列依 dist 顯示、手機標籤換行、A15／A16 說明修正後）：Vitest（全部，JDK 在 PATH）**1054 passed／0 skipped**（21 個檔案）；TypeScript、ESLint exit 0；Build 成功（84 個靜態頁）；E2E `curriculum` **85 passed／1 skipped**（剪貼簿只在桌機）／0 failed。未重跑 E2E 全套（`f2cf961` 已完成，收尾只改視覺化顯示與文字）

## Phase E.3 資料結構島 20／20（2026-10-31，四個本地 commit：batch A `fa6a71b`、B `d09f593`、C `ffcf88b`、D `2f7ee0c`，另有文件 commit）

狀態：完整教材 40／60（F01～F20、D01～D20），演算法島 20 堂規劃中；Phase D 程式未修改（GLB、島嶼、3D 元件、perf、`courses.ts`、`engine.ts`、public 自 `eba24b3` 起 0 行差異）。

| 檢查 | 結果 |
|---|---|
| 每批（A／B／C／D） | 內容驗證、三語程式碼（Vitest，JDK 在 PATH）、課綱 Vitest、相關 E2E、ESLint、TypeScript 都通過：A 357、B 420、C 493 項 Vitest（課綱相關檔案）皆 0 skipped；E2E 課綱 51／55／61（C 時尚未有 D 島測試的 6 項另跑） |
| ESLint／TypeScript | 都是 exit 0 |
| Vitest（全部，JDK 在 PATH） | **765 passed／0 skipped**（20 個檔案）：課綱規則與驗證器（含資料結構面板的一致性檢查）、`tests/simulate.test.ts` 9 項模擬器不變量、進度，以及 F01～F20、D01～D20 全部範例、練習與起始程式碼在 **C++17、Python 3、Java 17（`javac --release 17`）執行通過** |
| Next Build | 成功；84 個靜態頁（`/curriculum/[slug]` 60 頁） |
| E2E `curriculum`（桌機＋手機） | **65 passed／1 skipped**（剪貼簿只在桌機）：E.3 新增 10 項——堆疊（步驟、方向鍵、輸入範圍、underflow）、鏈結串列、動態陣列擴容與上限、資料結構比較、佇列與雙端佇列、雜湊碰撞與重複、樹走訪與 BST、堆積、圖與並查集、D 島進度（不改動 F 島進度）、資料結構島 20／20 完成與目錄 40 堂；40 堂完整教材手機與桌機都沒有水平溢出 |
| E2E 全套（單次，負載約 3） | **305 passed／38 skipped／3 failed**：3 項皆為既有 P1-11（player）；P1-32 這次通過 |

- E.3 先後修正兩個在驗收中發現的 UI 問題：程式輸出中沒有空白的長行會撐寬手機版面（改為在輸出框內捲動）；步驟說明與比較表的反引號以 inline code 顯示。
- 見 `logs/2026-10-31-e3-structures.md`。

## Phase E.2 基礎程式島 20／20（2026-10-31，三個本地 commit：batch A `d71cb6a`、batch B `618ddd9`、batch C「lessons F16-F20 and the foundations island complete (Phase E.2 batch C)」）

狀態：基礎程式島 F01～F20 完整，資料結構島與演算法島 40 堂仍為規劃中；Phase D 程式未修改。完整教材的驗證標準提高（motivation、≥ 3 範例、≥ 4 測驗）。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest（JDK 在 PATH） | **479 passed／0 skipped**：課綱規則、驗證器、進度，以及 F01～F20 共 63 個範例、20 題練習（140 組測資＋範例）、3 份起始程式碼在 **C++17、Python 3、Java 17 全部執行通過** |
| Next Build | 成功 |
| E2E `curriculum` | 43 passed／1 skipped／0 failed：各視覺化（迴圈、陣列、二維、函式呼叫、遞迴、複雜度、挑戰分段、短路）、F13 進度、島嶼 20／20 完成、20 堂手機不溢出 |
| E2E 全套（單次） | 282 passed／38 skipped／4 failed：3 項 P1-11；1 項候選頁 Auto Orbit 測試 30 秒逾時——同一測試在 E.2 之前的 `5c43f98` 建置、相同負載下也 6／6 失敗，E.2 未修改任何 3D 或候選頁程式，屬負載相依的既有問題 |

- Java 執行方式：`PATH="/Applications/IntelliJ IDEA.app/Contents/jbr/Contents/Home/bin:$PATH"`（本機既有的 IntelliJ IDEA 附帶 OpenJDK 25），`javac --release 17`。沒有 JDK 的環境 Java 測試會略過，不得視為通過。
- 見 `logs/2026-10-31-e2-foundations.md`。

## dusk-contrast E2E flake 修正（2026-10-31，獨立 commit「wait for every caption transition in the dusk contrast test (E2E fix)」）

只修改 `e2e/hex-environment.spec.ts` 的等待條件；產品程式、顏色、相機、GLB、光照、renderer 與教材都未修改。

- **根因（有證據）**：以檢測版測試（只在隔離副本）重複 30 次、記錄讀取當下的狀態，60 次讀取中 1 次讀到舊顏色：`data-environment` 已是 dusk、標題底板與 `span` 已是傍晚顏色，但 `strong` 仍是 `rgb(29, 43, 66)`（前一個情境的深色文字），標題本身 `getAnimations()` 為空、子樹 `getAnimations({ subtree: true })` 仍有一個 `color` 轉場（currentTime 0）；300 ms 後 `strong` 變為 `rgb(242, 245, 255)`。用舊文字色算出的對比正好是 1.33:1，與失敗值相同。轉場來自 reduced motion 下 `globals.css` 對所有元素的 `transition-duration: .01ms`（`transition-property` 預設 all），`strong` 繼承顏色並各自轉場。
- **修正**：等待 `caption.getAnimations({ subtree: true }).length === 0`（標題與其中所有文字的轉場都結束）再讀顏色。`getAnimations` 會先套用待處理的樣式變更，所以不會在轉場建立前就判定完成。沒有固定等待，對比門檻 4.5:1 與每個斷言不變。

| 檢查 | 修正前 | 修正後 |
|---|---|---|
| 該測試，桌機連續 20 次（負載約 5～7） | 17 passed／**3 failed**（皆 1.33:1） | **20／20 passed** |
| 該測試，桌機＋手機各 20 次 | — | **40／40 passed** |
| `hex-environment`＋`hex-camera`＋`hex-scale` 全部 | — | 79 passed／9 skipped／0 failed |
| ESLint／TypeScript | — | 都是 exit 0 |

## Phase E.1 課綱架構與學習引擎（2026-10-31，獨立 commit「60-lesson curriculum, lesson pages and progress (Phase E.1)」）

狀態：60 堂課綱（三島各 20）與驗證、`/curriculum` 目錄與 60 個課程頁、F01～F05 完整教材、視覺化 registry、localStorage 進度。Phase D 程式（`src/lib/islands`、`src/components/islands`、`perf/`）、`src/content/courses.ts` 與引擎未修改。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 263 passed／30 skipped。`curriculum`：60 堂、三島各 20、ID／slug 唯一、先修在前（無循環）、三語一致、狀態與內容一致、驗證器能抓出各類錯誤；`progress`：狀態、完成條件、遷移與不覆寫 |
| 三語程式碼（`curriculum-code`） | 17 個範例、5 題練習（40 組測資＋範例）、2 份起始程式碼：**C++17、Python 3 全部執行通過；Java Not Executed**（本機沒有 JDK，24 項略過） |
| Next Build | 成功；`/curriculum/[slug]` 60 頁 SSG |
| E2E `curriculum` | 19 passed／1 skipped（剪貼簿只在桌機）：目錄、三語切換與複製、變數追蹤、條件分支、測驗與解析、進度保存與遷移、規劃中課程、上一堂／下一堂、無障礙名稱、手機不溢出、`/learn` 不變 |
| E2E 全套（單次，高負載） | 255 passed／38 skipped／7 failed：3 項 P1-11；3 項候選頁逾時（重跑通過）；1 項 `hex-environment` 對比測試間歇失敗（E.1 與 `250b99f` 各重複 5 次都失敗 1 次，既有時序問題） |

- 手機與桌機的版面另以截圖檢查（scratch）：測驗選項原本被全站 `input` 樣式撐滿整列，已在課程樣式中修正。
- 見 `logs/2026-10-31-e1-curriculum.md`、`docs/curriculum/`。

## D.3-4B 真機驗收準備（2026-10-31，獨立 commit「real-device acceptance kit for the candidate world map (Phase D.3-4B preparation)」）

狀態：**D.3-4B Preparation Complete — Real Device Not Measured**。量測 proxy（`perf/device/`）擴充為候選頁的真機驗收工具；應用程式未修改（`src/` 0 行差異）。以下全是工具與既有功能的自動化預檢，**不是真機結果**；工具在 Chromium 模擬上的數字一律標「不可靠」。操作指南：[DEVICE_ACCEPTANCE](DEVICE_ACCEPTANCE.md)。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0；量測工具另以 `tsc --checkJs --strict` 檢查 `perf/device/*.mjs`，exit 0 |
| Vitest | 194 passed／6 skipped（`device-report` 14 項） |
| Next Build | 成功 |
| E2E 全套（單次） | 240 passed／37 skipped／3 failed：只有既有 P1-11（`player.spec.ts`）。`device-tool` 全部通過；候選頁、`/islands`、legacy 測試照常 |
| 工具自測數字（模擬，不可靠） | 候選頁 draw 43／26／0、三角形 28,569、program 17、時間切換每次 1 幀 0 個新 program；舊版 146／82／112、12,086、5，時間切換與自動旋轉 Not Available |

- 真機狀態用語：Preparation Complete（本輪）／Real Device Not Measured（目前）／Real Device Passed、Real Device Failed（只有審核者依真機報告標示）。
- 執行自己的工具伺服器做測試時用 `--host 127.0.0.1`；預設 `0.0.0.0` 會讓同一區網看得到控制頁（指南 §1.4）。

## D.3-7a 候選頁手機 UI 修飾（2026-10-31，獨立 commit「mobile button row below the candidate world map (Phase D.3-7a)」）

狀態：Level 2，只在 `/islands/candidate`。手機（≤ 780 px）提示與按鈕移到地圖下方一列（44 px 觸控目標）；「跳至主要內容」出現在地圖上查明為截圖 artifact，產品 CSS 不變。候選頁 3D 與 `250b99f` 0 像素差（桌機 1440／1280、手機 360／390／430；全景、聚焦、傍晚），桌機整個候選頁 0 像素差；實驗室頁、`/islands`、`/islands/legacy`、19 格、A2 預覽 0 像素差且控制相同。真機 D.3-4B 仍 Not Measured；iOS Safari／螢幕閱讀器 Not Verified。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 190 passed／6 skipped |
| Next Build | 成功 |
| E2E 全套（單次） | 239 passed／37 skipped／4 failed：3 項既有 P1-11（`player.spec.ts`）；1 項手機像素比對因新按鈕列在 canvas 下方而受截圖邊緣影響，修正 `mapShot`（只擷取 canvas 自己的整數像素）後整個 `candidate-integration` 30 passed／0 failed，重複 3 次 12/12。`hex-camera` 28 passed（實驗室頁觸控測試的等待修正仍有效） |
| 候選頁 UI 差異 | 手機：提示改為地圖下方一行、三個控制平分一列 44 px、地圖下方多一條分隔線，頁高 +93 px；桌機無差異；沒有新增或移除控制 |
| 效能 | 不改 3D 渲染，canvas 尺寸不變；draw、陰影 pass、閒置由 D.3-6d 的 E2E 確認不變 |

- `e2e/candidate-integration.spec.ts` 新增 D.3-7a 測試：跳至主要內容（360／390／430／1280：平時在畫面外、Tab 完整可見有外框、Enter 到 `#main` 後離開、捲動與點地圖後仍在畫面外）；手機按鈕列（在地圖下方、44 px、高度與圓角一致、不截字、不被遮住、提示對比 ≥ 4.5:1，全景／黃昏／傍晚／聚焦／深色模式，鍵盤順序）；桌機按鈕仍在地圖上。
- **截圖規則**：比 viewport 高的截圖（`fullPage`，或比 viewport 高的元素）在頁面已捲動時，會把畫面外的 fixed「跳至主要內容」畫在約 scrollY − 80 的位置（Chromium 擷取方式造成，實際畫面不會出現）。這類截圖用 `screenshot({ style: '.skip-link{visibility:hidden!important}' })` 或先捲回頂端；不要為此改全站 CSS。canvas 的元素截圖會多帶下方一列，3D 像素比對只比 canvas 自己的整數像素。見 `logs/2026-10-31-d3-7a-candidate-mobile-ui.md`。

## D.3-5c／D.3-6d 候選頁整合（2026-10-31，獨立 commit「free camera, auto orbit and times of day on the candidate world map (Phase D.3-5c/D.3-6d)」）

狀態：Level 3。`/islands/candidate` 取用實驗室頁的自由相機、Auto Orbit 與四種時間情境（production preset 加兩個旗標，同一套元件）；單欄版面地圖標題移到地圖上方。候選頁中午 3D 畫面與 `0cfb146` 0 像素差（桌機、手機，全景、聚焦）；實驗室頁中午／清晨、`/islands`、`/islands/legacy`、19 格、A2 預覽 0 像素差且按鈕連結相同。真機 D.3-4B 仍 Not Measured；iOS Safari／螢幕閱讀器 Not Verified。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 190 passed／6 skipped |
| Next Build | 成功；`/islands` 系列靜態頁、`/islands/hex/scale/{19,37}` SSG |
| E2E 全套（最終一次） | 231 passed／29 skipped／4 failed：3 項既有 P1-11（`player.spec.ts`）；1 項 `hex-camera` 觸控測試為既有不穩定（`0cfb146` 6 次失敗 3 次，捲動慣性），已改為先等捲動停止後連續 8 次通過、整個 `hex-camera` 28 passed。見 `logs/2026-10-31-d3-5c-d3-6d-candidate.md` §4.3 |
| 候選頁 UI 差異 | 新增時間選單與自動旋轉、提示文字、單欄時標題在地圖上方；沒有移除控制 |
| 效能（有界） | draw 43／三角形 28,569／陰影 draw 38／program 17 與基準相同；閒置 0；時間切換 1 幀 1 次陰影 pass、20～36 ms；鏡頭飛行 FPS 三對平均 43.7 對 43.5（雜訊）；Auto Orbit 42.6（桌機）／56.5（手機） |

- `e2e/candidate-integration.spec.ts`（新增，桌機＋手機）：自由相機、觸控、鏡頭飛行與返回全景、Auto Orbit 停止條件、Reduced Motion、時間切換（相機不動、中午逐像素恢復、不編譯 shader、draw 與陰影 pass、閒置 0）、對比、手機 360／390／430 px 版面與旋轉縮放聚焦後的標題、桌機名牌疊在標題上、WebGL fallback 不留 3D 控制。
- 既有測試只更新期待值（候選頁從固定相機／無時間選單改為與實驗室頁相同；標題定位改為可見的那一份），沒有刪除或 skip。

## D.3-6c 傍晚暖光與 Lab 收尾（2026-10-31，獨立 commit「dusk lamp glow and phone caption on the lab world map (Phase D.3-6c)」）

狀態：**只在 37 格實驗室頁**；Fast Iteration Mode Level 2。黃昏、傍晚的燈塔燈室／窗戶與路燈燈籠加強暖光（自有材質的強度與顏色倍率），手機黃昏／傍晚標題不再蓋住燈塔。中午、清晨與 `90a0196` 0 像素差；候選頁、`/islands`、`/islands/legacy`、19 格、A2 預覽 0 像素差且按鈕連結相同。真機 D.3-4B 仍 Not Measured；iOS Safari／螢幕閱讀器 Not Verified。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 189 passed／6 skipped |
| Next Build | 成功；`/islands` 系列靜態頁、`/islands/hex/scale/{19,37}` SSG 不變 |
| E2E `hex-environment`＋`hex-camera`＋`hex-scale`＋`hex-world`＋`islands-candidate`＋`islands-acceptance`＋`islands`（單次） | 177 passed／21 skipped／0 failed |
| 視覺 A/B（與 `90a0196`） | 中午、清晨 0；黃昏／傍晚桌機 149～468 像素（燈與窗），手機另含標題改變；其他路由 0 |
| 材質隔離與反覆切換 | 四情境 × 3 輪：只有兩個發光材質改變、原值 × 倍率、材質數不變、回到中午恢復原值、`linkProgram` 不增加 |
| 效能 smoke（一輪） | program 17 → 17、每幀 draw 43、切換到第一幀 22～38 ms、環繞 FPS 各情境相同；陰影 pass 與閒置由 E2E 驗證。見 `logs/2026-10-31-d3-6c-dusk-glow.md` §6 |

- `e2e/hex-environment.spec.ts` 新增 2 項（桌機＋手機）：暖光材質隔離與反覆切換、手機 360／390 px 標題不蓋燈塔（同一項在 `90a0196` 會失敗）。

## D.3-6b 四種時間情境（2026-10-31，獨立 commit「four times of day on the lab world map (Phase D.3-6b)」）

狀態：**只在 37 格實驗室頁**（清晨／中午／黃昏／傍晚與原生選單）；Fast Iteration Mode Level 2，共用的 `HexEnvironment` 另做關鍵路由逐像素 A/B。中午與 `63f972e` 在 6 條路由、桌機＋手機 22 個狀態 0 像素差；候選頁、`/islands`、`/islands/legacy` 的畫面與按鈕、連結相同。真機 D.3-4B 仍 Not Measured；iOS Safari／螢幕閱讀器 Not Verified。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 188 passed／6 skipped（`tests/environments.test.ts` 新增 5 項） |
| Next Build | 成功；`/islands` 系列靜態頁、`/islands/hex/scale/{19,37}` SSG 不變 |
| E2E `hex-environment`＋`hex-camera`＋`hex-scale`＋`hex-world`＋`islands-candidate`＋`islands-acceptance`＋`islands`（單次） | 174 passed／20 skipped／0 failed；傍晚月光改為 40° 後重跑 `hex-environment` 18 passed |
| 視覺 A/B（中午） | 22 個狀態 0 像素差；實驗室頁只多了時間選單 |
| draw call／三角形 | 四情境主畫面相同（每幀 43），含陰影 pass 不多於中午 |
| 陰影與閒置 | 每次切換 1 次陰影 pass，之後閒置 0 |
| 效能 smoke（一輪） | 切換不編譯 shader（program 17 → 17）；切換到第一幀 21～44 ms；環繞 FPS 四情境相同（桌機約 38、手機約 40）。載入後第一次環繞的雙峰雜訊兩版都有，無回歸證據。見 `logs/2026-10-31-d3-6b-time-of-day.md` §7 |

- `e2e/hex-environment.spec.ts`（新增 7 項 × 桌機／手機）：選單預設中午與順序、候選頁沒有；每情境的燈光、陰影盒、海面色調、無霧；draw call／三角形；切換只重畫一次陰影且閒置 0；不影響自動旋轉、聚焦、返回全景與清單往返；黃昏與傍晚標題對比 ≥ 4.5:1；Tab 可達、360／390 px 不溢出。
- scratch（不進 repo）：四情境截圖、中午 A/B、效能 smoke、第一次環繞的配對檢查。

## D.3-6a 環境架構重構（2026-10-31，獨立 commit「environment data and HexEnvironment for the world map (Phase D.3-6a)」）

狀態：純重構，只有中午環境。六條 `/islands` 路由（實驗室頁、候選頁、19 格、A2 預覽、`/islands`、`/islands/legacy`）與 `57364a2` 0 像素差、按鈕與連結相同、編譯的 WebGL program／shader 數量相同。候選頁沒有啟用自由相機或 Auto Orbit。全部是 Chromium 模擬；D.3-4B 仍是 Not Measured。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 183 passed／6 skipped（新增 `tests/environments.test.ts` 6 項） |
| Next Build | 成功；`/islands` 系列靜態頁、`/islands/hex/scale/{19,37}` SSG 不變 |
| E2E 全套（單次） | 193 passed／22 skipped／3 failed（3 個都是既有 `player.spec.ts`，P1-11） |
| E2E `hex-camera`＋`hex-scale`＋`islands-candidate`＋`islands-acceptance`＋`hex-environment`＋`hex-world` 重複 3 次 | 348 passed／60 skipped／0 failed |
| 突變測試 | 拿掉發光材質的複製後，兩項單元測試失敗；還原後通過 |
| 視覺 A/B | 6 路由 × 桌機／手機，24 張畫面 0 像素差；DOM 相同；program／shader 數量相同 |
| 效能 | draw call、三角形、陰影 pass 逐項相同；時間指標 **Inconclusive（輕微）**：飛行與環繞 FPS 未觀察到可穩定重現的下降，桌機 A2 預覽首幀留有未確認訊號（KNOWN_ISSUES P1-30）。見 `logs/2026-10-31-d3-6a-environment.md` §6 |

- `e2e/hex-environment.spec.ts`（新增，桌機＋手機）：實驗室頁的背景、霧、三盞燈、太陽陰影設定與中午資料一致；GLB 暖光材質只有一份本頁複本（強度 2），色盤材質仍共用。
- scratch 實驗（不進 repo）：霧的成本（§3.4）、經由環境改太陽與陰影範圍只重畫一次陰影且與重新載入相同（§3.5）、P1-29 的確認（§3.6）、CDP profiling 與配對測試（§6）。

## D.3-5b Auto Orbit（2026-10-30，獨立 commit「auto orbit on the lab world map (Phase D.3-5b)」）

狀態：**只在 37 格實驗室頁**；候選頁、`/islands`、`/islands/legacy` 不變（0 像素差、按鈕與連結標記相同、`git diff` 0）。觸控只在 Chromium 模擬驗證；D.3-4B 仍是 Not Measured。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 177 passed／6 skipped |
| Next Build | 成功；三條 `/islands` 路由仍是靜態頁 |
| E2E 全套（單次） | 189 passed／22 skipped／3 failed（3 個都是既有 `player.spec.ts`，P1-11） |
| E2E `hex-camera`＋`hex-scale`＋`islands-candidate`＋`islands-acceptance` 重複 3 次 | 276 passed／60 skipped／0 failed |
| 突變測試 | 拿掉「飛行途中先等降落」後新測試失敗，還原後通過 |
| 效能 | 與 `f719f42` 交錯 A/B（E2E 結束後單獨執行，各 6 輪）：draw call、三角形逐項相同；首幀與鏡頭飛行 FPS 在 ±2% 內。環繞 FPS 為同版本鏡頭飛行的 109%（桌機）與 100.6%（手機模擬），每幀 43 個 draw call、陰影 0，停止後重畫 0。見 `logs/2026-10-30-d3-5b-auto-orbit.md` §5 |

- `e2e/hex-camera.spec.ts` 新增 D.3-5b 9 項：預設關閉與 reduced motion、鍵盤、速度與仰角／zoom、每個停止條件、不自動恢復、旋轉中點名牌與島嶼、與鏡頭飛行不互搶、context 遺失、重畫與陰影、版面。
- `perf/world.perf.ts`：有「自動旋轉」的頁面另外量 5 秒環繞的 FPS 與停止後的重畫。

## D.3-5a 自由相機（2026-10-30，獨立 commit「free camera on the lab world map (Phase D.3-5a)」）

狀態：**只在 37 格實驗室頁**；候選頁、`/islands`、`/islands/legacy` 不變。觸控只在 Chromium 模擬驗證，**iOS Safari 待真機驗證**；D.3-4B 仍是 Not Measured。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0（ESLint 範圍＝repo 檔案；隔離副本中不進 repo 的舊 scratch 資料夾 `capture/` 另行排除） |
| Vitest | 177 passed／6 skipped（兩項 preset／路由測試更新） |
| Next Build | 成功；三條 `/islands` 路由仍是靜態頁 |
| E2E 全套（單次） | 173 passed／20 skipped／3 failed（3 個都是既有 `player.spec.ts`，P1-11） |
| E2E `hex-camera`＋`hex-scale`＋`islands-candidate`＋`islands-acceptance` 重複 3 次 | 228 passed／54 skipped／0 failed（skipped 依設計：只在桌機或只在手機執行的項目） |
| 畫面 | 實驗室頁全景與聚焦的 canvas、候選頁與 `/islands` 的畫面，與 `86efe53` 在桌機與手機都是 0 像素差 |
| 效能 | draw call、三角形逐項相同；首幀與鏡頭飛行 FPS 在 ±10% 內（SwiftShader，交錯 A/B 各 6 輪）；拖曳旋轉與滾輪縮放 FPS 與鏡頭飛行同級，停止後重畫 0，見 `logs/2026-10-30-d3-5a-free-camera.md` §6 |

- 新增 `e2e/hex-camera.spec.ts`：拖曳旋轉、名牌拖曳不誤選、滾輪與俯仰限制、低仰角最遠時不露底色、旋轉後聚焦與返回全景（像素復原）、鍵盤、視窗尺寸、觸控（水平旋轉／垂直捲頁／雙指縮放）、360／390 px、候選頁維持固定相機。

## D.3-4A 自動化驗收（2026-10-30，獨立 commit「automated acceptance for the world map at phone widths and by keyboard (Phase D.3-4A)」）

狀態：**D.3-4A Automated Acceptance Passed**（限已執行的自動化項目）・**D.3-4B Not Measured**・**iOS Safari／Screen Reader Not Verified**。

D.3-4 分為 A 自動化驗收與 B 真機效能驗收（[DEVICE_ACCEPTANCE](DEVICE_ACCEPTANCE.md) §0）。A 只在 Chromium（桌機 1440 px、iPhone 13 模擬、360／390 px）執行，**不是**真機證據。

| 檢查 | 結果 |
|---|---|
| 新增 `e2e/islands-acceptance.spec.ts`（兩版：360／390 px 整頁無水平溢出、鍵盤 Tab＋Enter 聚焦與返回全景含焦點框、清單模式全鍵盤進入教材、`main` 內按鈕與連結都有可讀名稱） | 重複 3 次 36 passed／24 skipped／0 failed（skipped：手機不跑鍵盤、桌機不跑窄寬度，依設計） |
| `islands-candidate`＋`islands`＋`device-tool`＋`islands-acceptance` 同一次執行（相容性） | 92 passed／14 skipped／0 failed（106 項） |
| ESLint／TypeScript／Vitest／Build | exit 0／exit 0／177 passed、6 skipped／成功（三條 `/islands` 路由仍是靜態頁） |
| 全套其他 spec | 同一份 `src/` 的上一輪全套：149 passed／6 skipped／3 failed（皆為 P1-11 `player.spec.ts`） |
| **B 真機效能** | **Not Measured**：iPhone SE（第 3 代）、iPhone 16、中階 Android |

## D.3-4 真機驗收準備（2026-10-30，獨立 commit「real-device acceptance tool and checklist for the world map (Phase D.3-4 preparation)」）

提交前在新的隔離副本重跑完整工程驗證（含文件修正與量測工具的區網安全修正；`src/` 與 `72e3eb6` 0 行差異）：

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript／checkJs | 都是 exit 0（`perf/device/*.mjs`、`perf/instrument.mjs` 以 `tsc --allowJs --checkJs --strict` 另外檢查） |
| Vitest | 15 files，177 passed／6 skipped（Java 無 JDK） |
| Next Build | 成功；`/islands`、`/islands/candidate`、`/islands/legacy` 仍是靜態頁 |
| E2E 全套（單次） | 149 passed／6 skipped／3 failed；3 個失敗都是既有的 `player.spec.ts`（P1-11），與本輪無關 |
| E2E `device-tool` 重複 3 次 | 42 passed／6 skipped／0 failed（含新增的區網暴露檢查；skipped：雙指縮放只在手機模擬） |
| **真機** | **未執行**，D.3-4 未通過、未判定 |

以下為準備階段當時的紀錄。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0。ESLint 用 repo 的 `eslint.config.mjs`，沒有額外排除：`perf/device/*.mjs`、`perf/instrument.mjs` 等本輪檔案都在檢查範圍（以 `--print-config` 確認）。D.2c-2／D.3-3 所說的「排除 scratch 量測腳本」指當時放在隔離副本、不進 repo 的暫存腳本，與本輪無關。`perf/device/server.mjs`、`probe.mjs` 另以 `tsc --allowJs --checkJs --strict` 檢查，exit 0 |
| Vitest | 177 passed／6 skipped；新增 `tests/device-report.test.ts` 10 項 |
| Next Build | 成功；三條路由仍是靜態頁 |
| E2E `device-tool` | 重複 3 次 36 passed／6 skipped／0 failed（skipped：雙指縮放只在手機模擬） |
| E2E `islands-candidate`＋`islands`（單次） | 66 passed／4 skipped／0 failed；其餘 spec 本輪未跑（`src/` 無變更） |
| 桌機 harness | 儀器搬到 `perf/instrument.mjs` 前後交錯各 2 次：每幀 draw call 與三角形逐項相同，FPS、首幀在誤差內 |
| 桌機 Safari dry-run | 注入程式在 WebKit 正常計數（每幀成本與 Chromium 相同）；6／8 頁後因視窗在背景而取消，工具正確標為不可靠 |
| **真機** | **未執行**：沒有實體裝置；本機沒有 adb、Xcode／iOS 模擬器。D.3-4 未通過 |

- 真機量測與檢查流程、驗收表、方法：[DEVICE_ACCEPTANCE](DEVICE_ACCEPTANCE.md)。工具是 Mac 上的 proxy（`node perf/device/server.mjs`），不修改應用程式；未開啟量測時頁面逐位元組原樣轉送。
- `e2e/device-tool.spec.ts` 在一般 E2E 中自行以空閒埠啟動 proxy，檢查工具本身（不是真機結果）。數字對照見 `logs/2026-10-30-d3-4-prep.md` §5。

## D.3-3 Preflight 候選頁與回退頁（2026-10-30，獨立 commit「candidate and rollback routes for the world map switch (Phase D.3-3 preflight)」）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0（ESLint 排除 scratch 量測腳本） |
| Vitest | 167 passed／6 skipped；新增 `tests/islands-routes.test.ts` 3 項（候選頁＝實驗室減探針、候選頁只用共用 Explorer、`/islands/legacy` 就是 `/islands` 且 noindex） |
| Next Build | 成功；`/islands/candidate`、`/islands/legacy` 都是靜態頁 |
| E2E `islands-candidate`＋`islands`＋`hex-scale`＋`hex-world` | 重複 3 次 348 passed／12 skipped／0 failed（skipped：hover 只在桌機、360／390 px 與桌機標題檢查各只在對應裝置） |
| E2E 全套（單次） | 135 passed／3 failed／4 skipped（失敗都是既有 player，P1-11） |
| 渲染成本 | 候選頁與 37 格實驗室的全景／聚焦 draw call、三角形、陰影 draw call 逐項相同（43／28,569、26／38,339、0）；飛行 FPS 與首幀在誤差內，見 `logs/2026-10-30-d3-3-preflight.md` §5 |

- `e2e/islands-candidate.spec.ts`：切換後 `/islands` 的契約（正式文案、無測試控制、3D／清單、BFS、數量、Error Boundary、context 遺失、GLB 失敗、聚焦與返回、hover、手機 360／390 px 工具列、桌機與手機的地圖標題不遮名牌、Skip Link、三條路由互不影響）。
- `e2e/islands.spec.ts` 原有情境改為在 `/islands` 與 `/islands/legacy` 各跑一次。

## D.3-2 共用 Explorer（2026-10-30，獨立 commit「shared hex world explorer with the production safety net (Phase D.3-2)」）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 164 passed／6 skipped |
| Next Build | 成功 |
| E2E `hex-scale`＋`hex-world`＋`islands` | 重複 3 次 216/216；新增 37 格的清單模式、Error Boundary、context 遺失、聚焦時的島名與返回全景，以及 A2 預覽的清單模式 |
| E2E 全套（單次） | 91 passed／3 failed（既有 player，P1-11） |
| 3D 畫面 | 畫布像素（不含 HTML 疊層）與 `42b32bc` 在桌機與手機的全景、聚焦都是 0 像素差 |
| 效能 | draw call、三角形、依島拆分不變，時間在誤差內，見 `logs/2026-10-30-d3-2-shared-explorer.md` §4 |

## D.3-1 統一場景設定（2026-10-30，獨立 commit「unify the world map data and scene presets (Phase D.3-1)」）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 164 passed／6 skipped；新增 `tests/scene-presets.test.ts` 4 項；世界資料指紋搬移後不變 |
| Next Build | 成功；量測探針是獨立 chunk，只有 `/islands/hex/scale/37` 會載入 |
| E2E `hex-scale`＋`hex-world`＋`islands` | 重複 3 次 186/186 |
| E2E 全套（單次） | 81 passed／3 failed（既有 player，P1-11） |
| 畫面 | 37 格實驗室與 `42b32bc` 同鏡頭截圖逐像素相同（6 張，0 像素差） |
| 效能 | draw call、三角形、依島拆分與基準相同；時間不低於基準 90%，見 `logs/2026-10-30-d3-1-scene-presets.md` §5 |

## D.3-0 正式版安全網與效能基準（2026-10-30，獨立 commit「safety net and rendering baseline for the world map (Phase D.3-0)」）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 160 passed／6 skipped；新增 `tests/world-data.test.ts`（A2、19 格、37 格世界資料指紋） |
| Next Build | 成功 |
| E2E `hex-scale`＋`hex-world`＋`islands` | 重複 3 次 186/186；`islands.spec.ts` 新增清單模式、WebGL 無法建立（Error Boundary）、WebGL context 遺失、BFS 入口 4 項 × 2 裝置 |
| E2E 全套（單次） | 81 passed／3 failed（既有 player，P1-11） |
| 效能基準 | 見 `logs/2026-10-30-d3-0-baseline.md` §4；建議門檻在 §5，待批准 |

### 效能量測方法（D.3-0 起）

在隔離副本 build 並啟動 production server（不要用 port 3100），再執行：

```bash
PERF_BASE_URL=http://127.0.0.1:3118 PERF_ROUNDS=5 node node_modules/@playwright/test/cli.js test -c playwright.perf.config.ts --workers 1 --reporter line > perf.log
```

```bash
node perf/summarize.mjs perf.log
```

- `PERF_GPU=metal` 改用 Mac GPU；`PERF_CPU=4` 讓 CPU 降速 4 倍；`PERF_ROUTES` 指定要量的路由（預設 `/islands,/islands/hex/scale/37`）。
- 量測內容：每幀主畫面與陰影的 draw call 與三角形、鏡頭飛行 FPS 與幀間隔、首幀與 GLB 就緒時間；有實驗室探針的路由另外量強制渲染與依島拆分的 draw call。
- headless 的單次 rAF 數字不能當依據（P1-20），一律看多輪輪流量測的中位數。

## D.2c-2 渲染效能優化實測（37 格，2026-10-30，獨立 commit「static shadow map, tree LOD and deep-sea frame for the 37-tile prototype (Phase D.2c-2)」）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0（ESLint 排除 scratch 量測腳本） |
| Vitest | 157 passed／6 skipped；新增 `tests/tree-lod.test.ts` 4 項（只換掉樹冠、樹幹樹枝逐三角形保留、外框與顏色誤差、三角形減半） |
| Next Build | 成功 |
| E2E `hex-scale`＋`hex-world`＋`islands` | 重複 3 次 162/162，沒有略過；新增靜態陰影與即時陰影逐像素相同的檢查（全景、聚焦、GLB 載入失敗後的暫代建築） |
| E2E 全套（單次） | 73 passed／3 failed（既有 player，P1-11） |
| 不變性 | 37 格所有資料（世界、樹、岩石、廣場、地形、海面、道路、橋、GLB 配置）hash 與 D.2c-1 相同；A2、19 格、37 格 GLB 配置與橋樑 hash 與 `fa3a9a9` 相同；受保護檔案無差異；保全庫 81/81 SHA 相符 |
| 畫面 | 同鏡頭比對 D.2c-1：桌機與手機聚焦、Retina 桌機全景 0 像素差；DPR 1 桌機全景 1.5%、手機全景 1.3% 像素不同，只在樹冠（LOD） |
| 效能（production，SwiftShader 5 輪輪流量測中位數） | FPS D.2b／D.2c-1／D.2c-2：桌機全景 19.8／11.2／20.9、桌機聚焦 18.2／10.9／19.1、手機模擬全景 30.5／19.5／35.3、手機模擬聚焦 28.2／19.5／31.2；draw call 81 → 43（聚焦 64 → 26）；三角形 74,042 → 28,569（聚焦 38,339）；Apple M6（Metal）三版都在 60 FPS 上限；閒置 rAF 請求 0。條件與距離掃描見 `logs/2026-10-30-d2c2-performance.md` |

## D.2c-1 視覺改善試作實測（37 格，2026-10-29，`f99f858`）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 153 passed／6 skipped；新增 `tests/hex-natural.test.ts` 29 項（地形連續性、沙灘、道路與橋接合、廣場與主動線、森林與岩石、A2／19 格不受影響） |
| Next Build | 成功 |
| E2E `hex-scale`＋`hex-world`＋`islands` | 重複 3 次 156/156，沒有略過任何項目；新增全景名牌不遮住地塊、不超出畫面（桌機與手機） |
| E2E 全套（單次） | 71 passed／3 failed（既有 player，P1-11） |
| 不變性 | A2 世界、道路、地形與 GLB 配置，以及整份 19 格原型，計算結果的 hash 與 `fa3a9a9` 相同；37 格 GLB 配置與橋樑相同，只有燈塔步道延伸；GLB、`public/`、`scripts/`、正式 `/islands`、`camera-controller.tsx` 無差異；保全庫 81/81 SHA 相符 |
| 效能（production build，同時段 A/B） | draw call 全景 80 → 81、聚焦 75／71 → 64；三角形 50,316 → 74,042；閒置時兩版 rAF 請求都是 0；連續渲染幀率（5 次中位數）桌機 32.8 → 21.4、手機尺寸 41.9 → 31.0，成本主要來自樹木，見 P1-21 與 `logs/2026-10-29-d2c1-composition.md` |

## D.2b 工坊入口道路實測（37 格，2026-10-29，獨立 commit「add the 37-tile workshop entrance road」）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 124 passed／6 skipped；`hex-scale.test.ts` 新增 5 項工坊道路測試 |
| Next Build | 成功 |
| E2E `hex-scale`＋`hex-world`＋`islands` | 重複 3 次 150/150 |
| E2E 全套（單次） | 69 passed／3 failed（既有 player，P1-11） |
| 不變性 | A2 世界與道路、A2 GLB 配置、整份 19 格原型，以及 37 格的地形三角形、樹木、橋樑，計算結果的 hash 與 `eeea613` 完全相同；GLB、registry、契約、碰撞代理與渲染元件都沒有改動；保全庫 81/81 SHA 相符 |

## D.2b Scale Refinement 實測（37 格，2026-10-29，`eeea613`）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 119 passed／6 skipped |
| Next Build | 成功 |
| E2E `hex-scale`＋`hex-world`＋`islands` | 重複 3 次 150/150；沒有略過任何項目（37 格手機版碼頭已可點） |
| E2E 全套（單次） | 69 passed／3 failed（既有 player，P1-11） |
| 效能（同時段 A/B） | 37 格 draw call 241 → 80（聚焦 219 → 75）；每幀時間桌機約少 40～50%、手機模擬（4× CPU）約少 50%；rAF 幀率在 headless 不穩定，不列為依據（P1-20） |

## 島嶼尺度原型實測（2026-10-29，分支 `phase-d/basics-glb`，`34276fe`）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 9 files，115 passed／6 skipped；新增 `tests/hex-scale.test.ts` 13 項 |
| Next Build | 成功，新增 `/islands/hex/scale/19`、`/islands/hex/scale/37` |
| E2E `hex-scale.spec.ts`＋`hex-world.spec.ts`＋`islands.spec.ts` | 44 項，重複 3 次 132/132；`hex-scale` 在 37 格手機版略過碼頭點擊（P1-18） |
| E2E 全套（單次） | 62 passed／4 failed：3 個既有 player（P1-11）＋1 個 `islands.spec` 手機版偶發失敗；單獨重複 5 次 70/70（P1-19） |
| 效能（原型內建 `canvas.__hexPerf()`） | 19 格：207 draw call／35k 三角形；37 格：241／50k（含陰影） |
| 受保護檔案 | D.0／D.1 檔案、正式 `/islands`、`camera-controller.tsx` 與 `c14e975` 無差異；保全庫 81/81 SHA 相符 |

## Phase D.2b 第二階段實測（2026-10-29，分支 `phase-d/basics-glb`，`a63217d`）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 8 files，102 passed／6 skipped；新增 `tests/hex-terrain.test.ts` 9 項，`hex-buildings.test.ts` 增至 13 項 |
| Next Build | 成功 |
| E2E `hex-world.spec.ts`＋`islands.spec.ts` | 32 項，重複 5 次 160/160 |
| E2E 全套 | 51 passed／3 failed；失敗的仍是 `player.spec.ts` 那 3 個既有案例（P1-11） |
| 受保護檔案 | D.0／D.1 檔案、`/islands` 頁面、`camera-controller.tsx` 與 `c14e975` 比對無差異；保全庫 81/81 SHA 相符 |

## Phase D.2b 第一階段實測（2026-10-29，分支 `phase-d/basics-glb`，`c14e975`）

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 7 files，90 passed／6 skipped；新增 `tests/hex-buildings.test.ts` 9 項 |
| Next Build | 成功 |
| E2E `hex-world.spec.ts`＋`islands.spec.ts` | 30 項，重複 5 次 150/150 |
| E2E 全套 | 49 passed／3 failed；失敗的仍是 `player.spec.ts` 那 3 個既有案例（P1-11） |
| D.0 資產與 D.1 檔案 | 與 `063f0d4` 比對無差異；保全庫 81/81 SHA 相符 |

## Phase D.2a 實測（2026-10-29，分支 `phase-d/basics-glb`）

同一隔離副本與 Playwright 覆寫設定（127.0.0.1:3118）。

| 檢查 | 結果 |
|---|---|
| ESLint／TypeScript | 都是 exit 0 |
| Vitest | 6 files，81 passed／6 skipped；新增 `tests/hex-world.test.ts` 14 項 |
| Next Build | 成功，新增靜態路由 `/islands/hex` |
| E2E `hex-world.spec.ts` | 8/8（desktop＋mobile 各 4）；重複 5 次 40/40 |
| E2E 全套 | 41 passed／3 failed；失敗的仍是 `player.spec.ts` 那 3 個既有案例（P1-11）；`islands.spec.ts` 14/14 不變 |

hex 單元測試覆蓋：
- flat-top 角點、鄰格距離 √3·R、邊中點與兩角點一致；
- 地塊不重疊（座標與幾何）；
- 橋頭位於地塊邊緣，兩端相對且跨一格水；
- 道路從廣場連到橋頭；
- 可接受不同格數的聚落與較長的橋；
- 重疊、相鄰、橋不對邊、橋跨陸地、孤島、不連續聚落都會被拒絕；
- 正式 `/islands` 的島嶼資料不變。

## Phase D.1 實測（2026-10-29，分支 `phase-d/basics-glb`）

隔離副本：`/private/tmp/claude-501/-Users-vincelo-dev-hub-github-vince115-logic-island/3691c270-fad4-470d-8a89-a4e7513470b7/scratchpad/iso`（rsync 來源＋clone node_modules）。Playwright 使用副本外的覆寫設定，以 `node node_modules/next/dist/bin/next start` 在 127.0.0.1:3118 啟動，不經 pnpm；:3100 被其他專案占用。

| 檢查 | 結果 |
|---|---|
| ESLint | exit 0 |
| TypeScript | exit 0 |
| Vitest | 5 files，67 passed／6 skipped（Java 無 JDK） |
| Next Build | 成功 |
| E2E `islands.spec.ts` | 14/14 passed（desktop＋mobile 各 7）；連續 5 次重複 70/70 |
| E2E 全套 | 33 passed／3 failed；失敗的 3 個都在 `player.spec.ts`，以 D.0 commit 建立的另一副本重跑同樣失敗，見 KNOWN_ISSUES P1-11 |
| 真實手機 | 未執行 |

islands E2E 覆蓋：GLB 200 載入且無 Draco／外部請求、另外兩島維持原模型與教材連結、Anchor 標籤不攔截點擊且 route_exit 無標籤、燈塔／碼頭說明、工坊導向 `/learn`、GLB 404 與契約節點缺失時回到原創幾何。

以下為交接當時的原始紀錄，保留不改。

## 當前實測結果（2026-10-29）

| 檢查 | 等價工具與本輪指令（隔離副本） | 結果 | 依據 |
|---|---|---|---|
| ESLint | `node node_modules/eslint/bin/eslint.js .` | **失敗，1 error／0 warning** | `evidence/actual-lint.log`；island-scene.tsx:51 react-hooks/immutability |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | **失敗，exit 2** | `evidence/actual-typecheck.log`；3 個 TS7016，three 沒有可解析的宣告 |
| Next Build | `NEXT_TELEMETRY_DISABLED=1 node node_modules/next/dist/bin/next build` | **失敗，exit 1** | `evidence/actual-build.log`；5 個 islands.module.css module-not-found |
| Unit／DOM／三語範例 | `node node_modules/vitest/vitest.mjs run` | **3 files passed，45 passed／6 skipped** | `evidence/actual-unit.log` |
| E2E 清單 | `node node_modules/@playwright/test/cli.js test --list` | **22 案例成功列出** | `evidence/actual-e2e-list.log`；不啟動 browser |
| Web Browser E2E | 未執行 `test:e2e` | **Blocked：目前 build 失敗，無可驗證的最新 production bundle** | `playwright.config.ts` 需要先 build，再 start :3100；未拿舊 .next 替代 |
| Java 範例 | 系統 java_home／javac 探測，Vitest skipIf | **未驗證，6 skipped** | 本機無 Java Runtime／JDK，`javac` 只存在 shim |
| 三個 GLB 格式 | 以既有 gltf-validator `validateBytes` 讀取實際 bytes | **Verified，全部 0 error／0 warning** | `evidence/glb-current.json` 含當前 SHA-256、bytes、節點統計 |
| Three.js Desktop／Mobile | 本輪讀取歷史報告與 hashes，未重啟 viewer | **歷史報告 Verified，不是本輪 runtime 驗證** | PhaseA／v2／v2.1 的 Browser_Validation JSON，詳資產盤點 |
| 真實手機 WebGL | 未執行 | **Not Started／未驗證** | 沒有真機 Safari／Android GPU／FPS 證據 |
| R3F 正式 GLB 整合 | 未開始且未批准 | **Not Started／Blocked 批准門檻** | 原型使用 local geometry，無 GLB loader |

本輪「通過」的範圍不超過這張表，沒有 peer check／coverage／跨瀏覽器／部署驗證結果。README 的舊 lint/build 成功不能覆蓋本輪失敗。

## Unit 測試拆分

- 21 個演算法／parser／快照／游標案例：`tests/engine.test.ts`。
- 12 個共用 Lab DOM／fake timers 案例：`tests/player.test.tsx`，jsdom setup 在 `tests/setup.ts`，不是 browser rendering。
- 6 Python＋6 C++17 範例實際執行：`tests/examples.test.ts`；編譯檔寫入 OS tmpdir。
- 6 Java 範例 skip：不能標「Java 已可執行」。Java 17+ 語法是內容意圖，需有 JDK 才驗證。
- 合計 51 tests＝45 passed＋6 skipped。無單獨教材 coverage 百分比、沒有生成 HTML coverage。

測試覆蓋細項與每課限制見 [架構](ARCHITECTURE.md)。HTML number min/max 不等於完整 engine API 驗證，新增輸入與教材應補對應測試。

## 瀏覽器與權限

原 README／playwright.config.ts 記錄 2026-10-28 browser 被權限政策擋住，當時未執行。本輪沒有重新測試該政策，**不推斷今天同樣被擋**；因最新 build 不成立，先停在列出 22 案例，沒有更換 port 或瀏覽器繞過問題。現有 E2E 對教材，沒有任何 `/islands`／GLB 整合案例。

本輪讀過安裝內 `node_modules/next/dist/docs/01-app/02-guides/testing/playwright.md`、`vitest.md`；正式 production E2E 應依該版本指南先取得可建置 bundle。首次修復經授權後，建議順序：lint → tsc → unit → clean build → test:e2e → 新增 islands 整合驗收。禁止直接對 stale .next 開 server 宣稱當前程式通過。

## GLB 與獨立 Three.js 的細節

| 資產 | bytes／triangles／nodes／materials | 本輪 Khronos | 歷史主 pass calls |
|---|---|---|---|
| v1 技術修復 GLB | 74,336／882／49／15 | 0 error、0 warning、0 info | 43 |
| v2 | 828,192／9,324／43／2 | 0 error、0 warning、0 info | 21 |
| v2.1 | 879,748／9,800／46／2 | 0 error、0 warning、**1 info** | 24 |

v2.1 info 為 `UNUSED_OBJECT`，位置 `/meshes/7/primitives/0/attributes/TEXCOORD_0`，不是 warning，但不應隱藏。三份 GLB 皆沒有相機／燈光，沒有 required extension；用到 emissive strength。

歷史 viewer 使用 Three r186、Headless Chrome／SwiftShader，桌面 1600×900、手機視窗 390×844；不等於 iOS Safari 或硬體效能。v2.1 有兩視窗各三地標最近命中 Raycast（lighthouse／learn／entry），前兩版本僅有較小的地標／pivot smoke check；不混用覆蓋程度。原始嚴格共面腳本 exit 1 與 Validator 0/0 並存，詳 [已知問題](KNOWN_ISSUES.md)。

## 重現與證據保全

在新環境需核對 Node／pnpm／編譯器再安裝固定 lockfile，且知道 pnpm 12 會驗證依賴；本輪不更動 workspace.yaml 關閉該行為。若已有完整安裝，直接工具 CLI 可避免 audit 副本自動 install；應先檢查套件可執行，不能使用缺檔的暫存副本。

`evidence/test-summary.json` 記錄 exit codes 與副本位置；`actual-*.log` 是無色彩控制碼的實測輸出。`source-before.json`／`source-protection.json` 證明原始程式未變；暫存路徑可日後失效，關鍵結果已保存至交接文件，不依賴 tmp 永久存在。
