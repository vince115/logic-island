# CLD-2 引擎階段 E41：`cloud` profile（`egret*.ts`）

> 2026-12-09。給雲端基礎設施島（[CLD0_CLOUD_CAPABILITY](CLD0_CLOUD_CAPABILITY.md)）的第一個終端機階段：在 E40（[KUB0_E40_AUTOSCALING](KUB0_E40_AUTOSCALING.md)）之上加上虛構雲端供應商「白鷺雲」的命令列工具 `egret` 與一個模擬帳號：機型與映像（教學用的虛構價格）、金鑰對、虛擬機（VM）、根磁碟與固定 IP。VM 是 E7 的遠端機器：`ssh` 用匯入的金鑰登入，`--user-data` 的指令稿在第一次開機時由 E8 的直譯器以 root 執行一次，指令稿裝好的網頁伺服器（E14 的 nginx）可以從學習者的機器用 `curl` 連線。`egret` 的語法是自己的，沒有照抄任何真實廠商的 CLI。E1–E40 的行為與所有已發布的課逐字不變（每一堂終端機課的範例、參考解答、典型錯誤、變體與檢查結果重播後輸出相同）；`autoscaling` 以下的 profile 沒有任何新行為。課程內容（CLD03）之後才寫。

## 1. 選用方式

| 項目 | 內容 |
|---|---|
| `CLOUD_PROFILE`（RANK 41） | `autoscaling` 的一切加上指令 `egret`（`E41_COMMANDS`）與 feature `cloud`。課程機器寫 `profile: 'cloud'` 與 `cloud: { account: … }` |
| profile 以下 | `egret`：`bash: egret: command not found（模擬環境支援：…）`；課程資料 `cloud`：`cloud needs the cloud profile (engine stage E41)`；變體的 `cloud`：`variant v: cloud needs the cloud profile (engine stage E41)`；檢查：`a cloud-vm check needs a cloud machine (engine stage E41)`（cloud-disk、cloud-key 同） |
| 沒有帳號資料 | cloud profile 的機器沒寫 `cloud` 時，`egret` 的說明頁照常，其他指令：`egret: error: no account is configured on this machine（模擬環境：這台機器沒有白鷺雲的帳號資料）` |
| 開關 | `FsState.cloud`（`CloudState`）：帳號、區域、可用區、機型、映像、金鑰對、VM、磁碟、固定 IP、編號計數器與開機範本。執行中的 VM 是 `state.net.hosts` 的一台主機（名稱就是 VM 的名稱） |

程式的分工（每個新檔案都在 230 行以內）：`egret-model.ts`（型別、預設機型與映像、價格、位址池、編號、帳單）、`egret-account.ts`（帳號的純函式操作：建立、停止、啟動、終止、改機型、金鑰對、固定 IP、磁碟——E42 的接縫）、`egret-boot.ts`（VM 的機器：第一次開機、cloud-init、user data、再開機）、`egret.ts`（CLI：解析、表格、錯誤）、`egret-help.ts`（每個指令的說明頁）、`egret-lesson.ts`（課程資料、驗證、範本與種子資源）、`egret-checks.ts`（三種檢查）。既有檔案只多了 cloud 才走到的分支：`shell.ts`（`E41_COMMANDS`、profile、說明行、`egret` 不走通用的 `--help`、執行）、`manual.ts`（`CLOUD_MANUAL`）、`fs.ts`（`FsState.cloud`）、`lesson.ts`（RANK、`TerminalMachine.cloud`、`TerminalVariant.cloud`、範本 `cloudTemplate`、檢查種類）、`server-lesson.ts`（`ServerLevels.cloud`、驗證與檢查的轉接）、`ssh.ts` 與 `sockets.ts`（`RemoteHost.subnetOnly`：只有 VM 會設，見 §5）、`lessons.ts`（`CLOUD_STAGES_BUILT` 成為 `['E41']`）。

