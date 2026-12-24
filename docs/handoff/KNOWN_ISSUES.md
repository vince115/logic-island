# 已知問題、技術債與交接風險

> 盤點日期：2026-10-29，Asia/Taipei。以當日檔案與隔離檢查為準；本輪僅新增交接文件，未修復功能、變更資產或部署。

## P0：先阻止錯誤接手或不可重現交付

| ID | 問題／實際證據 | 影響 | 建議（本輪不修） |
|---|---|---|---|
| P0-01 | `src/components/islands/islands.module.css` 不存在，5 個引用；`evidence/actual-build.log` | 最新全站 production build 失敗；舊 .next 可誤導 | 取得下一個功能修復授權後，先確認缺失檔是否有外部副本，再修復原型樣式；不要臨時空白 CSS 當驗收成功。**2026-10-29：已解除，CSS 存在且 build 通過** |
| P0-02 | 本次說 C.1 尚未批准，但 `basics-v2.1/` 與 MCP 開啟檔都證明已製作；Phase D 仍未批准 | Claude 可能重做／覆蓋模型，或誤把資產候選當整合授權 | 保留 v2 與 v2.1，請人工確認目前採用候選與 C.1 決策，D 保持凍結；見 IMPLEMENTATION_STATUS。**2026-10-29：C.1 已決議，v2.1 有條件批准為 D 候選；D 仍待批准開始，見 ROADMAP** |

## P1：接下來應優先處理

