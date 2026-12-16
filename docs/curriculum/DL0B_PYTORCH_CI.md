# DL-0b `dl-python`：PyTorch 的 CI 方案

> 方案 2026-12-14；使用者 2026-12-15 在協調 Session 確認（GitHub CI 安裝鎖定版本的 CPU 版 PyTorch，只用來驗證深度學習教材的程式），同日動工。
> 使用者的條件在 [DL-0 §4](DL0_DEEP_LEARNING_CAPABILITY.md)。這個 PR 只有環境與它的驗證，沒有課程；量測結果在 §4，數字都讀自 GitHub 的工作紀錄。

## 1. 環境

`python/environments/deep/`：`.python-version`、`pyproject.toml`（要什麼、從哪個索引）、`torch.txt`（只有 PyTorch）與 `requirements.txt`（其餘），兩份鎖定檔都附雜湊。用 `pyproject.toml` 而不是 `requirements.in`，是因為要寫明只有 torch 來自 PyTorch 的索引；分成兩份鎖定檔，是因為 CI 分兩步安裝。

| 套件 | 版本 | 大小（Linux x86_64） | 為什麼需要 |
|---|---|---|---|
| torch | `2.15.0+cpu` | 209.5 MB | 課程使用 |
| NumPy | 2.5.5 | 約 17 MB | 與 `science` 同版；課程會在 Tensor 與陣列之間轉換 |
| sympy、mpmath | 1.14.0、1.3.0 | 6.9 MB | torch 的相依（sympy 1.14 只接受 mpmath 1.4 以前的版本） |
| networkx | 3.7 | 2.1 MB | 同上 |
| setuptools、jinja2、markupsafe、fsspec、filelock、typing-extensions | 84.2.1、3.1.6、3.0.4、2026.9.0、4.3.2、4.16.0 | 合計約 1.6 MB | 同上 |

- Python 用 3.15，與 `science` 相同；torch 2.15.0 有 3.15 的 wheel。
- 來源：torch 只從官方的 CPU 索引 `https://download.pytorch.org/whl/cpu` 安裝，其餘從 PyPI。`+cpu` 這個版本名稱只存在於官方 CPU 索引，而且每個檔案都核對 SHA-256。
- torch 的中繼資料沒有列出任何 CUDA 或 NVIDIA 的相依套件。PyPI 的預設版本是 539 MB，會另外安裝 CUDA 套件，所以不用。
- PyPI 的部分只收 2026-12-01 以前發布的版本，沿用 `science` 的規則（例如 filelock 取 4.3.2）。PyTorch 的版本由方案指定，鎖定檔列出官方索引裡這個版本每個檔案的雜湊。
- 鎖定檔只讀索引的中繼資料與雜湊產生，沒有下載任何 wheel；重新產生的指令寫在兩份檔案的開頭。
- 不裝 torchvision、torchaudio、TensorBoard、ONNX、Transformers。
- 大小來自 2026-12-14 的公開索引（NumPy 是估計）；實際安裝後的大小見 §4。

## 2. CI 工作

| 項目 | 做法 |
|---|---|
| 工作名稱 | `dl-python`，`ubuntu-latest`（公開 repository 免費），上限 15 分鐘 |
| 為什麼不併入 `ml-python` | 它已經用到 679／900 秒；兩份鎖定檔分開，改其中一份不會讓另一份重裝 |
| 安裝 | 兩步：torch 用 `--index-url` 指定官方 CPU 索引（`torch.txt`），其餘用 PyPI（`requirements.txt`）。兩步都加 `--no-deps --require-hashes --only-binary :all:`，最後 `pip check` |
| 安裝後的檢查 | 一個步驟先核對 `torch.version.cuda is None` 且找不到 CUDA；測試再核對已安裝的套件清單等於兩份鎖定檔（多一個就失敗）、Python 版本等於 `.python-version` |
| 快取 | `actions/setup-python` 的 pip 快取，以鎖定檔為鍵；雜湊在使用快取時也會核對 |
| `gates` | 加進 `needs` 與 `scripts/ci/gates.mjs` 的 `REQUIRED`。`tests/ci-gates.test.ts` 在兩邊不一致時會失敗；失敗、取消、略過、沒有結果都不通過 |
| 部署 | `deploy.yml` 不安裝 Python；`package.json` 與 build 都不碰它。`tests/python-environment.test.tsx` 現有的規則會延伸到新的環境 |

