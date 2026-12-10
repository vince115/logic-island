import type { TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { TerminalCloud, TerminalCloudVm } from '@/lib/terminal/egret-lesson';
import { keyPair } from '@/lib/terminal/ssh';
import type { LessonContent } from '../schema';

/*
 * CLD03 雲端虛擬機 (CLD-2, terminal-sim; the blueprint's deployment-simulator activity as terminal content). A terminal
 * lesson on the cloud profile (engine stage E41, docs/curriculum/CLD0_E41_CLOUD.md) with E7's ssh and E8's scripts: 梅
 * (user mei on mei-laptop), an engineer of the made-up online bookshop 「燈塔書房」, works in the development account
 * lighthouse-dev of the made-up provider 「白鷺雲」 (its VM service 鷺機, its disks 鷺碟) with egret, the provider's
 * made-up CLI. Taught: what a VM is made of (image, machine type, key pair, user data, root disk, private and public IP);
 * choosing a type from the types table and the bill by the workload's needs (the simulation never runs slower on a type
 * that is too small: the lesson says so); importing the public key (the private key is refused), the first ssh with the
 * host key fingerprint from egret vm console, accept-new; a #!/bin/bash user data script with set -e that installs nginx
 * with apt (the simulation has no apt-get) and writes the page, run once as root at the first boot; reading a failed
 * script from the console; stop and start (the ephemeral public IP changes, the disk and its data stay, the script does
 * not run again), resize only while stopped, a static IP that survives stop and start; terminate (the root disk is
 * deleted unless --keep-disk); what is still billed while stopped (the disk, a static IP not on a running VM). Prices
 * are E41's teaching numbers (std-2 12.0 元/h as in CLD02; a disk 3 元/GB/month; an idle static IP 0.5 元/h; 730 hours a
 * month). #cloud-config is described in the text only and marked as not simulated. Every transcript output was produced
 * by replaying it on the engine.
 */

const HOME = '/home/mei';
const dir = (path: string, owner = 'root', mode = 0o755): TerminalFile => ({ path, kind: 'dir', mode, owner });
const file = (path: string, content: string, owner = 'mei', mode = 0o644): TerminalFile => ({ path, kind: 'file', mode, owner, content });

/** Mei's key: what ssh-keygen makes on mei-laptop (keySeed cld03-mei). */
const KEY = keyPair(`cld03-mei:mei:${HOME}/.ssh/id_ed25519`, 'mei@mei-laptop');
const KEY_FILES = [dir('/home'), dir(HOME, 'mei', 0o750), dir(`${HOME}/.ssh`, 'mei', 0o700),
  file(`${HOME}/.ssh/id_ed25519`, KEY.privateText, 'mei', 0o600), file(`${HOME}/.ssh/id_ed25519.pub`, `${KEY.publicLine}\n`)];
const MEI_KEY = { name: 'mei-laptop', publicKey: `${HOME}/.ssh/id_ed25519.pub` };
const ACCOUNT = 'lighthouse-dev';

const script = (...lines: string[]) => ['#!/bin/bash', ...lines, ''].join('\n');
const page = (title: string) => `echo "<h1>Lighthouse Books ${title}</h1>" > /var/www/html/index.html`;
const WEB_INIT = script('# 燈塔書房的網站主機：第一次開機時由 cloud-init 以 root 執行一次', 'set -e', 'apt install -y nginx', page('web-1'), 'systemctl enable --now nginx');
const BROKEN_INIT = script('set -e', 'apt install -y ngnix', page('web-2'), 'systemctl enable --now nginx');
const SHOP_INIT = script('set -e', 'apt install -y ngnix', page('shop'));
const REPORT_INIT = script('mkdir -p /srv/reports', 'echo "month,orders,revenue" > /srv/reports/2026-11.csv', 'echo "2026-11,1834,612400" >> /srv/reports/2026-11.csv');

const laptop = (id: string, title: string, extra: TerminalFile[], cloud: TerminalCloud): TerminalMachine => ({
  id, title, user: 'mei', host: 'mei-laptop', cwd: HOME, profile: 'cloud', address: '192.168.1.20', keySeed: 'cld03-mei',
  now: '2026-12-09 10:00:00', boot: '2026-12-09 08:00:00', files: [...KEY_FILES, ...extra], cloud,
});
const vm = (name: string, type: string, more: Partial<TerminalCloudVm> = {}): TerminalCloudVm => ({ name, type, image: 'ubuntu-24.04', key: 'mei-laptop', ...more });

/** The sections' machines: an empty account; a trial VM; the bookshop's web-1. */
const LAPTOP = laptop('cld03-laptop', '梅的筆電 mei-laptop（白鷺雲的開發帳號，還沒有任何資源）',
  [file(`${HOME}/init-web.sh`, WEB_INIT), file(`${HOME}/broken-web.sh`, BROKEN_INIT)], { account: ACCOUNT });
const TRIAL = laptop('cld03-trial', '梅的筆電 mei-laptop（帳號裡有一台 micro-1 的試用機 test-1）', [], { account: ACCOUNT, keypairs: [MEI_KEY], vms: [vm('test-1', 'micro-1')] });
const WEB = laptop('cld03-web', '梅的筆電 mei-laptop（帳號裡有執行中的網站主機 web-1）', [], { account: ACCOUNT, keypairs: [MEI_KEY], vms: [vm('web-1', 'std-2', { userData: WEB_INIT })] });

/** The exercises' machines. */
const LAUNCH = laptop('cld03-launch', '梅的筆電 mei-laptop（白鷺雲的開發帳號，還沒有任何資源）', [], { account: ACCOUNT });
const shopCloud = (before: TerminalCloudVm[]): TerminalCloud => ({ account: ACCOUNT, keypairs: [MEI_KEY], vms: [...before, vm('shop-web', 'std-2', { userData: SHOP_INIT })] });
const FIX = laptop('cld03-fix', '梅的筆電 mei-laptop（shop-web 的初始化腳本失敗了）', [file(`${HOME}/shop-web.sh`, SHOP_INIT)], shopCloud([]));
const cleanupCloud = (reportDisk: number): TerminalCloud => ({
  account: ACCOUNT, keypairs: [MEI_KEY], addresses: [{}],
  vms: [vm('web-1', 'std-2', { userData: WEB_INIT }), vm('report-1', 'cpu-4', { userData: REPORT_INIT, diskSize: reportDisk }), vm('old-test', 'micro-1', { image: 'ubuntu-22.04', keepDisk: true })],
});
const CLEANUP = laptop('cld03-cleanup', '梅的筆電 mei-laptop（月底的開發帳號：三台虛擬機與一個固定 IP）', [], cleanupCloud(20));

const SSH = 'ssh -o StrictHostKeyChecking=accept-new';
const heredoc = (path: string, text: string) => `cat > ${path} <<'EOF'\n${text}EOF`;
const FAIR = script('set -e', 'apt install -y nginx', page('autumn fair'));
const FAIR_CREATE = 'egret vm create --name fair-web --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data fair.sh';
const IMPORT = 'egret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519.pub';
const SHOP_CREATE = 'egret vm create --name shop-web --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data shop-web.sh';

export const CLD03: LessonContent = {
  lessonId: 'CLD03',
  motivation: '燈塔書房決定先在白鷺雲的開發帳號 lighthouse-dev 試跑網站。工程師梅要開第一台雲端虛擬機，畫面一次問了好幾件事：用哪個映像、哪種機型、哪一把金鑰、開機時要不要執行什麼。選太大的機型，每個月平白多付幾千元；忘了放金鑰，主機開起來了卻沒有人登得進去；一台一台手動裝軟體，第二台就和第一台不一樣；以為「停止」就不用錢，月底帳單卻還有磁碟與固定 IP 的費用；把「終止」當成「關機」，資料就跟著根磁碟一起刪掉了。這一課在模擬的白鷺雲上用命令列工具 `egret` 操作：依工作負載選擇機型，匯入金鑰對並用 ssh 登入，用初始化腳本讓新主機開機時自動裝好 nginx，最後分清楚停止與終止對資料、IP 與費用的影響。',
  sections: [
    {
      id: 'cld03-s-vm', title: '一台雲端虛擬機由哪些東西組成',
      blocks: [
        { type: 'p', text: 'CLD01 說過，IaaS 租的是虛擬化的硬體：白鷺雲的「鷺機」在業者的實體主機上切出一台虛擬機（virtual machine，VM），作業系統以上的事都由租用者負責。建立一台虛擬機時要決定的東西，幾乎都可以對應到自己組一台電腦時的選擇：' },
        { type: 'table', head: ['項目', '是什麼', '白鷺雲的例子'], rows: [
          ['映像（image）', '開機磁碟的範本：作業系統與預先裝好的軟體。每台虛擬機的根磁碟都從映像複製出來', '`ubuntu-24.04`、`ubuntu-22.04`（登入的使用者都是 `ubuntu`）'],
          ['機型（machine type，也稱執行個體類型）', 'vCPU 的數量與記憶體大小，也決定每小時的價格', '`micro-1`、`std-2`、`std-4`、`cpu-4`、`mem-2`'],
          ['金鑰對（key pair）', '登入用的 SSH 公鑰；開機時放進登入使用者的 `~/.ssh/authorized_keys`', '`mei-laptop`（梅的筆電的公鑰）'],
          ['初始化腳本（user data）', '第一次開機時自動執行一次的指令稿，用來安裝與設定軟體', '`--user-data init-web.sh`'],
          ['根磁碟（root disk）', '「鷺碟」的一顆虛擬磁碟，裝著作業系統與資料；預設 20 GB', '`disk-0001`'],
          ['私有 IP 與公有 IP', '私有 IP 只在雲端的子網路裡用，從建立到終止都不變；公有 IP 讓網際網路連得到它', '`10.0.1.11`；`203.0.113.10`'],
        ] },
        { type: 'p', text: '`egret` 是白鷺雲的命令列工具（課程虛構，語法不同於任何真實廠商的工具）。在梅的筆電上先看帳號、可以用的映像與機型：' },
        { type: 'example', id: 'cld03-catalog' },
        { type: 'p', text: '帳號是 CLD02 規劃的開發帳號 lighthouse-dev，區域是 `egret-north-1`、可用區 `egret-north-1a`：虛擬機與它的磁碟屬於某一個可用區。機型表的價格是教學用的虛構數字（std-2 每小時 12.0 元，和 CLD02 的「標準主機」相同），最後一行的說明很重要：停止的虛擬機不收機型的費用，但這不代表它完全不花錢，第六節會看帳單。映像方面，新主機通常選最新的 LTS（長期支援版）`ubuntu-24.04`，它的安全性更新期限最長；只有應用程式還不支援新版時，才選舊的 `ubuntu-22.04`。兩個映像登入的使用者都是 `ubuntu`。' },
        { type: 'callout', tone: 'note', title: '模擬環境的範圍', text: '白鷺雲、`egret` 與它的價格都是課程虛構的，帳號裡的虛擬機、磁碟與 IP 也都是模擬的：開機是瞬間完成的，沒有「啟動中」「停止中」這些中間狀態；只有一個區域與可用區；沒有安全群組與供應商的防火牆（CLD04 的主題），所以這一課的虛擬機每個埠都連得到。虛擬機本身是一台模擬的 Ubuntu：可以 ssh 進去、用 apt 裝套件、用 systemctl 管服務，和 Linux 島學過的一樣。' },
      ],
    },
    {
      id: 'cld03-s-login', title: '金鑰對與第一次登入',
      blocks: [
        { type: 'p', text: 'Ubuntu 的雲端映像關閉了密碼登入（`/etc/ssh/sshd_config.d/60-cloudimg-settings.conf` 寫著 `PasswordAuthentication no`），所以新主機只能用 SSH 金鑰登入。做法是先把筆電的公鑰（LNX12 用 `ssh-keygen` 做的 `~/.ssh/id_ed25519.pub`）匯入成白鷺雲的金鑰對，建立虛擬機時用 `--key` 指定它；第一次開機時，cloud-init 把公鑰寫進 `ubuntu` 的 `~/.ssh/authorized_keys`。私鑰從頭到尾都留在筆電上，`egret` 也會拒絕私鑰檔。' },
        { type: 'example', id: 'cld03-login' },
        { type: 'p', text: '金鑰對的指紋和 `ssh-keygen -lf` 算出來的相同，可以用來確認匯入的是哪一把鑰匙。第一次連到新主機時，ssh 會問要不要信任它的主機金鑰（LNX12）：主機金鑰是虛擬機自己在第一次開機時產生的，和梅的金鑰對無關。要確認連到的真的是自己的虛擬機，可以看 `egret vm console`：主控台輸出裡 `BEGIN SSH HOST KEY FINGERPRINTS` 那一段是虛擬機開機時印出的主機金鑰指紋，和 ssh 問的指紋相同，才用 `-o StrictHostKeyChecking=accept-new` 接受並寫進 known_hosts。之後再連同一個位址就不會再問。' },
        { type: 'callout', tone: 'warning', title: '沒有金鑰對的虛擬機，沒有人登得進去', text: '建立時忘了 `--key`，`egret` 會提醒「nobody can log in with a key」：映像關閉了密碼登入，authorized_keys 是空的，連擁有者也進不去。金鑰對只在第一次開機時寫入，事後在 `egret` 裡匯入金鑰也不會出現在已經開機的主機上。最省事的補救是終止它、帶上 `--key` 重新建立，所以初始化的工作要寫成腳本，重建一次只要一行指令。另一個常見錯誤是把私鑰 `id_ed25519` 當成要上傳的檔案：上傳的永遠是 `.pub`。' },
      ],
    },
    {
      id: 'cld03-s-types', title: '依工作負載選擇機型',
      blocks: [
        { type: 'p', text: '選機型的思考順序是：這個工作缺的是什麼（CPU 還是記憶體），需要多少，再從符合需求的機型裡選每小時最便宜的。白鷺雲的五種機型可以分成三類：std 是 CPU 與記憶體平衡的一般用途，cpu 是每個 vCPU 配的記憶體較少、適合運算密集，mem 是每個 vCPU 配的記憶體較多、適合把資料放在記憶體裡的服務。一個月以 730 小時計（教學用的虛構價格）：' },
        { type: 'table', head: ['工作負載', '需要', '符合的機型', '選擇與每月費用'], rows: [
          ['開發用的測試機，偶爾登入試指令', '1 vCPU、1 GiB 就夠', '全部', '`micro-1`：1.5 × 730 ＝ 1095 元'],
          ['書店網站（nginx 與應用程式）', '2 vCPU、8 GiB，兩者都用得到', '`std-2`、`std-4`、`cpu-4`、`mem-2`', '`std-2`：12.0 × 730 ＝ 8760 元'],
          ['書封圖片的批次轉檔', '4 vCPU，記憶體 8 GiB 就夠', '`std-4`、`cpu-4`', '`cpu-4`：20.0 × 730 ＝ 14600 元（std-4 要 17520 元，多付的是用不到的記憶體）'],
          ['書目搜尋的記憶體快取', '12 GiB 記憶體，CPU 用得很少', '`std-4`、`mem-2`', '`mem-2`：16.0 × 730 ＝ 11680 元（std-4 要 17520 元，多付的是用不到的 vCPU）'],
        ] },
        { type: 'p', text: '「需要多少」最好來自量測，而不是猜：先用估計的機型上線，用監控看一段時間的 CPU 使用率與記憶體用量，再調整。改機型（resize）要先停止虛擬機，啟動後才是新的 vCPU 與記憶體；停止再啟動會換一個公有 IP（第五節），所以要挑沒有人使用的時間做。下面把試用機 test-1 從 micro-1 改成 std-2，用 `top` 看記憶體的差別：' },
        { type: 'example', id: 'cld03-resize' },
        { type: 'p', text: '在執行中的虛擬機上改機型會被拒絕。停止、改機型、啟動之後，`top` 的 `MiB Mem` 從 1024 變成 8192，帳單上 test-1 的費用也從每小時 1.50 元變成 12.00 元（根磁碟另計，第六節）。' },
        { type: 'callout', tone: 'warning', title: '模擬環境不會因為機型太小而變慢', text: '模擬的虛擬機不會真的跑工作負載：在 micro-1 上執行任何指令都和 std-4 一樣快，也不會因為記憶體不足而出錯。機型的差別只看得到這三處：`egret vm types` 的說明、帳單，以及虛擬機上 `top` 顯示的記憶體。真實的雲端就不同了：記憶體不夠時系統開始把程式換出或由 OOM killer 結束行程，CPU 不夠時請求排隊、回應變慢。所以這一課的選擇要從工作負載的需要與費用推理，而不是試出來的；機型選太大，不會有任何錯誤訊息提醒你，只會反映在帳單上。' },
      ],
    },
    {
      id: 'cld03-s-userdata', title: '用初始化腳本自動設定新主機',
      blocks: [
        { type: 'p', text: '主機開起來之後再 ssh 進去一步一步裝軟體，第一台可以，第十台就會漏步驟，每台也會有些微差異。初始化腳本（user data）把這些步驟寫成指令稿，建立時用 `--user-data` 交給白鷺雲；映像裡的 cloud-init 在第一次開機時以 root、在 `/` 執行它一次，輸出寫進 `/var/log/cloud-init-output.log` 並印在主控台。因為是 root 執行，腳本裡不需要 sudo；也因為沒有人在鍵盤前，安裝指令要加 `-y`，不能等人回答。' },
        { type: 'example', id: 'cld03-userdata' },
        { type: 'p', text: '`init-web.sh` 只有四個動作：`set -e`（任何一個指令失敗就停止，讓腳本的結束狀態不是 0）、用 apt 安裝 nginx、寫首頁、`systemctl enable --now nginx`（開機自動啟動並立刻啟動；Ubuntu 的 nginx 套件安裝後就會啟動，寫出來是為了不依賴套件的預設）。`egret vm create` 回來時腳本已經跑完，`User data: exit status 0` 表示成功，從筆電用 `curl` 連公有 IP 就看到首頁。模擬環境的開機是瞬間的；真實的雲端在建立指令回來之後，開機與腳本還要跑幾十秒到幾分鐘，要等一下才連得到，也要到主控台或日誌確認腳本的結果。' },
        { type: 'p', text: '腳本失敗時，虛擬機一樣會開機、一樣在計費，只是沒有設定好。`broken-web.sh` 把 nginx 打成了 ngnix：' },
        { type: 'example', id: 'cld03-broken' },
        { type: 'p', text: '`egret vm create` 的輸出已經說了 `exit status 100`，`egret vm console` 的最後幾行有 apt 的錯誤 `E: Unable to locate package ngnix`，因為 `set -e`，後面寫首頁與啟動 nginx 的指令都沒有執行，80 埠沒有程式在監聽。查錯的順序是：先看建立時的結束狀態，再看主控台（或登入後 `sudo tail /var/log/cloud-init-output.log`）找第一個錯誤。' },
        { type: 'list', items: [
          '腳本第一行要是 `#!/bin/bash`（或 `#!/bin/sh`）；`egret` 會拒絕其他格式的檔案。',
          '加上 `set -e`。沒有它時，腳本的結束狀態是最後一個指令的：中間的步驟失敗了，結果仍可能是 `exit status 0`，錯誤只躲在日誌裡。',
          '順序要對：先裝套件，再改它的設定檔或網頁目錄；`/var/www/html` 是 nginx 套件建立的，安裝之前寫不進去。',
          '模擬環境只有 `apt`；真實的腳本常用 `apt-get`，因為 apt 自己也提醒它的命令列介面不保證穩定（輸出裡的 WARNING）。兩者在這裡做的是同一件事。',
          '腳本只在第一次開機執行。之後停止再啟動不會再跑，改了腳本也不會套用到已經存在的主機：要用新的腳本，就建立新的虛擬機。',
        ] },
        { type: 'callout', tone: 'note', title: '#cloud-config（只在課文說明，模擬環境不支援）', text: '真實的 cloud-init 除了指令稿，也接受以 `#cloud-config` 開頭的 YAML：`packages:` 列出要安裝的套件、`write_files:` 寫檔案、`runcmd:` 執行指令、`users:` 建立使用者，由 cloud-init 的各個模組依序處理，比自己寫的 shell 腳本更容易保持一致。這個模擬環境只執行 `#!/bin/bash` 與 `#!/bin/sh` 的指令稿，交給它 `#cloud-config` 的檔案會被拒絕；本課只用 shell 腳本。' },
      ],
    },
    {
      id: 'cld03-s-lifecycle', title: '停止、啟動與終止',
      blocks: [
        { type: 'p', text: '虛擬機有三個狀態：running（執行中）、stopped（停止）、terminated（終止）。停止像是把電腦關機：根磁碟與上面的資料都留著，私有 IP 不變；但臨時的公有 IP 會被收回，下次啟動時拿到另一個。終止則是把這台電腦退租：虛擬機不會再回來，根磁碟預設一起刪除。' },
        { type: 'example', id: 'cld03-stop-start' },
        { type: 'p', text: '停止之後連舊的位址 `203.0.113.10` 會逾時，因為那個位址已經不屬於 web-1。啟動之後它拿到 `203.0.113.11`：首頁還在、停止前寫的 `notes.txt` 也還在，nginx 由 systemd 在開機時啟動（`enable` 的作用），主控台寫著初始化腳本不會再執行。主機金鑰沒有變，但 known_hosts 是依位址記的，所以連新位址時又多了一筆（`Warning: Permanently added`）；沒有用 accept-new 時，ssh 會再問一次。' },
        { type: 'p', text: '網址或 DNS 紀錄指向公有 IP 時，每次停止再啟動都要改，很不方便。固定 IP（static IP）是配發給帳號的位址，綁到虛擬機上之後，停止再啟動都不會變，直到自己解除綁定或釋出：' },
        { type: 'example', id: 'cld03-static-ip' },
        { type: 'p', text: '終止是不能復原的。預設的根磁碟會隨著終止刪除；建立時加了 `--keep-disk`，根磁碟會留下來成為 available，資料還在，但繼續計費，直到用 `egret disk delete` 刪掉。終止的虛擬機還會在清單裡留一段時間（terminated），不能再啟動；名稱可以給新的虛擬機用。' },
        { type: 'example', id: 'cld03-terminate' },
        { type: 'table', head: ['', '停止（stop）', '終止（terminate）'], rows: [
          ['根磁碟與資料', '保留', '刪除（建立時用 `--keep-disk` 才保留成 available）'],
          ['公有 IP', '臨時 IP 收回，啟動時換一個；固定 IP 保持綁定', '臨時 IP 收回；固定 IP 解除綁定、留在帳號'],
          ['私有 IP', '不變', '收回'],
          ['之後', '`egret vm start` 開回來，初始化腳本不再執行；可以改機型', '不能再啟動；要再用就建立新的虛擬機'],
          ['機型的費用', '不收', '不收'],
        ] },
        { type: 'callout', tone: 'warning', title: '「終止」不是「關機」', text: '有些人把 terminate 當成關機，下個月想開回來時才發現資料已經跟根磁碟一起刪除了。只是暫時不用、之後還要用的主機用 stop；確定不要了、資料也不需要（或已經另外備份）才 terminate。反過來，確定不要的測試機只用 stop，它的磁碟就會一直收費。' },
      ],
    },
    {
      id: 'cld03-s-cost', title: '停止時還在付的錢',
      blocks: [
        { type: 'p', text: '白鷺雲的帳單（教學用的虛構價格）有三種費用：執行中的虛擬機依機型每小時收費；每顆磁碟每月每 GB 3 元，不管虛擬機有沒有在執行，保留下來的 available 磁碟也收；沒有綁在執行中虛擬機上的固定 IP 每小時 0.5 元（一個月 365 元），因為位址有限，閒置的位址要收費。`egret billing` 依目前的資源估算每小時與每月的費用：' },
        { type: 'example', id: 'cld03-billing' },
        { type: 'p', text: '執行中的 web-1 每月 8760 元，加上 20 GB 的根磁碟 60 元，共 8820 元。停止之後機型的費用歸零，磁碟的 60 元還在；為了讓網址不變而綁上的固定 IP，在虛擬機停止期間也開始每月收 365 元。終止（根磁碟預設一起刪除）並釋出固定 IP，帳單才真的歸零。' },
        { type: 'table', head: ['web-1（std-2、20 GB 的根磁碟）', '每月（元）', '說明'], rows: [
          ['執行中', '8820', '機型 8760 ＋ 磁碟 60'],
          ['停止', '60', '只剩磁碟'],
          ['停止，綁著固定 IP', '425', '磁碟 60 ＋ 固定 IP 365'],
          ['終止（預設）', '0', '根磁碟一起刪除'],
          ['終止，用了 `--keep-disk`', '60', '保留的磁碟繼續收費'],
        ] },
        { type: 'p', text: '所以「停止」適合幾天或幾週後還要用的主機：省下大部分的錢，資料與設定都留著。開發帳號很容易累積被遺忘的資源，月底可以照這個順序整理：`egret vm list` 找停止很久或沒有人認領的虛擬機（建立時用 `--tag owner=mei` 標上負責人，之後才知道該問誰），`egret disk list` 找 available 的磁碟，`egret ip list` 找沒有綁定的固定 IP，處理完再用 `egret billing` 確認。' },
        { type: 'callout', tone: 'tip', title: '先停止，觀察一陣子，再終止', text: '不確定一台主機還有沒有人在用時，先停止它並通知可能在用的人，等一段時間沒有人反應再終止。停止可以隨時開回來，終止不行。要保留的資料先備份到別的地方（例如之後課程的物件儲存），不要只靠「沒有終止」來保存資料。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  terminal: {
    machines: [LAPTOP, TRIAL, WEB, LAUNCH, FIX, CLEANUP],
    examples: [
      {
        id: 'cld03-catalog', title: '帳號、映像與機型', machine: 'cld03-laptop',
        description: '看 egret 設定的帳號、區域與可用區，列出可以用的映像與機型（價格是教學用的虛構數字）。',
        steps: [
          { command: 'egret account', output: "Account: lighthouse-dev\nRegion:  egret-north-1\nZone:    egret-north-1a" },
          { command: 'egret vm images', output: "IMAGE         OS                LOGIN USER\nubuntu-24.04  Ubuntu 24.04 LTS  ubuntu\nubuntu-22.04  Ubuntu 22.04 LTS  ubuntu" },
          { command: 'egret vm types', output: "TYPE     VCPU  MEMORY  PRICE/HR  FOR\nmicro-1  1     1 GiB   1.5       測試、流量很小的網站\nstd-2    2     8 GiB   12.0      一般網站與應用程式（CPU 與記憶體平衡）\nstd-4    4     16 GiB  24.0      流量較大的網站\ncpu-4    4     8 GiB   20.0      影像轉檔、批次運算（CPU 密集）\nmem-2    2     16 GiB  16.0      快取、記憶體內資料庫（記憶體密集）\n（價格是教學用的虛構數字，單位：元；停止的虛擬機不收機型的費用）" },
        ],
      },
      {
        id: 'cld03-login', title: '匯入金鑰對、建立試用機並登入', machine: 'cld03-laptop',
        description: '私鑰被拒絕，匯入公鑰；建立 micro-1 的 test-1；第一次 ssh 時核對主控台印出的主機金鑰指紋，再接受並登入。',
        steps: [
          { command: 'egret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519', output: "egret: error: the file is not an OpenSSH public key (ssh-ed25519 AAAA… comment); import the .pub file, never the private key" },
          { command: IMPORT, output: "Imported key pair mei-laptop (ED25519 SHA256:KX59zqRWKZSmA3mOFGFGEmavBsaTeK+CIy4WdQKkZwo)" },
          { command: 'ssh-keygen -lf ~/.ssh/id_ed25519.pub', output: "256 SHA256:KX59zqRWKZSmA3mOFGFGEmavBsaTeK+CIy4WdQKkZwo mei@mei-laptop (ED25519)" },
          { command: 'egret vm create --name test-1 --image ubuntu-24.04 --type micro-1 --key mei-laptop', output: "Created vm-0001 (test-1) in egret-north-1a\n  Type:       micro-1 (1 vCPU, 1 GiB)\n  Image:      ubuntu-24.04\n  Public IP:  203.0.113.10\n  Private IP: 10.0.1.11\n  User data:  none\nLog in with: ssh ubuntu@203.0.113.10" },
          { command: 'ssh ubuntu@203.0.113.10 hostname', output: "The authenticity of host '203.0.113.10 (203.0.113.10)' can't be established.\nED25519 key fingerprint is SHA256:NfjeAN0D6ZjH/x5RquAB9PpOzzq2tdLOw9wuIazVfpM.\nThis key is not known by any other names.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? （模擬環境沒有鍵盤輸入：先確認指紋，再用 ssh -o StrictHostKeyChecking=accept-new 或 ssh-keyscan 加入 known_hosts）\nHost key verification failed." },
          { command: 'egret vm console test-1 | grep ED25519', output: "256 SHA256:NfjeAN0D6ZjH/x5RquAB9PpOzzq2tdLOw9wuIazVfpM root@test-1 (ED25519)" },
          { command: `${SSH} ubuntu@203.0.113.10 'hostname; whoami'`, output: "Warning: Permanently added '203.0.113.10' (ED25519) to the list of known hosts.\ntest-1\nubuntu" },
          { command: "ssh ubuntu@203.0.113.10 'cat ~/.ssh/authorized_keys; cat /etc/ssh/sshd_config.d/60-cloudimg-settings.conf'", output: "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOQifPgsNLr0rR8zxBzzV+n//GIzAsGVwiGNVukUrMSn mei@mei-laptop\nPasswordAuthentication no" },
        ],
      },
      {
        id: 'cld03-resize', title: '把 micro-1 改成 std-2', machine: 'cld03-trial',
        description: '執行中不能改機型；停止、改機型、啟動之後，記憶體從 1 GiB 變成 8 GiB，帳單也跟著改變。',
        steps: [
          { command: `${SSH} ubuntu@203.0.113.10 'top -bn1 | head -n 4'`, output: "Warning: Permanently added '203.0.113.10' (ED25519) to the list of known hosts.\ntop - 10:00:00 up 0 min,  1 user,  load average: 0.00, 0.00, 0.00\nTasks:   3 total,   0 running,   3 sleeping,   0 stopped,   0 zombie\n%Cpu(s):  0.0 us,  0.0 sy,  0.0 ni, 100.0 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st\nMiB Mem :   1024.0 total,    755.5 free,     12.5 used,    256.0 buff/cache" },
          { command: 'egret vm resize test-1 --type std-2', output: "egret: error: stop vm-0001 (test-1) before changing its type (it is running)" },
          { command: 'egret vm stop test-1', output: "Stopped vm-0001 (test-1)\nReleased public IP 203.0.113.10" },
          { command: 'egret vm resize test-1 --type std-2', output: "Changed vm-0001 (test-1) from micro-1 to std-2" },
          { command: 'egret vm start test-1', output: "Started vm-0001 (test-1)\nPublic IP: 203.0.113.11" },
          { command: `${SSH} ubuntu@203.0.113.11 'top -bn1 | head -n 4'`, output: "Warning: Permanently added '203.0.113.11' (ED25519) to the list of known hosts.\ntop - 10:00:00 up 0 min,  1 user,  load average: 0.00, 0.00, 0.00\nTasks:   3 total,   0 running,   3 sleeping,   0 stopped,   0 zombie\n%Cpu(s):  0.0 us,  0.0 sy,  0.0 ni, 100.0 id,  0.0 wa,  0.0 hi,  0.0 si,  0.0 st\nMiB Mem :   8192.0 total,   7923.5 free,     12.5 used,    256.0 buff/cache" },
          { command: 'egret billing', output: "RESOURCE                STATUS   PER HOUR  PER MONTH\nvm-0001 test-1 (std-2)  running  12.00     8760\ndisk-0001 (20 GB)       in-use   0.08      60\nTOTAL                            12.08     8820\n（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）" },
        ],
      },
      {
        id: 'cld03-userdata', title: '用初始化腳本裝好 nginx', machine: 'cld03-laptop',
        description: '以 init-web.sh 建立 web-1：腳本在第一次開機時安裝並啟動 nginx、寫好首頁，從筆電用 curl 就連得到。',
        steps: [
          { command: 'cat init-web.sh', output: "#!/bin/bash\n# 燈塔書房的網站主機：第一次開機時由 cloud-init 以 root 執行一次\nset -e\napt install -y nginx\necho \"<h1>Lighthouse Books web-1</h1>\" > /var/www/html/index.html\nsystemctl enable --now nginx" },
          { command: IMPORT, output: "Imported key pair mei-laptop (ED25519 SHA256:KX59zqRWKZSmA3mOFGFGEmavBsaTeK+CIy4WdQKkZwo)" },
          { command: 'egret vm create --name web-1 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data init-web.sh', output: "Created vm-0001 (web-1) in egret-north-1a\n  Type:       std-2 (2 vCPU, 8 GiB)\n  Image:      ubuntu-24.04\n  Public IP:  203.0.113.10\n  Private IP: 10.0.1.11\n  User data:  exit status 0 (egret vm console web-1 shows its output)\nLog in with: ssh ubuntu@203.0.113.10" },
          { command: 'curl -s http://203.0.113.10/', output: "<h1>Lighthouse Books web-1</h1>" },
          { command: `${SSH} ubuntu@203.0.113.10 'systemctl is-active nginx; sudo tail -n 3 /var/log/cloud-init-output.log'`, output: "Warning: Permanently added '203.0.113.10' (ED25519) to the list of known hosts.\nactive\nSetting up nginx (1.24.0-2ubuntu7) ...\nCreated symlink /etc/systemd/system/multi-user.target.wants/nginx.service → /usr/lib/systemd/system/nginx.service.\ncloud-init: user data finished with exit status 0" },
        ],
      },
      {
        id: 'cld03-broken', title: '初始化腳本失敗了', machine: 'cld03-laptop',
        description: '套件名稱打錯的腳本：建立的輸出就有結束狀態，主控台有 apt 的錯誤，網站連不上。',
        steps: [
          { command: 'cat broken-web.sh', output: "#!/bin/bash\nset -e\napt install -y ngnix\necho \"<h1>Lighthouse Books web-2</h1>\" > /var/www/html/index.html\nsystemctl enable --now nginx" },
          { command: IMPORT, output: "Imported key pair mei-laptop (ED25519 SHA256:KX59zqRWKZSmA3mOFGFGEmavBsaTeK+CIy4WdQKkZwo)" },
          { command: 'egret vm create --name web-2 --image ubuntu-24.04 --type std-2 --key mei-laptop --user-data broken-web.sh', output: "Created vm-0001 (web-2) in egret-north-1a\n  Type:       std-2 (2 vCPU, 8 GiB)\n  Image:      ubuntu-24.04\n  Public IP:  203.0.113.10\n  Private IP: 10.0.1.11\n  User data:  exit status 100 (egret vm console web-2 shows its output)\nLog in with: ssh ubuntu@203.0.113.10" },
          { command: 'curl http://203.0.113.10/', output: "curl: (7) Failed to connect to 203.0.113.10 port 80 after 0 ms: Couldn't connect to server" },
          { command: 'egret vm console web-2 | tail -n 5', output: "Building dependency tree... Done\nReading state information... Done\nE: Unable to locate package ngnix\ncloud-init: user data finished with exit status 100\nweb-2 login:" },
          { command: "egret vm show web-2 | grep 'User data'", output: "User data:  failed at the first boot (exit status 100)" },
        ],
      },
      {
        id: 'cld03-stop-start', title: '停止再啟動：公有 IP 換了，資料還在', machine: 'cld03-web',
        description: '在 web-1 上留一個檔案，停止後舊位址連不上；啟動後拿到新的公有 IP，首頁與檔案都在，初始化腳本沒有再執行。',
        steps: [
          { command: 'egret vm list', output: "ID       NAME   TYPE   IMAGE         STATUS   PUBLIC IP     PRIVATE IP\nvm-0001  web-1  std-2  ubuntu-24.04  running  203.0.113.10  10.0.1.11" },
          { command: `${SSH} ubuntu@203.0.113.10 'echo "winter list draft" > notes.txt'`, output: "Warning: Permanently added '203.0.113.10' (ED25519) to the list of known hosts." },
          { command: 'egret vm stop web-1', output: "Stopped vm-0001 (web-1)\nReleased public IP 203.0.113.10" },
          { command: 'egret vm list', output: "ID       NAME   TYPE   IMAGE         STATUS   PUBLIC IP  PRIVATE IP\nvm-0001  web-1  std-2  ubuntu-24.04  stopped  -          10.0.1.11" },
          { command: 'curl -m 3 http://203.0.113.10/', output: "curl: (28) Failed to connect to 203.0.113.10 port 80 after 3000 ms: Timeout was reached" },
          { command: 'egret vm start web-1', output: "Started vm-0001 (web-1)\nPublic IP: 203.0.113.11" },
          { command: 'curl -s http://203.0.113.11/', output: "<h1>Lighthouse Books web-1</h1>" },
          { command: `${SSH} ubuntu@203.0.113.11 'cat notes.txt; systemctl is-active nginx'`, output: "Warning: Permanently added '203.0.113.11' (ED25519) to the list of known hosts.\nwinter list draft\nactive" },
          { command: 'egret vm console web-1 | tail -n 5', output: "cloud-init: user data runs only at the first boot (not again)\n-----BEGIN SSH HOST KEY FINGERPRINTS-----\n256 SHA256:NfjeAN0D6ZjH/x5RquAB9PpOzzq2tdLOw9wuIazVfpM root@web-1 (ED25519)\n-----END SSH HOST KEY FINGERPRINTS-----\nweb-1 login:" },
        ],
      },
      {
        id: 'cld03-static-ip', title: '固定 IP：停止再啟動也不變', machine: 'cld03-web',
        description: '配發一個固定 IP 並綁到 web-1；停止再啟動之後，網站仍在同一個位址。',
        steps: [
          { command: 'egret ip allocate', output: "Allocated static IP 198.51.100.20" },
          { command: 'egret ip attach 198.51.100.20 --vm web-1', output: "Attached 198.51.100.20 to vm-0001 (web-1)\nReleased public IP 203.0.113.10" },
          { command: 'egret vm stop web-1', output: "Stopped vm-0001 (web-1)\nStatic IP 198.51.100.20 stays attached" },
          { command: 'egret vm start web-1', output: "Started vm-0001 (web-1)\nPublic IP: 198.51.100.20 (static)" },
          { command: 'curl -s http://198.51.100.20/', output: "<h1>Lighthouse Books web-1</h1>" },
          { command: 'egret ip list', output: "ADDRESS        VM\n198.51.100.20  vm-0001 (web-1) running" },
        ],
      },
      {
        id: 'cld03-terminate', title: '終止：根磁碟刪除，或用 --keep-disk 保留', machine: 'cld03-web',
        description: '終止 web-1，根磁碟一起刪除、不能再啟動；用 --keep-disk 建立的 tmp-1 終止後磁碟留下來，直到刪除為止。',
        steps: [
          { command: 'egret vm terminate web-1', output: "Terminated vm-0001 (web-1)\nDeleted root disk disk-0001 (20 GB)" },
          { command: 'egret vm start web-1', output: "egret: error: vm-0001 (web-1) is terminated" },
          { command: 'egret vm create --name tmp-1 --image ubuntu-22.04 --type micro-1 --keep-disk', output: "Created vm-0002 (tmp-1) in egret-north-1a\n  Type:       micro-1 (1 vCPU, 1 GiB)\n  Image:      ubuntu-22.04\n  Public IP:  203.0.113.11\n  Private IP: 10.0.1.12\n  User data:  none\nNo key pair: nobody can log in with a key (password login is off in the image)." },
          { command: 'egret vm terminate tmp-1', output: "Terminated vm-0002 (tmp-1)\nKept root disk disk-0002 (20 GB): it is billed until you delete it (egret disk delete disk-0002)" },
          { command: 'egret disk list', output: "ID         SIZE   STATUS     VM  DELETE ON TERMINATION\ndisk-0002  20 GB  available  -   no" },
          { command: 'egret vm list', output: "ID       NAME   TYPE     IMAGE         STATUS      PUBLIC IP  PRIVATE IP\nvm-0001  web-1  std-2    ubuntu-24.04  terminated  -          -\nvm-0002  tmp-1  micro-1  ubuntu-22.04  terminated  -          -" },
          { command: 'egret disk delete disk-0002', output: "Deleted disk-0002 (20 GB)" },
          { command: 'egret disk list', output: "No disks." },
        ],
      },
      {
        id: 'cld03-billing', title: '帳單：執行、停止與閒置的固定 IP', machine: 'cld03-web',
        description: '比較 web-1 執行中、停止、停止時綁著固定 IP 的費用，再終止它並釋出固定 IP。',
        steps: [
          { command: 'egret billing', output: "RESOURCE               STATUS   PER HOUR  PER MONTH\nvm-0001 web-1 (std-2)  running  12.00     8760\ndisk-0001 (20 GB)      in-use   0.08      60\nTOTAL                           12.08     8820\n（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）" },
          { command: 'egret vm stop web-1', output: "Stopped vm-0001 (web-1)\nReleased public IP 203.0.113.10" },
          { command: 'egret billing', output: "RESOURCE               STATUS   PER HOUR  PER MONTH\nvm-0001 web-1 (std-2)  stopped  0.00      0\ndisk-0001 (20 GB)      in-use   0.08      60\nTOTAL                           0.08      60\n（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）" },
          { command: 'egret ip allocate', output: "Allocated static IP 198.51.100.20" },
          { command: 'egret ip attach 198.51.100.20 --vm web-1', output: "Attached 198.51.100.20 to vm-0001 (web-1)" },
          { command: 'egret billing', output: "RESOURCE               STATUS           PER HOUR  PER MONTH\nvm-0001 web-1 (std-2)  stopped          0.00      0\ndisk-0001 (20 GB)      in-use           0.08      60\n198.51.100.20          web-1 (stopped)  0.50      365\nTOTAL                                   0.58      425\n（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）" },
          { command: 'egret vm terminate web-1', output: "Terminated vm-0001 (web-1)\nDeleted root disk disk-0001 (20 GB)" },
          { command: 'egret ip release 198.51.100.20', output: "Released static IP 198.51.100.20" },
          { command: 'egret billing', output: "RESOURCE  STATUS  PER HOUR  PER MONTH\nTOTAL             0.00      0\n（價格是教學用的虛構數字，單位：元；一個月以 730 小時計）" },
        ],
      },
    ],
    exercises: [
      {
        id: 'cld03-launch', title: '為秋季書展開一台網站主機', machine: 'cld03-launch',
        statement: '燈塔書房的秋季書展活動頁要先在開發帳號試跑。開發組量過：網站需要至少 2 個 vCPU 與 8 GiB 記憶體，CPU 與記憶體都會用到。請：（1）把筆電的公鑰 `~/.ssh/id_ed25519.pub` 匯入成名為 `mei-laptop` 的金鑰對；（2）在家目錄寫初始化腳本 `fair.sh`（`#!/bin/bash` 開頭），第一次開機時用 apt 安裝 nginx，並把 `/var/www/html/index.html` 寫成 `<h1>Lighthouse Books autumn fair</h1>`；（3）用 `ubuntu-24.04` 映像，以及符合需求的機型中每小時最便宜的一種（看 `egret vm types`），建立名為 `fair-web` 的虛擬機，帶上金鑰對與初始化腳本。完成後可以用 `curl` 連它的公有 IP，或用 ssh 登入確認。模擬環境只有 `apt`（沒有 `apt-get`）；腳本以 root 執行，不需要 sudo。終端機沒有編輯器：用 `cat > fair.sh <<\'EOF\'` 一行一行輸入，最後一行輸入 `EOF`。',
        checks: [
          { kind: 'cloud-key', name: 'mei-laptop', publicKey: `${HOME}/.ssh/id_ed25519.pub` },
          { kind: 'cloud-vm', name: 'fair-web', status: 'running', type: 'std-2', image: 'ubuntu-24.04', key: 'mei-laptop', userData: 'succeeded', installed: ['nginx'], active: ['nginx'], http: { path: '/', status: 200, body: 'Lighthouse Books autumn fair' } },
        ],
        solution: [IMPORT, heredoc('fair.sh', FAIR), FAIR_CREATE, 'egret vm list'],
        variants: [{ label: '帳號裡已經有一台測試機', files: [], cloud: { account: ACCOUNT, vms: [{ name: 'test-1', type: 'micro-1', image: 'ubuntu-22.04' }] } }],
        mistakes: [
          { commands: [IMPORT, heredoc('fair.sh', FAIR), FAIR_CREATE.replace('std-2', 'std-4')], why: 'std-4 也符合需求，但每小時 24.0 元，是 std-2 的兩倍：多付的 2 個 vCPU 與 8 GiB 記憶體用不到' },
          { commands: [IMPORT, heredoc('fair.sh', FAIR), FAIR_CREATE.replace(' --key mei-laptop', '')], why: '沒有 --key：映像關閉了密碼登入，authorized_keys 是空的，沒有人能 ssh 進去' },
          { commands: ['egret keypair import --name mei-laptop --public-key-file ~/.ssh/id_ed25519', heredoc('fair.sh', FAIR), FAIR_CREATE], why: '匯入的是私鑰：egret 拒絕它，沒有 mei-laptop 這個金鑰對，建立虛擬機也跟著失敗' },
          { commands: [IMPORT, heredoc('fair.sh', script('set -e', 'apt-get install -y nginx', page('autumn fair'))), FAIR_CREATE], why: '模擬環境沒有 apt-get：腳本的第一個指令就失敗（結束狀態 127），nginx 沒有安裝' },
          { commands: [IMPORT, heredoc('fair.sh', script(page('autumn fair'), 'apt install -y nginx')), FAIR_CREATE], why: '先寫首頁才安裝 nginx：/var/www/html 還不存在，寫入失敗；沒有 set -e，腳本仍以 0 結束，網站顯示的是 nginx 的預設頁' },
        ],
        hints: [
          '先 `egret vm types`：列出 vCPU 至少 2、記憶體至少 8 GiB 的機型，再比較每小時的價格。',
          '腳本三行就夠：`#!/bin/bash`、`apt install -y nginx`，然後用 `echo "<h1>Lighthouse Books autumn fair</h1>" > /var/www/html/index.html` 寫首頁；先裝套件再寫首頁，加上 `set -e` 讓錯誤不會被忽略。',
          '`egret vm create --name fair-web --image ubuntu-24.04 --type 機型 --key mei-laptop --user-data fair.sh`；輸出的 `User data:` 要是 `exit status 0`，否則用 `egret vm console fair-web` 看錯誤。',
        ],
        explanation: '符合「至少 2 vCPU、8 GiB」的有 std-2（12.0）、mem-2（16.0）、cpu-4（20.0）與 std-4（24.0），最便宜的是 std-2，它也正好是 CPU 與記憶體平衡的一般用途機型。金鑰對要匯入公鑰（.pub），建立時用 `--key` 指定，cloud-init 才會把它放進 ubuntu 的 authorized_keys。初始化腳本在第一次開機以 root 執行：先用 apt 裝好 nginx，再寫首頁，`set -e` 讓任何一步失敗都反映在結束狀態上。選了更大的機型、漏了 `--key`、匯入私鑰、用模擬環境沒有的 apt-get，或把寫首頁放在安裝之前，都不會得到一台能登入、首頁正確而且不多花錢的主機。',
      },
      {
        id: 'cld03-fix', title: '修好失敗的初始化腳本', machine: 'cld03-fix',
        statement: '梅剛才用 `~/shop-web.sh` 建立的虛擬機 `shop-web` 一直連不上網站。請先用 egret 找出初始化腳本失敗的原因，修好 `shop-web.sh`，再讓名為 `shop-web` 的虛擬機以修好的腳本完成第一次開機：映像（`ubuntu-24.04`）、機型（`std-2`）與金鑰對（`mei-laptop`）都和原來一樣，網站的 / 要回應 shop-web.sh 寫的首頁。這台主機上沒有需要保留的資料。',
        checks: [
          { kind: 'cloud-vm', name: 'shop-web', status: 'running', type: 'std-2', image: 'ubuntu-24.04', key: 'mei-laptop', userData: 'succeeded', active: ['nginx'], http: { path: '/', status: 200, body: 'Lighthouse Books shop' } },
        ],
        solution: ['egret vm console shop-web', "sed -i 's/ngnix/nginx/' shop-web.sh", 'egret vm terminate shop-web', SHOP_CREATE, 'egret vm list'],
        variants: [{ label: '帳號裡還有一台 API 主機', files: [], cloud: shopCloud([vm('api-1', 'micro-1')]) }],
        mistakes: [
          { commands: ["sed -i 's/ngnix/nginx/' shop-web.sh", 'egret vm stop shop-web', 'egret vm start shop-web'], why: '停止再啟動不會重新執行初始化腳本，改好的檔案也不會套用到已經存在的主機' },
          { commands: [`${SSH} ubuntu@203.0.113.10 'sudo apt install -y nginx; echo "<h1>Lighthouse Books shop</h1>" | sudo tee /var/www/html/index.html'`], why: '手動裝好了這一台，但它的初始化腳本仍是失敗的，腳本本身也沒有修：下一台用 shop-web.sh 建立的主機還是會壞' },
          { commands: ["sed -i 's/ngnix/nginx/' shop-web.sh", SHOP_CREATE], why: '舊的 shop-web 還在執行，同名的虛擬機建立不起來（a VM named shop-web already exists）' },
          { commands: ['egret vm terminate shop-web', SHOP_CREATE], why: '沒有修好腳本就重建：新的 shop-web 一樣在安裝 ngnix 時以結束狀態 100 失敗' },
          { commands: ["sed -i 's/ngnix/nginx/' shop-web.sh", 'egret vm terminate shop-web', SHOP_CREATE.replace(' --key mei-laptop', '')], why: '重建時漏了 --key：網站好了，但沒有人能登入這台主機' },
        ],
        hints: [
          '`egret vm show shop-web` 的 User data 一行說明了結束狀態；`egret vm console shop-web` 的最後幾行有 apt 的錯誤訊息。',
          '用 `sed -i \'s/錯的/對的/\' shop-web.sh` 改掉打錯的套件名稱，改完 `cat shop-web.sh` 確認。',
          '初始化腳本只在第一次開機執行：舊的主機沒有要保留的資料，終止它，再用同樣的名稱、映像、機型、金鑰對與修好的腳本建立一台。',
        ],
        explanation: '主控台的 `E: Unable to locate package ngnix` 指出套件名稱打錯，`set -e` 讓腳本在這裡以 100 結束，後面寫首頁的指令沒有執行。修好檔案之後，舊的主機不會自己重跑腳本：初始化腳本只在第一次開機執行，停止再啟動、修改本機的檔案都不影響它。這台主機沒有要保留的資料，最乾淨的做法是終止它，以修好的腳本重新建立；名稱在終止後就可以再用。手動登入修好雖然讓網站能用，但「這台主機是怎麼設定出來的」不再等於腳本，下一台照樣會壞。',
      },
      {
        id: 'cld03-cleanup', title: '月底整理開發帳號', machine: 'cld03-cleanup',
        statement: '開發帳號這個月的帳單太高了。先用 `egret vm list`、`egret disk list`、`egret ip list` 與 `egret billing` 看目前的資源，再依下面的需要處理：`web-1` 是同事正在測試的網站，要維持執行；`report-1` 已經算完 11 月的報表，`/srv/reports/2026-11.csv` 與主機上的設定下個月還要用，在那之前不需要開機；`old-test` 是之前做實驗用的測試機，上面沒有要保留的東西，它建立時用了 `--keep-disk`，連磁碟一起清掉；帳號裡有一個沒有綁在任何虛擬機上的固定 IP，沒有人在用。處理完之後，最後一個指令執行 `egret billing` 確認。',
        checks: [
          { kind: 'cloud-vm', name: 'web-1', status: 'running', http: { path: '/', status: 200, body: 'Lighthouse Books web-1' } },
          { kind: 'cloud-vm', name: 'report-1', status: 'stopped', file: { path: '/srv/reports/2026-11.csv', contains: '2026-11,1834' } },
          { kind: 'cloud-disk', vm: 'report-1', status: 'in-use' },
          { kind: 'cloud-vm', name: 'old-test', absent: true },
          { kind: 'cloud-disk', vm: 'old-test', status: 'deleted' },
          { kind: 'output' },
        ],
        solution: ['egret vm stop report-1', 'egret vm terminate old-test', 'egret disk delete disk-0003', 'egret ip release 198.51.100.20', 'egret billing'],
        variants: [{ label: 'report-1 的根磁碟是 50 GB', files: [], cloud: cleanupCloud(50) }],
        mistakes: [
          { commands: ['egret vm terminate report-1', 'egret vm terminate old-test', 'egret disk delete disk-0003', 'egret ip release 198.51.100.20', 'egret billing'], why: 'report-1 被終止了：根磁碟連同 11 月的報表一起刪除，下個月也開不回來' },
          { commands: ['egret vm stop report-1', 'egret vm stop old-test', 'egret ip release 198.51.100.20', 'egret billing'], why: 'old-test 只是停止：虛擬機還在，它的磁碟每月照樣收費' },
          { commands: ['egret vm stop report-1', 'egret vm terminate old-test', 'egret ip release 198.51.100.20', 'egret billing'], why: 'old-test 建立時用了 --keep-disk，終止後磁碟留成 available，還要 egret disk delete' },
          { commands: ['egret vm stop report-1', 'egret vm terminate old-test', 'egret disk delete disk-0003', 'egret billing'], why: '沒有釋出閒置的固定 IP：它每小時 0.5 元，一個月 365 元' },
          { commands: ['egret vm stop web-1', 'egret vm stop report-1', 'egret vm terminate old-test', 'egret disk delete disk-0003', 'egret ip release 198.51.100.20', 'egret billing'], why: '連 web-1 也停止了：同事正在測試的網站連不上' },
        ],
        hints: [
          '先問每一台「之後還要不要用」：還要用、要留資料的停止（stop）；確定不要的終止（terminate）。',
          '`egret disk list` 的 DELETE ON TERMINATION 是 no 的磁碟，終止後會留下來成為 available，要用 `egret disk delete 磁碟ID` 刪除。',
          '`egret ip list` 中 VM 欄是 `-` 的固定 IP 沒有綁定，用 `egret ip release 位址` 釋出；最後執行 `egret billing`。',
        ],
        explanation: 'report-1 之後還要用，停止它：機型的 20 元／小時不再收，根磁碟（含報表與設定）保留，只收磁碟的費用。old-test 不要了，終止它；因為建立時用了 `--keep-disk`，根磁碟會留成 available，要再 `egret disk delete` 才不再收費。沒有綁定的固定 IP 每月 365 元，釋出它。web-1 維持執行。最後的帳單只剩 web-1 的機型與兩顆磁碟：以 20 GB 的根磁碟計，每月從 25000 元降到 8880 元（教學用的虛構數字）。把 report-1 終止會失去報表；把 old-test 只停止、或終止後沒刪磁碟、或留著閒置的固定 IP，都還在付不需要的錢。',
      },
    ],
  },
  quiz: [
    {
      id: 'cld03-q1', prompt: '書目搜尋要用一台記憶體快取：需要 12 GiB 記憶體，CPU 幾乎用不到。依白鷺雲的機型表（micro-1：1 vCPU／1 GiB／1.5；std-2：2／8／12.0；std-4：4／16／24.0；cpu-4：4／8／20.0；mem-2：2／16／16.0，每小時元），該選哪一種？',
      options: ['std-2：一般用途，而且最便宜', 'std-4：記憶體 16 GiB，vCPU 也比較多', 'mem-2：16 GiB 夠用，每小時 16.0 元', 'cpu-4：4 個 vCPU 處理快取最快'],
      answer: 2,
      explanation: '需要的是 12 GiB 記憶體，只有 std-4 與 mem-2 有 16 GiB；其中 mem-2 每小時 16.0 元，比 std-4 的 24.0 元便宜，多出來的 vCPU 對這個工作沒有用。std-2 與 cpu-4 都只有 8 GiB，裝不下 12 GiB 的快取；std-2 便宜但不符合需求。',
    },
    {
      id: 'cld03-q2', prompt: 'web-1 執行中，公有 IP 是 203.0.113.10。梅執行 `egret vm stop web-1` 再 `egret vm start web-1`（沒有綁固定 IP）。下列敘述哪一個正確？',
      options: ['磁碟上的檔案都還在，公有 IP 換了一個', '磁碟上的檔案都還在，公有 IP 仍是 203.0.113.10', '初始化腳本會重新執行一次，把主機恢復成剛建立的樣子', '磁碟被清空了，因為停止會把虛擬機退回映像的狀態'],
      answer: 0,
      explanation: '停止只是關機：根磁碟與上面的資料保留，私有 IP 不變；臨時的公有 IP 在停止時被收回，啟動時配發另一個（要不變就綁固定 IP）。初始化腳本只在第一次開機執行，再啟動不會重跑；清空磁碟的是預設的終止，而且終止之後不能再啟動。',
    },
    {
      id: 'cld03-q3', prompt: '一台停止的 std-2 虛擬機，根磁碟 20 GB，綁著一個固定 IP。依本課的虛構價格（std-2 每小時 12.0 元、磁碟每月每 GB 3 元、沒有綁在執行中虛擬機上的固定 IP 每小時 0.5 元、一個月 730 小時），它每個月還要付多少？',
      options: ['0 元：停止的虛擬機不收費', '60 元：只剩磁碟', '8820 元：停止不影響帳單', '425 元：磁碟 60 元加固定 IP 365 元'],
      answer: 3,
      explanation: '停止後不收機型的費用（12.0 × 730 ＝ 8760 元歸零），但磁碟不論虛擬機狀態都收 20 × 3 ＝ 60 元；綁在停止虛擬機上的固定 IP 不算「綁在執行中的虛擬機上」，每月 0.5 × 730 ＝ 365 元，合計 425 元。0 元忽略了磁碟與 IP；60 元忽略了固定 IP；8820 元是執行中的費用。',
    },
    {
      id: 'cld03-q4', prompt: '建立虛擬機時要用 `--key` 指定金鑰對。匯入金鑰對時應該交給白鷺雲哪一個檔案？',
      options: ['私鑰 `~/.ssh/id_ed25519`，白鷺雲才能代替自己登入', '公鑰 `~/.ssh/id_ed25519.pub`，私鑰留在筆電', '兩個都要上傳，登入時才能互相比對', '`~/.ssh/known_hosts`，裡面記著可以登入的主機'],
      answer: 1,
      explanation: '伺服器只需要公鑰：它被放進 ubuntu 的 authorized_keys，登入時由筆電用私鑰證明自己持有對應的鑰匙。私鑰不能離開筆電，egret 也會拒絕私鑰檔；上傳私鑰等於把鑰匙交給別人。known_hosts 是用戶端記住的「主機金鑰」，和登入用的金鑰對無關。',
    },
    {
      id: 'cld03-q5', prompt: '初始化腳本是 `#!/bin/bash`、`echo "<h1>Sale</h1>" > /var/www/html/index.html`、`apt install -y nginx` 三行（沒有 `set -e`）。建立虛擬機之後會看到什麼？',
      options: ['結束狀態 1，nginx 沒有安裝', '結束狀態 0，首頁是「Sale」', '結束狀態 0，網站卻顯示 nginx 的預設頁', '建立失敗，egret 不接受沒有 set -e 的腳本'],
      answer: 2,
      explanation: '寫首頁時 /var/www/html 還不存在（它是 nginx 套件建立的），echo 失敗；沒有 `set -e`，腳本繼續執行，最後一個指令 apt 成功，整個腳本以 0 結束。nginx 裝好並啟動了，但首頁是套件附的預設頁。egret 只要求第一行是 #!/bin/bash 或 #!/bin/sh，不檢查 set -e。這就是要加 `set -e` 並且先安裝再寫設定的原因。',
    },
    {
      id: 'cld03-q6', prompt: '第一次 `ssh ubuntu@203.0.113.10` 時，ssh 問要不要信任 `ED25519 key fingerprint is SHA256:Nfje…`。要怎麼確認它真的是自己剛建立的虛擬機？',
      options: ['和 `egret keypair list` 的金鑰對指紋比對', '直接回答 yes，雲端業者的網路不會被冒充', '用 `ssh-keygen -lf ~/.ssh/id_ed25519.pub` 算出指紋來比對', '和 `egret vm console` 印出的主機金鑰指紋比對'],
      answer: 3,
      explanation: 'ssh 問的是伺服器的主機金鑰，它由虛擬機在第一次開機時產生，指紋印在主控台的 SSH HOST KEY FINGERPRINTS 段落。金鑰對的指紋（egret keypair list、ssh-keygen -lf 自己的 .pub）是登入用的使用者金鑰，和主機金鑰是不同的鑰匙；不核對就接受，等於放棄了 known_hosts 防止被冒充的保護。',
    },
    {
      id: 'cld03-q7', prompt: '一台用 `--keep-disk` 建立的虛擬機被 `egret vm terminate` 之後，它的根磁碟會怎樣？',
      options: ['留下來成為 available，每月照樣收磁碟的費用', '和虛擬機一起刪除，--keep-disk 只在停止時有用', '留下來，而且因為沒有虛擬機在用，不再收費', '自動掛到下一台新建立的虛擬機上當根磁碟'],
      answer: 0,
      explanation: '`--keep-disk` 讓根磁碟在終止時保留下來（available），資料還在，但磁碟不論有沒有虛擬機在用都收費，直到 `egret disk delete`。預設（沒有 --keep-disk）才會一起刪除；停止本來就保留磁碟，和這個選項無關；白鷺雲不會自動把它接到其他虛擬機上。',
    },
    {
      id: 'cld03-q8', prompt: 'shop-web 的初始化腳本因為套件名稱打錯而失敗。梅修好了本機的 shop-web.sh，接著執行 `egret vm stop shop-web` 與 `egret vm start shop-web`。網站會好嗎？',
      options: ['會，啟動時 cloud-init 會讀取最新的 shop-web.sh', '不會，初始化腳本只在第一次開機執行一次', '會，但要等一個小時 cloud-init 定期重新執行', '不會，因為停止時根磁碟被刪除了'],
      answer: 1,
      explanation: '初始化腳本在建立時交給白鷺雲，cloud-init 只在第一次開機執行它一次；修改筆電上的檔案、停止再啟動都不會讓它重跑。要用修好的腳本，就要建立新的虛擬機（舊的沒有要保留的資料時，終止後用同一個名稱重建）。停止會保留根磁碟；cloud-init 也沒有定期重跑的行為。',
    },
  ],
};