## 2. 指令（`egret.ts`、`egret-help.ts`）

| 指令 | 作用 |
|---|---|
| `egret account` | 帳號、區域（預設 `egret-north-1`）、可用區（預設 `egret-north-1a`） |
| `egret vm images` | 映像：`ubuntu-24.04`、`ubuntu-22.04`，登入的使用者都是 `ubuntu` |
| `egret vm types` | 機型：vCPU、記憶體、每小時價格（元）、適合的工作 |
| `egret vm create --name N --image I --type T [--key K] [--user-data 檔案] [--disk-size GB] [--keep-disk] [--tag k=v]…` | 建立並開機：新的 ID、私有 IP、公有 IP 與根磁碟；`--key` 的公鑰寫進 `/home/ubuntu/.ssh/authorized_keys`；user data 執行一次 |
| `egret vm list`、`egret vm show VM` | 狀態（running、stopped、terminated）、公有與私有 IP、根磁碟、user data 的結果、標籤 |
| `egret vm stop VM`、`egret vm start VM` | 停止（磁碟保留，臨時公有 IP 釋出）、再開機（新的公有 IP，除非綁了固定 IP；user data 不再執行） |
| `egret vm terminate VM` | 終止：VM 消失，根磁碟預設刪除；`--keep-disk` 建立的保留成 available |
| `egret vm resize VM --type T` | 改機型（要先停止；下一次開機就是新的 vCPU 與記憶體） |
| `egret vm console VM` | 開機的主控台輸出：cloud-init 的步驟、SSH 主機金鑰指紋、user data 的輸出 |
| `egret keypair import --name K --public-key-file 檔案`、`list`、`delete K` | 匯入 OpenSSH 的 ed25519 公鑰（指紋與 `ssh-keygen -l` 相同）；私鑰會被拒絕 |
| `egret disk list`、`egret disk delete 磁碟ID` | 磁碟：in-use（某台 VM 的根磁碟）或 available（保留下來的）；刪除只限 available |
| `egret ip allocate`、`list`、`attach IP --vm VM`、`detach IP`、`release IP` | 固定 IP（198.51.100.0/24），最多 5 個 |
| `egret billing` | 依目前的資源估算每小時與每月的費用 |

**機型**（`DEFAULT_TYPES`，價格是教學用的虛構數字，單位元，CLD02 的「標準主機每小時 12 元」）：

| 機型 | vCPU | 記憶體 | 每小時 | 適合 |
|---|---|---|---|---|
| `micro-1` | 1 | 1 GiB | 1.5 | 測試、流量很小的網站 |
| `std-2` | 2 | 8 GiB | 12.0 | 一般網站與應用程式（CPU 與記憶體平衡） |
| `std-4` | 4 | 16 GiB | 24.0 | 流量較大的網站 |
| `cpu-4` | 4 | 8 GiB | 20.0 | 影像轉檔、批次運算（CPU 密集） |
| `mem-2` | 2 | 16 GiB | 16.0 | 快取、記憶體內資料庫（記憶體密集） |

**帳單**（`billOf`）：執行中的 VM 依機型每小時收費，停止與終止的不收；每個磁碟 3 元／GB／月（不論 VM 有沒有在執行，available 的也收）；沒有綁在執行中 VM 上的固定 IP 0.5 元／小時；一個月 730 小時，每月四捨五入到整數元，每小時是每月 ÷ 730（兩位小數）。

**說明與錯誤**：每個指令與群組都有說明頁，`--help`、`-h` 或 `egret help vm create` 都可以（`egret`、`egret vm` 沒有子指令時也印說明）；說明是繁體中文，表格與訊息是英文，像真實的 CLI。用法錯誤：`egret: error: unknown flag: --size` 接著 `Run 'egret vm create --help' for usage.`（結束狀態 1）；其他錯誤只有一行，例如 `egret: error: no image named windows (egret vm images lists them)`、`egret: error: stop vm-0001 (web-1) before changing its type (it is running)`、`egret: error: the file is not an OpenSSH public key (ssh-ed25519 AAAA… comment); import the .pub file, never the private key`、`egret: error: cannot read nope.sh: no such file or directory`。VM 可以用名稱或 ID 指定（同名時是最新一台沒有終止的）。