課程用 `pythonEnvironment: 'deep'` 宣告，從 DL08 的 PR 開始。第一個 PR 不改 `src/`，所以網站的 bundle 一個位元組都不變（`tests/deep-environment.test.ts` 檢查部署工作不安裝 Python、`package.json` 沒有相關相依）。DL08 的 PR 起，只有 `python-environments.ts` 的 `lessons` 列出的課能宣告它；`science` 的課 `import torch` 仍然會被擋下。課程的程式由 `tests/python-deep.test.ts` 最後一段執行：輸出逐字比對、檢查、兩個 hash 種子，以及限制 CPU 指令集再跑一次。

## 3. 第一個 PR 驗證什麼

還沒有課程使用，所以測試自帶程式，**真的計算**（`tests/python-deep.test.ts`，只在 `dl-python` 執行；不需要安裝就能檢查的部分在 `tests/deep-environment.test.ts`，每次都跑）：

| 測試 | 怎麼判定 |
|---|---|
| Tensor | 廣播、矩陣乘法、形狀，與 NumPy 及手算的結果比較 |
| Autograd | 小型網路每個參數的梯度，與中央差分比較（float64，h = 1e-6；差分的截斷與捨入誤差都低於 1e-9，容差 1e-7）；重複呼叫 `backward()` 梯度會累加，剛好兩倍 |
| 訓練 | 邏輯迴歸，梯度下降 100 步，資料由 NumPy 的固定種子產生：每一步損失都下降、最後低於開始的 5%、100 筆全部分對；種子 0～4 都成立 |
| 可重現 | 同一個種子跑兩次，權重逐位相同 |
| 預期輸出 | 一支像課文範例的程式，輸出逐字核對。預期的數字先用 NumPy 以相同的 float64 運算算出，每個印出的數字離進位邊界至少 0.06 個單位 |
| 反例 | 漏掉 `zero_grad()`（梯度變兩倍）、忘了 `backward()`（沒有梯度）、標籤打亂（訓練資料都分不到 75 筆）、學習率正負號相反（損失上升），測試都要抓到 |

數值規則沿用 [ML1B](ML1B_SCIENTIFIC_PYTHON.md)：精確、近似與不變量分開比較；單執行緒（`torch.set_num_threads(1)` 與環境變數）；`torch.use_deterministic_algorithms(True)`；測試資料遠離決策邊界；不要求不同處理器逐位一致。

## 4. 量測

| 項目 | 怎麼量 |
|---|---|
| 安裝容量 | 工作最後印出 pip 快取與虛擬環境的大小（`du`） |
| 安裝時間 | 各步驟的起訖時間，由 GitHub 的工作紀錄讀取 |
| 冷快取與暖快取 | 冷：PR 的第一次執行（新的鎖定檔，還沒有快取）。暖：紀錄寫著 `pip cache hit: true` 的執行 |
| 快取容量 | `gh cache list` 的大小；repository 的快取總量上限是 10 GB |
| Runner Minutes | 工作的起訖時間，至少 3 次 |
| 峰值記憶體 | 背景每秒讀一次 `/proc/meminfo`，取可用記憶體的最低值。這個步驟失敗只少一個數字，不影響測試的判定 |
| 測試時間 | Vitest 報告的每項時間 |

### 結果（2026-12-15，只有 12 項環境測試，還沒有課程）