| ID | 問題／證據 | 影響與建議 |
|---|---|---|
| P1-01 | three 無可解析宣告，3×TS7016；`package.json` 沒列 @types/three，`actual-typecheck.log` | 確認與 three／R3F 相容的型別套件與依賴關係；不要用 any 或關閉 strict 掩蓋 |
| P1-02 | `island-scene.tsx:51` mutation hook-returned scene 觸發 react-hooks/immutability | 正確配置 R3F background 或調整 scene ownership，不把整條 lint 規則關閉；驗證 contextlost 及 unmount |
| P1-03 | 根目錄沒有 .git、HEAD、remote；也沒有 .gitattributes／LFS | 來源歷史與回復能力缺失，無法提交 diff；先保全／人工確認真正遠端與 Git 初始化策略。禁止自動 init 或 add 全部 |
| P1-04 | 81 個外部資產檔僅在 Codex 私有絕對路徑，模型／viewer 未在專案 public | 換機／換 agent 可能讀不到；先核對 inventory hashes，經批准複製候選及規格，再設 GLB 與源模型分流管理；本輪不搬 |
| P1-05 | 原始嚴格共面檢查為 false，v2.1 仍有 113 組配對例外 | Validator 不測 Z-fighting；兩視角樣本不保證所有角度。依 Coplanar_Exceptions...逐區核對，不一律刪除合理端蓋 |
| P1-06 | Blender addon 1.8／protocol 14，server 預期 15；MCP status 仍可回應 | Claude 的 MCP 設定／連線不會自動繼承；先 read-only 檢查，不擅自升級或重啟。get_format_items callback 是版本實作，不是穩定跨版 API |
| P1-07 | Java 無 JDK；Web E2E 未跑；原型沒有 islands 測試；真實手機未測 | 目前單元成功不保證 hydration／WebGL／觸控。build 修復後再實測，工具／安裝需按新授權執行。**2026-10-29（D.1）：Web E2E 已在隔離副本執行，新增 islands E2E；真機與 Java 仍未驗證，見 P1-11** |
| P1-08 | 既有 R3F 原型是三座 local geometry，正式資產只有基礎島候選 | 原型≠Phase D。換 GLB 必須更新 registry union、尺度 bounds、光照、loading／fallback、node ID map、資源清理，不能直接替換路徑即完成。**2026-10-29（D.1）：基礎程式島已在分支改用 GLB（registry、bounds、fallback、節點名稱對照、clone 不 dispose 共用資源）；光照未調整，屬 D.2** |
| P1-11 | 既有 `e2e/player.spec.ts` 3 個案例失敗：bfs 教材（desktop）「播放」按鈕不在 viewport；「播放中更換輸入」（desktop／mobile）找不到 `操作` 欄位。D.0 基線同樣失敗，與 D.1 無關 | 這套 E2E 先前從未執行過。需另案判斷是測試過時或播放器問題；不在 Phase D 範圍。**2026-10-30：D.2c-1／D.2c-2 不處理，維持獨立追蹤；兩輪全套 E2E 都是同樣 3 項失敗**；2026-11-02 E.5 整併後（`b52b8e9`）全套 E2E 仍是同樣 3 項，未處理 **2026-11-12（多群島 v2 R2a）已修復**：(1) 「操作」是測試定位錯誤：`<label>` 包住 `<select>`，label 文字含選項（操作存取更新），`getByLabel(exact)` 永遠找不到；元件的無障礙名稱就是「操作」，改用 `getByRole('combobox', { name: '操作', exact: true })`，嚴格度不變，播放器不需修改。(2) BFS 是版面問題：圖形場景比其他五個實驗高約 100 px，1440×1000 下播放鍵在 y=1017～1057；SVG 上限 310→270 px、兩行佇列資訊並排，播放鍵底部移到 986（仍比手機版的 226 px 圖形大）。desktop／mobile 都是 22/22 |
| P1-12 | D.1 手機視窗（390 px）上「工坊 · 學習路線」與「碼頭」標籤互相靠近，碼頭可點範圍小（大多在 START 標記） | 標籤不攔截點擊，但目標小、易誤觸工坊。屬 D.2 鏡頭拉近／標籤避讓評估 |
| P1-14 | drei `Html` 在同一個 Canvas 中第一個掛載的標籤，若之後沒有重新 render，內容會一直是空的（D.2a 開發時發現）。`/islands` 因 onReady 會 setState 而沒有遇到 | D.2a 的預覽也改成 onReady 時 setState。根本原因尚未查明；之後新增 Html 標籤時要確認第一個有內容 |
| P1-15 | camera-controls 3.1.2 的 `fitToBox` 會把鏡頭轉到最近的軸向（`camera-controls.module.js:1627` 附近的 round to closest axis）。`/islands` 共用的 `camera-controller.tsx` 因此實際上接近正側視，不是等距視角 | D.2a 預覽改用獨立的 `hex-camera.tsx`（固定視角方向，用正交 zoom 框選），`/islands` 未修改。是否修正正式鏡頭屬 D.2b 以後 |
| P1-16 | D.2b 試作：0.6 倍的 GLB 工坊（約 1.8×1.9）比一格六角地塊的有效面積大，只好把 pivot 往廣場方向推；GLB 建築細節多、用頂點色調色盤，另外兩島的暫代幾何與程式生成地塊較簡單、較鮮綠，風格不一致；碼頭甲板與地塊頂面同高，離水面約 0.85 | 屬視覺驗收與 D.2b 後續；可考慮六角專用縮放、地塊配色對齊 GLB 調色盤，或改用 Blender 六角組件（方案 B）。**2026-10-29（D.2b 第二階段）：工坊改跨兩格、碼頭改低岸（甲板高出水面約 0.32）、基礎程式島改用 GLB 粉彩配色；但另外兩島仍是鮮綠的六角柱，與基礎程式島風格不一致，粉彩草地在目前光照下偏灰** |
| P1-17 | 尺度原型的 draw call 偏高（19 格 207、37 格 241，含陰影 pass），主要來自逐段道路與逐塊橋樑的獨立 mesh | 合併道路與橋樑為每座島一個 geometry，預估可減少約 100 個；屬尺度定案後的效能工作。**2026-10-29：37 格已改為道路合併 mesh 與 instanced 橋樑零件，241 → 80；19 格參考版與 A2 維持原樣** |
| P1-18 | 37 格原型中，碼頭在 390 px 手機上太小，E2E 掃描找不到可點範圍（已在 `hex-scale.spec.ts` 標註略過） | 若選 37 格，需要擴大熱區、聚焦時拉近鏡頭，或在 DOM 加地點清單（同時解決 P1-13）。**2026-10-29：37 格原型已加透明碰撞代理（最小 1.6）與 HTML 地點入口，E2E 不再略過；正式 `/islands` 尚未採用** |
| P1-19 | 全套 E2E 同時執行時，`islands.spec.ts` 手機版「燈塔與碼頭」偶發失敗；單獨重複 5 次為 70/70 | 3D 點擊位置受負載與鏡頭穩定時間影響；需要更穩定的等待條件，或改用 DOM 入口測試互動。2026-10-29 Scale Refinement 的全套執行中未再出現 **2026-11-13（P8.4）**：桌機版的「燈塔與碼頭」「點工坊」在每次全套執行各出現 1–2 項；單獨執行在 CPU 滿載與 6／12 倍節流下 112 次全過，依全套順序跑桌機 `candidate-integration` 到 `islands.spec.ts`（約 11 分鐘）可重現。已排除「舊版相機取景後沒有要求重繪」的假設（補上後仍失敗，已撤回）。下一步是在重現的那一段對 `islands.spec.ts` 開 trace；見 P8_4 文件 §4.2 **2026-11-16（P8.5）已修復**：逐幀量測找到兩個原因。(1) 產品：舊版相機取景後沒有要求重繪，CPU 節流 6 倍時 12 次中 6 次聚焦鏡頭沒有畫出來；補上 `invalidate()` 後 12／12。(2) 測試：`clickNear` 的等待條件比較的是相隔幾毫秒的兩次讀取，等於沒有等，而標籤出現後 1–2 幀才到位；改為連續兩次相隔 100 ms 的讀取一致。兩者要一起修（P8.4 只補 (1) 所以仍失敗）。全套 E2E 489／0 失敗。見 P8_5 文件 §3 |
| P1-20 | headless Chromium 的 requestAnimationFrame 幀率在本機波動很大（同一份未改動的 19 格頁面兩次執行 33 → 12 fps），不能當作效能驗收依據 | 本輪以 draw call 與 GPU 同步的每幀時間作比較；實際幀率要在 D.3 用真機或非 headless 環境量測 |
| P1-21 | D.2c-1 的 37 格原型在連續渲染時（鏡頭轉場、雙指縮放）幀率約為 D.2b 的 65%（桌機）與 74%（手機尺寸）。**D.2c-2（2026-10-30）已處理**：成本拆解顯示主因是每幀重畫陰影貼圖、83 棵樹的三角形與被海面蓋住的深海平面；改用靜態陰影貼圖、樹木 LOD 與深海外框後，SwiftShader 四個場景的 FPS 為 D.2b 的 105～116%，draw call 81 → 43。Apple M6 GPU 上三版都在 60 FPS 上限 | 仍未在真機量測（D.3，見 P1-25）。桌機鏡頭拉近到全景 1.5 倍以上時仍比 D.2b 慢約 3～5 ms，但桌機沒有滾輪縮放；手機各距離都不比 D.2b 差（×3 例外，約多 4 ms）。見 `logs/2026-10-30-d2c2-performance.md`。**D.3-5a（2026-10-30）起 37 格實驗室頁桌機可用滾輪縮放**（最近到最近聚焦 zoom 的 2 倍），上述拉近時的差距在實驗室頁可被觸及；候選頁與 `/islands` 仍沒有滾輪縮放 |
| P1-22 | 開發模式（`next dev`）下，`/islands/hex/scale/*` 的 console 會出現 3 次 React「Attempted to synchronously unmount a root while React was already rendering」。D.2b 的開發模式同樣出現；production build 不會出現（E2E 的 console 檢查通過） | 來自 drei `Html` 在 StrictMode 重複掛載時的卸載時機，不影響功能；若要處理，需另外調查 drei `Html` 的掛載方式 |
| P1-23 | 靜態陰影快取（D.2c-2）目前只適用於靜態場景：陰影貼圖只在「可見投影物件的 id 或世界座標」改變時重畫；只改旋轉、縮放、InstancedMesh 個別矩陣或太陽方向時不會更新 | 目前場景沒有會動的投影物件，E2E 檢查快取陰影與即時陰影逐像素相同。未來加入 NPC、動畫或其他移動物件前，需要陰影更新機制（例如物件移動時主動標記重畫，或動態物件改用每幀更新）；在那之前這類場景使用 `shadows: 'dynamic'` |
| P1-24 | Tree LOD 門檻（裝置像素／世界單位 < 24，D.2c-2 驗收接受）D.3-1 起移到 `hex-scene-presets.ts` 的 `production` preset，已不綁 Explorer。啟用時（DPR 1 桌機全景、手機全景）樹冠放大 3 倍可看出切面較大，原尺寸幾乎看不出 | 下一步是隨 Phase E 移進島嶼 schema 的 `scene` 區塊（渲染預算），讓不同世界可各自設定 |
| P1-25 | 實體手機的 GPU、觸控與 FPS 尚未驗收：D.2c-1／D.2c-2 的效能數字來自 headless Chromium（SwiftShader 與 Apple M6 Metal）與 iPhone 13 模擬，不代表真機 GPU | 保留至 D.3-4（需另行批准）：在真機量測全景、聚焦與雙指縮放的 FPS，並驗收觸控操作。量測規格與門檻草案（待驗收，未通過）見 `logs/2026-10-30-d3-3-preflight.md` §6。**2026-10-30 D.3-4 準備完成**：真機量測工具 `perf/device/`（Mac 上的 proxy，不改應用程式）與驗收表 [DEVICE_ACCEPTANCE](DEVICE_ACCEPTANCE.md)；尚未在任何實體裝置執行，**未通過**。**2026-10-30 決定**：D.3-4 分為 D.3-4A 自動化驗收（Automated Acceptance Passed，限已執行項目）與 D.3-4B 真機效能驗收；iOS Safari／Screen Reader Not Verified；標準測試機為 iPhone SE（第 3 代，最低效能基準）、iPhone 16、中階 Android（Chrome）；B 目前 **Not Measured**，不阻擋其他階段，正式切換仍需另行批准 |
| P1-26 | D.3-0 基準：軟體算圖（SwiftShader）下，37 格世界的鏡頭飛行 FPS 低於正式 `/islands`（桌機 38 對 60，手機模擬 57 對 60），首幀晚約 0.6 秒。正式版每幀 258 個 draw call（主畫面＋陰影）但像素便宜，37 格只有 43 個但三角形與填滿像素較多。Apple M6 GPU 上兩者都是 60 FPS | 這是 D.3-3 切換前必須讓產品決定的差距；真機 GPU 上 draw call 成本較重，結果可能不同，需 D.3-4 真機量測（P1-25）。見 `logs/2026-10-30-d3-0-baseline.md` |
| P1-27 | 兩版地圖的 canvas 都設 `touch-action: none`（`islands.module.css` `.canvasWrap canvas`），手機上單指在地圖上滑動可能不會捲動頁面；地圖在手機上佔大半個畫面。另外 camera-controls 連接時也會把 R3F 外層 div（名牌也在裡面）設成 `none`，只改 CSS 無效 | 現況記錄，未在真機確認：D.3-4 驗收表 T-06 記錄實際行為與是否造成困擾。**2026-10-30 決定方案 B**：單指水平旋轉、垂直捲動頁面、雙指縮放、觸控時仰角固定。**D.3-5a 已在 37 格實驗室頁實作**（外層 div 與 canvas 改 `pan-y`，在控制器連接後寫回）：Chromium iPhone 13 模擬中垂直滑動會捲頁、水平滑動只旋轉；**iOS Safari 未驗證，需真機確認**。候選頁與 `/islands` 不變（仍是 `none`），推進候選頁屬 D.3-5c，需另行批准 |
| P1-28 | 鏡頭飛行的第一幀會跳一大段（2026-10-30 D.3-5b 驗證時發現，**既有行為**）：`frameloop="demand"` 下 R3F 的 `delta` 是距離上一個「有畫的」幀的時間，閒置後第一幀的 `delta` 很大，camera-controls 的平滑一次走掉大半。實驗室頁從轉開約 90° 的全景按「返回全景」，第一幀方位就從 −56.3° 跳到 −14.9°；加不加自動旋轉都一樣。候選頁與 `/islands` 的飛行同樣經過 drei `CameraControls`，第一幀也會大步（距離與 zoom 同理） | 與 D.3-5b 無關，本輪不改（會改變候選頁與正式頁的飛行）。可能做法：飛行開始時讓第一幀的時間差以一幀計（例如自行呼叫 `controls.update` 並限制 delta），需另行批准並以飛行 FPS 與畫面比對驗收。證據：`logs/2026-10-30-d3-5b-auto-orbit.md` §3 |
| P1-29 | 靜態陰影在載入後的第一個互動幀常會多重畫一次（2026-10-31 D.3-6a 驗證時發現，**既有行為**）：`StaticShadows` 在 `useFrame` 裡、也就是 `gl.render` 更新世界矩陣之前，記下可見投影物件的 id 與位置；GLB 部件掛載的那一幀記下的是尚未更新的矩陣，下一個真正畫出的幀看到正確位置，判斷為「投影物件改變」而再畫一次陰影。37 格實驗室頁在 `57364a2` 與 D.3-6a 都一樣：載入穩定後第一次互動多 1 次陰影 pass，之後 0；是否發生取決於掛載後是否已有其他幀。陰影結果正確，只是多畫一次 | D.3-6a 原樣搬移 `StaticShadows`，本輪不改（純重構不改變陰影 pass 次數）。影響 D.3-6b 的驗收方式：量「切換情境只重畫一次陰影」前要先讓頁面畫過一幀。可能做法：判斷鍵改用本地變換或在 render 之後記錄，需另行批准。證據：`logs/2026-10-31-d3-6a-environment.md` §3.5 |
| P1-30 | D.3-6a 效能判定 **Inconclusive（輕微）**（2026-10-31）：與 `57364a2` 比較，draw call、三角形、陰影 pass、shader 數量與畫面都相同，鏡頭飛行與環繞 FPS 未觀察到可穩定重現的下降；但在緊密配對測試中，**桌機 A2 預覽（`/islands/hex`）的首幀**仍有 +108 ms（+9.2%、8 對中 6 對較慢）的未確認訊號，手機與 19 格沒有。chunk 數量與大小不變（16 個、+0.1%），新程式每幀 ≤ 0.006 ms，找不到對應的程式路徑；量測期間另有其他工作階段的 GPU 基準測試佔用 CPU。全部是 SwiftShader 模擬 | 不阻擋 D.3-6b。後續：候選頁整合的 Level 3 驗收時在較安靜的機器上以配對方式重量首幀（A2 預覽與候選頁各 ≥ 12 對）；D.3-4B 真機一併記錄首幀，若同方向再做定向 profiling。證據：`logs/2026-10-31-d3-6a-environment.md` §6 |
| P1-31 | **已修正（2026-10-31）**：`hex-environment` 的「黃昏與傍晚時地圖標題的文字對比至少 4.5:1」E2E 間歇失敗（修正前桌機 20 次失敗 3 次，每次都是 1.33:1）。原因是**測試的等待條件不完整**：E2E 一律以 reduced motion 執行，`globals.css` 此時對所有元素設定 `transition-duration: .01ms`（`transition-property` 預設為 all），所以切換情境時標題本身與其中的 `span`、`strong` 各自有一個顏色轉場；測試只等待標題本身的 `getAnimations()` 結束，標題內 `strong`（繼承顏色）的轉場尚未開始時就讀取，讀到前一個情境的深色文字。產品沒有缺陷：穩定後的顏色符合 4.5:1，轉場只在 reduced motion 下存在且只有一幀 | 改為等待 `getAnimations({ subtree: true })` 為 0（標題與其內所有文字的轉場都結束），門檻與判斷不變。修正後同一測試桌機 20／20、再加桌機＋手機 40／40 通過；完整實驗室頁 E2E 79 passed。證據：TESTING_STATUS「dusk-contrast E2E flake 修正」 |
| P1-32 | 候選頁「自動旋轉預設關閉…分頁隱藏都會停止」E2E 在機器高負載時 30 秒逾時（2026-10-31 E.2 驗收時，負載約 9～30）。同一測試在 E.2 之前的 `5c43f98` 建置上、同樣狀態下也是 6／6 失敗，較安靜時（D.3-7a、E.1 重跑）通過；E.2 未修改 3D 或候選頁程式 | 負載相依的既有問題，不影響產品。可能做法：檢查這項測試的步驟是否可以拆短，或為它設定較長的 timeout（如同一檔案中的拖曳測試）；屬 Phase D 測試，需另行處理。證據：`logs/2026-10-31-e2-foundations.md` §6。2026-10-31 E.3 全套 E2E（負載約 3）中通過。**2026-12-12 已修正**：拆成四個測試，每個上限仍是 30 秒（issue #36） |
| P1-33 | E.3 資料結構視覺化的已知限制（2026-10-31）：圖以圓形排列節點，教材中的圖 ≤ 8 個頂點；更大的圖（演算法島）邊會交錯，需要另一種排版。「自己試試」涵蓋 9 種結構（沒有圖與 map）。雜湊視覺化使用教學用的示意雜湊（整數 mod m、字元碼總和 mod m），與各語言實際的雜湊函數與表大小不同（正文已說明）。堆積的 pop 呈現教科書的下沉，Python `heapq` 內部做法不同（相同元素的排列可能不同，正文已說明） | 不影響 E.3 驗收。E.4／E.5 若使用較大的圖，先為 `GraphView` 加入分層或力導向排版；新增結構的「自己試試」時沿用 `simulate.ts` 並補 `tests/simulate.test.ts`。**2026-11-01 E.4 補充**：演算法島的圖（6～8 個節點，例如 A16 的 Dijkstra）在圓形排列下也可能有邊線交錯、權重標籤靠近其他邊；鄰接串列與距離表的文字仍完整正確。「用自己的輸入執行」的圖演算法只能換起點，不能改圖 |
| P1-34 | Phase E.5（2026-11-02）後的語意落差：`/learn` 改為「互動實驗島」（六個 Lab；2026-11-02 定名，原稱互動實驗室），但基礎程式島的 GLB Workshop 點擊目標（`asset-registry.ts` 的 `Building_Workshop` route）與正式 `/islands` 清單的 `catalogEntry`（「瀏覽學習路線」）仍指向 `/learn`，文字寫「學習路線」卻開啟實驗室。首頁不受影響（基礎程式島在首頁顯示科目面板） | 依 E.5 授權範圍未修改 GLB 契約與正式 `/islands`。後續需決定：Workshop 改指向 `/curriculum`（需更新 `GlbTargetAction` 型別、node contract 文件與 `islands`／`islands-candidate`／`hex-world`／`hex-scale` 的 E2E 期望），或保留 `/learn` 並把標籤改成「互動實驗島」。相關：P1-09 |
| P1-35 | `e2e/player.spec.ts`「首頁與主選單導航」偶發失敗：在首頁點「完整課綱」後 5 秒內網址仍是 `/`（2026-11-16 R8，與 `navigation.spec.ts` 同跑時 10 次中 4 次；單獨跑、重複 8 次、冷啟動伺服器各 4 次皆通過）。`main` `3605922` 同條件 4 次通過，但 R8 未改首頁與 `/curriculum`：兩個建置的首頁 JS 位元組相同（686,699），`/curriculum` 只差 54 bytes（實驗清單的狀態）。`/curriculum` 一頁載入 2.28 MB JS，與分支 `hotfix/nav-client-bundle`（`c2b39c6`，未合併）處理的側欄 1.4 MB chunk 是同一原因 | 負載相依的既有問題，不放寬 5 秒門檻掩蓋。處理：合併 `hotfix/nav-client-bundle` 後重測；仍失敗再檢查首頁導覽在 hydration 期間的點擊。R8 的 PR 記錄此狀態，不影響正式站功能。**2026-11-16（P8.6）重測：未再出現。** PR #8 合併後（`main` `9718f89`），`navigation.spec.ts` 與 `player.spec.ts` 同跑 10 輪，每輪 50 通過／2 略過／0 失敗（負載 4.3–8.7，另有一組 3D 測試同時執行）；`/curriculum` 的腳本量由 2,228 KB 降到 640 KB。10 輪不足以證明根因就是腳本量，之後的全套 E2E 若再出現，再檢查 hydration 期間的點擊 |
| P1-36 | `e2e/islands-candidate.spec.ts:129`（手機）「聚焦…3D 點擊都能進入教材」在一次預設建置全套 E2E 中失敗（2026-11-16，P8 `fcaae2e`）：在 3D 場景點工坊之後網址沒有變成 `/learn`，失敗截圖是正確的聚焦畫面。**無法重現**：同一個測試 6 與 12 個平行 worker（負載到 49–52）下，P8 預設建置 290 次、`main` `9718f89` 預設建置 290 次全部通過；全套重跑 425 通過／165 略過／0 失敗；之前四次全套的 8 次也都通過 | 沒有證據指向 P8（P8 對這頁只讓相機移動後多要求一次重繪；與 `main` 逐像素相同）。推測是 `settled()` 只確認標記相隔 100 ms 兩次位置相同，與 P1-19 同類；那次執行沒有 trace，**未證實**。沒有修改測試或產品，不放寬斷言。之後的全套 E2E 加 `--trace retain-on-failure`，再出現時先比對點擊位置與相機狀態（`docs/planning/P8_6_HOTFIX_AND_P8_INTEGRATION.md` §7） |
| P1-37 | 世界頁有兩個審查／量測用的網址參數會隨旗標一起上線：`/world?without=<橋 id>`（3D 地圖不畫指定的橋，導覽文字與無障礙說明不變）與 `/world/<region>?stress=glb`（每座島放替身模型的效能測試）。2026-11-18 A1-L 在 World-only 建置實測；目前 Production 與 Default 建置都是 404（路由不存在） | 開啟 `LOGIC_ISLAND_REGIONAL_WORLD` 之後任何人都能用，可以產生「地圖與文字不一致」的正式站網址。沒有資料外洩或注入（值只與已知 id 比對） | **A4-1 之前處理**：正式 Production 應忽略這兩個參數（已定）。最小做法是由伺服器端頁面讀獨立的建置時變數並以 prop 傳入，或直接移除參數與對應測試。見 `docs/planning/P8_A1L_LOCAL_PREACCEPTANCE.md` §7-A **2026-11-18 已修正**（PR #13，`main` `36093d2`）：`worldReviewEnabled()`（`src/lib/world/flag.ts`）只在建置時 `LOGIC_ISLAND_WORLD_REVIEW=1` 且 `VERCEL_ENV` 不是 `production` 時成立，由兩個伺服器頁面以 `review` prop 傳給 Client Component；正式建置上兩個參數沒有作用（`tests/world-review.test.tsx`、`e2e/world-topology.spec.ts`、`e2e/regional-world.spec.ts`）。審查功能要用 `LOGIC_ISLAND_WORLD_REVIEW=1` 的建置或 `next dev`。見 `docs/planning/P8_A1P_PREVIEW_PREPARATION.md` §2 |
| P1-38 | 互動實驗的數量有兩種計數：區域頁的樞紐入口顯示「6 個互動實驗」（world registry 互動實驗島紀錄的六個演算法實驗），連到的 `/learn` 顯示「12 個互動實驗開放中」（實驗登錄表中已實作的 6 個演算法實驗＋6 個工具實驗）。兩者都由資料算出，都不含未發布內容；`/learn` 的 metadata description 另有寫死的「六個演算法視覺化實驗」 | 使用者從樞紐入口點進去看到的數量是入口寫的兩倍 | 先決定樞紐代表六個演算法實驗還是 `/learn` 的全部實驗，再用同一個函式產生兩處的數字；不要直接替換數字。見同文件 §7-B **2026-11-18 已修正**（PR #14，`main` `c5c7a1c`）：已定案樞紐代表整個 `/learn`。`openLabCounts()`／`openLabText()`（`src/content/world/labs.ts`）只算已實作的實驗，樞紐、`/learn` 摘要與 meta description 都讀它，目前是「12 個互動實驗」（6 個演算法實驗與 6 個工具實驗）。首頁地圖面板各分類的數字是該分類列出的實驗數，沒有改。見同文件 §3 |
| P1-39 | Next.js 16.4.3 有兩則 moderate 安全公告（GHSA-mfr8-8qww-v76h、GHSA-vc7v-qv4w-wrv8，影響到 16.4.4），都與 `'use cache'`／`unstable_cache()` 有關；本案 `src/` 與 `next.config.ts` 對這兩者的使用是 0 處（2026-11-18）。在 Agent 環境第一次 `next build` 會被 Next.js CLI 以 exit 1 擋下，同一指令 5 分鐘內重跑才放行 | 沒有用到受影響的功能；隔離建置的腳本需要重跑一次。Vercel 的建置是否受這個提示影響沒有驗證 | 升級是獨立決策（CLAUDE.md：不自動升級套件）；建議在開啟世界旗標之前另案處理，不與旗標變更放在同一次部署 **2026-11-18 已處理**（PR #15，`main` `b56e7ec`）：`next` 16.4.3 → 16.4.5，lockfile 只動 `next`、`@next/env` 與 `@next/swc-*`；`eslint-config-next` 留在 16.4.3。16.4.5 第一次 `next build` 就通過，`tools/build.sh` 的重跑不再需要但保留無害。見同文件 §4 |
| P1-40 | （2026-12-08，跨瀏覽器驗收發現；**2026-12-12 已由 FIX-FOCUS 修正**，見 `docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §8）web-code 的焦點檢查在 WebKit（Safari 與所有 iOS 瀏覽器）把正確的答案判為不通過：檢查在不透明來源的沙箱 iframe 裡以 `element.focus()` 模擬 Tab 與點按，WebKit 不讓這種 iframe 在沒有使用者手勢時取得焦點（點按後約 1 秒內才可以），`focus` 檢查讀到「目前沒有元素取得焦點」。Playwright 的 WebKit 對 Production `b9aeed6`：17 堂課的練習（IXD04、IXD05、IXD08、IXD09、IXD14、WEB13、WEB15、FE01、FE07、FE12、FE13、FE15、RWD11、RWD12、MOB02、MOB05、MOB11）與 IXD 的進階片段、挑戰在桌機與手機都失敗；引擎層級 22 項失敗中 20 項是這個原因。見 `docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §4.4 | 修正前，學習者在 Safari／iOS 上做這些練習會卡住（Firefox 也有同樣的問題，修正時才發現）。修法：在檢查的執行環境維護「虛擬焦點」（harness 記錄 Tab、點按與輸入讓哪個元素取得焦點，只在 `document.activeElement` 沒有跟上時使用），**不放寬沙箱**、不加 `allow-same-origin`；改的是 web-code 的檢查引擎，要另開任務，修好後在 WebKit 重跑 §4.2、§4.3。驗證用的是 Playwright 的 WebKit 與 Firefox，真正的 Safari 與 iPhone 還沒有測 |
| P1-41 | （2026-12-15，**已修正**，WEBKIT-PREVIEW，`fix/webkit-preview`，PR 待合併；iOS 27.2 模擬器的 Mobile Safari 確認過，**未在實機驗證**）**在 WebKit 裡，網頁預覽看不到程式的錯誤訊息**：只顯示 `Uncaught Script error.`，沒有種類、訊息與行號。<br>**原因是 WebKit 瀏覽器的規則**：它要先確認頁面可以讀取腳本的網址，才說出錯誤；用 `srcdoc` 放進框架的頁面，網址是 `about:srcdoc`，WebKit 一律當成不能讀。用不含本站程式的小頁面重現，和沙盒、測試環境無關。模組只有載入當下的錯誤例外，計時器與點擊裡的錯誤一樣被隱藏，所以原本寫「TypeScript 檔的錯誤在 WebKit 也完整」並不對。 | **影響範圍**：有程式的預覽都會遇到，共 62 堂 398 個（一般 `.js`／`.ts` 檔 50 堂 286 個，模組 12 堂 112 個），學習者自己寫錯時也是。打開課程就看得到的有 4 個：`web08-too-early`、`web08-x-debug`、`web15-x-launch`、`fe02-x-find`。<br>**修正**：會隱藏錯誤的瀏覽器，改用 `data:` 網址把同一份頁面放進框架（`src/lib/webcode/frame-page.ts`）。看到的是瀏覽器自己的訊息與行號，沒有用 try/catch 拼出來。測試與數字見 [TESTING_STATUS](TESTING_STATUS.md) 的 WEBKIT-PREVIEW |
| P1-42 | （2026-12-15，**已修正**，WEBKIT-PREVIEW，同上；iOS 27.2 模擬器的 Mobile Safari 確認過，**未在實機驗證**）**FE12 的兩個範例在 WebKit 測試跑不完**：`fe12-ex-coupon` 2 個、`fe12-ex-reviews` 1 個「沒有跑完」。<br>**原因是 WebKit 瀏覽器的規則加上我們的做法**：框架不在畫面裡時，WebKit 讓一個接一個的計時器從第 11 個起，每個等 1,000 ms（在畫面裡是 30 ms）。測試的每一步都用一個 0 ms 的計時器，等兩三次就用完 2,000 ms。模擬伺服器其實有回應，只是還沒輪到它。用不含本站程式的小頁面重現；Chromium 與 Firefox 不會這樣。 | **更正**：這裡原本寫「視窗高 800 px 與 9,000 px 結果相同，所以不是預覽不在畫面裡時被放慢」，這個判斷是錯的。<br>**修正**：測試執行時，步驟之間改用訊息（`MessageChannel`）接續，WebKit 不會放慢它。2,000 ms 與 4,000 ms 的上限都沒有改。「等不到的東西」也改用同樣的方式等，所以在 WebKit 仍然說得出真正的原因，不會寫成「沒有跑完」 |
| P1-43 | （2026-12-15，CLICK-LOST-B 的完整檢查時發現，**既有的失敗，未修正，不是已通過**）**`e2e/webcode-lessons.spec.ts` 在 WebKit 與 Firefox 有測試失敗**。main `37c0cd72` 與 `fix/preview-heights`（`18ce1f2f`）各跑一次，失敗的項目相同。<br>WebKit，手機與桌機都失敗的 7 項：「網頁課的練習（WEB02）：只用鍵盤也能操作…」（焦點不在「執行」）；「RWD10 響應式圖片與媒體：每個練習的起始內容未通過，填入參考解答後全部通過」（`rwd10-ex-sizes`）；「互動設計島綜合專題（IXD14）：五個關卡…」、「設計系統島綜合專題（DSY12）：五個關卡…」、「UX 研究島綜合專題（UX15）：五個關卡…」、「UI 設計島綜合專題（UI15）：五個關卡…」（焦點不在「重來」）；「UI 課的強制狀態（UI12 一個按鈕的五種狀態）…」（「預設」沒有選取）。<br>只有手機 WebKit 失敗的 1 項：「行動課的 Service Worker（MOB09）…」（按不到預覽裡的「店家資訊」）。<br>Firefox 桌機 2 項，各重複 3 次：「WEB03 文字、連結、圖片與媒體：每個練習的起始內容未通過，填入參考解答後全部通過」（字幕檔的主控台錯誤；兩邊都 3 次失敗）；「RWD11 響應式導覽與表格：每個練習的起始內容未通過，填入參考解答後全部通過」（`rwd11-ex-reflow`；main 失敗 2 次，分支 3 次） | 這份測試在 CI 只用 Chromium 跑，Chromium 全部通過。**原因還沒查**：還沒有分清楚是課程、瀏覽器還是測試的問題，未在實機驗證。WEBKIT-PREVIEW（2026-12-15）修正 P1-41、P1-42 之後重跑，失敗的項目相同，所以不是那兩個原因。P1-44（2026-12-16）修正後再跑，WebKit 失敗的項目相同。<br>**MOB09 這一項，已知道測試停在哪裡**（2026-12-16，WEBRTC-ISOLATION）：Playwright 把預覽捲到「店家資訊」剛好在頁首列底下，按不到，30 秒後逾時。WebRTC 修正的分支與沒有修正的建置（main `b84be2cd`，另有首頁文字的改動）各跑一次，停在同一個地方。用一支暫時的測試先把按鈕捲到頁首列以外，其餘步驟不變，在修正的分支上通過一次，所以這一課的後半段在 WebKit 正常。測試沒有改。<br>**RWD10 這一項移到 P1-51**（2026-12-17 查出原因，是產品錯誤；2026-12-21 已修正）。<br>**另外幾項的原因也知道了**（2026-12-17）：WEB02 與四個綜合專題的「重來」，是因為 macOS 的 WebKit 按 Tab 會跳過按鈕，用滑鼠按按鈕也不會讓它得到焦點（按 Option＋Tab 就到得了）；UI12 是因為 WebKit 的單選按鈕按方向鍵到最後一個時，不會回到第一個。這兩種是瀏覽器的慣例，還沒有決定要不要改測試。<br>**MOB09 這一項已修正**（2026-12-17，PAGE-BARS）：頁面現在告訴瀏覽器，上方有一條固定的選單列（`scroll-padding-top`），捲動時會停在它下面。同一份測試在手機 WebKit 各跑 3 次：修正前 3 次都失敗，修正後 3 次都通過。WebKit 其他 7 項與 Firefox 2 項**仍然失敗**；WebKit 7 項的原因見上，Firefox 2 項還沒查。<br>**另外一項與電腦的負載有關**：Firefox 的 `preview-errors.spec.ts`「學習者自己寫的測試停不下來時…」，電腦忙的時候，永遠等不到結果的測試會先碰到 2 秒的真實時間上限，訊息變成「still running after 2000 ms of real time」。測試照樣停掉，下一個也照跑，只是說明的原因不同。單獨跑 6 次都通過；同時開 10 個瀏覽器時，沒有 P1-44 修正與有修正的建置各跑 40 次，都失敗 4 次。未修正。<br>**2026-12-21 逐項分類**（兩種 WebKit 尺寸各 6 項，共 12 項；Firefox 的 RWD11 移到 P1-56，已修正；WEB03 這兩次都通過）：沒有「答對卻不通過」或「操作不了」的項目。<br>・**Safari 的 Tab 慣例，10 項**：WEB02、IXD14、DSY12、UX15、UI15。Tab 會跳過按鈕，Option＋Tab 才會停在按鈕上，使用者可以在 Safari 的設定改變。<br>・**測試本身的問題，2 項**：UI12。測試以為方向鍵到最後一個單選按鈕會繞回第一個；WebKit 停在最後一個，按左方向鍵可以回到「預設」，四種狀態都選得到。<br>證據：一個完全沒有本站程式的頁面，WebKit 的 Tab 與單選按鈕也是這樣；把這 6 項的按鍵換成 Safari 的（UI12 改按左方向鍵），其餘斷言不變，兩種尺寸各跑 3 次，36 次全部通過，所以停下來那一行後面也沒有藏著別的錯誤。都是 Playwright 的 WebKit，未在實機驗證。<br>**2026-12-22 測試已改**（`fix/preview-zero-size`，只改測試）：在 WebKit 用 Option＋Tab（`e2e/browser-input.ts` 的 `tabKey`、`tabBackKey`）；UI12 在 WebKit 先確認停在最後一個，再用左方向鍵一個一個走回「預設」，每一步都檢查。其他瀏覽器的按鍵與全部的斷言都沒有改。兩種 WebKit 尺寸各重複 3 次，Chromium 與 Firefox 各 1 次，全部通過 |
| P1-44 | （2026-12-15 發現；2026-12-16 `fix/preview-network` 擋住兩條路，`security/webrtc-isolation` 擋住 WebRTC（#323，已在正式站 `87e266e0` 驗收）；**預先連線在 WebKit 與 Firefox 仍擋不住**，Chromium 由 `security/connection-allowlist` 擋住（2026-12-21）；**未在實機驗證**）**網頁預覽與檢查的框架，有幾條路可以向外連線**：<br>1. **框架自己換網址**（`location = '…'`、refresh、繞過 harness 的連結）：**已擋住**。有網頁預覽的課程頁加上 `frame-src data:`。外面的網址不會載入，課程頁留在原處；Chromium 的預覽變成空白，再按「執行」或「重設」就恢復。<br>2. **寫在 `<head>` 之前的程式**：**已擋住**。頁面的 CSP 放到任何會執行或載入的東西之前（`pageFront`）。<br>3. **WebRTC：試過的 33 種做法都已擋住**（修正前能送出任意文字）。預覽只執行文件裡列出的程式，每段程式先拿掉 WebRTC。做法與代價見下方〈P1-44 的 WebRTC 評估〉。<br>4. **預先連線：WebKit 與 Firefox 擋不住，而且主機名稱可以夾帶文字**。`preconnect` 在 WebKit 與 Firefox 會連到頁面指定的主機，沒有 HTTP 請求，但 TLS 的第一個封包就有主機名稱（2026-12-16 實測，原本寫「空的連線」，低估了）；`dns-prefetch` 在 Firefox 會送出 DNS 查詢；WebKit 的 DNS 查詢測不到，不能下結論。<br>5. **預先載入（`prerender`）：Chromium 會送出完整的請求**（2026-12-21 發現；2026-12-16 寫「Chromium 沒有動作」是錯的）。已用 `Connection-Allowlist` 標頭擋住，連同 Chromium 的 `preconnect`。見〈P1-44 的預先連線與預先載入〉。 | **送得出去的只有學習者自己寫的內容，以及連線本身的 IP 位址**：頁面本身與它做出來的每一種文件，都讀不到課程頁、Cookie 與任何儲存；網站也不儲存或分享學習者的程式，所以沒有本站或別人的資料可送。**文件與頁面都不能寫成「完全不能連線」。**<br>依據：`tests/support/webcode-isolation.ts`（CI 用 Chromium 跑；WebKit、Firefox 在本機用 `e2e/preview-isolation.spec.ts` 跑），判斷的標準是外部伺服器收到什麼。每一組都有對照組：沒有沙盒與規則時，同樣的嘗試必須送得出去。 |
| P1-45 | （2026-12-16，iOS 模擬器發現，未修正）**頁面開著時把系統切成深色或淺色，網站不會跟著變**，重新載入才會。`src/app/layout.tsx` 的 `themeScript` 只在載入時讀一次系統設定。Safari 在 iOS 還會跳出「Adaptive Dark Mode」的提示 | 已經在網站上選過主題的人不受影響。要修的話，是在沒有選過主題時監聽 `prefers-color-scheme` 的變化；3D 地圖與設計面板也要跟著換色，所以這次沒有一起做。其他瀏覽器沒有測 |
| P1-46 | （2026-12-16，iOS 模擬器發現，**未確認**）**手機橫放並打開鍵盤時，正在輸入的那一行可能跑到畫面外**：選單列與鍵盤之間只剩約 110 px | 只在 iPhone 17 的模擬器看到，要等實機確認。終端機課打開鍵盤後看不到輸出，是另一項，交給 SA 線處理 |
| P1-47 | （2026-12-16，未修正）**兩個排版問題**：<br>1. 表格的第一欄太窄時，行內程式碼會從字的中間斷開（例如 MOB09 的 `installing`）。<br>2. 題目文字超過一行時，會跨在外框的上緣，一半在框外（`fieldset` 的 `legend`）。Chromium 也一樣 | 內容都讀得到，沒有被切掉。兩項都會改到每一堂課的版面，要逐課比對截圖，所以沒有和 PAGE-BARS 一起做 |
| P1-48 | （2026-12-17 發現，**實機未確認**）**3D 地圖在 iOS 模擬器裡整張偏暗**：陰影範圍內全部變成陰影。正式站與本機建置相同。原因是模擬器的 WebGL 不能做深度比較：用一頁最小的測試（3 種深度格式、2 種取樣、2 種大小、清除或繪製，共 24 種組合），深度值本身正確，畫面上讀得到的每一種組合，比較的結果都是 0；同一頁在 Playwright 的 Chromium、WebKit、Firefox 都是 24 種全對。陰影用的正是這個功能（three 的 `PCFShadowMap`） | 網站的程式不需要因此修改。**不能推論實體 iPhone 也正常或也偏暗**，實機測試時要看一眼地圖的顏色。模擬器的截圖不能當作地圖顏色的依據。2026-12-23 在 iPad mini 模擬器也相同：海面有一塊深色的四邊形，橫式時左上角的藍色小標題因此不容易看清楚 |
| P1-49 | （2026-12-17 發現，同日由 LARGE-TEXT-ALL 修正）**把網站全部的文字尺寸都放大到 200% 時，有些頁面會左右捲動**。量過全部 491 頁：320 px 有 53 頁（41 堂課、12 個其他頁面），390 px 有 12 頁。主要原因是標題裡的長英文字不能斷行。另外，程式碼上方的「JavaScript」按鈕在 99 頁落在框外，看不到也按不到 | 修在共用樣式，沒有縮小文字或隱藏內容。每一堂課的 200% 測試現在放大全部 9 種尺寸，量 320 與 390 px，並檢查按鈕沒有被框裁掉。只用模擬的手機尺寸測過，**未在實機驗證** |
| P1-50 | （2026-12-17 發現，既有，未修正）**舊版 3D 地圖（`/islands`、`/islands/legacy`）在文字 200% 時，島的名牌互相重疊，也蓋住標題**，320 與 390 px 都有 | 地圖下方的清單有每一座島的按鈕，內容不會拿不到。名牌的位置跟著 3D 畫面，要改地圖元件，所以沒有一起做 |
| P1-51 | （2026-12-17 查出原因，從 P1-43 分出來；產品錯誤，**2026-12-21 由 RWD10-SAFARI 修正**，在 iPhone 17 模擬器的 Safari 27.2 確認過，實機未測）**RWD10 的練習 `rwd10-ex-sizes`，在 Safari 填入正確答案也不會通過**。用桌機與手機 WebKit（Playwright）重現，也在 iPhone 17 模擬器的 Safari 27.2 重現；**真機未測**。Chromium 與 Firefox 正常。影響（修正前）：用 Safari 的學習者答對了，檢查卻說「還沒通過」，預覽換寬度後照片的大小也不對；課文、起始內容與參考解答都沒有錯 | 原因：這一題的照片沒有 CSS 寬度，瀏覽器照 `sizes` 算出的寬度顯示。檢查會改變預覽的寬度，再量照片多寬。只有寬度改變時，WebKit 不會重新算；`sizes` 裡某個媒體條件的結果改變時才會。所以預覽從 400 px 變成 699 px，照片仍然是 400 px（應該是 699）；從 700 px 變成 1000 px，仍然是 350 px（應該是 500）。修正在 `src/lib/webcode/harness.ts`：在 WebKit，檢查與預覽改變寬度之後，把這些圖片的 `sizes` 重寫一次再放回原樣，瀏覽器就會重新算。正確答案、判斷條件、沙盒與網路限制都沒有改；Chromium 與 Firefox 不做這一步。代價：在 WebKit，圖片每次換寬度會多收到一次（偶爾兩次）`load` 事件，Firefox 本來就會。測試是 `e2e/responsive-images.spec.ts`，GitHub 上的 WebKit 與 Firefox 工作也會跑。全部 web-code 課裡，只有 RWD10 用到 `srcset`、`sizes` |
| P1-52 | （2026-12-21 發現，**同日修正**，`fix/trials-private-counts`）**4 項試煉測試在有私有題庫的電腦會失敗**。原因有兩個：三項把私有題庫的總題數或檔名寫死，題庫 2026-11-20 正式加了一批之後就對不上；`trials-exposure` 假設題庫放在 `private/question-bank`，用 `LOGIC_ISLAND_PRIVATE_BANK` 指到別處就失敗。題庫沒有遺失題目 | 公開的 CI 沒有私有題庫，這幾項一直是略過。試煉在正式站沒有啟用。改成逐題核對題庫自己的登錄清單（少一題、多一題、重複都會失敗），公開的 repository 不再寫未公開的題數；確切題數寫在私有題庫自己的測試裡，但**那些測試現在不能對 main 跑**：它們需要只在 `trials/mvp` 分支的模組（`src/lib/trials/structural`，D-05 未決）。有題庫 297 項、沒有題庫 289 項通過；登錄清單多一題時，三項都會失敗 |
| P1-53 | （2026-12-21 發現，**同日修正**，`fix/map-names-inside`，等上線）**平板寬度時，首頁 3D 地圖兩側的島名被畫面切掉**。744 px 寬時「基礎程式島」少 17 px、「資料結構島」少 14 px；820 px 時少 47 與 22 px（「基礎程式島」「互動實驗島」）；1024 與 1133 px 的「基礎程式島」也少 19 與 10 px。390 與 1440 px 靜止時正常。轉動地圖時，每種寬度都會切掉名牌，820 px 以上還會蓋到右側清單 | 原因：相機替名牌留的空間是地圖上的長度，名牌卻是固定的 117 px，地圖縮小後就放不下。修正只移動名牌：會被邊緣或右側清單切掉時往內移，離邊緣 6 px；相機、取景與版面都沒有改。島轉出畫面時名牌跟著離開。`e2e/map-labels.spec.ts` 量五種寬度。2026-12-21 另在 390、744、820、1024、1440 px 各拖曳轉動 300 步：修正後名牌沒有被切掉、沒有互相重疊，也沒有蓋到標題、清單與按鈕；每一步名牌最多移動 15.6 px，正式站修正前是 15.4 px，沒有多出跳動（每圈換邊的次數也一樣）|
| P1-54 | （2026-12-21 發現，**1.0 之後處理**）**在 Safari 的引擎，只用鍵盤時不能左右捲動部分程式碼框、表格與檔案清單**。LNX07 有 5 個可以捲動的框，按 Tab 在 Chromium 全部到得了，在 WebKit 一個都到不了 | 原因：Chromium 會自動讓可以捲動的框取得焦點，WebKit 不會。用滑鼠、觸控板與觸控都正常。新的元件已有焦點，還沒有的散在 40 多個元件檔，而且有些框在桌機寬度不會捲動，直接加會多出沒有用的停留點。兩個做法：A. 逐一處理每個元件，只在會捲動時加焦點與名稱。B. 課程頁加一個共用元件，替當下能捲動、裡面又沒有可操作項目的框加焦點；改動集中，但會影響每一課的 Tab 順序，要重跑全部課程頁 |
| P1-55 | （2026-12-21，`pnpm audit`）**依賴有 8 項已知漏洞**：2 項嚴重、2 項高、4 項中。其中 5 項在正式依賴的樹裡（`cross-spawn` 3 項、`semver` 2 項），另外 3 項只在開發工具（`vite`、`minimatch`） | **網站送出的檔案裡找不到 `cross-spawn`、`semver` 與 `minimatch`**，訪客不受影響。`cross-spawn` 的 3 項只影響 Windows；`vite` 的一項是把開發伺服器開放給網路時才成立，本案用它跑測試。更新套件會改 lockfile，要另開 PR 並跑完整測試。2026-12-21 查過：6 項只要在現有的版本範圍內更新（`cross-spawn` 7.1.2、`semver` 7.8.6 與 6.3.2、`vite` 8.3.7 以上），不用改 `package.json`；`minimatch` 的 2 項要跳到 11 版，得強制指定版本，可能和 `typescript-eslint` 不合，它只在開發時使用<br>**2026-12-22**：前 6 項已由 #361 修正。**2026-12-23**：新公布一項高風險的 `parse5` 8.0.1（GHSA-wp8c-jm64-5g84，只在測試用的 `jsdom` 裡），已更新到 8.1.1（`release/1.0-acceptance`），只改 lockfile。**現在剩 `minimatch` 的 2 項中度**，沒有修好，見 [SECURITY_REVIEW_1_0](SECURITY_REVIEW_1_0.md) §4 |
| P1-56 | （2026-12-21 從 P1-43 分出來，**2026-12-22 查出範圍更大**；產品錯誤，由 ONE-PIXEL 修正，`fix/resize-exact-width`）**RWD07 的三個練習、RWD10 的兩個練習與 RWD11 的 `rwd11-ex-reflow`，填入正確答案也可能不會通過**。先前只在 Firefox 的 RWD11 看到；**完整的 Chromium（版本 156，沒有縮放）也會**，正式站 `ec0489a2` 也重現：RWD07 三題與 RWD11 每一次都被判錯（本機各 15 次、正式站各 3 次），`rwd10-ex-sizes` 有時、`rwd10-ex-picture` 偶爾。平常的 E2E 用 headless shell，它每一格畫面都畫，所以一直通過。課文、起始內容與參考解答都沒有錯 | 兩個原因，都已修正。<br>**一、把舊的寬度當成新的。** 檢查會把頁面換到另一個寬度再量，和目標「差 1 px 以內」就當成換好了。從 599 px 換到 600 px 時，還沒換就只差 1 px，所以馬上往下檢查，量到 599 px 的樣式。寬度晚 0.6 秒才換好時，6 題的正確答案在每一種瀏覽器都不通過。修正在 `src/lib/webcode/harness.ts`：差 1 px 的大小，只有和原來的大小不同時才算換好；2 秒內一直沒有變，就說「這個操作無法執行」，不當成已經換好。只有「要的大小和上一次要的一樣」時，本來就不會變，照樣繼續（MOB06 只改高度，頁面縮放 67% 時 360 px 是 359 px）。<br>**二、檢查用的框架是全透明的（`opacity: 0`）。** 完整的 Chromium 會把看不見的框架降到大約每秒畫兩次，圖片要等畫面更新才換檔案，檢查卻只等 0.25 秒。修正在 `src/lib/webcode/frame.ts`：改成 `0.001`，一樣看不見，每次檢查也從約 1.2 秒降到 0.3 秒。<br>正確答案、判斷條件、沙盒與網路限制都沒有改。測試：`e2e/one-pixel-resize.spec.ts`（凡是有「只差 1 px」步驟的練習都會自動納入）與 `e2e/page-zoom.spec.ts`（完整的 Chromium 與 Firefox，頁面縮放 67% 到 150%），由 GitHub 的 `isolation` 工作執行。未在一般安裝的 Chrome 與實機驗證 |
| P1-57 | （2026-12-22 發現，既有的產品錯誤，**由 PAGE-ZOOM-SIZES 修正**，#375，2026-12-23 在正式站 `f90a8531` 用 Chromium 與 Firefox 驗收通過）**頁面縮放不是 100% 時（⌘＋、⌘−），有些網頁課的正確答案不會通過**，因為瀏覽器給不出整數的大小：4 px 的邊框在 90% 是 3.33 px，600 px 的框架在 Firefox 的 90% 是 599.65 px。用腳本填入 232 個練習的參考解答，100% 時全部通過；縮放後不通過的有：Chromium 90% 5 題（`ui15-x-states`、`web05-ex-floors`、`web06-ex-content-width`、`rwd02-ex-percent-columns`、`rwd12-x-finish`）；Chromium 110% 4 題（同上，沒有 `ui15-x-states`）；Firefox 90% 8 題（`ui15-x-states`、`web05-ex-floors`、`web06-ex-content-width`、`rwd02-ex-percent-columns`、`rwd07-ex-three-tiers`、`rwd09-ex-cap`、`rwd09-ex-two-points`、`rwd11-ex-reflow`）；Firefox 110% 5 題（`web05-ex-floors`、`web06-ex-content-width`、`rwd02-ex-percent-columns`、`rwd08-ex-units`、`rwd09-ex-cap`）。合計 10 題。另有 85 個練習沒有試：38 個沒有編輯區，47 個腳本填不了。 | 100% 時沒有這個問題，縮放回 100% 就會通過；頁面上的說明會寫出量到的小數。**Windows 的螢幕縮放 125%、150% 也是同一件事**：用 Chromium 的 `--force-device-scale-factor` 模擬，沒有縮放頁面時有 1 題不通過（`web06-ex-content-width`；未在 Windows 驗證）。<br>**試過的做法**：像素比不是整數時，替檢查用的框架加上相反的 CSS `zoom`。最小的頁面量 102 種寬度：Chromium 與 Firefox 在一般與 Retina 螢幕的各種縮放，寬度、媒體查詢與邊框全部剛好；螢幕縮放 125%、150% 時大約三分之一的寬度仍差 0.5 px。**macOS 的 WebKit 不能這樣做**：頁面會排成 732 px 而不是 320 px，會變得更糟，所以要先分辨瀏覽器有沒有照做。沒有放進 ONE-PIXEL。<br>**2026-12-23 查清楚的範圍**：不只是正確答案被拒絕，RWD07 的常見錯誤在 Firefox 90%、Android 常見的螢幕比例 2.625 也會**被當成正確**。<br>**修正**（`src/lib/webcode/frame-scale.ts`）：頁面有縮放，或螢幕比例不是整數時，檢查用的頁面放進檢查框架裡的另一個框架，並抵銷縮放，讓它的 1 px 剛好是螢幕的整數個像素，和 100% 時一樣。**檢查的要求與誤差範圍都沒有改。** 直接縮放檢查框架不行：Chromium 會在頁面開始之後才套用，而且螢幕比例 125%、150% 時每三種寬度有一種不準。<br>**結果**：95 堂網頁課的全部範例、參考解答與常見錯誤，在 Chromium 的 6 種條件（一般螢幕 125%；Retina 90%、100%、110%、125%；螢幕比例 150%）都是 0 個問題；Firefox 90% 剩 1 項、125% 剩 3 項範例，這 3 項在 100% 也一樣，和縮放無關（見下）。原本會出錯的 12 個練習另外量過 Chromium 50%、67%、75%、80%、150%、175%、200% 與螢幕比例 1.25、1.75、2.625、2.75，以及 Firefox 50% 到 110%，都正確。把修正關掉，新的 12 項測試全部失敗<br>**沒有涵蓋**：Safari 維持原來的做法（它不照這種縮放排版），自動測試也沒有辦法替 WebKit 縮放頁面，所以 Safari 縮放時的情況**沒有測**。螢幕比例是模擬的，沒有在 Windows 或 Android 實機上驗證。<br>**另外兩項既有的 Firefox 差異，不影響學習者**（範例的條件只由測試執行，不顯示在頁面上）：`mob06-env` 讀到 `0.0px` 而不是 `0px`；`mob12-viewport` 換寬度後，`resize` 事件有時晚一步到 |
| P1-58 | （2026-12-22 發現並查出原因，產品錯誤，由 PREVIEW-START 修正，`fix/preview-zero-size`）**在一般的 Chrome，網頁課的預覽一開始是 0×0：MOB04 範例的滑桿常常完全不能動，很多預覽的高度也不對**。安裝的 Google Chrome 159、完整的 Chromium、正式站 `ec0489a2` 都重現。滑桿：本機 10 次有 9 次、正式站 8 次有 3 次不能動，拖曳與方向鍵都沒有用。高度：同時開 5 個瀏覽器時，95 課 718 個預覽有 233 個不對，多數太高（最多多 518 px 空白），少數太矮；正式站單獨跑，54 個有 3 個不對。課文、起始內容與參考解答都沒有錯 | 原因：Chrome 把沙盒框架放在另一個程序裡執行。以前框架是帶著頁面一起放進課程頁的，頁面開始執行時，框架的大小還沒有傳過去。MOB04 的程式一開始就量軌道的寬度，量到 0；預覽在那個時候回報的高度也是錯的，之後不會再變小。關掉 Chrome 的這個功能就完全正常；平常的 E2E 用 headless shell，它沒有這個功能，所以一直通過。Firefox 偶爾也會先回報 0。<br>修正在 `src/lib/webcode/frame.ts`（檢查用的框架）與 `webcode-lesson.tsx`（預覽）：先把空的框架放進頁面、排好版，再給它內容。`sandbox` 屬性在放進頁面之前就設好；空的時候也是不透明來源，課程頁讀不到它，也不能在裡面執行程式；瀏覽器的「上一頁」沒有多出一步。沙盒、CSP、標頭、代號（nonce）與訊息的檢查都沒有改，MOB04 的課文與程式也沒有改。<br>測試：`e2e/preview-start.spec.ts`、`preview-isolation.spec.ts` 與 `tests/support/frame-record.ts`；從 WHOLE-CHROMIUM（`ci/whole-chromium`）起，GitHub 才真的用完整的 Chromium 跑第一份、預覽高度，以及每一課的正確答案與常見錯誤。FE15 練習的測試用 `user.type` 打的字有時會不見，也是這個原因，已一起修正。量到的數字見 TESTING_STATUS「PREVIEW-START」與「WHOLE-CHROMIUM」。Windows 與真機未測 |
| P1-59 | （2026-12-22，#365 的完整 E2E 發現，既有的產品錯誤，**已修正**，`fix/steady-home`）**輪詢範例的請求清單，按 Home 之後偶爾停在離頂端一行的地方**（25 px），第一筆請求看不到。請求剛好在瀏覽器開始捲動的那一刻進來才會發生 | 兩個原因，都在 `webcode-lesson.tsx` 的 `Requests`：捲動的第一格不到 1 px，清單以為自己還在底部，又開始跟著最新一筆；瀏覽器還在捲的時候寫入位置，會連它要去的地方一起移動。CPU 放慢 6 倍時，main `ec0489a2` 120 次有 2 次、`c469bab1` 120 次有 1 次，所以不是 P1-56 造成的；修正後 240 次 0 次。數字與測試見 TESTING_STATUS「STEADY-HOME」。<br>**沒有修正（瀏覽器本身的行為，修正前也一樣）**：WebKit 從頂端按 PageDown、還在捲的時候按 Home，不會回到頂端，沒有程式的捲動框只要內容一直變長也這樣；Firefox 在同一瞬間連按三個捲動鍵之後，有時不再理會後面的按鍵，間隔 60 ms 就正常 |
| P1-60 | （2026-12-22，UX 正式站驗收發現，既有，**1.0 之後處理**）**Firefox 的 WEB14 練習 `web14-x-images`，預覽框高 514 px，頁面高 646 px**，要在框裡捲動才看得到全部；Chromium 的框高 640 px | `ff4cd8bf`（#366 之前）與 `83d6371b` 各開 5 次數字相同，兩張圖都有載入。原因未證實（頁面有一張 `loading="lazy"` 的圖片，可能回報高度時還沒排好）。只有 Firefox、只有這一題，內容捲動看得到 |
| P1-61 | （2026-12-23，桌機 WebKit 的完整 E2E，既有的產品缺口，**已修正**，`fix/safari-step-keys`）**在 Safari 用滑鼠或手指按視覺化的「下一步」之後，方向鍵沒有作用**，但那一組按鈕標示「方向鍵也可以切換」 | Safari 按一下按鈕不會給它焦點，而方向鍵要焦點在按鈕上才有用；先前在 `CROSS_BROWSER_ACCEPTANCE.md` 記為 macOS 的習慣，沒有修。現在 `visualizations.tsx` 的 `Stepper`（所有逐步視覺化與探索器共用）在按下時自己取得焦點。D05、A11／A12 的測試原樣通過：修正前桌機 WebKit 失敗，修正後桌機與手機 WebKit、Firefox、兩種 Chromium 都通過。不捲動頁面，也沒有多出焦點框。`trace-waterfall.tsx` 的瀑布圖同樣用方向鍵，實測在 WebKit 本來就正常，沒有改。**沒有驗證**：真正的 Safari 與 iPhone，這裡是 Playwright 的 WebKit |
| P1-62 | （2026-12-23，iPhone 17e 模擬器的 Safari 27.3 發現，**不是實機**；既有的產品缺口，**已修正**，`fix/editor-menu-opens`）**在 iPhone 用圖形編輯器新增或刪除關係後，新那一列的選單自己打開，蓋住剛畫好的圖**，要多點一下才能關掉；圖與資料都正確 | 每次改動後，`model-editor.tsx` 把焦點移到那一列的第一個控制項；它是選單（`select`）時，iOS 會把它打開。桌面瀏覽器只給焦點，所以自動測試看不到。正式站 `97981789` 的 SA07 新增 2 次、刪除 1 次都發生，UX10 新增 1 次也發生；用這個編輯器的課共 18 堂。現在用手指按時，焦點改給那一列（或那張表單）本身，頁面照樣捲到那一列；鍵盤、沒有觸控螢幕的滑鼠與播報的文字都不變。修正後在同一台模擬器：SA07 新增 2 次、刪除 1 次，SA08 新增成員 2 次、刪除 1 次，UX10 新增 1 頁、刪除 1 頁，選單都沒有自己打開，自己點選單仍正常打開。**沒有驗證**：iPhone 實機、VoiceOver、iPad 接鍵盤、Android |
| P1-63 | （2026-12-24，使用者回報，既有的 UX 問題，**已修正**，V1.0.1，`fix/contextual-sidebar`）**進入學科島或課程後，側欄仍列出五大群島與所有島的樹**，目前這座島的課程被擠到最下面 | 全站共用一個側欄，`AppShell` 把整棵課程樹交給它，`/curriculum/*` 與 `/regions/*` 都照樣全部畫出來，所以 29 座島都一樣。現在由網址與登錄表推導範圍（`src/lib/nav/nav-model.ts` 的 `scopeOf`）：課程頁與島嶼入口 `/curriculum#island-<id>` 只列這座島的難度與課程，群島頁只列自己的島，完整課綱與互動實驗島不變。沒有新增路由，也沒有為個別的島寫側欄。**已知限制**：直接開啟 `/curriculum#island-<id>` 時，伺服器收不到 `#` 後面的部分，所以 JavaScript 執行之前側欄先是完整課綱，之後才換成這座島 |
| P1-13 | 燈塔／碼頭說明只能透過 3D 點擊觸發，鍵盤與螢幕閱讀器無對應入口 | 教材入口（工坊→`/learn`）在側欄有等價連結；說明內容屬補充資訊。若要完整等價，需在側欄或清單補說明，屬後續決定 |
| P1-09 | 原型基礎島 catalogEntry=/learn；Blender Workshop metadata route=/learn | 不存在「基礎程式島專屬課程」路由。人工確認 lighthouse／learn／entry 的產品行為，不能自創教材或錯導所有點擊 |
| P1-10 | .gitignore 不排除 .env*、沒有二進位策略 | 當前無秘密 env 檔，但未來建立 Git 前要審查 ignore／LFS／來源歸屬；不要把1.2G node_modules、298M .next 或整個 Codex folder 放入版控 |