## 3. 帳號與操作（`egret-model.ts`、`egret-account.ts`；E42 的接縫）

- **確定性**：ID 依序 `vm-0001`、`disk-0001`；私有 IP 依 VM 的編號 `10.0.1.11`、`10.0.1.12`…（子網路 `10.0.1.0/24`，閘道 `10.0.1.1`），從建立到終止都不變；臨時公有 IP 從 `203.0.113.10` 起依序配發、**不回收**（停止再啟動一定換一個）；固定 IP 從 `198.51.100.20` 起。時間是機器的固定時鐘（E4），主機金鑰的種子是「帳號/VM ID」，停止再啟動不變。
- **操作**是 `FsState → { state, … } | { error }` 的純函式：`createVm`、`stopVm`、`startVm`、`terminateVm`、`resizeVm`、`importKey`、`deleteKey`、`allocateIp`、`attachIp`、`detachIp`、`releaseIp`、`deleteDisk`，加上讀取用的 `vmMachine`（執行中的主機或停止時保存的機器）與 `diskFiles`。規則只寫在這裡一次（名稱、先停止才能改機型、停止時釋出臨時 IP、終止時刪除根磁碟），`egret` 只負責印。E42（Terraform）可以直接呼叫同樣的函式建立、更新、刪除同樣的資源，`CloudVm.events`（created、stopped、started、terminated、resized）也留給它與檢查使用。
- **停止**：主機從 `net.hosts` 移除，它的整個機器狀態存在 VM 的紀錄（`saved`）；**終止**：VM 留在清單裡（terminated），根磁碟刪除，或在 keep 時成為 available 並保留檔案（`CloudDisk.files`）；綁定的固定 IP 解除綁定但留在帳號。

## 4. VM 的機器（`egret-boot.ts`）

- **範本**（`lesson.ts` 的 `cloudTemplate`）：課程機器的一台 E7 遠端（`templateRemote()`）——使用者 `ubuntu`（uid 1000，在 sudo 與 adm 群組，`/etc/sudoers.d/90-cloud-init-users` 免密碼 sudo），`/etc/ssh/sshd_config.d/60-cloudimg-settings.conf` 關掉密碼登入，OpenSSH 在執行；套件鏡像（預設只有 nginx 1.24.0-2ubuntu7，檔案與 E14 的 nginx 相同）；nginx 的程式已知但沒有安裝。範本在機器建立時算一次。
- **第一次開機**：範本加上 VM 的身分——主機名稱（`/etc/hostname`、`/etc/hosts`）、eth0 的私有 IP 與 MAC（`52:54:00:…`）、閘道、自己的主機金鑰、機型的 vCPU 與記憶體、映像的 `/etc/os-release`、根磁碟大小（`df` 的 `/dev/vda1`）、時鐘（開機時間＝建立時間）；金鑰對的公鑰寫進 `/home/ubuntu/.ssh/authorized_keys`（0600）。
- **user data**（cloud-init 的 scripts-user）：檔案存在 `/var/lib/cloud/instance/user-data.txt` 與 `scripts/part-001`，以 root 在 `/` 用 E8 的直譯器執行一次（`apt install`、`systemctl`、寫檔都是 VM 的）；輸出加上頭尾兩行寫進 `/var/log/cloud-init-output.log`（root:adm 0640）與主控台；結束狀態記在 VM（`egret vm show` 的 User data、檢查的 `userData`）。之後 nginx 的主程序若已啟動就讀它的設定（E14），網頁立刻可以連。
- **再開機**（start）：同一個磁碟、範本的程序表、`multi-user.target.wants` 裡開機啟動的 unit 全部啟動、sshd 重新讀設定、新的機型；user data 不再執行（主控台寫 `cloud-init: user data runs only at the first boot (not again)`）。