| 項目 | 第一次（PyTorch 冷，其餘可能部分暖） | 第二次（暖，`pip cache hit: true`） | 第三次（暖，`pip cache hit: true`） |
|---|---|---|---|
| run 與 commit | 49447819871，`6c942e15` | 同左，只重跑 `dl-python` | 49452143964，`5f866725` |
| 工作 | 152213449115 | 152225836456 | 152227967476 |
| 整個工作 | 108 秒 | 108 秒 | 121 秒 |
| 還原快取與準備 Python | 11 秒 | 10 秒 | 13 秒 |
| 安裝 PyTorch | 15 秒（下載 209.5 MB） | 19 秒（從快取） | 20 秒（從快取） |
| 安裝其餘套件 | 11 秒 | 14 秒 | 15 秒 |
| 測試步驟（12 項全過） | 30 秒 | 39 秒 | 41 秒 |
| pip 快取 | 286 MiB | 286 MiB | 286 MiB |
| 虛擬環境 | 1020 MiB | 1020 MiB | 1020 MiB |
| 安裝開始後最多用掉的記憶體 | 1112 MiB | 990 MiB | 963 MiB |

- 第一次不是完全的冷快取：沒有命中自己的鍵，但 setup-python 用 restore-key 還原了 `ml-python` 的舊快取（壓縮後約 72 MiB）。紀錄裡只有 NumPy 寫著 `Using cached`；PyTorch 與另外 9 個套件都重新下載。
- 快取壓縮後是 291,068,876 位元組（約 278 MiB）。量測時 repository 的快取共約 907 MB，上限是 10 GB。
- **暖快取沒有比較快。** PyTorch 的下載不是瓶頸，各步驟差幾秒，每次的 runner 也不同；冷快取只有一次，不能說哪一種比較快。快取的用處是少從 PyTorch 的索引下載 209.5 MB。
- Runner Minutes：每次 CI 多約 2 分鐘。它和其他工作同時跑，比 `unit`（約 9.5 分鐘）與 `programs`（約 10.5 分鐘）早結束，所以沒有拉長整輪的時間。
- 記憶體是每秒取樣的可用記憶體差，短於一秒的高點可能沒有記到。
- 這些數字只有 12 項環境測試。之後的課會加程式，測試時間會變長；每加一批要再看一次整個工作的時間。

三個停下來的條件都沒有發生：最久 121 秒（上限 10 分鐘）、約 1.1 GiB（上限 12 GB）、約 278 MiB（上限 1 GB）。

**停下來的條件**：暖快取時整個工作超過 10 分鐘、峰值記憶體超過 12 GB（runner 是 16 GB），或快取超過 1 GB。發生其中一項就先附上量測與改善方案，不升級付費服務。這三個門檻是建議值。

### 只載入一次 PyTorch（DL-4b，2026-12-15）

加上 DL09、DL10 之後，整個工作是 267 秒（PR #258，工作 152308989174），離 5 分鐘的拆分線很近。三課的程式啟動 Python 97 次，共 151 秒；最短的一次約 1.35 秒，幾乎都在載入 PyTorch。

`tests/support/python-fork.py` 先載入 `torch`，其他什麼都不做，再為每一次執行 `fork` 一個子程序。規則：