### 測驗選項的高度偶爾量到「44→45」（2026-12-21，已修正測試）

- main `bc141826` 的 E2E 50816163100 有 1 項失敗：`reduced-motion.spec.ts` 的 ML05。頁面沒有錯，也不是取整的誤差。
- 原因：瀏覽器邊下載邊畫。HTML 剛好停在某個選項中間時，圓鈕已經到了、文字還沒到，選項高 44 px；文字到了之後是 45.09 px。把正式站的同一頁切在這個位置送出，Chromium 與 WebKit 每次都重現。
- 修正：只量後面已經有內容的選項，也就是已經完整送達的。對照：讓選項在載入後真的高 1 px，32 個全部被抓到。沒有加重試、略過或放寬。

### P1-44 的測試：Firefox 偶爾自己取消換頁（2026-12-16，已能在測試中辨認）

- 只影響測試的對照組（拿掉所有防護、每種做法都應該送得出去），**不是隔離的漏洞**：封閉的框在每一次執行都擋住了每一種做法，而且在封閉的框裡，這種頁面根本建立不起來。
- 現象：空白框裡的頁面，把表單、POST 表單或連結送到另一個框，Firefox（Playwright 1.64.1）偶爾沒有送出。負載重時 324 次中 23 次，多半是三種一起漏。同時執行的另外兩種文件（`srcdoc`、重新寫入）各 324 次都沒有漏。
- **試過、沒有用的做法**：等目標框載入完成再送、等空白框自己載入完成再放進程式、兩邊都等。四種組合都會漏。
- **查到的事實**（2026-12-16，`security/webrtc-isolation`）：漏掉的每一次，Firefox 都已經開始載入，接著自己取消（`NS_BINDING_ABORTED`），所以伺服器沒有收到。同一頁的表單、POST 表單、連結與 `<iframe src>` 會一起被取消。四個瀏覽器同時跑 229 輪，漏了 9 次（3 輪），9 次都有這個訊息。為什麼只取消空白框裡的頁面，仍不清楚。
- 處理：這三種列為 Firefox 的已知例外（`UNSURE`，`tests/support/webcode-isolation.ts`）。**只有在 Firefox 自己說它取消了那一次載入時才放過，沒有這個訊息就是失敗**，所以漏掉的對照組不會被當成防護有效。每次執行都把送到幾種寫在測試報告上；其餘的做法、其他文件，以及 WebKit 與 Chromium，照舊必須全部送出。同樣這三種做法，從其他 12 種文件送出時，在 Firefox 也必須每次成功，所以測試在 Firefox 抓得到它們。名單由單元測試固定，多一種就失敗。封閉的框沒有例外。沒有重試，也沒有加長等待。