## 5. 網路（E7、E10、E12、E16 照舊）

- 執行中的 VM 在 `net.hosts`，位址是它的公有 IP（或固定 IP）；`ssh ubuntu@203.0.113.10`、`curl http://203.0.113.10/`、`ping` 都照 E7–E19 的規則（第一次連線的 known_hosts、主機金鑰、防火牆）。VM 上的 `ip addr` 只看得到私有 IP（公有 IP 是供應商的 NAT），跟真實的雲端一樣。
- **私有 IP 只在子網路裡**：`RemoteHost.subnetOnly`（只有 VM 設定）讓 VM 的介面位址只對「有介面在同一個子網路」的機器有效——學習者的機器連 `10.0.1.11` 會逾時，另一台 VM 可以連。沒有這個欄位的主機（所有既有課程）行為不變。
- 停止的 VM 不在網路上（連線逾時）；名稱沒有 DNS（`ssh web-1` 是 `Could not resolve hostname`），要用 IP。

## 6. 課程資料（`egret-lesson.ts`）

```ts
{
  id: 'cld-03', profile: 'cloud', user: 'mei', host: 'mei-laptop', address: '192.168.1.20', files: [/* ~/.ssh/id_ed25519(.pub)、init.sh … */],
  cloud: {
    account: 'lighthouse-dev',            // 必填：小寫英文、數字、連字號
    region?: 'egret-north-1', zone?: 'egret-north-1a',
    types?: [{ name: 'std-2', vcpus: 2, memory: 8, price: 12, use: '一般網站' }],   // 取代預設機型（價格最多一位小數）
    images?: [{ name: 'ubuntu-24.04', os: 'Ubuntu 24.04 LTS', osRelease?: '…' }],   // 取代預設映像；登入使用者固定是 ubuntu
    packages?: { repositories: […], available: […] },                             // VM 的套件鏡像（預設：nginx）
    keypairs?: [{ name: 'mei-laptop', publicKey: '/home/mei/.ssh/id_ed25519.pub' }],  // 公鑰一行，或機器上 .pub 檔的路徑
    vms?: [{ name: 'old-web', type: 'micro-1', image: 'ubuntu-22.04', key?: 'mei-laptop', status?: 'running' | 'stopped' | 'terminated',
             keepDisk?: true, diskSize?: 20, userData?: '#!/bin/bash\n…', files?: [/* TerminalFile，寫在磁碟上 */], tags?: { env: 'dev' } }],
    addresses?: [{ vm?: 'old-web' }, {}],  // 依序配發 198.51.100.20、.21…；vm：綁到那台種子 VM
  },
}
```

- 種子資源在機器建立時用 §3 的同一組操作建立：先匯入金鑰對、依序建立 VM（執行 user data）、配發並綁定固定 IP，最後把 `status` 是 stopped 或 terminated 的 VM 停止或終止。所以種子 VM 佔用編號與位址：第一台 `vm-0001`／`10.0.1.11`／`203.0.113.10`，學習者建立的 VM 接在後面。
- 驗證（整句）：`cloud: needs an account name (lowercase letters, digits and hyphens)`、`cloud: region and zone are lowercase names such as egret-north-1 and egret-north-1a`、`cloud: type tiny: needs a name, 1..64 vCPUs, 1..512 GiB, a price above 0 with at most one decimal and a use`、`cloud: images is a list of 1..8 images`、`cloud: type names must be unique`、`cloud: key pair k: needs a name and an ssh-ed25519 public key line (or the path of a .pub file of the machine)`、`cloud: vm web-1: unknown type huge`、`cloud: vm web-1: unknown key pair nope`、`cloud: vm a: userData is a #!/bin/bash or #!/bin/sh script of at most 4000 characters`、`cloud: running and stopped VM names must be unique`、`cloud: a static IP is attached to a, which is not a running or stopped seeded VM`、`cloud: packages: …`（E5 的套件驗證）；VM 名稱不能和課程機器或遠端同名。最多 8 台種子 VM、5 個固定 IP。
- 變體可以整個換掉 `cloud`（例如多一台種子 VM，讓學習者的 VM 拿到不同的 ID 與 IP），抄答案就不會通過。

