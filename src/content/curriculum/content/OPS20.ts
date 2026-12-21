import type { TerminalExample, TerminalExercise, TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { TerminalDocker, TerminalImage, TerminalProgram } from '@/lib/terminal/docker-lesson';
import type { Dashboard } from '@/lib/devops/dashboard';
import type { RolloutScenario, Strategy } from '@/lib/devops/rollout';
import type { DevopsExercise, DevopsLessonContent } from '@/lib/devops/types';
import type { LessonContent } from '../schema';

const code = String.raw;

/**
 * OPS20 AI 工程島綜合專題 (challenge-stages; docs/curriculum/OPS5_ENGINES.md §2). A system no earlier lesson used: drivers of the made-up
 * parcel company photograph each parcel, a model marks the damaged ones and people check what it marked; nobody looks at the others, so
 * what it misses is not noticed. Six stages, from writing the goals down to the review before the release. The one new idea is in the
 * last: evidence counts only for the version it was gathered on. Stage 2 is a terminal (runtime profile, as OPS04 and DKR12), stages 3
 * and 4 are D2, D2a and D3, stages 4 to 6 standard-library Python; this is the only lesson with Python beside a terminal (OPS_CAPSTONE
 * in schema.ts). All photos, prices and rates are made up, no model runs, and what the text says of photos of people is general
 * practice, not a legal requirement. tests/curriculum-code.test.ts runs the programs, tests/ops20-numbers.test.ts holds the numbers.
 */
// ---- Stage 2: the host where the image is built (terminal, runtime profile: the engine of OPS04 and DKR12).
const dir = (path: string, owner = 'mei', mode = 0o755): TerminalFile => ({ path, kind: 'dir', mode, owner });
const file = (path: string, content: string, mode = 0o644): TerminalFile => ({ path, kind: 'file', mode, owner: 'mei', content });
/** Made-up weights. Their names are the first eight digits of their SHA-256, worked out from these lines (tests/ops20-numbers.test.ts). */
const weights = (day: string) => Array.from({ length: 90 }, (_, i) => `# parcel-damage weights ${day} ${String(i + 1).padStart(4, '0')}\n`).join('');
const APPROVED = 'b0c92936', OLDER = 'f26eb325';
const SITE = '/usr/local/lib/python3.12/site-packages';
const SLIM: TerminalImage = {
  name: 'python:3.12-slim', size: 124_500_000, created: '2026-12-02 03:00:00', cmd: ['python3'], pulled: true,
  env: ['PATH=/usr/local/bin:/usr/local/sbin:/usr/sbin:/usr/bin:/sbin:/bin', 'LANG=C.UTF-8', 'PYTHON_VERSION=3.12.12'],
  packages: { apt: [{ name: 'curl', version: '7.88.1-10+deb12u14', size: 500_000, depends: ['libcurl4'] }, { name: 'libcurl4', version: '7.88.1-10+deb12u14', size: 1_100_000, files: [{ path: '/usr/lib/x86_64-linux-gnu/libcurl.so.4', content: '' }] }], aptLists: 19_300_000 },
};
const PIP = { command: ['pip', 'install', '--no-cache-dir', '-r', 'requirements.txt'], needs: ['requirements.txt'], output: 'Collecting boxlens==1.4.0 (from -r requirements.txt (line 1))\nSuccessfully installed boxlens-1.4.0', writes: [{ path: `${SITE}/boxlens/__init__.py`, size: 21_000_000, mode: 0o644 }], seconds: 11.4 };
/** serve.py in a container, told which weights to load; the simulation runs no Python (a missing file gets the simulator's own note). */
const serve = (path: string, print: string): TerminalProgram => ({
  command: ['python', 'serve.py', '--weights', path], needs: ['serve.py', `${SITE}/boxlens/__init__.py`, path, '/run/secrets/store_key'], service: true, stopExit: 0,
  logs: [`weights ${path}: sha256 ${print}, as its name says`, 'photocheck listening on :8080'], http: { port: 8080, responder: `photos-${print}` },
});
const answers = (print: string) => ({ id: `photos-${print}`, server: 'photocheck', routes: [
  { path: '/healthz', body: '{"status": "ok"}', type: 'application/json' }, { path: '/readyz', body: `{"status": "ready", "weights": "${print}"}`, type: 'application/json' },
] });
const IN = (folder: string) => [APPROVED, OLDER].map(x => serve(`${folder}/damage-${x}.bin`, x));
const DOCKER: TerminalDocker = { images: [SLIM], tools: [PIP], programs: [...IN('/models'), ...IN('models')] };
const ROOT = '/home/mei/photocheck';
const HEAD = `FROM python:3.12-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
`;
const TAIL = `EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD curl -fsS http://localhost:8080/readyz || exit 1
`;
const BEFORE = `${HEAD}COPY . .
ENV STORE_KEY=FAKE_KEY_FOR_LESSON_photos_0000
${TAIL}CMD ["python", "serve.py", "--weights", "models/damage-${OLDER}.bin"]
`;
const SERVE = `# photocheck: is the parcel in this photo damaged?
import argparse, hashlib, pathlib
import boxlens

args = argparse.ArgumentParser()
args.add_argument("--weights", type=pathlib.Path, required=True)
path = args.parse_args().weights
found = hashlib.sha256(path.read_bytes()).hexdigest()[:8]
if path.stem != f"damage-{found}":
    raise SystemExit(f"refusing to start: {path} has sha256 {found}")
STORE_KEY = pathlib.Path("/run/secrets/store_key").read_text().strip()
# ... the model, /healthz, /readyz and POST /photos
`;
const RELEASE = `release 2026-12-15
weights   damage-${APPROVED}.bin
evaluated 2026-12-14
approved  Omar Reyes
`;
const PACK: TerminalMachine = {
  id: 'ops20-pack', title: 'build-02（~/photocheck：要打包的服務）', user: 'mei', host: 'build-02', cwd: ROOT, profile: 'runtime', now: '2026-12-16 10:00:00', boot: '2026-12-16 06:00:00',
  files: [
    { path: '/home', kind: 'dir', mode: 0o755, owner: 'root' }, dir('/home/mei', 'mei', 0o750), dir(ROOT), file(`${ROOT}/Dockerfile`, BEFORE), file(`${ROOT}/serve.py`, SERVE), file(`${ROOT}/requirements.txt`, 'boxlens==1.4.0\n'),
    file(`${ROOT}/release.txt`, RELEASE), file(`${ROOT}/.env`, 'STORE_KEY=FAKE_KEY_FOR_LESSON_photos_0000\n', 0o600),
    dir(`${ROOT}/models`), file(`${ROOT}/models/damage-${OLDER}.bin`, weights('2026-11-28')), file(`${ROOT}/models/damage-${APPROVED}.bin`, weights('2026-12-14')),
    dir('/home/mei/secrets', 'mei', 0o700), file('/home/mei/secrets/store_key', 'FAKE_KEY_FOR_LESSON_photos_0001\n'),
  ],
  accounts: { groups: [{ name: 'sudo', members: ['mei'] }, { name: 'docker', gid: 988, members: ['mei'] }] },
  responders: [APPROVED, OLDER].map(answers), docker: DOCKER,
};
/** Writes a whole file in one command, as the reference solution does. */
const sed = (change: string) => `sed -i '${change}' Dockerfile`;
const NO_KEY = sed('/STORE_KEY/d'), ONLY_SERVE = sed('s/^COPY [.] [.]/COPY serve.py ./'), NOT_ROOT = sed('s/^EXPOSE/USER 10001\\nEXPOSE/'), NEW_WEIGHTS = sed(`s|models/damage-${OLDER}|/models/damage-${APPROVED}|`);
const BUILD = 'docker build -q -t photocheck:2.0 .', MODELS = '-v ~/photocheck/models:/models:ro', KEY = '-v ~/secrets/store_key:/run/secrets/store_key:ro';
const RUN = `docker run -d --name photos -p 8080:8080 ${MODELS} ${KEY} photocheck:2.0`, INSPECT = "docker image inspect -f '{{.Config.User}} {{.Config.Env}}' photocheck:2.0";
const CHECKED = ['sleep 5', 'curl -s localhost:8080/readyz', INSPECT];

const SOLUTION = [NO_KEY, ONLY_SERVE, NOT_ROOT, NEW_WEIGHTS, BUILD, RUN, ...CHECKED];
const EXAMPLES: TerminalExample[] = [{
  id: 'ops20-t-old', title: '照草稿建置出來的 photocheck:1.9', machine: 'ops20-pack',
  description: '先讀 Dockerfile 與發布紀錄，再建置，看看映像裡帶著什麼、以誰的身分執行。',
  steps: [
    { command: "cat Dockerfile", output: "FROM python:3.12-slim\nWORKDIR /app\nRUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nENV STORE_KEY=FAKE_KEY_FOR_LESSON_photos_0000\nEXPOSE 8080\nHEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD curl -fsS http://localhost:8080/readyz || exit 1\nCMD [\"python\", \"serve.py\", \"--weights\", \"models/damage-f26eb325.bin\"]" },
    { command: "cat release.txt", output: "release 2026-12-15\nweights   damage-b0c92936.bin\nevaluated 2026-12-14\napproved  Omar Reyes" },
    { command: "docker build -q -t photocheck:1.9 .", output: "sha256:bb31b192db6619feb1150b5abe82dbac4b8fc0a622421fcd7d5604079e6398ea" },
    { command: "docker image inspect -f '{{.Config.User}} {{.Config.Env}}' photocheck:1.9", output: " [PATH=/usr/local/bin:/usr/local/sbin:/usr/sbin:/usr/bin:/sbin:/bin LANG=C.UTF-8 PYTHON_VERSION=3.12.12 STORE_KEY=FAKE_KEY_FOR_LESSON_photos_0000]" },
    { command: "docker run --rm photocheck:1.9 ls -a . models", output: ".:\n.\n..\n.env\nDockerfile\nmodels\nrelease.txt\nrequirements.txt\nserve.py\n\nmodels:\n.\n..\ndamage-b0c92936.bin\ndamage-f26eb325.bin" },
    { command: "docker run --rm photocheck:1.9 id", output: "uid=0(root) gid=0(root) groups=0(root)" },
  ],
}];
const EXERCISES: TerminalExercise[] = [{
  id: 'ops20-x-pack', title: '第二關：把草稿改成可以上線的映像', machine: 'ops20-pack',
  statement: "這台機器的 `~/photocheck` 有剛才那份 Dockerfile。新的金鑰已經申請好了，在 `~/secrets/store_key`；`serve.py` 也改成從 `/run/secrets/store_key` 讀取。改好四件事，建置成 `photocheck:2.0`：（1）映像的設定裡沒有 `STORE_KEY`；（2）`COPY . .` 那一行改成只複製 `serve.py`，`.env` 與模型檔就不會進映像；（3）用 `USER 10001` 執行；（4）CMD 改成載入 `/models` 裡核准過的那一份模型檔，檔名在 `release.txt`。其餘的行不變，`.env` 和模型檔本身也不要改。接著在背景啟動名為 `photos` 的容器：主機的 8080 對應容器的 8080，`~/photocheck/models` 唯讀掛載到 `/models`，`~/secrets/store_key` 唯讀掛載到 `/run/secrets/store_key`。等它變成 healthy，先用 `curl -s localhost:8080/readyz` 看它載入的是哪一份模型檔，最後執行 `docker image inspect -f '{{.Config.User}} {{.Config.Env}}' photocheck:2.0`，確認身分與環境變數。終端機沒有編輯器，可以用 `sed -i` 改一行，或用 `cat > Dockerfile <<'EOF'` 重寫。",
  checks: [
    { kind: 'image', name: 'photocheck:2.0', user: '10001', cmd: ['python', 'serve.py', '--weights', `/models/damage-${APPROVED}.bin`], port: 8080, workdir: '/app', layers: 8 },
    { kind: 'build', context: ROOT, change: '.env', cached: ['COPY serve.py'] },
    { kind: 'container', name: 'photos', state: 'running', image: 'photocheck:2.0', port: '8080:8080', health: 'healthy' },
    { kind: 'http', url: 'http://localhost:8080/readyz', status: 200, body: `"weights": "${APPROVED}"` },
    { kind: 'output', fromCommand: '^docker (image )?inspect ' },
    { kind: 'unchanged', path: `${ROOT}/.env` },
    { kind: 'unchanged', path: `${ROOT}/models` },
  ],
  solution: SOLUTION,
  mistakes: [
    { commands: [ONLY_SERVE, NOT_ROOT, NEW_WEIGHTS, BUILD, RUN, ...CHECKED], why: '留著 `ENV STORE_KEY`：程式改讀檔案了，金鑰卻還在映像的設定裡，拿得到映像的人都看得到' },
    { commands: [NO_KEY, sed('s/^COPY [.] [.]/COPY . .\\nRUN rm .env/'), NOT_ROOT, NEW_WEIGHTS, BUILD, RUN, ...CHECKED], why: '先 `COPY . .`，再用 `RUN rm .env` 刪掉：檔案還留在前一層裡，模型檔也一起進了映像' },
    { commands: [NO_KEY, ONLY_SERVE, NEW_WEIGHTS, BUILD, RUN.replace('docker run -d', 'docker run -d -u 10001'), ...CHECKED], why: '只在 `docker run` 加 `-u 10001`：下一個人忘了加，就又是 root' },
    { commands: [NO_KEY, ONLY_SERVE, NOT_ROOT, sed('s|models/|/models/|'), BUILD, RUN, ...CHECKED], why: `CMD 還是載入 ${OLDER}：服務正常、檢查也是綠的，上線的卻不是核准過的那一份` },
    { commands: [NO_KEY, ONLY_SERVE, NOT_ROOT, NEW_WEIGHTS, BUILD, RUN.replace(KEY, '-e STORE_KEY=FAKE_KEY_FOR_LESSON_photos_0000'), ...CHECKED], why: '改用 `-e STORE_KEY=…`：程式讀的是 `/run/secrets/store_key`，找不到就結束；而且 `docker inspect` 看得到這個值' },
    { commands: [NO_KEY, ONLY_SERVE, NOT_ROOT, NEW_WEIGHTS, BUILD, RUN.replace(`${MODELS} `, ''), ...CHECKED], why: '沒有掛載模型檔的資料夾：映像裡已經沒有模型檔，容器一啟動就結束' },
  ],
  variants: [{ label: '基底映像換成下一個修補版', files: [], docker: { ...DOCKER, images: [{ ...SLIM, env: SLIM.env!.map(e => e.replace('3.12.12', '3.12.13')) }] } }],
  hints: [
    "刪掉一行：`sed -i '/STORE_KEY/d' Dockerfile`。在 EXPOSE 前面加一行：`sed -i 's/^EXPOSE/USER 10001\\nEXPOSE/' Dockerfile`。改完用 `cat Dockerfile` 看一次。",
    'CMD 的路徑要和掛載的位置一致：模型檔掛在 `/models`，所以是 `/models/damage-….bin`，不是原本的 `models/…`。',
    '兩個掛載的形狀相同：`-v 主機路徑:容器路徑:ro`。啟動失敗就看 `docker logs photos`，修好後先 `docker rm photos` 再重來。',
  ],
  explanation: '`COPY serve.py .` 只帶走需要的檔案，以後資料夾裡多了什麼，也不會跟著進映像。金鑰改成啟動時掛載的檔案，映像的設定與每一層都沒有它。模型檔用掛載的，檔名就是內容的指紋，`serve.py` 啟動時會核對，拿錯或傳壞了就不啟動。`USER 10001` 寫在映像裡，忘了加參數也不會變成 root。最容易漏的是 CMD：載入舊的模型檔，健康檢查一樣會通過，所以 `/readyz` 要說出自己載入的是哪一份。',
}];
// ---- Stage 3: four machines, 1,200 photos a minute at the busiest; a machine loads the weights in three minutes.
const fleet = { instances: 4, capacityRpm: 400, rpm: 1200 };
const older = { id: OLDER, label: '舊的模型', errorPermille: 3, p95Ms: 700, startSeconds: 180 }, newer = { id: APPROVED, label: '新的模型', errorPermille: 4, p95Ms: 800, startSeconds: 180 };
const canary = (...steps: [weight: number, holdMinutes: number][]): Strategy => ({ kind: 'canary', steps: steps.map(([weight, holdMinutes]) => ({ weight, holdMinutes })) });
const plan = canary([10, 10], [50, 4], [100, 4]), shadow = { percent: 25, minutes: 4 };
const release: RolloutScenario = { fleet, from: older, to: newer, strategy: plan, gate: { metric: 'error-rate', max: 12, minRequests: 1000 }, minutes: 60 };

// ---- Stage 4: one afternoon, minute 0 = 14:00. The drivers' app sends smaller photos in [75, 135): nothing fails, the model only marks less.
const board: Dashboard = {
  service: '照片檢查', minutes: 180,
  series: [
    { id: 'flagged', label: '標成破損的照片', unit: '張', signal: 'traffic', shape: { seed: 8, baseline: 36, noise: 9, changes: [{ kind: 'spike', at: 30, minutes: 3, delta: -20 }, { kind: 'spike', at: 75, minutes: 60, delta: -20 }] } },
    { id: 'failed', label: '失敗的檢查', unit: '‰', signal: 'errors', shape: { seed: 3, baseline: 3, noise: 2 } },
    { id: 'p95', label: '檢查時間 p95', unit: 'ms', signal: 'latency', shape: { seed: 5, baseline: 700, noise: 60 } },
    { id: 'photos', label: '送來的照片', unit: '張', signal: 'traffic', shape: { seed: 6, baseline: 1200, noise: 80 } },
  ],
  incidents: [{ id: 'small', label: 'App 改版後，照片變小了', start: 75, end: 135, events: [
    { at: 75, kind: 'note', text: '15:15 司機的 App 新版上線，送來的照片變小了' },
    { at: 135, kind: 'note', text: '16:15 App 為了別的問題換回舊版，照片恢復原來的大小' },
  ] }],
  rules: [
    { id: 'failing', label: '失敗的檢查超過 12‰，持續 5 分鐘', series: 'failed', op: '>', threshold: 12, forMinutes: 5, severity: 'critical' },
    { id: 'slow', label: '檢查時間 p95 超過 1,000 ms，持續 5 分鐘', series: 'p95', op: '>', threshold: 1000, forMinutes: 5, severity: 'critical' },
    { id: 'few', label: '送來的照片少於 900 張，持續 5 分鐘', series: 'photos', op: '<', threshold: 900, forMinutes: 5, severity: 'warning' },
  ],
};
/** The same release with a model whose answers the claims system cannot read: a shadow's answers are not used, so it does not show it. */
const unreadable: RolloutScenario = { ...release, to: { ...newer, errorPermille: 40 } };
const DEVOPS_EXERCISES: DevopsExercise[] = [
  {
    id: 'ops20-x-plan', kind: 'rollout-plan', title: '第三關：快一點，但還是擋得住',
    statement: '圖上的計畫要 31 分鐘才完成，機器多開太久。請重新填影子的比例與時間，以及金絲雀的步驟。檢查時會用同一份計畫模擬兩次，兩次都要符合。第一次，新模型正常：28 分鐘內完成，多開的機器與影子複製的照片都不超過上限。第二次，影子看不到的問題：理賠系統讀不懂新模型的答案，失敗 40‰，影子已經放行。金絲雀第一步的閘門要看過足夠的照片才擋下它，而且失敗不能超過 265 次。每次檢查至少要 1,000 張照片，尖峰是每分鐘 1,200 張。',
    plan: {
      rollout: 'ops20-release', strategy: 'canary', constraints: { completeBy: 28, maxExtraInstanceMinutes: 70, maxShadowRequests: 2000 },
      reference: canary([20, 5], [50, 3], [100, 3]), shadow: { percent: 25, minutes: 4 },
      missed: { rollout: 'ops20-unreadable', constraints: { maxErrors: 265, gateFailed: true } },
    },
    hints: [
      '影子複製的照片 = 1,200 × 比例 × 分鐘，要在 1,000 到 2,000 張之間。',
      '金絲雀第一步也要 1,000 張，但不要多太多，這些照片可能會失敗。',
      '失敗的上限 265 包含舊模型原本就有的大約 210 次。',
      '每多一步，都要等新的機器準備 3 分鐘。',
    ],
    explanation: '參考解答：影子 25%、4 分鐘，共 1,200 張；金絲雀 20% 看 5 分鐘，再接 50% 與 100% 各 3 分鐘。模型正常時，第 24 分鐘完成。答案讀不懂時，第一步的 1,200 張裡有 48 張失敗，閘門擋下，合計 260 次。答案不只一種，例如第一步改成 10%、9 分鐘也可以。比例小，就要看久一點；看多少張才是重點。',
    mistakes: [
      { answer: { steps: '20/5, 50/3, 100/3', shadowPercent: '10', shadowMinutes: '4' }, why: '影子太小：只有 480 張，不夠判斷，正常的模型也會被擋' },
      { answer: { steps: '20/5, 50/3, 100/3', shadowPercent: '50', shadowMinutes: '5' }, why: '影子太貴：複製 3,000 張，超過上限' },
      { answer: { steps: '10/10, 50/4, 100/4', shadowPercent: '25', shadowMinutes: '4' }, why: '照圖上的步驟：第 31 分鐘才完成' },
      { answer: { steps: '50/4, 100/4', shadowPercent: '25', shadowMinutes: '4' }, why: '第一步就給一半：答案讀不懂時，4 分鐘就有 96 張失敗' },
      { answer: { steps: '10/5, 50/3, 100/3', shadowPercent: '25', shadowMinutes: '4' }, why: '第一步只有 600 張，不夠判斷，正常的模型也上不了線' },
    ],
  },
  {
    id: 'ops20-x-alert', kind: 'alert-rule', title: '第四關：照片變小，也要有人知道',
    statement: '在「照片檢查：14:00–17:00」寫一條告警規則。照片變小之後 10 分鐘內要通知，同一件事只通知一次；平常的波動，以及 14:30 那次只有三分鐘的下降，都不能吵醒人。',
    plan: { dashboard: 'ops20-board', constraints: { detectWithin: 10, maxFalseAlerts: 0, maxMissed: 0, maxNotifications: 1 }, reference: { series: 'flagged', op: '<', threshold: 24, forMinutes: 0, window: { agg: 'avg', minutes: 10 } } },
    hints: [
      '先看四條線，哪一條在 15:15 之後真的變了？',
      '標成破損的照片平常大約 36 張，照片變小之後大約 16 張，門檻放在中間。',
      '單獨一分鐘會跳來跳去。用最近幾分鐘的平均，比要求連續幾分鐘都低更穩。',
    ],
    explanation: '參考解答：標成破損的照片，10 分鐘平均低於 24，就通知。照片變小之後第 7 分鐘通知，整段只有一次，三分鐘的下降不會拉低太多。失敗率、時間與照片張數都沒有變，所以看那三條線的規則永遠不會響。',
    mistakes: [
      { answer: { series: 'failed', op: '>', threshold: '12', agg: 'none', window: '', for: '5' }, why: '看失敗率：每一張都順利做完，失敗率沒有變，不會響' },
      { answer: { series: 'photos', op: '<', threshold: '900', agg: 'none', window: '', for: '5' }, why: '看送來的張數：司機還是照樣拍，張數沒有變' },
      { answer: { series: 'flagged', op: '<', threshold: '24', agg: 'none', window: '', for: '0' }, why: '一低於 24 就通知：同一件事通知好幾次，那三分鐘的下降也會吵醒人' },
      { answer: { series: 'flagged', op: '<', threshold: '24', agg: 'none', window: '', for: '5' }, why: '連續 5 分鐘都要低於 24：中間只要跳高一次就重新計算，超過 10 分鐘才通知' },
      { answer: { series: 'flagged', op: '<', threshold: '24', agg: 'avg', window: '60', for: '0' }, why: '看一小時的平均：前面正常的時間會蓋住下降，超過半小時才通知' },
    ],
  },
];
const DEVOPS_CONTENT: DevopsLessonContent = {
    rollouts: [
      { id: 'ops20-release', title: '發布新的模型：影子 25%，再接 10%、50%、100%',
        description: '照片檢查有 4 台機器，尖峰每分鐘 1,200 張；新的機器從開機到可以服務，要 3 分鐘。閘門：每次檢查至少 1,000 張，失敗率不超過 12‰（示意資料）。', scenario: { ...release, shadow } },
      { id: 'ops20-unreadable', title: '同一個計畫，沒有影子，理賠系統讀不懂答案',
        description: '理賠系統讀不懂新模型的答案，失敗 40‰。這張圖沒有影子，直接從金絲雀開始（示意資料）。', scenario: unreadable },
    ],
    dashboards: [{ id: 'ops20-board', title: '照片檢查：14:00–17:00', description: '一個下午的儀表板（示意資料，第 0 分鐘是 14:00）。底色是照片變小的一小時。三條規則看的是失敗率、時間與張數。', dashboard: board }],
    exercises: DEVOPS_EXERCISES,
};
export const OPS20: LessonContent = {
  lessonId: 'OPS20',
  motivation: '包裹送到時，司機拍一張照片。新的模型會看照片，找出破損的包裹，再請人確認。測試的分數不錯，主管問：「明天可以上線嗎？」映像建好了，儀表板也沒有紅字。可是模型漏掉的破損，沒有人看得到；退回舊版的演練，是用上一版做的；照片會留多久，也沒有人說得出來。這一課把前面學過的做法用在一個新的系統上，走完六個關卡，最後寫出一份審查報告，讓別人能決定要不要上線。',
  sections: [
    {
      id: 'ops20-goal', title: '第一關：先寫下怎樣才算夠好',
      blocks: [
        { type: 'p', text: '一家虛構的包裹公司，一天大約有 450,000 張照片。模型把其中大約 3% 標成破損，由人確認之後，再交給理賠。模型自己不決定賠不賠。舊的模型已經試用了一段時間，這次要換成新的模型，正式上線。這個系統沒有提示，也沒有對話，和前面的客服助理很不一樣，但是大部分的做法都能搬過來。本課的數字都是設定的。' },
        { type: 'p', text: '它有一個客服助理沒有的難處：沒有標成破損的照片，沒有人會再看。模型漏掉了一件，要等收件人自己來申訴才知道，很多人不會來。' },
        { type: 'p', text: '所以先寫下目標，再開始動手：' },
        { type: 'table', head: ['要看什麼', '目標', '一定要嗎'], rows: [
          ['找到幾成的破損', '至少 80%', '一定要'],
          ['檢查一張照片的 p95', '1 秒以內，司機在門口等', '一定要'],
          ['最忙時壞掉一台，其餘的機器有多忙', '80% 以下', '一定要'],
          ['模型突然看不出破損，多久會知道', '10 分鐘以內', '一定要'],
          ['退回上一版要多久', '5 分鐘以內', '一定要'],
          ['照片留多久', '最多 30 天', '一定要'],
          ['一天花多少錢', '60,000 元以內', '希望做到'],
        ] },
        { type: 'p', text: '目標要在看到結果之前寫好。先看到 78%，就很容易說服自己：「80% 好像太嚴格了。」哪些一定要、哪些是希望，也要先分清楚，第六關才知道該不該擋下來。' },
        { type: 'callout', tone: 'note', title: '照片裡不只有包裹', text: '照片常常會拍到門牌、姓名，有時候還有人。只讓負責確認的人看得到；抽出來評分的照片，時間到了也要刪，匯出的副本一起刪。' },
      ],
    },
    {
      id: 'ops20-pack', title: '第二關：打包，確認帶著什麼上線',
      blocks: [
        { type: 'p', text: '試用中的映像是 `photocheck:1.9`，用的是同事試做時寫的 Dockerfile。能用，不代表可以正式上線。先看看建好的映像裡有什麼：' },
        { type: 'example', id: 'ops20-t-old' },
        { type: 'table', head: ['看到什麼', '有什麼問題', '怎麼改'], rows: [
          ['環境變數裡有 `STORE_KEY`', '拿得到映像的人，都看得到金鑰', '刪掉這一行，啟動時再把金鑰檔掛載進去'],
          ['`.env` 與兩份模型檔都在裡面', '金鑰又多了一份；換模型就要重建映像', '只複製 `serve.py`，模型檔另外掛載'],
          ['`uid=0(root)`', '程式被攻破時，容器裡的檔案都能改', '加上 `USER 10001`'],
          ['CMD 載入 `f26eb325`，核准的卻是 `b0c92936`', '服務會正常回答，用的卻是舊的模型', '改成核准過的那一份'],
        ] },
        { type: 'p', text: '前三個問題，「容器與 Docker」（OPS04）與「撰寫 Dockerfile」（DKR05）都教過。第四個最難發現，因為載入舊的模型檔，健康檢查一樣會通過。這裡的檔名就是線索：`b0c92936` 是檔案內容算出來的 SHA-256 的前八個字，像是檔案的指紋。`serve.py` 啟動時會重新算一次，和檔名不同就不啟動，`/readyz` 也會說出自己載入的是哪一份。' },
        { type: 'callout', tone: 'warning', title: '進過映像的金鑰，就要換掉', text: '刪掉那一行，只保護得了新的映像。舊的映像還在倉庫和別人的電腦裡，金鑰也還在裡面。所以要申請一把新的，再停用舊的。停用之前，先確認要退回的那一版也拿得到新的金鑰，不然出事時會退不回去。課程裡的金鑰是假的。' },
        { type: 'p', text: '這份 Dockerfile 由你來改，在下面的終端機練習。' },
      ],
    },
    {
      id: 'ops20-plan', title: '第三關：寫好發布的計畫，先模擬一次',
      blocks: [
        { type: 'p', text: '影子（shadow）與金絲雀（canary）在 OPS06 用過：影子複製一部分真實的照片給新模型看，答案不使用；金絲雀才讓一小部分的照片真的由新模型決定。現在只是寫計畫，用模擬試一次，真正發布要等第六關通過。' },
        { type: 'example', id: 'ops20-release' },
        { type: 'p', text: '影子看了 1,200 張，超過檢查需要的 1,000 張。接著 10%、50%、100%，第 31 分鐘完成。假設新模型有問題，失敗率是 50‰，幾種做法的差別如下。舊模型原本就會有 216 次失敗，這裡也算進去了：' },
        { type: 'table', head: ['做法', '60 分鐘裡失敗幾次', '說明'], rows: [
          ['影子 25%、4 分鐘，再接金絲雀', '216', '影子就擋下來了，沒有一張照片用了新模型的答案'],
          ['直接金絲雀，第一步 10%', '272', '第一步擋下，多了 56 次'],
          ['藍綠部署（blue-green），一次切換', '498', '全部的照片都換過去，5 分鐘後才發現'],
          ['影子只開 10%、4 分鐘', '不適用', '只有 480 張，不夠判斷，連正常的模型也上不了線'],
        ] },
        { type: 'p', text: '影子看得到失敗與時間，但有兩件事它看不到。第一件，是答案送出去之後的事。例如新模型的答案換了格式，理賠系統讀不懂：' },
        { type: 'example', id: 'ops20-unreadable' },
        { type: 'p', text: '金絲雀的第一步有 48 次失敗，被閘門擋下來。這張圖沒有畫影子，因為影子的答案不會送去理賠，先跑影子也看不到這個問題。所以影子通過了，金絲雀還是不能省。' },
        { type: 'p', text: '第二件，影子只記下答案，不知道答案對不對。要請人看過才知道，第四關再處理。' },
        { type: 'p', text: '什麼情況要退回舊版，也就是回滾，也要在發布之前寫好。這次寫了三條，有一條成立就退回，不必開會。模擬圖只會檢查第一條：' },
        { type: 'list', items: [
          '新模型看過至少 1,000 張之後，失敗率超過 12‰。',
          'p95 超過 1 秒，持續 5 分鐘。',
          '新模型標成破損的比例，10 分鐘平均低於 2%（平常是 3%）。',
        ] },
      ],
    },
    {
      id: 'ops20-alert', title: '第四關之一：沒有錯誤，也可能出事了',
      blocks: [
        { type: 'p', text: '下面是試用期間的一個下午。15:15，司機的 App 改版，送來的照片變小了。先切換三條課程的規則，看看有沒有響，再找出四條線裡哪一條變了：' },
        { type: 'example', id: 'ops20-board' },
        { type: 'p', text: '失敗率、時間和照片的張數都和平常一樣，三條規則一次也沒有響。真正變的是「標成破損的照片」：平常一分鐘大約 36 張，那一個小時只剩 16 張左右。包裹沒有變得比較堅固，是照片太小，模型看不出來。' },
        { type: 'p', text: '「資料漂移與品質監控」（OPS14）看過同樣的事：時間和失敗的比例都正常，答案卻變差了。所以告警也要看結果本身，這裡就是標成破損的照片。圖上每分鐘的照片差不多一樣多，直接看張數就可以；真的系統半夜照片少，要改看比例。照片的平均大小也可以畫成一條線，下次會更快找到原因。告警的規則由你來寫。' },
        { type: 'p', text: '不過，這種告警只看得到突然的變化。如果模型從第一天起就漏掉四成，這條線會一直很平。要知道漏掉多少，只能請人去看模型說「沒有破損」的照片。' },
      ],
    },
    {
      id: 'ops20-sample', title: '第四關之二：漏掉多少，要抽樣才知道',
      blocks: [
        { type: 'p', text: '審查之前，先讓新模型當一整天的影子，把答案都記下來。這些答案只拿來蒐集證據，沒有人使用，所以不算發布；第三關那 4 分鐘的影子，是正式發布時的第一步。隔天抽出一部分照片，請人判斷有沒有破損，這就是人工標註。' },
        { type: 'p', text: '兩邊都要抽：模型標成破損的抽 300 張，沒有標的抽 1,000 張。' },
        { type: 'example', id: 'ops20-e-recall' },
        { type: 'p', text: '標成破損的 300 張裡，有 195 張真的破損。一天標了 13,500 張，所以大約找到 8,775 件。沒有標的 1,000 張裡，有 3 張其實破損；一天有 436,500 張沒有標，所以大約漏掉 1,310 件。找到的比例是 8,775 ÷（8,775 + 1,310）= 87.0%。' },
        { type: 'p', text: '87.0% 比目標的 80% 高，卻還看不出來有沒有達到。只抽到 3 張破損，多一張或少一張，結果就差很多，所以真正的比例大概落在 69.6% 到 95.2% 之間。沒有標的改抽 8,000 張，範圍縮小成 81.8% 到 90.9%，連最差的情況都超過 80%，這時才能寫「達到」。請人多看這 7,000 張要 28,000 元，所以先抽 1,000 張，看不出來再加。' },
        { type: 'callout', tone: 'note', title: '這個範圍只算了一邊', text: '69.6% 到 95.2% 只算「沒有標成破損」那一邊的抽樣誤差。標成破損的 300 張也有誤差，真正的範圍還要再寬一點。抽 8,000 張的時候，就算兩邊都取最差的情況，也還有 80.5%，所以結論沒有變。另外，照片拍不到的破損，這個方法也算不到。' },
        { type: 'p', text: '最常見的錯，是把兩批照片合在一起算：195 ÷ 198 = 98.5%。兩批抽的比例差很多：標成破損的，一張代表 45 張；沒有標的抽 1,000 張時，一張代表大約 437 張。要先各自放大，才能放在一起。' },
        { type: 'p', text: '上線之後還要繼續評，這就是線上評估。標成破損的每一張都有人確認，不用再抽；沒有標的每週抽 1,000 張，累積八週，範圍才會夠窄。' },
      ],
    },
    {
      id: 'ops20-cost', title: '第五關之一：多找一件，要多少錢',
      blocks: [
        { type: 'p', text: '模型的門檻，決定它要多有把握，才把照片標成破損。門檻放寬，會多找到一些，也會多標錯很多，每一張都要請人看。下面先算機器，再比較三種門檻：' },
        { type: 'example', id: 'ops20-e-cost' },
        { type: 'p', text: '4 台機器，最忙的時候用到 75%，看起來剛好。可是壞掉一台，其餘的就要用到 100%，照片會越排越長。要 5 台才有餘裕，這是 OPS19 的算法。所以發布之前要先加一台，第三關的計畫也要用 5 台再模擬一次：完成的時間和失敗的次數都相同，只是多開的機器會多一些。' },
        { type: 'p', text: '`strict` 最便宜，但只找到 63%，沒有達到目標。`loose` 平均一件 14.4 元，看起來還可以；但是和現在相比，多花的錢只多找到 750 件，這些每一件要 96.0 元。要不要再放寬，應該看「多找的那幾件」多少錢，不是看平均。' },
        { type: 'p', text: '選 `now`：第四關算過，最差的情況也超過 80%。一天 65,400 元，比希望的 60,000 元多一點。這件事不必瞞著，寫進報告，由主管決定要不要接受。' },
      ],
    },
    {
      id: 'ops20-runbook', title: '第五關之二：應變手冊與一次演練',
      blocks: [
        { type: 'p', text: 'OPS18 教過怎麼寫應變手冊：先止血，再找原因。這個系統的手冊，第一行就很特別：出事的時候，模型說的「沒有破損」不能當真。' },
        { type: 'table', head: ['事故', '怎麼發現', '第一步', '怎麼確認有效'], rows: [
          ['標成破損的張數突然變少', '第四關的告警', '把這段時間的照片記成「還沒檢查」，不要當成沒有破損；再查 App 與模型最近改了什麼', '張數回到平常；那段時間的照片抽一部分請人看，估計漏了幾件'],
          ['失敗變多，或變慢', '失敗率與 p95 的告警', '剛換過版，就退回舊的映像；沒有換版，先看機器是不是少了一台、照片是不是變多', '失敗率與 p95 回到平常；如果退回了，`/readyz` 說的是舊的模型檔'],
          ['服務整個停了', '健康檢查失敗', '司機照樣送件，照片先存起來，不要讓司機在門口等', '存起來的照片都補看完了'],
          ['不該看的人看到了照片', '有人回報', '先停用那個帳號，再找公司負責個人資料的人', '知道看了哪些照片，也通知了該通知的人'],
        ] },
        { type: 'p', text: '手冊寫完，要真的照著做一次，並量時間。上一版做過退回的演練，第一次沒有成功：要退回的映像還在用已經停用的金鑰，一啟動就結束。換成新的金鑰再做一次，花了 3 分鐘。所以手冊多了一行：停用舊的金鑰之前，先確認要退回的那一版也能用新的。沒有演練，就要等到真的出事那一天才會知道。' },
      ],
    },
    {
      id: 'ops20-review', title: '第六關：證據要屬於這一版',
      blocks: [
        { type: 'p', text: '前面五關都留下了證據。審查時，每一項問三件事：有沒有人查過？有沒有達到目標？查的是不是準備上線的這一版？' },
        { type: 'p', text: '第三個問題最容易忘。這個系統的一版，是映像加上模型檔，換了其中一個就是另一版。所以報告用兩個指紋當版本：`69704dd1` 是映像的，`b0c92936` 是模型檔的。模型的門檻寫在 `serve.py` 裡，改了門檻，映像的指紋也會跟著變。' },
        { type: 'example', id: 'ops20-e-review' },
        { type: 'p', text: '退回舊版的演練花了 3 分鐘，符合目標，可是那是上一版做的。新的映像換了身分，也換了掛載的方法，不能假設一樣順利，要用這一版重做。照片留多久，沒有人查過。這兩項一定要有，所以現在不能上線。花費沒有達到，但它是「希望做到」，不會擋下來，仍然要寫在報告裡。' },
        { type: 'p', text: '報告給沒有參加的人看，一頁就夠：' },
        { type: 'table', head: ['寫什麼', '這一次'], rows: [
          ['結論，放在第一行', '現在不能上線，還缺兩項'],
          ['查的是哪一版', '映像 `69704dd1`、模型檔 `b0c92936`'],
          ['先補什麼、誰負責、什麼時候', 'Lin Mei 今天用這一版重做退回的演練；Omar Reyes 明天確認照片會在 30 天內刪掉'],
          ['還不知道的事', '只抽了一天的照片，別的日子不一定一樣'],
          ['要請主管接受的風險', '一天 65,400 元，比希望的多 5,400 元'],
          ['上線之後什麼時候再看', '第一天、第七天，之後每週抽沒有標的 1,000 張'],
        ] },
        { type: 'callout', tone: 'tip', title: '改了東西，哪些要重查', text: '不必每次都全部重來。換了模型檔，找到幾成、時間、花費與告警都要重查。只改了程式的記錄格式，就重跑打包檢查、告警與一次退回；其他項目想沿用舊的證據，要在報告寫下理由和負責的人，不能直接填成這一版查過。想不清楚會不會影響，就重查一次。' },
      ],
    },
  ],
  examples: [
    { id: 'ops20-e-recall', title: '兩種抽樣，算出找到幾成', description: '張數都是設定的，兩種抽法估計的比例剛好一樣，差別只在範圍。', code: { Python: code`from math import sqrt

GOAL = 0.80                                      # 目標：找到八成以上的破損
FLAGGED, PASSED = 13500, 436500                  # 虛構：一天標成破損的、沒有標的，各幾張

def likely(part, graded):
    """真正的比例大概落在哪裡（95% 的 Wilson 區間）。"""
    z, p = 1.96, part / graded
    middle = (p + z * z / (2 * graded)) / (1 + z * z / graded)
    half = z * sqrt(p * (1 - p) / graded + z * z / (4 * graded ** 2)) / (1 + z * z / graded)
    return middle - half, middle + half

found = FLAGGED * 195 / 300                      # 標成破損的抽 300 張，195 張真的破損
print(f"flagged: 195 of 300 are damaged, about {found:,.0f} a day")
# 沒有標的抽幾張，其中幾張其實破損。下面的範圍只算這一邊的抽樣誤差
for damaged, graded in [(3, 1000), (24, 8000)]:
    low, high = likely(damaged, graded)
    recall, worst, best = [found / (found + PASSED * part) for part in (damaged / graded, high, low)]
    verdict = "reached" if worst >= GOAL else "not reached" if best < GOAL else "cannot tell yet"
    print(f"passed: {damaged} of {graded:,} are damaged, about {PASSED * damaged / graded:,.0f} a day")
    print(f"  found {recall:.1%} of them, likely {worst:.1%} to {best:.1%}: {verdict}")
print(f"both samples in one pile: {195 / (195 + 3):.1%}, which is wrong")` }, output: "flagged: 195 of 300 are damaged, about 8,775 a day\npassed: 3 of 1,000 are damaged, about 1,310 a day\n  found 87.0% of them, likely 69.6% to 95.2%: cannot tell yet\npassed: 24 of 8,000 are damaged, about 1,310 a day\n  found 87.0% of them, likely 81.8% to 90.9%: reached\nboth samples in one pile: 98.5%, which is wrong" },
    { id: 'ops20-e-cost', title: '幾台機器，哪一種門檻', description: '機器的速度與價錢、人工的價錢都是虛構的。', code: { Python: code`PEAK = 1200                                      # 虛構：最忙的一分鐘有幾張照片
SPEED, MACHINE = 400, 95 * 24                    # 一台一分鐘看幾張、一天多少錢
PERSON, DAMAGED = 4, 10085                       # 人確認一張照片多少錢、一天大約幾件破損

for machines in (4, 5):
    usual, one_lost = (PEAK / (n * SPEED) for n in (machines, machines - 1))
    print(f"{machines} machines: {usual:.0%} busy, {one_lost:.0%} after losing one, {machines * MACHINE:,} yuan a day")

before = None                                    # 門檻愈低，標成破損的愈多，人要看的也愈多
for name, flagged, right in [("strict", 8000, 6400), ("now", 13500, 8775), ("loose", 31500, 9525)]:
    cost = 5 * MACHINE + flagged * PERSON
    print(f"{name}: {right / DAMAGED:.0%} found, {cost:,} yuan a day, {cost / right:.1f} for each")
    if before:
        more, paid = right - before[1], cost - before[0]
        print(f"  {more:,} more than the line above, {paid / more:.1f} for each of them")
    before = cost, right` }, output: "4 machines: 75% busy, 100% after losing one, 9,120 yuan a day\n5 machines: 60% busy, 75% after losing one, 11,400 yuan a day\nstrict: 63% found, 43,400 yuan a day, 6.8 for each\nnow: 87% found, 65,400 yuan a day, 7.5 for each\n  2,375 more than the line above, 9.3 for each of them\nloose: 94% found, 137,400 yuan a day, 14.4 for each\n  750 more than the line above, 96.0 for each of them" },
    { id: 'ops20-e-review', title: '把證據排成一份報告', description: 'p95 與告警，是用這一版當一天影子的紀錄算的；找到幾成、機器與花費，來自第四、五關。另外兩項還沒有完成。數字都是設定的。', code: { Python: code`RELEASE = "69704dd1+b0c92936"                    # 這一版：映像與模型檔的指紋
BEFORE = "bb31b192+f26eb325"                     # 上一版
EVIDENCE = [                                     # 項目、條件、目標、結果、在哪一版查的、一定要有嗎
    ("damage found, at least (%)", ">=", 80, 81.8, RELEASE, True),
    ("p95 (ms)", "<=", 1000, 800, RELEASE, True),
    ("busy after losing a machine (%)", "<=", 80, 75, RELEASE, True),
    ("alert when flags drop (minutes)", "<=", 10, 7, RELEASE, True),
    ("back to the old one (minutes)", "<=", 5, 3, BEFORE, True),
    ("photos kept (days)", "<=", 30, None, None, True),
    ("cost a day (yuan)", "<=", 60000, 65400, RELEASE, False)]

first, later = [], []
for name, op, goal, result, version, must in EVIDENCE:
    if result is None:
        state = "nobody checked"
    elif version != RELEASE:
        state = f"checked on {version}"
    elif (result >= goal) if op == ">=" else (result <= goal):
        state = "ok"
    else:
        state = f"{result} is not {op} {goal}"
    print(f"{name:<33}{state}")
    if state != "ok":
        (first if must else later).append(name)
print("release:", "no" if first else "yes")
print("before it:", "; ".join(first) or "nothing")
print("after it:", "; ".join(later) or "nothing")` }, output: "damage found, at least (%)       ok\np95 (ms)                         ok\nbusy after losing a machine (%)  ok\nalert when flags drop (minutes)  ok\nback to the old one (minutes)    checked on bb31b192+f26eb325\nphotos kept (days)               nobody checked\ncost a day (yuan)                65400 is not <= 60000\nrelease: no\nbefore it: back to the old one (minutes); photos kept (days)\nafter it: cost a day (yuan)" },
  ],
  exercises: [
    {
      id: 'ops20-x-recall', title: '第四關：每個營業所，各找到幾成',
      statement: '每個營業所都抽了兩批照片請人看。算出各找到幾成的破損，以及大概的範圍，再判斷有沒有達到目標。',
      inputFormat: '第一行是目標，整數的百分比。其餘每行一個營業所：`名稱 標成破損的張數 抽幾張 其中真的破損 沒有標的張數 抽幾張 其中其實破損`。',
      outputFormat: '每個營業所一行：`名稱: 比例, 最低 to 最高, 結論`，都是百分比，四捨五入到小數一位。最低達到目標是 `reached`，最高也沒有達到是 `not reached`，其餘是 `cannot tell yet`。沒有標的一張都沒有抽，印 `名稱: nobody checked the passed photos`。大小寫、空白和標點不同都算對，數字與結論要一樣。',
      constraints: ['範圍只算沒有標的那一邊，直接用範例裡的 `likely`', '標成破損的至少抽一張，其中至少一張真的破損', '判斷時用沒有四捨五入的數字'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "80\nnorth 13500 300 195 436500 1000 3\nsouth 13500 300 195 436500 8000 24\n", output: "north: 87.0%, 69.6% to 95.2%, cannot tell yet\nsouth: 87.0%, 81.8% to 90.9%, reached", note: '估計的比例一樣，抽得愈多，範圍愈小，結論才下得了' },
        { kind: 'edge', input: "80\nwest 5000 200 150 195000 0 0\n", output: "west: nobody checked the passed photos", note: '沒有標的一張都沒有看，不能說全部找到了' },
      ],
      tests: [
        { kind: 'normal', input: "80\neast 9000 300 240 291000 2000 40\n", output: "east: 55.3%, 47.7% to 62.7%, not reached", note: '漏掉的太多，最好的情況也到不了 80%' },
        { kind: 'edge', input: "90\nport 13500 300 195 436500 1000 0\n", output: "port: 100.0%, 84.0% to 100.0%, cannot tell yet", note: '一張破損都沒有抽到，不代表沒有漏掉' },
        { kind: 'edge', input: "80\nnight 13500 300 195 436500 7800 27\n", output: "night: 85.3%, 80.0% to 89.4%, cannot tell yet", note: '最差的情況是 79.98%，印出來是 80.0%，其實還不能說達到' },
        { kind: 'normal', input: "70\na 13500 300 195 436500 1000 5\nb 13500 100 20 436500 4000 4\nc 8000 400 360 92000 3000 2\n", output: "a: 80.1%, 63.3% to 90.4%, cannot tell yet\nb: 86.1%, 70.7% to 94.1%, reached\nc: 99.2%, 97.0% to 99.8%, reached", note: '每一個地方的張數都不同，要各自照張數放大' },
      ],
      hints: [
        '先各自放大：找到的 = 標成破損的張數 × 真的破損 ÷ 抽幾張；漏掉的也用同樣的算法。',
        '漏掉的比例越高，找到的比例越低。所以最低要用 `likely` 的上限來算。',
        '常見錯誤（測資會抓到）：把兩批合在一起算；忘了標成破損的有些是標錯的；沒有抽就當成 100%；拿印出來的 80.0% 去比較。',
      ],
      solution: { Python: code`from math import sqrt

def likely(part, graded):
    z, p = 1.96, part / graded
    middle = (p + z * z / (2 * graded)) / (1 + z * z / graded)
    half = z * sqrt(p * (1 - p) / graded + z * z / (4 * graded ** 2)) / (1 + z * z / graded)
    return middle - half, middle + half

goal = int(input()) / 100
while True:
    try:
        name, *numbers = input().split()
    except EOFError:
        break
    flagged, graded, right, passed, checked, damaged = map(int, numbers)
    if checked == 0:
        print(f"{name}: nobody checked the passed photos")
        continue
    found = flagged * right / graded
    low, high = likely(damaged, checked)
    recall = found / (found + passed * damaged / checked)
    worst, best = found / (found + passed * high), found / (found + passed * low)
    verdict = "reached" if worst >= goal else "not reached" if best < goal else "cannot tell yet"
    print(f"{name}: {recall:.1%}, {worst:.1%} to {best:.1%}, {verdict}")` },
      judge: 'none',
    },
    {
      id: 'ops20-x-plan2', title: '第五關：達到目標裡最便宜的一種',
      statement: '有幾種做法可以選，速度、標成破損的張數和找到的件數都不同。算出每一種要幾台機器、一天多少錢，再選出達到目標又最便宜的一種。壞掉一台時，其餘的機器也要忙得過來。一天的花費 = 機器的台數 × 一台一天多少錢 + 標成破損的張數 × 人看一張多少錢。',
      inputFormat: '第一行是六個整數：`目標(%) 一天破損的件數 最忙一分鐘的張數 機器最多用到百分之幾 人看一張多少錢 一台機器一天多少錢`。其餘每行一種做法：`名稱 一台一分鐘看幾張 標成破損的張數 找到的件數`。',
      outputFormat: '每種做法一行：`名稱: 找到的比例, N machines, 一天多少錢`，比例四捨五入到小數一位，錢是整數。最後一行是 `choose 名稱`；都沒有達到目標時，印 `choose nothing`。大小寫、空白、標點，以及錢有沒有千分位的逗號，都算對。',
      constraints: ['機器的台數：壞掉一台之後，其餘的在最忙時不超過第四個數字', '剛好等於目標算達到，用件數比較', '這一題只比估計的件數；真的要決定，還要看範圍', '一樣便宜時，選排在前面的'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "80 10085 1200 80 4 2280\nstrict 400 8000 6400\nnow 400 13500 8775\nloose 400 31500 9525\nsmall 700 20000 8100\n", output: "strict: 63.5%, 5 machines, 43400\nnow: 87.0%, 5 machines, 65400\nloose: 94.4%, 5 machines, 137400\nsmall: 80.3%, 4 machines, 89120\nchoose now", note: 'strict 最便宜，但沒有達到目標；small 的機器比較少，人要看的卻比較多' },
        { kind: 'edge', input: "80 10085 1200 80 4 2280\nstrict 400 8000 6400\nsmall 700 9000 7900\n", output: "strict: 63.5%, 5 machines, 43400\nsmall: 78.3%, 4 machines, 45120\nchoose nothing", note: '沒有一種達到目標' },
      ],
      tests: [
        { kind: 'edge', input: "80 10000 1200 80 4 2280\nexact 500 12000 8000\nless 500 11000 7999\n", output: "exact: 80.0%, 4 machines, 57120\nless: 80.0%, 4 machines, 53120\nchoose exact", note: '8,000 ÷ 10,000 剛好是目標，算達到；7,999 印出來也是 80.0%，其實沒有' },
        { kind: 'edge', input: "80 10000 1201 75 4 2280\na 400 12000 9000\nb 1700 13000 9000\n", output: "a: 90.0%, 6 machines, 61680\nb: 90.0%, 2 machines, 56560\nchoose b", note: '尖峰 1,200 張剛好 4 台扛得住，多一張就要 5 台，再加備用；夠快的模型也要兩台，才能壞掉一台' },
        { kind: 'normal', input: "75 10000 900 100 2 5000\nbig 300 14000 9000\nfast 900 20000 8800\n", output: "big: 90.0%, 4 machines, 48000\nfast: 88.0%, 2 machines, 50000\nchoose big", note: '機器貴、人工便宜時，選擇會反過來' },
        { kind: 'edge', input: "80 10000 1200 80 4 2280\nfirst 400 12000 8500\nsecond 400 12000 9100\n", output: "first: 85.0%, 5 machines, 59400\nsecond: 91.0%, 5 machines, 59400\nchoose first", note: '一樣便宜，選排在前面的' },
        { kind: 'normal', input: "60 10000 1200 80 4 2280\nfew 400 6000 6100\nmany 400 9000 9000\n", output: "few: 61.0%, 5 machines, 35400\nmany: 90.0%, 5 machines, 47400\nchoose few", note: '多花的錢可以多找很多件，每一件平均比較便宜；但題目要選的是達到目標裡最便宜的' },
      ],
      hints: [
        '先算不壞的時候要幾台：最忙的張數 ÷（一台的速度 × 最多用到幾成），無條件進位。再加一台備用。',
        'Python 的 `-(-a // b)` 是無條件進位的除法，只用整數，不會有小數的誤差。',
        '常見錯誤（測資會抓到）：忘了備用的那一台；沒有檢查目標就選最便宜的；選「每找到一件」最便宜的。',
      ],
      solution: { Python: code`goal, damaged, peak, busy, person, machine = map(int, input().split())
chosen = lowest = None
while True:
    try:
        name, *numbers = input().split()
    except EOFError:
        break
    speed, flagged, found = map(int, numbers)
    machines = -(-peak * 100 // (speed * busy)) + 1      # 無條件進位，再多一台備用
    cost = machines * machine + flagged * person
    print(f"{name}: {found / damaged:.1%}, {machines} machines, {cost}")
    if found * 100 >= goal * damaged and (lowest is None or cost < lowest):
        chosen, lowest = name, cost
print("choose", chosen or "nothing")` },
      judge: 'none',
    },
    {
      id: 'ops20-x-gate', title: '第六關：這份證據，是哪一版的',
      statement: '讀入準備上線的版本、一定要有的項目，以及檢查的紀錄，照時間由早到晚。寫出每一項的狀態，再決定可不可以上線。',
      inputFormat: '第一行是準備上線的版本。第二行是一定要有的項目，用空格分開。其餘每行一次檢查：`項目 結果 版本`，結果是 `pass` 或 `fail`。',
      outputFormat: '照第二行的順序，每個項目一行：`項目: 狀態`。這一版最後一次是 pass，狀態是 `ok`；最後一次是 fail，是 `failed`；這一版沒有查過、別的版本查過，不管結果是什麼，都是 `only on 版本`，印紀錄裡最後出現的那一個；完全沒有查過，是 `nobody checked`。全部都是 ok，最後一行印 `release: yes`；否則印 `release: no, first 項目, 項目`，列出不是 ok 的。大小寫、空白和標點不同都算對。',
      constraints: ['同一版查過很多次，只看最後一次', '不在第二行的項目不影響結論'],
      errorPolicy: '輸入保證格式正確，不需要處理格式錯誤。',
      samples: [
        { kind: 'normal', input: "v42\nrecall latency rollback delete\nrecall pass v42\nlatency pass v42\nrollback pass v41\n", output: "recall: ok\nlatency: ok\nrollback: only on v41\ndelete: nobody checked\nrelease: no, first rollback, delete", note: '演練通過了，但那是上一版；刪除照片沒有人查' },
        { kind: 'normal', input: "v42\nrecall latency rollback\nrecall pass v42\nrollback pass v41\nlatency pass v42\nrollback pass v42\n", output: "recall: ok\nlatency: ok\nrollback: ok\nrelease: yes", note: '演練用這一版重做過，可以上線' },
      ],
      tests: [
        { kind: 'edge', input: "v42\nrecall latency rollback\nrecall pass v42\nlatency pass v42\nrollback pass v41\n", output: "recall: ok\nlatency: ok\nrollback: only on v41\nrelease: no, first rollback", note: '每一項都通過，但其中一項屬於上一版，不能放行' },
        { kind: 'edge', input: "v42\nrecall latency\nrecall pass v42\nlatency pass v42\nlatency fail v42\n", output: "recall: ok\nlatency: failed\nrelease: no, first latency", note: '同一版查過兩次，以最後一次為準' },
        { kind: 'edge', input: "v42\nrecall latency\nlatency fail v42\nrecall pass v42\nlatency pass v42\nlatency pass v43\n", output: "recall: ok\nlatency: ok\nrelease: yes", note: '修好之後重查通過；別的版本後來查的，不影響這一版' },
        { kind: 'edge', input: "v42\nrecall\nrecall pass v42\ncost fail v42\n", output: "recall: ok\nrelease: yes", note: 'cost 不在必要的清單上' },
        { kind: 'error', input: "v42\nrecall rollback\n", output: "recall: nobody checked\nrollback: nobody checked\nrelease: no, first recall, rollback", note: '一項證據都沒有' },
        { kind: 'normal', input: "v42\nrecall rollback\nrecall fail v42\nrollback pass v40\nrollback pass v41\n", output: "recall: failed\nrollback: only on v41\nrelease: no, first recall, rollback", note: '查過兩個別的版本，印最後看到的那一個' },
      ],
      hints: [
        '用兩個字典：一個記這一版的結果，一個記別的版本。同樣的項目再出現，就用新的蓋掉舊的。',
        '先看這一版有沒有查過，沒有才去看別的版本。',
        '常見錯誤（測資會抓到）：只看 pass，沒有看版本；曾經通過就算通過；只印出有紀錄的項目，漏掉沒有人查的。',
      ],
      solution: { Python: code`release, needed = input(), input().split()
results, elsewhere = {}, {}
while True:
    try:
        item, result, version = input().split()
    except EOFError:
        break
    if version == release:
        results[item] = result                   # 同一版查過很多次，留下最後一次
    else:
        elsewhere[item] = version

first = []
for item in needed:
    if results.get(item) == "pass":
        print(f"{item}: ok")
        continue
    first.append(item)
    if item in results:
        print(f"{item}: failed")
    elif item in elsewhere:
        print(f"{item}: only on {elsewhere[item]}")
    else:
        print(f"{item}: nobody checked")
print("release: no, first " + ", ".join(first) if first else "release: yes")` },
      judge: 'none',
    },
  ],
  visualization: {
    kind: 'challenge-stages', title: '照片檢查上線的六個關卡',
    stages: [
      { title: '訂目標', concepts: ['OPS16', 'OPS19'], goal: '先寫下找到幾成、多快、多少錢、照片留多久，並分出哪些一定要。', detail: '要在看到結果之前寫好。一定要的沒有達到，就不能上線。' },
      { title: '打包', concepts: ['OPS04', 'OPS05', 'OPS17'], goal: '映像裡沒有金鑰和模型檔，不用 root 執行，載入的是核准過的模型檔。', detail: '終端機練習：改好同事留下的 Dockerfile，啟動之後確認 /readyz 說的指紋。' },
      { title: '漸進式發布', concepts: ['OPS06'], goal: '先用影子，再用金絲雀，並寫好什麼情況要退回。', detail: '發布計畫練習：28 分鐘內完成，影子看不到的問題也要在第一步擋下。' },
      { title: '監控與線上評估', concepts: ['OPS13', 'OPS15'], goal: '沒有錯誤碼的事故也要有人知道，並算出漏掉了多少。', detail: '告警規則練習，以及抽兩批照片算範圍的程式。' },
      { title: '成本與應變', concepts: ['OPS16', 'OPS18', 'OPS19'], goal: '選出達到目標又最便宜的做法，壞掉一台也撐得住；寫好手冊並演練。', detail: '算的是「多找的那幾件」多少錢。演練要量時間，也會找出手冊漏掉的事。' },
      { title: '上線審查', concepts: ['OPS11', 'OPS19'], goal: '把證據排成一份報告，決定可不可以上線。', detail: '每一項都要查過、達到目標，而且查的就是準備上線的這一版。' },
    ],
  },
  terminal: { machines: [PACK], examples: EXAMPLES, exercises: EXERCISES },
  devops: DEVOPS_CONTENT,
  quiz: [
    {
      id: 'ops20-q-other-side', prompt: '留言板的模型會隱藏垃圾留言。有人從隱藏的留言抽 200 則，190 則真的是垃圾，就報告：「我們找到了 95% 的垃圾留言。」哪裡不對？',
      options: ['200 則太少，至少要抽 2,000 則才能寫報告', '沒有抽查留著沒隱藏的，不知道漏掉多少', '應該請模型自己再判斷一次，才不會有偏誤', '95% 太高了，應該是有人標錯'],
      answer: 1, explanation: '95% 說的是「隱藏的裡面，有多少是對的」。想知道找到幾成，還要看沒有隱藏的留言裡，有多少其實是垃圾。抽再多隱藏的，也回答不了這個問題。',
    },
    {
      id: 'ops20-q-glossary', prompt: '翻譯服務昨天換了詞彙表，程式和模型都沒有改。上週的評估通過了。今天要上線，這份評估還能用嗎？',
      options: ['能，程式和模型沒有改，就是同一版', '能，只要上週的分數比目標高很多', '不能，評估每天都要全部重做', '不能，換了詞彙表，等於換了一版'],
      answer: 3, explanation: '會影響結果的東西都算版本的一部分，詞彙表也是。分數高不高沒有關係，那是另一版的分數。也不必每天重做，有改到會影響結果的東西才重查。',
    },
    {
      id: 'ops20-q-key', prompt: '你發現上一版的映像裡有金鑰。新的 Dockerfile 已經改好，映像裡沒有了。接下來要做什麼？',
      options: ['申請一把新的金鑰，停用舊的', '不用做了，新的映像已經沒有問題', '把舊的映像改名，別人就找不到', '把舊的映像從倉庫刪掉，金鑰繼續用'],
      answer: 0, explanation: '舊的映像可能早就被下載過，刪掉或改名都收不回來。只有停用舊的金鑰，外面那一份才會失效。先換成新的再停用，服務才不會中斷。',
    },
    {
      id: 'ops20-q-shadow', prompt: '影子看了 1,200 張照片，失敗率是 4‰。金絲雀開到 10%，也看了 1,200 張，失敗率卻是 40‰。最可能的原因是什麼？',
      options: ['影子看的照片太少，所以沒有看到失敗', '影子階段用的其實是舊的模型', '新模型的答案，下一個系統讀不懂', '閘門的標準訂得太寬，所以失敗變多'],
      answer: 2, explanation: '影子的答案不會交給下一個系統，所以只有真的使用答案時，才會發現讀不懂。兩邊看的照片一樣多，所以不是張數的問題。影子跑的就是新的模型，只是不用它的答案。閘門只決定要不要擋，不會讓失敗變多。',
    },
    {
      id: 'ops20-q-hold', prompt: '告警響了：標成破損的照片，從每分鐘 36 張掉到 16 張，失敗率和時間都正常。這個月沒有換過模型。先做什麼？',
      options: ['馬上換一個舊的模型，再看張數', '把告警的標準調低，讓它先停下來', '通知理賠，今天破損的包裹會比平常少', '這段時間改記成還沒檢查，再查原因'],
      answer: 3, explanation: '最可能是模型看不出來，不是包裹變好了，所以這段時間的「沒有破損」不能當真。模型沒有換過，原因多半在別的地方，例如送來的照片變了，換模型不一定有用。把告警的標準調低，它是不響了，問題還在，只會更晚知道。',
    },
    {
      id: 'ops20-q-range', prompt: '目標是找到 80%。抽樣估計是 85%，範圍是 76% 到 91%。報告該怎麼寫？',
      options: ['達到了，85% 比 80% 高', '沒有達到，最低只有 76%', '還看不出來，要多抽沒有標的照片', '達到了，範圍的中間也超過 80%'],
      answer: 2, explanation: '範圍有一部分低於 80%，也有一部分高於 80%，兩種都有可能。多抽一些沒有標的照片，範圍才會變窄。最低是 76% 也不代表沒有達到。',
    },
    {
      id: 'ops20-q-more', prompt: '放寬門檻之後，每天多找到 100 件，多花 5,000 元；平均每一件從 8 元變成 9 元。多找的這些，每一件多少錢？',
      options: ['1 元', '50 元', '9 元', '8.5 元'],
      answer: 1, explanation: '5,000 ÷ 100 = 50 元。平均只多了 1 元，是因為原本便宜的那些把它拉低了。要不要放寬，應該看這 50 元值不值得。',
    },
    {
      id: 'ops20-q-want', prompt: '審查時，一定要有的每一項都用這一版查過，也都達到了。只有「希望做到」的花費，比預期多 9%。該怎麼決定？',
      options: ['可以上線，多花的錢要寫進報告', '不能上線，有一項沒有達到就要擋下', '可以上線，花費不用寫，以免誤會', '先把花費的目標改高，再寫成全部達到'],
      answer: 0, explanation: '一定要的都達到了，就不用擋。但是沒有做到的事要寫清楚，讓有權限的人知道並同意。看到結果才改目標，報告就沒有意義了。',
    },
  ],
};