### P1-44 的測試：Linux 版 WebKit 沒有 WebTransport 的對照組（2026-12-16）

- GitHub 上的 WebKit（Playwright 1.64.1，Linux）第一次執行時，對照組的 `webtransport` 沒有送出；macOS 版送得出去。封閉的框全部擋住，不是隔離的漏洞。
- 測試現在問頁面有沒有 `WebTransport` 這個 API：沒有，對照組就不要求，並寫在測試報告上；有卻沒有送出，照樣失敗。只限 WebKit 的這一項。
- 因此**在 Linux 的 WebKit，WebTransport 的隔離沒有對照組佐證**；macOS 的有。

### P1-44 的測試：Firefox 有一種 WebRTC 做法曾經假性通過（2026-12-16，已修正）

- 33 種做法裡，「子框架用 `data:` 網址載入同一段程式，並附上正確的雜湊」在 Firefox 從來沒有執行過。Firefox 對 `data:` 的程式，要有 `crossorigin` 屬性才檢查雜湊，否則拒絕執行（主控台：`not eligible for integrity checks`）。Chromium 與 WebKit 沒有這個條件。
- 所以封閉的預覽「沒有送出」，在 Firefox 不是因為被擋住。**這是對照組抓到的**：沒有防護時它也沒有送出，測試因此失敗。20 輪都是同一種，不是負載造成的。
- 修正只在測試：加上 `crossorigin`。之後 Firefox 的對照組 33 種全部送出，封閉的預覽仍是 0 種。
- **其他做法的檢查**（同日）：逐一問 33 種做法的程式有沒有真的執行。沒有防護時，三種瀏覽器都是 33 種執行、33 種送出，沒有其他同類的情形。其他測試裡對照組做不到的項目，名單原本就固定在測試裡（`NOT_IN`、`NO_WAY`、`UNSURE`、`lacking`），那幾項在該瀏覽器沒有佐證：Chromium 的 `preconnect`；WebKit 的 `fetch-later`、`prefetch`，Linux 版還有 `webtransport`；Firefox 的 `fetch-later`、`link-ping`。

### P1-44 的 WebRTC 評估（2026-12-16，`security/webrtc-isolation`）

**原本送得出去什麼。** 封閉的預覽框架可以用 `RTCPeerConnection` 指定任何 STUN／TURN 伺服器。用一個最小的 TURN 伺服器實測：頁面把文字放進 TURN 的使用者名稱，伺服器一次就收到 417 個字，可以重複送。內容只能是學習者自己寫的：頁面讀不到本站與別人的資料。

**威脅模型。**

| 項目 | 內容 |
|---|---|
| 要保護的 | 課程頁的內容與學習進度（`localStorage`）、Cookie、學習者的 IP 位址與瀏覽器的連線能力 |
| 誰可能攻擊 | 主要是**別人給的程式碼**：學習者把它貼進編輯器就會執行。其次是課程內容自己寫錯。學習者寫的程式只會影響自己 |
| 攻擊者能做什麼 | 在預覽裡執行任何 HTML、CSS、JavaScript，可以再做子框架、重寫頁面或換到 `data:` 頁面 |
| 已有的邊界 | 沙盒（不透明來源，讀不到本站）、頁面的 CSP（沒有 HTTP 連線）、課程頁的 `frame-src data:`（不能換到外面）、訊息的代號（不能冒充檢查結果） |
| WebRTC 破壞了什麼 | 可以把頁面裡的文字送到任何主機，對方看得到 IP 位址，也能當成長時間的連線使用。**讀不到本站資料這一點沒有被破壞** |
| 修正後剩下的 | 預先連線：主機名稱可以夾帶文字，對方看得到 IP 位址（WebKit、Firefox）。不能雙向傳輸 |
| 不在範圍內 | 瀏覽器本身的漏洞、學習者安裝的擴充功能、耗用 CPU（迴圈保護另外處理） |
| 依賴的假設 | 瀏覽器正確執行 CSP 的雜湊規則；衍生的文件沿用原文件的 CSP；`RTCPeerConnection` 是建立連線的唯一入口（在 Worker 裡沒有它，空白子框架的也拿不到，兩者都有測試或 CSP 擋住） |

**嚴重程度**：中低。沒有本站或別人的資料會外流；主要的影響是別人給的程式能知道學習者的 IP 位址。網站若開始儲存、分享或顯示別人寫的程式，就會變高。

**做法：兩條規則，缺一不可**（`src/lib/webcode/script-policy.ts`）：

1. 頁面 CSP 的 `script-src` 由 `'unsafe-inline'` 改成這份文件裡每段程式的雜湊。頁面後來自己寫的程式，在自己、子框架或換過去的頁面裡都不執行（這些文件沿用同一條 CSP）。
2. 清單上的每段程式，第一件事是移除 `RTCPeerConnection`（與兩個舊名稱）。頁面只能把清單上的程式原樣拿到子框架再執行一次，而它一開始就會把那裡的也移除。

沙盒沒有改變，仍是 `allow-scripts allow-forms`。

**各種做法的比較：**

| 做法 | 擋得住嗎 | 瀏覽器 | 繞得過去嗎 | 對既有課程 | 效能 | 複雜度 | 剩下的限制 |
|---|---|---|---|---|---|---|---|
| **雜湊清單＋先移除（採用）** | 33 種做法，三種瀏覽器都沒有送出 | 只用 CSP 的雜湊，三種都支援 | 試過子框架、從外面讀子框架的視窗、重寫頁面、`data:`、`javascript:` 網址、模組、SVG 裡的程式、大小寫混用或沒有結尾的標籤、屬性、同名的變數與元素，都沒有成功 | 95 堂的頁面都能執行。後來才加進頁面的 `<script>` 不再執行，主控台會說明 | 每頁中位數 0.07 ms、最多 1 ms；React 的檔案第一次約 9 ms（這台電腦的 Node） | 中：一個檔案約 200 行 | 預先連線不在範圍內；靠瀏覽器沒有別的入口拿到建構子 |
| CSP 的 `webrtc 'block'` | 不行 | 規格有，三種都還沒有實作 | — | 無 | 無 | 低 | 有瀏覽器支援時可以再加上 |
| 只讓 harness 拿掉建構子 | 不行 | — | 子框架有全新的一份 | 無 | 無 | 低 | 只能防無心使用 |
| `connect-src` | 不行 | — | WebRTC 不受它管 | 無 | 無 | 低 | — |
| `Connection-Allowlist` 標頭 | 沒有測 | 草案，支援情形沒有確認 | 文件自己只能用 HTTP 標頭宣告，`srcdoc` 與 `data:` 頁面沒有標頭；`<iframe>` 屬性還在另一份草案 | 要改由獨立網域提供預覽 | 每次預覽多一次請求 | 高，屬於架構改變 | 可能一併解決預先連線 |
| 預覽不執行 JavaScript | 可以 | 全部 | — | 95 堂網頁課的互動與檢查都失去作用 | — | — | 不可行 |

**行為的改變**（學習者會看到的）：

- 用程式建立 `<script>` 加進頁面，或子框架裡新寫的程式，不會執行。主控台會寫「由程式加進頁面的 `<script>` 沒有執行」。
- `onclick` 這類屬性：寫在 HTML 裡的、以及整段寫在程式字串裡的（FE01、FE05 教的注入）照常執行。分段拼出來的不會執行，主控台會指出是哪個元素。

**不能說的話**：不能寫成「完全不能連線」或「完整的網路隔離」，因為還有下面的預先連線。

**什麼情況要重新評估**：網站開始儲存、分享或顯示別人寫的程式；預覽框架拿得到任何本站資料；或瀏覽器出現新的連線 API。

### P1-44 的預先連線與預先載入（2026-12-16 發現，2026-12-21 重新量測並修正 Chromium；WebKit 與 Firefox 未解決；[issue #340](https://github.com/vince115/logic-island/issues/340)）

- 頁面寫 `<link rel="preconnect" href="https://文字.主機">`，瀏覽器就會去連那台主機。寫 `rel="prerender"`，Chromium 會送出**完整的 HTTP 請求**（路徑與查詢字串都在），再載入那一頁的圖片與程式。**不需要任何程式**，放在沒有程式的子框架裡也一樣，所以頁面的 CSP、沙盒與 harness 都管不到。
- 只在這台電腦上量（`*.localhost`，本機的伺服器，假資料，全新的瀏覽器設定檔）：

| 瀏覽器（Playwright 1.64.1） | 修正前的預覽 | 加上標頭之後 |
|---|---|---|
| Chromium 156（完整版）、Chrome 159，一般設定檔 | `prerender`：完整的請求；`preconnect`：連線 | **都沒有** |
| Chromium 的 headless shell，或 Playwright 預設的參數 | 沒有動作，一般頁面也一樣，**不能當成擋住** | 同左，不能下結論 |
| WebKit 27.2 | `preconnect`：主機名稱送到（196 個字元、同時 12 台都送得到） | **仍然送到**，不認得這個標頭 |
| Firefox 157，照 Firefox 自己的設定 | `preconnect`：主機名稱送到；`dns-prefetch`：DNS 查詢 | **仍然送到**，不認得這個標頭 |