## 7. 檢查（`egret-checks.ts`）

| 種類與欄位 | 意義 |
|---|---|
| `cloud-vm`：`name`、`absent?` | 有（沒有）這個名稱的 VM；absent 時終止的也算沒有 |
| `status?`、`type?`、`image?`、`key?`、`staticIp?: boolean` | VM 的紀錄 |
| `userData?: 'succeeded' \| 'failed' \| 'none'` | 第一次開機的 user data 結束狀態 0、非 0、沒有 user data |
| `restarted?: true` | 停止後再啟動過（`events` 裡有 started） |
| `installed?: ['nginx']`、`active?: ['nginx']` | VM 上裝了這些套件、這些 unit 在執行（沒寫副檔名是 `.service`） |
| `http?: { path?, status?, body? }` | 從學習者的機器連 VM **目前**的公有 IP（或固定 IP）：狀態碼與內容含有的文字（要求 VM 在執行） |
| `file?: { path, contains? }` | VM 磁碟上的檔案：執行中、停止的，或終止後保留的磁碟 |
| `cloud-disk`：`vm`、`status: 'in-use' \| 'available' \| 'deleted'` | 那台 VM 的根磁碟還在使用、保留下來、已經刪除 |
| `cloud-key`：`name`、`absent?`、`publicKey?` | 有（沒有）這個金鑰對；`publicKey` 是機器上的 .pub 檔，比對公鑰本身 |

說明例：`白鷺雲應該有名為 web-1 的虛擬機（狀態 running、機型 std-2、映像 ubuntu-24.04、金鑰對 mei-laptop、沒有綁定固定 IP、初始化腳本執行成功、安裝了 nginx、nginx 在執行、它的公有 IP 的 / 回應 200，內容含有「lighthouse web-1」、磁碟上有 /var/www/html/index.html（含有「lighthouse」））`、`虛擬機 web-1 的根磁碟應該保留下來（available）`；訊息例：`它的機型是 micro-1`、`它沒有金鑰對`、`它的初始化腳本以結束狀態 100 失敗`、`它沒有停止後再啟動過`、`它的 nginx.service 是 inactive`、`203.0.113.10 的 80 埠沒有程式在監聽`、`它是 terminated，沒有機器可以檢查`、`它的根磁碟 disk-0001 已經刪除`、`它的公鑰不是 /home/mei/.ssh/id_ed25519.pub`。E7 的 `ssh` 檢查（`{ kind: 'ssh', host: 'web-1', user: 'ubuntu', method: 'publickey', allowed: true }`）以 VM 的名稱就能用。檢查的驗證：`a cloud-vm check with absent checks nothing else`、`a cloud-vm check with http needs a running VM`、`a cloud-vm check's userData is succeeded, failed or none`、`a cloud-disk check needs a VM name and a status: in-use, available or deleted` 等。

## 8. 偏差（刻意的模型）