- **每支程式仍是獨立的程序**：變數、模組的改動、亂數、環境變數、工作目錄都不會留給下一支。輸入、輸出是自己的檔案，時限仍是每次 20 秒，時間到由系統直接結束。
- **檢查一項都沒有少**：同樣的驅動程式與探針、`-W error`、單一執行緒、逐字比對輸出、每支程式的檢查、每一組測試輸入。
- **整個程序才有的設定要各開一個**：雜湊種子與較舊的指令集在載入時就決定，所以 `torch` 載入兩次，各一個處理器設定。
- 載入之後如果多出執行緒，就拒絕 `fork` 並失敗，因為子程序會卡住。
- **`fork` 之前只有 `import`**：沒有 tensor 運算，也沒有設種子。`python-deep` 比對剛載入時的執行緒數、模式、預設 dtype，以及設了種子之後的亂數狀態與前三個亂數，要和單獨啟動時相同。
- **亂數的起點是契約，不看輸出猜**：Python（`random`）、NumPy（`np.random`）與 PyTorch 的全域產生器，在單獨啟動時各有不固定的起點；`fork` 出來的子程序原本會共用父程序的狀態，忘了設種子的程式看起來就像「每次都一樣」。所以子程序在執行程式之前，三種都先向系統重新取得起點（不是固定的種子），再把父程序與自己的狀態摘要寫下來。`python-fork.ts` 對每一次執行都檢查：和父程序相同、和任何較早的程式相同、或沒有讀到，該次執行就失敗（`startFaults`）。測試另外由程式自己讀出狀態，確認和記錄一致，也確認父程序的狀態從頭到尾沒有動過。前一支設了種子並抽過數字之後，下一支的 PyTorch 狀態要正好是自己那個種子的起點，NumPy 與 `random` 的位置要和剛啟動的 Python 相同（實測 623 與 624），表示一個數字都還沒抽。
- **設了相同的種子就要可重現**：三種產生器都設種子的程式，照順序、倒過來、接在沒有設種子的程式之後，以及單獨啟動，輸出都要相同。
- **下一支看不到上一支**：一支程式抽過亂數，並改掉種子、預設 dtype、執行緒數、deterministic、梯度與 anomaly 模式、NumPy 與 `decimal` 的設定；下一支讀到的設定要和單獨啟動的程式完全相同。DL09 的完整訓練留下模型與最佳化器之後，下一支看到的名稱、模型、張量也和原來相同。全部的範例倒過來執行，輸出不變。
- **原有的 43 項測試逐項都還在**，加上這一批共 65 項。原有的容差、每支程式的 20 秒與每項測試的 30 秒、60 秒都沒有改。
- **和單獨啟動時相同**：全部的環境變數、工作目錄、標準輸入與結束碼逐一比對。
- `tests/python-fork.test.ts` 用一般的 `python3` 驗證以上各點；`python-deep` 另有一項把 DL09 的完整訓練單獨啟動，兩種處理器設定的輸出都要和 `fork` 的相同。

縮短多少要由 CI 的真正 PyTorch 量，結果寫在 TESTING_STATUS 的 DL-4b 一節。仍然超過 5 分鐘就拆成固定的幾份，`gates` 要求每一份都成功。「What it took」也會印出處理器的型號。

### 分成固定的兩組（DL-5b）

#266 的整個工作兩次是 262 秒與 297 秒，離 5 分鐘很近，所以先分組：

- `tests/python-deep.test.ts`：環境本身、頁面的引擎和 PyTorch 的比對、`fork` 的隔離。
- `tests/python-deep-lessons.test.ts`：每一堂課的程式。
- 兩個檔在同一個工作裡平行跑（`--maxWorkers=2`）。主機有 4 個核心，每支程式只用一個執行緒。#266 的紀錄裡，兩組各是 93 秒與 90 秒。
- **沒有另開一個工作**：那樣要再裝一次 PyTorch（約 70 秒）。兩個檔有任何一項失敗，`dl-python` 就失敗，`gates` 也跟著失敗。
- 測試一項都沒有少：分組前 78 項，分組後同樣的 78 項都在，其中 10 項檢查 `fork` 的測試只換了 `describe` 的標題。
- 「倒過來再跑一次」的範圍和分組前相同：全部課文範例的第一份輸入（DL15 加入後 36 支）。練習題的參考解答（19 支）照課程順序跑，不在倒序裡。「從剛啟動的狀態開始」的檢查在每一次 `fork` 都做，所以兩組的每支程式都有。
- `deep-environment` 檢查兩個檔都在指令裡、完整測試都略過它們、課程程式只在其中一個檔執行；`ci-gates` 檢查略過的檔一定有別的工作逐一列名執行。

### 分成兩個工作（DL-6a）

#273 的整個工作是 274 秒（工作 `dl-python`，`67d64a97`），其中測試 202 秒；`python-deep` 142 秒、`python-deep-lessons` 189 秒。再加 DL19、DL20 的 18 支程式會超過 5 分鐘，所以照約定拆開：