- **2026-12-16 的紀錄有錯**：當時寫「Chromium 156、Chrome 159 沒有動作」。那次用的是 Playwright 預設的參數（`--disable-background-networking`），它會關掉預先連線；`prerender` 沒有量。
- **影響**：`prerender` 違反了「一般連線都擋住」的說法。送得出去的仍然只有學習者自己寫或貼上的文字，以及 IP 位址；預覽讀不到課程頁、進度與 Cookie。以前去過的主機會收到它自己的 Cookie，和按一般連結一樣。
- **修正**（`security/connection-allowlist`）：每一頁都帶 `Connection-Allowlist: (response-origin); redirects=allow`（`src/lib/deploy/connections.ts`）。預覽的文件沒有自己的標頭，沿用課程頁的這一條。沙盒、CSP 與預覽的架構都沒有改。
- **代價**：本站的頁面在 Chromium 裡不能連到別的網站，按連結也一樣。現在 511 頁都沒有這種連結；`inspectSite()` 會拒絕帶有外部連結的頁面，所以不會不知不覺失效。將來要放外部連結，就得把那台主機列進標頭，而列進去的主機預覽也連得到。
- **開放認證試煉之前要先處理**：`/trials` 的考試頁與成績頁有連到官方網站的連結（現在沒有公開，不在正式站裡）。照現在的標頭，這些連結在 Chromium 會打不開；`inspectSite()` 會先擋下部署。網站自己不向外抓檔案（3D 模型不用外部的解碼器，字型在站內），所以現有的頁面不受影響。
- **沒有作用的做法**（都量過）：頁面的 CSP、`x-dns-prefetch-control`、COOP 加 COEP、Permissions-Policy、`credentialless`、`<iframe>` 的 `csp` 與 `connectionallowlist` 屬性、寫在 `<meta>` 裡的同一條規則、用程式把 `<link>` 拿掉。
- **還沒有解決的**：WebKit 與 Firefox 的 `preconnect`，以及 Firefox 的 `dns-prefetch`。[Connection Allowlists](https://github.com/w3c/connection-allowlists) 是草案，這兩個引擎都還不認得。這是**暫時的已知限制，不是永久的例外**；issue #340 保持開啟。重新評估的時機：任何一個引擎開始支援、Playwright 換版，或網站開始儲存、分享或顯示別人寫的程式之前。
- **測試**：`e2e/link-hints.spec.ts` 用完整的 Chromium 與一般設定檔，由 `playwright.isolation.config.ts` 在 main 上跑。每一項都有對照組：拿掉標頭時，請求與連線必須送得到。
- **缺口本身也有測試**（2026-12-21）：`e2e/link-hints-gap.spec.ts` 在 WebKit 與 Firefox 重現 `preconnect`，頁面與沒有程式的子框架各一次。它確認兩件事：送出的只有連線，沒有請求（所以沒有路徑、查詢字串與 Cookie）；缺口還在。**它通過不代表已擋住**。哪天連線不再送到，這個測試會失敗，提醒回來更新 issue #340 與說明。只在 macOS 的 Playwright 跑過，GitHub 的 Linux 版還沒有。
- **為什麼不從學習者的程式裡拿掉 `<link>`**：只擋得到直接寫在 HTML 裡的。程式建立的、子框架裡的都會漏掉，程式拿掉時連線已經送出（量過）。做了會像是已經擋住，所以不做。

## P2：可延後但需有記錄

- （2026-12-15，PART-FAILURE，**已修正**，PR 待合併）課程頁的探索器、編輯器或檢查器各有自己的程式檔。其中一個沒有載入（網路中斷，或部署後舊檔已不在）時，整頁變成 Next 的英文錯誤頁「This page couldn’t load」，課文也看不到。420 堂課分開載入的 60 個檔案逐一拿掉，有 44 個會這樣，影響 112 堂（ML 25、DB 20、UI 15、IXD 12、SA 11、DSY 8、DL 7、GEN 5、UX 5、MIS 3、CLD 1）。修正後只有那個部分顯示中文說明與「重新整理頁面」。見 [TESTING_STATUS](TESTING_STATUS.md) 的 PART-FAILURE。仍有的限制：
  - WebKit（Safari 的核心）會記住載入失敗的預先載入檔案，重新整理也不再要，改標頭沒有用。頁面上的按鈕會先清掉這個記錄，按一次就恢復；用瀏覽器自己的重新整理，可能要兩次以上。
  - WebKit 在上方的部分縮短時，有些課（ML07、UI07）的閱讀位置會移動幾千 px，有些課（DB11）不會。頁面沒有重畫，打開的提示與焦點都還在。Chromium 與 Firefox 的位置不變。
  - 預覽的「狀態切換」很晚才失敗時，同一個練習裡已打開的提示會收合。那時練習還不能作答，所以不會遺失答案。
  - 部分本身的程式出錯時，也會顯示同一句「沒有載入成功」，錯誤內容在主控台。以前這種錯誤同樣會讓整頁消失。
  - 沒有測真機與安裝版的 Safari。
- （2026-12-15，PART-FAILURE 測試時發現，**已由 LEGEND-WRAP 修正**，`fix/legend-wrap`）SA06 與 SA20 在 320 px 寬、文字 200% 時，頁面比畫面寬 76 px。使用案例圖的符號說明有一段不能斷行的字「頭：«include»、«extend»（箭」，比畫面寬，建模編輯器與頁面跟著變寬。符號說明的每一行現在可以在自己的行內斷開（`ul.erLegend li { overflow-wrap: anywhere }`；課程頁本身的 `.lesson li` 也設了斷行方式，`ul` 讓這條規則不受樣式檔先後影響）。
- （2026-12-16，看 OPS08 的手機畫面時發現，**已修正**，ANSWER-BOXES）**手機上，DevOps 練習的表格題有些答案格在畫面外**，要先把表格往左滑才看得到。表格的第一欄（要填的值）不折行，標題長時就把答案格推出去。
  - 當時的 454 堂全部量過（320、375、390 px，文字 100% 與 200%）：只有 12 堂有 DevOps 探索器的課有這個問題。文字 100% 時 320 px 有 10 堂 80 格、390 px 有 5 堂 26 格；文字 200% 時 320 px 是 12 堂 114 格。最嚴重的是 KUB14，390 px 時 12 格有 10 格，最多超出 147 px。
  - 修正：有答案格的表格，第一欄可以折行，寬度占六成（`devops-explorer.module.css`，一條規則）。`e2e/answer-boxes.spec.ts` 檢查每一堂有這種練習的課，以後的新課也包含在內。
  - 還有一點不理想：320 px 加 200% 文字時，比欄位寬的英文單字會從中間折斷（例如 `SELECT`），但內容都看得到。
- （2026-12-16，改首頁等待文字時發現，**已修正**，和 OPS08 一起）`/islands` 在文字 200% 時頁面會水平捲動：寬 320 px 多 65 px（Chromium）與 74 px（WebKit），寬 390 px 的 WebKit 多 4 px；390 px 的 Chromium 與 100% 的文字都不會。
  - 原因是標題上方那行小字：「A WORLD OF UNDERSTANDING」和旁邊的「PROTOTYPE 02A」不能折到兩行，一起要 371–380 px。首頁沒有這個問題。`large-text.spec.ts` 只測課程頁，所以沒有發現。
  - 修正：那一行可以折行（`islands.module.css` 的 `.eyebrow`）。測試加在 `large-text.spec.ts`，320 與 390 px。390 px 只有 WebKit 會失敗，GitHub 只跑 Chromium，所以 CI 靠 320 px 抓到它。
  - 文字 100% 時只有一個改變：寬 360 px 以下的 `/islands` 高 10 px。共用這個樣式的其他頁沒有改變。
- （2026-12-15，LEGEND-WRAP 測試時發現）422 堂在 320 px 寬、文字 200% 時，另有 13 堂頁面比畫面寬。
  - **已由 NARROW-200 修正**（`fix/narrow-200`）7 堂，原因各自不同：CN01 50、CN06 6 px，封包面板的 grid 欄寬取自封包最窄能多窄，七層各加 22 px 的內距與框線；SRV11 15、PL18 46、KUB15 32 px，提醒框的標題在段落外，`.lesson p` 的斷行方式管不到，`proxy_ignore_headers`、`@Retention(RUNTIME)：` 這類長字不能斷（KUB15 的終端機紀錄在自己的框裡捲動，不是原因）；A18 14 px，數字欄位旁的標籤不能換行、欄位也不能移到下一行，被擠到 20 px 寬並推出畫面；DSY10 27 px，排序卡片的文字是 flex 列，每段文字與行內程式碼各自成一欄。
  - **已由 FE-NARROW 修正**（`fix/fe-narrow`，PR 待合併）網頁課程 6 堂：FE09 8、FE10 144、FE11 135、FE12 5、FE13 7、FE15 168 px。程式上方與編輯框上方的檔名（`components/Recommendations.tsx`）沒有可以斷行的地方，Next.js 模型的網址列也撐寬了面板。`e2e/large-text.spec.ts` 不再有預期失敗的課（TESTING_STATUS〈FE-NARROW〉）。
  - （2026-12-15，FE-NARROW 看圖時發現，**既有，未修正**）同樣在 320 px、文字 200%：頁首的「選單」兩個字會直排，超出頁首，上緣看不到。每一堂課都一樣，按鈕仍可以按。頁面沒有變寬，所以 `large-text.spec.ts` 不會失敗。
  - （2026-12-15，同上，**既有，未修正**）Next.js 模型面板的「重新載入」按鈕沒有框線與底色，任何字級都像一般文字（FE10、FE11、FE15）。
  - **已由 FE-NARROW 修正**（`fix/fe-narrow`，PR 待合併）只有桌機 Firefox 的 8 堂：F05、F06、F19、A01、SA16、AIF01 寬 95 px，DB19、CLD07 寬 23 px。原因是同一個：Firefox 的滑桿預設寬度跟著文字變大，而 `globals.css` 只有滑桿沒有寫 `min-width: 0`。CI 只用 Chromium 跑，看不到這個問題；結果以本機的 Playwright Firefox 為準，安裝版的 Firefox 沒有測（TESTING_STATUS〈FE-NARROW〉）。
- （2026-12-15，PART-FAILURE 測試時發現，**已修正**，`fix/mob13-tables`，PR 待合併）`e2e/text-tables.spec.ts` 的 MOB13 有時失敗，表格還沒有檢查就中止。是**測試工具的問題**，網站沒有錯：Playwright 的 `page.addStyleTag` 等待期間，頁面上任何一則提到 Content Security Policy 的主控台錯誤都會讓它中止，而 MOB13 的範例刻意印出這種訊息。測試改用 `e2e/browser-input.ts` 的 `addStyle`（TESTING_STATUS〈課文的表格〉）。
- **每一堂課都會下載整個終端機引擎，包含沒有終端機的課**（2026-12-15，E42 量測時確認；E1 以來就是這樣，不是 E42 造成的）。**已由 TERMINAL-LAZY 修正**（#265，main `09428dec`，已上線）：只有有終端機的頁面才下載，每一堂課的初始 JavaScript 約少 631 KB。量測記在 TESTING_STATUS〈TERMINAL-LAZY〉。
  - 原因有三個，不只原本寫的那一個：`database-lesson.tsx` 直接引入 `terminal-lesson.tsx`；`code.tsx` 與 `visualizations.tsx` 從 `schema.ts` 拿常數，而 `schema.ts` 的驗證帶進所有引擎；實驗頁 `tool-lab-page.tsx` 直接引入終端機實驗，連到 `/learn/…` 的課會預先載入它。
  - 之後要注意：課程頁的瀏覽器元件不要從 `schema.ts` 拿值（型別可以），常數放在 `page-values.ts`。實驗頁不要引入 `curriculum.module.css`，或任何會帶進它的檔案（包含 `part-boundary.tsx` 與 `hydration-gate.tsx`）：建置會把全站的樣式檔重新分組，首頁也會多下載。兩件事都由 `tests/terminal-lazy.test.ts` 擋下。
- **沒有網頁預覽、也沒有語言模型探索器的課，仍然下載它們的程式**（2026-12-15，P0 量測時發現，既有，**未修正**）。F05 的初始 JS 約 259 KB，其中約 55 KB 是 `webcode-lesson.tsx`、它的檢查工具（`src/lib/webcode/`）與 `llm-explorer.tsx`（兩個檔案 31 KB 與 24 KB，傳輸量；第二個還包含其他共用的程式）。可以用 TERMINAL-LAZY 與 P0 的做法處理；還沒有排入。
- **手機開著螢幕鍵盤執行指令，輸出在畫面外**（2026-12-16，iOS 模擬器驗收時發現；終端機課與終端機實驗頁）。**已由 TERMINAL-KEYBOARD 修正**（`fix/terminal-keyboard`，PR 待合併），見 TESTING_STATUS〈TERMINAL-KEYBOARD〉。
  - 還沒有在真機上確認；修正後只在 iOS 模擬器與替身的 `visualViewport` 看過，Android 的鍵盤沒有看過。
- **從連結進入，部分還在載入時按住它下面的按鈕，放開後沒有作用**（2026-12-16，查 CICD10 的 E2E 失敗時發現；個案練習既有，終端機與 DevOps 是 #265、#270 之後）。**已由 PRESS-KEPT 修正**（`fix/press-kept`，PR 待合併），見 TESTING_STATUS〈PRESS-KEPT〉。
  - 仍然會發生的情況：視窗比整個頁面還高，頁面捲不了那麼多（實測終端機實驗頁在視窗高 3,200 px 以上）。
  - **桌面 Firefox 的位移有時超過測試的上限**（2026-12-16，UX 線發現）。**原因已查明，是測試量得太早，不是產品的問題**（2026-12-17，`fix/press-kept-firefox`，待送 PR）：Firefox 捲到按鈕之後，下一個畫面會自己退回 1 px，沒有按任何東西也會這樣。測試改成等捲動停住再量，上限維持 1 px。見 TESTING_STATUS〈PRESS-KEPT-FIREFOX〉。
  - 未在真機驗證。
- **慢速網路下，直接開啟終端機課，終端機約晚 2.5 秒才能用**（2026-12-15，TERMINAL-LAZY 造成；本機限速模擬 1.6 Mbps、150 ms、CPU 放慢 4 倍，10 次的中位數 5.8 → 8.3 秒）。**已由 TERMINAL-PREFETCH 減少約 1.5 秒**（`perf/terminal-prefetch`，PR 待合併；8.3 → 6.7 秒）。和 TERMINAL-LAZY 之前的 5.8 秒相比仍然較晚。量測見 TESTING_STATUS〈TERMINAL-PREFETCH〉。
  - 原因：頁面較早可以操作，Next 這時預先下載連到的課（約 410 KB），和引擎搶頻寬。
  - 試過：把引擎的 preload 改成高優先序，只回到 7.9 秒。
  - 做法：只在終端機課，等引擎到了（或失敗、等了 15 秒、離開頁面）再讓側欄的課預先下載；沒有改 Next 全站的行為。代價是側欄的課晚約 2–3 秒才全部先取完。
- （2026-12-15，批次 118 量測，**先不處理**）KUB12 的逐課檢查是目前較慢的單一測試：CI 約 2.7 秒，上限 5 秒。
  - 原因：第一次檢查時要重播這一課的終端機紀錄與指標面板。本機冷啟動約 630 ms，平均花在 Kubernetes 調和的模擬，最大的單一函式只占約 10%，沒有一處可以直接改快。時間只和這一課的內容有關，不會隨課程總數變慢。
  - 建議做法：記住每份終端機紀錄的重播結果，再把檢查分成每個練習一項測試。不放寬上限，也不減少檢查。
  - 什麼時候處理：CI 超過 3.5 秒，或 KUB12 要增加內容時。
- （2026-12-12，issue #36，**2026-12-14 已修正**，等 main 的完整 E2E 連續通過後再關閉 issue）3D 地圖的 E2E 在 GitHub runner 上失敗。原因是 runner 用軟體繪圖（每秒約 7–9 格）與測試寫法，地圖本身沒有變慢，見 [TESTING_STATUS](TESTING_STATUS.md) 的 issue #36。
  - 已修正：候選頁的截圖比對、旋轉中點名牌、超時的長測試（包括 P1-32 那一項），以及 `hex-camera.spec.ts` 裡超時或接近上限的測試。
  - 轉速與每秒格數改成兩層檢查（使用者批准）：CI 驗證計算與每一格轉的角度，每秒格數與真實時間的轉速在 Mac 的顯示卡上量。CI 因此不會發現每秒格數變低，要靠 3D 相關的 PR 附上 Mac 紀錄。
  - 相關的產品行為：自動旋轉每格最多轉 50 毫秒的量，所以每秒低於 20 格的裝置會轉得比 6°/秒慢。這次沒有改。
- （2026-12-14，#226 正式站驗收時發現，**同日已修正**，`fix/text-tables`）課文裡的表格在手機上會把文字擠成一行一兩個字。
  - 原因和個案表格相同：瀏覽器可以在任何兩個中文字之間換行，欄多的表格會縮到剛好塞進框裡，不會溢出。Safari 分配欄寬的方式不同，擠得更嚴重（375 px：Chromium 338 張、WebKit 572 張，共 2,006 張）。
  - 修正後 375 px 還有 3 張（Chromium：D10、KUB08、ML20）與 6 張（WebKit：再加 DB06、MOB04、SA05）有一欄剛好兩個字寬；寬度是估算的，不再為這幾張加條件。做法與數字見 [TESTING_STATUS](TESTING_STATUS.md)〈課文的表格〉。
- （2026-12-14，看 #230 的正式站截圖時記下，**既有，未修正**）課文表格裡的程式碼，在手機上會從任意字元切開。例如 375 px 的 D02，`push_back(x)` 分成三行。#230 的規則只保證每一欄至少三個字寬（約六個英文字母），沒有改程式碼的換行方式；如果讓程式碼整段不換行，要左右捲動的表會更多，需要先量過再決定。影響的表有多少還沒有統計。
- （2026-12-14，#230 的正式站抽驗時發現，**2026-12-15 已修正，INFRA-CF-02**）每次部署後約半分鐘內，有些訪客會拿到新舊混在一起的網站。
  - 看到的情況：`wrangler deploy` 在 23:33:37 完成，之後到 23:34:03 之間的 18 項檢查有 4 項失敗。其中一頁是舊的 HTML，它要的兩個 JavaScript 檔案已經是 404；另一頁是新的 HTML，但課程的樣式沒有載入，整頁沒有排版。23:35:30 之後重跑，18 項全部通過。
  - 原因（**已證實**）：新版本要一段時間才會到達每個節點，而每一版只帶自己的雜湊檔案。HTML 與檔案由不同版本的節點回應時，檔案就會是 404，兩個方向都會發生。依據是 Cloudflare 的官方文件（[Version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)），以及 #233 部署時在正式站的紀錄：30 次讀頁有 2 次缺檔，一次是新頁面配舊檔案，一次是舊頁面配新檔案。紀錄在 SA 線的 `docs/planning/INFRA_CF_02.md` 第 6 節（兩步部署的分支 `infra/deploy-skew`，還沒合併）。
  - 影響：剛好在這段時間開頁的訪客，畫面可能沒有排版或按鈕沒有反應。`scripts/deploy/smoke.mjs` 當時是通過的：它只從一個地方問，問的是版本與頁面，不會發現這種情況。
  - **已修正的部分**：當時雜湊檔案的 404 會被 Chromium 快取一年，之後重新開頁也不會恢復。#232 起 404 不再長期快取，重新整理就能拿到正確的檔案；在那之前已經受影響的瀏覽器，由 #233 更換全部雜湊檔名來恢復。兩個 PR 都已在 2026-12-15 上線。
  - **分兩步部署**（#236、#237，2026-12-15 上線）：先放「舊的 HTML＋新舊兩版的雜湊檔案」，確認讀得到之後才換成新的 HTML。#238、#239、#240 三次有檔案改名的部署都沒有缺檔。**仍未證實**的是新舊頁面長時間來回的情況。紀錄見 [INFRA_CF_02](../planning/INFRA_CF_02.md)。正式站的抽驗仍在 `/version.json` 更新兩分鐘之後再做。
- （2026-12-14，看 CLD08 截圖時發現，**2026-12-15 已修正**，#239，main `3c47b08d`）課文裡的清單沒有編號，也沒有項目符號，有順序的步驟看不到 1、2、3。
  - 原因：Tailwind 的樣式重設把 `ol`、`ul` 的 `list-style` 設為 `none`，課文清單的樣式（`curriculum.module.css` 的 `.list`）只留了左邊 22 px 的空間，沒有把記號加回來。
  - 範圍（2026-12-15 在 409 堂逐一盤點，共 5,946 個清單）：提示、常見錯誤、參考解答等收合區塊 3,128；課文與範例 1,431（其中有順序的 350 個）；完成標準 409；網頁範例的事實 401；圖表文字版 287；練習的限制 171；檢查的項目 105；維運課程的設定與檢查 14。收合區塊裡的清單連左邊的空間都沒有。
  - 影響：項目換行之後，不容易看出哪裡是下一項。讀取內容與作答都不受影響。修正只改樣式，見 [TESTING_STATUS](TESTING_STATUS.md) 的 LIST-MARKERS。本課目錄、資料表的欄位與自帶編號的循序圖文字版刻意不加。
- （2026-12-14，#230 審查時提出，**已知限制，先不修**）課文的表格在桌機上會多出不需要的 Tab 停留點。
  - 2,006 張表裡有 655 張在手機寬度會捲動，它們的外框固定有 `tabindex="0"`、`role="region"` 與「表格：…（可左右捲動）」的名稱。寫在靜態 HTML 裡，不看實際的螢幕寬度。
  - 所以在桌機上，表格明明放得下、不需要捲動，用 Tab 移動時仍會多停一次，輔助技術讀到的「可左右捲動」也和實際不符。
  - 這樣做是因為 WebKit 沒有 `tabindex` 就不能用鍵盤捲動這些表（TESTING_STATUS〈課文的表格〉）。要修正，得在瀏覽器裡量寬度再加上或拿掉這些屬性，課程頁就要多執行一段程式。
- （2026-12-14，`fix/text-tables` 驗證時發現，**2026-12-16 已修正**，`fix/legend-narrow`，實際範圍比當時量到的大，見下面 SYS 區驗收的那一項）WebKit 把視窗從 390 px 縮到 320 px 時，練習題的題目（`legend`）沒有重新計算寬度，頁面多出 9 px 的水平捲動。
  - 直接用 320 px 載入，409 堂課都沒有溢出；手機橫放轉直放（812→375、844→390）也沒有。修正前後的建置相同。試過 `max-width: 100%` 可以避免。
- （2026-12-14，issue #36 調查時發現，**同日已修正**，`fix/label-dead-strip`）地圖上，島嶼名牌旁邊有一塊陸地沒有反應：滑鼠移上去不會點亮名牌，點下去也不會選取那座島。
  - 原因：名牌用 CSS `transform` 從海岸往外移（`.hexLabelCompact[data-side]`），但外層的透明方框留在原位，仍然接收滑鼠與觸控，擋住下面的地圖。
  - 範圍：首頁、候選頁、37 格實驗室頁，以及 `/world/cs`、`/world/ai`、`/world/sys`。桌機每座島一塊，和名牌一樣大（約 105–168 × 32 px，規劃中的島高 50 px）；手機的方框是 24 × 25 px，約一半露在外面。`/islands`、`/islands/hex`、19 格實驗室頁沒有這個問題。
  - 手機另有一個原因：網站用點擊事件的位置分辨「點」與「拖曳」。手指按在名牌旁邊時，瀏覽器會把點擊移到名牌上，網站誤判成拖曳，不選取。反過來，從名牌拖 12 px 時，地圖轉動，同時也誤選了那座島。
  - 修正與測試見 [TESTING_STATUS](TESTING_STATUS.md)〈名牌旁邊的陸地可以點了〉。
- （2026-12-14，`fix/label-dead-strip` 驗證時發現，**既有，未修正**）`e2e/regional-world.spec.ts:186`（`/world/cs?stress=glb`）在本機接近 30 秒的上限，Mac 忙的時候會逾時。
  - 它連續開四次地圖。單獨跑、軟體繪圖是 16–29 秒，修正前後的建置都一樣；同時有其他工作時，桌機與手機各失敗過一次。手機那次是等頁面載入時逾時；桌機那次的執行中途停掉，沒有留下錯誤內容。
  - GitHub 的建置沒有開啟區域地圖，所以略過它，不影響 CI。要改時應減少重複載入，不要調高上限。
- （2026-12-12，issue #36 調查時發現；**2026-12-14 已隨 ENG-MD7 修正**）網站沒有 favicon，完整版 Chrome 載入時有一個 `/favicon.ico` 404 的 console 錯誤（E2E 用的精簡版 Chromium 不請求它，所以測不到）。現在有 `public/favicon.ico`（16、32、48 px）與 `public/icon.svg`，用頁首既有的品牌圖形與強調色，沒有新的外部資源，由 `src/app/layout.tsx` 的 metadata 連結。不能放在 `src/app/`：Next.js 會替那裡的圖示建 route handler，發布檢查（`trials:preflight`）不允許任何 route handler。`tests/site-icon.test.tsx` 檢查圖形與頁首相同，`e2e/navigation.spec.ts` 檢查首頁、課程頁與 404 頁連到它，而且都載得到。
- （2026-12-12，SA09 的調查發現；**圖的部分已由 FIX-HYDRATION 在 `globals.css` 修正，HTML 元素維持原規則**，前後量測見 TESTING_STATUS〈FIX-HYDRATION〉）`src/app/globals.css` 的減少動態效果規則給每個元素 0.01 ms、所有屬性的轉場。改變之後、下一個畫面之前量位置或大小的程式（包括測試）會讀到舊的值；SVG 的方框、圓與路徑都是這樣。建模圖與 ER 圖（`.erSvg`）已在 `db-activities.module.css` 關掉，導覽列本來就自己關掉（`nav.module.css`）；其他探索器的圖表仍會晚一個畫面。學習者看不出來（一個畫面），但量幾何的測試可能偶發失敗。
  - （2026-12-16，LATE-MOVE 量測時發現，**已修正**，`fix/reduced-motion`，+0）**開啟「減少動態效果」的學習者看得出來**：手機 WebKit（Playwright 的版本，未在實機驗證）直接開課程頁時，測驗的選項先排成比較多行，載入後 0.25～0.7 秒才變回正常高度，每個選項縮 23 px，一頁累計 23～185 px，量到的 95 課裡約 65 課有。沒有開啟這個設定時沒有（IXD14、FE12、DSY04 比對過），Chromium 也沒有。修正：減少動態效果時，課程頁與列表頁的內容沒有轉場，所有頁面的 `<html>` 也沒有；首頁與地圖頁的內容維持 0.01 ms，因為名牌依賴它。見 [TESTING_STATUS](TESTING_STATUS.md)〈REDUCED-MOTION〉。
  - FIX-HYDRATION 在 `globals.css` 加一條：減少動態時，SVG（`svg` 與裡面的所有元素）的轉場時間是 `0s`。圖裡的方框、圓與線改變之後立刻到位，不再產生轉場。動畫與其他規則沒有改。`.erSvg` 自己的規則保留（現在多餘，但無害）。
  - HTML 元素仍是 0.01 ms。原本把所有元素統一改成 `0s`，但完整 E2E 發現 3D 候選頁的 D.3-5b（「旋轉中點名牌」那一步）因此失敗，main 通過（兩個建置各跑兩次，結果相同）。原因：地圖旋轉時島名牌每個畫面都被移動，0.01 ms 的轉場讓它每兩個畫面才移動一次（相鄰畫面位置相同：main 89 組中 45 組，統一改成 0s 之後 0 組）。Playwright 只點連續兩個畫面位置相同的元素，所以那一步只在舊規則下點得到。
  - 統一改成 0s 時，名牌每個畫面都跟著島移動，對學習者比較順；但要讓 D.3-5b 改成點移動中的名牌（例如在名牌當下的位置按滑鼠），那是 3D 那一條線的測試，不在 FIX-HYDRATION 的範圍。要不要統一，由 3D 線或 coordinator 決定。

- （2026-12-11，UX-1 看截圖時發現，**已由 FIX-MATRIX 修正**，`fix/matrix-feedback`）有些個案的矩陣練習會透露答案：檢查的訊息寫出空白格在哪一欄，或練習上方「檢查的規則」的文字寫出哪一格填什麼。18 個矩陣練習逐一看過，9 堂需要改（UI15、IXD14、CLD01、DSY06、IXD02、DSY07、DSY12、CLD05、DSY05）。做法與驗證見 [TESTING_STATUS](TESTING_STATUS.md) 的 FIX-MATRIX。
  - （**已由 FIX-ORDER 修正**，`fix/order-lists`）按「檢查」之後，沒有被任何規則點名的列會變成綠框，空白的列因此看起來像已經答對，例如 IXD14 的「門市清單」。現在整題還沒通過時，整列空白又沒有被點名的列寫「未作答」，不標成通過。訊息照舊點名有問題的列，所以沒有被點名的空白列仍分得出來；這是回饋本來的內容，不改。
- （2026-12-11，**已由 FIX-ORDER 修正**，`fix/order-lists`）SA06、IXD09、IXD12、DSY08 的排序練習，上方情境的清單就照正確的順序列，照抄就能通過。四堂的清單打散，並加測試涵蓋每一個排序練習。SA06 第三個練習的類別仍依序列出五個步驟：它排在排序題之後，依序列才好用，保留。

- （2026-12-08，MIS-3 的完整 E2E 發現，**既有行為，未修正**）`e2e/regional-world.spec.ts` 的「`/world/cs?stress=glb`」（每座島放替身模型的效能測試，桌機與手機）在六個 worker 同時跑七個 spec 時，3D 場景 30 秒內沒有就緒而逾時。
  - 不是 MIS-3 造成的：沒有該批的 main `1b5cd51` 以同一組 spec、同樣的 worker 數也是這兩項失敗；這個測試單獨以 6 個 worker 各重複 6 次，兩邊都 12 passed；regional-world 整份以 2 個 worker 重跑 42 passed／8 skipped（見 [TESTING_STATUS](TESTING_STATUS.md) 的 MIS-3）。
  - 學習者不受影響：區域 3D 世界只在旗標建置（`LOGIC_ISLAND_REGIONAL_WORLD=1`），Production 沒有這個頁面；`?stress=glb` 是審查用的參數（P1-37）。
  - 處理：不放寬 30 秒的上限、不略過；3D 與 GLB 的壓力測試和其他重的 spec 分開跑，並記錄 worker 數。若在獨立一組裡也逾時，就是真的回歸，算發布的阻擋項。另外追蹤的 #36（D.3-5c、D.3-6d）是不同的問題，不要合在一起。

- （2026-12-08，IXD 最終驗收時發現，**既有行為，未修正**）島嶼的完成訊息只看已發布的課。`IslandProgress`（`src/components/curriculum/progress.tsx`）收到的課程清單只有已發布的課，所以只開放一部分的島，讀者學完已發布的課就會看到「〇〇島全部完成！」，其實還有規劃中的課沒有開放。
  - 出現的地方：課綱目錄每座島的卡片「我的進度」，以及每堂課的「學習進度」。
  - 目前受影響的島（已發布／藍圖）：系統分析島 6／20、資訊管理島 5／20、大型語言模型島 3／25、生成式 AI 島 2／20。互動設計島在 IXD-1a 到 IXD-3 期間（13／14）也是這樣，IXD-4 之後 14／14，不再受影響。
  - 「全部課程：N 堂課全部完成！」的 N 是已發布的堂數，說法正確，不受影響。
  - 課程頁的訊息至少從 2026-11-10 的公開快照（`c88dfed`）就有，目錄卡片的訊息由 `a8f5917`（2026-11-12）加入。修正是共用元件的改動（例如只開放一部分的島改成「已發布的課全部完成」），不在 IXD 課程的範圍內，另外處理。
  - **2026-12-08 已修正**（`progress/island-open-lessons`）：分成三個數字——已發布的堂數、藍圖的總堂數、讀者完成的堂數。
    - 進度條與「已完成 n／m 堂」的分母仍是**已發布**的堂數（學習進度），規劃中的課不算進分母，另外以「另有 k 堂規劃中」顯示（發布進度）。
    - 已發布的課都完成、但還有規劃中的課：顯示「已完成所有目前開放的課程」與「還有 k 堂規劃中，開放後再繼續」。
    - 「〇〇島全部完成！」只在整座島的藍圖都已發布而且都完成時出現；「全部課程：N 堂課全部完成！」同樣只在全站沒有規劃中的課時出現。
    - 沒有已發布課程的島顯示「尚未開放課程」與規劃中的堂數。
    - 規劃中的堂數由 `unopenedCount()`（`src/content/world/catalog.ts`）從課程登錄表算出，沒有寫死；狀態由 `islandProgressState()`（`src/lib/progress.ts`）決定。學習紀錄的格式與儲存沒有改。
    - 涵蓋的地方：課綱目錄的全站進度、每座島的卡片與段落、每堂課的「學習進度」、首頁與區域地圖的島嶼科目面板。測試：`tests/progress.test.ts`、`tests/island-progress-dom.test.tsx`、`e2e/curriculum.spec.ts`、`e2e/regional-world.spec.ts`（旗標建置）。
- （2026-12-06，產品負責人決定；**2026-12-09 已解決**，MIS-BPMN 批次 84，MIS0 §18：MIS04、MIS08 升為 1.1.0，各有 BPMN 範例圖與建圖練習）MIS04、MIS08 先以步驟表（泳道欄位）、排序與決策表發布，課文說明 BPMN 圖之後補上。待 model-diagram 的 MD2（BPMN 子集）完成後，替兩堂課加上 BPMN 練習並升為 1.1.0；見 `docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md` §9.1a。**2026-12-09**：MD2 已建好（`md2/flow-engine`，SA0 §19）；兩堂課的 BPMN 練習與 1.1.0 還沒有做，是 SA07 之後的另一個批次。
- （2026-12-09，MD2 的已知限制，**不是錯誤**，見 `docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md` §19.8）同一張 BPMN 圖裡同名的元素只能畫一次（`model.duplicate`），兩個結束事件或兩個閘道要取不同的名字；分層排版只求確定，不保證線不交叉，文字版是權威；包容與事件閘道、子流程、資料字典的拆分都不在子集裡。
- （2026-12-08，跨瀏覽器驗收，**未修正**）WebKit 的其他差異（`docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §4.2、§4.3）：
  - RWD10 的 `sizes` 練習在改變寬度之後，WebKit 選到的圖片和 Chromium 不同，參考解答不通過。**已修正**（2026-12-21），見 P1-51。
  - UI07 的常見錯誤（`keep-all`）在 WebKit 會通過，也就是這個錯誤在 WebKit 抓不到。WEB13 的常見錯誤（`keydown` 沒有檢查 `event.key`）原本也是，原因是焦點，FIX-FOCUS 之後抓得到了。
  - macOS 的鍵盤慣例：從文字欄位按 Tab 會跳過按鈕，按一下按鈕不會讓它取得焦點。WEB02、D05、A11／A12、UI12 與兩個綜合專題的「重來」測試因此在 WebKit 失敗；不是產品缺陷，但頁面不要依賴「按一下按鈕之後焦點在按鈕上」。D05、A11／A12 的步驟控制標示了方向鍵，所以 2026-12-23 改由產品修正（P1-61）。
  - 沒有分類：MOB04 的指標步驟與 MOB09 的 Service Worker 模擬只在 `mobile-webkit` 失敗或逾時，需要重現。2026-12-09 的第二次執行（`CROSS_BROWSER_ACCEPTANCE.md` §6.4）：MOB09 仍逾時；MOB04 通過，但前兩次都失敗，仍算沒有分類，不算修好。
  - 沒有驗證：練習的程式載入失敗時 WebKit 的行為（測試的故障注入在 WebKit 沒有生效）；真機與輔助科技。Firefox 在沙箱裡的啟動方式見 `CROSS_BROWSER_ACCEPTANCE.md` §7.1，web-code 課的結果見同一份 §8。
- （2026-12-09，跨瀏覽器第二次執行發現；**練習與觀念測驗已由 FIX-HYDRATION 修正，範例、視覺化與「我已讀完本課內容」已由 FIX-LOAD-GATES 修正**）水合之前的操作會遺失（`docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §6.5）。
  - 視覺化的「自己試試」欄位與 web-code 練習的「檢查」鈕在頁面水合之前就可以操作，水合之後不算數。
  - A08：在水合之前填入的資料被預設值蓋掉，結果是用預設資料算的。
  - FE01：手機 WebKit 的 5 次探測（每次全新的 context）中，有 2 次載入後立刻按「檢查」，15 秒內沒有結果。
  - SA06（2026-12-12，#189 的 Production 驗收，Chromium 的 iPhone 13 模擬）：建圖練習按「檢查」後沒有結果，108 項中只有這一項，**原因沒有證實**。同一項重跑 8 次、另外按 13 次都正常；把程式延後 3 秒載入，水合之前按一次就會出現同樣的症狀，再按一次就正常。
  - 網路慢或手機慢的學習者會遇到；Chromium 桌機通常水合得夠快，看不出來。
  - 個案練習板已經以 MIS-3a 的做法處理（程式載入前控制項停用並說明原因）。
  - FIX-HYDRATION（2026-12-12）：每一種練習（web-code、設計面板、建圖編輯器、SQL、ER、正規化、交易、維運、網路、終端機、LLM、ML、DevOps）比照處理，共用 `src/components/curriculum/hydration-gate.tsx`；觀念測驗保留每題一個 fieldset 的結構，每題與「提交答案」各自停用並說明。在 jsdom 裡證實：水合之前打進 web-code 編輯器的文字，水合時被換回起始內容（沒有錯誤訊息），所以 FE15 在 `load` 之後立刻填入的參考解答會被當成起始內容檢查。
  - ML 探索器（2026-12-12，ML18 的 PR）：ML01–ML18 的所有探索器比照處理，見 `docs/curriculum/ML7C_PCA_EXPLORER.md` §3。
  - FIX-LOAD-GATES（2026-12-12，第二個 PR）：範例的編輯器、設計面板、SQL、視覺化與 ML 以外的探索器，以及「我已讀完本課內容」，在水合之前停用。共用 `hydration-gate.tsx` 的 `LoadingGate`，沒有逐課修改。一頁只有一則給朗讀工具的說明（`PageLoadingNote`），不佔位。修正前的實測：編輯器打的字被換回起始內容；選單、滑桿、核取方塊與欄位顯示新的選擇，頁面卻用舊的值計算（例如 SA17 的天數顯示 4，總工期用 3 算）；按鈕按下沒有作用，也不會補做。分類、數字與證據見 TESTING_STATUS〈FIX-LOAD-GATES〉。
  - **仍然存在的限制**（coordinator 2026-12-12 決定不停用）：語言分頁、「複製」、預覽寬度、步驟按鈕、網路訊息、資料存取的做法、交易時間軸，在水合之前看起來可以按，按下去沒有作用，要再按一次。它們不會遺失資料，畫面也不會說已經完成。其中「複製」早按時沒有寫入剪貼簿，也不會顯示「已複製」，學習者貼上時會拿到之前的內容。側欄、選單與主題切換同樣不停用。
    - 2026-12-16 的量測（DB16「往返模擬器」，電腦同時開 8 個瀏覽器）：載入後馬上按「N+1」，手機 WebKit 400 次有 2 次沒有反應，手機 Chromium 400 次 0 次。那 2 次的點按都落在按鈕上，但是按鈕還沒有 React 的事件（水合之前），所以是這項限制，不是 CLICK-LOST 的位移。`db-activities-f1d.spec.ts` 的「往返序列」因此在 WebKit 偶爾失敗（CI 只跑 Chromium）。測試沒有改。
  - （FIX-HYDRATION 量測時發現，**既有，未修正**；coordinator 2026-12-12 決定不放進 FIX-LOAD-GATES）FE15 在手機載入時，範例區（範例的說明、「瀏覽器建立的 DOM 樹」「事實」「動手改這個範例」）偶爾讓版面位移 0.26～0.50（main 20 次中 5 次），每次也有 0.018。和水合說明無關。量測見 TESTING_STATUS〈FIX-HYDRATION〉。
    - 另一個證據（2026-12-12，手機 WebKit，MOB09）：載入約 0.6 秒時，上方的預覽還在長到最後的高度，頁面的捲動位置從 33,412 變成 33,496 px；同一時刻對準「檢查」的一下落在 84 px 之外的 sw.js 編輯器，檢查沒有開始。13 次中 1 次（另外 12 次，修正前後的建置各 6 次，都正常）。學習者在載入的第一秒點按也可能點到旁邊。
    - 2026-12-14，手機 WebKit，電腦同時跑很多測試時：WEB03 與 FE09 也各出現一次「按了檢查卻沒有開始」。WEB03 單獨重複 40 次再出現 1 次，追蹤檔顯示點按在開始載入後約 0.7 秒（頁面載入完成後約 0.5 秒）。已編為 **CLICK-LOST**。2026-12-15 記錄 120 次點按後確認和上一項是同一個原因：7 次沒有開始（都在 WEB03），每次都是按下時在「檢查」上，15～31 毫秒後放開時，上方的預覽已經長高，按鈕往下移了 630～1,200 px，放開落在別的元素，所以瀏覽器沒有對按鈕送出點按。
    - **CLICK-LOST 的兩個來源與現況**（2026-12-15）：
      - **A：載入說明消失，下面的內容往上移**（每一堂課都有；Chromium、WebKit 與 Firefox 都會發生）。已由 #240 修正並合併，見 TESTING_STATUS〈CLICK-LOST-A〉。
      - **B：網頁課程的預覽載入後長高**（95 堂）。`fix/preview-heights` 已修正，等合併，見 TESTING_STATUS〈CLICK-LOST-B〉與 [CLICK_LOST_B_PLAN](../planning/CLICK_LOST_B_PLAN.md)。上面 MOB09、WEB03 與 FE09 的三筆紀錄都屬於 B。
        - （2026-12-16，LATE-MOVE 量測時發現，**既有，未修正**；個案練習的載入屬於 SA 線）**直接開網址時，WebKit 會先畫出「練習正在載入…」，再換上個案練習**，下面的內容往下移 590～6,500 px。伺服器把個案的 HTML 排在頁面後面，React 再把它放回原位；`case-lazy.tsx` 說這在第一次繪製之前完成，Chromium 幾乎都是（95 課只有 DSY08 一次例外），WebKit 不一定：95 課中手機 18 課、桌機 12 課先畫出說明，量 7 課都在第一次繪製後 38～107 ms 換好。那時按鈕還沒有啟用，幾乎不可能按得到，所以沒有當成 CLICK-LOST；`preview-heights.spec.ts` 從個案就位之後才開始量。慢速網路（Chromium，1.6 Mbps、150 ms、CPU 放慢 4 倍）最久的是 UI15，第一次繪製後約 0.35 秒。未在實機驗證。
        - （2026-12-16，LATE-MOVE 量測時發現，**已修正**，`fix/steady-requests`，+0）**每 10 秒輪詢的範例會一直推動下面的內容**：每次回應在「網路請求」多一行。手機 Chromium 開著一分鐘：MOB10 累計 236 px、MOB13 189 px、MOB01 47 px（兩次後停止），每次 23～48 px。按鈕不會在載入時移動，但是剛好在那一刻按下可能落空。現在這種頁面的「網路請求」從第一行起就是固定高度（約五行），更多的在裡面捲動，見 TESTING_STATUS〈STEADY-REQUESTS〉。<br>仍然存在的限制：只認得有模擬伺服器、而且程式裡有 `setInterval` 的頁面；學習者把範例改成用 `setTimeout` 一直重複詢問時，清單照舊變長。<br>**原因未證實的一次失敗**：開發途中，手機 WebKit 按 MOB10 的「動手改這個範例」之後編輯器沒有出現（3 次中 1 次，當時預留的高度還是舊值）。之後同一個動作重複 190 次都正常，把預留高度改回舊值也沒有重現。
        - （2026-12-16，SA 線回報，正式站 `e59d6d77` 量到，**coordinator 決定不修**）WEB10「最後一行執行完了」的範例，約 2.6 秒後主控台多印一行，同一個預覽區塊裡的「瀏覽器建立的 DOM 樹」下移 21 px。手機 WebKit 與手機 Chromium 相同，不是 WebKit 專屬。在 22 px 上限內，而且區塊下面的內容與按鈕都不動。
        - 仍然存在的限制：學習者把頁面改得比預留的長時，預覽下面的內容（包括範例的「執行」「還原」）照樣往下移；只放大文字（200%）時，每個預覽都比預留的高，會移動差額；Firefox 沒有量，可能差幾個到幾十個 px。真機與 iOS Safari 沒有測。
  - 測試不改成等待水合，否則會蓋住這個缺口；練習修好之後，Playwright 的 `fill`、`click` 會等控制項可以用，這是產品的行為（學習者也要等）。WebKit 的 WEB15、FE01 這一步的結果見 TESTING_STATUS〈FIX-HYDRATION〉；A08–A10 已由 FIX-LOAD-GATES 處理。
- （2026-12-16，SYS 區驗收的準備工作發現，原有的問題，**已修正**，`fix/legend-narrow`，+0）**WebKit：頁面載入之後變窄，題目的標題留著舊的寬度**，頁面可能左右捲動。
  - 範圍（2026-12-16 在 456 堂逐一量，667→375、568→320、390→320 px）：88 堂的標題比外框寬，其中 65 堂的頁面會左右捲動，最多 286 px。SA 19、MIS 18、UX 15、IXD 14、DSY 12、UI 5、CLD 5。Chromium 沒有。在 Playwright 的手機 WebKit 量到，**未在實機驗證**。
  - 原因：`fieldset` 用 `display: grid` 時，WebKit 不重算 `legend` 的寬度；`flex` 與 `block` 會。不含本站程式的最小頁面也一樣。只給 `legend` 加 `max-width: 100%` 沒有用：72 次變窄仍有 21 次失敗（什麼都不改是 19 次），所以 2026-12-14 記的「可以避免」不成立。
  - 修正：全站沒有任何有標題的 `fieldset` 用 `grid`，見 [TESTING_STATUS](TESTING_STATUS.md)〈LEGEND-NARROW〉。
- （2026-12-16，CLD15 的回歸測試發現，main `76cd7b93` 也一樣，**未修正**）`e2e/curriculum.spec.ts` 在 Chromium 以外有固定的失敗，CI 只跑 Chromium，所以沒有擋住：
  - WebKit 2 項（D05、A11 與 A12）：**瀏覽器的差異**。在 WebKit 用滑鼠按「下一步」之後，焦點不在按鈕上，接著按方向鍵不會換步驟；用 Tab 移到按鈕再按方向鍵就正常。
  - WebKit 與 Firefox 各 1 項（第 301 堂起的整批檢查；2026-12-16 再跑一次，WebKit 這項通過、Firefox 仍失敗）：**測試環境的問題**。頁面還在載入就換到下一頁，瀏覽器把取消的請求寫成主控台錯誤；Firefox 另有一則是課程的沙盒擋下字幕檔。
    - （2026-12-16，`ci/isolation-browsers`，PR 待合併）Firefox 這一項其實有兩則訊息：WEB03 範例影片的字幕檔被預覽的沙盒擋下，每次都有，和換頁無關；`NS_BINDING_ABORTED` 出自 Playwright 放進 Worker 的程式，是換頁打斷 Worker 造成的。前者加一條記錄規則（`e2e/engine-noise.ts`，會寫在測試報告上），只認沙盒框、`tour.zh.vtt` 這一支檔案與這一種訊息；其他檔案、其他訊息照樣失敗，單元測試也確認只有 WEB03 用到這個檔名。後者在 Chromium 以外改成等該頁的要求都有結果再換頁：WebKit 8 組全部通過，Firefox 由每次都有降到 38 組中 3 組。剩下的原因：FE04、FE05、FE06、FE11 等課的 TypeScript 檢查程式，在要求都結束之後、開始換頁的 1～21 毫秒內才啟動，接著被換頁打斷。訊息出自 Playwright 放進 Worker 的程式，不是網站的錯誤，所以另加一條窄規則：只限 Firefox、只在換頁期間、只認出自 `chrome://juggler/…/WorkerMain.js` 的這一種訊息，每次都寫進測試報告。沒有在換頁、或出自別的程式，照樣失敗。加上規則之後，Firefox 整批檢查 4 輪（單一 worker）32 組全部通過，但這則訊息一次都沒有出現；另外三種故意打斷 Worker 的作法（共 308 次換頁）也沒有逼出來。後來在 `security/webrtc-isolation` 用一個沒有本站程式的頁面重現了這則訊息，規則已在瀏覽器裡驗證（`e2e/engine-noise.spec.ts`，見 TESTING_STATUS〈WEBRTC-ISOLATION〉）。規則如果認不到，結果是測試失敗，不會把錯誤藏起來。
    - **WEB03 的範例影片在任何瀏覽器都不會播放，也沒有字幕**（產品限制，不是 Firefox 或 WebKit 才有）：`tour.mp4`、`tour.zh.vtt` 是假設的檔名，網站上沒有這些檔案，預覽也不能連網。課文、範例說明與練習題都已寫明「載不進來是正常的」，檢查只看標記，所以課文不用改，也不為它放寬沙盒。依據是課程內容、`public/` 與預覽的 CSP，沒有另外在瀏覽器播放。
- （2026-12-16，CLD14 發現，**已修正**，`fix/choice-width`，+0）**單選鈕或勾選框被拉寬**：`globals.css` 讓滑桿以外的每一個 `input` 寬 100%，沒有自己定寬度的單選鈕與勾選框跟著變寬。原本寫 49 堂，重新量是 **28 堂、147 個**（手機 37～235 px、桌機最多 703 px）；其他 19 堂只是高 35 px，寬度正常，另外 2 堂已在 CLD14 的 PR 修好。名單、修正前後的寬度與測試見 TESTING_STATUS〈WIDE-CHOICES〉。iOS、Windows 與 Android 未驗證。
- （2026-12-12，#210 合併後 main 的 E2E 發現，`fix/check-turns`）（**2026-12-14 已解決**，coordinator 依 main 的完整 E2E〔run 49253604710，`afc47a72`〕與正式站驗收標記，見 TESTING_STATUS〈FIX-CHECK-TURNS〉）**FE15 第五關的「檢查」在 E2E 逾時，答案是正確的**（`preview-focus.spec.ts`，CPU 降速 6 倍，GitHub）。
  - 直接原因在測試：它用 `expect(…).toBeVisible()` 等結果，Playwright 1.64.1 在條件成立之前，每看一次就替整頁做一份無障礙快照，用的是檢查也需要的那條執行緒。GitHub 上改用 `waitFor` 的同一項測試，桌機與手機各 16 次全部通過，修正前的程式也是。證據在 TESTING_STATUS〈FIX-CHECK-TURNS〉。
  - 查的時候找到真的問題，都已修正：慢的裝置上，課程自己的測試用完真實時間（每個 2 秒、全部 4 秒）會被算成「失敗」，正確答案因此「還沒通過」，要求「測試抓到錯誤」的項目則被算成抓到；檢查時頁面上的其他預覽仍在載入，佔掉檢查的時間（本機降速 30 倍，5 次中 2 次逾時）；學習者自己的程式把工作用 `MessageChannel` 切成小段、做了約 1 秒以上時，會被誤判為「等不到」。
  - 現在逾時一律寫「沒有檢查完」，不算通過也不算未通過。所有上限都沒有調高。
  - 仍然存在的限制：裝置慢到第一輪超過 6 秒時，正確的答案仍然檢查不完（本機約降速 20 倍並同時被整頁快照佔用時）；訊息會說明原因，可以再按一次。
- （2026-12-12，FIX-LOAD-GATES 發現，**既有的脆弱處，未修正**）**樣式表的先後由 import 的順序決定**：例如 `webcode-lesson.module.css` 的 `.diagnostics p`（外距 0）和 `curriculum.module.css` 的 `.block p`（外距 10 px）權重相同，後載入的那一份勝出。Next.js（Turbopack）把全站的 import 合成一個順序，所以在一個元件檔把 `./hydration-gate`（會載入 `curriculum.module.css`）放到 `./gantt`（自己也有樣式表）之前，就讓 89 堂 web-code 課的版面改變（編譯器的「沒有型別錯誤。」外距從 0 變成 10 px，練習多 4 px），類型檢查與單元測試都看不出來。這是新舊兩個建置逐頁比對位置時發現的。
  - 現在的做法：新的 import 放在 `./curriculum.module.css` 的正上方，順序就不變；`e2e/load-gates.spec.ts` 有一項在瀏覽器量 FE13 的外距，順序顛倒時會失敗。完整 E2E 只在 main 的 push 執行，所以改到元件 import 的 PR 要在本機跑這一項。
  - 根本的做法（沒有做）：讓 web-code 自己的規則不靠先後勝出，例如提高選擇器的權重或使用 `@layer`。
- （2026-12-12，FIX-HYDRATION 的完整 E2E 與驗收發現，**2026-12-12 已由 FIX-FOCUS 修正**）**預覽在背景跑測試時把鍵盤焦點拿走，學習者打的字或按的鍵進到預覽裡**：課程頁上有測試檔的 web-code 預覽（FE 的「測試頁面」等），在載入後、按「檢查」之後與按「執行」之後，會在自己的框架裡跑元件測試；本站自己的 `userEvent`（`src/lib/webcode/tests-frame.ts` 的 `clickOn`、`selectOptions`、`tab`）與檢查的動作（`harness.ts` 的 `tab`、`click`、`input`、`select`、`check`）呼叫元素的 `focus()`，Chromium 因此把整個頁面的焦點移進那個框架，課程頁上原本有焦點的編輯器、選項或按鈕失去焦點。
  - 影響：學習者正在打的字、按的空白鍵與 Enter 送進看不見的預覽，沒有任何訊息；用鍵盤操作的人焦點跳走。
  - 證據（Chromium，同一台機器，兩個建置）：FE12 第一個練習照 E2E 的步驟（檢查起始內容、等結果、填入參考解答、再檢查），main 的建置 50 次中 5 次填入後編輯器立刻變回起始內容（編輯器是同一個 DOM 節點，不是重新掛載），結果是「還沒通過」；本分支 50 次中 1 次（次數太少，不能說有差別）。同一流程 40 次，每一次頁面都失去焦點，14 次填入之後焦點在別的練習的預覽裡（「測試替身與模擬伺服器」「替折扣碼表單寫元件測試」「改版之後：依 class 與依角色的測試」）。FE15 載入之後用鍵盤作答觀念測驗：main 的建置 6 次中 2 次有一題沒選到，焦點在「第五關的成果：書評規則與購物車徽章的測試」的預覽裡（載入後約 1.1～1.3 秒）。
  - 「檢查」本身也會：FE15 在手機尺寸、CPU 降速 6 倍，用鍵盤按「檢查」，4 次中 2 次 Enter 沒有到達課程頁（那時預覽正拿著焦點，每次約 0.2 秒），沒有開始檢查；開始檢查的 2 次，檢查用的框架各拿走焦點 6 次，之後焦點停在頁面開頭，鍵盤操作的人失去原本的位置。
  - 也會捲動整頁（Chromium；FIX-FOCUS 的驗證發現 Firefox 也會：FE12 10,401 px、FE15 20,736 px）：框架裡的 `focus()` 會把框架外的課程頁一起捲過去。在 main 的建置上，開啟 FE15 後約 0.9 秒，頁面自己從頂端捲到 20,761 px（桌機）、36,752 px（手機）；FE12 是 10,341、19,297 px。學習者還沒開始讀，就已經在後面的預覽。
  - 這就是 `webcode-lessons.spec.ts` 的 FE12 在 GitHub 完整 E2E 偶發失敗（TEST-COVERAGE 第 54 列）的原因，不是等待時間不夠：FIX-HYDRATION 的完整 E2E 裡它等滿 18 秒仍失敗，失敗時編輯器裡是起始內容。
  - 修正（共用層，沒有改任何課程）：學習者不在框架裡的時候，頁面移動的焦點只留在框架裡（`src/lib/webcode/focus-frame.ts`），頁面的 `:focus*` 規則照著套用（`widen-frame.ts`，和 W17 共用）；學習者自己進入預覽之後用瀏覽器自己的焦點。沒有禁止 `focus`、沒有強制 `blur`、沒有固定延遲，也沒有攔截按鍵。行為與限制見 WEB0 §8，驗證見 TESTING_STATUS 的 FIX-FOCUS。
- （2026-12-12，FIX-FOCUS 的 Firefox 驗證發現，**既有，未修正**）4 堂 web-code 課在 Firefox（Playwright 的建置，引擎層級）的檢查和 Chromium 不同，修正前後都一樣，和焦點無關：
  - 改變寬度之後媒體查詢晚一步：RWD07（699 px 仍套用 `min-width: 700px`）、RWD09（600 px 時字級還是舊的）、RWD11（`rwd11-ex-reflow` 的另一張表格，**參考解答不通過**，學習者在 Firefox 會卡住）。要先確認是不是 `resize` 步驟在 Firefox 等得不夠，再決定修 harness 或檢查。
  - MOB06 的範例：`env(safe-area-inset-bottom, 0px)` 在 Firefox 計算後是 `0.0px`，檢查要的是 `0px`。
  - WEB03 的字幕檔（`/curriculum/tour.zh.vtt`）在沙箱預覽裡被 Firefox 擋下，主控台有一則安全訊息；修正前後都一樣，檢查的結果不受影響。
- （2026-12-12，FIX-FOCUS 的 WebKit 驗證發現，**既有，未修正**）預覽不在畫面裡的時候，WebKit 會放慢框架的計時器：FE15 第五關按「檢查」通過之後，旁邊預覽的「測試結果」寫 5 個測試中 1 個失敗（`still running after 2000 ms of real time`），學習者會看到檢查通過、預覽卻說失敗。把預覽捲進畫面再按「執行」就是 5 個都通過（修正後 8／8；修正前因為焦點仍是 1 個失敗）。檢查本身的框架不受影響。要決定的是等待方式（`tests-frame.ts` 以 0 毫秒計時器逐步前進）或時限怎麼算，不能只把時限加長。
- （2026-12-09，跨瀏覽器第二次執行發現，**既有，未修正**；2026-12-16 找到原因，試過的修正不採用，維持現狀）首頁按「AI 人工智慧群島」到 `/regions/ai` 偶爾要 3.7–4.5 秒（`CROSS_BROWSER_ACCEPTANCE.md` §6.4）。
  - 量測：Chromium 桌機 34 次中有 5 次，手機 6 次都正常；`navigation.spec` 的「AI 群島入口」在執行 C 的桌機與手機因此超過 5 秒而失敗（執行 A 通過）。
  - 不是伺服器：`/regions/ai` 的請求都在約 90 ms 內完成（CDN `HIT`），主執行緒也沒有忙。
  - 慢的時候，首頁自己的 script chunk 還在載入；當時推測導覽在等其中一個。**這個推測不對**，原因見下一項。
  - 測試的等待時間不加長。
  - **原因**（2026-12-15）：首頁的 3D 地圖畫第一張時，頁面停下來等著色器編譯與繪圖，這段時間不回應。按下的連結沒有遺失，要等停頓結束才開啟。讓地圖無法繪圖後再按，8 次都在 40 ms 內換頁。
  - **影響**：
    - 有顯示卡（M6 Mac，Chromium）：第一次造訪停頓合計 0.9–1.4 秒，之後再來幾乎不停。「第一次」多半是模擬的，另外在已安裝的 Chrome 自然發生過一次（1.18 秒）。
    - 沒有顯示卡、由處理器繪圖（例如測試用的 Chromium）：每次造訪都停。電腦空閒時最長一次約 1.0 秒、合計約 1.6 秒，負載高時更久，所以 5 秒上限的 E2E 偶爾會失敗。
    - 停頓時畫面原本寫著「準備 3D 場景中 · 清單導航隨時可用」，這句話在停頓的那 1–2 秒不成立。已改成「也可以用清單導航」（`fix/home-map-waiting-text`，和 OPS07 一起合併）。停頓本身沒有變。
    - Windows、Linux、手機真機、Safari 與 Firefox 都沒有量過。
  - **試過、不採用的做法**（2026-12-16，`a66186e6`）：先在背景編譯，再讓每一種著色器各畫一個像素、一次一種，最後才畫整張。和起點 `7f70e31c` 用同一種靜態站交錯比較，軟體繪圖，每格 10 次，旗標開與關 × 桌機與手機，中位數：

    | 項目 | main | 試作 |
    |---|---|---|
    | 最長一次停頓 | 1.03–1.05 秒 | 0.42–0.49 秒 |
    | 按下到開啟 | 1.58–1.67 秒 | 0.08–0.11 秒 |
    | 地圖出現 | 1.51–1.54 秒 | **2.10–2.17 秒** |
    | 名牌出現 | 1.52–1.56 秒 | **1.67–1.69 秒** |

    - 取捨：停頓減半、按下去幾乎立刻有反應，但地圖晚約 0.6 秒（40 組比較都是），名牌晚約 0.15 秒（40 組中 38 組）。事先定好的條件是地圖與名牌不能比 main 晚，所以不合併。
    - **只量了軟體繪圖**。這個做法沒有量過真實的 GPU，也沒有重做四個同時執行與完成後的逐像素比對。
    - 更早的一版（背景編譯完一次畫整張）在顯示卡上把第一次造訪的停頓降到 0.3–0.6 秒，但軟體繪圖時最長停頓沒有穩定變短，開了世界地圖旗標的手機版面還有一次停約 7 秒。
    - 程式留在本機分支 `fix/home-map-first-picture`（`a66186e6`，沒有推送，不要刪除）。重新考慮時，先在真實 GPU 上量這四項，再決定要不要接受地圖晚出現。
- （2026-12-12，FIX-SELECT 量測時發現，**既有，未修正**）`/learn` 的 4 頁有 11 個選單，手機（390 px）上的字級小於 16 px，Chromium、Firefox、WebKit（Playwright）都一樣：`/learn/array` 2 個、`/learn/bfs` 1 個是 12 px；`/learn/css-grid-playground` 3 個、`/learn/flexbox-playground` 5 個是 13 px。
  - #163 的 16 px 規則與檢查（`e2e/phone-controls.spec.ts`）只涵蓋課程頁，不含 `/learn`。另開任務處理。
- （2026-12-12，SA-5 校對時發現，**已發布的課，未修正**）建模課裡兩處把「本課的規則」說成記法的規定，不影響檢查的結果：
  - SA08 第 194 行的表把「繼承與實作不會連到列舉」列為 UML 的規定；UML 其實允許一個列舉繼承另一個列舉，這是本課的子集。
  - `model.duplicate`（同名的元素只畫一次）在 SA07 的 BPMN、DFD 與 SA08 的類別圖顯示成記法的規定，但 BPMN 與 DFD 都允許同名。活動圖（SA10）已經改標為本課的規則（SA0 §25.2），其他記法要改的話會動到已發布的頁面。
- （2026-12-12，SA-5 發現，**未修正**）活動圖與 BPMN 圖上，同一個元素有兩條以上回頭的線時，線上的文字可能靠得太近（間距 14 px）。現有的課沒有這樣的圖。
- （2026-12-12，MIS-4b 校對時發現，**MIS-5 已修正**，MIS0 §22.1）分類題的項目依類別分組，看位置就猜得到答案。
  - 練習板照 `items` 的順序列出項目；許多課的 `items` 是參考答案的順序，同一類的項目連在一起。
  - 全站 146 個分類題裡有 47 個完全分組：SA 4、MIS 18（MIS02–MIS16）、UI 6、IXD 8、DSY 8、CLD 3。答案的檢查不受影響。
  - 用較寬的標準重算（大致分組、照週期輪流、照選項順序都算），有 65 個練習板與 72 個卡片清單看得出來。MIS-5 在共用層改成固定的顯示順序，`tests/case-display-order.test.tsx` 檢查每一堂已發布的課。
  - **已修正（MIS-5）**：SA05 `sa05-x-moscow` 的故事卡自己帶編號 S1–S9，Must 剛好是 S1–S4，位置打散了編號仍透露答案。UX06 `ux06-x-gap` 與 DSY08 `dsy08-x-snippets` 有同樣的問題。三題都重新編號，答案與評分不變。
  - 不改的三題（協調者 2026-12-12 同意）：SA16 `sa16-x-classes`（金額就是要分類的內容）、IXD01 `ixd01-x-feedback`（操作時間就是判斷依據）、IXD04 `ixd04-x-messages`（數字不是同一種編號，規律是巧合）。測試以練習 id 逐一列出，附理由與允許的標記種類；新題或新的標記都會失敗，要另外判斷。
- （2026-12-08，MIS-3 校對時發現，**全站既有，未修正**）觀念測驗的正確選項常常是最長的一個：MIS01–MIS09 每課 8 題中有 7 或 8 題、UI10 8 題中 7 題、IXD05 8 題中 6 題（SA06 是 4 題）。熟悉考試技巧的學習者可以不讀題就猜中；修正要逐課改寫干擾選項的長度與細節，屬於課程品質的後續工作，不在單一批次裡改。
- （2026-12-06，**追蹤中的後續工作**）MIS16 需要合格的專業人士審閱（法規相關內容）；審閱完成前不得在任何地方宣稱已審閱。見 MIS0 §9.1a。
  - 2026-12-12，MIS-4a（批次 103）：**MIS16 待專業人士審閱**。產品負責人的條件沒有要求發布前先審閱，所以 MIS16 符合條件就發布：只教原則（不寫條號與金額），列出權威來源、適用的法域與範圍、內容的檢視日期與「不是法律意見」的說明，課程裡有一則醒目的說明，寫明法規內容尚待合格的專業人士審閱。由誰審閱是使用者的決定（協調者轉達）；審閱完成前，課程、文件、PR 與報告都不寫「已審閱」。MIS15 的標準與法規內容同樣只教原則，附來源、範圍、檢視日期與免責說明（MIS0 §19.6）。
- （2026-12-21，批次 158，**追蹤中的後續工作**）**OPS17 待專業人士審閱**（法規相關內容）。照 MIS16 的條件發布（MIS0 §9.1a 第 3 項）：只教原則，課文、測驗與程式輸出都不寫條號、金額與歐盟 AI 法的日期；寫明官方網站的名稱、適用的對象與檢視日期（2026-12-17；GDPR 為 2026-12-12，見 MIS16），因為 P1-44 的標頭，不連到外部網站；課程裡有醒目的說明，寫明尚待合格的專業人士審閱、不是法律意見。由誰審閱是使用者的決定；審閱完成前，課程、文件、PR 與報告都不寫「已審閱」。
- （2026-12-21，批次 167，**追蹤中的後續工作**）**GEN19 待專業人士審閱**（著作權、肖像與案件相關內容）。照 MIS16、OPS17 的條件發布：只教原則，不寫罰則的金額；列出來源與查閱日期（2026-12-21），還在爭議中的案件寫明狀況；引言與醒目的說明都寫明「尚待專業人士審閱，不是法律意見」。由誰審閱是使用者的決定；審閱完成前，課程、文件、PR 與報告都不寫「已審閱」。
- （2026-12-21，**追蹤中的後續工作**）**四堂教法規內容的課都待專業人士審閱：GEN19、MIS16、OPS17、AIF19**，目前沒有人審閱過。AIF19 是盤點全部課文時發現的，標示已補上。主張清單在 `GEN19_LEGAL_REVIEW.md` 與 `MIS16_OPS17_LEGAL_REVIEW.md`；其他順帶提到法規的課列在後者的 §7。
- （2026-12-17 發現，**原因未知，未修正**）終端機：頁面還在慣性滑動時點輸入框，iOS 的螢幕鍵盤蓋住輸入列。iPhone 17 模擬器（iOS 27.2），正式站 `9d22b7be` 的 `/learn/linux-terminal`：出現 1 次，重試 3 次沒有重現。`src/lib/keyboard-view.ts` 只在執行指令之後動作，所以第一次點輸入框時不會執行到它；執行一個指令之後，它會把輸入列帶回看得到的地方。真機沒有測。
- （2026-12-06，**追蹤中**）UI 設計島（UI01–UI04）的設計控制面板只在 Chromium 與模擬手機（375px、iPhone 13 的裝置描述）驗證過；色彩選擇器、數字欄、滑桿與深色主題還沒有在真機（iOS Safari、Android Chrome）檢查，不能宣稱真機已通過。2026-12-08 以 Playwright 的 WebKit（桌機與 iPhone 13）跑過一次：UI12 的強制狀態以方向鍵切換在 WebKit 失敗（macOS 的鍵盤慣例），UI07 的常見錯誤（`keep-all`）在 WebKit 沒有被抓到（換行結果不同）；Firefox 沒有執行（`docs/planning/CROSS_BROWSER_ACCEPTANCE.md` §4）。
- （2026-12-04，FE-3 發現，**架構待辦，本階段不重構**）課程 ID 與島內陣列位置耦合：`lessons.ts` 的 `idAt()` 要求每座島的課程依編號連續登錄（第 n 個就是 `…n`），所以已寫好的後段課程不能先於前面的課程發布（FE12、FE13 寫好並驗證後，必須等 FE10、FE11 一起發布）。日後可評估把「穩定的課程 ID」「顯示順序」「先修依賴」三者分開；任何改動都不得變更既有課程 ID、網址與學習進度的資料契約，需另案設計與授權。
- （2026-12-04，FE-0 量測）首頁的初始 JavaScript 本來就包含整個 web-code 課程介面與引擎（約 280 KB 原始大小），雖然首頁不顯示任何課程。W11–W13 只多了把模組頁面、TypeScript 與測試交給延遲載入的少量銜接程式（首頁 +0～+3.7 KB），但若要真正縮小首頁，應把課程介面從首頁的 chunk 拆開；這是既有結構，需另案處理。

- （2026-11-12，多群島 v2 P4 量測）全站 `--muted` 文字色在淺色主題的白色面板上對比只有 **4.19：1**（`#6d7d94` on `#ffffff`），一般文字未達 WCAG AA 4.5；深色主題 `#9aaec9` on `#172131` 為 7.14。以 `src/lib/contrast.ts` 計算。色彩與無障礙實驗室自己的通過／未通過色已另設並通過 AA。**2026-11-12（R2b）已修正**：淺色 `--muted` 改為 `#5b6b82`（白 5.43、`--bg` 5.20、`--soft` 4.86、`--cell` 4.60、hover 底 4.70，與 `--text` 仍有 2.62 倍層次差）；深色不變（5.33～7.94）；程式碼行號 `#7389a7`→`#7d91ae`（4.44→4.95／深色 5.63）；側欄規劃中課程與 `/learn` 規劃中卡片原本用 `opacity` 變淡（實際約 2.9：1），改為虛線標記、文字保持 AA；工具實驗卡右上的狀態字（NEW／規劃中）原本沿用 `.course-number` 的 `--border-strong`（約 1.8：1），改用 `--muted`。停用按鈕的 `opacity`（WCAG 1.4.3 對停用元件豁免）與 `.course-number`（裝飾性編號，`--border-strong`）未改。
- （2026-11-12，多群島 v2）`archipelago/v2` 以公開線 `origin/trials/mvp` 為基底，cherry-pick 本機側欄 commit；本機 `trials/mvp` 上的 `f241639`（350 題以結構檢查發布、自由練習卷）**不在**此分支，公開題庫的 iPAS／CCAR-F 仍無試卷。是否與如何公開這些題目屬發布政策決定，見 `docs/planning/P5_EXAM_ENGINE_INTEGRATION.md` §4。

- （2026-11-03，M3.1 Regional World prototype，**正式上線前必須解決**）手機區域總覽的最小島寬：CS 73 px、AI 85 px，目標 88 px（iPhone 13 的地圖舞台只有 390×434）。
  - 使用者暫時接受 44 px 觸控區、清單導覽與島嶼聚焦作為 prototype 的替代方案，**不算通過**。
  - 沒有為了達標而壓縮島距或破壞橋。
  - 其他已知觀察：
    - 桌機 CS 與手機都用了非預設的方位角，聚焦時鄰島可能出現在前景；
    - 手機聚焦時，科目面板約佔一半畫面。
  - 見 `logs/2026-11-03-m3-1-regional-world-prototype.md`。

- （2026-11-02，資料庫應用島 3D 整合）首頁的資料庫應用島使用程式產生的過渡地標（Transitional Art），不是 Blender 管線的正式美術，也沒有 GLB 的地點互動；正式 GLB 需另行授權（節點名稱已預留於 `src/lib/islands/database-island.ts`）。聚焦任何島時，左側科目面板會蓋到島的西側（既有取景，鏡頭只扣除右側清單的寬度）。
- （2026-11-02，Phase F.1d）資料庫應用島的已知限制：驅動程式範例的 Java 只編譯不執行（沒有 SQLite JDBC 驅動程式，頁面註明）；ORM、連線池、遷移工具與 PostgreSQL／MySQL 的權限、分割語法只以標明的文字呈現；`architecture-diagram` 是固定架構圖加確定性教學模擬，不是自由繪圖；DB18 以 SQLite 的 JSON 與遞迴 CTE 模擬各種資料模型。F.1c 記錄的「DB14 SQL 轉帳練習分不出有沒有交易邊界」**已於 F.1d 解決**（當機一致性檢查，`cef3604`）。
- （2026-11-02，Phase F.1d）SQL 課程頁帶著全部資料集的定義（用來顯示資料表結構），F.1d 加入 `auth`、`documents` 後 SQL 課程 +3.2 KB（gzip）；程式課程不受影響（E2E 檢查）。資料集再增加時，可改為依課程的資料集分開載入。
- ~~（2026-11-02，Phase F.1b 發現）程式碼測試偶爾卡住~~ **已於 Phase F.1c 修正（`tests/support/run-program.ts`）。** F.1b 記錄的原因「沒有測資的範例繼承 Vitest 的標準輸入」是錯的：原本的執行器一律以 `input` 傳入測資（沒有測資時是空字串），子行程拿到的是自己的管線，實測立即收到 EOF。真正的原因（F.1c 重現）：測資經由管線寫給子行程，多個測試並行時，讀取全部標準輸入的程式（`readFileSync(0)`）偶爾等不到輸入結束；A08 的 400 KB 測資在 8 個並行 worker、4,000 次執行中卡住 6 次。執行又是同步呼叫、沒有逾時，Vitest 自己的測試逾時無法中斷它，所以整個測試一直等待。修正：測資改寫入暫存檔、以檔案作為子行程的標準輸入（沒有測資時是 `/dev/null`），每次執行有逾時（20 秒，編譯 90 秒），逾時以 SIGKILL 結束子行程，stderr 改為擷取。修正後同樣的壓力測試 4,000 次 0 次卡住；完整 Vitest 不再需要 `< /dev/null`。
- （2026-11-02，Phase F.1b）`sql.js` 執行 `ALTER TABLE … ADD COLUMN` 帶 `CHECK`（或空表上不帶預設值的 `NOT NULL`）時，會多回傳一個空的結果表（欄名是 SQLite 內部的檢查運算式）；練習場會顯示這個表。DB07 的範例避開了這種寫法；如要處理，可在 `runSql` 過濾欄名以 `CASE WHEN quick_check` 開頭的結果。
- `src/lib/engine.ts` 的共用 Input、slug 分支、Step codeKey 與 `courses.ts` marker 關聯偏鬆；新增教材需同步變更多處。引擎結果測試不等於 code highlight 正確性測試。
- Source TSX 多數壓成極長行，增加跨 AI 修改衝突；格式整理應另案，不能與教材／3D 整合混成無法審查的大變更。
- README 的最後 Phase 2 建議落後目前檔案；本輪保留原文、交接文件註明時效，日後經授權再同步。
- v2.1 有 unused UV info，屬非阻擋提示，可後續清理；不應為此重做全模型。
- 正式模型根節點契約有意義，但輔助 Terrain.001／Vegetation.001 等因來源場景保留帶 suffix；程式以 role／interaction_id 與穩定主節點操作，不依賴自動 suffix。
- 草地／岩層／屋頂仍有人工美術例外，未做 LOD1／LOD2、AO atlas、鏡頭遠近全角度驗收。不要在人工已接受風格後無限精修。
- 手機全島縮圖不能逐字讀 START 或 </>；應由未來可存取 UI／縮放補足。圖片不是已完成教材 UI 的證明。
- D.3-6b（2026-10-31，實驗室頁）：黃昏與傍晚為了對比給地圖標題加了底板；手機全景下底板曾蓋住基礎程式島燈塔一帶，**D.3-6c 已修正**（手機黃昏／傍晚只留中文標題、貼左上角；只保證預設全景，旋轉或縮放後仍可能與地圖內容重疊）。低太陽陰影的 bias 與解析度只在 SwiftShader 截圖檢查過，真機待 D.3-4B。
- D.3-7a（2026-10-31，候選頁）：手機的提示與按鈕改在地圖下方一列（不再蓋住地圖下緣），頁面因此高 93 px；地圖上下仍各有約 100 px 海面，是相機對 380 px 高地圖的取景，未改（改高度或取景需另行授權並重做 3D A/B）。手機或拼接截圖中「跳至主要內容」出現在地圖上是截圖 artifact（Chromium 擷取比 viewport 高的畫面時，把畫面外的 fixed 連結排在 scrollY − 80），實際畫面不會出現；截圖時以 `style` 選項隱藏或先捲回頂端。
- D.3-5c／D.3-6d（2026-10-31，候選頁）：單欄版面（≤ 780 px）地圖標題移到地圖上方，旋轉、縮放、飛行後都不會蓋到島嶼；桌機（> 780 px）標題仍在地圖上，名牌永遠在它之上、它也不擋點擊，但放大或旋轉後可能在視覺上蓋住部分地形。候選頁的滑鼠滾輪在地圖上縮放而不捲頁（D.3-5 的決定）。觸控只有 Chromium 模擬，iOS Safari 待 D.3-4B。
- D.3-6c（2026-10-31，實驗室頁）：傍晚暖光只讓燈與窗本身變亮，不照亮周圍（不加光源與 Bloom 的取捨）。GLB 的 `LLv2_Warm_Emission` 實為白色發光，暖色來自場景端的顏色倍率；工坊窗戶與 GLB 的 `Route_LampGlow` 不發光或未放入六角世界，要改需動 GLB 或場景配置。
- 單島 21／24 主 pass draw calls 不含正式多島、陰影與後處理成本；不能直接乘島數宣稱可跑。原型自身也沒有 profile 數據。

## 跨 Agent 交接控制

1. 每輪先核對根目錄、檔案 hashes、Phase 批准與來源差異；本案無 Git，更應建立經人工認可的 checkpoint。
2. Codex 與 Claude 不同時改同一工作樹／同一 Blender session。沒有提交邊界前，約定單一寫入者。
3. 不因舊訊息說「可執行」就自動部署、進 D、重跑生成腳本或更新 Blender addon；以當前任務授權為準。
4. 先做只讀核對與最小可重現失敗，再提出局部修改；避免重新產生所有教材、lockfile 或島嶼。
5. 資產轉移先 copy、比較 SHA-256 與驗證報告，保留原檔；不要 move／delete 私有來源場景。
6. 秘密值不進交接文件；只列實際使用變數名稱。這輪無產品必填 env，不能因此要求輸出全環境。