- **只有 `#!/bin/bash`、`#!/bin/sh` 的指令稿**：`#cloud-config`（packages、users、write_files…）被拒絕並說明只在課文；cloud-init 的其他模組、`per-boot`／`per-instance` 資料夾、instance metadata（169.254.169.254）不模擬。user data 只能用模擬環境有的指令（`apt`，沒有 `apt-get`；不能下載外部的安裝腳本）。
- **沒有安全群組與供應商的防火牆**（CLD04 的主題）：VM 的所有埠對學習者的機器都開放，VM 上的 `ufw`／`nft`（E16）照常有效。
- **私有 IP 的可達性**以「同一個子網路」判斷，沒有路由表、VPC 與 NAT 閘道；VM 可以連到學習者的機器。
- **開機**是瞬間的：沒有 pending／stopping 的中間狀態，建立的指令回來時 user data 已經跑完；`uptime` 是 0 分鐘；再開機時 `/tmp` 不清空、`journal` 接在後面。
- **只有一個區域與可用區**，沒有配額、Spot、休眠、快照、自訂映像、磁碟掛載與調整大小、執行個體儲存；映像的登入使用者固定是 `ubuntu`。
- **價格**是教學用的虛構數字，帳單是「目前的資源×單價」的估算，沒有累計用量、免費額度與稅。

## 9. 課程作者要知道的事

- 學習者的機器寫 `profile: 'cloud'`、一對 ed25519 金鑰（`keyPair(…)` 的私鑰與 `.pub`，E7）與一個初始化腳本；`cloud: { account: 'lighthouse-dev' }` 就能開始。要示範「停止 vs 終止」就種一台 `status: 'stopped'` 或帶 `userData` 寫資料的 VM。
- 第一次 `ssh` 到新的 VM 會問主機金鑰（E7）：解答寫 `ssh -o StrictHostKeyChecking=accept-new ubuntu@IP …`，或先 `egret vm console VM` 核對指紋（課文的好題材）。每次停止再啟動都換 IP，所以 known_hosts 會累積不同的位址；同一台 VM 的金鑰不變。
- 公有 IP 是可預測的（依序配發），但檢查請用 `cloud-vm` 的 `http`（它找 VM 目前的位址），不要把 IP 寫死在 `http` 檢查裡；變體多種一台 VM 就能讓位址不同。
- `egret vm create` 的輸出包含 user data 的結束狀態，主控台（`egret vm console`）與 `/var/log/cloud-init-output.log`（要 `sudo`）有完整輸出——適合教「指令稿失敗了怎麼查」：用 `set -e` 與一個打錯的套件名稱（`E: Unable to locate package …`，結束狀態 100）。
- 機型的選擇只能從 `egret vm types` 的說明、帳單、`egret vm show`／`egret vm console`（vCPU）與 VM 上的 `top -bn1`（`MiB Mem`）看出差別（profile 裡沒有 `nproc`、`free`）；模擬不會因為機型太小而變慢或 OOM（見 §10）。
- 參考解答的每個指令都要成功（E7 起的規則）：`egret vm terminate` 之後再 `egret vm show` 可以，但不要 `egret vm start` 一台已終止的 VM。

## 10. 範例操作

```
mei@mei-laptop:~$ egret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519.pub
Imported key pair mei-laptop (ED25519 SHA256:LdkwiDn1qCSX2tCWs2UVY9WDiJayXG5mBWUtcaAKRMg)
mei@mei-laptop:~$ cat init-web.sh
#!/bin/bash
apt install -y nginx
echo "<h1>lighthouse web-1</h1>" > /var/www/html/index.html
mei@mei-laptop:~$ egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data init-web.sh
Created vm-0001 (web-1) in egret-north-1a
  Type:       std-2 (2 vCPU, 8 GiB)
  Image:      ubuntu-24.04
  Public IP:  203.0.113.10
  Private IP: 10.0.1.11
  User data:  exit status 0 (egret vm console web-1 shows its output)
Log in with: ssh ubuntu@203.0.113.10
mei@mei-laptop:~$ curl -s http://203.0.113.10/
<h1>lighthouse web-1</h1>
mei@mei-laptop:~$ ssh -o StrictHostKeyChecking=accept-new ubuntu@203.0.113.10 'hostname; systemctl is-active nginx'
Warning: Permanently added '203.0.113.10' (ED25519) to the list of known hosts.
web-1
active
mei@mei-laptop:~$ egret vm stop web-1
Stopped vm-0001 (web-1)
Released public IP 203.0.113.10
mei@mei-laptop:~$ egret billing
RESOURCE               STATUS   PER HOUR  PER MONTH
vm-0001 web-1 (std-2)  stopped  0.00      0
disk-0001 (20 GB)      in-use   0.08      60
TOTAL                           0.08      60
（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）
mei@mei-laptop:~$ egret vm start web-1
Started vm-0001 (web-1)
Public IP: 203.0.113.11
mei@mei-laptop:~$ curl -s http://203.0.113.11/
<h1>lighthouse web-1</h1>
mei@mei-laptop:~$ egret vm terminate web-1
Terminated vm-0001 (web-1)
Deleted root disk disk-0001 (20 GB)
mei@mei-laptop:~$ egret disk list
No disks.
```