| 組（`matrix.group`） | 檔案 | 內容 |
|---|---|---|
| `engines` | `python-deep.test.ts`、`python-deep-order.test.ts` | 環境、頁面的引擎和 PyTorch 的比對、`fork` 的隔離；課文範例倒過來再跑一次 |
| `lessons` | `python-deep-lessons-1.test.ts`、`python-deep-lessons-2.test.ts` | 每一堂課的程式，一支給一個檔，輪流分配 |

- 兩組各在自己的機器上安裝同一份鎖定的環境，組內兩個檔平行跑。多裝一次的代價大約 70 秒的 runner 時間。
- 工作還是叫 `dl-python`，`gates` 的 `needs` 也還是它。matrix 裡有任何一組失敗或取消，整個工作的結果就不是 `success`，`gates` 便不會通過。`fail-fast: false`，一組失敗時另一組照樣跑完，看得到全部的問題。
- **少一組也要失敗。** 如果有人把一組從 matrix 拿掉，剩下的都成功，GitHub 仍會回報整個工作 `success`。所以每一組的測試通過之後，要用自己的名字回報（工作的 `outputs`），`gates` 依 `scripts/ci/gates.mjs` 的 `GROUPS` 逐組點名，少了哪一組就寫出來並失敗。反例在 `ci-gates`：只有 `engines` 回報、工作結果是 `success` 時，`gates.mjs` 以 1 結束。
- 兩組寫死在 workflow 裡。`deep-environment` 逐字比對整個 `strategy` 段落，少一組、少一個檔或多一個條件都會失敗；它也檢查兩份課程程式合起來剛好是全部，每支一次。`ci-gates` 把每一組的檔案展開，確認完整測試略過的檔都有人跑。
- **「倒過來再跑一次」原本是一項測試**，#273 花了 49.4 秒，上限 60 秒，再加兩課就會超時。現在每支範例各是一項，仍在同一個行程裡、照同樣的倒序跑；檢查的內容、容差與每項的上限都沒有改。

### 分成三組、課程程式四個檔（DL-6d）

| 組 | 檔案（組內平行跑） |
|---|---|
| `engines` | `python-deep.test.ts`、`python-deep-order.test.ts`（不變） |
| `lessons-1` | `python-deep-lessons-1.test.ts`、`python-deep-lessons-2.test.ts` |
| `lessons-2` | `python-deep-lessons-3.test.ts`、`python-deep-lessons-4.test.ts` |

- **只把兩個課程檔拆到兩台機器，沒有變快。** 第一版是這樣做的（run 49681480463）：`lessons-1` 測試 174 秒、整個工作 252 秒，`lessons-2` 測試 147 秒、整個工作 215 秒。拆之前同一組跑兩個檔，三次是 136～174 秒與 188～254 秒。原因是那兩個檔本來就在同一台機器上平行跑，總時間等於較慢的一個檔；拆開後每台只有一個檔依序跑，第二個工作行程閒著。
- 所以 `DEEP_PARTS` 從 2 改成 4，每台仍然跑兩個檔。程式還是輪流分配；用那一輪每支程式的時間估算，四檔大約是 69、64、92、74 秒，不必另外加機制。實際是 66、67、80、79 秒，兩台的整個工作 138 與 164 秒（run 49688103746；處理器見 TESTING_STATUS 的 DL-6d 一節）。
- 容差、每項的上限、`--maxWorkers=2`、`fork` 的隔離都沒有改。
- 每一組各自的失敗、取消、略過與不存在，`ci-gates` 都有反例。`deep-environment` 逐字比對三組，確認每個檔剛好在一組、完整測試剛好略過這些檔、每支程式剛好分配一次、沒有空的檔。在本機試過四種漏接（少寫第 4 個檔、沒有從完整測試略過、同時在兩組、兩邊都沒有），測試都失敗。

## 5. 步驟

1. 產生鎖定檔，開只有環境的 PR（沒有課程）。
2. 在 CI 跑 3 次，把 §4 的數字寫回本文件（完成）。
3. 符合門檻才交給協調 Session 合併。
4. 之後 DL08 才能宣告 `deep`。

退回的方法：還原這一個 PR 就會移除整個環境；在 DL08 之前沒有課程依賴它。