## 11. 測試

| 檔案 | 內容 |
|---|---|
| `tests/terminal-e41.test.ts` | profile 與分界（以下沒有 egret、資料與檢查說 E41、沒有帳號）、help 與 man；課程資料的驗證與種子（金鑰對、running／stopped／terminated 的 VM、固定 IP）；`account`、`types`、`images`、每個說明頁（`--help`、`-h`、`egret help`）、用法錯誤與其他錯誤、私鑰被拒、金鑰對的指紋與 `ssh-keygen -l` 相同；確定性（兩次的輸出、ID、位址相同）與速度 |
| `tests/terminal-e41-vm.test.ts` | 建立（list、show）、user data 由 E8 執行（apt 裝 nginx、主控台、curl 200）、失敗的 user data、`#cloud-config` 與其他檔案被拒；以匯入的金鑰 ssh（E7）與 VM 上的狀態、主機金鑰指紋、沒有金鑰對時 `Permission denied (publickey)`、私有 IP 只在子網路裡；停止與啟動（公有 IP 改變、資料與網頁還在、user data 不再執行、主機金鑰不變）、固定 IP（停止再啟動不變、解除綁定換新 IP、釋出）、改機型；終止（根磁碟刪除、`--keep-disk` 保留並收費、刪除磁碟、名稱可重用）；帳單；`egret-account.ts` 的純函式 |
| `tests/terminal-e41-checks.test.ts` | `cloud-vm`（全部欄位、每個失敗訊息、停止的 VM 與保留磁碟的檔案）、`cloud-disk`、`cloud-key`、E7 的 `ssh` 檢查用在 VM、檢查的驗證；一題 CLD03 形式的練習（種子 VM、解答、典型錯誤、變體）通過 `terminalContentProblems` |
| `tests/support/cloud-fixture.ts` | 只供測試：cld-41（梅的筆電、金鑰、init-web.sh、broken.sh、note.sh、cloud.yaml）、`withCloud`、`session`、`lab` |

`tests/terminal-e1.test.ts` 的 `PROFILES` 加上 `cloud`；`tests/cloud-capability.test.ts` 的 `CLOUD_STAGES_BUILT` 成為 `['E41']`：CLD03 可以建立大綱，CLD10 改成只缺 E42。

## 12. 沒有把握的地方（依記得的格式寫，並在此註明）

- **cloud-init 的輸出**：真實的 `/var/log/cloud-init-output.log` 有 `Cloud-init v. … running 'modules:final'` 等時間戳記的行，這裡只用自己的頭尾兩行；主控台的 `-----BEGIN SSH HOST KEY FINGERPRINTS-----` 區塊照 cloud-init 的格式寫，金鑰類型只有 ED25519。
- **映像的細節**：`60-cloudimg-settings.conf`、`90-cloud-init-users` 的檔名與內容依記得的 Ubuntu 雲端映像寫；`/etc/os-release` 只有幾個欄位；`df` 的已用空間是固定的 2.1G。
- **egret 本身是虛構的**，它的語法與訊息刻意不同於任何真實廠商；如果課文要對照真實的工具，請只講概念（機型、映像、金鑰對、user data、停止與終止），不要列真實的指令。
